/* ---------- Paste photos (e.g. copied from WhatsApp) into the inspection / completion report ---------- */
async function addPhotoFiles(path,files){if(!path||!files.length||!current)return;const jobId=current.id;uploading[path]=(uploading[path]||0)+files.length;rerenderCell(path);let ok=0;
  for(const f of files){try{const ref=await storeCanvas(await fileToCanvas(f));if(current&&current.id===jobId){const row=getAt(path);if(row){row.photos.push(ref);ok++;flush()}}}
    catch(e){const c=e&&e.code;toast(c==='quota_exceeded'?'Photo storage is full. Delete some photos first.':'That picture could not be used. Save it as a photo and add it with +.')}
    uploading[path]--;if(current&&current.id===jobId)rerenderCell(path)}
  if(!uploading[path])delete uploading[path];if(ok)toast(`${ok} photo${ok>1?'s':''} pasted.`)}
function clipImages(cd){const out=[];if(!cd)return out;[...(cd.items||[])].forEach(it=>{if(it.kind==='file'&&/^image\//.test(it.type)){const f=it.getAsFile();if(f)out.push(f)}});
  if(!out.length)[...(cd.files||[])].forEach(f=>{if(/^image\//.test(f.type))out.push(f)});return out}
async function clipHtmlImage(cd){const h=cd&&cd.getData&&cd.getData('text/html');const m=h&&/<img[^>]+src=["']([^"']+)["']/i.exec(h);if(!m)return null;
  try{const r=await fetch(m[1]);if(!r.ok)return null;const b=await r.blob();return /^image\//.test(b.type)?new File([b],'pasted.png',{type:b.type}):null}catch(_){return null}}
function pastePathFor(el){if(!el||!el.closest)return null;const p=el.closest('[data-paste]');if(p)return p.dataset.paste;const tr=el.closest('tr');if(!tr)return null;const a=tr.querySelector('[data-add],[data-paste],[data-lb]');return a?(a.dataset.add||a.dataset.paste||a.dataset.lb):null}
let pasteTarget=null;
document.addEventListener('focusin',e=>{if(view==='job'){const p=pastePathFor(e.target);if(p)pasteTarget=p}});
document.addEventListener('click',e=>{if(view==='job'){const p=pastePathFor(e.target);if(p)pasteTarget=p}},true);
document.addEventListener('paste',async e=>{if(view!=='job'||!current||!canAddPhoto())return;const cd=e.clipboardData;let files=clipImages(cd);
  const inPaste=e.target&&e.target.closest&&e.target.closest('[data-paste]');
  if(!files.length&&!inPaste)return;e.preventDefault();if(inPaste)inPaste.textContent='';
  if(!files.length){const f=await clipHtmlImage(cd);if(f)files=[f]}
  if(!files.length){if(inPaste)toast('No picture found on the clipboard. In WhatsApp, open the photo and use Copy, then paste here.');return}
  const path=pastePathFor(e.target)||pasteTarget;if(!path){toast('Click the photo cell of the row first, then paste.');return}addPhotoFiles(path,files)});
/* a small paste box in every photo cell – on phones, long-press it and choose Paste */
photoCell=(function(f){return function(path,row){const h=f(path,row);if(!canAddPhoto())return h;return h.replace(/<\/div>$/,`<span class="phpaste" contenteditable="true" data-paste="${path}" role="textbox" aria-label="Paste photo here" title="Click here and press Ctrl+V, or long-press and choose Paste">Paste</span></div>`)}})(photoCell);
