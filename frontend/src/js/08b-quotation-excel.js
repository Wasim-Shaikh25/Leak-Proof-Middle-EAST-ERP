const QUOTE_DEF={quoteNo:'',quoteDate:'',enquiryNo:'',enquiryDate:'',validity:'30 Days',currency:'AED',customerName:'',contactPerson:'',contactNo:'',fromName:'',fromPhone:'',fromEmail:'',trn:'100453808600003',
  desc:'Repair and Refurbishment of an existing mechanical seal',sealSize:'',faceCombo:'',materials:'',unit:'Nos',qty:'1',price:'',
  tPrice:'Delivery to your store.',tValidity:'30 Days validity from Date of Offer.',tWarranty:'12 Months from the date of installation or 18 Months from the date of supply whichever occurs first against material defect and workmanship. Warranty is null & void towards Mechanical Damage.',tDelivery:'Within 6 - 7 weeks from the date of techno-commercial approval.',tPayment:'30 days',note:'',
  addr:'',loc:'',unitName:'',costDate:'',subDate:'',contractNo:'',svcDesc:'Service charges for repair of Mechanical Seal (Pusher type) ≥2” Size < 3”',svcRate:'',svcUom:'PC',svcQty:'1',svcBoq:'',svcDisc:'',defDisc:'',items:{},extra:[]};
const qnum=v=>{const x=parseFloat(String(v??'').replace(/,/g,''));return isFinite(x)?x:0};
const nv=v=>{const s=String(v??'').trim();return /^-?\d+(\.\d+)?$/.test(s)&&s.length<16?+s:s};
const fm=x=>x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const NA=v=>!has(v)||/^(na|n\/a|nil|not available|-)$/i.test(String(v).trim());
function qParts(d,re){return d.comps.filter(c=>c.kind==='part'&&has(c.name)&&inScope(c)&&re.test(compScope(c).a||''))}
const newParts=d=>qParts(d,/^\s*new/i),reuseParts=d=>qParts(d,/re-?use|lapp|repair/i);
function partLine(c){const a=compScope(c).a||'';return [NA(c.posNo)?'':'Pos No. '+c.posNo,c.name+(NA(c.moc)?'':' in '+c.moc)].filter(Boolean).join(' - ')+(has(c.qty)?' - '+c.qty+' Nos':'')+(/lapp/i.test(a)?' (Lapping)':/repair/i.test(a)?' (Repair)':'')}
function autoSize(d){const e=d.eqp;return !NA(e.sealSize)?e.sealSize:(!NA(e.shaftSize)?e.shaftSize:'')}
function autoFace(d){const ab=m=>{m=String(m||'');if(/silicon\s*carbide|\bsic\b/i.test(m))return 'SiC';if(/tungsten|\btc\b|\bwc\b/i.test(m))return 'TC';if(/carbon|car-?m|graphite/i.test(m))return 'Car';if(/ceramic|alumina/i.test(m))return 'Ceramic';return m.trim()};
  const fs=[];d.comps.forEach(c=>{if(c.kind!=='part'||!inScope(c)||NA(c.moc))return;if(/face|seat|seal ring|mating ring|stationary|rotary ring/i.test(c.name)&&!/o-?ring|gasket|carrier|holder|retainer|screw|clip|bush|spring/i.test(c.name)){const a=ab(c.moc);if(a&&!fs.includes(a))fs.push(a)}});return fs.slice(0,2).join(' Vs ')}
function autoMat(d){const el=[],hw=[];d.comps.forEach(c=>{if(c.kind!=='part'||!inScope(c)||NA(c.moc))return;const m=c.moc.trim();
    if(/o-?ring|gasket|bellow|elastomer|u.?cup|wedge/i.test(c.name)){if(!el.includes(m))el.push(m)}
    else if(!/face|seat|seal ring|mating|stationary|bush|spring|screw|bolt|clip|pin/i.test(c.name)){if(!hw.includes(m))hw.push(m)}});
  return [el.length?'Elastomers in '+el.slice(0,2).join(' & '):'',hw.length?'Hardware in '+hw.slice(0,2).join(' & '):''].filter(Boolean).join(' and ')}
function qv(d){const q=d.quote,g=d.gen,e=d.eqp;const P=(v,a)=>has(v)?v:(a||'');
  return{quoteNo:q.quoteNo,quoteDate:P(q.quoteDate,today()),enquiryNo:q.enquiryNo,enquiryDate:q.enquiryDate,validity:q.validity,currency:P(q.currency,'AED'),
    customer:P(q.customerName,g.customerName),contact:P(q.contactPerson,g.cuName),contactNo:P(q.contactNo,[g.cuEmail,g.cuMobile].filter(has).join(' / ')),
    fromName:P(q.fromName,g.lpName),fromPhone:P(q.fromPhone,g.lpMobile),fromEmail:P(q.fromEmail,g.lpEmail),trn:q.trn,
    desc:P(q.desc,isSupply(d)?SUPPLY_DESC:QUOTE_DEF.desc),sealSize:P(q.sealSize,autoSize(d)),face:P(q.faceCombo,autoFace(d)),mat:P(q.materials,autoMat(d)),unit:P(q.unit,'Nos'),qty:P(q.qty,'1'),price:q.price,
    tPrice:q.tPrice,tValidity:q.tValidity,tWarranty:q.tWarranty,tDelivery:q.tDelivery,tPayment:q.tPayment,
    loc:P(q.loc,g.locationPlant),unitName:q.unitName,addr:q.addr,costDate:P(q.costDate,today()),subDate:P(q.subDate,today()),contractNo:P(q.contractNo,g.poNo),ref:g.customerRef,jobNo:g.jobNo,tag:e.tagNo}}
function spareList(d){const q=d.quote;const L=[];
  newParts(d).forEach(c=>{const o=q.items[c.id]||{};const ad=c.name+(NA(c.moc)?'':', MOC '+c.moc);const aq=has(c.qty)?c.qty:'1';const ap=NA(c.posNo)?'':c.posNo;
    L.push({key:c.id,path:'quote.items.'+c.id,o,include:o.include!==false,descA:ad,posA:ap,qtyA:aq,desc:has(o.desc)?o.desc:ad,pos:has(o.pos)?o.pos:ap,uom:has(o.uom)?o.uom:'Each',qty:has(o.qty)?o.qty:aq,rate:o.rate||'',boq:o.boq||'',disc:has(o.disc)?o.disc:(q.defDisc||'')})});
  q.extra.forEach((x,i)=>L.push({key:'x'+i,extra:i,path:'quote.extra.'+i,o:x,include:true,descA:'',posA:'',qtyA:'1',desc:x.desc||'',pos:x.pos||'',uom:has(x.uom)?x.uom:'Each',qty:has(x.qty)?x.qty:'1',rate:x.rate||'',boq:x.boq||'',disc:has(x.disc)?x.disc:(q.defDisc||'')}));
  return L}
const offerRate=(rate,disc)=>qnum(rate)*(100-qnum(disc))/100;
function quoteCalc(d){const q=d.quote,V=qv(d);const sp=spareList(d).filter(s=>s.include);const sq=has(q.svcQty)?qnum(q.svcQty):1;
  const rep=isSupply(d)?supTotal(d):qnum(V.price)*qnum(V.qty);const svc=qnum(q.svcRate)*sq;const spT=sp.reduce((a,s)=>a+qnum(s.rate)*qnum(s.qty),0);
  const svcO=offerRate(q.svcRate,has(q.svcDisc)?q.svcDisc:q.defDisc)*sq;const spO=sp.reduce((a,s)=>a+offerRate(s.rate,s.disc)*qnum(s.qty),0);
  return{rep,repT:rep*1.05,svc,spT,grand:svc+spT,fin:(svc+spT)*1.05,svcO,spO,grandO:svcO+spO,finO:(svcO+spO)*1.05,cur:V.currency}}

/* --- UI --- */
function qField(k,label,ph,wide,multi){return fieldHtml('quote.'+k,label,current.data.quote[k],wide,multi,ph)}
function spareRows(){const d=current.data,q=d.quote;const L=spareList(d);
  if(!L.length)return `<tr><td colspan="10" class="emptyrow">No parts are marked “New” in the photo table yet. Add a spare by hand if you need one.</td></tr>`;
  return L.map(r=>`<tr><td class="w-in ctr">${r.extra==null?`<input type="checkbox" class="inscope" data-cbpath="${r.path}.include" ${r.include?'checked':''} aria-label="Include in quotation" ${ro()}>`:''}</td>
  <td class="c-qd">${TA(r.path+'.desc',r.o.desc||'','Description').replace('<textarea ',`<textarea placeholder="${esc(r.descA)}" `)}</td>
  <td class="w-pos ctr">${IN(r.path+'.pos',r.o.pos||'','Pos. No.',`placeholder="${esc(r.posA)}"`)}</td>
  <td class="w-uom ctr">${IN(r.path+'.uom',r.o.uom||'','UoM','placeholder="Each"')}</td>
  <td class="w-qty ctr">${IN(r.path+'.qty',r.o.qty||'','Qty',`inputmode="decimal" placeholder="${esc(r.qtyA)}"`)}</td>
  <td class="w-rate ctr">${IN(r.path+'.rate',r.o.rate||'','Unit rate','inputmode="decimal" placeholder="0.00"')}</td>
  <td class="w-boq ctr">${IN(r.path+'.boq',r.o.boq||'','BOQ reference','placeholder="Bill No."')}</td>
  <td class="w-qty ctr">${IN(r.path+'.disc',r.o.disc||'','RCG discount %',`inputmode="decimal" placeholder="${esc(q.defDisc||'0')}"`)}</td>
  <td class="w-rate sv" data-qt="${r.key}">${fm(qnum(r.rate)*qnum(r.qty))}</td>
  <td class="w-x">${r.extra!=null&&canWrite?`<div class="acts"><button data-qdel="${r.extra}" aria-label="Remove spare">×</button></div>`:''}</td></tr>`).join('')}
function qTotalsHtml(){const t=quoteCalc(current.data);const c=t.cur;const R=(l,v,b)=>`<div${b?' class="b"':''}><span>${l}</span><b>${c} ${fm(v)}</b></div>`;
  if(lhKind(current.data)!=='rcg')return `${current.data.enq&&!has(current.data.quote.price)?'':`<div class="qtot"><h3>Leak Proof quotation</h3>${R('Sub total',t.rep)}${R('VAT 5%',t.rep*.05)}${R('Total',t.repT,1)}</div>`}${t.grand>0||current.data.enq?`<div class="qtot"><h3>Repair cost (service + spares)</h3>${R('Service charges',t.svc)}${R('Spares',t.spT)}${R('Grand total',t.grand)}${R('VAT 5%',t.grand*.05)}${R('Total',t.fin,1)}</div>`:''}`+qLinkHtml();
  return `<div class="qtot"><h3>LP-ADNOC – repair cost (BOQ rates)</h3>${R('Service charges',t.svc)}${R('Spares',t.spT)}${R('Grand total',t.grand)}${R('VAT 5%',t.grand*.05)}${R('Final invoice amount',t.fin,1)}</div>
  <div class="qtot"><h3>LP-RCG – offer for PO release (after discount)</h3>${R('Service charges',t.svcO)}${R('Spares',t.spO)}${R('Grand total',t.grandO)}${R('VAT 5%',t.grandO*.05)}${R('Final invoice amount',t.finO,1)}</div>`+qLinkHtml()}
function qTotals(){const d=current.data;spareList(d).forEach(r=>{const td=app.querySelector(`[data-qt="${r.key}"]`);if(td)td.textContent=fm(qnum(r.rate)*qnum(r.qty))});const b=document.getElementById('qtotals');if(b)b.innerHTML=qTotalsHtml()}
function renderQuote(){const d=current.data,q=d.quote,g=d.gen,V=qv(d);newParts(d).forEach(c=>{if(!q.items[c.id])q.items[c.id]={}});
  const nw=newParts(d),ru=reuseParts(d);const sec=(t,body,open)=>`<details class="sec" ${open?'open':''}><summary>${t}</summary><div class="grid">${body}</div></details>`;
  app.innerHTML=`<div class="rtop"><button class="back" id="back" aria-label="Back">‹ ${repReturn?'Quotation':'Reports'}</button><h1 id="ttl">${esc(g.jobNo||'New report')}</h1></div>${tabsHtml()}
  <div class="qexp">${lhKind(d)==='rcg'?'<button class="navy" id="xCost">LP-ADNOC</button><button class="navy" id="xPO">LP-RCG</button>':'<button class="navy" id="xGS">Quotation (Excel)</button>'}</div>
  <p class="hint">Filled from the inspection report. Faint text is what will be used if you leave a box empty; type to change it. Prices, BOQ references and discounts are yours to fill.</p>
  ${d.enq?`<p class="hint">Part of enquiry <b>${esc(d.enq.no)}</b>. The customer quotation is prepared in Sales → Quotations; these are the per-seal repair cost sheets.${has(d.order.oaNo)?' Order: OA <b>'+esc(d.order.oaNo)+'</b> ('+esc(d.order.type+' '+d.order.no)+').':''}</p>`:sec('Customer order (PO / LOI)',`<div class="f"><label for="f_order_type">PO / LOI received?</label><select id="f_order_type" class="sel" data-path="order.type" ${ro()}><option value="">${has(q.quoteNo)||has(q.price)?'Pending':'No'}</option><option value="PO"${d.order.type==='PO'?' selected':''}>Yes – PO received</option><option value="LOI"${d.order.type==='LOI'?' selected':''}>Yes – LOI received</option></select></div>`+fieldHtml('order.no','PO / LOI No.',d.order.no)+fieldHtml('order.date','Received date',d.order.date,false,false,'dd.mm.yyyy'),true)}
  ${sec('Quotation details',qField('quoteNo','Quotation No.','e.g. GS-LPAD-2026-016 R0')+qField('quoteDate','Quotation date',today())+qField('enquiryNo','Enquiry No.')+qField('enquiryDate','Enquiry date')+qField('validity','Validity','30 Days')+qField('currency','Currency','AED')
    +qField('customerName','Customer name',g.customerName,true)+qField('contactPerson','Contact person',g.cuName)+qField('contactNo','Contact no. / email',[g.cuEmail,g.cuMobile].filter(has).join(' / '))
    +qField('fromName','From',g.lpName)+qField('fromPhone','From – contact no.',g.lpMobile)+qField('fromEmail','From – email',g.lpEmail)+qField('trn','LP TRN No.'),true)}
  ${sec('Repair &amp; price',qField('desc','Description',QUOTE_DEF.desc,true)+qField('sealSize','Seal size',autoSize(d))+qField('faceCombo','Face combination',autoFace(d))+qField('materials','Elastomers &amp; hardware',autoMat(d),true,true)
    +qField('unit','Unit','Nos')+qField('qty','Qty','1')+qField('price','Unit price ('+esc(V.currency)+')','0.00'),true)}
  <div class="qparts"><div><h3>Parts to be replaced with New (${nw.length})</h3>${nw.length?'<ul>'+nw.map(c=>`<li>${esc(partLine(c))}</li>`).join('')+'</ul>':'<p class="hint">None marked “New”.</p>'}</div>
   <div><h3>Parts to be reused (${ru.length})</h3>${ru.length?'<ul>'+ru.map(c=>`<li>${esc(partLine(c))}</li>`).join('')+'</ul>':'<p class="hint">None marked “Reuse”.</p>'}</div>
   <p class="hint">These lists come from the photo table’s Action column, and are written into the quotation’s scope of work.</p></div>
  ${sec('Terms &amp; conditions',qField('tPrice','Price')+qField('tValidity','Offer validity')+qField('tWarranty','Warranty','',true,true)+qField('tDelivery','Delivery time',''  ,true)+qField('tPayment','Payment terms')+qField('note','Note','',true,true),false)}
  ${sec(lhKind(d)==='rcg'?'RCG / ADNOC repair cost &amp; offer details':'Repair cost – service charges',qField('addr','Customer address','e.g. Al Ruwais Industrial City-Abu Dhabi, UAE',true)+qField('loc','LOC',g.locationPlant)+qField('unitName','Unit','e.g. O&U')
    +qField('costDate','Repair cost date',today())+qField('subDate','Offer submission date',today())+qField('contractNo','Contract No.',g.poNo)+qField('defDisc','Default RCG discount %','0')
    +qField('svcDesc','Service charge description',QUOTE_DEF.svcDesc,true,true)+qField('svcRate','Service unit rate','0.00')+qField('svcUom','UoM','PC')+qField('svcQty','Qty','1')+qField('svcBoq','BOQ reference','e.g. Bill No. 1/1.03')+qField('svcDisc','Service discount %',q.defDisc||'0'),lhKind(d)==='rcg'||!!(q.svcRate||q.addr)||!!d.enq)}
  <h2 class="tbl">Spares to supply</h2><p class="hint">One row per part marked “New”. Used for the Repair cost and Offer sheets. Untick a row to leave it out.</p>
  <div class="scroll"><table><thead><tr><th class="w-in">In</th><th class="c-qd">Description</th><th class="w-pos">Pos. No.</th><th class="w-uom">UoM</th><th class="w-qty">Qty</th><th class="w-rate">Unit rate</th><th class="w-boq">BOQ ref.</th><th class="w-qty">Disc %</th><th class="w-rate">Total</th><th class="w-x"></th></tr></thead><tbody id="tbSpares">${spareRows()}</tbody></table></div>
  ${canWrite?'<div class="addbar"><button class="ghost" id="addSpare">Add spare</button></div>':''}
  <h2 class="tbl">Totals</h2><div id="qtotals" class="qtots">${qTotalsHtml()}</div>${d.enq&&canWrite?`<div class="addbar"><button class="primary" id="repSave">Save repair cost sheet</button><span class="hint">${repReturn?"Saves and goes back to the quotation with this price.":"Saves; the enquiry quotation picks up the price."}</span></div>`:""}`;
  document.getElementById('back').onclick=()=>{if(repReturn){backToQuote();return}if(dirty)flush();renderHome();window.scrollTo(0,0)};autosizeAll()}

/* --- xlsx templating --- */
const colNum=c=>[...c].reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0);
function xCell(ref,at,v){const s=(/ s="\d+"/.exec(at||'')||[''])[0];
  if(v==null||v==='')return `<c r="${ref}"${s}/>`;
  if(typeof v==='object'){const val=v.v;return typeof val==='number'&&isFinite(val)?`<c r="${ref}"${s}><f>${xe(v.f)}</f><v>${+val.toFixed(9)}</v></c>`:`<c r="${ref}"${s}><f>${xe(v.f)}</f></c>`}
  if(typeof v==='number')return `<c r="${ref}"${s}><v>${v}</v></c>`;
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`}
function xlsxFill(sheet,plan,opts){opts=opts||{};const a=sheet.indexOf('<sheetData>'),b=sheet.indexOf('</sheetData>');const rows={};
  sheet.slice(a+11,b).replace(/<row [^>]*?(?:\/>|>[\s\S]*?<\/row>)/g,x=>{const n=+/ r="(\d+)"/.exec(x)[1];const open=/^<row [^>]*?>/.exec(x)[0].replace(/\s*\/>$/,'>');const cells={},order=[];
    x.replace(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,(m,col,at,inner)=>{cells[col]={at:at.replace(/\s*\/$/,''),inner:inner||''};order.push(col);return m});rows[n]={open,cells,order};return x});
  let out='';plan.forEach((p,i)=>{const n=i+1;const T=rows[p.t]||{open:`<row r="${n}">`,cells:{},order:[]};const same=p.t===n;const v=p.v||{};
    const cols=[...new Set([...T.order,...Object.keys(v)])].sort((x,y)=>colNum(x)-colNum(y));let cx='';
    cols.forEach(col=>{const ref=col+n,tc=T.cells[col];if(col in v){cx+=xCell(ref,tc&&tc.at,v[col]);return}if(!tc)return;
      if(!same&&/<f[ >\/]/.test(tc.inner)){cx+=xCell(ref,tc.at,'');return}cx+=`<c r="${ref}"${tc.at}${tc.inner?'>'+tc.inner+'</c>':'/>'}`});
    out+=T.open.replace(/ r="\d+"/,` r="${n}"`).replace(/ spans="[^"]*"/,'')+cx+'</row>'});
  const merges=[];[...sheet.matchAll(/<mergeCell ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"\s*\/>/g)].forEach(m=>{const r1=+m[2],r2=+m[4];
    if(r1===r2)plan.forEach((p,i)=>{if(p.t===r1)merges.push(`${m[1]}${i+1}:${m[3]}${i+1}`)});
    else{let ok=true;for(let r=r1;r<=r2;r++)if(!plan[r-1]||plan[r-1].t!==r)ok=false;if(ok)merges.push(`${m[1]}${r1}:${m[3]}${r2}`)}});
  let pre=sheet.slice(0,a),post=sheet.slice(b+12);
  pre=pre.replace(/<dimension ref="([A-Z]+\d+):([A-Z]+)\d+"\/>/,`<dimension ref="$1:$2${plan.length}"/>`);
  post=post.replace(/<mergeCells[^>]*>[\s\S]*?<\/mergeCells>/,merges.length?`<mergeCells count="${merges.length}">${merges.map(r=>`<mergeCell ref="${r}"/>`).join('')}</mergeCells>`:'')
    .replace(/<rowBreaks[\s\S]*?<\/rowBreaks>/,'');
  if(opts.dropLinks)post=post.replace(/<hyperlinks>[\s\S]*?<\/hyperlinks>/,'');
  return pre+'<sheetData>'+out+'</sheetData>'+post}
async function wbFix(z,lastRow){
  const ct=await z.file('[Content_Types].xml').async('string');z.file('[Content_Types].xml',ct.replace(/<Override PartName="\/xl\/calcChain\.xml"[^>]*\/>/,''));
  const rp='xl/_rels/workbook.xml.rels';const rl=await z.file(rp).async('string');z.file(rp,rl.replace(/<Relationship [^>]*calcChain[^>]*\/>/,''));
  if(z.file('xl/calcChain.xml'))z.remove('xl/calcChain.xml');
  let wb=await z.file('xl/workbook.xml').async('string');
  wb=wb.replace(/<calcPr([^>]*?)\/>/,(m,at)=>`<calcPr${at.replace(/ fullCalcOnLoad="[^"]*"/,'')} fullCalcOnLoad="1"/>`)
    .replace(/(name="_xlnm\.Print_Area"[^>]*>[^<]*?\$[A-Z]+\$)\d+(<\/definedName>)/,`$1${lastRow}$2`);
  z.file('xl/workbook.xml',wb)}

/* --- plans --- */
function planGS(d){const V=qv(d);const P=[];for(let r=1;r<=11;r++)P.push({t:r,v:{}});
  P[3].v={I:V.fromName};P[4].v={C:V.customer,I:V.fromPhone};P[5].v={C:V.contact,I:V.fromEmail};P[6].v={C:V.contactNo,I:nv(V.trn)};
  P[7].v={C:V.enquiryNo,E:V.enquiryDate,I:V.validity};P[8].v={C:V.quoteNo,E:V.quoteDate,I:V.currency};
  P.push({t:12,v:{A:1,B:V.desc}},{t:13,v:{}});
  const price=qnum(V.price),qty=qnum(V.qty),r14=P.length+1;
  P.push({t:14,v:{B:has(V.sealSize)?'Seal Size: '+V.sealSize:'',G:V.unit,H:nv(V.qty),I:has(V.price)?price:'',J:{f:`I${r14}*H${r14}`,v:price*qty}}});
  if(has(V.face))P.push({t:15,v:{B:'Face Combination: '+V.face}});
  if(has(V.mat))P.push({t:16,v:{B:V.mat}});
  P.push({t:17,v:{}},{t:18,v:{}},{t:19,v:{}},{t:20,v:{}},{t:21,v:{}});
  const nw=newParts(d),ru=reuseParts(d);
  if(nw.length){P.push({t:22,v:{}});nw.forEach(c=>P.push({t:23,v:{B:partLine(c)}}))}
  if(nw.length&&ru.length)P.push({t:33,v:{}});
  if(ru.length){P.push({t:34,v:{}});ru.forEach(c=>P.push({t:35,v:{B:partLine(c)}}))}
  P.push({t:50,v:{}},{t:51,v:{}},{t:52,v:{}});
  const last=P.length,sub=price*qty,r53=P.length+1;
  P.push({t:53,v:{J:{f:`SUM(J12:J${last})`,v:sub}}},{t:54,v:{J:{f:`J${r53}*0.05`,v:sub*.05}}},{t:55,v:{G:'Total in '+V.currency,J:{f:`SUM(J${r53}:J${r53+1})`,v:sub*1.05}}});
  P.push({t:56,v:has(d.quote.note)?{A:'NOTE: '+d.quote.note}:{}},{t:57,v:{}});
  P.push({t:58,v:{C:V.tPrice}},{t:59,v:{C:V.tValidity}},{t:60,v:{C:V.tWarranty}},{t:61,v:{C:V.tDelivery}},{t:62,v:{C:V.tPayment}});
  for(let t=63;t<=68;t++)P.push({t,v:{}});return P}
function planBOQ(d,po){const V=qv(d),q=d.quote;const P=[];for(let r=1;r<=10;r++)P.push({t:r,v:{}});
  if(po){P[1].v={A:'Customer Details: '+V.customer,D:V.loc,H:V.jobNo};P[2].v={D:V.subDate,H:V.ref};P[3].v={D:V.unitName,H:V.tag}}
  else{P[1].v={D:V.loc,H:V.jobNo};P[2].v={A:V.customer,D:V.costDate,H:V.ref};P[3].v={A:V.addr,D:V.unitName,H:V.tag}}
  const line=(r,i,desc,pos,rate,uom,qty,boq,disc)=>{const R=qnum(rate),Q=qnum(qty),K=qnum(disc),O=offerRate(rate,disc);
    const v={A:i,B:desc,D:has(rate)?R:'',E:uom,F:nv(qty),G:{f:`SUM(D${r}*F${r})`,v:R*Q},H:boq};if(pos!==null)v.C=nv(pos);
    if(po)Object.assign(v,{D:{f:`P${r}`,v:O},G:{f:`D${r}*F${r}`,v:O*Q},J:100,K:K,L:{f:`J${r}-K${r}`,v:100-K},N:has(rate)?R:'',O:{f:`L${r}`,v:100-K},P:{f:`N${r}/100*O${r}`,v:O},R:{f:`N${r}*F${r}`,v:R*Q}});return v};
  const sq=has(q.svcQty)?q.svcQty:'1';
  P[6].v=line(7,1,has(q.svcDesc)?q.svcDesc:QUOTE_DEF.svcDesc,null,q.svcRate,has(q.svcUom)?q.svcUom:'PC',sq,q.svcBoq,has(q.svcDisc)?q.svcDisc:q.defDisc);
  const c=quoteCalc(d);P[7].v=po?{G:{f:'SUM(G7:G7)',v:c.svcO}}:{G:{f:'SUM(G7:G7)',v:c.svc}};
  const sp=spareList(d).filter(s=>s.include);
  if(!sp.length)P.push({t:11,v:line(11,'','',null,'','','','','')});
  sp.forEach((s,i)=>{const r=11+i;P.push({t:i?12:11,v:line(r,i+1,s.desc,s.pos,s.rate,s.uom,s.qty,s.boq,s.disc)})});
  const last=P.length,r26=last+1;const C=po?'H':'G';const sub=po?c.spO:c.spT,gr=po?c.grandO:c.grand;
  const v26={[C]:{f:`SUM(G11:G${last})`,v:sub}};if(po)v26.R={f:`SUM(R7:R${last})`,v:c.svc+c.spT};
  P.push({t:26,v:v26},{t:27,v:{[C]:{f:`SUM(G8,${C}${r26})`,v:gr}}},{t:28,v:{[C]:{f:`${C}${r26+1}*5%`,v:gr*.05}}},{t:29,v:{[C]:{f:`SUM(${C}${r26+1},${C}${r26+2})`,v:gr*1.05}}});
  return P}
async function buildQuoteFile(d,kind){const V=qv(d);
    const z=await JSZip.loadAsync(b64bytes(kind==='gs'?QT_GS:kind==='po'?QT_PO:QT_COST));const sp='xl/worksheets/sheet1.xml';
    let sheet=await z.file(sp).async('string');const plan=kind==='gs'?(isSupply(d)?planSupply(d):planGS(d)):planBOQ(d,kind==='po');
    sheet=xlsxFill(sheet,plan,{dropLinks:kind==='gs'});
    if(kind==='po'&&has(V.contractNo))sheet=sheet.replace(/Contract No: [^\n<&]*/,'Contract No: '+xe(V.contractNo));
    z.file(sp,sheet);await wbFix(z,plan.length);
    const blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const tg=String(V.tag||'').replace(/^\s*TAG[\s:-]*/i,'');const tag=has(tg)?' - TAG '+tg:'';
    const base=kind==='gs'?(has(V.quoteNo)?V.quoteNo:'Quotation'+(has(V.jobNo)?' - '+V.jobNo:'')):kind==='po'?'RCG PO TO LP'+tag:'Seal Repair Cost'+tag;
    const name=base.replace(/[\\/:*?"<>|]+/g,'-').slice(0,140)+'.xlsx';
    return{name,blob}}
async function exportQuote(btn,kind){if(!current)return;if(!window.JSZip){toast('Excel export could not load. Check your connection and reload.');return}
  const label=btn.textContent;btn.disabled=true;btn.textContent='Building…';
  try{if(dirty)await flush();const d=clone(current.data);const V=qv(d);
    const R=await buildQuoteFile(d,kind);const blob=R.blob,name=R.name;
    const c=window.claude;let dl=null;try{dl=c&&c.use?await c.use('downloads'):null}catch(_){}
    if(dl){try{await lpSave(dl,{filename:name,data:blob});toast('Saved '+name)}catch(e){const k=e&&e.code;if(k!=='declined')toast(k==='rate_limited'?'A save is already open. Try again in a moment.':'The file could not be saved here.')}}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
  }catch(e){console.error(e);toast('Excel export failed. Try again.')}
  btn.disabled=false;btn.textContent=label}


