#!/usr/bin/env node
/* Build the Leak Proof App front end.
   node build.mjs            -> dist/leak-proof-app.html   (single file: works in a browser, inside Claude, or with a live data folder)
                               dist/server/index.html      (same app + server-adapter.js, served by the back end)
   node build.mjs --watch    -> rebuild on every change in src/ */
import {readFileSync,writeFileSync,mkdirSync,watch} from 'node:fs';
import {dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url)),src=join(root,'src'),dist=join(root,'dist');
function build(){
  const order=JSON.parse(readFileSync(join(src,'js','order.json'),'utf8'));
  const js=order.map(o=>readFileSync(join(src,'js',o.file),'utf8')).join('');
  const css=readFileSync(join(src,'styles','app.css'),'utf8');
  const shell=readFileSync(join(src,'index.html'),'utf8').replace('<link rel="stylesheet" href="styles/app.css">',()=>'<style>\n'+css+'</style>');
  const app='<script>\n(function(){\n'+js+'})();\n\n</script>';
  mkdirSync(join(dist,'server'),{recursive:true});
  writeFileSync(join(dist,'leak-proof-app.html'),shell.replace('<!-- @APP_SCRIPTS -->',()=>app));
  const adapter=readFileSync(join(src,'server-adapter.js'),'utf8');
  writeFileSync(join(dist,'server','index.html'),shell.replace('<!-- @APP_SCRIPTS -->',()=>'<script>\n'+adapter+'</script>\n'+app));
  console.log(`built ${order.length} modules · ${(js.length/1024).toFixed(0)} KB of script`)}
build();
if(process.argv.includes('--watch')){let t;watch(src,{recursive:true},()=>{clearTimeout(t);t=setTimeout(()=>{try{build()}catch(e){console.error(e.message)}},200)});console.log('watching src/ …')}
