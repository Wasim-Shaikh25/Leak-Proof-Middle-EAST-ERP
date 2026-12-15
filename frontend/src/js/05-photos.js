/* ---------- photos ---------- */
const picker=document.getElementById('picker');let pickFor=null;
function canvasOut(c,max,q){return new Promise((res,rej)=>{let w=c.width,h=c.height;const s=Math.min(1,max/Math.max(w,h));
  let cv=c;if(s<1){cv=document.createElement('canvas');cv.width=Math.round(w*s);cv.height=Math.round(h*s);cv.getContext('2d').drawImage(c,0,0,cv.width,cv.height)}
  if(mode==='local')res(cv.toDataURL('image/jpeg',q));else cv.toBlob(b=>b?res(b):rej(new Error('encode')),'image/jpeg',q)})}
function fileToCanvas(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file);const img=new Image();
  img.onload=()=>{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0);URL.revokeObjectURL(url);res(c)};
  img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('read'))};img.src=url})}
async function storeCanvas(c){if(mode==='local')return await canvasOut(c,1000,.6);const blob=await canvasOut(c,1800,.82);const r=await assets.upload(blob);return r.id}
picker.addEventListener('change',async()=>{const path=pickFor;const files=[...picker.files];if(!path||!files.length||!current)return;
  const jobId=current.id;uploading[path]=(uploading[path]||0)+files.length;rerenderCell(path);
  for(const f of files){try{const ref=await storeCanvas(await fileToCanvas(f));
      if(current&&current.id===jobId){const row=getAt(path);if(row){row.photos.push(ref);flush()}}}
    catch(e){const c=e&&e.code;toast(c==='quota_exceeded'?'Photo storage is full. Delete some photos first.':c==='invalid_request'?'That file could not be used as a photo.':'A photo failed to upload. Try again.')}
    uploading[path]--;if(current&&current.id===jobId)rerenderCell(path)}
  if(!uploading[path])delete uploading[path]});
function rerenderCell(path){if(view!=='job')return;const row=getAt(path);const any=app.querySelector(`[data-lb="${path}"],[data-add="${path}"]`);if(!any||!row)return;any.closest('.ph').outerHTML=photoCell(path,row)}
const lb=document.getElementById('lb'),lbImg=document.getElementById('lbImg'),lbCap=document.getElementById('lbCap'),lbDel=document.getElementById('lbDel');let lbPath=null,lbI=0;
function openLb(path,i){lbPath=path;lbI=i;lb.classList.add('open');showLb();document.getElementById('lbClose').focus()}
function showLb(){const row=getAt(lbPath);if(!row||!row.photos.length){closeLb();return}lbI=Math.max(0,Math.min(lbI,row.photos.length-1));
  lbImg.src=src(row.photos[lbI]);const host=/\.done$/.test(lbPath)?getAt(lbPath.replace(/\.done$/,'')):null;const nm=row.name||(host&&host.name)||(lbPath==='done.assembled'?'Complete Mechanical Seal':lbPath==='done.test'?'Mechanical Seal Testing':'');lbCap.textContent=`${nm} ${lbI+1} of ${row.photos.length}`.trim();
  document.getElementById('lbPrev').disabled=lbI===0;document.getElementById('lbNext').disabled=lbI>=row.photos.length-1;lbDel.hidden=!canWrite;lbDel.classList.remove('arm');lbDel.textContent='Delete'}
function closeLb(){lb.classList.remove('open');lbImg.src='';if(view==='job'&&lbPath)rerenderCell(lbPath);lbPath=null}
document.getElementById('lbClose').onclick=closeLb;
document.getElementById('lbPrev').onclick=()=>{lbI--;showLb()};document.getElementById('lbNext').onclick=()=>{lbI++;showLb()};
lbDel.onclick=()=>arm(lbDel,'Tap to confirm',()=>{const row=getAt(lbPath);const [gone]=row.photos.splice(lbI,1);flush();dropAssets([gone]);showLb()});
document.addEventListener('keydown',e=>{if(!lb.classList.contains('open'))return;if(e.key==='Escape')closeLb();if(e.key==='ArrowLeft'&&lbI>0){lbI--;showLb()}if(e.key==='ArrowRight'){lbI++;showLb()}});
let tx=null;lb.addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});lb.addEventListener('touchend',e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(dx)>50){lbI+=dx<0?1:-1;showLb()}});

