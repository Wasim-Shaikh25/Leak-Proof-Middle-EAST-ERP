/* ---------- Part quotations: one enquiry can have several quotations, each for the lines you tick ---------- */
function qInc(q,l){return !Array.isArray(q.lineIds)||q.lineIds.includes(l.id)}
function qEnq(q,e){e=e||(q&&enqById(q.enqId));if(!e||!q||!Array.isArray(q.lineIds))return e;return Object.assign({},e,{lines:(e.lines||[]).filter(l=>q.lineIds.includes(l.id))})}
function quoteForLine(e,l){const Q=quotesFor(e.id);return Q.find(q=>q.part&&Array.isArray(q.lineIds)&&q.lineIds.includes(l.id))||Q.find(q=>!q.part&&qInc(q,l))||Q.find(q=>qInc(q,l))||null}
quoTotals=(function(f){return function(q,e){return f(q,qEnq(q,e))}})(quoTotals);
planEnquiry=(function(f){return function(q,e){return f(q,qEnq(q,e))}})(planEnquiry);
prefQuoRows=(function(f){return function(q,e){return f(q,qEnq(q,e))}})(prefQuoRows);
const qLab=q=>(has(q.quoteNo)?q.quoteNo+' '+(q.rev||''):'Draft')+(q.part?' (part)':'');
function qpSelHtml(){const q=quoEdit,e=enqById(q.enqId);if(!e)return '';const Q=quotesFor(e.id).filter(x=>x.id!==q.id);const ed=canWrite;const n=(e.lines||[]).filter(l=>qInc(q,l)).length;
  const tabs=quotesFor(e.id).length+(q.isNew&&!quoteList.some(x=>x.id===q.id)?1:0)>1||Q.length?`<div class="qptabs">${[...quotesFor(e.id).filter(x=>x.id!==q.id),q].sort((a,b)=>(!!a.part-!!b.part)||((a.createdAt||0)-(b.createdAt||0))).map(x=>x.id===q.id?`<span class="pill PO">${esc(qLab(x))} · open</span>`:`<button class="mini" data-qpopen="${esc(x.id)}">${esc(qLab(x))}</button>`).join(' ')}</div>`:'';
  return `<section class="qpsec"><h2 class="tbl">Lines in this quotation <small class="hint">${n} of ${(e.lines||[]).length}</small></h2><p class="hint">Untick lines to leave them out of this quotation. Use <b>New part quotation</b> to quote other lines separately – each part quotation gets its own number and Excel file.</p>${tabs}
  <div class="qplines">${(e.lines||[]).map((l,i)=>{const other=Q.filter(x=>qInc(x,l)).map(qLab);const lbl=[l.head,l.desc,l.tag?'Tag '+l.tag:''].filter(has).join(' · ')||'Line '+(i+1);return `<label class="cbx"><input type="checkbox" data-qpl="${esc(l.id)}"${qInc(q,l)?' checked':''} ${ed?'':'disabled'}> <b>Line ${i+1}</b> <span class="pill ${l.type==='repair'?'In':'Quoted'}">${l.type==='repair'?'Repair':'New'}</span> ${esc(lbl)}${other.length?` <small class="hint">· also in ${esc(other.join(', '))}</small>`:''}</label>`}).join('')}</div>
  ${!q.isNew&&canWrite?'<div class="addbar"><button class="ghost" data-qpnew="1">New part quotation</button></div>':''}</section>`}
function qpNew(){const cur=quoEdit,e=enqById(cur.enqId);if(!e)return;const Q=quotesFor(e.id);const covered=new Set();Q.forEach(x=>(e.lines||[]).forEach(l=>{if(qInc(x,l))covered.add(l.id)}));
  const rest=(e.lines||[]).filter(l=>!covered.has(l.id)).map(l=>l.id);const n=newQuote(e);
  ['validity','currency','contactPerson','contactNo','fromName','fromPhone','fromEmail','trn','tPrice','tValidity','tWarranty','tDelivery','tPayment','pfPct'].forEach(k=>{if(cur[k]!=null)n[k]=cur[k]});
  n.id='q'+uid();n.part=true;n.lineIds=rest.length?rest:(e.lines||[]).map(l=>l.id);n.createdAt=Date.now();quoEdit=n;renderQuoForm();window.scrollTo(0,0);
  toast(rest.length?`Part quotation started with the ${rest.length} line${rest.length>1?'s':''} not quoted yet. Tick or untick lines, add prices, then save.`:'Part quotation started. Tick the lines to quote, add prices, then save.',7000)}
function qpOpen(id){const x=quoteList.find(y=>y.id===id);if(!x)return;const e=enqById(x.enqId);quoEdit=clone(x);if(e)e.lines.forEach(l=>{if(l.type==='repair'&&quoEdit.lines&&quoEdit.lines[l.id])delete quoEdit.lines[l.id].price});renderQuoForm();window.scrollTo(0,0)}
function qpOthers(e,qq){const P=quotesFor(e.id).filter(x=>x!==qq);if(!P.length)return '';return P.map(x=>`<br><small><button class="linkbtn" data-qpopen="${esc(x.id)}">${esc(qLab(x))}</button>${perm().prices?' · '+fm(quoTotals(x,e).total):''}</small>`).join('')}
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||t.dataset.qpl==null||!quoEdit||view!=='quoForm')return;const e=enqById(quoEdit.enqId);if(!e)return;
  const ids=[...app.querySelectorAll('[data-qpl]')].filter(c=>c.checked).map(c=>c.dataset.qpl);if(!ids.length){t.checked=true;toast('A quotation needs at least one line.');return}
  quoEdit.lineIds=ids.length===(e.lines||[]).length&&!quoEdit.part?undefined:ids;if(quoEdit.lineIds===undefined)delete quoEdit.lineIds;const y=window.scrollY;renderQuoForm();window.scrollTo(0,y)});
/* inspection report: clear all general data (the Job No. is kept) */
function genClear(){const d=current&&current.data;if(!d)return;const fs=FIELDS(SECS3[0]).map(f=>f[0]).filter(k=>k!=='jobNo');fs.forEach(k=>{d.gen[k]=''});dirty=true;flush();const y=window.scrollY;renderJob();window.scrollTo(0,y);toast('General data cleared (the Job No. is kept).')}
prClick=(function(f){return function(t){
  if(t.dataset&&t.dataset.qpnew){qpNew();return true}
  if(t.dataset&&t.dataset.qpopen){qpOpen(t.dataset.qpopen);return true}
  if(t.id==='genClear'&&current){arm(t,'Tap again to clear',()=>genClear());return true}
  return f(t)}})(prClick);
