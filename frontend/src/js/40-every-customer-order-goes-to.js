/* ---------- Every customer order goes to Production planning: make in-house or outsource ---------- */
const MFG_STD=['Rotary Seal Face','Stationary Seal Face','Secondary Seals / O-Rings','Springs','Shaft Sleeve','Gland Plate','Drive Collar & Set Screws','Gaskets'];
const MFG_STEPS=[['Bill of materials & drawings','bom'],['Components (make / buy / issue)','spares'],['In-house machining & lapping',''],['Assembly','assembly'],['Pressure / pneumatic testing','testing'],['Final inspection & QC','qc'],['Packing & ready for dispatch','packing']];
let ordAll=false;
/* the route of a new-supply line: '' = planning has not decided yet. Older orders already handled by Store count as outsourced. */
function supRoute(d){if(!d||!isSupply(d))return '';if(d.route==='inhouse'||d.route==='out')return d.route;
  if(d.ready||d.dispatch||d.invoice||has(d.supply&&d.supply.deliveredDate))return 'out';
  try{const it=(d.supply.items||[])[0]||{};if(supPoLines([d.order.oaNo,d.gen.jobNo],it.desc).length)return 'out'}catch(_){}
  return ''}
const supDesc=d=>{const it=(d.supply.items||[]).filter(i=>has(i.desc));return it.length?it[0].desc+(it.length>1?` +${it.length-1}`:''):'New supply'};
function ordRows(){const q=(query||'').trim().toLowerCase();
  return visJobs().map(j=>({id:j.id,d:norm(j.data)})).filter(x=>isSupply(x.d)&&hasOrder(x.d)&&(ordAll||!(x.d.dispatch||x.d.invoice)))
    .map(x=>Object.assign(x,{r:supRoute(x.d)})).filter(x=>!q||[x.d.order.oaNo,x.d.order.no,x.d.gen.customerName,x.d.gen.jobNo,(x.d.supply.items||[]).map(i=>[i.desc,i.model,i.moc].join(' ')).join(' ')].join(' ').toLowerCase().includes(q))
    .sort((a,b)=>(a.r===''?0:1)-(b.r===''?0:1)||String(b.d.order.oaNo||'').localeCompare(String(a.d.order.oaNo||''),undefined,{numeric:true}))}
const ordPending=()=>visJobs().filter(j=>{const d=j.data;return d&&d.kind==='supply'&&hasOrder(norm(d))&&!d.dispatch&&!d.invoice&&!supRoute(norm(d))}).length;
function mfgStarted(d){if(hasDone(d)||d.ready||d.dispatch)return true;const p=d.plan;return !!(p&&(p.steps||[]).some(s=>s.status&&s.status!=='Not started'))||Object.values((p&&p.parts)||{}).some(x=>x&&x.src)}
function ordHtml(){const R=ordRows();const wait=R.filter(x=>!x.r).length,inh=R.filter(x=>x.r==='inhouse').length,out=R.filter(x=>x.r==='out').length;
  const bar=`<div class="impbar"><div class="seg" role="tablist"><button role="tab" data-ordall="0" aria-selected="${!ordAll}">Open orders</button><button role="tab" data-ordall="1" aria-selected="${ordAll}">Include dispatched</button></div></div>`;
  const tiles=`<div class="rgstats"><div><span>Waiting for decision</span><b>${wait}</b></div><div><span>Make in-house</span><b>${inh}</b></div><div><span>Outsourced (buy)</span><b>${out}</b></div></div>`;
  const hint=`<p class="hint">Every new seal or product on a confirmed customer PO / LOI lands here first. <b>Make in-house</b> opens a manufacturing job (bill of materials, production plan, completion report, test certificate), like a repair job. <b>Outsource (buy)</b> sends the line to Store &amp; Purchase for a PR, as before. Repair jobs go straight to the job plans.</p>`;
  if(!R.length)return bar+tiles+hint+'<div class="empty"><p>No new-supply orders yet. They appear here as soon as Sales confirms a customer PO / LOI.</p></div>';
  return bar+tiles+hint+`<div class="scroll"><table class="rg st pctbl"><thead><tr><th>OA No.</th><th>Customer PO / LOI</th><th>Customer</th><th>Item</th><th>Model / MOC</th><th>Qty</th><th>Received</th><th>Decision</th></tr></thead><tbody>${R.map(x=>{const d=x.d,it=(d.supply.items||[])[0]||{};let dec;
    if(!x.r)dec=canWrite?`<div class="nowrap"><button class="mini" data-route="${esc(x.id)}|inhouse">Make in-house</button><button class="mini" data-route="${esc(x.id)}|out">Outsource (buy)</button></div>`:'<span class="pill Short">Waiting for decision</span>';
    else if(x.r==='inhouse')dec=`<span class="pill OK">In-house</span> <button class="linkbtn" data-openplan="${esc(x.id)}">JO ${esc(d.gen.jobNo||'…')}</button>${canWrite&&!mfgStarted(d)?` <button class="mini" data-route="${esc(x.id)}|">Change</button>`:''}`;
    else{const pl=supPoLines([d.order.oaNo,d.gen.jobNo],it.desc);dec=`<span class="pill Dispatched">Outsourced</span> <small class="blk">${pl.length?'PO '+esc(pl[0].p.poNo)+' · '+esc(poStatus(pl[0].p)):d.ready?'Ready':'With Store &amp; Purchase'}</small>${canWrite&&!pl.length&&!d.ready&&!d.dispatch?` <button class="mini" data-route="${esc(x.id)}|">Change</button>`:''}`}
    return `<tr class="${x.r?'sel':''}"><td><b class="oab">${esc(d.order.oaNo||'—')}</b></td><td>${esc((d.order.type||'')+' '+(d.order.no||''))}</td><td>${esc(d.gen.customerName)}</td><td><b>${esc(supDesc(d))}</b></td><td>${esc([it.model,it.moc].filter(has).join(' · '))}</td><td class="m">${esc(it.qty||'1')} ${esc(it.uom||'')}</td><td>${esc(d.order.date||'')}</td><td>${dec}</td></tr>`}).join('')}</tbody></table></div>`}
function mfgSeed(d){const real=d.comps.filter(c=>c.kind==='part'&&has(c.name)&&!/complete mechanical seal/i.test(c.name));if(real.length)return;
  const items=(d.supply.items||[]).filter(i=>has(i.desc));const out=[];(items.length?items:[{desc:'New mechanical seal',qty:'1'}]).forEach(it=>{
    out.push(blankCompSec([it.desc,it.model].filter(has).join(' – ').toUpperCase()));MFG_STD.forEach(n=>out.push(blankComp({name:n,qty:has(it.qty)?String(it.qty):'1',action:'New',obs:''})))});d.comps=out}
async function ordDecide(id,route){const j=jobs.find(x=>x.id===id);if(!j||!canWrite)return;let prov=null;
  if(route==='inhouse'&&!has(j.data.gen&&j.data.gen.jobNo))prov=nextJobNo();
  await jobPatch(id,d0=>{const was=d0.route;if(route)d0.route=route;else delete d0.route;d0.routeAt=Date.now();d0.routeBy=me?me.name:'';
    if(route==='inhouse'){d0.sentToProd=true;if(prov){d0.gen=d0.gen||{};d0.gen.jobNo=prov}const d=norm(d0);mfgSeed(d);d0.comps=d.comps;d0.gen=d.gen;
      if(!d0.plan){d0.route='inhouse';d0.plan=blankPlan(d0);const od=dmy2t(d.order.date);if(od)d0.plan.due=ms2dmy(od+42*864e5);d0.plan.start=today()}}
    else if(was==='inhouse'){d0.sentToProd=false}});
  if(prov)jobNoClaim(id,prov);
  const d=(jobs.find(x=>x.id===id)||{}).data||{};
  toast(route==='inhouse'?`Manufacturing job ${d.gen&&d.gen.jobNo||''} created. Open it to finish the bill of materials and plan.`:route==='out'?'Sent to Store & Purchase for a PR.':'Decision cleared.',6000);renderHome()}
/* ---- production planning tabs ---- */
pcSubSeg=(f=>function(){const n=ordPending();return f().replace('<button role="tab" data-prodview="plan"',`<button role="tab" data-prodview="ord" aria-selected="${prodView==='ord'}">New orders${n?` <span class="pill Short">${n}</span>`:''}</button><button role="tab" data-prodview="plan"`)})(pcSubSeg);
planBoardHtml=(f=>function(){const n=ordPending();return (n?`<div class="asgbar"><span><b>${n}</b> new-supply order line${n===1?' is':'s are'} waiting for a make-or-buy decision.</span><button class="mini" data-prodview="ord">Decide now</button></div>`:'')+f.apply(this,arguments)})(planBoardHtml);
/* ---- manufacturing job: same format as a repair, adapted ---- */
blankPlan=(f=>function(d){const p=f(d);if(d&&d.kind==='supply'&&d.route==='inhouse')p.steps=MFG_STEPS.map(([n,k])=>({id:uid(),key:k,name:n,who:'',planned:'',actual:'',status:'Not started',note:''}));return p})(blankPlan);
stepEff=(f=>function(d,id,s){if(s&&s.key==='bom'){const ok=isInspected(d);return ok?{status:'Done',auto:true,date:d.routeAt?ms2dmy(d.routeAt):'',why:'Bill of materials prepared'}:{status:'Not started',auto:true,why:'Fill in the bill of materials (first tab)'}}return f(d,id,s)})(stepEff);
blankComp=(f=>function(x){const c=f(x);if((!x||x.action==null)&&current&&isMfg(current.data)&&c.kind==='part')c.action='New';return c})(blankComp);
lineStages=(f=>function(d,id){const R=f(d,id);try{
  if(isMfg(d)){const ok=isInspected(d);if(!R.insp||R.insp.st!=='done'||!d.invoice)R.insp=sx(ok?'done':'active',ok?'BOM ready · in-house':'BOM to prepare')}
  else if(isSupply(d)&&hasOrder(d)&&!supRoute(d)&&!d.ready&&!d.dispatch){R.prod=sx('active','Planning: make or buy?');R.pur=sx('todo','Waiting for planning');R.store=sx('todo','Waiting for planning')}
  else if(isSupply(d)&&supRoute(d)==='out'&&R.prod&&R.prod.st==='na')R.prod=sx('na','Outsourced')}catch(_){}return R})(lineStages);
tabsHtml=(f=>function(){let h=f();if(mod!=='sales'&&current&&isMfg(current.data))h=h.replace('>Seal inspection report</button>','>Bill of materials (BOM)</button>');return h})(tabsHtml);
storeOrdersHtml=(f=>function(q){const n=ordPending();let h=f(q);h=h.replace('New-supply items on confirmed customer orders. Make a supplier PO for what is not in stock, then mark each one ready for dispatch.','New-supply items that Production planning has decided to <b>outsource (buy)</b>. Make a supplier PO for what is not in stock, then mark each one ready for dispatch.').replace('They appear here when Sales confirms a PO / LOI (OA).','They appear here once Production planning decides to outsource (buy) a line of a confirmed PO / LOI.');
  return (n?`<p class="hint"><b>${n}</b> new-supply line${n===1?' is':'s are'} waiting in Production planning for a make-or-buy decision.</p>`:'')+h})(storeOrdersHtml);
renderJob=(f=>function(){const r=f.apply(this,arguments);try{app.classList.remove('mfgv');
  if(view==='job'&&mod!=='sales'&&current&&isMfg(current.data)){const T=(sel,txt)=>{const el=app.querySelector(sel);if(el)el.textContent=txt};
    if(tab==='insp'){app.classList.add('mfgv');T('.rephead .title-preview','New Mechanical Seal – Manufacturing Sheet (Bill of Materials)');
      app.querySelectorAll('h2.tbl').forEach(h=>{if(/^Photographs of Seal/.test(h.textContent)){h.textContent='Bill of materials – components of the new seal';const p=h.nextElementSibling;if(p&&p.classList.contains('hint'))p.innerHTML='List every component with Pos. No., MOC and Qty (Action “New”). The Production plan then decides <b>in-house</b> or <b>outsourced</b> for each one. Add drawings or photos with +.'}
        else if(/^Scope of Work/.test(h.textContent)){h.textContent='Scope of manufacture';const p=h.nextElementSibling;if(p&&p.classList.contains('hint'))p.textContent='Built automatically from the bill of materials above. Untick “In scope” to leave a row out.'}});
      app.querySelectorAll('th').forEach(th=>{const m={'Seal Component':'Component','Photograph':'Drawing / photo','Observation / Recommendation':'Specification / remarks','Part Description':'Component'};if(m[th.textContent])th.textContent=m[th.textContent]});
      ['gen.sealReceivedDate','gen.customerRep','eqp.removalDate','eqp.hours','eqp.reasonRemoval'].forEach(p=>{const i=app.querySelector(`[data-path="${p}"]`);const f=i&&i.closest('.f');if(f)f.hidden=true});
      const id=app.querySelector('[data-path="gen.inspectionDate"]');const lb=id&&id.closest('.f')&&id.closest('.f').querySelector('label');if(lb)lb.textContent='Job start date';
      const hi=app.querySelector('[data-path="history"]');const hd=hi&&hi.closest('details');if(hd)hd.hidden=true;
      const ab=document.getElementById('addComp');if(ab&&canWrite)ab.insertAdjacentHTML('afterend','<button class="ghost" id="mfgStd" type="button">Add standard seal components</button>');
      const t=document.getElementById('ttl');if(t)t.insertAdjacentHTML('afterend','<span class="pill OK">New seal · in-house</span>')}
    else if(tab==='done')T('.rephead .title-preview','New Mechanical Seal – Manufacturing Completion Report');
    else if(tab==='plan'){app.querySelectorAll('h2.tbl').forEach(h=>{if(/^New spare parts/.test(h.textContent))h.textContent='Components – in-house or outsourced';if(/^Activities/.test(h.textContent)){const p=h.nextElementSibling;if(p&&p.classList.contains('hint'))p.innerHTML=p.innerHTML.replace('dismantling from the inspection report','bill of materials from the first tab').replace('spare parts from the table below','components from the table below')}});
      app.querySelectorAll('.infobox span').forEach(sp=>{if(sp.textContent==='Inspection')sp.textContent='Bill of materials';if(sp.textContent==='Spare parts – purchase')sp.textContent='Components – purchase';if(sp.textContent==='Spare parts – store')sp.textContent='Components – store'})}}}catch(e){console.error(e)}return r})(renderJob);
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-route],[data-ordall],#mfgStd');if(!t||!app.contains(t))return;e.preventDefault();e.stopPropagation();
  if(t.id==='mfgStd'){if(!current||!canWrite)return;current.data.comps.push(blankCompSec('STANDARD COMPONENTS'));MFG_STD.forEach(n=>current.data.comps.push(blankComp({name:n,qty:'1',action:'New'})));schedule();renderJob();return}
  if(t.dataset.ordall!=null){ordAll=t.dataset.ordall==='1';renderHome();return}
  const [id,route]=t.dataset.route.split('|');t.disabled=true;ordDecide(id,route).catch(err=>{console.error(err);toast('Could not save. Try again.');t.disabled=false})},true);

