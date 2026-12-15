/* ---------- home ---------- */
function counts(d){let c=0,ph=0;d.comps.forEach(r=>{if(r.kind==='part'&&(has(r.name)||r.photos.length)){c++;ph+=r.photos.length}});return{c,ph,s:scopeOf(d).length}}
function renderHome(){if(!me){renderGate();return}view='home';current=null;
  const mb=modBar();
  const body=mod==='sales'?salesBody():mod==='store'||mod==='purchase'?storeBody():mod==='dispatch'?dispatchBody():mod==='analytics'?analyticsBody():mod==='production'?productionBody():'<div class="empty"><p>No modules have been given to your account yet. Ask your admin.</p></div>';
  app.innerHTML=acctBar()+mb+body;if(me.role==='admin')fillStorageChip();
  const qi=document.getElementById('q');if(qi)qi.oninput=e=>{query=e.target.value;const pos=qi.selectionStart;renderHome();const n=document.getElementById('q');n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}};
  const si=document.getElementById('sq');if(si)si.oninput=e=>{storeQ=e.target.value;const pos=si.selectionStart;renderHome();const n=document.getElementById('sq');n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}};
  ['newJob','newJob2'].forEach(k=>{const b=document.getElementById(k);if(b)b.onclick=()=>createReport(blankReport(),true)});
  const nr=document.getElementById('newRepair');if(nr)nr.onclick=()=>{const d=blankReport();d.origin='sales';d.kind='repair';d.quote={enquiryDate:today()};createReport(d,true)};
  const ns=document.getElementById('newSupply');if(ns)ns.onclick=()=>{const d=blankReport();d.origin='sales';d.kind='supply';d.comps=[];d.quote={enquiryDate:today(),desc:''};d.supply={items:[blankSupItem()]};createReport(d,true)};
  const ib=document.getElementById('importPdf');if(ib)ib.onclick=()=>{pdfPicker.value='';pdfPicker.click()};
}
const blankSupItem=()=>({desc:'',model:'',moc:'',uom:'',qty:'1',price:''});
function createReport(d,focus){d=norm(d);const id='j'+uid();if(me)d.createdBy=me.id;current={id,data:d};tab=mod==='sales'?'enq':'insp';dirty=true;jobs.push({id,data:d});renderJob();window.scrollTo(0,0);flush();
  if(focus)setTimeout(()=>{const f=document.querySelector(mod==='sales'?'[data-path="quote.enquiryNo"]':'[data-path="gen.jobNo"]');f&&f.focus()},60);return id}
function openJob(id){pendingDel=null;const j=jobs.find(x=>x.id===id);if(!j||!canSee(j))return;current={id,data:norm(j.data)};tab=mod==='sales'?'enq':'insp';renderJob();window.scrollTo(0,0)}

