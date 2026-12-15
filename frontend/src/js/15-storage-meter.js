/* ---------- Storage meter ---------- */
let stUsage=null,stAt=0;
const fmtB=b=>b>=1073741824?(b/1073741824).toFixed(2)+' GB':b>=1048576?(b/1048576).toFixed(1)+' MB':Math.max(0,Math.round(b/1024))+' KB';
async function loadUsage(force){if(!force&&stUsage&&Date.now()-stAt<60000)return stUsage;const r={};
  if(mode==='db'&&assets){try{const L=await assets.list();r.ph=L.usage}catch(e){r.err=true}}
  else if(mode!=='db'){let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=(k.length+(localStorage.getItem(k)||'').length)*2}}catch(e){}r.local={bytes:n,maxBytes:5*1048576}}
  const sizes=jobs.map(j=>{try{return JSON.stringify(j.data||{}).length}catch(e){return 0}});r.jobs=jobs.length;r.textBytes=sizes.reduce((a,b)=>a+b,0);r.maxDoc=sizes.length?Math.max(...sizes):0;
  const big=jobs[sizes.indexOf(r.maxDoc)];r.bigNo=big?norm(big.data).gen.jobNo:'';r.stock=stock.length;r.moves=moves.length;r.members=members.length;
  stUsage=r;stAt=Date.now();return r}
const pct=(a,b)=>b>0?Math.min(100,a/b*100):0;
const lvl=p=>p>=85?'hi':p>=60?'mid':'';
function meterRow(label,used,max,detail){const p=pct(used,max);return `<div class="meter"><div class="mlab"><b>${label}</b><span>${detail}</span></div><div class="mbar ${lvl(p)}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}" aria-label="${esc(label)}"><i style="width:${p.toFixed(1)}%"></i></div></div>`}
async function fillStorageChip(){const el=document.getElementById('stChip');if(!el)return;const r=await loadUsage();const c=document.getElementById('stChip');if(!c)return;
  const u=r.ph||r.local;if(!u){c.textContent='Storage';return}const p=pct(u.bytes,u.maxBytes);c.className='stchip '+lvl(p);c.innerHTML=`Storage <b>${p<1&&u.bytes>0?'<1':Math.round(p)}%</b> used<i style="width:${p.toFixed(1)}%"></i>`}
async function renderStorage(){view='storage';app.innerHTML=`<div class="rtop"><button class="back" id="sgBack">‹ Back</button><h1>Storage</h1><button class="ghost" id="sgRef">Refresh</button></div><p class="hint">Checking storage…</p>`;
  const go=()=>{renderHome();window.scrollTo(0,0)};document.getElementById('sgBack').onclick=go;
  const r=await loadUsage(true);if(view!=='storage')return;const u=r.ph,L=r.local;const docMax=262144;
  app.innerHTML=`<div class="rtop"><button class="back" id="sgBack">‹ Back</button><h1>Storage</h1><button class="ghost" id="sgRef">Refresh</button></div>
  <div class="stcard">
  ${u?meterRow('Photos &amp; files',u.bytes,u.maxBytes,`${fmtB(u.bytes)} of ${fmtB(u.maxBytes)} used · ${fmtB(Math.max(0,u.maxBytes-u.bytes))} free`)+meterRow('Number of photos &amp; files',u.files,u.maxFiles,`${u.files.toLocaleString()} of ${u.maxFiles.toLocaleString()}`)
     :L?meterRow('This device',L.bytes,L.maxBytes,`${fmtB(L.bytes)} of about ${fmtB(L.maxBytes)} · reports are saved only on this device`)
     :`<p class="hint">Photo storage figures are not available right now${r.err?' (could not reach storage)':''}.</p>`}
  ${meterRow('Largest single report',r.maxDoc,docMax,`${fmtB(r.maxDoc)} of ${fmtB(docMax)} limit per report${r.bigNo?' · '+esc(r.bigNo):''}`)}
  <div class="stnums"><div><span>Reports &amp; enquiries</span><b>${r.jobs}</b></div><div><span>Report text &amp; tables</span><b>${fmtB(r.textBytes)}</b></div><div><span>Stock items</span><b>${r.stock}</b></div><div><span>Stock movements</span><b>${r.moves}</b></div><div><span>Members</span><b>${r.members}</b></div></div></div>
  <h2 class="tbl">When storage gets full</h2><ul class="sttips"><li>Photos take almost all the space. Use <b>Production → Back up all reports</b>, keep the ZIP safe, then delete old finished jobs to free space.</li>
  <li>A single report holds up to ${fmtB(docMax)} of text. If one gets close, split it into two reports.</li><li>For much more space (for example 1 TB), the app needs to move to your own storage such as OneDrive or a server you control.</li></ul>`;
  document.getElementById('sgBack').onclick=go;document.getElementById('sgRef').onclick=()=>renderStorage()}

