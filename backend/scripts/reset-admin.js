/* Reset (or create) an admin account from the server console:
   npm run reset-admin -- <loginId> <newPassword> ["Full name"] */
import crypto from 'node:crypto';import {q,pool,migrate} from '../src/db.js';import {pbkdf2} from '../src/auth.js';
const [loginId,pw,name]=process.argv.slice(2);
if(!loginId||!pw||pw.length<6){console.error('Usage: npm run reset-admin -- <loginId> <newPassword (6+ chars)> ["Full name"]');process.exit(1)}
await migrate();const salt=crypto.randomBytes(16).toString('hex'),hash=pbkdf2(pw,salt);
const ex=(await q('SELECT id FROM members WHERE lower(login_id)=lower($1)',[loginId])).rows[0];
if(ex){await q('UPDATE members SET pw_hash=$2,pw_salt=$3,role=\'admin\',active=true,updated_at=now() WHERE id=$1',[ex.id,hash,salt]);await q('DELETE FROM sessions WHERE member_id=$1',[ex.id]);console.log('Password reset for',loginId)}
else{const id='m'+crypto.randomBytes(8).toString('hex');const data={name:name||loginId,loginId,role:'admin',active:true,access:{},createdAt:Date.now()};
  await q('INSERT INTO members(id,login_id,name,role,active,pw_hash,pw_salt,data) VALUES($1,$2,$3,\'admin\',true,$4,$5,$6)',[id,loginId,name||loginId,hash,salt,data]);console.log('Admin created:',loginId)}
await pool.end();
