/* ---------- Inspection report: import into this job + find previous reports ---------- */
let impBusy='',prevOn=false,prevFor=null,prevF={q:'',cust:'',make:'',tag:'',from:'',to:''};
const impK=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function impPicker(id,accept){let el=document.getElementById(id);if(!el){el=document.createElement('input');el.type='file';el.id=id;el.hidden=true;el.accept=accept;document.body.appendChild(el)}el.value='';return el}
/* minimal .xlsx reader (JSZip) -> array of sheets, each an array of rows of cell text */
async function xlsxRows(buf){const z=await JSZip.loadAsync(buf);const rd=async p=>{const f=z.file(p);return f?await f.async('string'):''};
  const P=new DOMParser();const X=t=>P.parseFromString(t,'application/xml');const tx=n=>[...n.getElementsByTagName('t')].map(t=>t.textContent).join('');
  const ss=[...X(await rd('xl/sharedStrings.xml')||'<sst/>').getElementsByTagName('si')].map(tx);
  const sheets=Object.keys(z.files).filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/)));if(!sheets.length)throw new Error('badtype');
  const col=r=>{let n=0;for(const ch of r.replace(/\d+/g,''))n=n*26+ch.charCodeAt(0)-64;return n-1};const out=[];
  for(const sp of sheets){const doc=X(await rd(sp));const rows=[];
    for(const c of doc.getElementsByTagName('c')){const ref=c.getAttribute('r')||'';const m=/^([A-Z]+)(\d+)$/.exec(ref);if(!m)continue;const t=c.getAttribute('t');const v=c.getElementsByTagName('v')[0];
      let val=t==='s'?(ss[+(v&&v.textContent)]||''):t==='inlineStr'?tx(c):(v?v.textContent:'');const R=+m[2]-1,C=col(m[1]);(rows[R]=rows[R]||[])[C]=val}
    out.push(Array.from(rows,r=>Array.from(r||[],x=>x==null?'':x)))}
  return out}
/* JO sheet (Excel) -> same shape parseJobCard gives for a PDF job card */
function parseJoRows(rows){
  const N=s=>String(s==null?'':s).toLowerCase().replace(/\s+/g,' ').replace(/:\s*$/,'').trim();
  const LBL={'job no.':'jobNo','job no':'jobNo','tag no.':'tagNo','tag no':'tagNo','seal received date':'receivedDate','o.a. no.':'oaNo','oa no.':'oaNo','old job no.':'oldJobNo','lead time':'leadTime','seal make':'make','seal type':'sealType','seal drawing no.':'drawingNo','seal drawing no':'drawingNo','seal/shaft size':'size','seal / shaft size':'size'};
  const COLS={'sr. #':'#','sr.#':'#','sr #':'#','sr. no.':'#','part description':'desc','items description':'desc','item description':'desc','description':'desc','pos. no.':'pos','pos no.':'pos','moc':'moc','qty':'qty','action':'action','size':'size','mfg. act':'mfgAct','remarks':'remarks','code (hm)':'code','mfg. by':'mfgBy','inspt. by':'inspBy'};
  const out={h:{},items:[],mfg:[]};let cols=null,target=null,tables=0;
  for(const row of rows){const cells=(row||[]).map(v=>String(v==null?'':v).trim());const n=cells.map(N);
    const hdrHits=n.filter(x=>COLS[x]).length;
    if(hdrHits>=3&&n.some(x=>COLS[x]==='desc')){cols={};n.forEach((x,i)=>{if(COLS[x])cols[i]=COLS[x]});target=tables++===0?out.items:out.mfg;continue}
    let lab=false;
    n.forEach((x,i)=>{const k=LBL[x];if(!k)return;lab=true;for(let j=i+1;j<cells.length;j++){if(LBL[n[j]])break;if(cells[j]){if(!out.h[k])out.h[k]=cells[j];break}}});
    if(lab){cols=null;continue}
    if(cols&&target){const r={};for(const i in cols)r[cols[i]]=cells[i]||'';if(!has(r.desc)&&!has(r.pos)&&!has(r.moc))continue;if(/^(prepared|checked|approved|inspected|assembled|tested)\b/i.test(r.desc||''))continue;
      if(has(r.mfgAct)&&!has(r.remarks))r.remarks=r.mfgAct;target.push(r)}}
  return out}
async function readJoXlsx(f){if(/\.xls$/i.test(f.name))throw new Error('oldxls');const all=await xlsxRows(await f.arrayBuffer());
  let best=null;for(const rows of all){const r=parseJoRows(rows);const sc=r.items.length+r.mfg.length+Object.keys(r.h).length;if(!best||sc>best.sc)best={sc,r}}
  return best&&best.sc?best.r:null}
function joSize(d){const m=/^\s*([^/]+?)\s*\/\s*([^/]+?)\s*$/.exec(d.eqp.shaftSize||'');if(m&&!has(d.eqp.sealSize)){d.eqp.shaftSize=m[1];d.eqp.sealSize=m[2]}return d}
async function readJoFile(f,prog){
  if(/\.(xlsx|xlsm|xls)$/i.test(f.name)||/sheet|excel/.test(f.type)){prog('Reading JO sheet…');const r=await readJoXlsx(f);if(!r)return null;return joSize(loiToV3({h:r.h,items:r.items,mfg:r.mfg}))}
  if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){prog('Opening PDF…');const lib=await loadPdfJs();const pdf=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;
    const pages=await readPdf(lib,pdf,prog);const loi=parseJobCard(pages.map(p=>({items:p.items.filter(i=>!i.rot)})));if(!loi.items.length&&!loi.h.jobNo)return null;return joSize(loiToV3({h:loi.h,items:loi.items,mfg:loi.mfg,sign:loi.sign}))}
  throw new Error('badtype')}
/* merge imported/previous data into the open job: empty fields are filled, typed entries are kept; components matched by name */
function impMerge(src,opt){opt=opt||{};const d=current.data;src=norm(src);let filled=0,added=0,upd=0,ph=0;
  const fill=(o,s,keys)=>keys.forEach(k=>{if(opt.skip&&opt.skip.includes(k))return;if(has(s[k])&&!has(o[k])){o[k]=s[k];filled++}});
  if(!opt.noHdr)fill(d.hdr,src.hdr,['preparedBy','date']);
  SECS3.forEach(s=>{if(opt.secs&&!opt.secs.includes(s.k))return;const keys=FIELDS(s).map(f=>f[0]);fill(d[s.k],src[s.k],keys)});
  if(opt.genKeys)fill(d.gen,src.gen,opt.genKeys);
  if(!opt.noHist&&has(src.history)&&!has(d.history)){d.history=src.history;filled++}
  const blank=c=>c.kind==='part'&&!has(c.name)&&!has(c.obs)&&!(c.photos||[]).length;
  d.comps=d.comps.filter(c=>!blank(c));
  for(const c of src.comps){if(c.kind==='section'){if(!opt.partsOnly&&has(c.title)&&!d.comps.some(x=>x.kind==='section'&&impK(x.title)===impK(c.title))){d.comps.push(blankCompSec(c.title));added++}continue}
    if(!has(c.name))continue;const m=d.comps.find(x=>x.kind==='part'&&impK(x.name)===impK(c.name));
    const keys=opt.partsOnly?['posNo','moc','qty']:['posNo','moc','qty','obs','findings','action'];
    if(m){let ch=0;keys.forEach(k=>{if(has(c[k])&&!has(m[k])){m[k]=c[k];ch++}});if(!opt.partsOnly&&(c.photos||[]).length){m.photos=m.photos.concat(c.photos);ph+=c.photos.length;ch++}if(ch)upd++}
    else{const n=blankComp({name:c.name});keys.forEach(k=>n[k]=c[k]||'');if(!opt.partsOnly){n.photos=(c.photos||[]).slice();ph+=n.photos.length}d.comps.push(n);added++}}
  if(!d.comps.length)d.comps=[blankComp()];
  return{filled,added,upd,ph}}
const impMsg=(r,what)=>{const p=[];if(r.filled)p.push(`${r.filled} field${r.filled===1?'':'s'} filled`);if(r.added)p.push(`${r.added} component${r.added===1?'':'s'} added`);if(r.upd)p.push(`${r.upd} updated`);if(r.ph)p.push(`${r.ph} photo${r.ph===1?'':'s'}`);
  return p.length?`${what}: ${p.join(', ')}. Fields you had already filled were kept. Check the details.`:`${what}: nothing new to add — this job already has everything in the file.`};
async function impRun(kind){if(!current||impBusy)return;const isJo=kind==='jo';
  const el=impPicker(isJo?'impJoPick':'impRepPick',isJo?'.xlsx,.xlsm,.xls,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel':'.docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  el.onchange=async()=>{const f=el.files[0];if(!f)return;const id=current.id;impBusy=kind;const bid=isJo?'impJo':'impRep';
    const prog=t=>{const b=document.getElementById(bid);if(b)b.textContent=t;setStatus(t)};const b0=document.getElementById(bid);if(b0)b0.disabled=true;
    try{let d=null,extra='';
      if(isJo){d=await readJoFile(f,prog);if(!d){toast('No JO sheet details found in this file. Use the JO sheet Excel (or its PDF).',5000);return}}
      else{const isDocx=/\.docx$/i.test(f.name)||/wordprocessingml/.test(f.type),isPdf=/\.pdf$/i.test(f.name)||f.type==='application/pdf';
        if(!isDocx&&!isPdf){toast('Choose a Word (.docx) or PDF inspection report. Older .doc files need saving as .docx first.',5000);return}
        const res=isDocx?await importDocx(f,prog):await importPdf(f,prog);if(!res){toast('No inspection report found in this file. Scanned or photographed PDFs cannot be read.',5000);return}
        d=res.d;if(res.fail)extra=` (${res.fail} photo${res.fail===1?'':'s'} skipped)`;if(res.total&&!canAddPhoto())extra=' (photos need edit access)'}
      if(!current||current.id!==id){toast('The job was closed before the import finished. Open it and try again.');return}
      const r=impMerge(d,isJo?{noHdr:true,noHist:true}:{});schedule();renderJob();toast(impMsg(r,isJo?'JO sheet imported':'Inspection report imported')+extra,7000)
    }catch(e){console.error(e);toast(e&&e.message==='badtype'?'Choose the JO sheet Excel (.xlsx) or PDF.':e&&e.message==='oldxls'?'Old .xls files cannot be read. Open it in Excel and save as .xlsx first.':e&&e.name==='PasswordException'?'This PDF is password protected.':e&&e.message==='notdocx'?'This file does not look like a Word document.':'Could not read this file. Check your connection and try again.',5000)}
    finally{impBusy='';const b=document.getElementById(bid);if(b){b.disabled=false;b.textContent=isJo?'Import JO sheet':'Import inspection report'}if(mode==='db')setStatus(dirty?'Unsaved…':'Saved');else if(mode==='local')setStatus('Saved on this device')}};
  el.click()}
/* previous reports */
function prevDate(d){return dmy2t(d.gen.inspectionDate)||dmy2t(d.hdr.date)||dmy2t(d.gen.sealReceivedDate)||d.createdAt||0}
function prevAll(){return visJobs().filter(j=>j.id!==(current&&current.id)&&!(j.data&&j.data.kind==='supply')).map(j=>({id:j.id,d:norm(j.data)})).filter(x=>!isSupply(x.d))}
function prevMatch(x){const d=x.d,f=prevF;const q=f.q.trim().toLowerCase();
  if(q&&![d.gen.jobNo,d.eqp.tagNo,d.gen.customerName,d.gen.locationPlant,d.eqp.sealMake,d.eqp.sealTypeApi,d.eqp.sealDrawingNo,d.eqp.service,d.eqp.equipMake,d.eqp.equipModel,d.order.oaNo,d.order.no,d.enq&&d.enq.no,d.comps.map(c=>c.name+' '+c.moc).join(' ')].join(' ').toLowerCase().includes(q))return false;
  if(f.cust&&impK(d.gen.customerName)!==f.cust)return false;if(f.make&&impK(d.eqp.sealMake)!==f.make)return false;
  if(f.tag&&!impK(d.eqp.tagNo).includes(impK(f.tag)))return false;
  const t=prevDate(d);if(f.from){const a=new Date(f.from).getTime();if(t<a)return false}if(f.to){const b=new Date(f.to).getTime()+864e5;if(t>=b)return false}return true}
function prevOpts(list,get,sel){const m=new Map();list.forEach(x=>{const v=String(get(x.d)||'').trim();if(has(v)&&!m.has(impK(v)))m.set(impK(v),v)});return [...m].sort((a,b)=>a[1].localeCompare(b[1])).map(([k,v])=>`<option value="${esc(k)}"${sel===k?' selected':''}>${esc(v)}</option>`).join('')}
function prevPanelHtml(){if(!prevOn||!current)return '';const all=prevAll();const res=all.filter(prevMatch).sort((a,b)=>prevDate(b.d)-prevDate(a.d));const d=current.data;
  const quick=[has(d.eqp.tagNo)?`<button class="ghost sm" data-prevq="tag">Same tag no.</button>`:'',has(d.gen.customerName)?`<button class="ghost sm" data-prevq="cust">Same customer</button>`:'',has(d.eqp.sealMake)?`<button class="ghost sm" data-prevq="make">Same seal make</button>`:'',has(d.eqp.sealDrawingNo)?`<button class="ghost sm" data-prevq="dwg">Same drawing no.</button>`:''].join('');
  const rows=res.slice(0,200).map(({id,d:x})=>{const parts=x.comps.filter(c=>c.kind==='part'&&has(c.name)).length;const dt=prevDate(x);const st=regStatus(x);
    return `<tr><td><b>${esc(x.gen.jobNo||'Untitled')}</b>${has(x.order.oaNo)?`<small>OA ${esc(x.order.oaNo)}</small>`:''}</td><td>${dt?esc(ms2dmy(dt)):''}</td><td>${esc(x.gen.customerName)}</td><td>${esc(x.eqp.tagNo)}</td><td>${esc([x.eqp.sealMake,x.eqp.sealTypeApi].filter(has).join(' · '))}${has(x.eqp.sealDrawingNo)?`<small>Dwg ${esc(x.eqp.sealDrawingNo)}</small>`:''}</td><td class="ctr">${parts}</td><td><span class="pill ${esc(st.split(' ')[0])}">${esc(st)}</span></td>
      <td class="prevact"><button class="ghost sm" data-prevopen="${esc(id)}">Open</button>${canWrite?`<button class="navy sm" data-prevcopy="${esc(id)}">Copy into this job</button>`:''}</td></tr>`}).join('');
  return `<div class="prevpanel" id="prevPanel"><div class="prevhead"><h3>Previous inspection reports</h3><button class="ghost sm" data-prevclose="1">Close</button></div>
  <div class="prevfil"><input type="search" id="prevQ" placeholder="Search job no., tag, customer, seal, drawing, part…" value="${esc(prevF.q)}" aria-label="Search previous reports">
  <select id="prevCust" aria-label="Customer"><option value="">All customers</option>${prevOpts(all,x=>x.gen.customerName,prevF.cust)}</select>
  <select id="prevMake" aria-label="Seal make"><option value="">All seal makes</option>${prevOpts(all,x=>x.eqp.sealMake,prevF.make)}</select>
  <input id="prevTag" placeholder="Tag no." value="${esc(prevF.tag)}" aria-label="Tag no.">
  <label>From <input type="date" id="prevFrom" value="${esc(prevF.from)}"></label><label>To <input type="date" id="prevTo" value="${esc(prevF.to)}"></label>
  <button class="ghost sm" data-prevq="clear">Clear filters</button></div>
  ${quick?`<div class="prevquick"><span class="hint">Quick:</span>${quick}</div>`:''}
  <p class="hint">${res.length} of ${all.length} report${all.length===1?'':'s'}${res.length>200?' (first 200 shown)':''}. <b>Copy into this job</b> adds the seal &amp; equipment details and the component list (names, pos. no., MOC, qty) to empty fields here — observations and photos are not copied.</p>
  ${res.length?`<div class="tblwrap scroll"><table class="prevtbl"><thead><tr><th>Job No.</th><th>Date</th><th>Customer</th><th>Tag No.</th><th>Seal</th><th>Parts</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:`<div class="empty"><p>No previous report matches these filters.</p></div>`}</div>`}
function impBarHtml(){if(!current||mod==='sales')return '';
  return `<div class="impbar">${canWrite?`<span class="hint">Import into this job:</span><button class="ghost" id="impRep">Import inspection report</button><button class="ghost" id="impJo">Import JO sheet</button>`:''}<button class="${prevOn?'navy':'ghost'}" id="prevBtn">${prevOn?'Hide previous reports':'Find previous reports'}</button></div>`}
function impAppend(){if(current&&prevFor!==current.id){prevFor=current.id;prevOn=false;prevF={q:'',cust:'',make:'',tag:'',from:'',to:''}}['impBar','prevPanel'].forEach(i=>{const o=document.getElementById(i);if(o)o.remove()});const old=app.querySelector('.impbar');if(old)old.remove();if(view!=='job'||tab!=='insp')return;
  const anchor=app.querySelector('.rephead')||app.querySelector('.tabs');const h=impBarHtml()+prevPanelHtml();if(!h)return;
  if(anchor)anchor.insertAdjacentHTML('beforebegin',h);else app.insertAdjacentHTML('afterbegin',h);prevBind()}
function prevRefresh(focusId){const p=document.getElementById('prevPanel');if(!p)return;const pos=focusId&&document.getElementById(focusId)?document.getElementById(focusId).selectionStart:null;
  p.outerHTML=prevPanelHtml();prevBind();if(focusId){const n=document.getElementById(focusId);if(n){n.focus();try{if(pos!=null)n.setSelectionRange(pos,pos)}catch(_){}}}}
function prevBind(){const B=(id,k,ev)=>{const el=document.getElementById(id);if(el)el.addEventListener(ev||'input',e=>{prevF[k]=e.target.value;prevRefresh(ev?null:id)})};
  B('prevQ','q');B('prevTag','tag');B('prevCust','cust','change');B('prevMake','make','change');B('prevFrom','from','change');B('prevTo','to','change')}
{const _rj=renderJob;renderJob=function(){_rj.apply(this,arguments);impAppend()}}
function impClick(t){
  if(t.id==='impRep'){impRun('rep');return true}if(t.id==='impJo'){impRun('jo');return true}
  if(t.id==='prevBtn'){prevOn=!prevOn;prevFor=current&&current.id;impAppend();if(prevOn){const p=document.getElementById('prevPanel');p&&p.scrollIntoView({block:'nearest'})}return true}
  if(t.dataset.prevclose){prevOn=false;impAppend();return true}
  if(t.dataset.prevq){const d=current.data,q=t.dataset.prevq;
    if(q==='clear')prevF={q:'',cust:'',make:'',tag:'',from:'',to:''};else if(q==='tag')prevF.tag=d.eqp.tagNo;else if(q==='cust')prevF.cust=impK(d.gen.customerName);else if(q==='make')prevF.make=impK(d.eqp.sealMake);else if(q==='dwg')prevF.q=d.eqp.sealDrawingNo;
    prevRefresh();return true}
  if(t.dataset.prevopen){const id=t.dataset.prevopen;const go=()=>{openJob(id)};if(dirty)flush().then(go);else go();return true}
  if(t.dataset.prevcopy){const j=jobs.find(x=>x.id===t.dataset.prevcopy);if(!j||!current)return true;
    arm(t,'Tap again to copy',()=>{const src=norm(j.data);const r=impMerge(src,{noHdr:true,noHist:true,partsOnly:true,secs:['eqp','op'],genKeys:['customerName','locationPlant'],skip:['removalDate','hours','reasonRemoval']});schedule();renderJob();
      toast(impMsg(r,'Copied from '+(src.gen.jobNo||'previous report')),6500)});return true}
  return false}
/* Production > Jobs: filters */
let jf={st:'',cust:'',yr:''},jSec='live';try{jSec=localStorage.getItem('lp-jsec')||'live'}catch(_){}
const jobFin=d=>!!((d.ready&&d.ready.at)||(d.dispatch&&d.dispatch.dnNo)||(d.invoice&&d.invoice.invNo));
function jfMatch(d){if(prodView==='plan')return true;if((jSec==='done')!==jobFin(d))return false;if(jf.st&&regStatus(d)!==jf.st)return false;if(jf.cust&&impK(d.gen.customerName)!==jf.cust)return false;
  if(jf.yr){const t=prevDate(d);if(!t||String(new Date(t).getFullYear())!==jf.yr)return false}return true}
function jfBar(list){if(prodView==='plan'||!list.length)return '';const nd=list.filter(x=>jobFin(x.d)).length,nl=list.length-nd;const seg=`<div class="seg jsec" role="tablist"><button role="tab" data-jsec="live" aria-selected="${jSec!=='done'}">Running jobs (${nl})</button><button role="tab" data-jsec="done" aria-selected="${jSec==='done'}">Ready for dispatch / dispatched (${nd})</button></div>`;const ds=list.filter(x=>(jSec==='done')===jobFin(x.d)).map(x=>x.d);
  const sts=[...new Set(ds.map(regStatus))].sort();const yrs=[...new Set(ds.map(d=>{const t=prevDate(d);return t?String(new Date(t).getFullYear()):''}).filter(Boolean))].sort().reverse();
  return seg+`<div class="prevfil jfbar"><select id="jfSt" aria-label="Status"><option value="">All statuses</option>${sts.map(s=>`<option${jf.st===s?' selected':''}>${esc(s)}</option>`).join('')}</select>
  <select id="jfCust" aria-label="Customer"><option value="">All customers</option>${prevOpts(list,x=>x.gen.customerName,jf.cust)}</select>
  <select id="jfYr" aria-label="Year"><option value="">All years</option>${yrs.map(y=>`<option${jf.yr===y?' selected':''}>${y}</option>`).join('')}</select>${jf.st||jf.cust||jf.yr?'<button class="ghost sm" id="jfClear">Clear filters</button>':''}</div>`}
document.addEventListener('change',e=>{const t=e.target;if(!t||!['jfSt','jfCust','jfYr'].includes(t.id))return;jf[{jfSt:'st',jfCust:'cust',jfYr:'yr'}[t.id]]=t.value;renderHome()});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#jfClear');if(t){jf={st:'',cust:'',yr:''};renderHome()}const s2=e.target.closest&&e.target.closest('[data-jsec]');if(s2){jSec=s2.dataset.jsec;jf.st='';try{localStorage.setItem('lp-jsec',jSec)}catch(_){}renderHome()}});

/* Job No.: given automatically to every repair job */
function jobNoClaim(id,prov){claimNo(prov).then(no=>{if(no===prov)return;const j=jobs.find(x=>x.id===id);const cd=current&&current.id===id?current.data:j&&j.data;if(cd&&cd.gen&&cd.gen.jobNo===prov){if(current&&current.id===id){current.data.gen.jobNo=no;schedule();if(view==='job')renderJob()}else{j.data.gen.jobNo=no;writeDoc(id,j.data).catch(()=>{})}toast('Job No. '+prov+' was just taken by someone else, so this job is '+no+'.',6000)}})}
{const _cr=createReport;createReport=function(d,f){let prov=null;try{if(d&&d.kind!=='supply'&&d.gen&&!has(d.gen.jobNo)){d.gen.jobNo=prov=nextJobNo()}}catch(_){}const id=_cr.apply(this,arguments);if(prov&&id)jobNoClaim(id,prov);return id}}
{const _rj=renderJob;renderJob=function(){if(current&&canWrite&&mod!=='sales'&&(!isSupply(current.data)||isMfg(current.data))&&!has(current.data.gen.jobNo)){const prov=current.data.gen.jobNo=nextJobNo();schedule();jobNoClaim(current.id,prov);setTimeout(()=>toast('Job No. '+prov+' given to this job.',4000),0)}return _rj.apply(this,arguments)}}
