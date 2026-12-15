/* localStorage stand-in: keeps everything in memory, mirrors to the browser, and lets the live data folder take over app data */
const localStorage=(function(){let R=null;try{R=window.localStorage}catch(_){R=null}const M=new Map();
  try{if(R)for(let i=0;i<R.length;i++){const k=R.key(i);M.set(k,R.getItem(k))}}catch(_){}
  const S={_hook:null,
    getItem(k){k=String(k);return M.has(k)?M.get(k):null},
    setItem(k,v){k=String(k);v=String(v);const prev=M.has(k)?M.get(k):null;M.set(k,v);let err=null;if(R)try{R.setItem(k,v)}catch(e){err=e}
      if(S._hook&&S._hook(k))return;
      if(err){if(prev==null)M.delete(k);else M.set(k,prev);throw err}},
    removeItem(k){k=String(k);M.delete(k);if(R)try{R.removeItem(k)}catch(_){}if(S._hook)S._hook(k)},
    clear(){M.clear();if(R)try{R.clear()}catch(_){}},
    key(i){return [...M.keys()][i]??null},
    get length(){return M.size},
    _setRaw(k,v){M.set(k,v);if(R)try{R.setItem(k,v)}catch(_){}},
    _mirror(keys){let ok=true;for(const k of keys){if(!M.has(k))continue;try{R.setItem(k,M.get(k))}catch(_){ok=false}}return ok}};
  return S})();


const REP_SECTIONS=[
 {k:'g',t:'General Details',f:[['agreementNo','Agreement No.',1],['pumpStartDate','Pump Start Date'],['pumpStopDate','Pump Stop Date'],['sealReceivedDate','Seal Received Date'],['sealInspectionDate','Seal Inspection Date'],['customerName','Customer Name',1],['unitLocation','Unit & Location',1]]},
 {k:'lp',t:'Leak-Proof Contact Person Details',f:[['name','Name'],['contactNo','Contact No.'],['designation','Designation'],['email','Email']]},
 {k:'cu',t:'Customer Contact Person Details',f:[['name','Name'],['contactNo','Contact No.'],['designation','Designation'],['email','Email']]},
 {k:'eq',t:'Equipment Details',f:[['make','Make'],['tagNo','Tag No.'],['model','Model'],['type','Type']]},
 {k:'op',t:'Operating Details',f:[['fluid','Fluid',1],['temperature','Temperature'],['speed','Speed'],['dischargePressure','Discharge Pressure'],['suctionPressure','Suction Pressure'],['stuffingBoxPressure','Stuffing Box Pressure'],['specificGravity','Specific Gravity'],['viscosity','Viscosity'],['vaporPressure','Vapor Pressure'],['head','Head'],['flowRate','Flow Rate']]},
 {k:'ms',t:'Mechanical Seal Details',f:[['make','Make',1],['sealType','Seal Type'],['sealSize','Seal Size'],['shaftSize','Shaft Size'],['noOfSeals','No. of Seals / Equip.'],['sealCode','Seal Code'],['sealPosition','Seal Position'],['materialCode','Seal Material Code'],['hours','Hours of Operation'],['orientation','Seal Orientation'],['drawingNo','Drawing No.']]},
 {k:'api',t:'API Plan Details',f:[['plan','API Plan'],['planDrawingNo','API Plan Drawing No.'],['barrierFluid','Barrier Fluid'],['setPressure','Set Pressure'],['n2Pressure','N2 bladder Pressure'],['barrierTemp','Barrier Fluid Temp.'],['hlAlarm','HL Alarm Pressure'],['llAlarm','LL Alarm Pressure'],['tripPressure','Trip Pressure'],['pidDrawingNo','P&ID Drawing No.']]}
];
function parseReport(pages){
  const A=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const out={rep:{},sec:{},rows:[],note:'',images:[]};
  REP_SECTIONS.forEach(s=>out.sec[s.k]={});
  const secByTitle={};REP_SECTIONS.forEach(s=>secByTitle[A(s.t)]=s);
  function mkLines(items){const its=items.slice().sort((a,b)=>a.y-b.y||a.x-b.x);const lines=[];
    for(const it of its){const L=lines.find(l=>l.items.some(x=>Math.abs(x.y-it.y)<4.5));if(L){L.items.push(it)}else lines.push({y:it.y,items:[it]})}
    lines.forEach(l=>{l.items.sort((a,b)=>a.x-b.x);l.y=Math.max(...l.items.map(i=>i.h)) && l.items.reduce((m,i)=>i.h>=m.h?i:m).y});lines.sort((a,b)=>a.y-b.y);return lines}
  function join(items){let s='',end=null;for(const i of items){if(end!=null&&i.x-end>1.5)s+=' ';s+=i.s;end=i.x+i.w}return s.trim()}
  let cols=null,inTable=false,ended=false,lastRow=null;
  const isRowCluster=[];
  pages.forEach((pg,pi)=>{
    const W=pg.width,H=pg.height;
    const items=pg.items.filter(i=>i.str&&i.str.trim()&&!i.rot).map(i=>({s:i.str.trim(),x:i.x,y:i.y,w:i.w,h:i.h||10,c:i.x+i.w/2}));
    const top=H*0.085,bot=H*0.915; // repeating page header/footer bands
    // ----- page 1 header -----
    if(pi===0){
      const big=items.filter(i=>i.y<top&&i.h>=16).sort((a,b)=>a.y-b.y)[0];if(big)out.rep.reportNo=big.s;
      const tt=items.find(i=>i.y<top+20&&/inspection report/i.test(i.s));if(tt)out.rep.title=tt.s.replace(/\s*[–—-]\s*mechanical seal inspection report.*$/i,'').replace(/\s*[–—-]?\s*inspection report.*$/i,'').trim();
      const hi=items.filter(i=>i.y<top);
      hi.forEach(lb=>{const n=A(lb.s);const key=n==='date'?'date':n==='preparedby'?'preparedBy':null;if(!key)return;
        const v=hi.filter(i=>i!==lb&&i.x>=lb.x+lb.w-1&&Math.abs(i.y-lb.y)<3).sort((p,q)=>p.x-q.x)[0];if(v)out.rep[key]=v.s});
      // values sometimes are separate items on same line handled above; also right-of-label on same y but different line grouping
    }
    // ----- key/value sections -----
    const lines=mkLines(items.filter(i=>i.y>=top&&i.y<=bot));
    const titles=[];lines.forEach(l=>{const t=secByTitle[A(join(l.items))];if(t)titles.push({y:l.y,s:t})});
    titles.forEach((t,ti)=>{
      const y0=t.y+3,y1=ti<titles.length-1?titles[ti+1].y-3:(()=>{const hdr=lines.find(l=>l.y>t.y&&l.items.some(i=>A(i.s)==='observation'));return hdr?hdr.y-20:bot})();
      const sl=lines.filter(l=>l.y>y0&&l.y<y1);
      const colon=[];sl.forEach(l=>l.items.forEach(i=>{if(/:\s*$/.test(i.s))colon.push({it:i,y:l.y,r:i.x+i.w})}));
      if(!colon.length)return;
      const mid=W/2;
      const labels=colon.map(c=>({col:c.r<mid*0.75?0:1,r:c.r,parts:[c.it],ys:[c.y],used:new Set([c.it])}));
      // multi-line label pieces above a colon label
      sl.forEach(l=>{const cand=l.items.filter(i=>!/:\s*$/.test(i.s));if(!cand.length)return;
        for(const lb of labels){const inZone=cand.filter(i=>i.x<lb.r&&i.x+i.w<=lb.r+3);if(!inZone.length)continue;
          const maxR=Math.max(...inZone.map(i=>i.x+i.w));const ly=Math.min(...lb.ys);
          if(Math.abs(maxR-lb.r)<=6&&l.y<ly&&ly-l.y<=20){lb.parts=inZone.concat(lb.parts);lb.ys.unshift(l.y);inZone.forEach(i=>lb.used.add(i));break}}});
      const usedAll=new Set();labels.forEach(lb=>lb.used.forEach(i=>usedAll.add(i)));
      labels.forEach(lb=>{lb.y=lb.ys.reduce((a,b)=>a+b,0)/lb.ys.length;lb.key=A(lb.parts.map(p=>p.s).join(' '))});
      const rightStart=Math.min(...labels.filter(l=>l.col===1).map(l=>l.r).concat([W]));
      const leftR=Math.max(...labels.filter(l=>l.col===0).map(l=>l.r).concat([0]));
      const split=(leftR+rightStart)/2+ (rightStart-leftR)*0.2;
      const vlines=[[],[]];
      sl.forEach(l=>{const vs=l.items.filter(i=>!usedAll.has(i));if(!vs.length)return;
        const groups=[[],[]];vs.forEach(i=>groups[i.x<split?0:1].push(i));
        groups.forEach((g,ci)=>{if(g.length)vlines[ci].push({y:l.y,text:join(g),claimed:false})})});
      labels.forEach(lb=>{const vl=vlines[lb.col];const same=l=>Math.abs(l.y-lb.y)<=4;
        const isLabelLine=l=>labels.some(o=>o!==lb&&o.col===lb.col&&Math.abs(o.y-l.y)<=4);
        let block=[];const core=vl.find(same);
        if(core){block=[core];let a=core,b=core;
          while(true){const na=vl.find(l=>l.y<a.y&&a.y-l.y<=18&&a.y-l.y>=8&&!isLabelLine(l)&&!l.claimed);const nb=vl.find(l=>l.y>b.y&&l.y-b.y<=18&&l.y-b.y>=8&&!isLabelLine(l)&&!l.claimed);
            if(na&&nb){block.unshift(na);block.push(nb);a=na;b=nb}else break}}
        else{const na=vl.filter(l=>l.y<lb.y&&lb.y-l.y<=12&&!isLabelLine(l)&&!l.claimed).pop();const nb=vl.find(l=>l.y>lb.y&&l.y-lb.y<=12&&!isLabelLine(l)&&!l.claimed);
          if(na)block.push(na);if(nb)block.push(nb);
          if(na&&nb){let a=na,b=nb;while(true){const xa=vl.find(l=>l.y<a.y&&a.y-l.y<=18&&a.y-l.y>=8&&!isLabelLine(l)&&!l.claimed);const xb=vl.find(l=>l.y>b.y&&l.y-b.y<=18&&l.y-b.y>=8&&!isLabelLine(l)&&!l.claimed);if(xa&&xb){block.unshift(xa);block.push(xb);a=xa;b=xb}else break}}}
        block.forEach(l=>l.claimed=true);
        const f=t.s.f.find(f=>A(f[1])===lb.key);
        if(f&&block.length)out.sec[t.s.k][f[0]]=block.map(l=>l.text).join(' ').replace(/\s+/g,' ').trim();
      });
    });
    // ----- inspection table -----
    const hdr=lines.find(l=>l.items.some(i=>A(i.s)==='observation')&&l.items.some(i=>A(i.s)==='description'));
    let startY=top;
    if(hdr&&!cols){const near=lines.filter(l=>Math.abs(l.y-hdr.y)<=16).flatMap(l=>l.items);
      const find=(...names)=>near.find(i=>names.includes(A(i.s)));
      const part=find('part','partno','partno.');const desc=find('description'),mat=find('material','moc'),qty=find('qty','quantity'),ph=find('photo','photos'),obs=find('observation','observations');
      if(desc&&obs){const cs=[['partNo',part?part.c:(desc.x-30)],['desc',desc.c],['material',mat?mat.c:null],['qty',qty?qty.c:null],['photo',ph?ph.c:null],['obs',obs.c]].filter(c=>c[1]!=null);
        cols=cs.map((c,i)=>({k:c[0],lo:i?(cs[i-1][1]+c[1])/2:-1e9,hi:i<cs.length-1?(c[1]+cs[i+1][1])/2:1e9}));
        inTable=true;startY=Math.max(...near.map(i=>i.y))+3}}
    if(!cols||ended)return;
    const photoCol=cols.find(c=>c.k==='photo');
    const tl=lines.filter(l=>l.y>startY&&l.y<bot);
    const clusters=[];let cur=null;
    for(const l of tl){const txt=join(l.items);
      if(/end of report/i.test(txt)){ended=true;const after=tl.filter(x=>x.y>l.y).map(x=>join(x.items)).join(' ').trim();if(after)out.note=after;break}
      const sectionLike=photoCol&&l.items.every(i=>i.c>=photoCol.lo&&i.c<photoCol.hi)&&/[A-Z]/.test(txt)&&txt===txt.toUpperCase();
      if(sectionLike){cur=null;clusters.push({kind:'section',title:txt,y0:l.y,y1:l.y});continue}
      if(!cur||l.y-cur.y1>20){cur={kind:'part',lines:[],y0:l.y,y1:l.y};clusters.push(cur)}
      cur.lines.push(l);cur.y1=l.y}
    const pageRows=[];
    clusters.forEach(c=>{if(c.kind==='section'){out.rows.push({kind:'section',title:c.title});return}
      const cell={};c.lines.forEach(l=>{const by={};l.items.forEach(i=>{const col=cols.find(b=>i.c>=b.lo&&i.c<b.hi);if(col&&col.k!=='photo')(by[col.k]=by[col.k]||[]).push(i)});
        for(const k in by){const t=join(by[k]);cell[k]=cell[k]?cell[k]+' '+t:t}});
      const row={kind:'part',partNo:cell.partNo||'',desc:cell.desc||'',material:cell.material||'',qty:cell.qty||'',obs:(cell.obs||'').replace(/\s+/g,' ').trim()};
      out.rows.push(row);pageRows.push({idx:out.rows.length-1,c:(c.y0+c.y1)/2})});
    // images → nearest row on this page
    if(photoCol&&pg.images&&pageRows.length){pg.images.forEach(b=>{const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;
      if(cx<photoCol.lo||cx>photoCol.hi||cy<startY-10||cy>bot)return;
      let best=null;pageRows.forEach(r=>{const d=Math.abs(r.c-cy);if(!best||d<best.d)best={d,idx:r.idx}});
      out.images.push({page:pi,row:best.idx,x0:Math.max(b.x0,photoCol.lo),x1:Math.min(b.x1,photoCol.hi),y0:Math.max(b.y0,startY-10),y1:Math.min(b.y1,bot)})})}
  });
  return out;
}


function parseJobCard(pages){
  const N=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').replace(/:\s*$/,'').trim();
  const LBL={'job no.':'jobNo','tag no.':'tagNo','seal received date':'receivedDate','o.a. no.':'oaNo','old job no.':'oldJobNo','lead time':'leadTime','seal make':'make','seal type':'sealType','seal drawing no.':'drawingNo','seal/shaft size':'size'};
  const COLS={'sr. #':'#','sr.#':'#','sr #':'#','items description':'desc','pos. no.':'pos','moc':'moc','qty':'qty','action':'action','size':'size','mfg. act':'mfgAct','remarks':'remarks','code (hm)':'code','mfg. by':'mfgBy','inspt. by':'inspBy'};
  const out={h:{},items:[],mfg:[],sign:{insp:{date:'',name:''},asm:{date:'',name:''},test:{date:'',name:''}}};
  const dmy=v=>{const m=/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/.exec(String(v).trim());if(!m)return '';let y=+m[3];if(y<100)y+=2000;return `${y}-${String(m[2]).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`};
  for(const pg of pages){
    const its=pg.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str.trim(),x:i.x,y:i.y,w:i.w,c:i.x+i.w/2}));
    // lines
    its.sort((a,b)=>a.y-b.y||a.x-b.x);const lines=[];
    for(const it of its){const L=lines.find(l=>Math.abs(l.y-it.y)<3.5);if(L)L.items.push(it);else lines.push({y:it.y,items:[it]})}
    lines.sort((a,b)=>a.y-b.y);lines.forEach(l=>l.items.sort((a,b)=>a.x-b.x));
    // header fields
    for(const l of lines){let cur=null;for(const it of l.items){const k=LBL[N(it.s)];if(k){cur=k;if(out.h[k]==null)out.h[k]='';continue}
      if(cur&&!out.h[cur])out.h[cur]=it.s;else if(cur)out.h[cur]+=' '+it.s}}
    // tables
    for(let li=0;li<lines.length;li++){const l=lines[li];if(!l.items.some(i=>N(i.s)==='items description'))continue;
      const heads=l.items.map(i=>({k:COLS[N(i.s)],c:i.c})).filter(h=>h.k);
      const isMfg=heads.some(h=>h.k==='code'||h.k==='mfgBy');const target=isMfg?out.mfg:out.items;
      const bounds=heads.map((h,i)=>({k:h.k,lo:i?(heads[i-1].c+h.c)/2:-1e9,hi:i<heads.length-1?(h.c+heads[i+1].c)/2:1e9}));
      const srB=bounds.find(b=>b.k==='#');let row=null,lastY=l.y;
      for(let j=li+1;j<lines.length;j++){const L=lines[j];
        if(L.items.some(i=>N(i.s)==='items description'||/^seal (inspected|assembled) by$/.test(N(i.s))||N(i.s)==='tested by'||LBL[N(i.s)]))break;
        if(L.y-lastY>60)break;
        const cells={};for(const it of L.items){const b=bounds.find(b=>it.c>=b.lo&&it.c<b.hi);if(b)cells[b.k]=(cells[b.k]?cells[b.k]+' ':'')+it.s}
        const sr=cells['#'];
        if(sr&&/^\d+$/.test(sr)){row={};target.push(row);for(const k in cells)if(k!=='#')row[k]=cells[k]}
        else if(row&&L.y-lastY<16){for(const k in cells)if(k!=='#')row[k]=row[k]?row[k]+' '+cells[k]:cells[k]}
        else if(!srB&&Object.keys(cells).length){row={};target.push(row);Object.assign(row,cells)}
        else continue;
        lastY=L.y}}
    // sign-off
    const sh=[];for(const l of lines)for(const it of l.items){const n=N(it.s);if(n==='seal inspected by')sh.push({k:'insp',c:it.c,y:l.y});else if(n==='seal assembled by')sh.push({k:'asm',c:it.c,y:l.y});else if(n==='tested by')sh.push({k:'test',c:it.c,y:l.y})}
    if(sh.length){const top=Math.min(...sh.map(s=>s.y));
      for(const l of lines){if(l.y<=top||l.y>top+120)continue;let field=null;
        for(const it of l.items){const n=N(it.s);if(n==='date'){field='date';continue}if(n==='name'){field='name';continue}if(n==='sign'){field=null;continue}
          if(!field)continue;const near=sh.reduce((a,b)=>Math.abs(b.c-it.c)<Math.abs(a.c-it.c)?b:a);
          const v=field==='date'?(dmy(it.s)||it.s):it.s;out.sign[near.k][field]=out.sign[near.k][field]?out.sign[near.k][field]+' '+v:v}}}
  }
  out.items.forEach(r=>{const a=N(r.action);if(a==='new')r.action='New';else if(a==='reuse')r.action='Reuse'});
  return out;
}


function buildDocx3(d, imgs, logo, CO, SECS, opts){opts=opts||{};
  const X=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
  const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const BLUE='0070C0',VBLUE='1F4E9A',GREEN='00B050',RED='FF0000';
  const F='Calibri';const media=[];let rid=10,pid=1;const has=v=>String(v==null?'':v).trim()!=='';
  const rpr=o=>`<w:rPr><w:rFonts w:ascii="${F}" w:hAnsi="${F}" w:cs="${F}"/>${o.b?'<w:b/><w:bCs/>':''}${o.color?`<w:color w:val="${o.color}"/>`:''}<w:sz w:val="${o.sz||18}"/><w:szCs w:val="${o.sz||18}"/>${o.u?'<w:u w:val="single"/>':''}</w:rPr>`;
  function run(t,o){o=o||{};return String(t==null?'':t).split('\n').map((p,i)=>`<w:r>${rpr(o)}${i?'<w:br/>':''}<w:t xml:space="preserve">${X(p)}</w:t></w:r>`).join('')}
  function para(inner,o){o=o||{};return `<w:p><w:pPr>${o.keep?'<w:keepNext/>':''}<w:spacing w:before="${o.before||0}" w:after="${o.after||0}" w:line="240" w:lineRule="auto"/>${o.jc?`<w:jc w:val="${o.jc}"/>`:''}</w:pPr>${inner||''}</w:p>`}
  function drawing(rel,id,w,h,name){return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${w}" cy="${h}"/><wp:docPr id="${id}" name="${name}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`}
  function pic(ref,maxW,maxH){const im=imgs[ref];if(!im)return '';let w=maxW,h=Math.round(maxW*im.h/im.w);if(h>maxH){h=maxH;w=Math.round(maxH*im.w/im.h)}
    const n=media.length+1,r='rId'+(rid++),id=pid++;media.push({name:`image${n}.jpeg`,rid:r,bytes:im.bytes});return drawing(r,id,w,h,`image${n}.jpeg`)}
  const B=v=>`w:val="${v}" w:sz="4" w:space="0" w:color="000000"`;
  function cell(w,content,o){o=o||{};
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.span?`<w:gridSpan w:val="${o.span}"/>`:''}${o.vm?`<w:vMerge${o.vm==='r'?' w:val="restart"':''}/>`:''}${o.nob?'<w:tcBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/></w:tcBorders>':''}<w:vAlign w:val="${o.va||'top'}"/></w:tcPr>${content||para('')}</w:tc>`}
  function table(widths,rows,border){const tot=widths.reduce((a,b)=>a+b,0);const v=border===false?'none':'single';
    return `<w:tbl><w:tblPr><w:tblW w:w="${tot}" w:type="dxa"/><w:tblBorders><w:top ${B(v)}/><w:left ${B(v)}/><w:bottom ${B(v)}/><w:right ${B(v)}/><w:insideH ${B(v)}/><w:insideV ${B(v)}/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="20" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`}
  const row=(cells,o)=>{o=o||{};return `<w:tr><w:trPr>${o.split?'':'<w:cantSplit/>'}${o.hdr?'<w:tblHeader/>':''}</w:trPr>${cells}</w:tr>`};
  const TW=10166;let body='';const INSP=!!opts.insp;const NA=v=>INSP&&!has(v)?'NA':v;const PB='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  if(!opts.certOnly){
  // prepared block
  const hd=d.hdr||{};const prep=INSP?['Prepared by: '+NA(hd.preparedBy),'Place: '+NA(hd.place),'Date: '+NA(hd.date)]:[has(hd.preparedBy)?'Prepared by: '+hd.preparedBy:'',hd.place||'',has(hd.date)?'Date: '+hd.date:''].filter(has);
  if(prep.length)body+=para(run(prep.join('\n'),{sz:17}),{after:240});
  // data table
  const BLUEV=new Set(['jobNo','sealReceivedDate','customerName','locationPlant','customerRef','poNo','tagNo','service']);
  const dw=[2050,3033,2050,3033];const drows=[];
  SECS.forEach(s=>{const v=d[s.k]||{};const cells=[];
    s.items.forEach(it=>{if(it.multi){const f=INSP?it.multi:it.multi.filter(m=>has(v[m[0]]));if(f.length)cells.push({l:f.map(m=>m[1]).join('\n'),v:f.map(m=>NA(v[m[0]])).join('\n')})}
      else if(INSP||has(v[it[0]]))cells.push({l:it[1],v:NA(v[it[0]]),blue:BLUEV.has(it[0])&&has(v[it[0]])})});
    if(!cells.length)return;
    drows.push(row(cell(TW,para(run(s.t,{b:true,u:true,color:BLUE,sz:22}),{keep:true,before:60}),{span:4})));
    for(let i=0;i<cells.length;i+=2){const a=cells[i],b=cells[i+1];
      const lc=c=>cell(dw[0],para(run(c.l,{b:true,sz:17})))+cell(dw[1],para(run(c.v,{sz:18,color:c.blue?VBLUE:null,b:!!c.blue})));
      drows.push(row(lc(a)+(b?lc(b):cell(dw[2],para(''))+cell(dw[3],para('')))))}});
  if(drows.length)body+=table(dw,drows);
  if(has(d.history)||INSP){body+=para('',{after:200})+table([TW],[row(cell(TW,para(run('Short History on Seal Performance: ',{b:true,sz:18})+run(NA(d.history),{sz:18}))),{split:true})])}
  // photographs table
  const comps=(d.comps||[]).filter(c=>c.kind==='section'?has(c.title):(has(c.name)||has(c.posNo)||has(c.moc)||has(c.obs)||(c.photos||[]).length));
  if(comps.length){const pw=[2900,3966,3300];const PW=(pw[1]-220)*635,PH=2700000;
    const rs=[row(cell(TW,para(run('Photographs of Seal & Seal Components',{b:true,color:BLUE,sz:24}),{jc:'center',before:40,after:40}),{span:3}),{split:true}),
      row(['Seal Component','Photograph',opts.col3||'Observation /\nRecommendation'].map((h,i)=>cell(pw[i],para(run(h,{b:true,color:BLUE,sz:20}),{jc:'center'}),{va:'center'})).join(''),{split:true})];
    const boldify=t=>String(t).split('\n').map((line,li)=>{const parts=line.split(/(\bNew\b\.?|\bRe-?used?\b\.?)/g);return (li?'<w:r><w:br/></w:r>':'')+parts.map((p,i)=>p?run(p,{sz:18,b:i%2===1}):'').join('')}).join('');
    const G=[];comps.forEach(c=>{if(c.kind==='section'){G.push({sec:c});return}
      const left=[has(c.name)||INSP?para(run(NA(c.name),{b:true,sz:18}),{after:has(c.sub)?60:200}):'',has(c.sub)?para(run(c.sub,{b:true,sz:18}),{after:200}):'',has(c.posNo)||INSP?para(run('Pos. No. '+NA(c.posNo),{b:true,sz:18}),{after:200}):'',has(c.moc)||INSP?para(run('MOC: '+NA(c.moc),{b:true,sz:18})):''].join('')||para('');
      const ph=(c.photos||[]).map(p=>pic(p,PW,PH)).filter(Boolean);const prev=G[G.length-1];
      /* merge flags only change the printed layout; parts, scope, quotation and LOI still use every row separately */
      if(c.merge==='all'&&prev&&!prev.sec){const h=prev.head||prev;prev.lefts.push(left);h.ph.push(...ph);if(has(c.obs))h.obs.push(c.obs);return}
      if(c.merge==='po'&&prev&&!prev.sec){const h=prev.head||prev;h.ph.push(...ph);if(has(c.obs))h.obs.push(c.obs);h.n=(h.n||1)+1;G.push({lefts:[left],head:h});return}
      G.push({lefts:[left],ph:ph.slice(),obs:has(c.obs)?[c.obs]:[]})});
    G.forEach(g=>{if(g.sec){rs.push(row(cell(TW,para(run(g.sec.title,{b:true,sz:19}),{jc:'center',keep:true}),{span:3,va:'center'})));return}
      const L=g.lefts.join(para('',{after:120}));
      if(g.head){rs.push(row(cell(pw[0],L)+cell(pw[1],para(''),{vm:'c',va:'center'})+cell(pw[2],para(''),{vm:'c'}),{split:true}));return}
      const mid=g.ph.length?g.ph.map((p,i)=>para(p,{jc:'center',before:40,after:i<g.ph.length-1?60:40})).join(''):para(INSP?run('NA',{sz:18}):'',{jc:'center'});
      const vm=g.n>1?'r':'';rs.push(row(cell(pw[0],L)+cell(pw[1],mid,{va:'center',vm})+cell(pw[2],para(boldify(NA([...new Set(g.obs)].join('\n')))),{vm}),{split:true}))});
    body+=(INSP?PB:para('',{after:200}))+table(pw,rs)}
  // scope table
  const scope=(d.scope||[]).filter(r=>['desc','moc','posNo','qty','findings','action'].some(k=>has(r[k])));
  if(scope.length){const sw=[700,2150,2300,950,650,1700,1716];
    const fc=v=>/ok\b/i.test(v)?GREEN:has(v)?RED:null;const ac=v=>/^\s*new\b/i.test(v)?RED:/reuse|re-use/i.test(v)?GREEN:null;
    const rs=[row(cell(TW,para(run('Scope of Work & Supply',{b:true,u:true,color:BLUE,sz:24}),{jc:'center',before:40,after:40}),{span:7}),{hdr:true}),
      row(['Sr. No.','Part Description','MOC',opts.posHdr||'P.O.s No.',opts.qtyHdr||'Qty','Findings',opts.actHdr||'Action'].map((h,i)=>cell(sw[i],para(run(h,{b:true,color:BLUE,sz:18}),{jc:'center'}),{va:'center'})).join(''),{hdr:true})];
    scope.forEach((r,i)=>rs.push(row([String(i+1),r.desc,r.moc,r.posNo,r.qty].map((v,k)=>cell(sw[k],para(run(NA(v),{sz:17}),{jc:'center'}),{va:'center'})).join('')
      +cell(sw[5],para(run(NA(r.findings),{sz:17,b:true,color:has(r.findings)?fc(r.findings||''):null}),{jc:'center'}),{va:'center'})+cell(sw[6],para(run(NA(r.action),{sz:17,b:true,color:has(r.action)?ac(r.action||''):null}),{jc:'center'}),{va:'center'}))));
    body+=(INSP?PB:para('',{after:240}))+table(sw,rs)}
  if(INSP&&d.gaN){for(let i=0;i<d.gaN;i++){const pc=pic('ga:'+i,TW*635,7500000);if(!pc)continue;body+=PB+para(run('GA Drawing'+(d.gaN>1?' – Page '+(i+1):''),{b:true,color:BLUE,sz:22}),{jc:'center',after:60})+para(pc,{jc:'center'})}}
  body+=para(run('***End Of Report***',{b:true,color:BLUE,sz:20}),{jc:'center',before:280});}
  function certBody(c){let x='';const cw=[3000,TW-3000];
    const info=c.info.filter(r=>has(r[1]));
    if(info.length)x+=table(cw,info.map(r=>row(cell(cw[0],para(run(r[0],{b:true,sz:18})),{va:'center'})+cell(cw[1],para(run(r[1],{b:true,sz:21,color:BLUE})),{va:'center'}))));
    const t=c.test.filter(r=>has(r[1]));
    if(t.length){x+=para('',{after:200})+table(cw,[row(cell(TW,para(run('A)   '+(c.testTitle||'PNEUMATIC TEST'),{b:true,sz:18})),{span:2}))].concat(t.map((r,i)=>row(cell(cw[0],para(run(`${i+1}.   ${r[0]}:`,{b:true,sz:18})))+cell(cw[1],para(run(r[1],{sz:18})))))))}
    if(has(c.warranty))x+=para('',{after:200})+table(cw,[row(cell(cw[0],para(run('WARRANTY:',{b:true,sz:18})))+cell(cw[1],para(run(c.warranty,{sz:18}))))]);
    const hw=Math.round(TW/2);
    x+=para('',{after:240})+table([hw,TW-hw],[row(cell(hw,para(run('TESTED BY',{b:true,sz:22}),{after:240})+para(run(c.testedBy||'',{sz:20})),{nob:true})+cell(TW-hw,para(run('INSPECTED BY'+(has(c.inspLabel)?' ('+c.inspLabel+')':''),{b:true,sz:22}),{after:240})+para(run(c.inspectedBy||'',{sz:20})),{nob:true}))],false);
    if(c.stamp&&imgs.__stamp)x+=para(pic('__stamp',Math.round(4.2*360000),Math.round(3*360000)),{before:300});
    return x}
  const CERT_TITLE='SEAL TESTING AND WARRANTY CERTIFICATE';
  let certSect='';
  if(opts.cert){if(opts.certOnly)body=certBody(opts.cert);else certSect=certBody(opts.cert)}
  // header
  const LW=1500;let logoXml='';if(logo){const h=Math.round(1150*635),w=Math.round(h*logo.w/logo.h);logoXml=drawing('rIdL',9001,w,h,'logo')}
  let footer=null;const lh=opts.lh;const mkHeader=tt=>{const TITLE=para(run(tt,{b:true,u:true,sz:24}),{jc:'center',before:80,after:80});let header;
  if(lh&&lh.kind==='rcg'){let l2='';if(lh.logo2){const h=Math.round(800*635),w=Math.round(h*lh.logo2.w/lh.logo2.h);l2=drawing('rIdR',9002,w,h,'logo2')}
    const RW=2700,MW=TW-LW-RW;
    const t=table([LW,MW,RW],[row(cell(LW,para(logoXml),{nob:true,va:'center'})+cell(MW,TITLE,{nob:true,va:'bottom'})+cell(RW,para(l2,{jc:'right'}),{nob:true,va:'center'}))],false);
    header=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${t}${para('',{after:60})}</w:hdr>`;
    const blk=c=>para(run(c.name,{b:true,sz:19}),{})+c.lines.map(l=>para(run(l,{b:true,sz:14}))).join('')+para(run('Email: ',{b:true,sz:14})+run(c.email,{sz:14,color:'0000FF'}))+para(run(c.web,{sz:14,color:'0000FF'}));
    const half=Math.round(TW/2);
    const ft=table([TW-half,half],[row(cell(TW-half,blk(lh.foot[0]),{nob:true})+cell(half,blk(lh.foot[1]),{nob:true}))],false);
    footer=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}>${ft}</w:ftr>`}
  else{const lines=CO.lines.map(l=>para(run(l,{b:true,sz:18}),{jc:'center'})).join('');
    const hdrTbl=table([LW,TW-LW],[row(cell(LW,para(logoXml),{nob:true,va:'center'})+cell(TW-LW,para(run(CO.name,{b:true,sz:30}),{jc:'center'})+lines+para(run('Email: ',{b:true,sz:18})+run(CO.email,{sz:18,color:'0000FF'}),{jc:'center'})+para(run(CO.web,{sz:18,color:'0000FF'}),{jc:'center'}),{nob:true,va:'center'}))],false);
    header=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${hdrTbl}${TITLE}</w:hdr>`}
  return header};
  const header=mkHeader(opts.certOnly?CERT_TITLE:(opts.title||'MECHANICAL SEAL INSPECTION REPORT'));const header2=certSect?mkHeader(CERT_TITLE):null;
  const sp=(h)=>`<w:sectPr><w:headerReference w:type="default" r:id="${h}"/>${footer?'<w:footerReference w:type="default" r:id="rIdF"/>':''}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${footer?2100:2900}" w:right="720" w:bottom="${footer?1900:720}" w:left="1020" w:header="420" w:footer="300" w:gutter="0"/></w:sectPr>`;
  if(certSect)body+=`<w:p><w:pPr>${sp('rIdH')}</w:pPr></w:p>`+certSect;
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="${certSect?'rIdH2':'rIdH'}"/>${footer?'<w:footerReference w:type="default" r:id="rIdF"/>':''}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${footer?2100:2900}" w:right="720" w:bottom="${footer?1900:720}" w:left="1020" w:header="420" w:footer="300" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const rels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdH" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>${header2?'<Relationship Id="rIdH2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header2.xml"/>':''}${footer?'<Relationship Id="rIdF" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>':''}${media.map(m=>`<Relationship Id="${m.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join('')}</Relationships>`;
  const files={'[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>'+(header2?'<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>':'')+(footer?'<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>':'')+'</Types>',
    '_rels/.rels':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':doc,'word/header1.xml':header,'word/_rels/document.xml.rels':rels};
  media.forEach(m=>files['word/media/'+m.name]=m.bytes);if(footer)files['word/footer1.xml']=footer;if(header2)files['word/header2.xml']=header2;
  const hr=[];if(logo){files['word/media/logo.jpeg']=logo.bytes;hr.push('<Relationship Id="rIdL" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.jpeg"/>')}
  if(lh&&lh.kind==='rcg'&&lh.logo2){files['word/media/logo2.jpeg']=lh.logo2.bytes;hr.push('<Relationship Id="rIdR" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo2.jpeg"/>')}
  if(hr.length){const rx='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+hr.join('')+'</Relationships>';files['word/_rels/header1.xml.rels']=rx;if(header2)files['word/_rels/header2.xml.rels']=rx}
  return files;
}


async function parseDocx3(z,SECS){
  const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',AN='http://schemas.openxmlformats.org/drawingml/2006/main';
  const A=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const xml=await z.file('word/document.xml').async('string');
  const relx=z.file('word/_rels/document.xml.rels')?await z.file('word/_rels/document.xml.rels').async('string'):'';
  const rels={};const rd=new DOMParser().parseFromString(relx||'<Relationships/>','application/xml');
  [...rd.getElementsByTagName('Relationship')].forEach(r=>rels[r.getAttribute('Id')]=r.getAttribute('Target'));
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  const kids=(el,name)=>[...el.childNodes].filter(n=>n.namespaceURI===W&&n.localName===name);
  function ptext(p){let s='';const walk=n=>{for(const c of n.childNodes){if(c.namespaceURI!==W){if(c.localName==='AlternateContent'){const ch=[...c.childNodes].find(x=>x.localName==='Choice')||c.firstChild;if(ch)walk(ch)}continue}
      if(c.localName==='t')s+=c.textContent;else if(c.localName==='tab')s+=' ';else if(c.localName==='br'||c.localName==='cr')s+='\n';else if(c.localName==='tbl')continue;else walk(c)}};walk(p);return s}
  function cellLines(tc){const out=[];const walk=n=>{for(const c of n.childNodes){if(c.namespaceURI===W&&c.localName==='p'){out.push(...ptext(c).split('\n'))}else if(c.namespaceURI===W&&(c.localName==='tbl'||c.localName==='tr'||c.localName==='tc')){walk(c)}else if(c.namespaceURI===W&&c.localName==='sdt'){walk(c)}else if(c.childNodes&&c.namespaceURI===W&&c.localName==='sdtContent')walk(c)}};walk(tc);return out.map(l=>l.replace(/\s+/g,' ').trim())}
  function cellImgs(tc){const ids=[];[...tc.getElementsByTagNameNS(AN,'blip')].forEach(b=>{const id=b.getAttributeNS(R,'embed');if(id&&!ids.includes(id))ids.push(id)});
    if(!ids.length)[...tc.getElementsByTagNameNS('urn:schemas-microsoft-com:vml','imagedata')].forEach(v=>{const id=v.getAttributeNS(R,'id');if(id&&!ids.includes(id))ids.push(id)});
    // drop Fallback duplicates (same image referenced twice) handled above
    return ids.map(id=>rels[id]).filter(Boolean)}
  const tbls=[...doc.getElementsByTagNameNS(W,'tbl')].filter(t=>{let p=t.parentNode;while(p){if(p.namespaceURI===W&&p.localName==='tbl')return false;p=p.parentNode}return true});
  const lab={};SECS.forEach(s=>s.items.forEach(it=>{(it.multi||[it]).forEach(f=>{lab[A(f[1])]=[s.k,f[0]]})}));
  const extra={leakproofjobno:['gen','jobNo'],jobno:['gen','jobNo'],location:['gen','locationPlant'],locationandplant:['gen','locationPlant'],customerrefno:['gen','customerRef'],customerreference:['gen','customerRef'],purchaseorderno:['gen','poNo'],pono:['gen','poNo'],customerrepresentative:['gen','customerRep'],equipmodel:['eqp','equipModel'],equipmentmodel:['eqp','equipModel'],equipsrno:['eqp','equipSrNo'],equipmentsrno:['eqp','equipSrNo'],tagno:['eqp','tagNo'],sealtype:['eqp','sealType'],sealtypeapiplan:['eqp','sealTypeApi'],sealtypeandapiplan:['eqp','sealTypeApi'],apiplan:['eqp','apiPlan'],speed:['eqp','rpm'],temperature:['op','temp'],specificgravity:['op','sg'],spgravity:['op','sg'],dateofinspection:['gen','inspectionDate'],sealinspectiondate:['gen','inspectionDate'],endusercustomername:['gen','customerName'],endusername:['gen','customerName'],rcgrefno:['gen','customerRef'],customerenquiryrefno:['gen','customerRef'],agreementno:['gen','poNo'],equipmodelsize:['eqp','equipModel'],sealdwgno:['eqp','sealDrawingNo'],chamberpressure:['op','stuffingBoxPressure'],stuffingboxpress:['op','stuffingBoxPressure'],dischargepress:['op','dischargePressure'],suctionpress:['op','suctionPressure'],vaporpress:['op','vaporPressure'],noofsealsequip:['eqp','noOfSeals'],sealremovaldatefrommachine:['eqp','removalDate']};
  Object.assign(lab,extra);
  const contactKey={lpcontactpersonname:'Name',customercontactpersonname:'Name',contactpersonname:'Name',name:'Name',mobileno:'Mobile',mobile:'Mobile',contactno:'Mobile',designation:'Designation',email:'Email'};
  const out={hdr:{},gen:{},eqp:{},op:{},history:'',comps:[],scope:[],compImgs:[]};
  let contactsSeen=0,scopeCols=null;
  const findHdrCol=(cells)=>{const m={};cells.forEach((c,i)=>{const t=A(c.join(' '));if(/^sr/.test(t))m.sr=i;else if(t.includes('description'))m.desc=i;else if(t==='moc'||t.includes('material'))m.moc=i;else if(t.includes('pos')||t==='posno')m.posNo=i;else if(t.startsWith('qty')||t.includes('quantity'))m.qty=i;else if(t.includes('finding'))m.findings=i;else if(t.includes('action'))m.action=i});return m};
  for(const t of tbls){
    for(const tr of kids(t,'tr')){const tcs=kids(tr,'tc');const cells=tcs.map(cellLines);const txt=cells.map(c=>c.filter(Boolean).join(' ')).join(' | ');
      const all=cells.flat().filter(Boolean);
      // prepared-by block
      all.forEach((l,i)=>{let m;if((m=/^prepared\s*by\s*:?\s*(.*)$/i.exec(l))){out.hdr.preparedBy=m[1]||out.hdr.preparedBy||'';const nx=all[i+1];if(nx&&!/^date/i.test(nx))out.hdr.place=nx}
        else if((m=/^date\s*:\s*(.+)$/i.exec(l))&&all.some(x=>/^prepared\s*by/i.test(x)))out.hdr.date=m[1]});
      if(/^prepared\s*by/i.test(all[0]||''))continue;
      // short history
      const hi=all.findIndex(l=>/^short history/i.test(l));
      if(hi>=0){const first=all[hi].replace(/^short history[^:]*:?\s*/i,'');out.history=[first].concat(all.slice(hi+1)).filter(Boolean).join('\n');continue}
      // scope table
      if(cells.length>=6&&A(txt).includes('findings')&&A(txt).includes('action')){scopeCols=findHdrCol(cells);continue}
      if(scopeCols&&cells.length>=6){const g=k=>scopeCols[k]!=null?(cells[scopeCols[k]]||[]).filter(Boolean).join(' '):'';
        if(/^\d+$/.test(g('sr'))||g('desc')){out.scope.push({desc:g('desc'),moc:g('moc'),posNo:g('posNo'),qty:g('qty'),findings:g('findings'),action:g('action')});continue}}
      // photo table rows
      if(cells.length===3){const t0=A(cells[0].join(' '));if(t0==='sealcomponent'||t0.startsWith('photographsof'))continue;
        const imgs=cellImgs(tcs[1]);const lt=cells[0].filter(Boolean);
        if(imgs.length||lt.some(l=>/^pos\.?\s*no/i.test(l)||/^moc/i.test(l))){
          let name='',pos='',moc='';const rest=[];
          for(let i=0;i<lt.length;i++){const l=lt[i];let m;
            if((m=/^pos\.?\s*no\.?\s*:?\s*(.*)$/i.exec(l))){pos=m[1];if(!pos&&lt[i+1]&&!/^moc/i.test(lt[i+1])){pos=lt[++i]}}
            else if((m=/^moc\s*:?\s*(.*)$/i.exec(l))){moc=[m[1]].concat(lt.slice(i+1)).filter(Boolean).join(' ');break}
            else if(!name)name=l;else rest.push(l)}
          if(rest.length)name=[name].concat(rest).join(' ');
          const obs=[];let blank=false;cells[2].forEach(l=>{if(!l){blank=true;return}obs.push(l)});
          out.comps.push({name,posNo:pos,moc,obs:cells[2].filter(Boolean).join('\n')});out.compImgs.push(imgs);continue}}
      // key/value rows
      for(let i=0;i+1<cells.length;i+=2){const L=cells[i].filter(Boolean),V=cells[i+1].filter(Boolean);if(!L.length)continue;
        if(L.length>1&&L.some(l=>contactKey[A(l)]==='Mobile'||contactKey[A(l)]==='Email')){
          const isCu=A(L[0]).includes('customer')||contactsSeen>0;contactsSeen++;const pre=isCu?'cu':'lp';
          L.forEach((l,j)=>{const k=contactKey[A(l)]||(j===0?'Name':null);if(k&&V[j]!=null)out.gen[pre+k]=V[j]});continue}
        if(L.length>1&&V.length>1){L.forEach((l,j)=>{const m=lab[A(l)];if(m&&V[j]!=null)out[m[0]][m[1]]=V[j]});continue}
        const m=lab[A(L.join(' '))]||lab[A(L[0])];
        if(m&&V.length){if(L.length>1&&A(L[0])==='shaftsize'){out.eqp.shaftSize=V[0];if(V[1])out.eqp.sealSize=V[1]}else out[m[0]][m[1]]=V.join(' ')}}
    }
  }
  try{const ft=[];for(const k of Object.keys(z.files))if(/^word\/footer\d*\.xml$|^word\/header\d*\.xml$/.test(k))ft.push(await z.file(k).async('string'));if(/Right Choice/i.test(ft.join(' ')))out.letterhead='rcg'}catch(_){}
  return out;
}

