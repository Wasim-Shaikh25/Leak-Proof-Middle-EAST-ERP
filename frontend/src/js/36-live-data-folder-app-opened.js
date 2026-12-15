/* ---------- Live data folder (app opened as a file in Chrome / Edge) ---------- */
const FD={root:null,on:false,pending:null,known:new Map(),urls:new Map(),dirty:new Set(),timer:null,chain:Promise.resolve(),poll:null,err:false,last:0,booted:false,phT:null};
const FD_SUB='Leak Proof App Data',FD_MAN='lp-data.json',FD_PH='photos';
const FD_PIX='data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
const FD_KEYS={};FD_KEYS[LS]={p:'reports',d:1};FD_KEYS[MLS]={p:'users',d:1};FD_KEYS[SLS]={p:'store',d:2};
const fdSeg=s=>String(s).replace(/[^A-Za-z0-9_-]/g,c=>'~'+c.charCodeAt(0).toString(16)+'~');
const fdUnseg=s=>String(s).replace(/~([0-9a-f]+)~/g,(_,h)=>String.fromCharCode(parseInt(h,16)));
const fdNewId=()=>'fdp-'+uid()+Math.random().toString(36).slice(2,6);
function fdParse(k){const raw=localStorage.getItem(k);if(raw==null)return{ok:true,obj:{}};try{const o=JSON.parse(raw);return{ok:!!o&&typeof o==='object',obj:o&&typeof o==='object'?o:{}}}catch(_){return{ok:false,obj:{}}}}
function fdFilesOf(k,obj){const c=FD_KEYS[k],out=new Map();
  if(c.d===1){for(const id in obj)if(obj[id]!==undefined)out.set(c.p+'/'+fdSeg(id)+'.json',JSON.stringify(obj[id]))}
  else for(const col in obj){const v=obj[col];if(v&&typeof v==='object')for(const id in v)if(v[id]!==undefined)out.set(c.p+'/'+fdSeg(col)+'/'+fdSeg(id)+'.json',JSON.stringify(v[id]))}
  return out}
function fdKeyOf(path){const top=path.split('/')[0];for(const k in FD_KEYS)if(FD_KEYS[k].p===top)return k;return null}
function fdLoc(obj,k,path){const p=path.split('/');if(FD_KEYS[k].d===1)return{o:obj,id:fdUnseg(p[1].slice(0,-5))};
  const col=fdUnseg(p[1]);if(!obj[col]||typeof obj[col]!=='object')obj[col]={};return{o:obj[col],id:fdUnseg(p[2].slice(0,-5))}}
async function fdDirAt(parts,create){let h=FD.root;for(const p of parts)h=await h.getDirectoryHandle(p,{create});return h}
async function fdWrite(path,data){const parts=path.split('/');const name=parts.pop();const d=await fdDirAt(parts,true);
  const fh=await d.getFileHandle(name,{create:true});const w=await fh.createWritable();await w.write(data);await w.close();
  const f=await fh.getFile();return{t:f.lastModified,sz:f.size}}
async function fdDel(path){const parts=path.split('/');const name=parts.pop();try{const d=await fdDirAt(parts,false);await d.removeEntry(name)}catch(_){}}
async function fdScan(){const out=new Map();
  async function walk(d,pre,depth){for await(const [n,h] of d.entries()){
    if(h.kind==='directory'){if(depth>0)await walk(h,pre+n+'/',depth-1)}
    else if(depth===0&&/\.json$/i.test(n)&&!/^\./.test(n)){try{out.set(pre+n,await h.getFile())}catch(_){}}}}
  for(const k in FD_KEYS){const c=FD_KEYS[k];let d=null;try{d=await FD.root.getDirectoryHandle(c.p)}catch(_){continue}await walk(d,c.p+'/',c.d-1)}
  return out}
/* folder → app. initial: combine with what this computer already has (newer copy of a record wins) */
async function fdPull(initial){const files=await fdScan();const objs={},ch=new Set();const get=k=>objs[k]||(objs[k]=fdParse(k).obj);
  for(const [path,f] of files){const k=fdKeyOf(path);if(!k||(!initial&&FD.dirty.has(k)))continue;const kn=FD.known.get(path);
    if(kn&&kn.t===f.lastModified&&kn.sz===f.size)continue;
    let txt;try{txt=await f.text()}catch(_){continue}
    if(kn&&kn.s===txt){kn.t=f.lastModified;kn.sz=f.size;continue}
    let val;try{val=JSON.parse(txt)}catch(_){continue}/* half-synced file: read again next time */
    const L=fdLoc(get(k),k,path);const rec={s:txt,t:f.lastModified,sz:f.size};
    if(initial&&L.o[L.id]!==undefined){const loc=L.o[L.id];
      if(JSON.stringify(loc)===txt){FD.known.set(path,rec);continue}
      if(+((loc&&loc.updatedAt)||0)>+((val&&val.updatedAt)||0)){FD.known.set(path,rec);continue}}
    L.o[L.id]=val;FD.known.set(path,rec);ch.add(k)}
  if(!initial)for(const path of [...FD.known.keys()]){if(files.has(path))continue;const k=fdKeyOf(path);if(!k||FD.dirty.has(k))continue;
    const L=fdLoc(get(k),k,path);delete L.o[L.id];FD.known.delete(path);ch.add(k)}
  for(const k of ch)localStorage._setRaw(k,JSON.stringify(objs[k]));
  return ch}
/* app → folder: only records that changed are written */
async function fdPush(k){const P=fdParse(k);if(!P.ok)return;const files=fdFilesOf(k,P.obj);const pre=FD_KEYS[k].p+'/';
  for(const [path,txt] of files){const kn=FD.known.get(path);if(kn&&kn.s===txt)continue;const r=await fdWrite(path,txt);FD.known.set(path,{s:txt,t:r.t,sz:r.sz})}
  for(const path of [...FD.known.keys()])if(path.startsWith(pre)&&!files.has(path)){await fdDel(path);FD.known.delete(path)}}
function fdSchedule(){clearTimeout(FD.timer);FD.timer=setTimeout(fdFlush,500);fdStat()}
function fdFlush(){clearTimeout(FD.timer);FD.timer=null;
  return FD.chain=FD.chain.then(async()=>{if(!FD.on||!FD.dirty.size)return;const ks=[...FD.dirty];FD.dirty.clear();let bad=false;
    for(const k of ks){try{await fdPush(k)}catch(e){console.error(e);bad=true;FD.dirty.add(k)}}
    FD.err=bad;if(!bad)FD.last=Date.now();fdStat()}).catch(()=>{})}
function fdTick(){if(!FD.on)return;if(FD.dirty.size){if(!FD.timer)fdFlush();return}
  FD.chain=FD.chain.then(async()=>{if(!FD.on||FD.dirty.size)return;
    try{const ch=await fdPull(false);await fdPhotoScan();if(FD.err){FD.err=false;fdStat()}if(ch.size)fdRefresh(ch)}
    catch(e){if(!FD.err){FD.err=true;fdStat()}}}).catch(()=>{})}
localStorage._hook=k=>{if(!FD.on||!FD_KEYS[k])return false;FD.dirty.add(k);fdSchedule();return true};
/* photos are kept as separate .jpg files in the folder */
async function fdPhotoScan(){let d=null;try{d=await FD.root.getDirectoryHandle(FD_PH)}catch(_){return}
  for await(const [n,h] of d.entries()){if(h.kind!=='file'||!/\.jpe?g$/i.test(n))continue;const id=n.replace(/\.jpe?g$/i,'');if(FD.urls.has(id))continue;
    try{const f=await h.getFile();FD.urls.set(id,URL.createObjectURL(f));fdFix(id)}catch(_){}}}
function fdFix(id){const ph=FD_PIX+'#'+id,u=FD.urls.get(id);if(!u)return;document.querySelectorAll('img').forEach(im=>{if(im.getAttribute('src')===ph)im.src=u})}
function fdUrl(id){const u=FD.urls.get(id);if(u)return u;if(FD.on){clearTimeout(FD.phT);FD.phT=setTimeout(()=>{FD.chain=FD.chain.then(fdPhotoScan).catch(()=>{})},300)}return FD_PIX+'#'+id}
src=(f=>p=>String(p).startsWith('fdp-')?fdUrl(String(p)):f(p))(src);
storeCanvas=(f=>async function(c){if(!(mode==='local'&&FD.on))return f(c);
  const du=await canvasOut(c,1600,.8);const b=await (await fetch(du)).blob();const id=fdNewId();
  await fdWrite(FD_PH+'/'+id+'.jpg',b);FD.urls.set(id,URL.createObjectURL(b));return id})(storeCanvas);
async function fdMigratePhotos(){const P=fdParse(LS);if(!P.ok)return 0;const o=P.obj;let n=0;
  for(const id in o){const d=o[id];if(!d||typeof d!=='object')continue;const todo=[];
    eachPhotoList(d,(x,k)=>x[k].forEach((p,i)=>{if(typeof p==='string'&&/^data:image\//.test(p))todo.push([x[k],i,p])}));
    for(const [arr,i,p] of todo){try{const b=await (await fetch(p)).blob();const nid=fdNewId();await fdWrite(FD_PH+'/'+nid+'.jpg',b);FD.urls.set(nid,URL.createObjectURL(b));arr[i]=nid;n++}catch(_){}}}
  if(n)localStorage.setItem(LS,JSON.stringify(o));return n}
/* bring the open screens up to date after another computer changed the folder */
function fdRefresh(ch){if(mode!=='local')return;
  if(ch.has(MLS)){const all=mlsAll();members=Object.keys(all).map(id=>Object.assign({},all[id],{id}));membersLoaded=true;onMembers()}
  if(ch.has(SLS)){storeLocalLoad();onStore()}
  if(ch.has(LS)){const all=lsAll();jobs=Object.keys(all).map(id=>({id,data:all[id]}));if(current&&dirty&&!jobs.find(j=>j.id===current.id))jobs.push({id:current.id,data:current.data});onRemote()}}
async function fdStart(root){FD.root=root;FD.known.clear();FD.dirty.clear();FD.err=false;
  await fdPull(true);FD.on=true;FD.pending=null;
  await fdPhotoScan();await fdMigratePhotos();
  for(const k in FD_KEYS)FD.dirty.add(k);await fdFlush();
  try{await fdWrite(FD_MAN,JSON.stringify({app:'Leak Proof App',format:1,note:'Live data of the Leak Proof app. Do not edit, move or rename these files by hand.',updated:new Date().toISOString()},null,1))}catch(_){}
  if(!FD.poll){FD.poll=setInterval(()=>{if(!document.hidden)fdTick()},4000);window.addEventListener('focus',()=>fdTick())}
  fdRefresh(new Set(Object.keys(FD_KEYS)));fdStat()}
function fdStop(){FD.on=false;FD.root=null;FD.known.clear();FD.dirty.clear();clearTimeout(FD.timer);FD.timer=null}
function fdText(){if(FD.err)return['Folder not reachable – saved on this PC only',true];if(FD.dirty.size||FD.timer)return['Saving to folder…',false];return[`Saved to folder “${FD.root.name}”`,false]}
function fdStat(){if(!FD.on)return;const [t,w]=fdText();setStatus(t,w);if(view==='backup'){const el=document.getElementById('fdLast');if(el)el.textContent=fdLastTxt()}}
function fdLastTxt(){if(!FD.last)return '';const d=new Date(FD.last);return 'Last saved '+d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'})}
setStatus=(f=>function(t,w){if(FD.on&&mode==='local'&&t==='Saved on this device'){const r=fdText();t=r[0];w=r[1]}f(t,w)})(setStatus);
async function fdChoose(){let h;try{h=await window.showDirectoryPicker({id:'lp-live',mode:'readwrite'})}
  catch(e){if(e&&e.name!=='AbortError')toast('This browser cannot keep data in a folder. Open the app file in Google Chrome or Microsoft Edge on a computer.',6000);return}
  let root=h;let isData=h.name===FD_SUB;if(!isData){try{await h.getFileHandle(FD_MAN);isData=true}catch(_){}}
  if(!isData)root=await h.getDirectoryHandle(FD_SUB,{create:true});
  await fdConnect(root,isData?`Now using the app data in “${h.name}”.`:`Data is now saved live in “${h.name}/${FD_SUB}”.`)}
async function fdConnect(root,msg){if(dirty)await flush();if(FD.on)fdStop();setStatus('Opening data folder…');
  try{await fdStart(root);await idbSet('fdDir',root);toast(msg,5000)}
  catch(e){console.error(e);fdStop();setStatus('Saved on this device');toast('The folder could not be used. Check that it is not read-only and try again.',6000)}
  fdRerender()}
async function fdReconnect(){const h=FD.pending;if(!h)return fdChoose();let p='denied';try{p=await h.requestPermission({mode:'readwrite'})}catch(_){}
  if(p!=='granted'){toast('The folder was not allowed. Click Reconnect again and choose Allow.',5000);return}
  await fdConnect(h,`Reconnected to “${h.name}”.`)}
async function fdOff(){if(dirty)await flush();await fdFlush();fdStop();FD.pending=null;await idbSet('fdDir',null);
  const ok=localStorage._mirror(Object.keys(FD_KEYS));setStatus('Saved on this device');
  toast(ok?'The app no longer uses the folder. The folder keeps its copy, and the photos stay there.':'Stopped using the folder. There is more data than this browser can hold, so connect a folder again to keep working safely.',7000);fdRerender()}
function fdRerender(){if(view==='backup')renderBackupView();else if(view==='gate')renderGate();else if(view==='home')renderHome()}
function fdSectionHtml(){const admin=me&&perm().admin;
  if(!fsOK())return `<section class="bksec"><h2 class="tbl">Live data folder</h2><div class="note">${crossFrame?'Inside Claude the app saves to its own online storage. ':''}To save the app's data live into a folder of your choice, open the downloaded app file in <b>Google Chrome</b> or <b>Microsoft Edge</b> on a computer.</div></section>`;
  const how=`<p class="hint">The app makes a folder named “${FD_SUB}” inside the one you pick, with a file for every report, enquiry, PO, stock item and user, and the photos as .jpg files. Every change is written there within a second. Pick a OneDrive, Google Drive or shared network folder, and every computer that opens the app with the same folder sees the others' changes within a few seconds.</p>`;
  if(FD.on)return `<section class="bksec" id="fdSec"><h2 class="tbl">Live data folder</h2><div class="bkrow fdok"><div><span class="lbl">Data is saved live in</span><b class="fold">${esc(FD.root.name)}</b><small id="fdLast">${esc(fdLastTxt())}</small>${FD.err?'<small class="req">The folder cannot be reached right now. Changes are kept on this PC and written as soon as it is back.</small>':''}</div>${admin?'<button class="ghost" id="fdPick" type="button">Change folder…</button>':''}</div>${admin?'<div class="btns"><button class="ghost" id="fdOff" type="button">Stop using the folder</button></div>':''}${how}</section>`;
  if(FD.pending)return `<section class="bksec" id="fdSec"><h2 class="tbl">Live data folder</h2><div class="bkrow"><div><span class="lbl">Data folder (not connected)</span><b class="fold">${esc(FD.pending.name)}</b><small class="req">Changes are only being saved on this PC until you reconnect.</small></div><button class="primary" id="fdRe" type="button">Reconnect</button></div>${admin?'<div class="btns"><button class="ghost" id="fdPick" type="button">Choose another folder…</button><button class="ghost" id="fdOff" type="button">Stop using the folder</button></div>':''}${how}</section>`;
  return `<section class="bksec" id="fdSec"><h2 class="tbl">Live data folder</h2><p>Right now the app saves only inside this browser. Choose a folder to keep all the data there, live, as files you can see and back up.</p>${admin?'<div class="btns"><button class="primary" id="fdPick" type="button">Choose data folder…</button></div>':'<p class="hint">Ask your admin to choose the data folder.</p>'}${how}<p class="hint">If the folder already has app data from another computer, both are combined and the newer copy of each record is kept.</p></section>`}
renderBackupView=(f=>function(){f.apply(this,arguments);if(mode!=='local')return;const top=app.querySelector('.rtop');if(top)top.insertAdjacentHTML('afterend',fdSectionHtml())})(renderBackupView);
renderGate=(f=>function(){f.apply(this,arguments);if(mode!=='local'||!fsOK()||!membersLoaded||!document.getElementById('gateForm'))return;
  const setup=!members.length;let h;
  if(FD.on)h=`<p class="hint">Data folder: <b>${esc(FD.root.name)}</b></p>`;
  else if(FD.pending)h=`<p class="hint">Your data folder <b>${esc(FD.pending.name)}</b> is not connected.</p><button class="primary" type="button" id="fdRe">Reconnect folder</button>`;
  else h=`<p class="hint">${setup?'<b>Company data already in a folder?</b> Open that folder instead of creating a new admin account.':'<b>Data kept in a shared folder?</b> Open it here.'}</p><button class="ghost" type="button" id="fdPick">Open data folder…</button>`;
  app.insertAdjacentHTML('beforeend',`<div class="gate fdg">${h}</div>`)})(renderGate);
function fdAsk(h,go){view='fdask';app.innerHTML=`<div class="gate"><h1>Open your data folder</h1><p class="hint">This app keeps its data in the folder <b>${esc(h.name)}</b>. The browser asks for your OK each time the app is opened.</p><button class="primary" type="button" id="fdAskYes">Open “${esc(h.name)}”</button><button class="ghost" type="button" id="fdAskNo">Continue on this PC only</button></div>`;
  document.getElementById('fdAskYes').onclick=async()=>{let p='denied';try{p=await h.requestPermission({mode:'readwrite'})}catch(_){}
    if(p!=='granted'){toast('The folder was not allowed. Click the button again and choose Allow.',5000);return}
    setStatus('Opening data folder…');try{await fdStart(h)}catch(e){console.error(e);fdStop();FD.pending=h;toast('The data folder could not be opened. Working on this PC only.',6000)}go()};
  document.getElementById('fdAskNo').onclick=()=>{FD.pending=h;go();toast('Changes are saved on this PC only. Reconnect the folder from Backup & restore.',6000)}}
startLocal=(f=>async function(){if(!FD.booted){FD.booted=true;let h=null;if(fsOK())try{h=await idbGet('fdDir')}catch(_){}
    if(h){let p='prompt';try{p=await h.queryPermission({mode:'readwrite'})}catch(_){}
      if(p==='granted'){setStatus('Opening data folder…');try{await fdStart(h)}catch(e){console.error(e);fdStop();FD.pending=h;toast('The data folder could not be opened. Working on this PC only.',6000)}}
      else{fdAsk(h,()=>f());return}}}
  f()})(startLocal);
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('#fdPick,#fdRe,#fdOff');if(!t)return;e.preventDefault();e.stopPropagation();
  if(t.id==='fdPick')fdChoose();else if(t.id==='fdRe')fdReconnect();else fdOff()},true);
window.addEventListener('beforeunload',()=>{if(FD.on&&(FD.dirty.size||FD.timer))fdFlush()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&FD.on){if(dirty)flush();setTimeout(fdFlush,30)}});

