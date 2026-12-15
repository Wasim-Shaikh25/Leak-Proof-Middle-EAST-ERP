import express from 'express';import {existsSync} from 'node:fs';import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {config} from './config.js';import {migrate} from './db.js';import {api,blob} from './routes.js';
const app=express();
app.disable('x-powered-by');app.set('trust proxy',1);
app.use((req,res,next)=>{res.setHeader('X-Frame-Options','SAMEORIGIN');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');next()});
/* reject cross-site writes (the session cookie is SameSite=Strict as well).
   A missing Origin is a same-origin browser navigation. An unparseable Origin is rejected. */
function crossSite(req){const o=req.headers.origin;if(!o)return false;try{return new URL(o).host!==req.headers.host}catch{return true}}
app.use('/api',(req,res,next)=>{if(['POST','PUT','DELETE','PATCH'].includes(req.method)&&crossSite(req))return res.status(403).json({error:'Cross-site request blocked.'});next()});
app.use('/api',express.json({limit:'25mb'}));
app.use('/api',api);
app.get('/_blob/:id',blob);
if(existsSync(config.frontendDir)){app.use(express.static(config.frontendDir,{index:'index.html',maxAge:0}));app.get('/',(req,res)=>res.sendFile(join(config.frontendDir,'index.html')))}
else app.get('/',(req,res)=>res.type('text').send('Front end not built. Run "npm run build" in ../frontend, or set FRONTEND_DIR.'));
app.use((err,req,res,next)=>{console.error(err);if(res.headersSent)return next(err);if(err.type==='entity.too.large')return res.status(413).json({error:'File too large.'});res.status(500).json({error:'Server error.'})});

export async function start(){
  await migrate();
  return await new Promise((resolve,reject)=>{
    const server=app.listen(config.port,'0.0.0.0',()=>{console.log(`Leak Proof App server on http://0.0.0.0:${config.port}`);resolve(server)});
    server.on('error',reject);
  });
}
const launched=process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href;
if(launched)start().catch(err=>{console.error(err);process.exit(1)});
