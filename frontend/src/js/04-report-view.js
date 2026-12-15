/* ---------- report view ---------- */
const ro=()=>canWrite?'':'readonly disabled';
function fieldHtml(path,label,val,wide,multi,ph){const id='f_'+path.replace(/\W/g,'_');const P=has(ph)?` placeholder="${esc(ph)}"`:'';
  return `<div class="f${wide?' wide':''}"><label for="${id}">${esc(label)}</label>${multi?`<textarea id="${id}" rows="1" data-path="${path}"${P} ${ro()}>${esc(val)}</textarea>`:`<input id="${id}" data-path="${path}" value="${esc(val)}"${P} ${ro()}>`}</div>`}
function canAddPhoto(){return canWrite&&(mode==='local'||!!assets)}
function photoCell(path,row){const n=uploading[path]||0;
  return `<div class="ph">${row.photos.map((p,i)=>`<img src="${esc(src(p))}" alt="Photo ${i+1}" data-lb="${path}" data-i="${i}" loading="lazy">`).join('')}${Array.from({length:n},()=>'<span class="spin">…</span>').join('')}${canAddPhoto()?`<button class="add-ph" data-add="${path}" aria-label="Add photo">+</button>`:''}</div>`}
function acts(list,i){return canWrite?`<td class="w-act"><div class="acts"><button data-mv="${list}:${i}:-1" aria-label="Move up">↑</button><button data-mv="${list}:${i}:1" aria-label="Move down">↓</button><button data-del="${list}:${i}" aria-label="Remove row">×</button></div></td>`:''}
const TA=(p,v,l,rows)=>`<textarea rows="${rows||1}" data-path="${p}" aria-label="${l}" ${ro()}>${esc(v)}</textarea>`;
const IN=(p,v,l,extra)=>`<input data-path="${p}" value="${esc(v)}" aria-label="${l}" ${extra||''} ${ro()}>`;
function compRows(){return current.data.comps.map((r,i)=>{const p='comps.'+i;
  if(r.kind==='section')return `<tr class="secrow"><td colspan="5">${IN(p+'.title',r.title,'Section heading','placeholder="SECTION HEADING"')}</td>${acts('comps',i)}</tr>`;
  const gf=guessFind(r.obs),ga=guessAct(r.obs,has(r.findings)?r.findings:gf);
  const mOK=i>0&&current.data.comps[i-1].kind!=='section';
  return `<tr${mOK&&r.merge?' class="mrgrow"':''}><td class="c-nm">${TA(p+'.name',r.name,'Seal component')}${mOK?`<select class="mrgsel" data-path="${p}.merge" ${ro()} title="Only changes the Word report layout – parts, scope, quotation and LOI are not affected" aria-label="Merge with the row above"><option value="">Separate row</option><option value="po"${r.merge==='po'?' selected':''}>Merge photo &amp; observation with row above</option><option value="all"${r.merge==='all'?' selected':''}>Merge whole row into row above</option></select>`:''}</td><td class="w-pos ctr">${IN(p+'.posNo',r.posNo,'Pos. No.')}</td><td class="w-mat">${TA(p+'.moc',r.moc,'MOC')}</td><td class="w-qty ctr">${IN(p+'.qty',r.qty,'Qty','inputmode="numeric"')}</td>
  <td class="w-ph">${photoCell(p,r)}</td><td class="w-obs">${TA(p+'.obs',r.obs,'Observation / recommendation',2)}</td>
  <td class="w-fd ctr">${IN(p+'.findings',r.findings,'Findings',`list="dl-find" placeholder="${esc(gf)}" class="${fcls(r.findings||gf)}"`)}</td><td class="w-fd ctr">${IN(p+'.action',r.action,'Action',`list="dl-act" placeholder="${esc(ga)}" class="${acls(r.action||ga)}"`)}</td>
  <td class="w-in ctr"><input type="checkbox" class="inscope" data-scope="${i}" ${inScope(r)?'checked':''} aria-label="Include in scope of work" ${ro()}></td>${acts('comps',i)}</tr>`}).join('')}
function doneRows(){const d=current.data;const P=(path,obj,name,sub,pos,moc,ph)=>`<tr><td class="c-nm"><div class="ro">${esc(name)}${sub?`<small>${esc(sub)}</small>`:''}</div></td><td class="w-pos sv">${esc(pos||'')}</td><td class="w-mat sv">${esc(moc||'')}</td><td class="w-ph">${photoCell(path,obj)}</td><td class="w-obs">${TA(path+'.text',obj.text,'Action taken',2).replace('<textarea ',`<textarea placeholder="${esc(ph||'')}" `)}</td></tr>`;
  let h=P('done.assembled',d.done.assembled,'Complete Mechanical Seal','Front & Back View','','','As Assembled.');
  d.comps.forEach((c,i)=>{if(c.kind!=='part'||!has(c.name)||!inScope(c))return;const s=compScope(c);h+=P(`comps.${i}.done`,c.done,c.name,'',c.posNo,c.moc,doneText(s.a,s.f))});
  h+=P('done.test',d.done.test,'Mechanical Seal Testing','','','',testAuto(d)||TEST_HINT);return h}
const fcls=v=>/ok\b/i.test(v)?'ok':has(v)?'bad':'';const acls=v=>/^\s*new\b/i.test(v)?'bad':/reuse|re-use/i.test(v)?'ok':'';
function scopeRows(){const rows=scopeOf(current.data);if(!rows.length)return `<tr><td colspan="7" class="emptyrow">Add components to the photo table and they appear here automatically.</td></tr>`;
  return rows.map((r,i)=>`<tr><td class="c-sr">${i+1}</td><td class="c-sd sv">${esc(r.desc)}</td><td class="w-mat sv">${esc(r.moc)}</td><td class="w-pos sv">${esc(r.posNo)}</td><td class="w-qty sv">${esc(r.qty)}</td><td class="w-fd sv ${fcls(r.findings)}">${esc(r.findings)}</td><td class="w-fd sv ${acls(r.action)}">${esc(r.action)}</td></tr>`).join('')}
function secCount(s){const fs=FIELDS(s);const n=fs.filter(f=>has(current.data[s.k][f[0]])).length;return n?n+' of '+fs.length+' filled':'optional'}
function renderJob(){view='job';if(mod==='sales'&&current&&current.data.enq&&!(tab==='quote'&&!isSupply(current.data))){if(openEnquiry(current.data.enq.id))return}if(mod!=='sales'&&current&&isSupply(current.data)&&!isMfg(current.data)){renderSupplyProd();return}if(mod==='sales'){if(!['enq','quote'].includes(tab)||(tab==='quote'&&!perm().prices))tab='enq'}else if(!['insp','done','cert','plan'].includes(tab))tab='insp';const d=current.data;if(tab==='enq'){renderEnquiry();return}if(tab==='quote'&&isSupply(d)){renderSupply();return}if(tab==='plan'&&mod!=='sales'){renderPlan();return}if(tab==='done'){renderDone();return}if(tab==='cert'){renderCert();return}if(tab==='quote'){renderQuote();return}
  const secHtml=secsFor(d).map(s=>{const fs=FIELDS(s);const filled=fs.some(f=>has(d[s.k][f[0]]));
    return `<details class="sec" ${filled?'open':''} data-sec="${s.k}"><summary>${esc(s.t)} <small>${secCount(s)}</small></summary><div class="grid">${fs.map(f=>fieldHtml(s.k+'.'+f[0],f[2]||f[1],d[s.k][f[0]],MULTI.has(f[0])&&false,MULTI.has(f[0]))).join('')}</div>${s.k==='gen'&&canWrite?'<div class="addbar" style="padding:0 12px 12px"><button type="button" class="ghost" id="genClear">Clear all general data</button></div>':''}</details>`}).join('');
  app.innerHTML=`<div class="rtop"><button class="back" id="back" aria-label="Back to reports">‹ Reports</button><h1 id="ttl">${esc(d.gen.jobNo||'New report')}</h1><button class="navy" id="exportWord">Export to Word</button><button class="navy" id="exportJO">Export JO sheet</button></div>${tabsHtml()}
  <div class="rephead"><div class="title-preview">Mechanical Seal Inspection Report</div>${fieldHtml('hdr.preparedBy','Prepared by',d.hdr.preparedBy)}${fieldHtml('hdr.place','Place',d.hdr.place)}${fieldHtml('hdr.date','Date',d.hdr.date)}</div>
  <p class="hint">Every field is optional. Anything left blank is left out of the Word report.</p>
  ${secHtml}
  <details class="sec" ${has(d.history)?'open':''}><summary>Short History on Seal Performance <small>${has(d.history)?'filled':'optional'}</small></summary><div class="grid">${fieldHtml('history','History',d.history,true,true)}</div></details>
  ${gaHtml()}
  <h2 class="tbl">Photographs of Seal &amp; Seal Components</h2><p class="hint">Scroll sideways for all columns. Tap + to add photos.</p>
  <div class="scroll"><table><thead><tr><th class="c-nm">Seal Component</th><th class="w-pos">Pos. No.</th><th class="w-mat">MOC</th><th class="w-qty">Qty</th><th class="w-ph">Photograph</th><th class="w-obs">Observation / Recommendation</th><th class="w-fd">Findings</th><th class="w-fd">Action</th><th class="w-in">In scope</th>${canWrite?'<th class="w-act"></th>':''}</tr></thead><tbody id="tbComps">${compRows()}</tbody></table></div>
  ${canWrite?'<div class="addbar"><button class="ghost" id="addComp">Add component</button><button class="ghost" id="addCompSec">Add section heading</button></div>':''}
  <h2 class="tbl">Scope of Work &amp; Supply</h2><p class="hint">Built automatically from the photo table above. Findings and Action are filled from each observation unless you type your own in the photo table. Untick “In scope” to leave a row out.</p>
  <div class="scroll"><table><thead><tr><th class="c-sr">Sr.</th><th class="c-sd">Part Description</th><th class="w-mat">MOC</th><th class="w-pos">P.O.s No.</th><th class="w-qty">Qty</th><th class="w-fd">Findings</th><th class="w-fd">Action</th></tr></thead><tbody id="tbScope">${scopeRows()}</tbody></table></div>
  ${canWrite?'<div class="danger-zone"><button class="ghost" id="dupJob">Duplicate as new report</button>'+(canDelJob()?'<button class="danger" id="delJob">Delete report</button>':'')+'</div>':''}`;
  document.getElementById('back').onclick=()=>{if(dirty)flush();renderHome();window.scrollTo(0,0)};
  autosizeAll();
}
function lhHtml(){const k=lhKind(current.data);return `<div class="lhrow"><label for="lhSel">Letterhead &amp; logo</label><select id="lhSel" ${ro()}>${Object.entries(LETTERHEADS).map(([v,l])=>`<option value="${v}" ${v===k?'selected':''}>${esc(l)}</option>`).join('')}</select></div>`}
function tabsHtml(){const P=perm();
  if(mod==='sales')return lhHtml()+`<div class="tabs t2" role="tablist"><button role="tab" data-tab="enq" aria-selected="${tab==='enq'}">Enquiry</button>${P.prices?`<button role="tab" data-tab="quote" aria-selected="${tab==='quote'}">${current.data.enq?'Repair cost sheets':'Quotation'+(isSupply(current.data)?' – new supply':' – repair')}</button>`:''}</div>`;
  return lhHtml().replace('</select></div>',`</select><button class="ghost" id="backupOne">Back up this JO</button></div>`)+`<div class="tabs t4" role="tablist"><button role="tab" data-tab="insp" aria-selected="${tab==='insp'}">Seal inspection report</button><button role="tab" data-tab="done" aria-selected="${tab==='done'}">Completion report</button><button role="tab" data-tab="cert" aria-selected="${tab==='cert'}">Test &amp; Warranty certificate</button>${planTabHtml()}</div>`+salesNoteHtml(current.data)+readyBarHtml(current.data)}
function cb(path,label,on){return `<label class="cbx"><input type="checkbox" data-cbpath="${path}" ${on?'checked':''} ${ro()}> ${label}</label>`}
function renderCert(){const d=current.data,c=d.cert,cd=certData(d);const k=certLh(d);
  app.innerHTML=`<div class="rtop"><button class="back" id="back" aria-label="Back to reports">‹ Reports</button><h1 id="ttl">${esc(d.gen.jobNo||'New report')}</h1><button class="navy" id="exportCert">Export certificate</button></div>${tabsHtml()}
  <div class="rephead"><div class="title-preview">Seal Testing and Warranty Certificate</div>
   <div class="f wide"><label for="certLh">Certificate letterhead</label><select id="certLh" class="sel" ${ro()}><option value="same" ${c.lh==='same'?'selected':''}>Same as report (${esc(LETTERHEADS[lhKind(d)])})</option>${Object.entries(LETTERHEADS).map(([v,l])=>`<option value="${v}" ${c.lh===v?'selected':''}>${esc(l)}</option>`).join('')}</select></div></div>
  <h2 class="tbl">Job details</h2><p class="hint">Taken from the inspection report. Blank ones are left out.</p>
  <div class="infobox">${cd.info.map(r=>`<div><span>${esc(r[0])}</span><b>${has(r[1])?esc(r[1]):'<i>not filled</i>'}</b></div>`).join('')}</div>
  <h2 class="tbl">Test</h2><div class="grid plain">${fieldHtml('cert.testTitle','Test type',c.testTitle,true,false,'PNEUMATIC TEST')}${fieldHtml('cert.pressure','Pressure',c.pressure,false,false,'e.g. 2.0 Kg/Cm2')}${fieldHtml('cert.duration','Duration',c.duration,false,false,'e.g. 15 Minutes')}${fieldHtml('cert.medium','Medium',c.medium,false,false,'e.g. Air')}${fieldHtml('cert.result','Result',c.result,false,false,'e.g. NO Leakage was Observed')}${fieldHtml('cert.dateTime','Date & Time',c.dateTime,true,false,'e.g. 17-09-2026, 11.00 AM TO 11.15 AM')}</div>
  <h2 class="tbl">Warranty &amp; sign-off</h2><div class="grid plain">${fieldHtml('cert.warranty','Warranty',c.warranty,true,true)}${fieldHtml('cert.testedBy','Tested by',c.testedBy,false,false,d.gen.lpName)}${fieldHtml('cert.inspectedBy','Inspected by (name)',c.inspectedBy,false,false,d.gen.customerRep||'')}${fieldHtml('cert.inspLabel','Inspected by – company',c.inspLabel,true,false,d.gen.customerName)}</div>
  <div class="opts">${cb('cert.stamp','Add the Leak-Proof company stamp',c.stamp)}<img class="stampprev" src="${STAMP}" alt="Company stamp"></div>`;
  document.getElementById('back').onclick=()=>{if(dirty)flush();renderHome();window.scrollTo(0,0)};autosizeAll()}
function renderDone(){const d=current.data;
  app.innerHTML=`<div class="rtop"><button class="back" id="back" aria-label="Back to reports">‹ Reports</button><h1 id="ttl">${esc(d.gen.jobNo||'New report')}</h1><button class="navy" id="exportDone">Export completion report</button></div>${tabsHtml()}
  <div class="rephead"><div class="title-preview">Mechanical Seal Completion Report</div>${fieldHtml('done.preparedBy','Prepared by',d.done.preparedBy)}${fieldHtml('hdr.place','Place',d.hdr.place)}${fieldHtml('done.date','Report date',d.done.date)}${fieldHtml('done.completionDate','Date of Seal Completion',d.done.completionDate)}</div>
  <p class="hint">General, equipment and operating details, and the scope of work, are taken from the inspection report. Add the photos after assembly and testing here. Every field is optional.</p>
  <h2 class="tbl">Photographs of Seal &amp; Seal Components</h2><p class="hint">One row per part in the scope of work. “Action Taken” is written from each part’s action unless you type your own.</p>
  <div class="scroll"><table><thead><tr><th class="c-nm">Seal Component</th><th class="w-pos">Pos. No.</th><th class="w-mat">MOC</th><th class="w-ph">Photograph</th><th class="w-obs">Action Taken</th></tr></thead><tbody id="tbDone">${doneRows()}</tbody></table></div>
  <h2 class="tbl">Scope of Work &amp; Supply</h2><p class="hint">Same as the inspection report.</p>
  <div class="scroll"><table><thead><tr><th class="c-sr">Sr.</th><th class="c-sd">Part Description</th><th class="w-mat">MOC</th><th class="w-pos">Pos. No.</th><th class="w-qty">Qty</th><th class="w-fd">Findings</th><th class="w-fd">Action Taken</th></tr></thead><tbody id="tbScope">${scopeRows()}</tbody></table></div>`;
  document.getElementById('back').onclick=()=>{if(dirty)flush();renderHome();window.scrollTo(0,0)};autosizeAll()}
function autosize(t){t.style.height='auto';t.style.height=t.scrollHeight+'px'}
function autosizeAll(){app.querySelectorAll('textarea').forEach(autosize)}
window.addEventListener('resize',()=>{if(view==='job')autosizeAll()});
app.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS')e.target.querySelectorAll('textarea').forEach(autosize)},true);
function getAt(path){return path.split('.').reduce((o,k)=>o==null?o:o[k],current.data)}
function setAt(path,v){const ks=path.split('.');const last=ks.pop();const o=ks.reduce((o,k)=>o[k],current.data);o[last]=v}
function rerenderScope(){const tb=document.getElementById('tbScope');if(tb)tb.innerHTML=scopeRows()}
function rerender(list){const tb=document.getElementById('tbComps');if(tb){tb.innerHTML=compRows();tb.querySelectorAll('textarea').forEach(autosize)}rerenderScope()}

app.addEventListener('input',e=>{const p=e.target.dataset.path;if(!p||!current)return;setAt(p,e.target.value);if(e.target.tagName==='TEXTAREA')autosize(e.target);
  if(/^supply\./.test(p)){supTotals();schedule();return}
  if(/^quote\./.test(p)){if(view==='job'&&tab==='quote'){if(isSupply(current.data))supTotals();else qTotals()}schedule();return}
  if(p==='order.type'){const o=current.data.order;if(has(o.type)&&!has(o.date)){o.date=today();const f=document.querySelector('[data-path="order.date"]');if(f)f.value=o.date}}
  if(p==='gen.jobNo')document.getElementById('ttl').textContent=e.target.value||'New report';
  if(/^comps\./.test(p)){const i=+p.split('.')[1];const r=current.data.comps[i];
    if(/\.(obs|findings)$/.test(p)){const tr=e.target.closest('tr');const gf=guessFind(r.obs),ga=guessAct(r.obs,has(r.findings)?r.findings:gf);const fi=tr.querySelector('[data-path$=".findings"]'),ai=tr.querySelector('[data-path$=".action"]');
      if(fi){fi.placeholder=gf;fi.className=fcls(r.findings||gf)}if(ai){ai.placeholder=ga;ai.className=acls(r.action||ga)}}
    if(/\.action$/.test(p))e.target.className=acls(r.action||e.target.placeholder);
    if(p.endsWith('.name')&&r.inScope==null){const cb=e.target.closest('tr').querySelector('.inscope');if(cb)cb.checked=inScope(r)}
    rerenderScope()}
  const det=e.target.closest('details[data-sec]');if(det){const s=SECS3.find(s=>s.k===det.dataset.sec);det.querySelector('summary small').textContent=secCount(s)}
  schedule()});
async function setOrder(id,k,v){const j=jobs.find(x=>x.id===id);if(!j||!canWrite)return;const data=clone(j.data);data.order=Object.assign({type:'',no:'',date:''},data.order||{});
  data.order[k]=v;if(k==='type'){if(has(v)&&!has(data.order.date))data.order.date=today();if(!has(v)){data.order.no='';data.order.date=''}}data.updatedAt=Date.now();j.data=data;await writeDoc(id,data);
  if(view==='home'){const y=window.scrollY,sx=(app.querySelector('.scroll')||{}).scrollLeft||0;renderHome();window.scrollTo(0,y);const sc=app.querySelector('.scroll');if(sc)sc.scrollLeft=sx;
    if(k==='type'&&has(v)){const n=app.querySelector(`input[data-ord="${CSS.escape(id)}"][data-k="no"]`);if(n){n.focus();toast(v+' received. Add its number if you have it.')}}}}
app.addEventListener('change',e=>{if(e.target.name==='kind'&&current){current.data.kind=e.target.value;if(e.target.value==='supply'&&!current.data.supply.items.length)current.data.supply.items.push(blankSupItem());flush();renderJob();return}
  if(e.target.dataset.ppick!=null){if(e.target.value)partPick[e.target.dataset.ppick]=e.target.value;else delete partPick[e.target.dataset.ppick];renderHome();return}
  if(e.target.dataset.ord){setOrder(e.target.dataset.ord,e.target.dataset.k,e.target.value.trim());return}if(e.target.dataset.cbpath&&current){setAt(e.target.dataset.cbpath,e.target.checked);flush();if(tab==='quote')qTotals();return}
  if(e.target.id==='certLh'&&current){current.data.cert.lh=e.target.value;flush();renderJob();return}
  if(e.target.id==='lhSel'&&current){current.data.letterhead=e.target.value;flush();const y=window.scrollY;const open=[...app.querySelectorAll('details.sec')].map(x=>x.open);renderJob();app.querySelectorAll('details.sec').forEach((x,i)=>{if(open[i]!=null)x.open=open[i]});window.scrollTo(0,y);toast('Word reports will use the '+LETTERHEADS[current.data.letterhead]+' letterhead.');return}if(e.target.classList.contains('inscope')&&current){current.data.comps[+e.target.dataset.scope].inScope=e.target.checked;rerenderScope();flush();return}if(e.target.dataset.path)flush()});
let armed=null,armT,armAt=0;
function arm(btn,label,fn){if(armed===btn){if(Date.now()-armAt<500)return;clearTimeout(armT);armed=null;fn();return}armAt=Date.now();if(matchMedia('(pointer:fine)').matches)label=label.replace(/^Tap/,'Click');
  if(armed){armed.classList.remove('arm');armed.textContent=armed.dataset.orig}
  armed=btn;btn.dataset.orig=btn.textContent;btn.classList.add('arm');btn.textContent=label;
  armT=setTimeout(()=>{btn.classList.remove('arm');btn.textContent=btn.dataset.orig;armed=null},3000)}
function focusLast(list){const ins=app.querySelectorAll(`#${list==='comps'?'tbComps':'tbScope'} tr:last-child textarea, #${list==='comps'?'tbComps':'tbScope'} tr:last-child input`);ins[0]&&ins[0].focus()}
app.addEventListener('click',e=>{const tr=e.target.closest('tr[data-row]');if(tr&&!e.target.closest('button,input,select')){openJob(tr.dataset.row);return}const t=e.target.closest('button,img');if(!t)return;if(prClick(t))return;if(lockClick(t))return;if(impClick(t))return;if(analyticsClick(t))return;if(planClick(t))return;if(salesClick(t))return;if(dispatchClick(t))return;if(purchaseClick(t))return;
  if(t.id==='bkOpen'||t.id==='bkOpen2'){renderBackupView();window.scrollTo(0,0);return}
  if(t.id==='bkPick'){pickBackupFolder();return}if(t.id==='bkFolder'){backupToFolder(t);return}if(t.id==='bkZip'){runBackup(t);return}
  if(t.id==='bkRestDir'){folderPicker.value='';folderPicker.click();return}if(t.id==='bkRestZip'){restorePicker.value='';restorePicker.click();return}
  if(t.id==='stChip'){renderStorage();window.scrollTo(0,0);return}
  if(t.id==='mOut'){signOut();return}if(t.id==='mPwd'){renderPwd();return}if(t.id==='mMembers'){renderMembers();window.scrollTo(0,0);return}
  if(document.body.classList.contains('no-export')&&t.matches('#stXlsx,#exportWord,#exportJO,#exportDone,#exportCert,#xGS,#xCost,#xPO,#backupAll,#backupOne,[data-jbk],#regXlsx'))return;
  if(document.body.classList.contains('no-delete')&&t.matches('[data-jdel],[data-jyes],#delJob'))return;
  if(t.dataset.mod){mod=t.dataset.mod;try{localStorage.setItem('lp-mod',mod)}catch(_){}pendingDel=null;renderHome();return}
  if(t.dataset.stab){storeTab=t.dataset.stab;try{localStorage.setItem('lp-store-tab',storeTab)}catch(_){}renderHome();return}
  if(t.id==='stAdd'||t.id==='stAdd2'){stockEdit={uom:'Nos'};renderStockForm();window.scrollTo(0,0);return}
  if(t.dataset.sedit){stockEdit=clone(stock.find(x=>x.id===t.dataset.sedit));renderStockForm();window.scrollTo(0,0);return}
  if(t.id==='stMove'||t.dataset.sin||t.dataset.sout){moveDraft={type:t.dataset.sout?'out':'in',itemId:t.dataset.sin||t.dataset.sout||''};renderMoveForm();window.scrollTo(0,0);return}
  if(t.id==='stXlsx'){exportStock(t);return}
  if(t.dataset.pissue){const pn=partsNeeded().find(x=>x.k===t.dataset.pissue);if(!pn||!pn.item)return;const n=Math.min(pn.left,pn.have);
    arm(t,'Tap to confirm',async()=>{try{await recordMove({type:'out',itemId:pn.item.id,qty:n,date:today(),jobId:pn.j.id,jobNo:pn.d.gen.jobNo,partId:pn.c.id,ref:'',note:'Issued for '+pn.c.name});toast(`Issued ${n} × ${pn.item.desc} to ${pn.d.gen.jobNo||'the job'}.`)}catch(e){toast('Could not save. Try again.')}});return}
  if(t.dataset.openprod){mod='production';try{localStorage.setItem('lp-mod',mod)}catch(_){}openJob(t.dataset.openprod);return}
  if(t.id==='toProd'&&current){current.data.sentToProd=Date.now();current.data.prodSentDate=today();flush();renderJob();toast('Sent to Production. The workshop can now do the inspection report.',5000);return}
  if(t.id==='toProdOpen'&&current){const id=current.id;if(dirty)flush();mod='production';try{localStorage.setItem('lp-mod',mod)}catch(_){}openJob(id);return}
  if(t.id==='addSup'&&current){current.data.supply.items.push(blankSupItem());const tb=document.getElementById('tbSup');if(tb){tb.innerHTML=supRows();tb.querySelectorAll('textarea').forEach(autosize)}supTotals();flush();const ins=app.querySelectorAll('#tbSup tr:last-child textarea');ins[0]&&ins[0].focus();return}
  if(t.dataset.sdel!=null&&current){arm(t,'Remove',()=>{current.data.supply.items.splice(+t.dataset.sdel,1);const tb=document.getElementById('tbSup');if(tb){tb.innerHTML=supRows();tb.querySelectorAll('textarea').forEach(autosize)}supTotals();flush()});return}
  if(t.dataset.htab){homeTab=t.dataset.htab;try{localStorage.setItem('lp-home-tab',homeTab)}catch(_){}renderHome();return}
  if(t.id==='regXlsx'){exportRegister(t);return}if(t.id==='backupAll'){runBackup(t);return}if(t.dataset.jbk){runBackup(t,t.dataset.jbk);return}if(t.dataset.jdel){pendingDel=t.dataset.jdel;pendAt=Date.now();renderHome();const c=app.querySelector('[data-jcancel]');c&&c.focus({preventScroll:true});return}
  if(t.dataset.jcancel){pendingDel=null;renderHome();return}
  if(t.dataset.jyes){if(Date.now()-pendAt<600)return;const id=t.dataset.jyes;pendingDel=null;deleteJob(id);return}if(t.id==='backupOne'){runBackup(t,true);return}if(t.id==='restoreBk'){restorePicker.value='';restorePicker.click();return}
  if(t.dataset.open){openJob(t.dataset.open);return}
  const d=current&&current.data;
  if(t.id==='addComp'||t.id==='addCompSec'){d.comps.push(t.id==='addComp'?blankComp():blankCompSec(''));rerender('comps');flush();focusLast('comps');return}
  if(t.dataset.mv){const [l,i,dir]=t.dataset.mv.split(':');const a=d[l],x=+i,y=x+(+dir);if(y<0||y>=a.length)return;[a[x],a[y]]=[a[y],a[x]];rerender(l);flush();
    const b=app.querySelector(`[data-mv="${l}:${y}:${dir}"]`);b&&b.focus();return}
  if(t.dataset.del){arm(t,'Remove',()=>{const [l,i]=t.dataset.del.split(':');const [gone]=d[l].splice(+i,1);if(!d[l].length)d[l].push(blankComp());rerender(l);flush();if(gone.photos)dropAssets(gone.photos.concat((gone.done&&gone.done.photos)||[]))});return}
  if(t.dataset.add){pickFor=t.dataset.add;picker.value='';picker.click();return}
  if(t.dataset.lb){openLb(t.dataset.lb,+t.dataset.i);return}
  if(t.id==='exportWord'){exportWord(t);return}
  if(t.id==='exportJO'){exportJO(t);return}
  if(t.id==='exportDone'){exportWord(t,true);return}
  if(t.id==='exportCert'){exportCert(t);return}
  if(t.id==='xGS'||t.id==='xCost'||t.id==='xPO'){exportQuote(t,t.id==='xGS'?'gs':t.id==='xPO'?'po':'cost');return}
  if(t.id==='addSpare'){d.quote.extra.push({desc:'',pos:'',uom:'',qty:'',rate:'',boq:'',disc:''});const tb=document.getElementById('tbSpares');if(tb){tb.innerHTML=spareRows();tb.querySelectorAll('textarea').forEach(autosize)}qTotals();flush();const ins=app.querySelectorAll('#tbSpares tr:last-child textarea');ins[0]&&ins[0].focus();return}
  if(t.dataset.qdel!=null){arm(t,'Remove',()=>{d.quote.extra.splice(+t.dataset.qdel,1);const tb=document.getElementById('tbSpares');if(tb){tb.innerHTML=spareRows();tb.querySelectorAll('textarea').forEach(autosize)}qTotals();flush()});return}
  if(t.dataset.tab){if(t.dataset.tab!==tab){tab=t.dataset.tab;renderJob();const tb=app.querySelector('.tabs');if(tb&&tb.getBoundingClientRect().top<0)tb.scrollIntoView()}return}
  if(t.id==='dupJob'){if(dirty)flush();const c=clone(d);c.gen.jobNo=(has(c.gen.jobNo)?c.gen.jobNo+' ':'')+'(copy)';c.hdr.date=today();['sealReceivedDate','inspectionDate'].forEach(k=>c.gen[k]='');
    c.comps=c.comps.map(r=>r.kind==='section'?blankCompSec(r.title):blankComp({name:r.name,posNo:r.posNo,moc:r.moc,qty:r.qty,inScope:r.inScope}));c.history='';c.done=blankDone();c.cert=Object.assign({},CERT_DEF,{lh:d.cert.lh,warranty:d.cert.warranty,stamp:d.cert.stamp,attachInsp:d.cert.attachInsp,attachDone:d.cert.attachDone});{const Q=d.quote;c.quote=Object.assign({},QUOTE_DEF);['validity','currency','fromName','fromPhone','fromEmail','trn','desc','unit','tPrice','tValidity','tWarranty','tDelivery','tPayment','addr','loc','unitName','contractNo','svcDesc','svcRate','svcUom','svcQty','svcBoq','svcDisc','defDisc'].forEach(k=>c.quote[k]=Q[k]);c.quote.items={};c.quote.extra=[]}c.createdAt=Date.now();
    createReport(c,true);toast('Copied all details and parts. Photos, observations and findings start empty.');return}
  if(t.id==='delJob'){arm(t,'Tap again to delete',()=>deleteJob(current.id));return}
});
let pendingDel=null,pendAt=0;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pendingDel&&view==='home'){pendingDel=null;renderHome()}});
async function deleteJob(id){const j=jobs.find(x=>x.id===id);if(!j)return;const all=photoRefs(j.data);
  if(current&&current.id===id){clearTimeout(saveTimer);dirty=false}jobs=jobs.filter(x=>x.id!==id);
  if(mode==='db'){try{await db.doc('jobs/'+id).delete()}catch(e){handleWriteErr(e)}}else lsSave(id,null);
  dropAssets(all);renderHome();const nm=norm(j.data).gen.jobNo;toast((has(nm)?nm:'Report')+' deleted')}
async function dropAssets(list){if(mode!=='db'||!assets)return;for(const p of list||[]){if(!p.startsWith('data:'))try{await assets.delete(p)}catch(_){}}}

