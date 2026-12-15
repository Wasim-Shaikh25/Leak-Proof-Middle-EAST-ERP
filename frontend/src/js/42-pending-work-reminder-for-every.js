/* ---------- Pending work reminder for every module ---------- */
const PEND_MAX=25;
function pAge(x){const t=typeof x==='number'?x:dmy2t(x);return t?Math.max(0,Math.floor((Date.now()-t)/864e5)):null}
const canMod=k=>{const P=perm();return !!me&&(isAdminU()||!P.modules||P.modules[k]!==false)};
function pendSections(){const S=[];const G=(mod,label)=>{const s={mod,label,groups:[]};S.push(s);return s};const add=(s,title,rows,go)=>{if(rows.length)s.groups.push({title,rows,go})};
  if(canMod('sales')){const s=G('sales','Sales');const mine=pendFor(false),all=seesAllPend()?pendFor(true):null;
    const R=x=>({no:x.e.enqNo,go:{open:'enq',id:x.e.id},who:x.e.engineer||'',cust:x.e.customer.name,st:x.st,age:x.age,next:enqNext(x.e,x.st)});
    if(all){add(s,'Enquiries not yet ordered – all sales engineers',all.map(R))}else add(s,'Your enquiries not yet ordered',mine.map(R))}
  if(canMod('production')){const s=G('production','Production');const J=visJobs().map(j=>({id:j.id,d:norm(j.data)}));
    add(s,'New orders – decide make in-house or outsource',ordRows().filter(x=>!x.r).map(x=>({no:x.d.order.oaNo||x.d.gen.jobNo,go:{nav:'production',pv:'ord'},cust:x.d.gen.customerName,st:'Waiting for decision',age:pAge(x.d.order.date),next:supDesc(x.d)})),{nav:'production',pv:'ord'});
    add(s,'Seals received – inspection report pending',J.filter(x=>isProdJob({data:x.d})&&!isSupply(x.d)&&!isInspected(x.d)&&!x.d.ready&&!x.d.dispatch&&!x.d.invoice).map(x=>({no:x.d.gen.jobNo||'Untitled',go:{open:'job',id:x.id,tab:'insp'},cust:x.d.gen.customerName,st:'Not inspected',age:pAge(x.d.gen.sealReceivedDate)??pAge(x.d.createdAt||0),next:'Inspect and complete the inspection report'})));
    const PL=planList().map(x=>Object.assign(x,{I:planInfo(x.d,x.id)}));
    add(s,'Ordered jobs – not planned, behind plan or overdue',PL.filter(x=>!x.d.ready&&(!x.I||['Overdue','Behind plan'].includes(x.I.state))).map(x=>({no:x.d.gen.jobNo||x.d.order.oaNo,go:{open:'job',id:x.id,tab:'plan'},cust:x.d.gen.customerName,st:x.I?x.I.state:'Not planned',age:pAge(x.d.order.date),next:!x.I?'Make the production plan':x.I.cur?'Now: '+x.I.cur.name+(x.d.plan&&x.d.plan.due?' · due '+x.d.plan.due:''):'Finish the open steps'})));
    const un={};pcRows('unset').forEach(r=>{(un[r.id]=un[r.id]||{r,n:0}).n++});
    add(s,'New parts – choose in-house or outsourced',Object.values(un).map(({r,n})=>({no:r.d.gen.jobNo,go:{open:'job',id:r.id,tab:'plan'},cust:r.d.gen.customerName,st:`${n} part${n===1?'':'s'}`,age:pAge(r.d.order.date),next:'Set the sourcing in the production plan'})))}
  const poOpen=pos.filter(p=>['Sent','Part received'].includes(poStatus(p)));const late=p=>{const t=dmy2t(p.reqDate);return t!=null&&t<new Date().setHours(0,0,0,0)};
  if(canMod('purchase')){const s=G('purchase','Purchase');
    add(s,'Purchase requisitions to order',prOpen().map(p=>({no:p.prNo||'Draft PR',go:{nav:'purchase',stab:'prq'},cust:(p.items||[]).length+' item'+((p.items||[]).length===1?'':'s')+(has(p.reqBy)?' · by '+p.reqBy:''),st:prStatus(p),age:pAge(p.date),next:'Raise the supplier PO'})),{nav:'purchase',stab:'prq'});
    add(s,'Draft POs not sent',pos.filter(p=>poStatus(p)==='Draft').map(p=>({no:p.poNo,go:{nav:'purchase',stab:'po'},cust:(p.supplier||{}).name||'',st:'Draft',age:pAge(p.date),next:'Check and send to the supplier'})),{nav:'purchase',stab:'po'});
    add(s,'POs awaiting delivery',poOpen.map(p=>({no:p.poNo,go:{nav:'purchase',stab:'po'},cust:(p.supplier||{}).name||'',st:late(p)?'Late':poStatus(p),age:pAge(p.date),next:late(p)?'Chase supplier – required by '+p.reqDate:has(p.reqDate)?'Required by '+p.reqDate:'Follow up delivery'})).sort((a,b)=>(b.st==='Late')-(a.st==='Late')),{nav:'purchase',stab:'po'})}
  if(canMod('store')){const s=G('store','Store');
    add(s,'Parts to issue to jobs',partsNeeded().filter(p=>p.left>0).map(p=>({no:p.d.gen.jobNo||'',go:{nav:'store',stab:'needed'},cust:p.c.name+(has(p.c.moc)?' · '+p.c.moc:''),st:p.status,age:pAge(p.d.order&&p.d.order.date),next:`Issue ${p.left}${p.status==='Short'||p.status==='Not in stock list'?' (not enough stock – raise a PR)':''}`})),{nav:'store',stab:'needed'});
    add(s,'Goods to receive (open POs)',poOpen.map(p=>({no:p.poNo,go:{nav:'store',stab:'grn'},cust:(p.supplier||{}).name||'',st:poStatus(p),age:pAge(p.date),next:'Receive goods when they arrive'})),{nav:'store',stab:'grn'});
    add(s,'Customer orders to supply (outsourced)',visJobs().map(j=>({id:j.id,d:norm(j.data)})).filter(x=>isSupply(x.d)&&hasOrder(x.d)&&supRoute(x.d)==='out'&&!x.d.ready&&!x.d.dispatch).map(x=>({no:x.d.order.oaNo||'',go:{nav:'store',stab:'orders'},cust:x.d.gen.customerName,st:'To supply',age:pAge(x.d.order.date),next:supDesc(x.d)})),{nav:'store',stab:'orders'});
    add(s,'Stock at or below minimum',stock.filter(x=>has(x.min)&&qnum(x.qty)<=qnum(x.min)).map(x=>({no:x.code||'',go:{nav:'store',stab:'stock'},cust:itemLabel(x),st:'Low stock',age:null,next:`${x.qty||0} in stock · min ${x.min}`})),{nav:'store',stab:'stock'})}
  if(canMod('dispatch')){const s=G('dispatch','Dispatch');
    add(s,'Ready to dispatch – make the delivery note',readyJobs().map(x=>({no:x.d.gen.jobNo||x.d.order.oaNo,go:{nav:'dispatch',dp:'ready'},cust:x.d.gen.customerName,st:'Ready',age:pAge(x.d.ready.at),next:'Make the delivery note'})),{nav:'dispatch',dp:'ready'});
    add(s,'Dispatched – invoice pending',visJobs().map(j=>({id:j.id,d:norm(j.data)})).filter(x=>x.d.dispatch&&has(x.d.dispatch.dnNo)&&!(x.d.invoice&&has(x.d.invoice.invNo))).map(x=>({no:x.d.gen.jobNo||x.d.order.oaNo,go:{nav:'dispatch',dp:'inv'},cust:x.d.gen.customerName,st:'DN '+x.d.dispatch.dnNo,age:pAge(x.d.dispatch.date),next:'Make the tax invoice'})),{nav:'dispatch',dp:'inv'})}
  S.forEach(s=>s.n=s.groups.reduce((a,g)=>a+g.rows.length,0));return S.filter(s=>s.n)}
let pendCache=null;
pendCount=function(){try{pendCache=pendSections();return pendCache.reduce((a,s)=>a+s.n,0)}catch(e){console.error(e);return 0}};
function pendGo(g){const el=document.getElementById('penBox');if(el)el.remove();if(!g)return;
  if(g.open==='enq'){mod='sales';try{localStorage.setItem('lp-mod',mod)}catch(_){}openEnquiry(g.id);return}
  if(g.open==='job'){mod='production';try{localStorage.setItem('lp-mod',mod)}catch(_){}openJob(g.id);if(g.tab&&current){tab=g.tab;renderJob()}return}
  mod=g.nav;try{localStorage.setItem('lp-mod',mod)}catch(_){}if(g.stab){storeTab=g.stab;try{localStorage.setItem('lp-store-tab',storeTab)}catch(_){}}if(g.dp){dpTab=g.dp;try{localStorage.setItem('lp-dp-tab',dpTab)}catch(_){}}if(g.pv){prodView=g.pv;try{localStorage.setItem('lp-prod-view',prodView)}catch(_){}}
  current=null;view='home';renderHome();window.scrollTo(0,0)}
pendOpen=function(only){if(!me||view==='gate')return;const S=pendSections().filter(s=>!only||s.mod===only);const old=document.getElementById('penBox');if(old)old.remove();const GO=[];const gi=g=>{GO.push(g);return GO.length-1};
  const tbl=g=>`<div class="phscroll"><table class="phtbl"><thead><tr><th>No.</th><th>Customer / details</th><th>Status</th><th>Age</th><th>Next step</th></tr></thead><tbody>${g.rows.slice(0,PEND_MAX).map(r=>`<tr><td><button class="linkbtn" data-pgo="${gi(r.go)}">${esc(r.no||'—')}</button>${r.who?`<small class="blk">${esc(r.who)}</small>`:''}</td><td>${esc(r.cust||'')}</td><td>${esc(r.st||'')}</td><td class="m"${r.age>14?' style="color:var(--red);font-weight:700"':''}>${r.age==null?'':r.age+' day'+(r.age===1?'':'s')}</td><td>${esc(r.next||'')}</td></tr>`).join('')}</tbody></table></div>${g.rows.length>PEND_MAX?`<p class="hint">and ${g.rows.length-PEND_MAX} more${g.go?` – <button class="linkbtn" data-pgo="${gi(g.go)}">open the list</button>`:''}</p>`:''}`;
  const el=document.createElement('div');el.className='lpp';el.id='penBox';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Pending work');
  el.innerHTML=`<div class="lpp-box phbox"><div class="lpp-head"><div class="lpp-ttl"><b>${only?esc((S[0]||{label:'Module'}).label)+' – pending work':'Weekly reminder – pending work'}</b><small>Week of ${esc(weekKey().split('-').reverse().map((v,i)=>i<2?v.padStart(2,'0'):v).join('.'))}${S.length?' · '+S.map(s=>`${esc(s.label)} ${s.n}`).join(' · '):''}</small></div><div class="lpp-btns"><button class="primary" id="penClose" type="button">Done</button></div></div>
   <div class="phbody">${S.length?S.map(s=>`<h3 class="phh pmod">${esc(s.label)} <span class="pill Short">${s.n}</span></h3>${s.groups.map(g=>`<h4 class="pgrp">${esc(g.title)} (${g.rows.length})</h4>${tbl(g)}`).join('')}`).join(''):'<p class="hint">Nothing pending. Well done.</p>'}</div></div>`;
  document.body.appendChild(el);document.getElementById('penClose').onclick=()=>el.remove();
  el.addEventListener('click',ev=>{if(ev.target===el){el.remove();return}const b=ev.target.closest&&ev.target.closest('[data-pgo]');if(b)pendGo(GO[+b.dataset.pgo])})};
/* count on each module button */
renderHome=(f=>function(){const r=f.apply(this,arguments);try{if(me&&view==='home'){const S=pendCache||pendSections();const m={};S.forEach(s=>m[s.mod]=s.n);
  app.querySelectorAll('.modbar [data-mod]').forEach(b=>{const n=m[b.dataset.mod];if(n&&!b.querySelector('.pmc'))(b.querySelector('b')||b).insertAdjacentHTML('beforeend',` <span class="pill Short pmc" title="${n} pending" data-pmod="${esc(b.dataset.mod)}">${n}</span>`)})}}catch(e){console.error(e)}return r})(renderHome);
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('.pmc');if(t){e.preventDefault();e.stopPropagation();pendOpen(t.dataset.pmod)}},true);

