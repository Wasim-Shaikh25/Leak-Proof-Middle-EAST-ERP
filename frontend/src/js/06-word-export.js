/* ---------- Word export ---------- */
function toJpeg(ref){return new Promise(res=>{const img=new Image();img.crossOrigin='anonymous';
  img.onload=()=>{let w=img.naturalWidth,h=img.naturalHeight;const s=Math.min(1,1400/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);
    try{c.toBlob(async b=>{if(!b)return res(null);res({bytes:new Uint8Array(await b.arrayBuffer()),w,h})},'image/jpeg',.82)}catch(e){res(null)}};
  img.onerror=()=>res(null);img.src=src(ref)})}
async function buildWordFile(d,done,prog){prog=prog||(()=>{});
    let D=d,opts={};
    if(done){const pc=[];if(has(d.done.assembled.text)||d.done.assembled.photos.length)pc.push({kind:'part',name:'Complete Mechanical Seal',sub:'Front & Back View',obs:has(d.done.assembled.text)?d.done.assembled.text:'As Assembled.',photos:d.done.assembled.photos});
      d.comps.forEach(c=>{if(c.kind!=='part'||!has(c.name)||!inScope(c))return;const s=compScope(c);pc.push({kind:'part',name:c.name,posNo:c.posNo,moc:c.moc,obs:has(c.done.text)?c.done.text:doneText(s.a,s.f),photos:c.done.photos})});
      const tt=has(d.done.test.text)?d.done.test.text:testAuto(d);if(has(tt)||d.done.test.photos.length)pc.push({kind:'part',name:'Mechanical Seal Testing',obs:tt,photos:d.done.test.photos});
      D=clone(d);D.comps=pc;D.hdr={preparedBy:d.done.preparedBy||'',place:d.hdr.place,date:d.done.date||''};D.gen.completionDate=d.done.completionDate;
      opts={title:isMfg(d)?'NEW MECHANICAL SEAL COMPLETION REPORT':'MECHANICAL SEAL COMPLETION REPORT',col3:'Action Taken',actHdr:'Action Taken',posHdr:'Pos. No.',qtyHdr:'QTY',secs:secsFor(d,Object.assign({inspectionDate:['completionDate','Date of Seal Completion']},lhKind(d)==='rcg'?{}:{customerRef:['customerRef','Customer Enquiry Ref no.']}))}}
    else opts=isMfg(d)?{title:'NEW MECHANICAL SEAL MANUFACTURING REPORT',secs:secsFor(d,{inspectionDate:['inspectionDate','Job Start Date']}),insp:true}:{secs:secsFor(d),insp:true};
    opts.lh=lhOpts(lhKind(d));
    const refs=[];D.comps.forEach(r=>(r.photos||[]).forEach(p=>refs.push(p)));
    const imgs={};let missing=0;
    for(let i=0;i<refs.length;i++){prog(`Photos ${i+1}/${refs.length}`);const r=await toJpeg(refs[i]);if(r)imgs[refs[i]]=r;else missing++}
    const gaR=!done&&d.ga&&d.ga.pages?d.ga.pages:[];D.gaN=0;for(let i=0;i<gaR.length;i++){prog(`GA drawing ${i+1}/${gaR.length}`);const r=await gaJpeg(gaR[i]);if(r){imgs['ga:'+D.gaN]=r;D.gaN++}else missing++}
    if(opts.cert&&opts.cert.stamp)try{imgs.__stamp={bytes:b64bytes(STAMP.split(',')[1]),w:210,h:120}}catch(_){}
    prog('Building…');
    let logo=null;try{const bin=atob(LOGO.split(',')[1]);const by=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)by[i]=bin.charCodeAt(i);logo={bytes:by,w:180,h:204}}catch(_){}
    D.scope=scopeOf(d);const files=buildDocx3(D,imgs,logo,CO,opts.secs||SECS3,opts);const z=new JSZip();for(const k in files)z.file(k,files[k]);
    const blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
    const base=done?[has(d.gen.jobNo)?d.gen.jobNo+' -':'','Seal Completion Report',d.eqp.tagNo].filter(has).join(' '):[d.gen.jobNo,isMfg(d)?'Manufacturing Report':'Seal Inspection Report',d.eqp.tagNo].filter(has).join(' ');
    const name=base.replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,'_').slice(0,140)+'.docx';
    return{name,blob,missing}}
async function exportWord(btn,done){if(!current)return;if(!window.JSZip){toast('Word export could not load. Check your connection and reload.');return}
  const label=btn.textContent;btn.disabled=true;btn.textContent='Preparing…';
  try{if(dirty)await flush();const d=clone(current.data);
    const R=await buildWordFile(d,done,t=>btn.textContent=t);const blob=R.blob,name=R.name,missing=R.missing;
    const c=window.claude;let dl=null;try{dl=c&&c.use?await c.use('downloads'):null}catch(_){}
    if(dl){try{await lpSave(dl,{filename:name,data:blob});toast(missing?`Word file saved. ${missing} photo(s) could not be included.`:'Word file saved')}
      catch(e){const k=e&&e.code;if(k!=='declined')toast(k==='rate_limited'?'A save is already open. Try again in a moment.':'The Word file could not be saved here.')}}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
  }catch(e){console.error(e);toast('Word export failed. Try again.')}
  btn.disabled=false;btn.textContent=label}


async function exportCert(btn){if(!current)return;if(!window.JSZip){toast('Export could not load. Check your connection and reload.');return}
  const label=btn.textContent;btn.disabled=true;btn.textContent='Building…';
  try{if(dirty)await flush();const d=clone(current.data);const cd=certData(d);const imgs={};if(cd.stamp)try{imgs.__stamp={bytes:b64bytes(STAMP.split(',')[1]),w:210,h:120}}catch(_){}
    let logo=null;try{logo={bytes:b64bytes(LOGO.split(',')[1]),w:180,h:204}}catch(_){}
    const files=buildDocx3(d,imgs,logo,CO,SECS3,{certOnly:true,cert:cd,lh:lhOpts(certLh(d))});const z=new JSZip();for(const k in files)z.file(k,files[k]);
    const blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
    const name=('Test Cum Warranty Certificate'+(has(d.eqp.tagNo)?' TAG-'+d.eqp.tagNo:'')+(has(d.gen.jobNo)?' - '+d.gen.jobNo:'')).replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,'_').slice(0,150)+'.docx';
    const c=window.claude;let dl=null;try{dl=c&&c.use?await c.use('downloads'):null}catch(_){}
    if(dl){try{await lpSave(dl,{filename:name,data:blob});toast('Certificate saved')}catch(e){const k=e&&e.code;if(k!=='declined')toast(k==='rate_limited'?'A save is already open. Try again in a moment.':'The certificate could not be saved here.')}}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
  }catch(e){console.error(e);toast('Certificate export failed. Try again.')}
  btn.disabled=false;btn.textContent=label}

