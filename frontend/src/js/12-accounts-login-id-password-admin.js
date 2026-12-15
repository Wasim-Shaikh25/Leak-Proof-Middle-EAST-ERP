/* ---------- Accounts: login ID + password, admin-managed access ---------- */
const MLS='lp-members-v1',SESS='lp-session-v1';
let me=null,members=[],membersLoaded=false,platformWrite=true,isOwnerViewer=false,permSig='',editing=null,failCount=0,lockUntil=0;
const ALLMODS={sales:true,production:true,purchase:true,store:true,dispatch:true,analytics:true};const FULL={scope:'all',jobs:[],customers:[],edit:true,prices:true,exports:true,del:true,modules:ALLMODS};
function perm(){if(!me)return{scope:'none',jobs:[],customers:[],edit:false,prices:false,exports:false,del:false,admin:false};
  if(me.role==='admin')return Object.assign({},FULL,{admin:true});const a=Object.assign({},FULL,{edit:false,prices:false,exports:false,del:false,scope:'selected'},me.access||{});a.modules=Object.assign({},ALLMODS,(me.access||{}).modules||{});if(!((me.access||{}).modules||{}).hasOwnProperty('purchase'))a.modules.purchase=a.modules.store;a.admin=false;return a}
const ckey=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
function canSee(j){const P=perm();if(P.scope==='all')return true;if(P.scope==='none')return false;const d=j.data||{};if(me&&d.createdBy===me.id)return true;
  if(P.scope==='selected')return (P.jobs||[]).includes(j.id);
  if(P.scope==='customer'){const c=ckey((d.gen||{}).customerName);return !!c&&(P.customers||[]).map(ckey).includes(c)}return false}
const visJobs=()=>jobs.filter(canSee);
function applyPerms(){const P=perm();canWrite=platformWrite&&!!P.edit;const b=document.body.classList;b.toggle('no-export',!P.exports);b.toggle('no-delete',!P.del);b.toggle('no-prices',!P.prices);
  const sig=JSON.stringify(P)+canWrite;const changed=sig!==permSig;permSig=sig;return changed}
/* password hashing (PBKDF2-SHA256) */
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function pwHash(pw,salt){if(!(window.crypto&&crypto.subtle))throw new Error('nocrypto');
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:150000,hash:'SHA-256'},k,256))}
const newSalt=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
/* storage */
function mlsAll(){try{return JSON.parse(localStorage.getItem(MLS))||{}}catch(e){return{}}}
async function saveMember(m){const data=clone(m);delete data.id;
  if(mode==='db'){await db.doc('members/'+m.id).set(data)}else{const all=mlsAll();all[m.id]=data;try{localStorage.setItem(MLS,JSON.stringify(all))}catch(e){}members=Object.keys(all).map(id=>Object.assign({},all[id],{id}));onMembers()}}
async function removeMember(id){if(mode==='db'){await db.doc('members/'+id).delete()}else{const all=mlsAll();delete all[id];try{localStorage.setItem(MLS,JSON.stringify(all))}catch(e){}members=Object.keys(all).map(i=>Object.assign({},all[i],{id:i}));onMembers()}}
function sessGet(){for(const st of [sessionStorage,localStorage]){try{const v=JSON.parse(st.getItem(SESS));if(v&&v.mid)return v}catch(e){}}return null}
function sessSet(m,keep){const v=JSON.stringify({mid:m.id,h:m.hash.slice(0,16)});try{sessionStorage.setItem(SESS,v)}catch(e){}try{if(keep)localStorage.setItem(SESS,v);else localStorage.removeItem(SESS)}catch(e){}}
function sessClear(){try{sessionStorage.removeItem(SESS)}catch(e){}try{localStorage.removeItem(SESS)}catch(e){}}
function restoreSession(){const s=sessGet();if(!s)return;const m=members.find(x=>x.id===s.mid);if(m&&m.active!==false&&String(m.hash||'').slice(0,16)===s.h)me=m;else sessClear()}
function signOut(msg){if(dirty)flush();me=null;sessClear();current=null;applyPerms();renderGate();window.scrollTo(0,0);if(msg)toast(msg,6000)}
function onMembers(){if(!membersLoaded)return;
  if(me){const m=members.find(x=>x.id===me.id);if(!m||m.active===false||m.hash!==me.hash){signOut(m&&m.active!==false?'Your password was changed. Please sign in again.':'Your access was changed by the admin. Please sign in again.');return}me=m}
  else restoreSession();
  const changed=applyPerms();
  if(!me){if(view!=='gate'||!document.getElementById('gateForm'))renderGate();return}
  if(view==='gate'||view==='loading'){renderHome();return}
  if(view==='home'){renderHome();return}
  if(view==='members'){renderMembers();return}
  if(view==='job'&&current&&changed){if(!canSee({id:current.id,data:current.data})){current=null;renderHome();toast('You no longer have access to that report.');return}
    if(tab==='quote'&&!perm().prices)tab='insp';const y=window.scrollY;renderJob();window.scrollTo(0,y)}}
const admins=()=>members.filter(m=>m.role==='admin'&&m.active!==false);
/* ---- gate (setup / login / owner reset) ---- */
function renderGate(mode2){view='gate';current=null;const pen=document.getElementById('penBox');if(pen)pen.remove();
  if(!membersLoaded){app.innerHTML='<p class="hint">Loading…</p>';return}
  const setup=!members.length;const canSetup=mode!=='db'||isOwnerViewer;
  if(setup&&!canSetup){app.innerHTML=`<div class="gate"><h1>Accounts not set up yet</h1><p class="hint">The app owner needs to open the app once and create the admin account. Then the admin can give you a login ID and password.</p></div>`;return}
  if(setup||mode2==='reset'){const reset=!setup;
    app.innerHTML=`<form class="gate" id="gateForm" data-kind="${reset?'reset':'setup'}" autocomplete="off"><h1>${reset?'Reset admin password':'Create the admin account'}</h1>
    <p class="hint">${reset?'Only the app owner sees this. Choose the admin account and set a new password.':'You are the app owner. This admin account controls who can sign in and what each member can see. Keep the password safe.'}</p>
    ${reset?`<div class="f"><label for="gAdm">Admin account</label><select id="gAdm" class="sel">${admins().map(a=>`<option value="${esc(a.id)}">${esc(a.name)} (${esc(a.loginId)})</option>`).join('')}</select></div>`
      :`<div class="f"><label for="gName">Your name</label><input id="gName" required maxlength="60"></div><div class="f"><label for="gId">Login ID</label><input id="gId" required maxlength="40" autocapitalize="none" spellcheck="false" placeholder="e.g. admin"></div>`}
    <div class="f"><label for="gPw">${reset?'New password':'Password'}</label><input id="gPw" type="password" required minlength="6" autocomplete="new-password"></div>
    <div class="f"><label for="gPw2">Confirm password</label><input id="gPw2" type="password" required minlength="6" autocomplete="new-password"></div>
    <p class="gerr" id="gErr" role="alert"></p><button class="primary" type="submit">${reset?'Save new password':'Create admin account'}</button>${reset?'<button class="ghost" type="button" id="gBack">Back to sign in</button>':''}</form>`;
  }else{
    app.innerHTML=`<form class="gate" id="gateForm" data-kind="login"><h1>Sign in</h1><p class="hint">Use the login ID and password your admin gave you.</p>
    <div class="f"><label for="gId">Login ID</label><input id="gId" required autocomplete="username" autocapitalize="none" spellcheck="false"></div>
    <div class="f"><label for="gPw">Password</label><input id="gPw" type="password" required autocomplete="current-password"></div>
    <label class="cbx"><input type="checkbox" id="gKeep" checked> Keep me signed in on this device</label>
    <p class="gerr" id="gErr" role="alert"></p><button class="primary" type="submit">Sign in</button>
    ${isOwnerViewer?'<button class="linkbtn" type="button" id="gReset">Forgot the admin password?</button>':'<p class="hint">Forgot your password? Ask your admin to reset it.</p>'}</form>`}
  const f=document.getElementById('gateForm');const first=f.querySelector('input');first&&setTimeout(()=>first.focus(),30);
  f.onsubmit=e=>{e.preventDefault();gateSubmit(f.dataset.kind)};
  const r=document.getElementById('gReset');if(r)r.onclick=()=>renderGate('reset');const bk=document.getElementById('gBack');if(bk)bk.onclick=()=>renderGate()}
async function gateSubmit(kind){const err=document.getElementById('gErr');const btn=document.querySelector('#gateForm button[type=submit]');const v=id=>(document.getElementById(id)||{}).value||'';
  const fail=m=>{err.textContent=m;btn.disabled=false};err.textContent='';btn.disabled=true;
  try{if(kind==='login'){if(Date.now()<lockUntil)return fail(`Too many wrong attempts. Try again in ${Math.ceil((lockUntil-Date.now())/1000)} seconds.`);
      const m=members.find(x=>ckey(x.loginId)===ckey(v('gId')));const ok=m&&m.active!==false&&(await pwHash(v('gPw'),m.salt))===m.hash;
      if(!ok){failCount++;if(failCount>=5){lockUntil=Date.now()+30000;failCount=0}return fail(m&&m.active===false?'This account is switched off. Ask your admin.':'Login ID or password is wrong.')}
      failCount=0;me=m;sessSet(m,document.getElementById('gKeep').checked);applyPerms();renderHome();window.scrollTo(0,0);toast('Signed in as '+m.name);return}
    if(v('gPw').length<6)return fail('Use at least 6 characters for the password.');if(v('gPw')!==v('gPw2'))return fail('The two passwords do not match.');
    if(kind==='setup'){if(!v('gName').trim()||!v('gId').trim())return fail('Fill in your name and a login ID.');
      const salt=newSalt();const m={id:'m'+uid(),name:v('gName').trim(),loginId:v('gId').trim(),role:'admin',active:true,salt,hash:await pwHash(v('gPw'),salt),access:clone(FULL),createdAt:Date.now()};
      await saveMember(m);me=m;sessSet(m,true);applyPerms();renderHome();toast('Admin account created. Open “Members” to add your team.',6000);return}
    if(kind==='reset'){if(!isOwnerViewer)return fail('Only the app owner can do this.');const m=members.find(x=>x.id===v('gAdm'));if(!m)return fail('Choose an admin account.');
      const salt=newSalt();const n=Object.assign({},m,{salt,hash:await pwHash(v('gPw'),salt)});await saveMember(n);renderGate();toast('Admin password changed. Sign in with the new password.',6000);return}
  }catch(e){console.error(e);fail(e&&e.message==='nocrypto'?'This browser cannot sign in securely. Use an up-to-date browser.':'Could not save. Check your connection and try again.')}}
/* ---- account bar on home ---- */
function acctBar(){if(!me)return '';return `<div class="acct"><span>Signed in as <b>${esc(me.name)}</b>${me.role==='admin'?' · Admin':''}${canWrite?'':' · View only'}</span>
  ${me.role==='admin'?'<button class="stchip" id="stChip">Storage</button><button class="navy" id="mMembers">Members &amp; access</button>':''}${perm().exports||canWrite?'<button class="ghost" id="bkOpen2">Backup &amp; restore</button>':''}<button class="ghost" id="mPwd">Change password</button><button class="ghost" id="mOut">Sign out</button></div>`}
function renderPwd(){view='pwd';app.innerHTML=`<div class="rtop"><button class="back" id="pwBack">‹ Reports</button><h1>Change password</h1></div>
  <form class="gate" id="pwForm"><div class="f"><label for="pOld">Current password</label><input id="pOld" type="password" required autocomplete="current-password"></div>
  <div class="f"><label for="pNew">New password</label><input id="pNew" type="password" required minlength="6" autocomplete="new-password"></div>
  <div class="f"><label for="pNew2">Confirm new password</label><input id="pNew2" type="password" required minlength="6" autocomplete="new-password"></div>
  <p class="gerr" id="pErr" role="alert"></p><button class="primary" type="submit">Save password</button></form>`;
  document.getElementById('pwBack').onclick=()=>renderHome();
  document.getElementById('pwForm').onsubmit=async e=>{e.preventDefault();const g=id=>document.getElementById(id).value;const er=document.getElementById('pErr');er.textContent='';
    try{if((await pwHash(g('pOld'),me.salt))!==me.hash){er.textContent='Current password is wrong.';return}if(g('pNew').length<6){er.textContent='Use at least 6 characters.';return}if(g('pNew')!==g('pNew2')){er.textContent='The two new passwords do not match.';return}
      const salt=newSalt();const n=Object.assign({},me,{salt,hash:await pwHash(g('pNew'),salt)});let keep=false;try{keep=!!localStorage.getItem(SESS)}catch(_){}me=n;sessSet(n,keep);await saveMember(n);renderHome();toast('Password changed.')}catch(err){console.error(err);er.textContent='Could not save. Try again.'}}}
/* ---- members admin ---- */
function accessSummary(m){if(m.role==='admin')return 'Admin – full access to everything';const a=Object.assign({},FULL,{edit:false,prices:false,exports:false,del:false,scope:'selected'},m.access||{});
  const sc=a.scope==='all'?'All reports':a.scope==='customer'?`Customers: ${(a.customers||[]).join(', ')||'none chosen'}`:`${(a.jobs||[]).length} selected report${(a.jobs||[]).length===1?'':'s'} + own`;
  const mo=Object.assign({},ALLMODS,a.modules||{});return [MODS.filter(x=>mo[x[0]]).map(x=>x[1]).join(' + ')||'No modules',sc,a.edit?'Can edit':'View only',a.prices?'Sees prices':'No prices',a.exports?'Can download':'No downloads',a.del?'Can delete':''].filter(Boolean).join(' · ')}
function renderMembers(){if(!me||me.role!=='admin'){renderHome();return}view='members';
  const list=members.slice().sort((a,b)=>(a.role==='admin'?0:1)-(b.role==='admin'?0:1)||String(a.name).localeCompare(String(b.name)));
  app.innerHTML=`<div class="rtop"><button class="back" id="mbBack">‹ Reports</button><h1>Members &amp; access</h1><button class="primary" id="mbAdd">Add member</button></div>
  <p class="hint">Each member signs in with the login ID and password you give them. Choose which reports they can see and what they can do. Changes apply straight away.</p>
  <div class="mlist">${list.map(m=>`<div class="mcard${m.active===false?' off':''}"><div class="mtop"><b>${esc(m.name)}</b><span class="pill ${m.role==='admin'?'Quoted':''}">${m.role==='admin'?'Admin':'Member'}</span>${m.active===false?'<span class="pill">Switched off</span>':''}${m.id===me.id?'<span class="pill">You</span>':''}</div>
    <div class="meta">Login ID: <b>${esc(m.loginId)}</b></div><div class="meta">${esc(accessSummary(m))}</div>
    <div class="mbtns"><button class="ghost" data-medit="${esc(m.id)}">Edit access</button><button class="ghost" data-mpw="${esc(m.id)}">Reset password</button>${m.id!==me.id?`<button class="danger" data-mdel="${esc(m.id)}">Remove</button>`:''}</div></div>`).join('')}</div>`;
  document.getElementById('mbBack').onclick=()=>renderHome();document.getElementById('mbAdd').onclick=()=>{editing={id:'m'+uid(),name:'',loginId:'',role:'member',active:true,access:{scope:'selected',jobs:[],customers:[],edit:false,prices:false,exports:false,del:false},isNew:true};renderMemberEdit()};
  app.querySelectorAll('[data-medit]').forEach(b=>b.onclick=()=>{editing=clone(members.find(m=>m.id===b.dataset.medit));editing.access=Object.assign({scope:'selected',jobs:[],customers:[],edit:false,prices:false,exports:false,del:false},editing.access||{});renderMemberEdit()});
  app.querySelectorAll('[data-mpw]').forEach(b=>b.onclick=async()=>{const m=members.find(x=>x.id===b.dataset.mpw);const pw=prompt(`New password for ${m.name} (at least 6 characters):`);if(pw==null)return;if(pw.length<6){toast('Use at least 6 characters.');return}
    try{const salt=newSalt();const n=Object.assign({},m,{salt,hash:await pwHash(pw,salt)});if(m.id===me.id){let keep=false;try{keep=!!localStorage.getItem(SESS)}catch(_){}me=n;sessSet(n,keep)}await saveMember(n);toast(`Password for ${m.name} changed. Tell them the new password.`,6000)}catch(e){toast('Could not save. Try again.')}});
  app.querySelectorAll('[data-mdel]').forEach(b=>b.onclick=()=>arm(b,'Tap again to remove',async()=>{const m=members.find(x=>x.id===b.dataset.mdel);if(!m)return;if(m.role==='admin'&&admins().length<=1){toast('Keep at least one admin.');return}
    try{await removeMember(m.id);toast(m.name+' removed.')}catch(e){toast('Could not remove. Try again.')}}))}
function renderMemberEdit(){view='memberEdit';const m=editing,a=m.access;const all=jobs.map(j=>({id:j.id,d:norm(j.data)})).sort((x,y)=>(y.d.updatedAt||0)-(x.d.updatedAt||0));
  const custs=[...new Map(all.map(j=>[ckey(j.d.gen.customerName),j.d.gen.customerName.trim()]).filter(x=>x[0])).values()].sort();
  const ck=(id,label,on,hint)=>`<label class="cbx"><input type="checkbox" id="${id}"${on?' checked':''}> <span>${label}${hint?`<small>${hint}</small>`:''}</span></label>`;
  app.innerHTML=`<div class="rtop"><button class="back" id="meBack">‹ Members</button><h1>${m.isNew?'Add member':'Edit '+esc(m.name)}</h1></div>
  <form id="meForm" class="mform" autocomplete="off">
  <div class="grid plain"><div class="f"><label for="meName">Name</label><input id="meName" required maxlength="60" value="${esc(m.name)}"></div>
  <div class="f"><label for="meId">Login ID</label><input id="meId" required maxlength="40" autocapitalize="none" spellcheck="false" value="${esc(m.loginId)}"></div>
  ${m.isNew?`<div class="f"><label for="mePw">Password</label><input id="mePw" type="text" required minlength="6" placeholder="at least 6 characters"></div>`:''}
  <div class="f"><label for="meRole">Role</label><select id="meRole" class="sel"><option value="member"${m.role!=='admin'?' selected':''}>Member</option><option value="admin"${m.role==='admin'?' selected':''}>Admin (full access, manages members)</option></select></div></div>
  ${ck('meActive','Account switched on',m.active!==false,'Untick to block sign-in without removing the account.')}
  <div id="meAccess"${m.role==='admin'?' hidden':''}>
  <h2 class="tbl">Modules</h2><div class="opts">${MODS.map(([k,l])=>ck('meMod_'+k,l,(a.modules||ALLMODS)[k]!==false,k==='sales'?'Visit reports, enquiries, quotations, customer PO / LOI':k==='production'?'Inspection, completion and test &amp; warranty; marks material ready for dispatch':k==='purchase'?'Purchase orders, suppliers, Tally':k==='store'?'Stock list, stock in / out, parts needed, customer items':k==='dispatch'?'Delivery notes, invoices, customers, Tally':'Charts and figures for every module (amounts only with “see prices”)')).join('')}</div>
  <h2 class="tbl">Reports this member can see</h2>
  <div class="opts"><label class="cbx"><input type="radio" name="meScope" value="all"${a.scope==='all'?' checked':''}> <span>All reports</span></label>
  <label class="cbx"><input type="radio" name="meScope" value="selected"${a.scope==='selected'?' checked':''}> <span>Only the reports I tick below<small>They also always see reports they create themselves.</small></span></label>
  <label class="cbx"><input type="radio" name="meScope" value="customer"${a.scope==='customer'?' checked':''}> <span>All reports for chosen customers<small>Includes future reports for those customers.</small></span></label></div>
  <div id="meJobs"${a.scope==='selected'?'':' hidden'}><input class="search" id="meJq" type="search" placeholder="Filter by job no., tag, customer…"><div class="addbar" style="margin:0 0 8px"><button type="button" class="ghost" id="meAllOn">Tick all shown</button><button type="button" class="ghost" id="meAllOff">Untick all shown</button></div>
    <div class="jchk">${all.length?all.map(j=>`<label class="cbx" data-q="${esc([j.d.gen.jobNo,j.d.eqp.tagNo,j.d.gen.customerName].join(' ').toLowerCase())}"><input type="checkbox" class="meJob" value="${esc(j.id)}"${(a.jobs||[]).includes(j.id)?' checked':''}> <span><b>${esc(j.d.gen.jobNo||'Untitled report')}</b><small>${esc([j.d.eqp.tagNo,j.d.gen.customerName].filter(has).join(' · ')||'No tag or customer yet')}</small></span></label>`).join(''):'<p class="hint">No reports yet.</p>'}</div></div>
  <div id="meCust"${a.scope==='customer'?'':' hidden'}><div class="jchk">${custs.length?custs.map(c=>`<label class="cbx"><input type="checkbox" class="meCu" value="${esc(c)}"${(a.customers||[]).map(ckey).includes(ckey(c))?' checked':''}> <span>${esc(c)}</span></label>`).join(''):'<p class="hint">No customer names in reports yet.</p>'}</div></div>
  <h2 class="tbl">What this member can do</h2><div class="opts">
  ${ck('meEdit','Create and edit reports',a.edit,'Untick for view only.')}
  ${ck('mePrices','See quotation, prices and totals',a.prices,'Untick to hide the Quotation tab and all amounts.')}
  <div class="mgrbox"><b>Manager of</b> <small>Managers approve revisions of locked documents in their module.</small><div class="mgrticks">${[['sales','Sales','quotations &amp; repair cost sheets after PO / LOI'],['production','Production','inspection reports after PO / LOI; completion reports &amp; certificates after dispatch'],['purchase','Purchase',''],['store','Store',''],['dispatch','Dispatch','']].map(([k,l,h])=>`<label class="cbx" title="${h}"><input type="checkbox" id="meMgr_${k}" ${(a.mgr&&a.mgr[k])||a.approve===true?'checked':''}> ${l} manager</label>`).join('')}</div></div>
  ${ck('meAllEnq','See every sales engineer’s enquiries',a.allEnq,'Leave unticked for sales engineers: they then see only enquiries where they are the sales engineer (and ones they created), with their quotations, POs / LOIs and jobs. Admins and Sales managers always see all.')}${ck('meExp','Download Word / Excel files and back up',a.exports,'Includes the Enquiry register Excel.')}
  ${ck('meDel','Delete reports',a.del,'')}</div></div>
  <p class="gerr" id="meErr" role="alert"></p><div class="addbar"><button class="primary" type="submit">${m.isNew?'Add member':'Save changes'}</button><button class="ghost" type="button" id="meCancel">Cancel</button></div></form>`;
  const $=id=>document.getElementById(id);const back=()=>{editing=null;renderMembers();window.scrollTo(0,0)};$('meBack').onclick=back;$('meCancel').onclick=back;
  $('meRole').onchange=()=>{$('meAccess').hidden=$('meRole').value==='admin'};
  app.querySelectorAll('input[name=meScope]').forEach(r=>r.onchange=()=>{const s=app.querySelector('input[name=meScope]:checked').value;$('meJobs').hidden=s!=='selected';$('meCust').hidden=s!=='customer'});
  const jq=$('meJq');if(jq)jq.oninput=()=>{const q=jq.value.trim().toLowerCase();app.querySelectorAll('#meJobs .cbx').forEach(l=>l.hidden=!!q&&!l.dataset.q.includes(q))};
  const tick=on=>app.querySelectorAll('#meJobs .cbx').forEach(l=>{if(!l.hidden)l.querySelector('input').checked=on});if($('meAllOn')){$('meAllOn').onclick=()=>tick(true);$('meAllOff').onclick=()=>tick(false)}
  $('meForm').onsubmit=async e=>{e.preventDefault();const er=$('meErr');er.textContent='';const name=$('meName').value.trim(),lid=$('meId').value.trim(),role=$('meRole').value,active=$('meActive').checked;
    if(!name||!lid){er.textContent='Fill in the name and login ID.';return}
    if(members.some(x=>x.id!==m.id&&ckey(x.loginId)===ckey(lid))){er.textContent='That login ID is already used. Choose another.';return}
    const old=members.find(x=>x.id===m.id);if(old&&old.role==='admin'&&old.active!==false&&(role!=='admin'||!active)&&admins().length<=1){er.textContent='Keep at least one active admin.';return}
    if(m.id===me.id&&(role!=='admin'||!active)){er.textContent='You cannot remove your own admin access. Ask another admin.';return}
    const scope=app.querySelector('input[name=meScope]:checked').value;
    const access={scope,jobs:[...app.querySelectorAll('.meJob:checked')].map(i=>i.value),customers:[...app.querySelectorAll('.meCu:checked')].map(i=>i.value),edit:$('meEdit').checked,prices:$('mePrices').checked,approve:false,mgr:{sales:$('meMgr_sales').checked,production:$('meMgr_production').checked,purchase:$('meMgr_purchase').checked,store:$('meMgr_store').checked,dispatch:$('meMgr_dispatch').checked},allEnq:$('meAllEnq').checked,exports:$('meExp').checked,del:$('meDel').checked,modules:{sales:$('meMod_sales').checked,production:$('meMod_production').checked,purchase:$('meMod_purchase').checked,store:$('meMod_store').checked,dispatch:$('meMod_dispatch').checked,analytics:$('meMod_analytics').checked}};
    const n=Object.assign({},old||{},{id:m.id,name,loginId:lid,role,active,access});delete n.isNew;
    try{if(m.isNew){const pw=$('mePw').value;if(pw.length<6){er.textContent='Use at least 6 characters for the password.';return}n.salt=newSalt();n.hash=await pwHash(pw,n.salt);n.createdAt=Date.now()}
      await saveMember(n);if(m.id===me.id){me=n}editing=null;renderMembers();window.scrollTo(0,0);toast(m.isNew?`${name} added. Give them login ID “${lid}” and the password.`:`Access for ${name} saved.`,6000)}catch(err){console.error(err);er.textContent='Could not save. Check your connection and try again.'}}}

