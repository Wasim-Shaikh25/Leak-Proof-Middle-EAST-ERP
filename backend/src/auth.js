/* Sign-in, sessions and permissions.
   Passwords use the same scheme as the app's own (offline) accounts: PBKDF2-SHA256, 150 000 rounds,
   32-byte key, hex; the salt is a hex string used as UTF-8 bytes. The browser never receives hashes:
   members are sent with hash = "fp:<fingerprint>" so the app can notice a password change. */
import crypto from 'node:crypto';
import {q} from './db.js';import {config} from './config.js';
export const COOKIE='lp_session';
export const pbkdf2=(pw,salt)=>crypto.pbkdf2Sync(String(pw),Buffer.from(String(salt),'utf8'),150000,32,'sha256').toString('hex');
export const fp=h=>'fp:'+crypto.createHash('sha256').update(String(h||'')).digest('hex').slice(0,24);
const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
export function safeEq(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
/* member row -> record the app sees */
export function memberOut(r){if(!r)return null;const d=Object.assign({},r.data||{});delete d.hash;delete d.salt;
  return Object.assign(d,{id:r.id,loginId:r.login_id,name:r.name,role:r.role,active:r.active,hash:fp(r.pw_hash)})}
export const isAdmin=m=>!!m&&m.role==='admin';
export const canEdit=m=>isAdmin(m)||!!(m&&m.data&&m.data.access&&m.data.access.edit);
/* cookies */
function parseCookies(h){const o={};String(h||'').split(';').forEach(p=>{const i=p.indexOf('=');if(i>0)o[p.slice(0,i).trim()]=decodeURIComponent(p.slice(i+1).trim())});return o}
export async function startSession(res,memberId,keep,ua){const token=crypto.randomBytes(32).toString('base64url');
  const ms=keep?config.sessionDaysKeep*864e5:config.sessionHoursShort*36e5;
  await q('INSERT INTO sessions(token_hash,member_id,expires_at,user_agent) VALUES($1,$2,now()+$3*interval \'1 millisecond\',$4)',[sha(token),memberId,ms,String(ua||'').slice(0,200)]);
  res.setHeader('Set-Cookie',`${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict${config.cookieSecure?'; Secure':''}${keep?`; Max-Age=${Math.floor(ms/1000)}`:''}`);
  return sha(token)}
export function clearCookie(res){res.setHeader('Set-Cookie',`${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${config.cookieSecure?'; Secure':''}`)}
export async function sessionMember(req){const t=parseCookies(req.headers.cookie)[COOKIE];if(!t)return null;
  const r=await q(`SELECT m.*, s.token_hash FROM sessions s JOIN members m ON m.id=s.member_id WHERE s.token_hash=$1 AND s.expires_at>now()`,[sha(t)]);
  const m=r.rows[0];if(!m||!m.active)return null;return m}
/* middleware */
export async function requireAuth(req,res,next){try{const m=await sessionMember(req);if(!m)return res.status(401).json({error:'Please sign in.'});req.me=m;next()}catch(e){next(e)}}
export const requireEdit=(req,res,next)=>canEdit(req.me)?next():res.status(403).json({error:'Your account is view-only.'});
export const requireAdmin=(req,res,next)=>isAdmin(req.me)?next():res.status(403).json({error:'Only an admin can do this.'});
/* simple brute-force guard: 5 wrong passwords per login ID + address -> wait 60 s */
const fails=new Map();
export function tooMany(key){const f=fails.get(key);return f&&f.n>=5&&Date.now()-f.at<60000}
export function noteFail(key){const f=fails.get(key)||{n:0,at:0};if(Date.now()-f.at>60000)f.n=0;f.n++;f.at=Date.now();fails.set(key,f)}
export const clearFail=key=>fails.delete(key);
