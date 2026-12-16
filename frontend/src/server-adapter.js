/* Leak Proof App – own-server adapter.
   Loaded BEFORE the app script in the server build. It gives the app the same `window.claude.use('db' | 'assets' | 'user')`
   interfaces it uses inside Claude, backed by the Leak Proof back end (REST + Server-Sent Events, cookie session). */
(function(){
  'use strict';
  const API='/api';
  const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
  async function req(method,path,body,raw){let r;
    try{r=await fetch(API+path,{method,credentials:'same-origin',headers:raw?{'Content-Type':body.type||'application/octet-stream'}:body!=null?{'Content-Type':'application/json'}:{},body:raw?body:body!=null?JSON.stringify(body):undefined})}
    catch(e){throw Object.assign(new Error('Cannot reach the server.'),{code:'network',status:0})}
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw Object.assign(new Error(j.error||('Server error '+r.status)),{status:r.status,code:r.status===401?'unauthenticated':r.status===403?'not_granted':r.status===413?'invalid_request':r.status===429?'rate_limited':'failed'});
    return j}
  let status={hasMembers:true,me:null};const W={};let es=null;
  const ready=req('GET','/auth/status').then(s=>{status=s}).catch(()=>{});
  const emitT={};
  function emit(n){clearTimeout(emitT[n]);emitT[n]=setTimeout(()=>{const w=W[n];if(!w||!w.cb)return;w.cb({docs:[...w.map.values()].map(d=>({id:d.id,data:()=>clone(d.data)}))})},30)}
  async function load(n){const w=W[n];
    try{const L=await req('GET','/c/'+n);w.map=new Map(L.map(d=>[d.id,d]));emit(n)}
    catch(e){if(e.status===401){w.map=new Map(n==='members'&&status.hasMembers?[['_signin',{id:'_signin',data:{name:'',loginId:'',role:'member',active:false,hash:'-'}}]]:[]);emit(n)}
      else if(w.err)w.err(e)}}
  function events(){if(es)try{es.close()}catch(_){}es=new EventSource(API+'/events');
    es.onopen=()=>{Object.keys(W).forEach(load)};
    es.onmessage=ev=>{let m;try{m=JSON.parse(ev.data)}catch(_){return}const w=W[m.c];if(!w)return;if(m.op==='del')w.map.delete(m.id);else w.map.set(m.id,{id:m.id,data:m.data});emit(m.c)}}
  async function reload(){status=await req('GET','/auth/status').catch(()=>status);await Promise.all(Object.keys(W).map(load));if(status.me)events()}
  const db={
    collection(n){return{onSnapshot(cb,err){W[n]=W[n]||{map:new Map()};W[n].cb=cb;W[n].err=err;ready.then(()=>load(n)).then(()=>{if(status.me&&!es)events()});return()=>{if(W[n])W[n].cb=null}}}},
    doc(path){const i=path.indexOf('/');const c=path.slice(0,i),id=path.slice(i+1);
      return{
        async set(d){if(c==='members'&&!status.me&&!status.hasMembers){const r=await req('POST','/setup',Object.assign({id},d));status.me=r.me;status.hasMembers=true;await reload();return}
          const r=await req('PUT',`/c/${c}/${encodeURIComponent(id)}`,d);if(W[c]){W[c].map.set(id,{id,data:r.data});emit(c)}},
        async delete(){await req('DELETE',`/c/${c}/${encodeURIComponent(id)}`);if(W[c]){W[c].map.delete(id);emit(c)}},
        async get(){try{const r=await req('GET',`/c/${c}/${encodeURIComponent(id)}`);return{exists:true,data:()=>clone(r.data)}}catch(e){if(e.status===404)return{exists:false,data:()=>null};throw e}},
        async acquire(){if(c!=='numbers')return{acquired:true};const r=await req('POST',`/numbers/${encodeURIComponent(id)}/claim`,{});return{acquired:!!r.claimed}}}}};
  const assets={
    async upload(blob){const r=await req('POST','/files',blob,true);return r},
    async delete(ref){const id=String(ref).replace(/^.*\/_blob\//,'');try{await req('DELETE','/files/'+encodeURIComponent(id));return{deleted:true}}catch(_){return{deleted:false}}},
    async list(){const u=await req('GET','/files/usage');return{assets:[],usage:u}}};
  const user={async isOwner(){await ready;return !status.hasMembers},async can(){return true}};
  window.claude={use:async n=>{await ready;return n==='db'?db:n==='assets'?assets:n==='user'?user:null}};
  window.LPAPI={
    async login(loginId,password,keep){const r=await req('POST','/auth/login',{loginId,password,keep:!!keep});status.me=r.me;return r.me},
    async logout(){try{await req('POST','/auth/logout',{})}catch(_){}status.me=null;if(es){es.close();es=null}setTimeout(reload,50)},
    async changePassword(oldPassword,newPassword){const r=await req('POST','/auth/password',{oldPassword,newPassword});status.me=r.me;return r.me},
    async fp(hash){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(hash)));return 'fp:'+[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,24)},
    reload};
  const verEl=document.getElementById('appVer');
  if(verEl)fetch(API+'/health',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(j=>{
    const v=j&&j.version;if(typeof v!=='string'||!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(v))return;
    verEl.textContent='v'+v;verEl.hidden=false}).catch(()=>{});
})();
