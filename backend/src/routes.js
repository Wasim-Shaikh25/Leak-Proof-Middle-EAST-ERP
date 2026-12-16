import express from 'express';import crypto from 'node:crypto';
import {mkdirSync,createReadStream,promises as fsp} from 'node:fs';import {join} from 'node:path';
import {q,tx} from './db.js';import {config,COLLECTIONS} from './config.js';
import {pbkdf2,safeEq,memberOut,isAdmin,startSession,clearCookie,sessionMember,requireAuth,requireEdit,requireAdmin,tooMany,noteFail,clearFail} from './auth.js';
import {eventsHandler,broadcast,dropMember} from './realtime.js';
export const api=express.Router();
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=200;
const audit=(me,c,id,action)=>q('INSERT INTO audit_log(member_id,member_name,collection,doc_id,action) VALUES($1,$2,$3,$4,$5)',[me&&me.id,me&&me.name,c,id,action]).catch(()=>{});

/* ---------- health & status ---------- */
api.get('/health',wrap(async(req,res)=>{await q('SELECT 1');res.json({ok:true,version:config.version})}));
api.get('/auth/status',wrap(async(req,res)=>{const n=await q('SELECT count(*)::int AS n FROM members');const m=await sessionMember(req);res.json({hasMembers:n.rows[0].n>0,me:memberOut(m)})}));

/* ---------- first admin (only while there are no members) ---------- */
api.post('/setup',wrap(async(req,res)=>{const b=req.body||{};
  if(!validId(b.id)||!b.loginId||!b.hash||!b.salt)return res.status(400).json({error:'Missing admin details.'});
  const created=await tx(async c=>{await c.query('LOCK TABLE members IN SHARE ROW EXCLUSIVE MODE');const n=await c.query('SELECT count(*)::int AS n FROM members');if(n.rows[0].n>0)return null;
    const data=Object.assign({},b);delete data.id;delete data.hash;delete data.salt;data.role='admin';data.active=true;
    const r=await c.query('INSERT INTO members(id,login_id,name,role,active,pw_hash,pw_salt,data) VALUES($1,$2,$3,\'admin\',true,$4,$5,$6) RETURNING *',[b.id,String(b.loginId).trim(),String(b.name||'Admin'),b.hash,b.salt,data]);return r.rows[0]});
  if(!created)return res.status(409).json({error:'This server already has an admin. Sign in instead.'});
  await startSession(res,created.id,true,req.headers['user-agent']);broadcast({c:'members',op:'put',id:created.id,data:memberOut(created)});res.json({me:memberOut(created)})}));

/* ---------- sign in / out / password ---------- */
api.post('/auth/login',wrap(async(req,res)=>{const {loginId,password,keep}=req.body||{};const key=String(loginId||'').toLowerCase()+'|'+req.ip;
  if(tooMany(key))return res.status(429).json({error:'Too many wrong attempts. Try again in a minute.'});
  const r=await q('SELECT * FROM members WHERE lower(login_id)=lower($1)',[String(loginId||'').trim()]);const m=r.rows[0];
  /* always run PBKDF2 so a missing login ID does not answer faster than a wrong password */
  const salt=(m&&m.pw_salt)||'00000000000000000000000000000000';
  const expect=(m&&m.pw_hash)||'0000000000000000000000000000000000000000000000000000000000000000';
  const ok=!!(m&&m.pw_salt&&m.pw_hash&&safeEq(pbkdf2(password||'',salt),expect));
  if(!ok){noteFail(key);return res.status(401).json({error:'Login ID or password is wrong.'})}
  if(!m.active)return res.status(403).json({error:'This account is switched off.'});
  clearFail(key);await startSession(res,m.id,!!keep,req.headers['user-agent']);res.json({me:memberOut(m)})}));
api.post('/auth/logout',wrap(async(req,res)=>{const m=await sessionMember(req);if(m)await q('DELETE FROM sessions WHERE token_hash=$1',[m.token_hash]);clearCookie(res);res.json({ok:true})}));
api.post('/auth/password',requireAuth,wrap(async(req,res)=>{const {oldPassword,newPassword}=req.body||{};const m=req.me;
  if(!safeEq(pbkdf2(oldPassword||'',m.pw_salt),m.pw_hash))return res.status(400).json({error:'Current password is wrong.'});
  if(String(newPassword||'').length<6)return res.status(400).json({error:'Use at least 6 characters.'});
  const salt=crypto.randomBytes(16).toString('hex');const r=await q('UPDATE members SET pw_salt=$2,pw_hash=$3,updated_at=now() WHERE id=$1 RETURNING *',[m.id,salt,pbkdf2(newPassword,salt)]);
  await q('DELETE FROM sessions WHERE member_id=$1 AND token_hash<>$2',[m.id,m.token_hash]);
  const out=memberOut(r.rows[0]);broadcast({c:'members',op:'put',id:m.id,data:out});res.json({me:out})}));

/* ---------- live updates ---------- */
api.get('/events',requireAuth,eventsHandler);

/* ---------- members (admin manages; everyone signed in can read names & rights) ---------- */
api.get('/c/members',requireAuth,wrap(async(req,res)=>{const r=await q('SELECT * FROM members ORDER BY created_at');res.json(r.rows.map(m=>({id:m.id,data:memberOut(m)})))}));
api.put('/c/members/:id',requireAuth,requireAdmin,wrap(async(req,res)=>{const id=req.params.id,b=req.body||{};if(!validId(id)||!b.loginId)return res.status(400).json({error:'Login ID is required.'});
  const old=(await q('SELECT * FROM members WHERE id=$1',[id])).rows[0];
  const newPw=b.hash&&!String(b.hash).startsWith('fp:')&&b.salt;           // the admin set a (new) password in the member form
  if(!old&&!newPw)return res.status(400).json({error:'A password is needed for a new member.'});
  const data=Object.assign({},b);delete data.id;delete data.hash;delete data.salt;
  const role=b.role==='admin'?'admin':'member',active=b.active!==false;
  if(old&&old.id===req.me.id&&(role!=='admin'||!active))return res.status(400).json({error:'You cannot remove your own admin access.'});
  let r;try{r=await q(`INSERT INTO members(id,login_id,name,role,active,pw_hash,pw_salt,data) VALUES($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT (id) DO UPDATE SET login_id=EXCLUDED.login_id,name=EXCLUDED.name,role=EXCLUDED.role,active=EXCLUDED.active,data=EXCLUDED.data,updated_at=now()
        ${newPw?',pw_hash=EXCLUDED.pw_hash,pw_salt=EXCLUDED.pw_salt':''} RETURNING *`,[id,String(b.loginId).trim(),String(b.name||''),role,active,newPw?b.hash:old.pw_hash,newPw?b.salt:old.pw_salt,data])}
  catch(e){if(e.code==='23505')return res.status(409).json({error:'That login ID is already used.'});throw e}
  const m=r.rows[0];if(newPw&&old)await q('DELETE FROM sessions WHERE member_id=$1',[id]);if(!active){await q('DELETE FROM sessions WHERE member_id=$1',[id]);dropMember(id)}
  const out=memberOut(m);audit(req.me,'members',id,old?'update':'create');broadcast({c:'members',op:'put',id,data:out});res.json({id,data:out})}));
api.delete('/c/members/:id',requireAuth,requireAdmin,wrap(async(req,res)=>{const id=req.params.id;if(id===req.me.id)return res.status(400).json({error:'You cannot delete yourself.'});
  await q('DELETE FROM members WHERE id=$1',[id]);dropMember(id);audit(req.me,'members',id,'delete');broadcast({c:'members',op:'del',id});res.json({ok:true})}));

/* ---------- every other collection: generic JSON documents ---------- */
const coll=(req,res,next)=>COLLECTIONS.includes(req.params.c)?next():res.status(404).json({error:'Unknown collection.'});
api.get('/c/:c',requireAuth,coll,wrap(async(req,res)=>{const r=await q(`SELECT id,data FROM ${req.params.c} ORDER BY created_at`);res.json(r.rows)}));
api.get('/c/:c/:id',requireAuth,coll,wrap(async(req,res)=>{const r=await q(`SELECT id,data FROM ${req.params.c} WHERE id=$1`,[req.params.id]);if(!r.rows[0])return res.status(404).json({error:'Not found.'});res.json(r.rows[0])}));
api.put('/c/:c/:id',requireAuth,coll,requireEdit,wrap(async(req,res)=>{const {c,id}=req.params;if(!validId(id))return res.status(400).json({error:'Bad id.'});
  const data=req.body&&typeof req.body==='object'?req.body:{};delete data.id;
  const r=await q(`INSERT INTO ${c}(id,data,created_by,updated_by) VALUES($1,$2,$3,$3) ON CONFLICT (id) DO UPDATE SET data=EXCLUDED.data,updated_by=EXCLUDED.updated_by,updated_at=now() RETURNING id,data,(xmax=0) AS created`,[id,data,req.me.id]);
  const row=r.rows[0];audit(req.me,c,id,row.created?'create':'update');broadcast({c,op:'put',id,data:row.data});res.json({id,data:row.data})}));
api.delete('/c/:c/:id',requireAuth,coll,requireEdit,wrap(async(req,res)=>{const {c,id}=req.params;await q(`DELETE FROM ${c} WHERE id=$1`,[id]);audit(req.me,c,id,'delete');broadcast({c,op:'del',id});res.json({ok:true})}));

/* ---------- document numbers: claim once, never repeat ---------- */
api.post('/numbers/:id/claim',requireAuth,requireEdit,wrap(async(req,res)=>{const r=await q('INSERT INTO numbers(id,data,created_by) VALUES($1,$2,$3) ON CONFLICT (id) DO NOTHING RETURNING id',[req.params.id,{by:req.me.name,at:Date.now()},req.me.id]);res.json({claimed:r.rowCount===1})}));

/* ---------- files (photos, drawings, attachments) ---------- */
mkdirSync(config.filesDir,{recursive:true});
api.post('/files',requireAuth,requireEdit,express.raw({type:()=>true,limit:config.maxUploadMb+'mb'}),wrap(async(req,res)=>{const buf=Buffer.isBuffer(req.body)?req.body:Buffer.alloc(0);
  if(!buf.length)return res.status(400).json({error:'Empty file.'});
  const id=crypto.randomBytes(16).toString('hex');const rel=id.slice(0,2)+'/'+id;mkdirSync(join(config.filesDir,id.slice(0,2)),{recursive:true});
  await fsp.writeFile(join(config.filesDir,rel),buf);const ct=String(req.headers['content-type']||'application/octet-stream').slice(0,100);
  await q('INSERT INTO files(id,content_type,size_bytes,storage_path,created_by) VALUES($1,$2,$3,$4,$5)',[id,ct,buf.length,rel,req.me.id]);
  res.json({id,url:'/_blob/'+id,sizeBytes:buf.length,contentType:ct})}));
api.delete('/files/:id',requireAuth,requireEdit,wrap(async(req,res)=>{const r=await q('DELETE FROM files WHERE id=$1 RETURNING storage_path',[req.params.id]);if(r.rows[0])await fsp.unlink(join(config.filesDir,r.rows[0].storage_path)).catch(()=>{});res.json({deleted:r.rowCount===1})}));
api.get('/files/usage',requireAuth,wrap(async(req,res)=>{const r=await q('SELECT count(*)::int AS files, coalesce(sum(size_bytes),0)::bigint AS bytes FROM files');res.json({files:r.rows[0].files,bytes:+r.rows[0].bytes,maxFiles:0,maxBytes:0})}));
export async function blob(req,res,next){try{const m=await sessionMember(req);if(!m)return res.status(401).end();
  const r=await q('SELECT * FROM files WHERE id=$1',[req.params.id]);const f=r.rows[0];if(!f)return res.status(404).end();
  res.setHeader('Content-Type',f.content_type);res.setHeader('Cache-Control','private, max-age=31536000, immutable');res.setHeader('X-Content-Type-Options','nosniff');
  createReadStream(join(config.filesDir,f.storage_path)).on('error',()=>res.status(404).end()).pipe(res)}catch(e){next(e)}}

/* ---------- full export for backups / migration (admin) ---------- */
api.get('/export',requireAuth,requireAdmin,wrap(async(req,res)=>{const out={exportedAt:new Date().toISOString(),collections:{}};
  for(const c of COLLECTIONS)out.collections[c]=(await q(`SELECT id,data FROM ${c}`)).rows;
  out.collections.members=(await q('SELECT * FROM members')).rows.map(m=>({id:m.id,data:memberOut(m)}));
  res.setHeader('Content-Disposition',`attachment; filename="leak-proof-export-${new Date().toISOString().slice(0,10)}.json"`);res.json(out)}));
