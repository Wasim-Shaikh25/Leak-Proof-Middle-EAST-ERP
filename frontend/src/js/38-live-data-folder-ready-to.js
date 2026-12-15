/* ---------- Live data folder: ready-to-open Word / Excel copies of every document ---------- */
const FD_DOCS='Reports & Documents',FD_DIDX=FD_DOCS+'/.index.json';
const FDD={timer:null,busy:false,again:false,done:0,total:0,last:0,files:0,msg:'',force:false};
function fdHash(str){let h=5381;for(let i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))|0;return (h>>>0).toString(36)+'.'+str.length.toString(36)}
const fdXl=n=>safeName(String(n||'').replace(/\.(xlsx|docx)$/i,''))+'.xlsx';
const fdDoc=n=>safeName(String(n||'').replace(/_/g,' ').replace(/\.(xlsx|docx)$/i,''))+'.docx';
/* every document the app can show, one entry per record */
function fdDocItems(){const out=[];
  const roots={},seen={};jobs.slice().sort((a,b)=>String(a.id).localeCompare(String(b.id))).forEach(j=>{const d=norm(j.data);let r=safeName(d.gen.jobNo)||'Untitled report';if(seen[r])r+=' ('+String(j.id).slice(-4)+')';seen[r]=1;roots[j.id]=r});
  for(const j of jobs){const raw=j.data;if(!raw)continue;const root=FD_DOCS+'/Production/'+roots[j.id];
    out.push({key:'job:'+j.id,sig:fdHash(root+JSON.stringify(raw)),make:async()=>{const d=norm(clone(raw));const f=[];
      if(d.kind!=='supply'||d.route==='inhouse'){const r=await buildWordFile(clone(d),false);f.push([root+'/'+fdDoc(r.name),r.blob])}
      if(hasDone(d)){const r=await buildWordFile(clone(d),true);f.push([root+'/'+fdDoc(r.name),r.blob])}
      if(hasCert(d)){const r=await buildCertFile(clone(d));f.push([root+'/'+fdDoc(r.name),r.blob])}
      if(hasQuote(d))for(const kind of (d.kind==='supply'||lhKind(d)!=='rcg'?['gs']:['cost','po'])){const r=await buildQuoteFile(clone(d),kind);
        f.push([root+'/'+fdXl(kind==='gs'?(has(d.quote.quoteNo)?'Quotation '+d.quote.quoteNo:'Quotation'):r.name),r.blob])}
      return f}})}
  for(const p of pos){const nm=fdXl(`${safeName(p.poNo)||'Purchase Order'} - ${safeName((p.supplier||{}).name)}`);const path=FD_DOCS+'/Purchase Orders/'+nm;
    out.push({key:'po:'+p.id,sig:fdHash(path+JSON.stringify(p)),make:async()=>[[path,await poWorkbook(p)]]})}
  const S=JSON.stringify(dpSettings||{});
  for(const [list,kind,dir,no,lab] of [[dns,'dn','Delivery Notes','dnNo','Delivery Note '],[invoices,'inv','Tax Invoices','invNo','Tax Invoice ']])
    for(const doc of list){const path=FD_DOCS+'/'+dir+'/'+fdXl(`${safeName(lab+(doc[no]||''))} - ${safeName((doc.buyer||{}).name)}`);
      out.push({key:kind+':'+doc.id,sig:fdHash(path+JSON.stringify(doc)+S),make:async()=>[[path,await dpWorkbook(doc,kind)]]})}
  for(const q of quoteList){const e=enqById(q.enqId);if(!e)continue;const path=FD_DOCS+'/Sales Quotations/'+fdXl(q.quoteNo+(has(q.rev)?' '+q.rev:'')+' - '+((e.customer||{}).name||''));
    out.push({key:'quo:'+q.id,sig:fdHash(path+JSON.stringify(q)+JSON.stringify(e)),make:async()=>{const z=await JSZip.loadAsync(b64bytes(QT_GS));const sp='xl/worksheets/sheet1.xml';
      let sheet=await z.file(sp).async('string');const plan=planEnquiry(q,e);sheet=xlsxFill(sheet,plan,{dropLinks:true});z.file(sp,sheet);await wbFix(z,plan.length);
      return [[path,await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})]]}})}
  return out}
async function fdReadIdx(){try{const parts=FD_DIDX.split('/');const n=parts.pop();const d=await fdDirAt(parts,false);const f=await (await d.getFileHandle(n)).getFile();const o=JSON.parse(await f.text());return o&&typeof o==='object'?o:{}}catch(_){return{}}}
function fdDocsSoon(ms){clearTimeout(FDD.timer);FDD.timer=setTimeout(fdDocsRun,ms==null?8000:ms)}
async function fdDocsRun(){FDD.timer=null;if(!FD.on||mode!=='local'||!window.JSZip)return;if(FDD.busy){FDD.again=true;return}
  FDD.busy=true;const force=FDD.force;FDD.force=false;
  try{const idx=await fdReadIdx();const items=fdDocItems();const keys=new Set(items.map(i=>i.key));
    const todo=items.filter(i=>force||!idx[i.key]||idx[i.key].sig!==i.sig);
    const gone=Object.keys(idx).filter(k=>!keys.has(k));
    FDD.total=todo.length;FDD.done=0;if(todo.length)fdDocsStat();
    for(const it of todo){if(!FD.on)break;let files;try{files=await it.make()}catch(e){console.error('docs',it.key,e);FDD.done++;continue}
      const paths=[];for(const [p,b] of files){await fdWrite(p,b);paths.push(p)}
      const old=(idx[it.key]&&idx[it.key].files)||[];for(const p of old)if(!paths.includes(p))await fdDel(p);
      idx[it.key]={sig:it.sig,files:paths,at:Date.now()};FDD.done++;fdDocsStat();
      if(FDD.done%5===0)await fdWrite(FD_DIDX,JSON.stringify(idx))}
    for(const k of gone){for(const p of idx[k].files||[])await fdDel(p);delete idx[k]}
    if(todo.length||gone.length)await fdWrite(FD_DIDX,JSON.stringify(idx));
    FDD.files=Object.values(idx).reduce((n,v)=>n+((v.files||[]).length),0);FDD.last=Date.now();FDD.msg=''}
  catch(e){console.error(e);FDD.msg='Documents could not be written to the folder. Retrying shortly.'}
  FDD.busy=false;FDD.total=0;fdDocsStat();if(FDD.again){FDD.again=false;fdDocsSoon(3000)}}
function fdDocsTxt(){if(FDD.total)return `Writing documents ${FDD.done}/${FDD.total}…`;if(FDD.msg)return FDD.msg;if(!window.JSZip)return 'Documents need an internet connection the first time the app opens.';
  return FDD.last?`${FDD.files} file${FDD.files===1?'':'s'} up to date · checked ${new Date(FDD.last).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}`:'Preparing…'}
function fdDocsStat(){const el=document.getElementById('fdDocs');if(el)el.textContent=fdDocsTxt()}
/* run after changes on this PC, after changes arriving from other PCs, and every few minutes as a safety net */
{const h0=localStorage._hook;localStorage._hook=k=>{const r=h0(k);if(r)fdDocsSoon();return r}}
fdRefresh=(f=>function(ch){f(ch);if(FD.on)fdDocsSoon()})(fdRefresh);
fdStart=(f=>async function(root){await f(root);fdDocsSoon(1500);if(!FDD.iv)FDD.iv=setInterval(()=>{if(FD.on&&!document.hidden)fdDocsSoon(0)},180000)})(fdStart);
fdSectionHtml=(f=>function(){let h=f();if(!FD.on)return h;const admin=me&&perm().admin;
  return h.replace(/<\/section>$/,`<div class="bkrow"><div><span class="lbl">Reports &amp; documents (Word / Excel)</span><b class="fold">${esc(FD_DOCS)}</b><small id="fdDocs">${esc(fdDocsTxt())}</small><small>Inspection &amp; completion reports, warranty certificates and quotations for every job, plus purchase orders, delivery notes, tax invoices and sales quotations — rewritten automatically whenever something changes.</small></div>${admin?'<button class="ghost" id="fdDocsAll" type="button">Rewrite all now</button>':''}</div></section>`)})(fdSectionHtml);
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('#fdDocsAll');if(!t)return;e.preventDefault();FDD.force=true;fdDocsSoon(0);toast('Rewriting every document in the folder…')},true);

