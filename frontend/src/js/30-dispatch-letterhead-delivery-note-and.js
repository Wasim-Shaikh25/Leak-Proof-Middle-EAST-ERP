/* ---------- Dispatch: letterhead delivery note and tax invoice ---------- */
const DP_DOCS=[['testCert','Test certificate'],['mtc','Material test certificate'],['warranty','Warranty certificate'],['drawing','Drawing / datasheet'],['inspRep','Inspection report']];
const DP_STYLES=PO_STYLES.replace('<cellXfs count="21">','<cellXfs count="24">').replace('</cellXfs>','<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" indent="5"/></xf><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1" indent="5"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs>');
/* 21 company (indented), 22 small grey (indented), 23 boxed text centred vertically */
function lhSheet(W){const COLS='ABCDEFGHIJ'.slice(0,W.length);const S={r:0,x:'',merges:[]};
  const cw=(a,b)=>{let w=0;for(let i=COLS.indexOf(a);i<=COLS.indexOf(b);i++)w+=W[i];return w};
  const cell=(c,v,st)=>rgCell(c+S.r,v,st);
  const txt=(c,v,st)=>{if(v==null||v==='')return `<c r="${c}${S.r}" s="${st}"/>`;return `<c r="${c}${S.r}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xe(String(v))}</t></is></c>`};
  const fill=(a,b,first,st)=>{let o='';for(let i=COLS.indexOf(a);i<=COLS.indexOf(b);i++)o+=i===COLS.indexOf(a)?first:cell(COLS[i],'',st);if(a!==b)S.merges.push(`${a}${S.r}:${b}${S.r}`);return o};
  const span=(a,b,v,st)=>fill(a,b,cell(a,v,st),st),spanT=(a,b,v,st)=>fill(a,b,txt(a,v,st),st);
  const lines=(v,a,b)=>String(v??'').split('\n').reduce((n,l)=>n+Math.max(1,Math.ceil(l.length*1.1/Math.max(4,cw(a,b)-1))),0);
  const row=(f,ht)=>{S.r++;S.x+=`<row r="${S.r}"${ht?` ht="${ht}" customHeight="1"`:''}>${f()}</row>`};
  const H=n=>Math.max(15,n*13+3);const last=COLS[COLS.length-1];
  const head=(title,from,ind)=>{const addr=LPCO.lines.slice(0,4).join(', ').replace(/,,/g,',');const cont=LPCO.lines.slice(4,6).join(' · ');
    row(()=>span(from,last,LPCO.name,ind?21:1),24);row(()=>spanT(from,last,addr,ind?22:2),15);row(()=>spanT(from,last,cont,ind?22:2),15);row(()=>spanT(from,last,'TRN: '+LPCO.trn,ind?22:2),15);
    row(()=>COLS.split('').map(c=>cell(c,'',3)).join(''),6);row(()=>'',8);row(()=>span('A',last,title,4),28);row(()=>'',6)};
  const book=async(name,footer)=>{const E=9525,lw=66,lh=75;const CT='application/vnd.openxmlformats-officedocument.spreadsheetml';const z=new JSZip();
    const xml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}${S.r}"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${W.map((w,k)=>`<col min="${k+1}" max="${k+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${S.x}</sheetData><mergeCells count="${S.merges.length}">${S.merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells><printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.4" bottom="0.5" header="0.2" footer="0.25"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;L&amp;8${xe(footer)}&amp;R&amp;8Page &amp;P of &amp;N</oddFooter></headerFooter><drawing r:id="rId1"/></worksheet>`;
    z.file('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${CT}.worksheet+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>`);
    z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    z.file('xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="${xe(name)}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">'${xe(name)}'!$A$1:$${last}$${S.r}</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
    z.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    z.file('xl/styles.xml',DP_STYLES);z.file('xl/worksheets/sheet1.xml',xml);
    z.file('xl/worksheets/_rels/sheet1.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>');
    z.file('xl/drawings/drawing1.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>${6*E}</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>${3*E}</xdr:rowOff></xdr:from><xdr:ext cx="${lw*E}" cy="${lh*E}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logo"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${lw*E}" cy="${lh*E}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`);
    z.file('xl/drawings/_rels/drawing1.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.jpeg"/></Relationships>');
    z.file('xl/media/logo.jpeg',LOGO.split(',')[1],{base64:true});
    return z.generateAsync({type:'blob',mimeType:CT+'.sheet',compression:'DEFLATE'})};
  /* two side-by-side boxes: left lines [text,style], right [label,value] pairs */
  const boxes=(lt,la,lb,rt,ra,rb,rv,L,R)=>{row(()=>span('A',lb,lt,5)+span(ra,last,rt,5),18);const n=Math.max(L.length,R.length);
    for(let i=0;i<n;i++){const l=L[i],q=R[i];row(()=>spanT('A',lb,l?l[0]:'',l?l[1]:7)+(q?span(ra,rb,q[0],6)+spanT(rv,last,has(q[1])?q[1]:'—',q[2]||7):span(ra,rb,'',6)+span(rv,last,'',7)),H(Math.max(l?lines(l[0],'A',lb):1,q?lines(q[1],rv,last):1)))}};
  return{S,COLS,last,cell,txt,span,spanT,lines,row,H,head,book,boxes,cw}}
const dpDue=doc=>{if(has(doc.dueDate))return doc.dueDate;const m=/(\d+)\s*day/i.exec(doc.payTerms||'');const t=dmy2t(doc.date);return m&&t?ms2dmy(t+(+m[1])*864e5):''};
dpWorkbook=async function(doc,kind){const t=dpTotals(doc.items,doc),B=doc.buyer||{};const isInv=kind==='inv';
  const bL=[[B.name,8],...String(B.address||'').split('\n').filter(has).map(a=>[a,7]),[[B.emirate,B.country].filter(has).join(', '),7],[has(B.trn)?'TRN: '+B.trn:(doc.export?'':'TRN: —'),8]].filter(z=>has(z[0]));
  if(!isInv){const L=lhSheet([6,15,40,18,10,10]);L.head('DELIVERY NOTE','C');
    if(has(doc.siteContact))bL.push(['Site / contact: '+doc.siteContact,7]);
    const R=[['DN No.',doc.dnNo,8],['DN date',doc.date],['Customer PO / LOI',[doc.orderNo,has(doc.orderDate)?'dt. '+doc.orderDate:''].filter(has).join(' ')],['Our ref.',doc.supplierRef],['Other ref.',doc.otherRef],['Despatched through',doc.through],['Vehicle / driver',[doc.vehicle,doc.driver].filter(has).join(' · ')],['Destination',doc.destination]].filter((z,i)=>i<4||has(z[1]));
    L.boxes('DELIVER TO','A','C','DN DETAILS','D','D','E',bL,R);L.row(()=>'',8);
    L.row(()=>['Sr.','JO / tag','Description of goods','Serial / heat No.','Qty','UoM'].map((h,k)=>L.cell(L.COLS[k],h,9)).join(''),24);const f0=L.S.r+1;
    doc.items.forEach((l,i)=>{const nl=String(l.lines||'').split('\n').filter(has).length+(has(l.title)?1:0);L.row(()=>L.cell('A',i+1,10)+L.txt('B',l.jobNo,10)+rtCell('C'+L.S.r,l.title,l.lines,11)+L.txt('D',l.serial,10)+L.cell('E',qnum(l.qty),12)+L.txt('F',l.uom||'NOS',10),L.H(Math.max(nl,L.lines(l.title,'C','C'))))});
    L.row(()=>L.span('A','D','Total quantity',14)+L.txt('E',String(+t.qty.toFixed(3)),14)+L.cell('F','',14),18);L.row(()=>'',8);
    const pk=[has(doc.packages)?'No. of packages: '+doc.packages:'',has(doc.grossWt)?'Gross weight: '+doc.grossWt:'',has(doc.dims)?'Dimensions: '+doc.dims:''].filter(has).join('     ');
    const dc=DP_DOCS.filter(([k])=>(doc.docs||{})[k]).map(z=>z[1]).concat(has(doc.docsOther)?[doc.docsOther]:[]).join(', ')||'None';
    L.row(()=>L.span('A','B','Packing',6)+L.spanT('C','F',pk||'—',7),18);L.row(()=>L.span('A','B','Documents sent',6)+L.spanT('C','F',dc,7),L.H(L.lines(dc,'C','F')));
    if(has(doc.notes))L.row(()=>L.span('A','B','Notes',6)+L.spanT('C','F',doc.notes,7),L.H(L.lines(doc.notes,'C','F')));
    L.row(()=>'',10);L.row(()=>L.span('A','C','RECEIVED IN GOOD CONDITION',5)+L.span('D','F','FOR LEAK PROOF PUMPS & SEALS ME',5),18);
    const rc=['Name:','Signature & stamp:','Date:'];const sg=[['Prepared by',doc.preparedBy],['Checked by (store)',doc.checkedBy],['Authorised signature','']];
    for(let i=0;i<3;i++)L.row(()=>L.spanT('A','C',rc[i],23)+L.spanT('D','F',sg[i][0]+(has(sg[i][1])?': '+sg[i][1]:''),23),26);
    L.row(()=>'',8);L.row(()=>L.span('A','F','This is a computer generated delivery note. Please sign and return a copy as proof of delivery.',20),14);
    return L.book('Delivery Note',`${doc.dnNo||''}`)}
  const L=lhSheet([12,34,7,6,11,13,6,11,14]);L.head('TAX INVOICE','B');
  if(has(B.place))bL.push(['Place of supply: '+B.place,7]);
  const R=[['Invoice No.',doc.invNo,8],['Invoice date',doc.date],['Date of supply',has(doc.dnDate)?doc.dnDate:doc.date],['Delivery note No.',doc.dnNo],['Customer PO / LOI',[doc.orderNo,has(doc.orderDate)?'dt. '+doc.orderDate:''].filter(has).join(' ')],['Our ref.',doc.supplierRef],['Payment terms',doc.payTerms],['Due date',dpDue(doc)]].filter((z,i)=>i<3||has(z[1]));
  L.boxes('BILL TO','A','C','INVOICE DETAILS','D','F','G',bL,R);L.row(()=>'',8);
  L.row(()=>['Sr.','Description of goods / services','Qty','UoM','Unit price','Taxable value','VAT %','VAT amount','Total (AED)'].map((h,k)=>L.cell(L.COLS[k],h,9)).join(''),30);const f0=L.S.r+1;
  doc.items.forEach((l,i)=>{const n=L.S.r+1;const nl=String(l.lines||'').split('\n').filter(has).length+(has(l.title)?1:0);
    L.row(()=>L.cell('A',i+1,10)+rtCell('B'+n,l.title,l.lines,11)+L.cell('C',qnum(l.qty),12)+L.txt('D',l.uom||'NOS',10)+L.cell('E',has(l.rate)?qnum(l.rate):'',13)+L.cell('F',{f:`C${n}*E${n}`,v:qnum(l.qty)*qnum(l.rate)},13)+L.txt('G',qnum(l.vat)+'%',10)+L.cell('H',{f:`F${n}*${qnum(l.vat)/100}`,v:qnum(l.qty)*qnum(l.rate)*qnum(l.vat)/100},13)+L.cell('I',{f:`F${n}+H${n}`,v:qnum(l.qty)*qnum(l.rate)*(1+qnum(l.vat)/100)},13),L.H(Math.max(nl,L.lines(l.title,'B','B'))))});
  const l0=L.S.r;
  const TR=[];L.row(()=>L.span('A','E','',0)+L.span('F','H',t.pf>0?'Goods value':'Total taxable value',14)+L.cell('I',{f:`SUM(F${f0}:F${l0})`,v:t.goods},15),18);TR.push(L.S.r);const rg=L.S.r;
  if(t.pf>0){L.row(()=>L.span('A','E','',0)+L.span('F','H',`Packing & forwarding ${t.pfp}%`,14)+L.cell('I',{f:`I${rg}*${t.pfp/100}`,v:t.pf},15),18);TR.push(L.S.r)}
  const pfr=t.pf>0?L.S.r:0;const pr=t.pf>0&&t.pfVat?t.pfVat/t.pf:0;
  L.row(()=>L.span('A','E','',0)+L.span('F','H',t.exp?'VAT 0% (zero-rated export)':'Total VAT',14)+L.cell('I',t.exp?0:{f:`SUM(H${f0}:H${l0})${pfr&&pr?`+I${pfr}*${+pr.toFixed(6)}`:''}`,v:t.vat},15),18);TR.push(L.S.r);
  L.row(()=>L.span('A','E','',0)+L.span('F','H','Total amount (AED)',16)+L.cell('I',{f:TR.map(r=>'I'+r).join('+'),v:t.total},17),20);
  if(t.exp)L.row(()=>L.span('A','E','',0)+L.span('F','I','Zero-rated supply – export of goods outside the UAE',2),14);
  for(let k=L.S.merges.length-1;k>=0;k--)if(/^A\d+:E\d+$/.test(L.S.merges[k]))L.S.merges.splice(k,1);
  L.row(()=>'',6);const wd='Amount in words: '+amountWords(t.total);L.row(()=>L.spanT('A','I',wd,18),L.H(L.lines(wd,'A','I')));L.row(()=>'',8);
  const S=dps();const bk=[['Account name',S.bankHolder||LPCO.name],['Bank',S.bankName],['Account No.',S.bankAc],['IBAN',S.bankIban],['Branch / SWIFT',S.bankBranch]];
  const tm=[has(doc.notes)?doc.notes:'',S.declaration].filter(has).join('\n');
  const bkf=bk.slice(1).some(z=>has(z[1]))?bk.filter(z=>has(z[1])):[];
  if(bkf.length){L.row(()=>L.span('A','B','BANK DETAILS',5)+L.span('C','I','TERMS & DECLARATION',5),18);const b0=L.S.r+1;
    bkf.forEach(([a,b],k)=>L.row(()=>L.spanT('A','B',a+': '+b,7)+(k===0?L.spanT('C','I',tm,7):L.span('C','I','',7)),L.H(L.lines(a+': '+b,'A','B'))));
    for(let k=L.S.merges.length-1;k>=0;k--){const mm=/^C(\d+):I\d+$/.exec(L.S.merges[k]);if(mm&&+mm[1]>=b0)L.S.merges.splice(k,1)}L.S.merges.push(`C${b0}:I${L.S.r}`);
    const need=L.lines(tm,'C','I');if(need>bkf.length){/* make room for long terms */const extra=need-bkf.length;for(let e=0;e<extra;e++)L.row(()=>L.span('A','B','',7)+L.span('C','I','',7),15);L.S.merges.splice(L.S.merges.indexOf(`C${b0}:I${L.S.r-extra}`),1,`C${b0}:I${L.S.r}`)}}
  else{L.row(()=>L.span('A','I','TERMS & DECLARATION',5),18);L.row(()=>L.spanT('A','I',tm,7),L.H(L.lines(tm,'A','I')))}
  L.row(()=>'',30);L.row(()=>'',10);
  L.row(()=>L.spanT('A','B','Received by (customer)\nName, signature & stamp',19)+L.span('C','E','',0)+L.spanT('F','I','For Leak Proof Pumps & Seals ME\nAuthorised signature & stamp',19),34);
  for(let k=L.S.merges.length-1;k>=0;k--)if(L.S.merges[k]===`C${L.S.r}:E${L.S.r}`)L.S.merges.splice(k,1);
  L.row(()=>'',8);L.row(()=>L.span('A','I','This is a computer generated tax invoice. E. & O.E.',20),14);
  return L.book('Tax Invoice',`${doc.invNo||''}`)};
document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.dpchk;if(!k)return;const doc=dpDoc();if(!doc)return;doc.docs=doc.docs||{};doc.docs[k]=e.target.checked});
