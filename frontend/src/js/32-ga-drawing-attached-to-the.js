/* ---------- GA drawing: attached to the inspection report and printed as its last page ---------- */
let gaBusy='',gaDlg=null;
function gaEd(){let st=null;try{st=jobLockState()}catch(_){}return canWrite&&!(st&&!st.appr)}
function gaHtml(){const d=current.data;const g=d.ga||{};const P=g.pages||[];const ed=canWrite;
  return `<section class="gasec" id="gaSec"><h2 class="tbl">GA drawing <small class="hint">printed as the last page of the Word inspection report</small></h2>
  ${P.length?`<div class="gapgs">${P.map((p,i)=>`<img src="${esc(src(p))}" alt="GA drawing page ${i+1}" data-gaview="${i}" loading="lazy">`).join('')}</div><p class="hint">${esc(g.name||'GA drawing')} · ${P.length} page${P.length>1?'s':''}</p>`:'<p class="hint">Attach the GA / seal drawing as a PDF or image (JPG, PNG), up to 4 sheets. It prints at the end of the Word inspection report.</p>'}
  <div class="addbar">${ed?`<button type="button" class="ghost" id="gaAdd"${gaBusy?' disabled':''}>${esc(gaBusy||(P.length?'Replace GA drawing':'Attach GA drawing'))}</button>`:''}${ed&&P.length&&!gaBusy?'<button type="button" class="ghost" id="gaDel">Remove drawing</button>':''}</div></section>`}
function rerenderGa(){const s=document.getElementById('gaSec');if(s&&current)s.outerHTML=(()=>{const w=canWrite;if(!gaEd())canWrite=false;try{return gaHtml()}finally{canWrite=w}})()}
async function gaStore(c){if(mode==='local')return await canvasOut(c,1800,.6);const blob=await canvasOut(c,4400,.85);const r=await assets.upload(blob);return r.id}
async function gaLoadCanvas(ref){/* fetch first (same origin, never taints the canvas), then fall back to an <img> */
  try{if(!String(ref).startsWith('data:')){const r=await fetch(src(ref));if(r.ok){const bm=await createImageBitmap(await r.blob());const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0);return c}}}catch(_){}
  return new Promise(res=>{const img=new Image();if(!String(ref).startsWith('data:'))img.crossOrigin='anonymous';img.onload=()=>{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0);res(c)};img.onerror=()=>res(null);img.src=src(ref)})}
/* for Word: landscape drawings are turned to fit the portrait page */
async function gaJpeg(ref){const c0=await gaLoadCanvas(ref);if(!c0)return null;let c=c0;
  if(c0.width>c0.height){c=document.createElement('canvas');c.width=c0.height;c.height=c0.width;const x=c.getContext('2d');x.translate(0,c.height);x.rotate(-Math.PI/2);x.drawImage(c0,0,0)}
  const s=Math.min(1,3000/Math.max(c.width,c.height));let o=c;if(s<1){o=document.createElement('canvas');o.width=Math.round(c.width*s);o.height=Math.round(c.height*s);const x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,o.width,o.height);x.drawImage(c,0,0,o.width,o.height)}
  return new Promise(res=>o.toBlob(async b=>{if(!b)return res(null);res({bytes:new Uint8Array(await b.arrayBuffer()),w:o.width,h:o.height})},'image/jpeg',.88))}

async function gaAttach(file){const d=current.data;const jobId=current.id;gaBusy='Opening drawing…';rerenderGa();
  try{let canv=[];
    if(/pdf/i.test(file.type)||/\.pdf$/i.test(file.name)){const lib=await loadPdfJs();const pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
      for(let n=1;n<=Math.min(pdf.numPages,4);n++){gaBusy=`Opening sheet ${n}…`;rerenderGa();const pg=await pdf.getPage(n);const v0=pg.getViewport({scale:1});const vp=pg.getViewport({scale:Math.min(6,4200/Math.max(v0.width,v0.height))});
        const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:vp}).promise;canv.push(c)}
      if(pdf.numPages>4)toast('Only the first 4 sheets are kept.',5000)}
    else canv=[await fileToCanvas(file)];
    const pages=[];for(const c of canv){gaBusy=`Saving sheet ${pages.length+1} of ${canv.length}…`;rerenderGa();pages.push(await gaStore(c))}
    gaBusy='';if(!current||current.id!==jobId)return;const old=(d.ga&&d.ga.pages)||[];d.ga={name:file.name,pages,at:Date.now()};await flush();try{dropAssets(old)}catch(_){}
    rerenderGa();toast('GA drawing attached. It prints as the last page of the Word inspection report.',6000)}
  catch(e){console.error(e);gaBusy='';rerenderGa();const c=e&&e.code;if(c==='nofolder')return;toast(c==='quota_exceeded'?'Storage is full. Delete some photos first.':'The drawing could not be attached. Use a PDF, JPG or PNG file.',6000)}}
function gaClose(){if(gaDlg){gaDlg.remove();gaDlg=null}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&gaDlg)gaClose()});
prClick=(function(f){return function(t){
  if(t.id==='gaAdd'&&current){const i=document.createElement('input');i.type='file';i.accept='application/pdf,.pdf,image/jpeg,image/png';i.onchange=()=>{if(i.files[0])gaAttach(i.files[0])};i.click();return true}
  if(t.id==='gaDel'&&current){arm(t,'Tap again to remove',async()=>{const old=(current.data.ga&&current.data.ga.pages)||[];delete current.data.ga;await flush();try{dropAssets(old)}catch(_){}rerenderGa();toast('GA drawing removed.')});return true}
  if(t.dataset&&t.dataset.gaview!=null&&current){const p=((current.data.ga||{}).pages||[])[+t.dataset.gaview];if(p){gaClose();const el=document.createElement('div');el.className='lpp';el.setAttribute('role','dialog');el.setAttribute('aria-label','GA drawing');
      el.innerHTML=`<div class="lpp-box phbox"><div class="lpp-head"><div class="lpp-ttl"><b>GA drawing</b><small>${esc((current.data.ga||{}).name||'')}</small></div><div class="lpp-btns"><button class="ghost" data-gax="1">Close</button></div></div><div class="phbody"><img src="${esc(src(p))}" alt="GA drawing" style="width:100%;height:auto;display:block"></div></div>`;
      el.addEventListener('click',e=>{if(e.target.closest('[data-gax]'))gaClose()});document.body.appendChild(el);gaDlg=el}return true}
  return f(t)}})(prClick);
