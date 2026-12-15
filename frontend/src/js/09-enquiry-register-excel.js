/* ---------- Enquiry register (Excel) ---------- */
const colName=n=>{let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
function regStatus(d){if(d.invoice&&d.invoice.invNo)return 'Invoiced';if(d.dispatch&&d.dispatch.dnNo)return 'Dispatched';if(d.ready&&d.ready.at)return 'Ready for Dispatch';if(hasDone(d)||(isSupply(d)&&has(d.supply.deliveredDate)))return 'Completed';if(has(d.order.type))return d.order.type+' Received';if(isQuoted(d))return 'Quoted';
  if(!isSupply(d)&&d.confirm&&d.confirm.insp)return 'Inspected';if(!isSupply(d)&&d.sentToProd)return 'In Production';return 'Enquiry'}
const regDate=ts=>{if(!ts)return '';const d=new Date(ts);return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`};
/* column spec: [group, header, width, getter, type]  type: t=text, n=number if numeric, m=money (summed), i=integer (summed) */
const REG_COLS=[
 ['Register','Sr. No.',7,(d,x)=>x.i+1,'i0'],
 ['Register','LP Job No.',16,d=>d.gen.jobNo,'t'],
 ['Register','Status',13,d=>regStatus(d),'t'],
 ['Register','Type',11,d=>isSupply(d)?'New supply':'Repair','t'],
 ['Enquiry & Quotation','Enquiry No.',16,d=>d.quote.enquiryNo,'t'],
 ['Enquiry & Quotation','Received By',10,d=>d.enq&&d.enq.source?({verbal:'Verbal',email:'Email',portal:'Portal'})[d.enq.source]||'':'','t'],
 ['Enquiry & Quotation','Branch',14,d=>{const e=d.enq&&d.enq.id&&typeof enqById==='function'?enqById(d.enq.id):null;return (e&&e.branch)||(d.enq&&d.enq.branch)||''},'t'],
 ['Enquiry & Quotation','Sales Engineer',18,d=>{const e=d.enq&&d.enq.id&&typeof enqById==='function'?enqById(d.enq.id):null;return (e&&e.engineer)||(d.enq&&d.enq.engineer)||''},'t'],
 ['Enquiry & Quotation','Enquiry Date',12,d=>d.quote.enquiryDate,'t'],
 ['Enquiry & Quotation','Quotation No.',22,d=>d.quote.quoteNo,'t'],
 ['Enquiry & Quotation','Quotation Date',12,(d,x)=>has(d.quote.quoteNo)||has(d.quote.quoteDate)?x.V.quoteDate:'','t'],
 ['Customer Order','PO / LOI Received',14,d=>has(d.order.type)?'Yes – '+d.order.type:(regStatus(d)==='Quoted'?'Pending':''),'t'],
 ['Customer Order','OA No.',16,d=>d.order.oaNo||'','t'],
 ['Customer Order','PO / LOI No.',18,d=>d.order.no,'t'],
 ['Customer Order','Received Date',12,d=>d.order.date,'t'],
 ['Customer','Customer Name',28,(d,x)=>x.V.customer,'t'],
 ['Customer','Location & Plant',22,d=>d.gen.locationPlant,'t'],
 ['Customer','Customer Ref No.',16,d=>d.gen.customerRef,'t'],
 ['Customer','PO / Agreement No.',18,d=>d.gen.poNo,'t'],
 ['Job Dates','Seal Received',12,d=>d.gen.sealReceivedDate,'t'],
 ['Job Dates','Inspection',12,d=>d.gen.inspectionDate,'t'],
 ['Job Dates','Prepared By',16,d=>d.hdr.preparedBy,'t'],
 ['Job Dates','Completion',12,d=>d.done.completionDate||d.done.date,'t'],
 ['Equipment','Tag No.',16,d=>d.eqp.tagNo,'t'],
 ['Equipment','Equipment Make',16,d=>d.eqp.equipMake,'t'],
 ['Equipment','Model',14,d=>d.eqp.equipModel,'t'],
 ['Equipment','Type',14,d=>d.eqp.equipType,'t'],
 ['Equipment','Equip. Sr. No.',14,d=>d.eqp.equipSrNo,'t'],
 ['Equipment','Service',18,d=>d.eqp.service,'t'],
 ['Equipment','RPM',8,d=>d.eqp.rpm,'n'],
 ['Mechanical Seal','Seal Make',14,d=>d.eqp.sealMake,'t'],
 ['Mechanical Seal','Seal Type & API Plan',24,d=>d.eqp.sealTypeApi,'t'],
 ['Mechanical Seal','Seal Size',10,d=>d.eqp.sealSize,'t'],
 ['Mechanical Seal','Shaft Size',10,d=>d.eqp.shaftSize,'t'],
 ['Mechanical Seal','Seal Drawing No.',18,d=>d.eqp.sealDrawingNo,'t'],
 ['Mechanical Seal','Seal Code',18,d=>d.eqp.sealCode,'t'],
 ['Mechanical Seal','Material Code',16,d=>d.eqp.sealMaterialCode,'t'],
 ['Mechanical Seal','No. of Seals',9,d=>d.eqp.noOfSeals,'n'],
 ['Mechanical Seal','Seal Position',14,d=>d.eqp.sealPosition,'t'],
 ['Operating Details','Fluid',16,d=>d.op.fluid,'t'],
 ['Operating Details','Temp',9,d=>d.op.temp,'t'],
 ['Operating Details','Discharge Press.',11,d=>d.op.dischargePressure,'t'],
 ['Operating Details','Suction Press.',11,d=>d.op.suctionPressure,'t'],
 ['Operating Details','Stuffing Box Press.',11,d=>d.op.stuffingBoxPressure,'t'],
 ['Operating Details','Sp. Gravity',9,d=>d.op.sg,'t'],
 ['Operating Details','Viscosity',9,d=>d.op.viscosity,'t'],
 ['Operating Details','Vapor Press.',10,d=>d.op.vaporPressure,'t'],
 ['Leak Proof Quotation','Qty',7,(d,x)=>x.Q?(isSupply(d)?d.supply.items.reduce((a,i)=>a+qnum(i.qty),0):x.V.qty):'','n'],
 ['Leak Proof Quotation','Total incl. VAT',16,(d,x)=>x.T.rep>0?x.T.repT:'','m'],
 ['Repair Cost (BOQ rates)','Final Invoice',22,(d,x)=>x.R?x.T.fin:'','m'],
 ['Offer for PO (after discount)','Final Invoice',26,(d,x)=>x.R?x.T.finO:'','m'],
 ['Dispatch','Ready Date',12,d=>d.ready&&d.ready.date||'','t'],['Dispatch','DN No.',18,d=>d.dispatch&&d.dispatch.dnNo||'','t'],['Dispatch','DN Date',12,d=>d.dispatch&&d.dispatch.date||'','t'],['Dispatch','Invoice No.',18,d=>d.invoice&&d.invoice.invNo||'','t'],['Dispatch','Invoice Date',12,d=>d.invoice&&d.invoice.date||'','t'],
 ['Register','Last Updated',12,d=>regDate(d.updatedAt),'t']];

const REG_STYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>
<fonts count="5"><font><sz val="10"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="10"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="15"/><color rgb="FFA50E14"/><name val="Calibri"/><family val="2"/></font><font><i/><sz val="10"/><color rgb="FF5D6672"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3A6B"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFA50E14"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE4E9F1"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF4F6F9"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFB7BEC8"/></left><right style="thin"><color rgb="FFB7BEC8"/></right><top style="thin"><color rgb="FFB7BEC8"/></top><bottom style="thin"><color rgb="FFB7BEC8"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="14"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="1" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="164" fontId="2" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="1" fontId="2" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
/* style ids: 1 header, 2 group header, 3 text, 4 money, 5 integer, 6 title, 7 total label, 8 total money, 9 note, 10 status/key, 11 total integer */
function rgCell(ref,v,s){if(v==null||v==='')return `<c r="${ref}" s="${s}"/>`;
  if(typeof v==='object')return `<c r="${ref}" s="${s}"><f>${xe(v.f)}</f><v>${+(+v.v||0).toFixed(6)}</v></c>`;
  if(typeof v==='number'&&isFinite(v))return `<c r="${ref}" s="${s}"><v>${+v.toFixed(6)}</v></c>`;
  return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xe(String(v).replace(/\r?\n/g,' / '))}</t></is></c>`}
function rgVal(v,type){if(type==='m'||type==='i'||type==='i0')return v===''||v==null?'':+v;if(type==='n'){const x=nv(v);return x}return v==null?'':String(v)}
/* sheet: {title, sub, groups:[{name,from,to}]|null, cols:[{h,w,type}], rows:[[...]], keyCols:Set of col idx styled bold, totals:bool} */
function rgSheet(S){const nC=S.cols.length,L=colName(nC);let r=0,xml='';const merges=[];
  const row=(cells,ht)=>{r++;xml+=`<row r="${r}"${ht?` ht="${ht}" customHeight="1"`:''}>${cells}</row>`};
  row(rgCell('A1',S.title,6),22);merges.push(`A1:${L}1`);
  row(rgCell('A2',S.sub,9));merges.push(`A2:${L}2`);
  if(S.groups){let c='';S.groups.forEach(g=>{for(let k=g.from;k<=g.to;k++)c+=rgCell(colName(k+1)+(r+1),k===g.from?g.name:'',2);if(g.to>g.from)merges.push(`${colName(g.from+1)}${r+1}:${colName(g.to+1)}${r+1}`)});row(c,18)}
  const hr=r+1;row(S.cols.map((c,k)=>rgCell(colName(k+1)+hr,c.h,1)).join(''),30);
  const first=r+1;
  S.rows.forEach(vals=>{const n=r+1;row(vals.map((v,k)=>{const t=S.cols[k].type;const val=rgVal(v,t);
    const st=t==='m'?4:(t==='i'||t==='i0'||(t==='n'&&typeof val==='number'))?5:(S.keyCols&&S.keyCols.has(k))?10:3;return rgCell(colName(k+1)+n,val,st)}).join(''))});
  const last=Math.max(r,first);
  if(S.totals&&S.rows.length){const n=r+1;row(S.cols.map((c,k)=>{const ref=colName(k+1)+n;
    if(k===0)return rgCell(ref,'',7);if(k===1)return rgCell(ref,'TOTAL ('+S.rows.length+')',7);
    if(c.type==='m'||c.type==='i'){const col=colName(k+1);const sum=S.rows.reduce((a,v)=>a+(+v[k]||0),0);return rgCell(ref,{f:`SUBTOTAL(9,${col}${first}:${col}${last})`,v:sum},c.type==='m'?8:11)}
    return rgCell(ref,'',7)}).join(''))}
  const fz=S.freezeCols||0;const tl=colName(fz+1)+first;
  const pane=`<pane${fz?` xSplit="${fz}"`:''} ySplit="${first-1}" topLeftCell="${tl}" activePane="${fz?'bottomRight':'bottomLeft'}" state="frozen"/><selection pane="${fz?'bottomRight':'bottomLeft'}" activeCell="${tl}" sqref="${tl}"/>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${L}${r}"/><sheetViews><sheetView workbookViewId="0" zoomScale="90">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="14"/><cols>${S.cols.map((c,k)=>`<col min="${k+1}" max="${k+1}" width="${c.w}" customWidth="1"/>`).join('')}</cols><sheetData>${xml}</sheetData><autoFilter ref="A${hr}:${L}${last}"/>${merges.length?`<mergeCells count="${merges.length}">${merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>`:''}<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="0" fitToHeight="0"/></worksheet>`}
function regCols(){return perm().prices?REG_COLS:REG_COLS.filter(c=>!/Quotation$|Repair Cost|Offer for PO/.test(c[0]))}
function regData(list){const C=regCols();
  const items=list.map(j=>({id:j.id,d:norm(j.data)})).sort((a,b)=>String(a.d.gen.jobNo||'').localeCompare(String(b.d.gen.jobNo||''),undefined,{numeric:true})||(a.d.createdAt||0)-(b.d.createdAt||0));
  const rows=items.map(({d},i)=>{const V=qv(d),T=quoteCalc(d),q=d.quote;const x={i,V,T,Q:hasQuote(d),R:has(q.svcRate)||spareList(d).some(s=>s.include&&has(s.rate))};
    return C.map(c=>{try{return c[3](d,x)}catch(e){return ''}})});
  const groups=[];C.forEach((c,k)=>{const g=groups[groups.length-1];if(g&&g.name===c[0]&&g.to===k-1)g.to=k;else groups.push({name:c[0],from:k,to:k})});
  return{items,rows,groups,C}}
function regHtml(shown){const {items,rows,groups,C}=regData(shown.map(j=>({id:j.id,data:j.d})));
  const st={Enquiry:0,'In Production':0,Inspected:0,Quoted:0,Completed:0,'PO Received':0,'LOI Received':0};items.forEach(({d})=>{const k=regStatus(d);st[k]=(st[k]||0)+1});
  const sum=k=>rows.reduce((a,r)=>a+(+r[k]||0),0);const idx=h=>C.findIndex(c=>c[1]===h);
  const cur=(items.find(({d})=>has(d.quote.currency))||{d:{quote:{currency:'AED'}}}).d.quote.currency||'AED';
  const qv0=idx('Total incl. VAT'),po=C.findIndex(c=>c[0].startsWith('Offer'));
  const tiles=[['Enquiries',items.length],['New / in production',st.Enquiry+st['In Production']+st.Inspected],['Quoted, awaiting PO',st.Quoted],['PO / LOI received',(st['PO Received']||0)+(st['LOI Received']||0)],['Completed',st.Completed],['Ready for dispatch',st['Ready for Dispatch']||0],['Dispatched / invoiced',(st.Dispatched||0)+(st.Invoiced||0)]];
  if(qv0>=0)tiles.push(['Quoted value incl. VAT',cur+' '+fm(sum(qv0))]);if(po>=0)tiles.push(['Offers for PO',cur+' '+fm(sum(po))]);
  const cls=k=>k===0?'s0':k===1?'s1':'';
  const byId={};items.forEach(it=>byId[it.id]=it.d);
  const cell=(v,k,id)=>{const t=C[k][4],h=C[k][1],o=byId[id].order;if(h==='Status')return `<td class="c"><span class="pill ${esc(String(v).split(' ')[0])}">${esc(v)}</span></td>`;
    if(canWrite&&!byId[id].enq&&h==='PO / LOI Received')return `<td class="c"><select class="ordsel" data-ord="${esc(id)}" data-k="type" aria-label="PO or LOI received"><option value="">${regStatus(byId[id])==='Quoted'?'Pending':'No'}</option><option value="PO"${o.type==='PO'?' selected':''}>Yes – PO</option><option value="LOI"${o.type==='LOI'?' selected':''}>Yes – LOI</option></select></td>`;
    if(canWrite&&!byId[id].enq&&(h==='PO / LOI No.'||h==='Received Date'))return `<td class="ordin"><input data-ord="${esc(id)}" data-k="${h==='PO / LOI No.'?'no':'date'}" value="${esc(v)}" placeholder="${h==='PO / LOI No.'?'PO / LOI No.':'dd.mm.yyyy'}" aria-label="${esc(h)}"${has(o.type)?'':' disabled'}></td>`;
    if(k===1)return `<td class="s1"><button class="linkbtn" data-open="${esc(id)}">${esc(v||'Untitled')}</button></td>`;
    if(t==='m')return `<td class="m">${v===''||v==null?'':fm(+v)}</td>`;
    return `<td class="${[cls(k),t==='t'?'':'c'].filter(Boolean).join(' ')}"${has(v)&&String(v).length>28?` title="${esc(v)}"`:''}>${esc(v)}</td>`};
  return `<div class="rgstats">${tiles.map(t=>`<div><span>${t[0]}</span><b>${esc(t[1])}</b></div>`).join('')}</div>
  <div class="scroll"><table class="rg"><thead><tr>${groups.map(g=>`<th class="gp" colspan="${g.to-g.from+1}">${esc(g.name)}</th>`).join('')}</tr>
  <tr>${C.map((c,k)=>`<th class="${cls(k)}">${esc(c[1])}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r,i)=>`<tr data-row="${esc(items[i].id)}">${r.map((v,k)=>cell(v,k,items[i].id)).join('')}</tr>`).join('')}
  <tr class="tot">${C.map((c,k)=>k===1?`<td class="s1">Total (${rows.length})</td>`:c[4]==='m'?`<td class="m">${fm(sum(k))}</td>`:`<td class="${cls(k)}"></td>`).join('')}</tr></tbody></table></div>
  <p class="hint" style="margin-top:8px">Tap a row to open that job. Search above filters the register; “Enquiry register (Excel)” downloads all jobs.</p>`}
async function buildRegister(list){
  const {items,rows:regRows,groups,C}=regData(list);
  const stamp=today(),sub=`Leak-Proof Pumps & Seals ME · Generated ${stamp} · ${items.length} job${items.length===1?'':'s'} · Amounts as entered in each job's quotation tab`;
  const sheets=[
    {name:'Enquiry Register',xml:rgSheet({title:'ENQUIRY REGISTER',sub,groups,cols:C.map(c=>({h:c[1],w:c[2],type:c[4]})),rows:regRows,keyCols:new Set([1,2]),totals:true,freezeCols:2})}];
  const blob=await xlsxBook(sheets);
  const dt=new Date();const name=`Enquiry Register ${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}.xlsx`;
  return{name,blob,count:items.length}}
async function exportRegister(btn){if(!window.JSZip){toast('Excel export could not load. Check your connection and reload.');return}
  if(!visJobs().length){toast('There are no reports to put in the register yet.');return}
  const label=btn.textContent;btn.disabled=true;btn.textContent='Building…';
  try{if(dirty)await flush();const {name,blob,count}=await buildRegister(visJobs());const msg=`Saved ${name} with ${count} job${count===1?'':'s'}.`;
    const c=window.claude;let dl=null;try{dl=c&&c.use?await c.use('downloads'):null}catch(_){}
    if(dl){try{await lpSave(dl,{filename:name,data:blob});toast(msg,5000)}catch(e){const k=e&&e.code;if(k!=='declined')toast(k==='rate_limited'?'A save is already open. Try again in a moment.':'The file could not be saved here.')}}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast(msg,5000)}
  }catch(e){console.error(e);toast('Register export failed. Try again.')}
  btn.disabled=false;btn.textContent=label}

