/* ---------- Modules: Sales · Production · Store ---------- */
const MODS=[['sales','Sales'],['production','Production'],['purchase','Purchase'],['store','Store'],['dispatch','Dispatch'],['analytics','Analysis']];
const hasStoreMod=()=>allowedMods().includes('st'+'ore')||allowedMods().includes('purchase');
let mod='production';try{const m=localStorage.getItem('lp-mod');if(m)mod=m}catch(_){}
const allowedMods=()=>{const P=perm();return MODS.map(m=>m[0]).filter(k=>!P.modules||P.modules[k]!==false)};
function modBar(){const A=allowedMods();if(!A.includes(mod))mod=A[0]||'none';
  return A.length>1?`<div class="modbar" role="tablist">${MODS.filter(m=>A.includes(m[0])).map(([k,l])=>`<button role="tab" data-mod="${k}" aria-selected="${mod===k}"><b>${l}</b><small>${k==='sales'?'Visits, enquiries, quotes, PO / LOI':k==='production'?'Inspection, completion, certificates':k==='purchase'?'POs, suppliers &amp; Tally':k==='store'?'Stock, parts &amp; issues':k==='dispatch'?'DN, invoices &amp; Tally':'Charts &amp; figures'}</small></button>`).join('')}</div>`:''}
const isSupply=d=>d.kind==='supply';
const isMfg=d=>!!d&&d.kind==='supply'&&d.route==='inhouse';
const isProdJob=j=>{const d=j.data||{};return (d.kind!=='supply'||d.route==='inhouse')&&(!!d.sentToProd||d.origin!=='sales')};
function isInspected(d){if(isMfg(d))return d.comps.some(c=>c.kind==='part'&&has(c.name));return has(d.gen.inspectionDate)||d.comps.some(c=>c.kind==='part'&&((c.photos||[]).length||(has(c.obs)&&!/^\s*as received\.?\s*$/i.test(c.obs))||has(c.findings)||has(c.action)))}
function isQuoted(d){const q=d.quote;return has(q.quoteNo)||has(q.price)||has(q.svcRate)||(isSupply(d)&&d.supply.items.some(i=>has(i.price)))}
const SUPPLY_DESC='Supply of new mechanical seals / spares as per details below';
const supTotal=d=>d.supply.items.reduce((a,i)=>a+qnum(i.qty)*qnum(i.price),0);
const secH=(t,body,open)=>`<details class="sec" ${open?'open':''}><summary>${t}</summary><div class="grid">${body}</div></details>`;

/* --- home bodies --- */
function jobCards(shown){return `<div class="jobs">${shown.map(({id,d})=>{const c=counts(d);
    return `<div class="jobcard"><button class="job" data-open="${esc(id)}"><div class="no">${esc(d.gen.jobNo||'Untitled report')}</div>
    <div class="meta">${esc(d.eqp.tagNo||'No equipment tag yet')}${has(d.order.oaNo)?' · <b class="oab">OA '+esc(d.order.oaNo)+'</b>':d.enq?' · '+esc(d.enq.no):''}${has(d.enqNote)?' · <b class="notepip">Sales note</b>':''}</div>
    <div class="meta">${esc([d.gen.customerName,d.hdr.date].filter(has).join(', '))}</div>
    <div class="counts"><span class="pill ${esc(regStatus(d).split(' ')[0])}">${esc(regStatus(d))}</span><span>${c.c} component${c.c===1?'':'s'}</span><span>${c.ph} photo${c.ph===1?'':'s'}</span></div></button>${pendingDel===id?`<div class="jobacts confirm" role="alertdialog" aria-label="Confirm delete"><p>Delete <b>${esc(d.gen.jobNo||'this report')}</b> and all its photos? This cannot be undone.</p><button class="ghost" data-jcancel="1">Cancel</button><button class="danger solid" data-jyes="${esc(id)}">Yes, delete</button></div>`:`<div class="jobacts"><button class="ghost" data-jbk="${esc(id)}">Back up</button>${canWrite&&canDelJob()?`<button class="danger" data-jdel="${esc(id)}">Delete</button>`:''}</div>`}</div>`}).join('')}</div>`}
const searchBox=(n)=>n?`<input class="search" id="q" type="search" placeholder="Search job no., enquiry, tag, customer, seal…" value="${esc(query)}">`:'';
function matchQ(d){const q=query.trim().toLowerCase();return !q||[d.gen.jobNo,d.quote.enquiryNo,d.quote.quoteNo,d.eqp.tagNo,d.gen.customerName,d.eqp.sealMake,d.eqp.sealTypeApi,d.eqp.service,d.order.no].join(' ').toLowerCase().includes(q)}
function salesBodyOld(){const list=visJobs().map(j=>({id:j.id,d:norm(j.data)})).sort((a,b)=>(b.d.updatedAt||0)-(a.d.updatedAt||0));const shown=list.filter(j=>matchQ(j.d));
  return `<div class="home-head"><h1>Sales</h1>${canWrite?'<button class="ghost" id="newSupply">New supply enquiry</button><button class="primary" id="newRepair">New repair enquiry</button>':''}</div>
  ${list.length?`<div class="bkbar"><button class="navy" id="regXlsx">Enquiry register (Excel)</button><span class="hint">Repair enquiries go to Production for inspection; the quotation then uses the inspection findings. New supply is quoted directly.</span></div>`:''}
  ${searchBox(list.length)}
  ${shown.length?regHtml(shown):list.length?`<div class="empty"><p>No enquiry matches “${esc(query)}”.</p></div>`:`<div class="empty"><p>No enquiries yet. Log a repair or a new supply enquiry to start.</p></div>`}`}
function productionBody(){const list=visJobs().filter(isProdJob).map(j=>({id:j.id,d:norm(j.data)})).sort((a,b)=>(b.d.updatedAt||0)-(a.d.updatedAt||0));const shown=list.filter(j=>matchQ(j.d)&&jfMatch(j.d));
  return `<div class="home-head"><h1>Production</h1>${canWrite?'<button class="ghost" id="importPdf">Import Word / PDF</button><button class="primary" id="newJob">New report</button>':''}</div>
  ${perm().exports||canWrite?`<div class="bkbar"><button class="ghost" id="bkOpen">Backup &amp; restore</button><span class="hint">Repair lines of Sales enquiries appear here. Mark each job “Ready for dispatch” when the seal is finished and tested.</span></div>`:''}
  <div class="seg" role="tablist"><button role="tab" data-prodview="jobs" aria-selected="${!['plan','out','inh','ord'].includes(prodView)}">Jobs</button><button role="tab" data-prodview="plan" aria-selected="${['plan','out','inh','ord'].includes(prodView)}">Production planning</button></div>${['plan','out','inh','ord'].includes(prodView)&&perm().exports?' <button class="ghost" id="planXlsx">Production plan (Excel)</button>':''}
  ${searchBox(list.length)}${jfBar(list)}
  ${['plan','out','inh','ord'].includes(prodView)?pcSubSeg()+(prodView==='ord'?ordHtml():prodView==='out'?pcOutHtml():prodView==='inh'?pcInHtml():planBoardHtml()):shown.length?jobCards(shown):list.length?`<div class="empty"><p>No report matches “${esc(query)}”.</p></div>`:`<div class="empty"><p>No jobs in production yet. Repair enquiries sent from Sales show up here, or start a report directly.</p>${canWrite?'<button class="primary" id="newJob2">New report</button>':''}</div>`}`}

/* --- Sales: enquiry tab --- */
function renderEnquiry(){const d=current.data,g=d.gen,e=d.eqp;const sup=isSupply(d);const F=(p,l,ph,w,m)=>fieldHtml(p,l,getAt(p),w,m,ph);const st=regStatus(d);
  const prodOk=allowedMods().includes('production');
  app.innerHTML=`<div class="rtop"><button class="back" id="back">‹ Sales</button><h1 id="ttl">${esc(g.jobNo||d.quote.enquiryNo||'New enquiry')}</h1><span class="pill ${esc(st.split(' ')[0])}">${esc(st)}</span></div>${tabsHtml()}
  <div class="typesel"><span>Enquiry type</span><label class="cbx"><input type="radio" name="kind" value="repair"${sup?'':' checked'} ${ro()}> Repair of existing seal</label><label class="cbx"><input type="radio" name="kind" value="supply"${sup?' checked':''} ${ro()}> New supply</label></div>
  ${secH('Enquiry',F('quote.enquiryNo','Enquiry No.')+F('quote.enquiryDate','Enquiry date',today())+F('gen.jobNo','Leak Proof Job No.')+F('gen.customerRef','Customer Ref no.')+F('gen.customerName','Customer name','',true)+F('gen.locationPlant','Location & plant')+F('gen.poNo','Agreement / contract No.'),true)}
  ${secH('Contacts',F('gen.cuName','Customer contact person')+F('gen.cuMobile','Mobile')+F('gen.cuEmail','Email')+F('gen.cuDesignation','Designation')+F('gen.lpName','Leak Proof contact')+F('gen.lpMobile','LP mobile')+F('gen.lpEmail','LP email'),false)}
  ${sup?secH('Requirement',F('enqNotes','What the customer needs','e.g. 2 nos cartridge seals for pump P-101A/B, API 682, SiC/SiC, Viton',true,true),true)
    :secH('Equipment &amp; seal',F('eqp.tagNo','Equipment tag No.')+F('eqp.equipMake','Equipment make')+F('eqp.equipModel','Equipment model')+F('eqp.service','Service')+F('eqp.sealMake','Seal make')+F('eqp.sealTypeApi','Seal type & API plan')+F('eqp.sealSize','Seal size')+F('eqp.shaftSize','Shaft size')+F('eqp.sealDrawingNo','Seal drawing No.')+F('gen.sealReceivedDate','Seal received date')+F('eqp.reasonRemoval','Reason for seal removal','',true,true)+F('enqNotes','Enquiry notes','',true,true),true)}
  ${sup?'':`<div class="handoff">${d.sentToProd?`<div><b>Sent to Production</b> on ${esc(d.prodSentDate||regDate(d.sentToProd))}. Status: ${esc(st)}.</div>${prodOk?'<button class="navy" id="toProdOpen">Open in Production</button>':''}`
    :`<div><b>Not yet sent to Production.</b> When the seal arrives, send the job so the workshop can do the inspection report.</div>${canWrite?'<button class="primary" id="toProd">Send to Production</button>':''}`}</div>`}
  ${perm().prices?`<p class="hint">Next: open the <b>Quotation</b> tab${sup?' and add the items to supply.':' once the inspection findings are in.'}</p>`:''}
  ${canWrite&&perm().del?'<div class="danger-zone"><button class="danger" id="delJob">Delete enquiry</button></div>':''}`;
  document.getElementById('back').onclick=()=>{if(dirty)flush();renderHome();window.scrollTo(0,0)};autosizeAll()}
function orderSec(d){const q=d.quote;return secH('Customer order (PO / LOI)',`<div class="f"><label for="f_order_type">PO / LOI received?</label><select id="f_order_type" class="sel" data-path="order.type" ${ro()}><option value="">${isQuoted(d)?'Pending':'No'}</option><option value="PO"${d.order.type==='PO'?' selected':''}>Yes – PO received</option><option value="LOI"${d.order.type==='LOI'?' selected':''}>Yes – LOI received</option></select></div>`+fieldHtml('order.no','PO / LOI No.',d.order.no)+fieldHtml('order.date','Received date',d.order.date,false,false,'dd.mm.yyyy'),true)}

/* --- Sales: new-supply quotation --- */
function supRows(){const d=current.data;const it=d.supply.items;
  if(!it.length)return `<tr><td colspan="9" class="emptyrow">No items yet. Tap “Add item”.</td></tr>`;
  return it.map((r,i)=>{const p=`supply.items.${i}.`;return `<tr><td class="c-sr">${i+1}</td><td class="c-sd">${TA(p+'desc',r.desc,'Description')}</td><td class="w-mat">${TA(p+'model',r.model,'Model / size')}</td><td class="w-mat">${TA(p+'moc',r.moc,'MOC')}</td>
  <td class="w-uom ctr">${IN(p+'uom',r.uom,'UoM','placeholder="Nos"')}</td><td class="w-qty ctr">${IN(p+'qty',r.qty,'Qty','inputmode="decimal"')}</td><td class="w-rate ctr">${IN(p+'price',r.price,'Unit price','inputmode="decimal" placeholder="0.00"')}</td>
  <td class="w-rate sv" data-st="${i}">${fm(qnum(r.qty)*qnum(r.price))}</td><td class="w-x">${canWrite?`<div class="acts"><button data-sdel="${i}" aria-label="Remove item">×</button></div>`:''}</td></tr>`}).join('')}
function supTotHtml(){const d=current.data,t=supTotal(d),c=qv(d).currency;const R=(l,v,b)=>`<div${b?' class="b"':''}><span>${l}</span><b>${esc(c)} ${fm(v)}</b></div>`;return `<div class="qtot"><h3>New supply quotation</h3>${R('Sub total',t)}${R('VAT 5%',t*.05)}${R('Total',t*1.05,1)}</div>`}
function supTotals(){const d=current.data;d.supply.items.forEach((r,i)=>{const td=app.querySelector(`[data-st="${i}"]`);if(td)td.textContent=fm(qnum(r.qty)*qnum(r.price))});const b=document.getElementById('stotals');if(b)b.innerHTML=supTotHtml()}
function renderSupply(){const d=current.data,q=d.quote,g=d.gen;
  app.innerHTML=`<div class="rtop"><button class="back" id="back">‹ Sales</button><h1 id="ttl">${esc(g.jobNo||q.enquiryNo||'New enquiry')}</h1></div>${tabsHtml()}
  <div class="qexp"><button class="navy" id="xGS">Quotation (Excel)</button></div>
  <p class="hint">New supply quotation. Faint text is what will be used if you leave a box empty.</p>
  ${secH('Quotation details',qField('quoteNo','Quotation No.','e.g. GS-LPAD-2026-016 R0')+qField('quoteDate','Quotation date',today())+qField('enquiryNo','Enquiry No.')+qField('enquiryDate','Enquiry date')+qField('validity','Validity','30 Days')+qField('currency','Currency','AED')
    +qField('customerName','Customer name',g.customerName,true)+qField('contactPerson','Contact person',g.cuName)+qField('contactNo','Contact no. / email',[g.cuEmail,g.cuMobile].filter(has).join(' / '))
    +qField('fromName','From',g.lpName)+qField('fromPhone','From – contact no.',g.lpMobile)+qField('fromEmail','From – email',g.lpEmail)+qField('trn','LP TRN No.')+qField('desc','Heading line',SUPPLY_DESC,true),true)}
  <h2 class="tbl">Items to supply</h2><p class="hint">One row per item. Model / size and MOC print under the description.</p>
  <div class="scroll"><table><thead><tr><th class="c-sr">Sr.</th><th class="c-sd">Description</th><th class="w-mat">Model / Size</th><th class="w-mat">MOC</th><th class="w-uom">UoM</th><th class="w-qty">Qty</th><th class="w-rate">Unit price</th><th class="w-rate">Total</th><th class="w-x"></th></tr></thead><tbody id="tbSup">${supRows()}</tbody></table></div>
  ${canWrite?'<div class="addbar"><button class="ghost" id="addSup">Add item</button></div>':''}
  <h2 class="tbl">Totals</h2><div id="stotals" class="qtots">${supTotHtml()}</div>
  ${orderSec(d)}
  ${secH('Terms &amp; conditions',qField('tPrice','Price')+qField('tValidity','Offer validity')+qField('tWarranty','Warranty','',true,true)+qField('tDelivery','Delivery time','',true)+qField('tPayment','Payment terms')+qField('note','Note','',true,true),false)}
  ${secH('Delivery',fieldHtml('supply.deliveredDate','Delivered to customer on',d.supply.deliveredDate,false,false,'dd.mm.yyyy')+fieldHtml('supply.dnNo','Delivery note No.',d.supply.dnNo),has(d.supply.deliveredDate))}`;
  document.getElementById('back').onclick=()=>{if(dirty)flush();renderHome();window.scrollTo(0,0)};autosizeAll()}
function planSupply(d){const V=qv(d);const P=[];for(let r=1;r<=11;r++)P.push({t:r,v:{}});
  P[3].v={I:V.fromName};P[4].v={C:V.customer,I:V.fromPhone};P[5].v={C:V.contact,I:V.fromEmail};P[6].v={C:V.contactNo,I:nv(V.trn)};
  P[7].v={C:V.enquiryNo,E:V.enquiryDate,I:V.validity};P[8].v={C:V.quoteNo,E:V.quoteDate,I:V.currency};
  P.push({t:12,v:{A:'',B:V.desc}},{t:13,v:{}});let sub=0;
  d.supply.items.filter(i=>has(i.desc)||has(i.price)).forEach((it,i)=>{const r=P.length+1,pr=qnum(it.price),qt=has(it.qty)?qnum(it.qty):1;sub+=pr*qt;
    P.push({t:14,v:{A:i+1,B:it.desc,G:has(it.uom)?it.uom:'Nos',H:has(it.qty)?nv(it.qty):1,I:has(it.price)?pr:'',J:{f:`I${r}*H${r}`,v:pr*qt}}});
    const det=[has(it.model)?'Model / Size: '+it.model:'',has(it.moc)?'MOC: '+it.moc:''].filter(Boolean).join(', ');if(det)P.push({t:16,v:{B:det}});P.push({t:13,v:{}})});
  P.push({t:52,v:{}});
  const last=P.length,r53=P.length+1;
  P.push({t:53,v:{J:{f:`SUM(J12:J${last})`,v:sub}}},{t:54,v:{J:{f:`J${r53}*0.05`,v:sub*.05}}},{t:55,v:{G:'Total in '+V.currency,J:{f:`SUM(J${r53}:J${r53+1})`,v:sub*1.05}}});
  P.push({t:56,v:has(d.quote.note)?{A:'NOTE: '+d.quote.note}:{}},{t:57,v:{}});
  P.push({t:58,v:{C:V.tPrice}},{t:59,v:{C:V.tValidity}},{t:60,v:{C:V.tWarranty}},{t:61,v:{C:V.tDelivery}},{t:62,v:{C:V.tPayment}});
  for(let t=63;t<=68;t++)P.push({t,v:{}});return P}

/* --- xlsx helper (shared) --- */
async function xlsxBook(sheets){const z=new JSZip();const CT='application/vnd.openxmlformats-officedocument.spreadsheetml';
  z.file('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${CT}.worksheet+xml"/>`).join('')}</Types>`);
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  z.file('xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${xe(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><definedNames>${sheets.map((s,i)=>{const m=/<autoFilter ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"/.exec(s.xml);return m?`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xe(s.name)}'!$${m[1]}$${m[2]}:$${m[3]}$${m[4]}</definedName>`:''}).join('')}</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
  z.file('xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml',REG_STYLES);sheets.forEach((s,i)=>z.file(`xl/worksheets/sheet${i+1}.xml`,s.xml));
  return z.generateAsync({type:'blob',mimeType:CT+'.sheet',compression:'DEFLATE'})}
async function saveFile(name,blob,msg){const c=window.claude;let dl=null;try{dl=c&&c.use?await c.use('downloads'):null}catch(_){}
  if(dl){try{await lpSave(dl,{filename:name,data:blob});toast(msg||('Saved '+name),5000)}catch(e){const k=e&&e.code;if(k!=='declined')toast(k==='rate_limited'?'A save is already open. Try again in a moment.':'The file could not be saved here.')}}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast(msg||('Saved '+name),5000)}}
const stamp8=()=>{const dt=new Date();return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`};

