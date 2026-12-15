/* ---------- Own-server mode hooks (active only when server-adapter.js is loaded) ---------- */
/* In own-server mode the back end checks passwords, so login / first-admin setup / password change go to the API.
   Everything else (reading and saving data, photos, document numbers) goes through the same `db` and `assets`
   interfaces the app already uses, provided by server-adapter.js. */
if(window.LPAPI){
  const synced=()=>{if(me)setStatus(canWrite?'Synced':'View only')};
  onMembers=(f=>function(){const r=f.apply(this,arguments);synced();return r})(onMembers);
  gateSubmit=(f=>async function(kind){if(kind!=='login'){const r=await f.apply(this,arguments);if(kind==='setup'&&me){me=Object.assign({},me,{hash:await LPAPI.fp(me.hash)});delete me.salt;sessSet(me,true);synced()}return r}
    const err=document.getElementById('gErr');const btn=document.querySelector('#gateForm button[type=submit]');const v=id=>(document.getElementById(id)||{}).value||'';
    err.textContent='';btn.disabled=true;
    try{const keep=!!(document.getElementById('gKeep')||{}).checked;const m=await LPAPI.login(v('gId').trim(),v('gPw'),keep);
      me=m;members=[m];membersLoaded=true;sessSet(m,keep);applyPerms();renderHome();window.scrollTo(0,0);toast('Signed in as '+m.name);synced();LPAPI.reload()}
    catch(e){btn.disabled=false;err.textContent=e.status===403?'This account is switched off. Ask your admin.':e.status===429?'Too many wrong attempts. Try again in a minute.':e.code==='network'?'Cannot reach the server. Check the connection.':'Login ID or password is wrong.'}})(gateSubmit);
  renderPwd=(f=>function(){f.apply(this,arguments);const F=document.getElementById('pwForm');if(!F)return;
    F.onsubmit=async e=>{e.preventDefault();const g=id=>document.getElementById(id).value;const er=document.getElementById('pErr');er.textContent='';
      if(g('pNew').length<6){er.textContent='Use at least 6 characters.';return}if(g('pNew')!==g('pNew2')){er.textContent='The two new passwords do not match.';return}
      try{const m=await LPAPI.changePassword(g('pOld'),g('pNew'));let keep=false;try{keep=!!localStorage.getItem(SESS)}catch(_){}me=m;sessSet(m,keep);renderHome();toast('Password changed.')}
      catch(err){er.textContent=err.status===401||err.status===400?'Current password is wrong.':'Could not save. Try again.'}}})(renderPwd);
  signOut=(f=>function(){LPAPI.logout();return f.apply(this,arguments)})(signOut);
  renderGate=(f=>function(){const r=f.apply(this,arguments);const x=document.getElementById('gReset');if(x)x.outerHTML='<p class="hint">Forgot the admin password? The server owner can reset it with <code>npm run reset-admin</code>.</p>';return r})(renderGate);
}
