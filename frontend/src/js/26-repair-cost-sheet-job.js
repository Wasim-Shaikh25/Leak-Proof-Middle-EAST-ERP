/* ----- repair cost sheet (job) ----- */
function prefJobHtml(){const d=current&&current.data;if(!d||lhKind(d)==='rcg'||!perm().prices)return '';const rows=prefJobRows(d);const P=d.quote.pref;rows.forEach((r,i)=>{r.P=P;r.sr=String(i+1)});
  return `<section class="bksec prefsec" id="prefSec"><h2 class="tbl">Price reference <span class="pill Short">Internal – not on the customer's quotation</span></h2><p class="hint">Costing calculation sheet for the spares above: incoming cost (USD) less a discount or plus a margin, × 3.7, gives the AED unit rate. “Use” puts it into the spare's unit rate.</p>
  ${prefTableHtml(rows,'data-path',canWrite,'data-prefjuse','Unit rate in sheet',P,'data-prefjuseall')}
  ${perm().exports?'<div class="addbar"><button type="button" class="ghost" id="prefJXlsx">Price reference (Excel)</button></div>':''}</section>`}
function prefJobAppend(){const old=document.getElementById('prefSec');if(old)old.remove();if(view!=='job'||tab!=='quote')return;const h=prefJobHtml();if(!h)return;const t=document.getElementById('qtotals');const anchor=t&&t.previousElementSibling;if(anchor)anchor.insertAdjacentHTML('beforebegin',h)}
{const _rq=renderQuote;renderQuote=function(){_rq.apply(this,arguments);try{prefJobAppend()}catch(e){console.error(e)}}}
/* live recalculation */
function prefRefresh(){const sec=document.getElementById('prefSec');if(!sec)return;let rows;
  if(view==='quoForm'){const q=quoEdit,e=enqById(q.enqId);rows=prefQuoRows(q,e)}else if(view==='job'){const d=current.data;rows=prefJobRows(d);rows.forEach(r=>r.P=d.quote.pref)}else return;
  let tL=0,tN=0,tO=0,tQ=0;rows.forEach(r=>{if(r.head)return;const c=prefCalc({qty:r.qty,cost:r.it.cost,freight:r.it.freight,duty:r.it.duty,dm:r.it.dm,pct:r.it.pct},r.P);tL+=c.L;tN+=c.N;tO+=c.O;tQ+=c.Q;
    ['H','L','M','N','PA','Q'].forEach(k=>{const td=sec.querySelector(`[data-pc="${CSS.escape(r.key)}:${k}"]`);if(td)td.textContent=c.ok?fm(c[k]):'—'});
    const u=sec.querySelector(`[data-prefuse="${CSS.escape(r.key)}"],[data-prefjuse="${CSS.escape(r.key)}"]`);if(u)u.disabled=!c.ok});
  const T=(k,v)=>{const td=sec.querySelector(`[data-pt="${k}"]`);if(td)td.innerHTML=k==='Q'?`<b>${fm(v)}</b>`:fm(v)};T('L',tL);T('N',tN);T('O',tO);T('Q',tQ)}
app.addEventListener('input',ev=>{const t=ev.target;const p=(view==='quoForm'?t.dataset.sl:view==='job'?t.dataset.path:'')||'';if(/^(quote\.)?pref\./.test(p))prefRefresh()});
function prefRerenderJob(){const y=window.scrollY;renderJob();window.scrollTo(0,y)}
function prefClick(t){
  if(t.dataset.prefjob){const id=t.dataset.prefjob;const j=jobs.find(x=>x.id===id);if(!j){toast('That job is not available.');return true}repReturn=quoEdit?{q:quoEdit}:null;mod='sales';current={id,data:norm(j.data)};tab='quote';renderJob();window.scrollTo(0,0);return true}
  if(t.dataset.prefuse||t.dataset.prefuseall){const q=quoEdit,e=enqById(q.enqId);const rows=prefQuoRows(q,e).filter(r=>!r.head&&!r.ro&&(t.dataset.prefuseall||r.key===t.dataset.prefuse));let n=0;
    rows.forEach(r=>{const c=prefCalc({qty:r.qty,cost:r.it.cost,freight:r.it.freight,duty:r.it.duty,dm:r.it.dm,pct:r.it.pct},r.P);if(!c.ok)return;q.lines=q.lines||{};q.lines[r.line]=Object.assign({},q.lines[r.line]||{},{price:String(r2(c.PA))});n++});
    const tb=document.getElementById('tbQuo');if(tb)tb.innerHTML=quoRows();const tt=document.getElementById('quoTot');if(tt)tt.innerHTML=quoTotHtml();const sec=document.getElementById('prefSec');if(sec)sec.outerHTML=prefQuoHtml();
    toast(n?`${n} unit price${n===1?'':'s'} set from the price reference. Save the quotation to keep ${n===1?'it':'them'}.`:'Enter an incoming cost first.');return true}
  if(t.dataset.prefjuse||t.dataset.prefjuseall){const d=current.data;const rows=prefJobRows(d);let n=0;
    rows.forEach(r=>{if(!t.dataset.prefjuseall&&r.key!==t.dataset.prefjuse)return;const c=prefCalc({qty:r.qty,cost:r.it.cost,freight:r.it.freight,duty:r.it.duty,dm:r.it.dm,pct:r.it.pct},d.quote.pref);if(!c.ok)return;pset(d,r.ratePath,String(r2(c.PA)));n++});
    if(n){schedule();prefRerenderJob()}toast(n?`${n} spare rate${n===1?'':'s'} set from the price reference.`:'Enter an incoming cost first.');return true}
  if(t.id==='prefXlsx'){const q=quoEdit,e=enqById(q.enqId);prefXlsx({P:prefHead(q),rows:prefQuoRows(q,e),customer:e.customer.name,enqNo:e.enqNo,enqDate:e.date,offer:has(q.quoteNo)?q.quoteNo+(has(q.rev)?' '+q.rev:''):'',offerDate:q.date,name:q.quoteNo||e.enqNo});return true}
  if(t.id==='prefJXlsx'){const d=current.data;const rows=prefJobRows(d);rows.forEach((r,i)=>{r.P=d.quote.pref;r.sr=String(i+1)});prefXlsx({P:d.quote.pref,rows,customer:d.gen.customerName,enqNo:d.enq?d.enq.no:d.quote.enquiryNo,enqDate:d.quote.enquiryDate,offer:d.quote.quoteNo||'',offerDate:d.quote.quoteDate||'',name:(d.gen.jobNo||'repair')+' repair'});return true}
  return false}
/* Excel in the company layout */
async function prefXlsx(o){try{const z=await JSZip.loadAsync(b64bytes(PREF_TPL));const sp='xl/worksheets/sheet1.xml';let sh=await z.file(sp).async('string');const P=o.P;
  const rowXml=n=>(sh.match(new RegExp(`<row r="${n}"[^>]*>[\\s\\S]*?</row>`))||[''])[0];
  const styles=n=>{const m={};rowXml(n).replace(/<c r="([A-Z]+)\d+" s="(\d+)"/g,(_,c,s)=>{m[c]=s;return _});return m};const S9=styles(9),S10=styles(10);
  const attrs=n=>(rowXml(n).match(/^<row r="\d+"([^>]*)>/)||['',''])[1];const A9=attrs(9),A10=attrs(10);
  const isNum=v=>typeof v==='number'&&isFinite(v);
  const cell=(ref,st,v,f)=>{if(f)return `<c r="${ref}"${st?` s="${st}"`:''}><f>${xe(f)}</f>${isNum(v)?`<v>${v}</v>`:''}</c>`;if(v==null||v==='')return `<c r="${ref}"${st?` s="${st}"`:''}/>`;
    if(isNum(v))return `<c r="${ref}"${st?` s="${st}"`:''}><v>${v}</v></c>`;return `<c r="${ref}"${st?` s="${st}"`:''} t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`};
  const setCell=(ref,v)=>{const re=new RegExp(`<c r="${ref}"([^>]*?)(/>|>[\\s\\S]*?</c>)`);const m=re.exec(sh);if(!m)return;const st=(/ s="(\d+)"/.exec(m[1])||[])[1];sh=sh.slice(0,m.index)+cell(ref,st,v)+sh.slice(m.index+m[0].length)};
  const nv2=v=>{const s=String(v??'').trim();return /^-?\d+(\.\d+)?$/.test(s)?+s:s};
  setCell('D4',o.customer||'');setCell('F4',nv2(o.enqNo||''));setCell('H4',o.enqDate||'');setCell('J4',P.supplier||'');setCell('L4',P.supQuoteNo||'');
  setCell('D5',o.offer||'');setCell('F5',o.offerDate||'');setCell('H5',P.station||'');setCell('J5',P.supDate||'-');setCell('L5',P.discount||'');
  const cur=P.cur||'USD';['G8','H8','L8','N8','O8'].forEach(c=>setCell(c,cur));setCell('M8','');setCell('P8',qnum(P.rate)||0);
  const COLS='BCDEFGHIJKLMNOPQR'.split('');let R=9,out='';const first=9;
  o.rows.forEach(r=>{if(r.head){out+=`<row r="${R}"${A10}>`+COLS.map(c=>cell(c+R,S9[c],c==='B'?r.sr:c==='D'?r.enqDesc:'')).join('')+'</row>';R++;return}
    const c=prefCalc({qty:r.qty,cost:r.it.cost,freight:r.it.freight,duty:r.it.duty,dm:r.it.dm,pct:r.it.pct},r.P);const f=c.f;
    const V={B:nv2(r.sr),C:nv2(r.it.code||''),D:r.enqDesc||'',E:qnum(r.qty),F:has(r.it.quotedDesc)?r.it.quotedDesc:(r.auto||''),G:has(r.it.cost)?qnum(r.it.cost):'',J:has(r.it.freight)?qnum(r.it.freight):'',K:has(r.it.duty)?qnum(r.it.duty):'',R:[qnum(r.it.pct)?(r.it.dm==='margin'?'Margin ':'Discount ')+qnum(r.it.pct)+'%':'',r.it.remarks,r.ro&&has(r.P.supplier)&&r.P.supplier!==P.supplier?'Supplier: '+r.P.supplier+(has(r.P.supQuoteNo)?' / '+r.P.supQuoteNo:''):''].filter(has).join(' · ')};
    const F={H:[`G${R}*E${R}`,c.H],L:[`SUM(H${R},I${R},J${R},K${R})`,c.L],M:[`IF(E${R}>0,L${R}/E${R},G${R})*${r2(f*10000)/10000}`,c.M],N:[`M${R}*E${R}`,c.N],O:[`M${R}*1`,c.O],P:[qnum(r.P.rate)===qnum(P.rate)?`O${R}*$P$8`:`O${R}*${qnum(r.P.rate)}`,c.PA],Q:[`P${R}*E${R}`,c.Q]};
    out+=`<row r="${R}"${A9}>`+COLS.map(k=>F[k]?cell(k+R,S9[k],r2(F[k][1]),F[k][0]):cell(k+R,S9[k],V[k]==null?'':V[k])).join('')+'</row>';R++});
  const last=R-1;let tot=0;o.rows.forEach(r=>{if(!r.head)tot+=prefCalc({qty:r.qty,cost:r.it.cost,freight:r.it.freight,duty:r.it.duty,dm:r.it.dm,pct:r.it.pct},r.P).Q});
  const sum=(k)=>last>=first?`SUM(${k}${first}:${k}${last})`:'0';
  const tv=k=>{let s=0;o.rows.forEach(r=>{if(r.head)return;const c=prefCalc({qty:r.qty,cost:r.it.cost,freight:r.it.freight,duty:r.it.duty,dm:r.it.dm,pct:r.it.pct},r.P);s+={L:c.L,N:c.N,O:c.O,Q:c.Q}[k]});return r2(s)};
  out+=`<row r="${R}"${A10}>`+COLS.map(k=>k==='B'||k==='E'||k==='F'?cell(k+R,S10[k],'-'):k==='D'?cell(k+R,S10[k],'Total'):['L','N','O','Q'].includes(k)?cell(k+R,S10[k],tv(k),sum(k)):k==='P'?cell(k+R,S10[k],r2(tv('O')*qnum(P.rate)),`O${R}*$P$8`):cell(k+R,S10[k],'')).join('')+'</row>';
  const a=sh.indexOf('<row r="9"'),b=sh.indexOf('</sheetData>');sh=sh.slice(0,a)+out+sh.slice(b);sh=sh.replace(/<dimension ref="[^"]+"/,`<dimension ref="A3:R${R}"`);
  z.file(sp,sh);const blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',compression:'DEFLATE'});
  await saveFile(`Price reference ${String(o.name||'').replace(/[\\/:*?"<>|]+/g,'-')}.xlsx`,blob)}catch(e){console.error(e);toast('Price reference export failed. Try again.')}}
/* ---------- Revision lock: quotation & inspection report after PO / LOI; completion report & certificate after dispatch.
   A manager (admin, or a member with "Approve revisions") can approve a revision; it stays open until "Finish revision". ---------- */
const LK_NAME={insp:'Inspection report',quote:'Quotation / repair cost sheet',done:'Completion report',cert:'Test & Warranty certificate',squote:'Quotation',po:'Purchase order'};
const LK_MOD={squote:'sales',quote:'sales',insp:'production',done:'production',cert:'production',po:'purchase'};
const MGR_NAME={sales:'Sales manager',production:'Production manager',purchase:'Purchase manager',store:'Store manager',dispatch:'Dispatch manager'};
const isAdminU=()=>!!(me&&(me.role==='admin'||perm().admin));
const mgrOf=m=>isAdminU()||!!(me&&me.access&&(me.access.approve===true||(me.access.mgr&&me.access.mgr[m])));
const isApprover=k=>k?mgrOf(LK_MOD[k]||k):isAdminU()||['sales','production','purchase','store','dispatch'].some(mgrOf);
function jobLock(d,k){if(!d||isSupply(d))return null;
  if(k==='insp'||k==='quote'){const o=d.order||{};if(!has(o.type))return null;return `${o.type} ${o.no||''} received${has(o.oaNo)?' · OA '+o.oaNo:''}`.trim()}
  if(k==='done'||k==='cert'){const dn=d.dispatch&&d.dispatch.dnNo;return dn?`Material dispatched on DN ${dn}`:null}return null}
function quoLock(q,e){if(!q||!e)return null;const os=oaList.filter(o=>o.enqId===e.id);if(!os.length)return null;return `${os[0].type||'PO'} ${os[0].poNo||''} received · OA ${os.map(o=>o.oaNo).join(', ')}`}
const lkNow=()=>({by:me?me.name:'',byId:me?me.id:'',at:Date.now(),date:today()});
function lkBanner(o){/* o:{kind,why,appr,req,scope} */const N=LK_NAME[o.kind];const A=isApprover(o.kind);
  if(o.appr)return `<div class="lkbar open" id="lkBar"><div><b>🔓 Revision open</b> — ${esc(N)} approved for revision by <b>${esc(o.appr.by)}</b> on ${esc(o.appr.date)}${has(o.appr.reason)?' · “'+esc(o.appr.reason)+'”':''}. <small>Locked because: ${esc(o.why)}.</small></div>${canWrite?`<button type="button" class="navy mini" data-lkfinish="${o.scope}">Finish revision &amp; lock</button>`:''}</div>`;
  const req=o.req?`<div class="lkreq">Revision requested by <b>${esc(o.req.by)}</b> on ${esc(o.req.date)}${has(o.req.reason)?': “'+esc(o.req.reason)+'”':''}</div>`:'';
  return `<div class="lkbar" id="lkBar"><div><b>🔒 Locked</b> — ${esc(N)} cannot be revised: ${esc(o.why)}. The ${esc(MGR_NAME[LK_MOD[o.kind]]||'manager')} must approve a revision.</div>${req}
  ${A?`<div class="lkact"><input id="lkReason" placeholder="Reason for revision (optional)" value="${esc(o.req&&o.req.reason||'')}"><button type="button" class="primary mini" data-lkapprove="${o.scope}">Approve revision</button>${o.req?`<button type="button" class="ghost mini" data-lkdecline="${o.scope}">Decline request</button>`:''}</div>`
     :(o.req?`<div class="lkact hint">Waiting for the ${esc(MGR_NAME[LK_MOD[o.kind]]||'manager')} to approve.</div>`:(realWrite()?`<div class="lkact"><input id="lkReason" placeholder="Why does it need revising?"><button type="button" class="ghost mini" data-lkrequest="${o.scope}">Request revision</button></div>`:''))}</div>`}
let lkRealWrite=null;const realWrite=()=>lkRealWrite==null?canWrite:lkRealWrite;
/* ---- job tabs ---- */
const jobKind=()=>tab==='insp'?'insp':tab==='quote'?'quote':tab==='done'?'done':tab==='cert'?'cert':null;
function jobLockState(){const d=current&&current.data;const k=jobKind();if(!d||!k||view!=='job')return null;const why=jobLock(d,k);if(!why)return null;
  const appr=d.rev&&d.rev[k],req=d.revReq&&d.revReq[k];return{kind:k,why,appr,req,scope:'job:'+k}}
function lkWrap(fn,stateFn){return function(){const st=stateFn();if(!st||st.appr||lkRealWrite!=null)return fn.apply(this,arguments);
  lkRealWrite=canWrite;canWrite=false;try{return fn.apply(this,arguments)}finally{canWrite=lkRealWrite;lkRealWrite=null}}}
function lkJobBanner(){const old=document.getElementById('lkBar');if(old)old.remove();const st=jobLockState();if(!st)return;const tabs=app.querySelector('.tabs');const h=lkBanner(st);if(tabs)tabs.insertAdjacentHTML('afterend',h);else app.insertAdjacentHTML('afterbegin',h)}
{const _rj=renderJob;renderJob=function(){const r=lkWrap(_rj,()=>{const v=view;view='job';const s=jobLockState();view=v;return s}).apply(this,arguments);try{lkJobBanner()}catch(e){console.error(e)}return r};}
{const _rd=renderDone,_rc=renderCert,_rq=renderQuote;
  renderDone=function(){const r=lkWrap(_rd,jobLockState).apply(this,arguments);try{lkJobBanner()}catch(_){}return r};
  renderCert=function(){const r=lkWrap(_rc,jobLockState).apply(this,arguments);try{lkJobBanner()}catch(_){}return r};
  renderQuote=function(){const r=lkWrap(_rq,jobLockState).apply(this,arguments);try{lkJobBanner()}catch(_){}return r}}
/* ---- Sales quotation ---- */
function quoLockState(){if(view!=='quoForm'||!quoEdit||quoEdit.isNew)return null;const e=enqById(quoEdit.enqId);const why=quoLock(quoEdit,e);if(!why)return null;return{kind:'squote',why,appr:quoEdit.rev2,req:quoEdit.revReq,scope:'quo'}}
{const _rf=renderQuoForm;renderQuoForm=function(){const r=lkWrap(_rf,()=>{const v=view;view='quoForm';const s=quoLockState();view=v;return s}).apply(this,arguments);
  try{const old=document.getElementById('lkBar');if(old)old.remove();const st=quoLockState();if(st){const top=app.querySelector('.rtop');top&&top.insertAdjacentHTML('afterend',lkBanner(st))}}catch(e){console.error(e)}return r}}
async function quoPersist(q){const rec=clone(q);delete rec.isNew;delete rec.id;rec.updatedAt=Date.now();await sSet('equotes',q.id,rec);const i=quoteList.findIndex(x=>x.id===q.id);const full=Object.assign({},rec,{id:q.id});if(i<0)quoteList.push(full);else quoteList[i]=full}
const bumpRev=r=>{const m=/^R(\d+)$/i.exec(String(r||'').trim());return m?'R'+(+m[1]+1):(has(r)?r:'R1')};
/* ---- actions ---- */
async function lkAct(t){const sc=t.dataset.lkapprove||t.dataset.lkrequest||t.dataset.lkdecline||t.dataset.lkfinish;const reason=(document.getElementById('lkReason')||{}).value||'';
  const act=t.dataset.lkapprove?'approve':t.dataset.lkrequest?'request':t.dataset.lkdecline?'decline':'finish';
  const kk=sc==='quo'?'squote':sc==='po'?'po':sc.split(':')[1];if((act==='approve'||act==='decline')&&!isApprover(kk)){toast(`Only the ${MGR_NAME[LK_MOD[kk]]||'manager'} can approve this revision.`);return}
  const stamp=Object.assign(lkNow(),{reason:reason.trim()});
  if(sc==='po'){const q=poEdit;if(!q)return;q.revLog=q.revLog||[];
    if(act==='request'){q.revReq=stamp;q.revLog.push(Object.assign({act},stamp))}
    else if(act==='decline'){q.revLog.push(Object.assign({act},stamp,{req:q.revReq}));q.revReq=null}
    else if(act==='approve'){q.rev2=Object.assign({},stamp,{reason:stamp.reason||(q.revReq&&q.revReq.reason)||''});q.revLog.push(Object.assign({act,fromRev:q.rev||'R0'},stamp));q.rev=bumpRev(q.rev||'R0');q.revReq=null}
    else{q.revLog.push(Object.assign({act},stamp));q.rev2=null}
    try{const rec=clone(q);delete rec.id;delete rec.isNew;rec.updatedAt=Date.now();await sSet('pos',q.id,rec);const k=pos.findIndex(x=>x.id===q.id);const full=Object.assign({},rec,{id:q.id});if(k<0)pos.push(full);else pos[k]=full}catch(e){console.error(e);toast('Could not save. Check your connection.');return}
    renderPoForm();toast(act==='approve'?'Purchase order unlocked for revision. Save your changes, then “Finish revision”.':act==='request'?'Revision request sent to the Purchase manager.':act==='decline'?'Request declined.':'Purchase order locked again.',6000);return}
  if(sc==='quo'){const q=quoEdit;if(!q)return;q.revLog=q.revLog||[];
    if(act==='request'){q.revReq=stamp;q.revLog.push(Object.assign({act},stamp))}
    else if(act==='decline'){q.revLog.push(Object.assign({act},stamp,{req:q.revReq}));q.revReq=null}
    else if(act==='approve'){q.rev2=Object.assign({},stamp,{reason:stamp.reason||(q.revReq&&q.revReq.reason)||''});q.revLog.push(Object.assign({act,fromRev:q.rev},stamp));q.rev=bumpRev(q.rev);q.revReq=null}
    else{q.revLog.push(Object.assign({act,rev:q.rev},stamp));q.rev2=null}
    try{await quoPersist(q)}catch(e){console.error(e);toast('Could not save. Check your connection.');return}
    renderQuoForm();toast(act==='approve'?`Revision approved — quotation is now ${q.rev}. Edit and save, then “Finish revision”.`:act==='request'?`Revision request sent to the ${MGR_NAME[LK_MOD[kk]]||'manager'}.`:act==='decline'?'Request declined.':'Revision finished — quotation locked again.',6000);return}
  const k=sc.split(':')[1];const d=current&&current.data;if(!d)return;d.rev=d.rev||{};d.revReq=d.revReq||{};d.revLog=d.revLog||[];
  if(act==='request'){d.revReq[k]=stamp;d.revLog.push(Object.assign({act,doc:k},stamp))}
  else if(act==='decline'){d.revLog.push(Object.assign({act,doc:k},stamp,{req:d.revReq[k]}));d.revReq[k]=null}
  else if(act==='approve'){d.rev[k]=Object.assign({},stamp,{reason:stamp.reason||(d.revReq[k]&&d.revReq[k].reason)||''});d.revReq[k]=null;d.revLog.push(Object.assign({act,doc:k},stamp))}
  else{d.rev[k]=null;d.revLog.push(Object.assign({act,doc:k},stamp))}
  dirty=true;await flush();const y=window.scrollY;renderJob();window.scrollTo(0,y);
  toast(act==='approve'?`${LK_NAME[k]} unlocked for revision. Click “Finish revision” when done.`:act==='request'?`Revision request sent to the ${MGR_NAME[LK_MOD[kk]]||'manager'}.`:act==='decline'?'Request declined.':`${LK_NAME[k]} locked again.`,6000)}
function lockClick(t){if(t.dataset.lkapprove||t.dataset.lkrequest||t.dataset.lkdecline||t.dataset.lkfinish){lkAct(t);return true}
  if(t.dataset.lkopenjob){const [id,k]=t.dataset.lkopenjob.split('|');const j=jobs.find(x=>x.id===id);if(j){current={id,data:norm(j.data)};tab=k;renderJob();window.scrollTo(0,0)}return true}
  if(t.dataset.lkopenquo){mod='sales';salesTab='quote';const b=document.createElement('button');b.dataset.quoopen=t.dataset.lkopenquo;salesClick(b);return true}
  return false}
/* ---- requests list for managers (Production and Sales home) ---- */
function lkRequestsHtml(){if(!isApprover())return '';const R=[];
  if(mod==='production'||mod==='sales')visJobs().forEach(j=>{const rq=j.data&&j.data.revReq;if(!rq)return;Object.keys(rq).forEach(k=>{if(rq[k]&&isApprover(k))R.push({t:`${LK_NAME[k]} — ${j.data.gen&&j.data.gen.jobNo||'job'}`,r:rq[k],btn:`data-lkopenjob="${esc(j.id)}|${k}"`})})});
  if(mod==='purchase'&&isApprover('po'))pos.forEach(p=>{if(p.revReq)R.push({t:`Purchase order ${p.poNo} — ${p.supplier&&p.supplier.name||''}`,r:p.revReq,btn:`data-poopen="${esc(p.id)}"`})});
  if(mod==='sales'&&isApprover('squote'))quoteList.forEach(q=>{if(q.revReq){const e=enqById(q.enqId);R.push({t:`Quotation ${q.quoteNo} ${q.rev||''} — ${e?e.customer.name:''}`,r:q.revReq,btn:`data-lkopenquo="${esc(q.enqId)}"`})}});
  if(!R.length)return '';
  return `<div class="lkbar lklist" id="lkList"><b>Revision requests waiting for approval (${R.length})</b><ul>${R.map(x=>`<li>${esc(x.t)} · by ${esc(x.r.by)} on ${esc(x.r.date)}${has(x.r.reason)?': “'+esc(x.r.reason)+'”':''} <button type="button" class="mini" ${x.btn}>Open</button></li>`).join('')}</ul></div>`}
{const _rh=renderHome;renderHome=function(){const r=_rh.apply(this,arguments);try{const old=document.getElementById('lkList');if(old)old.remove();const h=lkRequestsHtml();if(h){const mb=app.querySelector('.modbar');if(mb)mb.insertAdjacentHTML('afterend',h)}}catch(e){console.error(e)}return r}}

/* ---- delete rights: OA – admin only; JO – admin or Production manager ---- */
const canDelJob=()=>isAdminU()||mgrOf('production');
{const _lc=lockClick;lockClick=function(t){
  if(t.matches&&t.matches('[data-jdel],[data-jyes],#delJob')&&!canDelJob()){toast('Only the Production manager or an admin can delete a job.');return true}
  if(t.id==='oaDel'&&!isAdminU()){toast('Only an admin can delete an OA.');return true}
  return _lc(t)}}

/* ---- Purchase order: locked once material is received ---- */
function poLockState(){if(view!=='poForm'||!poEdit||poEdit.isNew)return null;const got=(poEdit.items||[]).filter(i=>qnum(i.recvd)>0);if(!got.length)return null;
  const R=poEdit.receipts||[];const last=R[R.length-1];return{kind:'po',why:`material received (${poStatus(poEdit)}${last?' · '+(last.ref||'')+' on '+last.date:''})`,appr:poEdit.rev2,req:poEdit.revReq,scope:'po'}}
{const _rp=renderPoForm;renderPoForm=function(){const r=lkWrap(_rp,()=>{const v=view;view='poForm';const s=poLockState();view=v;return s}).apply(this,arguments);
  try{const old=document.getElementById('lkBar');if(old)old.remove();const st=poLockState();if(st){const top=app.querySelector('.rtop');top&&top.insertAdjacentHTML('afterend',lkBanner(st))}}catch(e){console.error(e)}return r}}
/* ---------- Purchase requisitions (PR) – raised in Store, turned into POs in Purchase ----------
   Two kinds: PR for order (against a customer order / job) and PR for stock item (replenishment). */
let prList=[],prEdit=null,prFilt='all',prCapture=false;
const PR_PREFIX='LP/PR/{yyyy}/';
const PR_KIND={order:'PR for order',stock:'PR for stock item'};
const blankPrLine=()=>({itemId:'',code:'',desc:'',size:'',moc:'',uom:'Nos',qty:'1',job:'',partKey:'',remarks:''});
function newPr(type,lines){return{id:'r'+uid(),prNo:'',type:type==='stock'?'stock':'order',date:today(),reqBy:'',notes:'',items:lines&&lines.length?lines:[blankPrLine()],by:me?me.name:'',byId:me?me.id:'',createdAt:Date.now(),isNew:true}}
const nextPrNo=()=>nextNo(prList.map(p=>p.prNo),PR_PREFIX,3);
function prItemPo(it){if(!it.poId)return null;const po=pos.find(p=>p.id===it.poId);return po&&poStatus(po)!=='Cancelled'?po:null}
function prStatus(p){if(p.rejected)return 'Rejected';if(p.closed)return 'Closed';const its=(p.items||[]).filter(i=>has(i.desc)||has(i.code));if(!its.length)return 'Open';
  const P=its.map(prItemPo);if(P.every(Boolean))return P.every(po=>poStatus(po)==='Received')?'Received':'PO raised';return P.some(Boolean)?'Part on PO':'Open'}
const prPill=s=>s==='Received'||s==='PO raised'?'OK':s==='Rejected'?'Short':s==='Part on PO'?'In':'Quoted';
const prOpen=()=>prList.filter(p=>['Open','Part on PO'].includes(prStatus(p)));
function prForPart(p){for(const r of prList){if(['Rejected','Closed'].includes(prStatus(r)))continue;const i=(r.items||[]).findIndex(l=>l.partKey===p.k);if(i>=0)return{r,i}}return null}
const prRow=p=>{const st=prStatus(p);const pn=[...new Set((p.items||[]).map(i=>{const po=prItemPo(i);return po?po.poNo:''}).filter(has))];
  return `<tr><td><button class="linkbtn" data-propen="${esc(p.id)}">${esc(p.prNo||'Draft')}</button></td><td><span class="pill ${p.type==='stock'?'In':'Quoted'}">${p.type==='stock'?'For stock':'For order'}</span></td><td>${esc(p.date)}</td><td>${esc(p.reqBy||'—')}</td><td title="${esc((p.items||[]).map(i=>i.desc).join(', '))}">${(p.items||[]).length} · ${esc(String((p.items||[])[0]&&p.items[0].desc||'').split('\n')[0])}${(p.items||[]).length>1?' …':''}</td><td>${esc([...new Set((p.items||[]).map(i=>i.job).filter(has))].join(', ')||'—')}</td><td>${esc(p.by||'')}</td><td class="c"><span class="pill ${prPill(st)}">${esc(st)}</span></td><td>${pn.map(n=>esc(n)).join(', ')||'—'}</td>`};
function prSeg(L){const no=L.filter(p=>p.type!=='stock').length,ns=L.length-no;return `<div class="seg" role="tablist"><button role="tab" data-prfilt="all" aria-selected="${prFilt==='all'}">All (${L.length})</button><button role="tab" data-prfilt="order" aria-selected="${prFilt==='order'}">PR for order (${no})</button><button role="tab" data-prfilt="stock" aria-selected="${prFilt==='stock'}">PR for stock item (${ns})</button></div>`}
/* Store: all PRs */
function prStoreHtml(q){const L0=prList.filter(p=>!q||[p.prNo,p.by,p.notes,...(p.items||[]).map(i=>[i.desc,i.code,i.job].join(' '))].join(' ').toLowerCase().includes(q)).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));const L=L0.filter(p=>prFilt==='all'||(prFilt==='stock')===(p.type==='stock'));
  return `${canWrite?'<div class="addbar" style="margin:0 0 10px"><button class="primary" data-prnew="order">New PR for order</button><button class="ghost" data-prnew="stock">New PR for stock item</button>'+(stock.some(s=>has(s.min)&&qnum(s.qty)<=qnum(s.min))?'<button class="ghost" id="prLow">PR for all low-stock items</button>':'')+'</div>':''}
  <p class="hint">A purchase order can only be made from a PR. <b>PR for order</b>: parts or items for a customer order / job. <b>PR for stock item</b>: refilling the stock list.</p>${prSeg(L0)}
  ${L.length?`<div class="scroll"><table class="rg st"><thead><tr><th>PR No.</th><th>Type</th><th>Date</th><th>Required by</th><th>Items</th><th>Job / OA</th><th>Raised by</th><th>Status</th><th>PO</th></tr></thead><tbody>${L.map(p=>prRow(p)+'</tr>').join('')}</tbody></table></div>`:`<div class="empty"><p>${prList.length?'No PR matches.':'No purchase requisitions yet. Raise one for a customer order or for stock.'}</p></div>`}`}
/* Purchase: open PRs to turn into POs */
function prPurHtml(q){const L0=prOpen().filter(p=>!q||[p.prNo,p.by,...(p.items||[]).map(i=>[i.desc,i.code,i.job].join(' '))].join(' ').toLowerCase().includes(q)).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));const L=L0.filter(p=>prFilt==='all'||(prFilt==='stock')===(p.type==='stock'));
  return `<p class="hint">Requisitions raised by Store that still need a purchase order. “Make PO” copies the PR lines that are not on a PO yet; choose the supplier and rates, then save.</p>${prSeg(L0)}
  ${L.length?`<div class="scroll"><table class="rg st"><thead><tr><th>PR No.</th><th>Type</th><th>Date</th><th>Required by</th><th>Items</th><th>Job / OA</th><th>Raised by</th><th>Status</th><th>PO</th>${canWrite?'<th></th>':''}</tr></thead><tbody>${L.map(p=>prRow(p)+(canWrite?`<td class="nowrap"><button class="mini" data-prpo="${esc(p.id)}">Make PO</button><button class="mini" data-prrej="${esc(p.id)}">Reject</button></td>`:'')+'</tr>').join('')}</tbody></table></div>`:`<div class="empty"><p>No open requisitions${prList.length?' – every PR is on a PO':''}.</p></div>`}
  ${prList.length>prOpen().length?`<p class="hint">${prList.length-prOpen().length} older PR(s) are already on POs, received or rejected; Store → Purchase requisitions shows them all.</p>`:''}`}
/* PR form */
function prLinesHtml(){const p=prEdit;const ed=canWrite&&!p.locked;const R=ed?'':'readonly disabled';const stk=p.type==='stock';
  const I=(i,k,w,ph)=>`<input data-prl="${i}.${k}" value="${esc(p.items[i][k]??'')}"${ph?` placeholder="${esc(ph)}"`:''} ${R} style="width:${w}">`;
  const opts=sel=>`<option value="">— not in stock list —</option>`+stock.slice().sort((a,b)=>String(a.code||a.desc).localeCompare(String(b.code||b.desc),undefined,{numeric:true})).map(s=>`<option value="${esc(s.id)}"${s.id===sel?' selected':''}>${esc(itemLabel(s))} (in stock ${qnum(s.qty)})</option>`).join('');
  return p.items.map((l,i)=>{const po=prItemPo(l);return `<tr><td class="c-sr">${i+1}</td>${stk?`<td><select data-prl="${i}.itemId" ${R} style="max-width:220px">${opts(l.itemId)}</select></td>`:''}<td><textarea data-prl="${i}.desc" rows="1" ${R} placeholder="Description">${esc(l.desc)}</textarea></td><td>${I(i,'code','90px')}</td><td>${I(i,'moc','90px')}</td><td>${I(i,'size','80px')}</td><td>${I(i,'uom','56px','Nos')}</td><td>${I(i,'qty','56px')}</td>${stk?'':`<td>${I(i,'job','120px','JO / OA No.')}</td>`}<td>${I(i,'remarks','140px')}</td><td class="nowrap">${po?`<button class="linkbtn" data-poopen="${esc(po.id)}">${esc(po.poNo)}</button>`:(ed?`<button type="button" class="mini" data-prldel="${i}" aria-label="Remove line">×</button>`:'')}</td></tr>`}).join('')}
function renderPrForm(){view='prForm';const p=prEdit;const st=p.isNew?'New':prStatus(p);p.locked=!p.isNew&&p.items.some(prItemPo)&&!isAdminU();const ed=canWrite&&!p.locked;const stk=p.type==='stock';const R=ed?'':'readonly disabled';
  const jl=visJobs().map(j=>norm(j.data)).filter(d=>has(d.order.oaNo)||has(d.gen.jobNo));
  app.innerHTML=`<div class="rtop"><button class="back" id="prfBack">‹ ${mod==='purchase'?'Purchase':'Store'}</button><h1>${esc(p.prNo||PR_KIND[p.type])}</h1><span class="pill ${p.type==='stock'?'In':'Quoted'}">${esc(PR_KIND[p.type])}</span>${p.isNew?'':` <span class="pill ${prPill(st)}">${esc(st)}</span>`}</div>
  ${p.rejected?`<div class="lkbar"><div><b>Rejected</b> by ${esc(p.rejected.by)} on ${esc(p.rejected.date)}${has(p.rejected.reason)?': “'+esc(p.rejected.reason)+'”':''}</div></div>`:''}
  <div class="grid plain mform"><div class="f"><label>PR No.</label><div class="ro"><b>${p.isNew?esc(nextPrNo())+'</b> <small>(given when you save)':esc(p.prNo)+'</b>'}</div></div><div class="f"><label>PR date</label><input data-prf="date" value="${esc(p.date)}" ${R}></div><div class="f"><label>Required by</label><input data-prf="reqBy" value="${esc(p.reqBy)}" placeholder="dd.mm.yyyy" ${R}></div><div class="f"><label>Raised by</label><div class="ro">${esc(p.by||'')}</div></div><div class="f wide"><label>Notes for Purchase</label><input data-prf="notes" value="${esc(p.notes)}" placeholder="e.g. urgent – shutdown job; preferred supplier" ${R}></div></div>
  <h2 class="tbl">Items</h2><datalist id="dlPrJob">${[...new Set(jl.flatMap(d=>[d.order.oaNo,d.gen.jobNo]).filter(has))].map(v=>`<option value="${esc(v)}">`).join('')}</datalist>
  <div class="scroll"><table class="prtbl"><thead><tr><th class="c-sr">Sr.</th>${stk?'<th>Stock item</th>':''}<th>Description</th><th>Item code</th><th>MOC</th><th>Size</th><th>UoM</th><th>Qty</th>${stk?'':'<th>Job / OA</th>'}<th>Remarks</th><th>PO</th></tr></thead><tbody id="tbPr">${prLinesHtml()}</tbody></table></div>
  ${ed?'<div class="addbar"><button type="button" class="ghost" id="prAddLine">Add line</button></div>':''}
  <p class="gerr" id="prfErr" role="alert"></p>
  <div class="addbar">${ed?`<button class="primary" id="prSave">${p.isNew?'Raise PR':'Save changes'}</button>`:''}${!p.isNew&&canWrite&&allowedMods().includes('purchase')&&['Open','Part on PO'].includes(st)?`<button class="navy" data-prpo="${esc(p.id)}">Make PO</button><button class="ghost" data-prrej="${esc(p.id)}">Reject</button>`:''}${!p.isNew&&canWrite&&!p.items.some(prItemPo)?'<button class="danger" id="prDel">Delete PR</button>':''}</div>
  ${p.locked?'<p class="hint">Lines already on a purchase order can no longer be changed here.</p>':''}`;
  app.querySelectorAll('#tbPr input[data-prl$=".job"]').forEach(i=>i.setAttribute('list','dlPrJob'));app.querySelectorAll('#tbPr textarea').forEach(autosize);
  document.getElementById('prfBack').onclick=()=>{prEdit=null;renderHome();window.scrollTo(0,0)}}
function prSetLine(path,v){const [i,k]=path.split('.');const l=prEdit.items[+i];if(!l)return;l[k]=v;
  if(k==='itemId'){const s=stock.find(x=>x.id===v);if(s){Object.assign(l,{code:s.code||'',desc:s.desc||'',size:s.size||'',moc:s.moc||'',uom:s.uom||'Nos'});if(has(s.min)&&qnum(s.qty)<qnum(s.min))l.qty=String(Math.max(1,qnum(s.min)-qnum(s.qty)))}const tb=document.getElementById('tbPr');if(tb){tb.innerHTML=prLinesHtml();tb.querySelectorAll('input[data-prl$=".job"]').forEach(x=>x.setAttribute('list','dlPrJob'));tb.querySelectorAll('textarea').forEach(autosize)}}}
app.addEventListener('input',ev=>{if(view!=='prForm'||!prEdit)return;const t=ev.target;if(t.dataset.prf){prEdit[t.dataset.prf]=t.value;return}if(t.dataset.prl){if(t.tagName==='TEXTAREA')autosize(t);if(t.tagName!=='SELECT')prSetLine(t.dataset.prl,t.value)}});
app.addEventListener('change',ev=>{if(view!=='prForm'||!prEdit)return;const t=ev.target;if(t.dataset.prl&&t.tagName==='SELECT')prSetLine(t.dataset.prl,t.value)});
async function prPersist(p){const rec=clone(p);delete rec.isNew;delete rec.id;delete rec.locked;rec.updatedAt=Date.now();await sSet('prs',p.id,rec);const i=prList.findIndex(x=>x.id===p.id);const full=Object.assign({},rec,{id:p.id});if(i<0)prList.push(full);else prList[i]=full;return full}
async function prSave(btn){const p=prEdit,er=document.getElementById('prfErr');er.textContent='';p.items=p.items.filter(l=>has(l.desc)||has(l.code)||l.itemId);
  if(!p.items.length){p.items=[blankPrLine()];renderPrForm();document.getElementById('prfErr').textContent='Add at least one item.';return}
  if(p.items.some(l=>!(qnum(l.qty)>0))){renderPrForm();document.getElementById('prfErr').textContent='Enter a quantity on every line.';return}
  if(p.type==='order'&&p.items.some(l=>!has(l.job))){renderPrForm();document.getElementById('prfErr').textContent='A PR for order needs the job or OA number on every line.';return}
  btn.disabled=true;btn.textContent='Saving…';const wasNew=p.isNew;
  try{if(wasNew)p.prNo=await claimNo(nextPrNo());const full=await prPersist(p);prEdit=clone(full);renderPrForm();toast(wasNew?`${p.prNo} raised. Purchase can now make the PO.`:'PR saved.',6000)}
  catch(e){console.error(e);btn.disabled=false;btn.textContent='Try again';er.textContent='Could not save. Check your connection and try again.'}}
/* Make PO from a PR */
function prToPo(id){const r=prList.find(x=>x.id===id);if(!r)return;const lines=[];
  (r.items||[]).forEach((l,i)=>{if(prItemPo(l)||!(has(l.desc)||has(l.code)))return;const s=l.itemId?stock.find(x=>x.id===l.itemId):findStockFor(l);
    lines.push(Object.assign(blankPoLine(),{itemId:s?s.id:'',code:l.code||(s&&s.code)||'',desc:l.desc||(s&&s.desc)||'',size:l.size||'',moc:l.moc||'',uom:l.uom||'Nos',qty:String(l.qty||1),rate:s&&has(s.rate)?String(s.rate):'',job:l.job||'',partKey:l.partKey||'',pr:{id:r.id,idx:i,no:r.prNo}}))});
  if(!lines.length){toast('Every line of this PR is already on a PO.');return}
  const jn=[...new Set(lines.map(l=>l.job).filter(has))];poEdit=newPo(lines,jn.length===1?jn[0]:'');poEdit.prNos=[r.prNo];poEdit.prType=r.type;if(has(r.notes))poEdit.notes=r.notes;prEdit=null;renderPoForm();window.scrollTo(0,0);
  toast(`PO started from ${r.prNo} (${lines.length} line${lines.length===1?'':'s'}). Choose the supplier and rates, then save.`,6000)}
{const _ps=poSave;poSave=async function(){const id=poEdit&&poEdit.id;const r=await _ps.apply(this,arguments);try{const po=pos.find(x=>x.id===id);if(po){const by={};(po.items||[]).forEach(l=>{if(l.pr&&l.pr.id){(by[l.pr.id]=by[l.pr.id]||[]).push(l.pr.idx)}});
    for(const prId of Object.keys(by)){const pr=prList.find(x=>x.id===prId);if(!pr)continue;const c=clone(pr);let ch=false;by[prId].forEach(i=>{if(c.items[i]&&(c.items[i].poId!==po.id)){c.items[i].poId=po.id;c.items[i].poNo=po.poNo;ch=true}});if(ch)await prPersist(c)}}}catch(e){console.error(e)}return r}}
{const _rf=renderPoForm;renderPoForm=function(){if(prCapture){prCapture=false;const p=poEdit;poEdit=null;prEdit=newPr('order',(p.items||[]).filter(l=>has(l.desc)||has(l.code)).map(l=>Object.assign(blankPrLine(),{itemId:l.itemId||'',code:l.code||'',desc:l.desc||'',size:l.size||'',moc:l.moc||'',uom:l.uom||'Nos',qty:l.qty||'1',job:l.job||p.jobNo||'',partKey:l.partKey||''})));renderPrForm();window.scrollTo(0,0);setTimeout(()=>toast('Check the quantities and raise the PR — Purchase makes the PO from it.',6000),30);return}
  const r=_rf.apply(this,arguments);try{const p=poEdit;if(!p)return r;let h='';
    if((p.prNos||[]).length)h+=`<p class="hint prref">Raised from <b>${esc(p.prNos.join(', '))}</b> (${esc(PR_KIND[p.prType]||'PR')}).</p>`;
    const R=p.receipts||[];if(R.length)h+=`<section class="bksec"><h2 class="tbl">Goods received – supplier DN / invoice</h2><ul class="attl">${R.map((x,ri)=>(x.files||[]).map((a,fi)=>`<li><span class="attn">${esc(x.date)} · ${esc(x.ref||'')} · ${esc(a.name)}</span><small>${fsize(a.size||0)}</small><button type="button" class="mini" data-grnatt="${ri}:${fi}">Open</button></li>`).join('')).join('')}</ul></section>`;
    if(h){const top=app.querySelector('.rtop');if(top)top.insertAdjacentHTML('afterend',h)}}catch(e){console.error(e)}return r}}
/* Receiving: supplier DN or invoice must be attached */
{const _rr=renderPoRecv;renderPoRecv=function(){const r=_rr.apply(this,arguments);const p=poRecv;p.attachments=p.attachments||[];
  const lab=app.querySelector('label[for="prGrn"]');if(lab)lab.innerHTML='Supplier DN / invoice No. <span class="req">*</span>';
  const er=document.getElementById('prErr');if(er)er.insertAdjacentHTML('beforebegin',`<section class="bksec"><h2 class="tbl">Supplier DN / invoice <span class="req">*</span></h2><p class="hint">Attach the supplier's delivery note or invoice (PDF or photo). Required to receive goods.</p><div id="grnBox">${attListHtml(p.attachments,'grn',true)}</div>${attNote()}<div class="addbar"><button type="button" class="ghost" id="grnAdd">Attach DN / invoice</button></div></section>`);
  const f=document.getElementById('prForm');const orig=f.onsubmit;f.onsubmit=e=>{const ee=document.getElementById('prErr');if(attBusy){e.preventDefault();ee.textContent='Wait for the attachment to finish uploading.';return}
    if(!p.attachments.length){e.preventDefault();ee.textContent='Attach the supplier DN or invoice before receiving the goods.';return}
    if(!has(document.getElementById('prGrn').value)){e.preventDefault();ee.textContent='Enter the supplier DN / invoice number.';return}
    p.receipts=(p.receipts||[]).concat([{date:document.getElementById('prDate').value.trim()||today(),ref:document.getElementById('prGrn').value.trim(),files:clone(p.attachments),by:me?me.name:'',at:Date.now()}]);const keep=p.attachments;delete p.attachments;
    const res=orig.call(f,e);p.attachments=keep;return res};return r}}
/* Store: goods to receive */
function grnHtml(q){const L=pos.filter(p=>!['Received','Cancelled'].includes(poStatus(p))).filter(p=>!q||[p.poNo,p.supplier&&p.supplier.name,p.jobNo,...(p.items||[]).map(i=>i.desc)].join(' ').toLowerCase().includes(q)).sort((a,b)=>String(b.poNo).localeCompare(String(a.poNo),undefined,{numeric:true}));
  return `<p class="hint">Purchase orders still to be received. “Receive” books the goods into stock; the supplier DN or invoice must be attached.</p>${L.length?`<div class="scroll"><table class="rg st"><thead><tr><th>PO No.</th><th>Date</th><th>Supplier</th><th>Job / OA</th><th>From PR</th><th>Items</th><th>Status</th>${canWrite?'<th></th>':''}</tr></thead><tbody>${L.map(p=>`<tr><td><button class="linkbtn" data-poopen="${esc(p.id)}">${esc(p.poNo)}</button></td><td>${esc(p.date)}</td><td>${esc(p.supplier&&p.supplier.name)}</td><td>${esc(p.jobNo||'—')}</td><td>${esc((p.prNos||[]).join(', ')||'—')}</td><td>${(p.items||[]).filter(i=>!i.charge).length}</td><td class="c"><span class="pill ${poPill(poStatus(p))}">${esc(poStatus(p))}</span></td>${canWrite?`<td><button class="mini" data-porecv="${esc(p.id)}">Receive</button></td>`:''}</tr>`).join('')}</tbody></table></div>`:'<div class="empty"><p>Nothing to receive – no open purchase orders.</p></div>'}`}
/* clicks */
function prClick(t){
  if(mod==='store'&&(t.dataset.ppo||t.id==='soPo'||t.id==='poFromNeeded')){prCapture=true;return false}
  if(t.dataset.prfilt){prFilt=t.dataset.prfilt;renderHome();return true}
  if(t.dataset.prnew){prEdit=newPr(t.dataset.prnew);renderPrForm();window.scrollTo(0,0);return true}
  if(t.id==='prLow'){const low=stock.filter(s=>has(s.min)&&qnum(s.qty)<=qnum(s.min));prEdit=newPr('stock',low.map(s=>Object.assign(blankPrLine(),{itemId:s.id,code:s.code||'',desc:s.desc||'',size:s.size||'',moc:s.moc||'',uom:s.uom||'Nos',qty:String(Math.max(1,qnum(s.min)*2-qnum(s.qty)))})));renderPrForm();window.scrollTo(0,0);toast(`${low.length} low-stock item${low.length===1?'':'s'} added (refilled to twice the minimum). Adjust and raise the PR.`,6000);return true}
  if(t.dataset.propen){const r=prList.find(x=>x.id===t.dataset.propen);if(r){prEdit=clone(r);renderPrForm();window.scrollTo(0,0)}return true}
  if(t.id==='prAddLine'&&prEdit){prEdit.items.push(blankPrLine());const tb=document.getElementById('tbPr');if(tb){tb.innerHTML=prLinesHtml();tb.querySelectorAll('input[data-prl$=".job"]').forEach(x=>x.setAttribute('list','dlPrJob'))}return true}
  if(t.dataset.prldel!=null&&prEdit){prEdit.items.splice(+t.dataset.prldel,1);if(!prEdit.items.length)prEdit.items.push(blankPrLine());const tb=document.getElementById('tbPr');if(tb)tb.innerHTML=prLinesHtml();return true}
  if(t.id==='prSave'&&prEdit){prSave(t);return true}
  if(t.id==='prDel'&&prEdit){const p=prEdit;arm(t,'Tap again to delete',async()=>{try{await sDel('prs',p.id);prList=prList.filter(x=>x.id!==p.id);prEdit=null;renderHome();toast('PR deleted.')}catch(_){toast('Could not delete. Try again.')}});return true}
  if(t.dataset.prpo){prToPo(t.dataset.prpo);return true}
  if(t.dataset.prrej){const r=prList.find(x=>x.id===t.dataset.prrej);if(!r)return true;arm(t,'Tap again to reject',async()=>{const c=clone(r);c.rejected={by:me?me.name:'',date:today(),at:Date.now(),reason:''};try{await prPersist(c);if(view==='prForm'){prEdit=clone(c);renderPrForm()}else renderHome();toast(`${r.prNo} rejected.`)}catch(_){toast('Could not save. Try again.')}});return true}
  if(t.id==='grnAdd'&&poRecv){const doc=poRecv;doc.attachments=doc.attachments||[];pickAtt(doc,()=>{const b=document.getElementById('grnBox');if(b&&view==='poRecv')b.innerHTML=attListHtml(doc.attachments,'grn',true);const a=document.getElementById('grnAdd');if(a)a.textContent=attBusy?'Uploading…':'Attach DN / invoice'});return true}
  if(t.dataset.grnatt&&poEdit){const [ri,fi]=t.dataset.grnatt.split(':').map(Number);const a=((poEdit.receipts||[])[ri]||{}).files[fi];if(a)attOpen(a,t);return true}
  return false}
/* Make PO in Store now raises a PR; part status shows the PR */
{const _pc=partPoCell;partPoCell=function(p){if(poForPart(p))return _pc(p);const x=prForPart(p);if(x)return `<button class="linkbtn" data-propen="${esc(x.r.id)}">${esc(x.r.prNo)}</button><small class="blk">${esc(prStatus(x.r))}</small>`;const h=_pc(p);return mod==='store'?h.replace('>Make PO<','>Raise PR<'):h}}
{const _ak=attKeyDoc;attKeyDoc=function(k){return k==='grn'?poRecv:_ak(k)}}
{const _pk=prClick;prClick=function(t){if(t.dataset.attdel&&t.dataset.attdel.startsWith('grn:')&&poRecv){const i=+t.dataset.attdel.split(':')[1];arm(t,'Remove',()=>{poRecv.attachments.splice(i,1);const b=document.getElementById('grnBox');if(b)b.innerHTML=attListHtml(poRecv.attachments,'grn',true)});return true}return _pk(t)}}
