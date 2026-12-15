/* ---------- Backup & restore (folder or ZIP) ---------- */
const BK_EXTRA='_Store & settings';
let bkDir=null,fsBlocked=false,crossFrame=false;
try{crossFrame=window.self!==window.top&&!window.top.location.href}catch(_){crossFrame=true}
const fsOK=()=>typeof window.showDirectoryPicker==='function'&&!fsBlocked&&!crossFrame;
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open('lp-app',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function idbGet(k){try{const d=await idb();return await new Promise(res=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)})}catch(e){return null}}
async function idbSet(k,v){try{const d=await idb();await new Promise(res=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=res;t.onerror=res})}catch(e){}}
(async()=>{if(typeof window.showDirectoryPicker==='function'){const h=await idbGet('bkDir');if(h)bkDir=h}})();
const lastBk=()=>{try{return localStorage.getItem('lp-lastbk')||''}catch(_){return ''}};
const stampNow=()=>{const d=new Date();return `${stamp8()} ${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`};
function renderBackupView(){view='backup';const P=perm();const lb=lastBk();
  const folderBlock=fsOK()?`<div class="bkrow"><div><span class="lbl">Backup folder</span><b class="fold">${bkDir?esc(bkDir.name):'Not chosen yet'}</b>${lb?`<small>Last backup: ${esc(lb)}</small>`:''}</div><button class="ghost" id="bkPick">${bkDir?'Change folder…':'Choose folder…'}</button></div>
     <div class="btns">${bkDir?'<button class="primary" id="bkFolder">Back up to this folder</button>':''}<button class="ghost" id="bkZip">Download backup as ZIP</button></div>
     <p class="hint">Each backup replaces the previous one inside a single folder named “Seal Reports Backup”. The old copy is only removed after the new one has been fully saved.</p>`
    :`<div class="note"><b>Choosing a folder isn't available here.</b> ${crossFrame?'Browsers only let an app write straight into a folder when it runs on its own, not inside Claude.':'This browser cannot write into folders (phones and Safari / Firefox).'} The backup is saved as one ZIP file named <i>Seal Reports Backup.zip</i> instead. To replace the previous one, turn on <i>“Ask where to save each file before downloading”</i> in your browser's download settings, save into the same folder and choose <i>Replace</i> when asked. Otherwise the browser adds (1), (2)… to the name. Right-click the ZIP and choose <i>Extract All</i> to get the folders.${crossFrame?' In the downloaded copy of the app opened in Chrome or Edge on a computer, you can choose a folder directly.':''}</div>
     <div class="btns"><button class="primary" id="bkZip">Download backup as ZIP</button></div>${lb?`<p class="hint">Last backup: ${esc(lb)}</p>`:''}`;
  app.innerHTML=`<div class="rtop"><button class="back" id="bkBack">‹ Back</button><h1>Backup &amp; restore</h1></div>
  ${P.exports?`<section class="bksec"><h2 class="tbl">Back up</h2>${folderBlock}
    <ul class="sttips"><li>A folder for every job number with its Inspection Report, Completion Report and Test cum Warranty Certificate (Word), Quotation (Excel) and photos.</li><li>${hasStoreMod()?'Stock list and stock movements (Excel), plus ':''}an <i>App data (for restore)</i> folder the app reads back.</li><li>Includes the ${visJobs().length} report${visJobs().length===1?'':'s'} you can see.${P.admin?' Member logins are included too.':''}</li></ul></section>`:''}
  ${canWrite?`<section class="bksec"><h2 class="tbl">Restore / extract data</h2><p>Bring reports, photos${hasStoreMod()?', stock':''}${P.admin?' and members':''} back into the app from a backup.</p>
    <div class="btns"><button class="primary" id="bkRestDir">Choose backup folder…</button><button class="ghost" id="bkRestZip">Choose backup ZIP…</button></div>
    <p class="hint">Pick an extracted backup folder (or a folder that contains several). Anything already in the app is kept as it is; only missing reports, items and members are added.${/iPhone|iPad|Android/i.test(navigator.userAgent)?' Phones usually cannot pick folders; use the ZIP option.':''}</p></section>`:''}
  ${!P.exports&&!canWrite?'<p class="hint">Your account cannot back up or restore. Ask your admin.</p>':''}`;
  document.getElementById('bkBack').onclick=()=>{renderHome();window.scrollTo(0,0)}}
async function pickBackupFolder(){try{const h=await window.showDirectoryPicker({id:'lp-backup',mode:'readwrite'});bkDir=h;await idbSet('bkDir',h);renderBackupView();toast(`Backups will be saved in “${h.name}”.`)}
  catch(e){if(e&&e.name==='AbortError')return;console.error(e);fsBlocked=true;renderBackupView();toast('This browser did not allow choosing a folder. Use the ZIP backup instead.',6000)}}
const BK_FINAL='Seal Reports Backup',BK_TMP='Seal Reports Backup (updating)';
async function copyDir(src,dst,prog){for await(const [n,h] of src.entries()){if(h.kind==='directory')await copyDir(h,await dst.getDirectoryHandle(n,{create:true}),prog);
  else{const fh=await dst.getFileHandle(n,{create:true});const w=await fh.createWritable();await w.write(await h.getFile());await w.close()}}}
async function writeToDir(dir,path,blob){const parts=path.split('/').filter(Boolean);const name=parts.pop();let d=dir;for(const p of parts)d=await d.getDirectoryHandle(p,{create:true});
  const fh=await d.getFileHandle(name,{create:true});const w=await fh.createWritable();await w.write(blob);await w.close()}
async function backupToFolder(btn){if(!bkDir){pickBackupFolder();return}if(!window.JSZip){toast('Backup could not load. Check your connection and reload.');return}
  try{if(bkDir.queryPermission){let p=await bkDir.queryPermission({mode:'readwrite'});if(p!=='granted')p=await bkDir.requestPermission({mode:'readwrite'});if(p!=='granted'){toast('Permission to save in that folder was not given.');return}}}catch(e){}
  const list=visJobs();const label=btn.textContent;btn.disabled=true;const prog=t=>{btn.textContent=t};
  try{if(dirty)await flush();const {z,stats}=await buildBackup(prog,list.map(j=>({id:j.id,data:clone(j.data)})),{extras:true,raw:true});
    const when=`${today()} ${new Date().toTimeString().slice(0,5)}`;
    z.file('Backup info.txt',`Leak-Proof Pumps & Seals ME – app backup\r\nMade: ${when}\r\nBy: ${me?me.name:''}\r\nJobs: ${stats.jobs}\r\nThis folder is replaced by every new backup.\r\nTo restore: open the app → Backup & restore → Choose backup folder → pick this folder.\r\n`);
    try{await bkDir.removeEntry(BK_TMP,{recursive:true})}catch(_){}
    const names=Object.keys(z.files).filter(k=>!z.files[k].dir);let i=0;
    for(const k of names){i++;prog(`Saving ${i}/${names.length}…`);await writeToDir(bkDir,BK_TMP+'/'+k,await z.file(k).async('blob'))}
    prog('Replacing old backup…');try{await bkDir.removeEntry(BK_FINAL,{recursive:true})}catch(_){}
    const tmpH=await bkDir.getDirectoryHandle(BK_TMP);let moved=false;
    try{if(typeof tmpH.move==='function'){await tmpH.move(bkDir,BK_FINAL);moved=true}}catch(_){}
    if(!moved){await copyDir(tmpH,await bkDir.getDirectoryHandle(BK_FINAL,{create:true}),prog);try{await bkDir.removeEntry(BK_TMP,{recursive:true})}catch(_){}}
    try{localStorage.setItem('lp-lastbk',`${when} → ${bkDir.name}/${BK_FINAL}`)}catch(_){}
    renderBackupView();toast(`Backup updated: ${stats.jobs} job${stats.jobs===1?'':'s'} in “${bkDir.name}/${BK_FINAL}”. The previous backup was replaced.`+(stats.failed?` ${stats.failed} item(s) could not be included.`:''),8000)}
  catch(e){console.error(e);btn.disabled=false;btn.textContent=label;toast('Backup to the folder failed. Check the folder is still there, or use the ZIP backup.',7000)}}
async function extrasFiles(z,R,P){const out=[];
  if(hasStoreMod()&&(stock.length||moves.length||pos.length||suppliers.length))out.push(['store.json',JSON.stringify({app:'leakproof-seal-reports',kind:'store',exportedAt:new Date().toISOString(),stock,moves,pos,suppliers})]);
  if(allowedMods().includes('sales')&&(enqList.length||visitList.length||oaList.length))out.push(['sales.json',JSON.stringify({app:'leakproof-seal-reports',kind:'sales',exportedAt:new Date().toISOString(),enquiries:enqList,visits:visitList,orders:oaList,quotes:quoteList,settings:salesSet})]);
  if(allowedMods().includes('dispatch')&&(dns.length||invoices.length||customers.length))out.push(['dispatch.json',JSON.stringify({app:'leakproof-seal-reports',kind:'dispatch',exportedAt:new Date().toISOString(),dns,invoices,customers,settings:dpSettings})]);
  if(P.admin&&members.length)out.push(['members.json',JSON.stringify({app:'leakproof-seal-reports',kind:'members',exportedAt:new Date().toISOString(),members})]);
  out.forEach(([n,t])=>z.file(`${R}/${BK_DATA}/${n}`,t));
  if(hasStoreMod()&&stock.length){try{z.file(`${R}/Stock List ${stamp8()}.xlsx`,await stockWorkbook())}catch(e){console.error(e)}}return out.length}
const folderPicker=document.createElement('input');folderPicker.type='file';folderPicker.multiple=true;folderPicker.setAttribute('webkitdirectory','');folderPicker.hidden=true;document.body.appendChild(folderPicker);
folderPicker.addEventListener('change',()=>{const fs=[...folderPicker.files];if(!fs.length)return;const keep=fs.filter(f=>/App data \(for restore\)\//.test(f.webkitRelativePath||f.name));
  restoreRun(async()=>{const z=new JSZip();keep.forEach(f=>z.file(f.webkitRelativePath||f.name,f));return z},document.getElementById('bkRestDir'),'folder')});
async function restoreExtras(z,prog){const r={items:0,moves:0,members:0};const P=perm();
  for(const k of Object.keys(z.files).filter(k=>/(^|\/)App data \(for restore\)\/store\.json$/.test(k))){if(!hasStoreMod())break;prog('Restoring stock…');
    const S=JSON.parse(await z.file(k).async('string'));for(const s of (S.stock||[])){if(!s||!s.id||stock.some(x=>x.id===s.id))continue;await sSet('stock',s.id,s);r.items++}
    for(const m of (S.moves||[])){if(!m||!m.id||moves.some(x=>x.id===m.id))continue;await sSet('stockmoves',m.id,m);r.moves++}
    for(const x of (S.pos||[])){if(!x||!x.id||pos.some(y=>y.id===x.id))continue;await sSet('pos',x.id,x);pos.push(x)}for(const x of (S.suppliers||[])){if(!x||!x.id||suppliers.some(y=>y.id===x.id))continue;await sSet('suppliers',x.id,x);suppliers.push(x)}}
  for(const k of Object.keys(z.files).filter(k=>/(^|\/)App data \(for restore\)\/sales\.json$/.test(k))){if(!allowedMods().includes('sales'))break;prog('Restoring sales…');const S=JSON.parse(await z.file(k).async('string'));
    for(const [coll,list,key] of [['enquiries',enqList,'enquiries'],['visits',visitList,'visits'],['orders',oaList,'orders'],['equotes',quoteList,'quotes']])for(const x of (S[key]||[])){if(!x||!x.id||list.some(y=>y.id===x.id))continue;await sSet(coll,x.id,x);list.push(x)}}
  for(const k of Object.keys(z.files).filter(k=>/(^|\/)App data \(for restore\)\/dispatch\.json$/.test(k))){if(!allowedMods().includes('dispatch'))break;prog('Restoring dispatch…');const S=JSON.parse(await z.file(k).async('string'));
    for(const [coll,list] of [['dns',dns],['invoices',invoices],['customers',customers]])for(const x of (S[coll]||[])){if(!x||!x.id||list.some(y=>y.id===x.id))continue;await sSet(coll,x.id,x);list.push(x)}
    if(perm().admin&&S.settings&&Object.keys(S.settings).length&&!Object.keys(dpSettings||{}).length){try{await sSet('settings','dispatch',S.settings);dpSettings=S.settings}catch(_){}}}
  for(const k of Object.keys(z.files).filter(k=>/(^|\/)App data \(for restore\)\/members\.json$/.test(k))){if(!P.admin)break;prog('Restoring members…');
    const M=JSON.parse(await z.file(k).async('string'));for(const m of (M.members||[])){if(!m||!m.id||members.some(x=>x.id===m.id||ckey(x.loginId)===ckey(m.loginId)))continue;await saveMember(m);r.members++}}
  return r}

