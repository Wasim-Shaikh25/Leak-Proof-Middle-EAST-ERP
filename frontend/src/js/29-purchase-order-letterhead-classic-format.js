/* ---------- Purchase order: letterhead classic format ---------- */
const PO_SHIPTO=()=>[LPCO.name,...LPCO.lines.slice(1,4)].join('\n');
const PO_CONDS='1. Quote our PO number on all delivery notes, invoices and packing.\n2. Supply material test certificates and other documents where applicable; goods are subject to our inspection on receipt.\n3. Rejected or non-conforming goods will be returned at the supplier\'s cost.\n4. Any change in price, quantity or delivery date needs our written approval.';
newPo=(function(f){return function(...a){return Object.assign(f(...a),{rev:'R0',supQuote:'',shipTo:PO_SHIPTO(),warranty:'',conds:PO_CONDS,preparedBy:me?me.name:'',approvedBy:''})}})(newPo);
function amtWords(n,cur){const ones=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],tens=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const h=x=>{let s='';if(x>=100){s+=ones[Math.floor(x/100)]+' Hundred';x%=100;if(x)s+=' and '}if(x>=20){s+=tens[Math.floor(x/10)];if(x%10)s+='-'+ones[x%10]}else if(x)s+=ones[x];return s};
  const w=x=>{if(!x)return 'Zero';const P=[[1e9,'Billion'],[1e6,'Million'],[1e3,'Thousand']];let s=[];P.forEach(([v,l])=>{if(x>=v){s.push(h(Math.floor(x/v))+' '+l);x%=v}});if(x)s.push(h(x));return s.join(' ')};
  const C={AED:['UAE Dirhams','Fils'],USD:['US Dollars','Cents'],EUR:['Euros','Cents'],GBP:['Pounds Sterling','Pence'],SAR:['Saudi Riyals','Halalas'],OMR:['Omani Rials','Baisa'],INR:['Indian Rupees','Paise']}[String(cur||'AED').toUpperCase()]||[String(cur||''),'Cents'];
  const v=Math.round((+n||0)*100);const m=Math.floor(v/100),f=v%100;return `${C[0]} ${w(m)}${f?` and ${C[1]} ${w(f)}`:''} Only`}
const PO_STYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="#,##0.###"/></numFmts>
<fonts count="8"><font><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="15"/><color rgb="FF1F3A6B"/><name val="Calibri"/></font><font><sz val="9"/><color rgb="FF555555"/><name val="Calibri"/></font><font><b/><sz val="16"/><color rgb="FF1F3A6B"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="8"/><color rgb="FF777777"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3A6B"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F4F8"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="4"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFB7BEC8"/></left><right style="thin"><color rgb="FFB7BEC8"/></right><top style="thin"><color rgb="FFB7BEC8"/></top><bottom style="thin"><color rgb="FFB7BEC8"/></bottom><diagonal/></border><border><left/><right/><top/><bottom style="thick"><color rgb="FFA50E14"/></bottom><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF333333"/></top><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="21"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyBorder="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="5" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="6" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="5" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="164" fontId="1" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="5" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="164" fontId="5" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="3" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="7" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
/* styles: 1 company, 2 small grey, 3 red rule, 4 title, 5 section head, 6 label, 7 value, 8 value bold, 9 table head, 10 centre, 11 text, 12 qty, 13 money, 14 total label, 15 total money, 16 grand label, 17 grand money, 18 words, 19 signature, 20 footer */
async function poWorkbook(p){const t=poTotals(p),cur=p.currency||'AED',s=p.supplier||{};const COLS='ABCDEFGHI';const W=[6,14,38,10,14,7,8,13,15];
  let r=0,x='';const merges=[];const cell=(c,v,st)=>rgCell(c+r,v,st);
  const cw=(a,b)=>{let w=0;for(let i=COLS.indexOf(a);i<=COLS.indexOf(b);i++)w+=W[i];return w};
  const lines=(v,a,b)=>String(v??'').split('\n').reduce((n,l)=>n+Math.max(1,Math.ceil(l.length*1.1/Math.max(4,cw(a,b)-1))),0);
  const span=(a,b,v,st)=>{let o='';for(let i=COLS.indexOf(a);i<=COLS.indexOf(b);i++)o+=cell(COLS[i],i===COLS.indexOf(a)?v:'',st);if(a!==b)merges.push(`${a}${r}:${b}${r}`);return o};
  const row=(parts,ht)=>{r++;const body=parts();x+=`<row r="${r}"${ht?` ht="${ht}" customHeight="1"`:''}>${body}</row>`};
  const keep=(v,a,b)=>String(v??'').replace(/\r/g,'');const rawCell=rgCell;
  /* keep line breaks inside the PO (rgCell turns them into " / ") */
  const txt=(c,v,st)=>{if(v==null||v==='')return `<c r="${c}${r}" s="${st}"/>`;return `<c r="${c}${r}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xe(String(v))}</t></is></c>`};
  const spanT=(a,b,v,st)=>{let o='';for(let i=COLS.indexOf(a);i<=COLS.indexOf(b);i++)o+=i===COLS.indexOf(a)?txt(a,v,st):cell(COLS[i],'',st);if(a!==b)merges.push(`${a}${r}:${b}${r}`);return o};
  const H=n=>Math.max(15,n*13+3);
  /* letterhead */
  const addr=LPCO.lines.slice(0,4).join(', ').replace(/,,/g,',');const cont=LPCO.lines.slice(4,6).join(' · ');
  row(()=>span('C','I',LPCO.name,1),24);row(()=>spanT('C','I',addr,2),15);row(()=>spanT('C','I',cont,2),15);row(()=>spanT('C','I','TRN: '+LPCO.trn,2),15);
  row(()=>COLS.split('').map(c=>cell(c,'',3)).join(''),6);row(()=>'',8);
  row(()=>span('A','I',p.kind==='import'?'PURCHASE ORDER – IMPORT':'PURCHASE ORDER',4),28);row(()=>'',6);
  /* supplier + PO details */
  row(()=>span('A','E','SUPPLIER',5)+span('F','I','PO DETAILS',5),18);
  const supL=[[s.name,8],[s.address,7],[has(s.trn)?'TRN: '+s.trn:'',7],[[has(s.contact)?'Attn: '+s.contact:'',s.phone].filter(has).join(' · '),7],[s.email,7]].filter(z=>has(z[0]));
  const det=[['PO No.',p.poNo],['PO date',p.date],['Revision',p.rev||'R0'],['Supplier quote ref.',p.supQuote],['Required by',p.reqDate],['Currency',cur]];if(p.kind==='import')det.push(['Dispatch through',p.dispatchThrough],['Destination',p.destination]);
  const nR=Math.max(supL.length,det.length);
  for(let i=0;i<nR;i++){const sv=supL[i],dv=det[i];row(()=>spanT('A','E',sv?sv[0]:'',sv?sv[1]:7)+(dv?span('F','G',dv[0],6)+spanT('H','I',dv[1]||'—',dv[0]==='PO No.'?8:7):span('F','G','',6)+span('H','I','',7)),H(Math.max(sv?lines(sv[0],'A','E'):1,1)))}
  row(()=>'',8);
  /* deliver to + reference */
  const ship=has(p.shipTo)?p.shipTo:PO_SHIPTO();const prep=has(p.preparedBy)?p.preparedBy:'';
  row(()=>span('A','E','DELIVER TO',5)+span('F','I','REFERENCE',5),18);
  const ref=[['For job / OA',p.jobNo],['Prepared by',prep],['Approved by',p.approvedBy]];
  row(()=>spanT('A','E',ship,7)+span('F','G',ref[0][0],6)+spanT('H','I',ref[0][1]||'—',7),H(Math.max(1,Math.ceil(lines(ship,'A','E')/3))));
  row(()=>span('A','E','',7)+span('F','G',ref[1][0],6)+spanT('H','I',ref[1][1]||'—',7),H(1));
  row(()=>span('A','E','',7)+span('F','G',ref[2][0],6)+spanT('H','I',ref[2][1]||'—',7),H(lines(ref[2][1],'H','I')));
  merges.push(`A${r-2}:E${r}`);for(let k=merges.length-2;k>=0;k--){const m=merges[k];if(m===`A${r-2}:E${r-2}`||m===`A${r-1}:E${r-1}`||m===`A${r}:E${r}`)merges.splice(k,1)}
  row(()=>'',8);
  /* items */
  const HD=['Sr.','Item code','Description','Size','MOC','UoM','Qty','Unit price','Amount ('+cur+')'];row(()=>HD.map((h,k)=>cell(COLS[k],h,9)).join(''),30);const first=r+1;
  (p.items||[]).forEach((l,i)=>{const d=[l.desc,has(l.job)?`For: ${l.job}`:''].filter(has).join('\n');
    row(()=>[cell('A',i+1,10),txt('B',l.charge?'':l.code,10),txt('C',d,11),txt('D',l.size,10),txt('E',l.moc,10),txt('F',l.uom||'Nos',10),cell('G',qnum(l.qty),12),cell('H',has(l.rate)?qnum(l.rate):'',13),rgCell('I'+(r),{f:`G${r}*H${r}`,v:qnum(l.qty)*qnum(l.rate)},13)].join(''),H(Math.max(lines(d,'C','C'),lines(l.code,'B','B'),lines(l.moc,'E','E'))))});
  const last=r;
  row(()=>span('A','F','',0)+span('G','H','Sub total',14)+cell('I',{f:`SUM(I${first}:I${last})`,v:t.sub},15),18);const rs=r;
  const tr=[`I${rs}`];if(t.pf>0){row(()=>span('A','F','',0)+span('G','H',`Packing & forwarding ${t.pfp}%`,14)+cell('I',{f:`I${rs}*${t.pfp/100}`,v:t.pf},15),18);tr.push(`I${r}`)}
  if(!t.imp){row(()=>span('A','F','',0)+span('G','H',`VAT ${t.vp}%`,14)+cell('I',{f:`(${tr.join('+')})*${t.vp/100}`,v:t.vat},15),18);tr.push(`I${r}`)}
  row(()=>span('A','F','',0)+span('G','H',`Total ${cur}`,16)+cell('I',{f:tr.join('+'),v:t.total},17),20);
  if(t.imp)row(()=>span('A','F','',0)+span('G','I','No VAT – import purchase',2),14);
  for(let k=merges.length-1;k>=0;k--)if(/^A\d+:F\d+$/.test(merges[k]))merges.splice(k,1);
  row(()=>'',6);const wd='Amount in words: '+amtWords(t.total,cur);row(()=>spanT('A','I',wd,18),H(lines(wd,'A','I')));
  row(()=>'',8);
  /* terms */
  row(()=>span('A','I','TERMS & CONDITIONS',5),18);
  [['Payment terms',p.payTerms],['Delivery terms',p.delTerms],['Warranty',p.warranty],['Notes',p.notes],['General conditions',has(p.conds)?p.conds:PO_CONDS]].filter(z=>has(z[1])).forEach(([l,v])=>row(()=>span('A','B',l,6)+spanT('C','I',v,7),H(lines(v,'C','I'))));
  /* signatures */
  row(()=>'',30);row(()=>'',14);
  row(()=>spanT('A','C','Prepared by'+(has(prep)?'\n'+prep:''),19)+cell('D','',0)+spanT('E','F','Approved by'+(has(p.approvedBy)?'\n'+p.approvedBy:''),19)+spanT('G','I','For Leak Proof Pumps & Seals ME\nAuthorised signature & stamp',19),34);
  row(()=>'',10);row(()=>span('A','I','This is a computer generated purchase order. Please acknowledge receipt by return email.',20),14);
  const rid='rId1';
  const xml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:I${r}"/><sheetViews><sheetView workbookViewId="0" showGridLines="0" zoomScale="100"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${W.map((w,k)=>`<col min="${k+1}" max="${k+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${x}</sheetData><mergeCells count="${merges.length}">${merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells><printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.4" bottom="0.5" header="0.2" footer="0.25"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;L&amp;8${xe(p.poNo||'')} ${xe(p.rev||'R0')}&amp;R&amp;8Page &amp;P of &amp;N</oddFooter></headerFooter><drawing r:id="${rid}"/></worksheet>`;
  const z=new JSZip();const CT='application/vnd.openxmlformats-officedocument.spreadsheetml';
  z.file('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${CT}.worksheet+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>`);
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  z.file('xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Purchase Order" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">'Purchase Order'!$A$1:$I$${r}</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
  z.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  z.file('xl/styles.xml',PO_STYLES);z.file('xl/worksheets/sheet1.xml',xml);
  z.file('xl/worksheets/_rels/sheet1.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>');
  const E=9525,lw=66,lh=75;
  z.file('xl/drawings/drawing1.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>${6*E}</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>${3*E}</xdr:rowOff></xdr:from><xdr:ext cx="${lw*E}" cy="${lh*E}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logo"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${lw*E}" cy="${lh*E}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`);
  z.file('xl/drawings/_rels/drawing1.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.jpeg"/></Relationships>');
  z.file('xl/media/logo.jpeg',LOGO.split(',')[1],{base64:true});
  return z.generateAsync({type:'blob',mimeType:CT+'.sheet',compression:'DEFLATE'})}
/* ---- one PO to Tally ---- */
function poTallyNote(p){if(poFxMissing(p))return `<small class="hint">For Tally, enter the exchange rate to AED and save.</small>`;if(!p.tallyAt)return '<small class="hint">Not sent to Tally yet.</small>';const d=new Date(p.tallyAt);const ds=`${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
  return `<small class="hint">Sent to Tally on ${ds}${(p.updatedAt||0)>p.tallyAt+2000?' · <b>changed since then</b> – exporting again adds a second voucher in Tally, so alter the voucher in Tally instead or delete the old one first':''}.</small>`}
async function poTallyOne(btn){const p=pos.find(x=>x.id===poEdit.id)||poEdit;if(poFxMissing(p)){toast(`Enter the exchange rate (1 ${p.currency} = ? AED) and save the PO first. Tally books in AED.`,7000);return}if(poStatus(p)==='Cancelled'){toast('This PO is cancelled, so it is not sent to Tally.');return}
  if(p.tallyAt&&!btn.dataset.armed){btn.dataset.armed='1';const l=btn.textContent;btn.textContent='Already sent – tap again to export anyway';setTimeout(()=>{if(btn.isConnected){btn.textContent=l;delete btn.dataset.armed}},5000);return}
  const S=tset();const items=new Map(),sups=new Map(),chg=new Set();
  (p.items||[]).forEach(l=>{if(l.charge){chg.add(l.charge);return}const it=itemForLine(l);const nm=has(l.tallyItem)?l.tallyItem:tallyItemName(it);items.set(nm,Object.assign({},it,{tallyName:nm}))});
  const s=supByName(p.supplier.name)||p.supplier;sups.set(ckey(s.name),s);
  const lab=btn.textContent;btn.disabled=true;btn.textContent='Building…';
  try{const base=safeName(p.poNo)||'PO';const z=new JSZip();
    z.file(`1 ${base} masters.xml`,'﻿'+tallyEnvelope('All Masters',tallyMasters(S,[...items.values()],[...sups.values()],[...chg]),S.company));
    z.file(`2 ${base} voucher.xml`,'﻿'+tallyEnvelope('Vouchers',[tallyPO(S,p)],S.company));
    z.file('READ ME.txt',`Purchase order ${p.poNo} for TallyPrime.\r\n1. Gateway of Tally → Import → Masters → choose "1 ${base} masters.xml" (choose "Ignore duplicates" if the supplier or items already exist).\r\n2. Gateway of Tally → Import → Transactions → choose "2 ${base} voucher.xml".\r\nTally company, ledgers and voucher type come from Purchase → For Tally settings.\r\n`);
    await saveFile(`${base} for Tally.zip`,await z.generateAsync({type:'blob'}),`Saved ${p.poNo} for Tally. In TallyPrime: Import → Masters, then Import → Transactions.`);
    if(canWrite){const at=Date.now();const r=clone(p);delete r.id;delete r.isNew;r.tallyAt=at;await sSet('pos',p.id,r);p.tallyAt=at;poEdit.tallyAt=at;const k=pos.findIndex(x=>x.id===p.id);if(k>=0)pos[k].tallyAt=at}
    const y=window.scrollY;renderPoForm();window.scrollTo(0,y)}catch(e){console.error(e);toast('Could not build the Tally file.');btn.disabled=false;btn.textContent=lab}}
prClick=(function(f){return function(t){if(t.id==='poTally'&&poEdit){poTallyOne(t);return true}return f(t)}})(prClick);
/* ---- Local / Import PO, packing & forwarding ---- */
poTotals=function(p){const sub=(p.items||[]).reduce((a,i)=>a+qnum(i.qty)*qnum(i.rate),0);const imp=p.kind==='import';const pfp=qnum(p.pfPct)||0;const pf=sub*pfp/100;const vp=imp?0:(has(p.vatPct)?qnum(p.vatPct):5);const vat=(sub+pf)*vp/100;return{sub,pf,pfp,vat,total:sub+pf+vat,vp,imp}};
poTotHtml=function(){const t=poTotals(poEdit),c=esc(poEdit.currency||'AED');return `<div class="qtot"><h3>${t.imp?'Import PO total':'PO total'}</h3><div><span>Sub total</span><b>${c} ${fm(t.sub)}</b></div>${t.pf>0?`<div><span>Packing &amp; forwarding ${t.pfp}%</span><b>${c} ${fm(t.pf)}</b></div>`:''}${t.imp?'<div><span>VAT</span><b>Not applicable (import)</b></div>':`<div><span>VAT ${t.vp}%</span><b>${c} ${fm(t.vat)}</b></div>`}<div class="b"><span>Total</span><b>${c} ${fm(t.total)}</b></div></div>`};
app.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.po==='kind'&&poEdit&&view==='poForm'){poEdit.kind=e.target.value;const y=window.scrollY;renderPoForm();window.scrollTo(0,y)}});
/* Tally: P&F goes in as a charge ledger; import POs carry no VAT */
tallyPO=(function(f){return function(S,p0){const cur=String(p0.currency||'AED').trim().toUpperCase();const fx=cur==='AED'||!cur?1:qnum(p0.fxRate);let p=p0;if(fx!==1&&fx>0){p=clone(p0);p.items=(p.items||[]).map(l=>Object.assign({},l,{rate:has(l.rate)?String(+(qnum(l.rate)*fx).toFixed(4)):l.rate}));const t0=poTotals(p0);p.notes=[p0.notes,`Order in ${cur} ${fm(t0.total)} @ ${fx} = AED ${fm(t0.total*fx)}`].filter(has).join(' · ')}const t=poTotals(p);if(!(t.pf>0))return f(S,p);const q=clone(p);q.pfPct='';q.items=(q.items||[]).concat([{charge:S.pfLedger||'Packing & Forwarding Charges',desc:'Packing & forwarding '+t.pfp+'%',qty:'1',rate:String(+t.pf.toFixed(2))}]);return f(S,q)}})(tallyPO);
tallyMasters=(function(f){return function(S,a,b,c){const L=new Set(c||[]);if(pos.some(p=>qnum(p.pfPct)>0))L.add(S.pfLedger||'Packing & Forwarding Charges');return f(S,a,b,[...L])}})(tallyMasters);
const poFxMissing=p=>{const c=String(p.currency||'AED').trim().toUpperCase();return !!c&&c!=='AED'&&!(qnum(p.fxRate)>0)};
tallySelection=(function(f){return function(...a){const R=f(...a);R.P=R.P.filter(p=>!poFxMissing(p));return R}})(tallySelection);
app.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.po==='currency'&&poEdit&&view==='poForm'){const y=window.scrollY;renderPoForm();window.scrollTo(0,y)}});
