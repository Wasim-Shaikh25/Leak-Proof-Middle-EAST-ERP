/* ---------- start ---------- */
function onRemote(){if(view==='home'){renderHome();return}
  if(view==='job'&&current&&!dirty&&!lb.classList.contains('open')&&!Object.keys(uploading).length){const j=jobs.find(x=>x.id===current.id);
    if(!j){renderHome();toast('This report was deleted');return}
    const ae=document.activeElement;if(ae&&ae.dataset&&ae.dataset.path)return;
    const nd=norm(j.data);if(JSON.stringify(nd)!==JSON.stringify(current.data)){current.data=nd;const y=window.scrollY;const open=[...app.querySelectorAll('details.sec')].map(x=>x.open);renderJob();app.querySelectorAll('details.sec').forEach((x,i)=>{if(open[i]!=null)x.open=open[i]});window.scrollTo(0,y)}}}
function startLocal(){mode='local';storeLocalLoad();{const all=mlsAll();members=Object.keys(all).map(id=>Object.assign({},all[id],{id}));membersLoaded=true;restoreSession();applyPerms()}const all=lsAll();jobs=Object.keys(all).map(id=>({id,data:all[id]}));setStatus('Saved on this device');renderHome()}
(async()=>{const c=window.claude;if(!c||!c.use){startLocal();return}
  try{db=await c.use('db')}catch(_){db=null}
  if(!db){startLocal();return}
  mode='db';
  try{assets=await c.use('assets')}catch(_){assets=null}
  try{const user=await c.use('user');if(user){isOwnerViewer=!!(await user.isOwner());const w=await user.can('data.write');if(w===false){platformWrite=false;canWrite=false;setStatus('View only')}}}catch(_){}
  db.collection('stock').onSnapshot(snap=>{stock=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});
  db.collection('stockmoves').onSnapshot(snap=>{moves=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});
  db.collection('pos').onSnapshot(snap=>{pos=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});db.collection('prs').onSnapshot(snap=>{prList=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});
  db.collection('suppliers').onSnapshot(snap=>{suppliers=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});db.collection('dns').onSnapshot(snap=>{dns=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});db.collection('invoices').onSnapshot(snap=>{invoices=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});db.collection('customers').onSnapshot(snap=>{customers=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});db.collection('settings').onSnapshot(snap=>{const x=snap.docs.find(d=>d.id==='dispatch');dpSettings=x?x.data():{};const y=snap.docs.find(d=>d.id==='sales');salesSet=y?y.data():{};onStore()},()=>{});db.collection('enquiries').onSnapshot(snap=>{enqList=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});db.collection('visits').onSnapshot(snap=>{visitList=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});db.collection('orders').onSnapshot(snap=>{oaList=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});db.collection('equotes').onSnapshot(snap=>{quoteList=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));onStore()},()=>{});
  db.collection('members').onSnapshot(snap=>{members=snap.docs.map(d=>Object.assign({},d.data(),{id:d.id}));membersLoaded=true;onMembers()},()=>{membersLoaded=true;onMembers()});
  let first=true;
  db.collection('jobs').onSnapshot(snap=>{jobs=snap.docs.map(d=>({id:d.id,data:d.data()}));
    if(current&&!jobs.find(j=>j.id===current.id)&&dirty)jobs.push({id:current.id,data:current.data});
    if(first){first=false;if(canWrite)setStatus('Synced')}
    onRemote()},()=>{setStatus('Offline',true);toast('Could not load reports. Reload the page.')});
})();
window.addEventListener('beforeunload',()=>{if(dirty)flush()});
