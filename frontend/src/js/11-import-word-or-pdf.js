/* ---------- import (Word or PDF) ---------- */
const pdfPicker=document.getElementById('pdfPicker');
function loadScript(u){return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=u;sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
let pdfReady=null;
function loadPdfJs(){if(!pdfReady){const b='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  pdfReady=loadScript(b+'pdf.min.js').then(()=>loadScript(b+'pdf.worker.min.js')).then(()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc=b+'pdf.worker.min.js';return window.pdfjsLib}).catch(e=>{pdfReady=null;throw e})}
  return pdfReady}
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
async function readPdf(lib,pdf,prog){const O=lib.OPS;const IMG=[O.paintImageXObject,O.paintInlineImageXObject,O.paintImageMaskXObject,O.paintJpegXObject].filter(x=>x!=null);
  const pages=[];
  for(let p=1;p<=pdf.numPages;p++){prog(`Reading page ${p}/${pdf.numPages}`);const pg=await pdf.getPage(p);const vp=pg.getViewport({scale:1});const tc=await pg.getTextContent();
    const items=tc.items.filter(i=>i.str).map(i=>{const t=i.transform;const [x,y]=vp.convertToViewportPoint(t[4],t[5]);return{str:i.str,x,y,w:i.width,h:Math.hypot(t[2],t[3]),rot:Math.abs(t[1])>0.01||Math.abs(t[2])>0.01}});
    const images=[];
    try{const ol=await pg.getOperatorList();let ctm=[1,0,0,1,0,0];const st=[];
      for(let i=0;i<ol.fnArray.length;i++){const f=ol.fnArray[i],a=ol.argsArray[i];
        if(f===O.save)st.push(ctm.slice());else if(f===O.restore)ctm=st.pop()||ctm;else if(f===O.transform)ctm=mul(ctm,a);
        else if(f===O.paintFormXObjectBegin){st.push(ctm.slice());if(a&&Array.isArray(a[0])&&a[0].length===6)ctm=mul(ctm,a[0])}else if(f===O.paintFormXObjectEnd)ctm=st.pop()||ctm;
        else if(IMG.includes(f)){const pts=[[0,0],[1,0],[0,1],[1,1]].map(([u,v])=>vp.convertToViewportPoint(ctm[0]*u+ctm[2]*v+ctm[4],ctm[1]*u+ctm[3]*v+ctm[5]));
          const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);const b={x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};if(b.x1-b.x0>20&&b.y1-b.y0>20)images.push(b)}}}catch(_){}
    pages.push({width:vp.width,height:vp.height,items,images})}
  return pages}
async function importDocx(f,prog){if(!window.JSZip)throw new Error('nozip');prog('Reading Word file…');
  const z=await JSZip.loadAsync(await f.arrayBuffer());if(!z.file('word/document.xml'))throw new Error('notdocx');
  const r=await parseDocx3(z,SECS3);const d=blankReport();
  d.hdr=Object.assign({preparedBy:'',place:'',date:''},r.hdr);['gen','eqp','op'].forEach(k=>Object.assign(d[k],r[k]));d.history=r.history||'';
  if(r.letterhead)d.letterhead=r.letterhead;d.comps=r.comps.map(c=>blankComp(c));d.scope=r.scope.map(s=>blankScope(s));
  if(!d.comps.length)d.comps=[blankComp()];
  const found=has(d.gen.jobNo)||r.comps.length||r.scope.length||Object.values(r.eqp).some(has);
  if(!found)return null;
  let got=0,fail=0;const total=r.compImgs.reduce((a,b)=>a+b.length,0);
  if(canAddPhoto())for(let i=0;i<r.compImgs.length;i++){for(const target of r.compImgs[i]){prog(`Photos ${got+fail+1}/${total}`);
    try{const path=('word/'+target).replace(/\/[^/]+\/\.\.\//g,'/');const zf=z.file(path)||z.file(target.replace(/^\/+/,''));if(!zf)throw 0;
      const ext=(path.split('.').pop()||'').toLowerCase();const type={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',bmp:'image/bmp',webp:'image/webp'}[ext];if(!type)throw 0;
      const blob=new Blob([await zf.async('arraybuffer')],{type});const ref=await storeCanvas(await fileToCanvas(blob));d.comps[i].photos.push(ref);got++}catch(e){fail++}}}
  return{d,got,fail,total}}
async function importPdf(f,prog){prog('Opening PDF…');const lib=await loadPdfJs();const pdf=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;
  const pages=await readPdf(lib,pdf,prog);const r=parseReport(pages);const anySec=Object.values(r.sec).some(o=>Object.keys(o).length);
  let d,crops=[];
  if(r.rows.length||anySec||r.rep.reportNo){const v2={v:2,rep:r.rep,...r.sec,rows:r.rows.map(x=>Object.assign({photos:[]},x)),note:r.note};d=v2ToV3(v2);crops=r.images.slice().sort((a,b)=>a.row-b.row||a.page-b.page||a.y0-b.y0||a.x0-b.x0)}
  else{const loi=parseJobCard(pages.map(p=>({items:p.items.filter(i=>!i.rot)})));if(!loi.items.length&&!loi.h.jobNo)return null;
    d=loiToV3({h:loi.h,items:loi.items,mfg:loi.mfg,sign:loi.sign})}
  let got=0,fail=0;
  if(crops.length&&canAddPhoto()){const byPage={};crops.forEach(c=>(byPage[c.page]=byPage[c.page]||[]).push(c));
    for(const pi of Object.keys(byPage)){const pg=await pdf.getPage(+pi+1);const base=pg.getViewport({scale:1});const sc=Math.min(2.5,2400/base.width);const vp=pg.getViewport({scale:sc});
      const cv=document.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
      for(const c of byPage[pi]){prog(`Photos ${got+fail+1}/${crops.length}`);
        try{const w=Math.round((c.x1-c.x0)*sc),h=Math.round((c.y1-c.y0)*sc);if(w<10||h<10)throw 0;const cc=document.createElement('canvas');cc.width=w;cc.height=h;
          cc.getContext('2d').drawImage(cv,Math.round(c.x0*sc),Math.round(c.y0*sc),w,h,0,0,w,h);const ref=await storeCanvas(cc);
          const row=d.comps[c.row];if(row&&row.kind==='part'){row.photos.push(ref);got++}}catch(e){fail++}}
      cv.width=cv.height=0}}
  return{d,got,fail,total:crops.length}}
pdfPicker.addEventListener('change',async()=>{const f=pdfPicker.files[0];if(!f)return;
  const prog=t=>{const b=document.getElementById('importPdf');if(b)b.textContent=t;setStatus(t)};
  const btn=document.getElementById('importPdf');if(btn)btn.disabled=true;
  try{const isDocx=/\.docx$/i.test(f.name)||/wordprocessingml/.test(f.type);const isPdf=/\.pdf$/i.test(f.name)||f.type==='application/pdf';
    if(!isDocx&&!isPdf){toast('Choose a Word (.docx) or PDF file. Older .doc files need saving as .docx first.',5000);return}
    const res=isDocx?await importDocx(f,prog):await importPdf(f,prog);
    if(!res){toast('No inspection report found in this file. Scanned or photographed PDFs cannot be read.',5000);return}
    const {d,got,fail,total}=res;d.v=3;const dup=has(d.gen.jobNo)&&jobs.some(j=>norm(j.data).gen.jobNo===d.gen.jobNo);
    const nd=norm(d);createReport(nd,false);await flush();const comps=nd.comps.filter(x=>x.kind==='part'&&has(x.name)).length;const sc=scopeOf(nd).length;
    toast(`Imported ${comps} component${comps===1?'':'s'}, ${sc} scope item${sc===1?'':'s'}${got?` and ${got} photo${got===1?'':'s'}`:''}${fail?` (${fail} photo${fail===1?'':'s'} skipped)`:''}${total&&!canAddPhoto()?' (photos need edit access)':''}${dup?'. A report with this job no. already exists, so this is a separate copy':''}. Check the details.`,6500)
  }catch(e){console.error(e);toast(e&&e.name==='PasswordException'?'This PDF is password protected.':e&&e.message==='notdocx'?'This file does not look like a Word document.':'Could not read this file. Check your connection and try again.',5000)}
  finally{const b=document.getElementById('importPdf');if(b){b.disabled=false;b.textContent='Import Word / PDF'}if(mode==='db')setStatus(dirty?'Unsaved…':'Saved');else if(mode==='local')setStatus('Saved on this device')}});

