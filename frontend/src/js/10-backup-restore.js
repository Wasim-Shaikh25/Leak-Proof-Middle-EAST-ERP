/* ---------- Backup & restore ---------- */
const BK_DATA='App data (for restore)';
const safeName=s=>String(s||'').replace(/[\u2010-\u2015]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'').replace(/[^\x20-\x7E]/g,'').replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,' ').trim().slice(0,120);
function eachPhotoList(o,fn){if(!o||typeof o!=='object')return;if(Array.isArray(o)){o.forEach(x=>eachPhotoList(x,fn));return}
  for(const k in o){if(k==='photos'&&Array.isArray(o[k]))fn(o,k);else if(o[k]&&typeof o[k]==='object')eachPhotoList(o[k],fn)}}
function photoRefs(data){const out=new Set();eachPhotoList(data,(o,k)=>o[k].forEach(p=>{if(typeof p==='string'&&!p.startsWith('data:'))out.add(p)}));return [...out]}
function hasDone(d){const n=d.done;if(has(n.preparedBy)||has(n.date)||has(n.completionDate)||has(n.assembled.text)||n.assembled.photos.length||has(n.test.text)||n.test.photos.length)return true;
  return d.comps.some(c=>c.done&&(has(c.done.text)||(c.done.photos||[]).length))}
function hasQuote(d){const q=d.quote;if(['quoteNo','enquiryNo','price','svcRate'].some(k=>has(q[k]))||q.extra.length)return true;if(d.supply&&d.supply.items.some(i=>has(i.price)))return true;return Object.values(q.items||{}).some(o=>o&&(has(o.rate)||has(o.boq)))}
async function buildBackup(prog,list,opts){opts=opts||{};const z=new JSZip();const used=new Set(),roots=new Set();
  const put=(path,blob)=>{const dot=path.lastIndexOf('.');let n=path,i=2;while(used.has(n))n=`${path.slice(0,dot)} (${i++})${path.slice(dot)}`;used.add(n);z.file(n,blob)};
  const fname=(nm,ext)=>safeName(nm.replace(/_/g,' ').replace(/\.(docx|xlsx)$/,''))+ext;
  list=list.slice().sort((a,b)=>String(norm(a.data).gen.jobNo).localeCompare(String(norm(b.data).gen.jobNo)));
  const stats={jobs:list.length,insp:0,done:0,cert:0,quote:0,photos:0,failed:0};
  for(let i=0;i<list.length;i++){const j=list[i];const d=norm(j.data);const tag=list.length>1?`${i+1}/${list.length} `:'';
    let root=safeName(d.gen.jobNo)||'Untitled report',k=2;while(roots.has(root))root=`${safeName(d.gen.jobNo)||'Untitled report'} (${k++})`;roots.add(root);
    const IR=`${root}/Inspection Report`,CR=`${root}/Completion Report`,QT=`${root}/Quotation`,AD=`${root}/${BK_DATA}`;z.folder(IR);z.folder(CR);z.folder(QT);
    if(d.kind!=='supply'||d.route==='inhouse')try{prog(`${tag}Inspection report`);const r=await buildWordFile(clone(d),false,t=>prog(tag+t));put(`${IR}/${fname(r.name,'.docx')}`,r.blob);stats.insp++}catch(e){console.error(e);stats.failed++}
    if(hasDone(d))try{prog(`${tag}Completion report`);const r=await buildWordFile(clone(d),true,t=>prog(tag+t));put(`${CR}/${fname(r.name,'.docx')}`,r.blob);stats.done++}catch(e){console.error(e);stats.failed++}
    if(hasCert(d))try{prog(`${tag}Warranty certificate`);const r=await buildCertFile(clone(d));put(`${root}/Warranty Certificate/${fname(r.name,'.docx')}`,r.blob);stats.cert++}catch(e){console.error(e);stats.failed++}
    if(perm().prices&&hasQuote(d))for(const kind of (d.kind==='supply'||lhKind(d)!=='rcg'?['gs']:['cost','po']))try{prog(`${tag}Quotation`);const r=await buildQuoteFile(clone(d),kind);
      const nm=kind==='gs'?(has(d.quote.quoteNo)?'Quotation '+d.quote.quoteNo:'Quotation'):r.name;put(`${QT}/${fname(nm,'.xlsx')}`,r.blob);stats.quote++}catch(e){console.error(e);stats.failed++}
    const refs=photoRefs(j.data);
    for(let p=0;p<refs.length;p++){prog(`${tag}Photos ${p+1}/${refs.length}`);try{const res=await fetch(src(refs[p]));if(!res.ok)throw 0;z.file(`${AD}/photos/${refs[p]}.jpg`,await res.blob());stats.photos++}catch(e){stats.failed++}}
    z.file(`${AD}/data.json`,JSON.stringify({app:'leakproof-seal-reports',version:1,exportedAt:new Date().toISOString(),jobs:[{id:j.id,data:j.data}]}));
    z.file(`${AD}/READ ME.txt`,'This folder lets the Seal Inspection Reports app rebuild this JO with its photos.\r\nTo restore: open the app, tap "Restore backup" and choose the backup ZIP file (keep it zipped).\r\nThe Word and Excel files in the other folders are ready to open, print or send.\r\n')}
  if(opts.extras){try{prog('Store & settings…');await extrasFiles(z,BK_EXTRA,perm())}catch(e){console.error(e);stats.failed++}}
  if(opts.raw)return{z,stats};
  prog('Zipping…');const blob=await z.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:5}});return{blob,stats}}
async function runBackup(btn,one){if(!window.JSZip){toast('Backup could not load. Check your connection and reload.');return}
  const src0=typeof one==='string'?jobs.find(j=>j.id===one):(one&&current?{id:current.id,data:current.data}:null);const list=one?(src0?[{id:src0.id,data:null}]:[]):visJobs();if(!list.length){toast('There are no reports to back up yet.');return}
  const label=btn.textContent;btn.disabled=true;const prog=t=>{btn.textContent=t};
  try{if(dirty)await flush();if(one)list[0].data=clone(src0.data);
    const {blob,stats}=await buildBackup(prog,list,one?{}:{extras:true});if(!one)try{localStorage.setItem('lp-lastbk',`${today()} ${new Date().toTimeString().slice(0,5)} → ZIP download`)}catch(_){}const dt=new Date();const stamp=`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
    const name=one?(safeName(norm(list[0].data).gen.jobNo)||'Untitled report')+'.zip':`Seal Reports Backup.zip`;
    const msg=one?`Backup saved as ${name}.`+(stats.failed?` ${stats.failed} item(s) could not be included.`:''):`Backup saved: ${stats.jobs} JO folder${stats.jobs===1?'':'s'}, ${stats.insp} inspection, ${stats.done} completion, ${stats.cert} certificate, ${stats.quote} quotation file${stats.quote===1?'':'s'}.`+(stats.failed?` ${stats.failed} item(s) could not be included.`:'');
    const c=window.claude;let dl=null;try{dl=c&&c.use?await c.use('downloads'):null}catch(_){}
    if(dl){try{await lpSave(dl,{filename:name,data:blob});toast(msg,7000)}catch(e){const k=e&&e.code;if(k==='too_large')toast('The backup is too large for this save. Back up one JO at a time instead.',7000);else if(k!=='declined')toast(k==='rate_limited'?'A save is already open. Try again in a moment.':'The backup could not be saved here.')}}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);toast(msg,7000)}
  }catch(e){console.error(e);toast('Backup failed. Try again.')}
  btn.disabled=false;btn.textContent=label}
const restorePicker=document.createElement('input');restorePicker.type='file';restorePicker.accept='.zip,application/zip';restorePicker.hidden=true;document.body.appendChild(restorePicker);
restorePicker.addEventListener('change',()=>{const f=restorePicker.files[0];if(!f)return;restoreRun(async()=>JSZip.loadAsync(await f.arrayBuffer()),document.getElementById('bkRestZip')||document.getElementById('restoreBk'),'file')});
async function restoreRun(getZip,btn,label){const orig=btn?btn.textContent:'';const prog=t=>{if(btn)btn.textContent=t};if(btn)btn.disabled=true;
  try{if(!window.JSZip)throw new Error('nozip');prog('Reading backup…');const z=await getZip(prog);
    const jfs=Object.keys(z.files).filter(k=>/(^|\/)App data \(for restore\)\/data\.json$/.test(k));const hasX=Object.keys(z.files).some(k=>/(^|\/)App data \(for restore\)\/(store|members)\.json$/.test(k));if(!jfs.length&&!hasX){toast(`This ${label} does not contain a backup from this app. Choose the backup folder itself, or a folder that contains it.`,7000);return}
    let added=0,skipped=0,phOk=0,phFail=0,n=0;
    for(const jf of jfs){const root=jf.slice(0,jf.length-'data.json'.length);const B=JSON.parse(await z.file(jf).async('string'));if(!B||!Array.isArray(B.jobs))continue;
      for(const j of B.jobs){n++;if(!j||!j.id||!j.data)continue;if(jobs.some(x=>x.id===j.id)){skipped++;continue}
        prog(`Restoring ${n}…`);const data=j.data;const map={};
        for(const ref of photoRefs(data)){const pf=z.file(`${root}photos/${ref}.jpg`);if(!pf){phFail++;continue}
          try{const blob=new Blob([await pf.async('arraybuffer')],{type:'image/jpeg'});map[ref]=await storeCanvas(await fileToCanvas(blob));phOk++}catch(e){phFail++}}
        const nv=new Set(Object.values(map));eachPhotoList(data,(o,k)=>{o[k]=o[k].map(p=>map[p]||p).filter(p=>p.startsWith('data:')||nv.has(p))});
        await writeDoc(j.id,data);if(!jobs.some(x=>x.id===j.id))jobs.push({id:j.id,data});added++}}
    const X=await restoreExtras(z,prog);
    if(view==='backup')renderBackupView();else renderHome();toast(`Restored ${added} JO${added===1?'':'s'}`+(phOk?` with ${phOk} photos`:'')+(X.items||X.moves?`, ${X.items} stock item${X.items===1?'':'s'} and ${X.moves} stock movement${X.moves===1?'':'s'}`:'')+(X.members?`, ${X.members} member${X.members===1?'':'s'}`:'')+(skipped?`. ${skipped} JO${skipped===1?'':'s'} already in the app were left as they are`:'')+(phFail?`. ${phFail} photo(s) could not be restored`:'')+'.',9000)
  }catch(e){console.error(e);toast(`Could not read this backup ${label}.`,6000)}
  finally{if(btn&&document.body.contains(btn)){btn.disabled=false;btn.textContent=orig}if(mode==='db')setStatus(dirty?'Unsaved…':'Saved');else if(mode==='local')setStatus('Saved on this device')}}

