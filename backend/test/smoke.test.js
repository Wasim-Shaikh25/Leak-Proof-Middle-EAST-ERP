/* API smoke test for the own-server build.
   Uses DATABASE_URL. If that database name does not end in _test, the test
   switches to <name>_test so it never wipes a non-test database.
   Requires the front end to be built (frontend/dist/server/index.html). */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import pg from 'pg';

const backendRoot=join(dirname(fileURLToPath(import.meta.url)),'..');
const repoRoot=join(backendRoot,'..');
const pkgVersion=JSON.parse(readFileSync(join(backendRoot,'package.json'),'utf8')).version;
const baseUrl=process.env.DATABASE_URL||'postgres://leakproof:leakproof@127.0.0.1:5432/leakproof';

function testDatabaseUrl(){
  const u=new URL(baseUrl);
  const name=u.pathname.replace(/^\//,'')||'leakproof';
  if(!name.endsWith('_test'))u.pathname='/'+name+'_test';
  return u.toString();
}

const dbUrl=testDatabaseUrl();
const port=Number(process.env.TEST_PORT||18080);
const filesDir=mkdtempSync(join(tmpdir(),'lp-files-'));
let server;
let cookie='';

async function ensureDatabase(){
  const pool=new pg.Pool({connectionString:dbUrl});
  try{
    await pool.query('DROP SCHEMA IF EXISTS public CASCADE');
    await pool.query('CREATE SCHEMA public');
    await pool.query('GRANT ALL ON SCHEMA public TO public');
  }finally{await pool.end()}
}

async function waitForHealth(){
  const deadline=Date.now()+20000;
  let last='';
  while(Date.now()<deadline){
    if(server.exitCode!=null)throw new Error('server exited '+server.exitCode+' '+last);
    try{
      const r=await fetch(`http://127.0.0.1:${port}/api/health`);
      if(r.ok)return;
      last='health '+r.status;
    }catch(e){last=e.message}
    await new Promise(r=>setTimeout(r,200));
  }
  throw new Error('server did not become ready: '+last);
}

async function req(method,path,body,raw){
  const headers={};
  if(cookie)headers.cookie=cookie;
  let b;
  if(raw){headers['content-type']=raw.type||'application/octet-stream';b=raw.buf}
  else if(body!==undefined){headers['content-type']='application/json';b=JSON.stringify(body)}
  const r=await fetch(`http://127.0.0.1:${port}${path}`,{method,headers,body:b});
  const sc=r.headers.get('set-cookie');
  if(sc){const m=/lp_session=([^;]*)/.exec(sc);if(m)cookie=m[1]?`lp_session=${m[1]}`:''}
  const text=await r.text();
  let json;try{json=JSON.parse(text)}catch{json=null}
  return {status:r.status,json,text};
}

test.before(async()=>{
  await ensureDatabase();
  server=spawn(process.execPath,['src/server.js'],{
    cwd:backendRoot,
    env:{...process.env,DATABASE_URL:dbUrl,PORT:String(port),FILES_DIR:filesDir,FRONTEND_DIR:join(repoRoot,'frontend/dist/server'),COOKIE_SECURE:'false'},
    stdio:['ignore','pipe','pipe']
  });
  server.stdout.on('data',d=>process.stdout.write(d));
  server.stderr.on('data',d=>process.stderr.write(d));
  await waitForHealth();
});

test.after(async()=>{
  if(server)server.kill('SIGTERM');
});

test('environment values may be quoted', async()=>{
  const {parseEnvAssignment}=await import('../src/config.js');
  assert.deepEqual(parseEnvAssignment('DATABASE_URL="postgres://leakproof:p%40ss@localhost:5432/leakproof"'),['DATABASE_URL','postgres://leakproof:p%40ss@localhost:5432/leakproof']);
  assert.deepEqual(parseEnvAssignment("PORT='8080'"),['PORT','8080']);
  assert.equal(parseEnvAssignment('# comment'),null);
  assert.deepEqual(parseEnvAssignment('export COOKIE_SECURE=true'),['COOKIE_SECURE','true']);
});

test('health, homepage, setup, documents, files, permissions and views', async()=>{
  const health=await req('GET','/api/health');
  assert.equal(health.status,200);
  assert.equal(health.json.ok,true);
  assert.equal(health.json.version,pkgVersion);
  assert.match(health.json.version,/^\d+\.\d+\.\d+/);

  const home=await req('GET','/');
  assert.equal(home.status,200);
  assert.match(home.text,/Leak-Proof Pumps/);
  assert.match(home.text,/rel="icon"/);
  assert.match(home.text,/id="appVer"/);
  /* the page fills the footer from /api/health; the HTML must not bake the version in */
  assert.doesNotMatch(home.text,new RegExp('v'+pkgVersion.replace(/\./g,'\\.')));

  const status=await req('GET','/api/auth/status');
  assert.equal(status.json.hasMembers,false);

  const salt=crypto.randomBytes(16).toString('hex');
  const hash=crypto.pbkdf2Sync('secret1',Buffer.from(salt,'utf8'),150000,32,'sha256').toString('hex');
  const setup=await req('POST','/api/setup',{id:'madmin1',name:'Owner',loginId:'admin',role:'member',hash,salt,access:{edit:true}});
  assert.equal(setup.status,200);
  assert.equal(setup.json.me.role,'admin');
  assert.match(setup.json.me.hash,/^fp:/);
  assert.equal(setup.json.me.salt,undefined);
  assert.match(cookie,/lp_session=/);

  const again=await req('POST','/api/setup',{id:'m2',name:'X',loginId:'other',hash,salt});
  assert.equal(again.status,409);

  const put=await req('PUT','/api/c/enquiries/e1',{enqNo:'LP/ENQ/2026/001',date:'15.12.2026',engineer:'Ali',customer:{name:'ACME'},lines:[{id:'l1',type:'repair'}]});
  assert.equal(put.status,200);
  assert.equal(put.json.data.customer.name,'ACME');

  const job=await req('PUT','/api/c/jobs/j1',{v:3,kind:'repair',gen:{jobNo:'JO-2026-001',customerName:'ACME',inspectionDate:'32.13.2026'},enq:{id:'e1'}});
  assert.equal(job.status,200);

  const claim1=await req('POST','/api/numbers/LP%2FENQ%2F2026%2F001/claim',{});
  const claim2=await req('POST','/api/numbers/LP%2FENQ%2F2026%2F001/claim',{});
  assert.equal(claim1.json.claimed,true);
  assert.equal(claim2.json.claimed,false);

  const file=await req('POST','/api/files',undefined,{type:'image/jpeg',buf:Buffer.from([0xff,0xd8,0xff,0xd9])});
  assert.equal(file.status,200);
  const blob=await fetch(`http://127.0.0.1:${port}${file.json.url}`,{headers:{cookie}});
  assert.equal(blob.status,200);
  assert.equal((await blob.arrayBuffer()).byteLength,4);

  const usage=await req('GET','/api/files/usage');
  assert.equal(usage.json.files,1);

  const pool=new pg.Pool({connectionString:dbUrl});
  try{
    const view=await pool.query('SELECT job_no, inspection_date FROM v_jobs');
    assert.equal(view.rows[0].job_no,'JO-2026-001');
    assert.equal(view.rows[0].inspection_date,null);
    const enq=await pool.query('SELECT customer FROM v_enquiries');
    assert.equal(enq.rows[0].customer,'ACME');
  }finally{await pool.end()}

  const badOrigin=await fetch(`http://127.0.0.1:${port}/api/c/jobs/j9`,{method:'PUT',headers:{'content-type':'application/json',cookie,origin:'not a url'},body:'{}'});
  assert.equal(badOrigin.status,403);
  const csrf=await fetch(`http://127.0.0.1:${port}/api/c/jobs/j9`,{method:'PUT',headers:{'content-type':'application/json',cookie,origin:'https://evil.example'},body:'{}'});
  assert.equal(csrf.status,403);

  const memberSalt=crypto.randomBytes(16).toString('hex');
  const memberHash=crypto.pbkdf2Sync('sara-secret',Buffer.from(memberSalt,'utf8'),150000,32,'sha256').toString('hex');
  const member=await req('PUT','/api/c/members/msara',{name:'Sara',loginId:'sara',role:'member',active:true,hash:memberHash,salt:memberSalt,access:{edit:false,modules:{sales:true}}});
  assert.equal(member.status,200);

  const changed=await req('POST','/api/auth/password',{oldPassword:'secret1',newPassword:'secret2'});
  assert.equal(changed.status,200);
  await req('POST','/api/auth/logout',{});
  cookie='';
  const oldPw=await req('POST','/api/auth/login',{loginId:'admin',password:'secret1'});
  assert.equal(oldPw.status,401);
  const login=await req('POST','/api/auth/login',{loginId:'admin',password:'secret2',keep:true});
  assert.equal(login.status,200);

  const adminCookie=cookie;
  cookie='';
  const sara=await req('POST','/api/auth/login',{loginId:'sara',password:'sara-secret'});
  assert.equal(sara.status,200);
  const denied=await req('PUT','/api/c/jobs/j2',{kind:'repair',gen:{jobNo:'JO-2026-002'}});
  assert.equal(denied.status,403);
  const readable=await req('GET','/api/c/jobs');
  assert.equal(readable.status,200);
  assert.equal(readable.json.length,1);

  cookie='';
  const anon=await req('GET','/api/c/jobs');
  assert.equal(anon.status,401);
  cookie=adminCookie;
  const exp=await req('GET','/api/export');
  assert.equal(exp.status,200);
  assert.ok(exp.json.collections.jobs.length>=1);
  assert.ok(exp.json.collections.members.length>=2);
});
