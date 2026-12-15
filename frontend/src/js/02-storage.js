/* ---------- storage ---------- */
function lsAll(){try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}}
function lsSave(id,data){const all=lsAll();if(data===null)delete all[id];else all[id]=data;try{localStorage.setItem(LS,JSON.stringify(all));return true}catch(e){toast('This device is out of storage space. Remove some photos.');return false}}
function schedule(){dirty=true;setStatus('Unsaved…');clearTimeout(saveTimer);saveTimer=setTimeout(flush,700)}
function flush(){clearTimeout(saveTimer);if(!current)return Promise.resolve();const id=current.id;const data=clone(current.data);data.updatedAt=Date.now();
  saveChain=saveChain.then(()=>writeDoc(id,data));return saveChain}
async function writeDoc(id,data){setStatus('Saving…');
  if(mode==='db'){try{await db.doc('jobs/'+id).set(data);if(current&&current.id===id)dirty=false;setStatus('Saved')}catch(e){handleWriteErr(e)}}
  else{if(lsSave(id,data)){if(current&&current.id===id)dirty=false;setStatus('Saved on this device')}const j=jobs.find(x=>x.id===id);if(j)j.data=data;else jobs.push({id,data})}}
function handleWriteErr(e){const c=e&&e.code;if(c==='invalid_argument'||c==='not_granted'){platformWrite=false;canWrite=false;setStatus('View only',true);toast('You have view-only access to these reports.');if(view==='job')renderJob()}
  else if(c==='quota_exceeded'){setStatus('Storage full',true);toast('Storage is full. Delete old reports or photos.')}
  else if(c==='invalid_request'){setStatus('Not saved',true);toast('This report is too large to save. Split it into two reports.')}
  else{setStatus('Not saved, retrying',true);setTimeout(()=>{if(dirty)flush()},2500)}}

