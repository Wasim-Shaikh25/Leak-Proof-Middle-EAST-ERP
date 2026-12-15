/* ---------- Previous supplies of the same product (enquiry + quotation, new-supply lines) ---------- */
let phCur=null;
const PH_STOP=new Set(['the','and','for','of','with','to','in','a','an','as','per','nos','no','new','supply','type','x','mm','size','model','moc','pump','item']);
function phToks(s){return [...new Set(String(s||'').toLowerCase().replace(/[^a-z0-9.\/-]+/g,' ').split(' ').map(w=>w.replace(/^[.\/-]+|[.\/-]+$/g,'')).filter(w=>w&&(w.length>1||/\d/.test(w))&&!PH_STOP.has(w)))]}
function phScore(q,txt){if(!q.length)return 0;const T=phToks(txt);let n=0;q.forEach(w=>{if(T.some(t=>t===w||(w.length>=3&&(t.startsWith(w)||w.startsWith(t)&&t.length>=3))))n++});return n/q.length}
function phLineText(l,x){return [l.head,l.desc,l.model,l.moc,x&&x.desc!==l.head&&x.desc!==l.desc?x.desc:''].filter(has).join(' ')}
function phData(skipEnq){const out=[],pr=perm().prices;
  enqList.forEach(E=>{if(E.id===skipEnq)return;const q=quoteFor(E.id);
    (E.lines||[]).forEach(l=>{if(l.type==='repair')return;let x=null;try{x=q?quoLine(q,E,l):null}catch(_){}const o=lineOrder(E,l);
      let ref=null;try{const it=q&&q.pref&&q.pref.items&&q.pref.items[l.id];if(it&&has(it.cost)){const P=prefHead(clone(q));const c=prefCalc({qty:x?x.qty:l.qty,cost:it.cost,freight:it.freight,duty:it.duty,dm:prefItem(P,l.id).dm,pct:it.pct},P);ref={cost:qnum(it.cost),cur:P.cur||'USD',aed:c.PA}}}catch(_){}
      out.push({k:'e',E,l,q,x,o,ref,date:E.date,txt:phLineText(l,x),price:pr&&x&&has(x.price)?qnum(x.price):null,cur:q&&has(q.currency)?q.currency:'AED'})})});
  if(pr&&isAdminU())(pos||[]).forEach(p=>{if(poStatus(p)==='Cancelled')return;(p.items||[]).forEach(it=>{if(!has(it.desc)&&!has(it.code))return;out.push({k:'p',p,it,date:p.date,txt:[it.code,it.desc,it.size,it.moc].filter(has).join(' ')})})});
  return out}
function phQuery(l,x){return [l.head||'',l.desc,l.model].filter(has).join(' ').replace(/\s+/g,' ').trim()}
function phOpen(ctx){const e=ctx.src==='quo'?enqById(quoEdit.enqId):enqEdit;const l=ctx.src==='quo'?e.lines.find(z=>z.id===ctx.lid):e.lines[ctx.i];if(!l)return;
  let x=null;if(ctx.src==='quo'){try{x=quoLine(quoEdit,e,l)}catch(_){}}
  phClose();const el=document.createElement('div');el.id='phBox';el.className='lpp';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Previous supplies');
  phCur={ctx,e,l,el,q:phQuery(l,x)||'',cust:'',all:phData(e.id)};const custs=[...new Map(phCur.all.filter(r=>r.k==='e'&&r.E.customer&&has(r.E.customer.name)).map(r=>[r.E.customer.name.trim().toLowerCase(),r.E.customer.name.trim()])).values()].sort((a,b)=>a.localeCompare(b));
  el.innerHTML=`<div class="lpp-box phbox"><div class="lpp-head"><div class="lpp-ttl"><b>Previous supplies of this product</b><small>${esc(phCur.q||'(line has no description yet)')}</small></div><div class="lpp-btns"><button class="ghost" data-phx="1">Close</button></div></div>
    <div class="phsrch"><div class="phrow"><input id="phQ" value="${esc(phCur.q)}" placeholder="Search by description, model, size, MOC…" aria-label="Search previous supplies"><select id="phCust" aria-label="Customer"><option value="">All customers</option>${custs.map(c=>`<option value="${esc(c.toLowerCase())}">${esc(c)}</option>`).join('')}</select></div><small class="hint">Matches earlier enquiries, quotations and orders${perm().prices&&isAdminU()?', and supplier POs':''}. Edit the words or pick a customer to narrow the search; with a customer picked and no words, all of that customer's earlier new-supply lines are listed.</small></div>
    <div class="phbody" id="phBody"></div></div>`;
  document.body.appendChild(el);el.addEventListener('click',phBoxClick);el.querySelector('#phQ').addEventListener('input',()=>{phCur.q=el.querySelector('#phQ').value;phRender()});el.querySelector('#phCust').addEventListener('change',()=>{phCur.cust=el.querySelector('#phCust').value;phRender()});
  document.addEventListener('keydown',phKey);phRender();el.querySelector('#phQ').focus()}
function phKey(ev){if(ev.key==='Escape')phClose()}
function phClose(){if(phCur){phCur.el.remove();phCur=null;document.removeEventListener('keydown',phKey)}}
function phCanSet(){const c=phCur.ctx;if(!canWrite)return false;const sel=c.src==='quo'?`[data-sl="lines.${c.lid}.price"]`:`[data-sl="lines.${c.i}.desc"]`;const f=document.querySelector(sel);return !!f&&!f.disabled&&!f.readOnly}
function phRender(){const C=phCur;const qt=phToks(C.q);const pr=perm().prices;const can=phCanSet();
  const cu=C.cust;const M=C.all.filter(r=>!cu||(r.k==='e'&&String(r.E.customer&&r.E.customer.name||'').trim().toLowerCase()===cu)).map(r=>({r,s:qt.length?phScore(qt,r.txt):(cu?1:0)})).filter(z=>z.s>0&&z.s>=(!qt.length?1:qt.length<=2?1:.5)).sort((a,b)=>b.s-a.s||(dmy2t(b.r.date)||0)-(dmy2t(a.r.date)||0));
  const E=M.filter(z=>z.r.k==='e'),P=M.filter(z=>z.r.k==='p');C.rows=M.map(z=>z.r);
  const pv=(v,c)=>v==null?'—':esc(c)+' '+fm(v);
  const prices=E.map(z=>z.r.price).filter(v=>v!=null&&v>0);const ordP=E.filter(z=>z.r.o&&z.r.price>0).map(z=>z.r.price);
  const sum=prices.length?`<div class="phsum"><span>Quoted before: <b>${prices.length}×</b></span><span>Lowest <b>${fm(Math.min(...prices))}</b></span><span>Highest <b>${fm(Math.max(...prices))}</b></span>${ordP.length?`<span>Last ordered at <b>${fm(ordP[0])}</b></span>`:''}<small class="hint">unit prices, in the quotation currency</small></div>`:'';
  const prod=r=>{const l=r.l;return `${has(l.head)?`<b>${esc(l.head)}</b><br>`:''}${esc(l.desc)}${has(l.model)?`<br><small>Model / size: ${esc(l.model)}</small>`:''}${has(l.moc)?`<br><small>MOC: ${esc(l.moc)}</small>`:''}`};
  const st=r=>r.o?`<span class="pill OK">Ordered</span><br><small>OA ${esc(r.o.oaNo)}${has(r.o.poNo)?' · '+esc(r.o.type+' '+r.o.poNo):''}</small>`:r.q&&has(r.q.quoteNo)?'<span class="pill Quoted">Quoted</span>':'<span class="pill">Enquiry only</span>';
  const eT=E.length?`<table class="phtbl"><thead><tr><th>Date</th><th>Enquiry / quotation</th><th>Customer</th><th>Product</th><th>Qty</th>${pr?'<th>Quoted unit price</th><th>Price reference</th>':''}<th>Status</th></tr></thead><tbody>${E.map(z=>{const r=z.r,i=C.rows.indexOf(r);return `<tr><td>${esc(r.date||'')}</td><td>${esc(r.E.enqNo||'')}${r.q&&has(r.q.quoteNo)?`<br><small>${esc(r.q.quoteNo+' '+(r.q.rev||''))}</small>`:''}</td><td>${esc(r.E.customer&&r.E.customer.name||'')}</td><td class="phprod">${prod(r)}</td><td class="m">${esc((r.x?r.x.qty:r.l.qty)||'1')} ${esc((r.x?r.x.uom:r.l.uom)||'')}</td>${pr?`<td class="m">${pv(r.price,r.cur)}</td><td class="m">${r.ref?`${esc(r.ref.cur)} ${fm(r.ref.cost)}<br><small>AED ${fm(r.ref.aed)}</small>`:'—'}</td>`:''}<td>${st(r)}<div class="phact">${can&&C.ctx.src==='quo'&&r.price>0?`<button class="mini" data-phuse="${i}">Use this price</button>`:''}${can&&C.ctx.src==='enq'?`<button class="mini" data-phcopy="${i}">Copy details</button>`:''}</div></td></tr>`}).join('')}</tbody></table>`:`<p class="hint">${qt.length||cu?'No earlier enquiry or quotation matches'+(cu?' for this customer':' these words')+'.':'Type a description, model or size to search.'}</p>`;
  const pT=P.length?`<h3 class="phh">Bought from suppliers</h3><table class="phtbl"><thead><tr><th>PO date</th><th>PO</th><th>Supplier</th><th>Item</th><th>Qty</th><th>Unit cost</th><th>Status</th></tr></thead><tbody>${P.map(z=>{const r=z.r;return `<tr><td>${esc(r.date||'')}</td><td>${esc(r.p.poNo||'')}</td><td>${esc(r.p.supplier&&r.p.supplier.name||'')}</td><td class="phprod">${has(r.it.code)?`<small>${esc(r.it.code)}</small><br>`:''}${esc(r.it.desc)}${has(r.it.size)?`<br><small>Size: ${esc(r.it.size)}</small>`:''}${has(r.it.moc)?`<br><small>MOC: ${esc(r.it.moc)}</small>`:''}</td><td class="m">${esc(r.it.qty||'')} ${esc(r.it.uom||'')}</td><td class="m">${has(r.it.rate)?esc(r.p.currency||'AED')+' '+fm(qnum(r.it.rate)):'—'}</td><td>${esc(poStatus(r.p))}</td></tr>`}).join('')}</tbody></table>`:'';
  C.el.querySelector('#phBody').innerHTML=`${sum}<h3 class="phh">Enquiries &amp; quotations (${E.length})</h3><div class="phscroll">${eT}</div>${pT?'<div class="phscroll">'+pT+'</div>':''}`}
function phBoxClick(ev){const t=ev.target.closest('button');if(!t||!phCur)return;
  if(t.dataset.phx){phClose();return}
  const c=phCur.ctx;
  if(t.dataset.phuse!=null){const r=phCur.rows[+t.dataset.phuse];if(!r||!(r.price>0))return;quoEdit.lines=quoEdit.lines||{};const o=quoEdit.lines[c.lid]=quoEdit.lines[c.lid]||{};o.price=String(r.price);
    const y=window.scrollY;phClose();renderQuoForm();window.scrollTo(0,y);toast(`Unit price ${fm(r.price)} taken from ${r.q?r.q.quoteNo:r.E.enqNo}. Save the quotation to keep it.`,5000);return}
  if(t.dataset.phcopy!=null){const r=phCur.rows[+t.dataset.phcopy];if(!r)return;const l=enqEdit.lines[c.i];if(!l)return;['head','desc','model','moc','uom'].forEach(k=>{if(has(r.l[k]))l[k]=r.l[k]});
    const y=window.scrollY;phClose();enqRerenderLines();window.scrollTo(0,y);toast(`Details copied from ${r.E.enqNo}. Save the enquiry to keep them.`,5000);return}}
function phClick(t){if(t.dataset.phenq!=null){phOpen({src:'enq',i:+t.dataset.phenq});return true}if(t.dataset.phquo){phOpen({src:'quo',lid:t.dataset.phquo});return true}return false}
/* buttons */
lineCard=(function(f){return function(e,l,i){const h=f(e,l,i);if(l.type==='repair')return h;return h.replace('<span class="sp"></span>',`<span class="sp"></span><button type="button" class="mini" data-phenq="${i}">Previous supplies</button>`)}})(lineCard);
quoRows=(function(f){return function(){const h=f();const e=enqById(quoEdit.enqId);if(!e)return h;const N=new Set(e.lines.filter(l=>l.type!=='repair').map(l=>l.id));
  return h.replace(/data-qlt="([^"]+)">([^<]*)<\/td>(\s*)<td class="w-boq">/g,(m,id,v,sp)=>N.has(id)?`data-qlt="${id}">${v}</td>${sp}<td class="w-boq"><button type="button" class="mini" data-phquo="${esc(id)}" title="Earlier enquiries, quotations and supplier POs for this product">Previous supplies</button>`:m)}})(quoRows);
prClick=(function(f){return function(t){return phClick(t)||f(t)}})(prClick);
