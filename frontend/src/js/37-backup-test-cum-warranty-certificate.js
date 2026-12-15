/* ---------- Backup: Test cum Warranty Certificate (Word) ---------- */
function hasCert(d){const c=d.cert||{};return ['pressure','duration','medium','result','dateTime'].some(k=>has(c[k]))}
async function buildCertFile(d){const cd=certData(d);const imgs={};if(cd.stamp)try{imgs.__stamp={bytes:b64bytes(STAMP.split(',')[1]),w:210,h:120}}catch(_){}
  let logo=null;try{logo={bytes:b64bytes(LOGO.split(',')[1]),w:180,h:204}}catch(_){}
  const files=buildDocx3(d,imgs,logo,CO,SECS3,{certOnly:true,cert:cd,lh:lhOpts(certLh(d))});const z=new JSZip();for(const k in files)z.file(k,files[k]);
  const blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  const name='Test Cum Warranty Certificate'+(has(d.eqp.tagNo)?' TAG-'+d.eqp.tagNo:'')+(has(d.gen.jobNo)?' - '+d.gen.jobNo:'');return{name,blob}}

