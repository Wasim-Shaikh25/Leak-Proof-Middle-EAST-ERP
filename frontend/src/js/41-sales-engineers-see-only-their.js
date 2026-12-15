/* ---------- Sales engineers see only their own enquiries + weekly pending reminder ---------- */
let enqAll=[],oaAll=[],quoteAll=[],ownEnqIds=null;
const ENQ_PEND=['Enquiry','Inspected','Quoted','Part ordered'];
function ownOnly(){return !!me&&!isAdminU()&&!mgrOf('sales')&&!((me.access||{}).allEnq)}
const isMyEnq=e=>!!me&&!!e&&(ckey(e.engineer)===ckey(me.name)||e.createdBy===me.id);
function salesScope(){if(!enqList.__f)enqAll=enqList;else for(const e of enqList){const i=enqAll.findIndex(x=>x.id===e.id);if(i<0)enqAll.push(e);else enqAll[i]=e}
  if(!oaList.__f)oaAll=oaList;else for(const o of oaList){const i=oaAll.findIndex(x=>x.id===o.id);if(i<0)oaAll.push(o);else oaAll[i]=o}
  if(!quoteList.__f)quoteAll=quoteList;else for(const q of quoteList){const i=quoteAll.findIndex(x=>x.id===q.id);if(i<0)quoteAll.push(q);else quoteAll[i]=q}
  if(!ownOnly()){ownEnqIds=null;if(enqList.__f){enqList=enqAll;oaList=oaAll;quoteList=quoteAll}return}
  ownEnqIds=new Set(enqAll.filter(isMyEnq).map(e=>e.id));
  const mk=a=>{a.__f=true;return a};enqList=mk(enqAll.filter(e=>ownEnqIds.has(e.id)));oaList=mk(oaAll.filter(o=>ownEnqIds.has(o.enqId)));quoteList=mk(quoteAll.filter(q=>ownEnqIds.has(q.enqId)))}
canSee=(f=>function(j){if(ownOnly()){const d=j.data||{};if(d.enq&&d.enq.id){if(!ownEnqIds)salesScope();return !!ownEnqIds&&ownEnqIds.has(d.enq.id)||d.createdBy===(me&&me.id)}}return f(j)})(canSee);
storeLocalLoad=(f=>function(){const r=f.apply(this,arguments);try{salesScope()}catch(_){}return r})(storeLocalLoad);
onStore=(f=>function(){try{salesScope()}catch(_){}return f.apply(this,arguments)})(onStore);
/* ---- weekly reminder ---- */
function enqAgeDays(e){const t=dmy2t(e.date)||e.createdAt||Date.now();return Math.max(0,Math.floor((Date.now()-t)/864e5))}
function enqNext(e,st){const q=quoteFor(e.id);if(st==='Quoted')return `Follow up for the PO / LOI${q&&has(q.quoteNo)?' on '+q.quoteNo:''}`;if(st==='Part ordered')return 'Follow up for the remaining lines';if(st==='Inspected')return 'Price the repair and send the quotation';return 'Prepare and send the quotation'}
function pendFor(all){const L=(all?enqAll:enqAll.filter(e=>ckey(e.engineer)===ckey(me&&me.name)||(ownOnly()&&e.createdBy===me.id)));
  return L.map(e=>({e,st:enqStatus(e)})).filter(x=>ENQ_PEND.includes(x.st)).map(x=>Object.assign(x,{age:enqAgeDays(x.e)})).sort((a,b)=>b.age-a.age)}
const seesAllPend=()=>!!me&&(isAdminU()||mgrOf('sales'));
function weekKey(){const d=new Date();const day=(d.getDay()+6)%7;const m=new Date(d.getFullYear(),d.getMonth(),d.getDate()-day);return `${m.getFullYear()}-${m.getMonth()+1}-${m.getDate()}`}
function pendRows(L,eng){return `<div class="phscroll"><table class="phtbl"><thead><tr><th>Enquiry No.</th>${eng?'<th>Sales engineer</th>':''}<th>Customer</th><th>Status</th><th>Age</th><th>Next step</th></tr></thead><tbody>${L.map(x=>`<tr><td><button class="linkbtn" data-penopen="${esc(x.e.id)}">${esc(x.e.enqNo)}</button><small class="blk">${esc(x.e.date||'')}</small></td>${eng?`<td>${esc(x.e.engineer||'Not set')}</td>`:''}<td>${esc(x.e.customer.name)}</td><td><span class="pill ${esc(pillCls(x.st))}">${esc(x.st)}</span></td><td class="m"${x.age>14?' style="color:var(--red);font-weight:700"':''}>${x.age} day${x.age===1?'':'s'}</td><td>${esc(enqNext(x.e,x.st))}</td></tr>`).join('')}</tbody></table></div>`}
function pendOpen(){const mine=pendFor(false),all=seesAllPend()?pendFor(true):null;const old=document.getElementById('penBox');if(old)old.remove();
  const byEng={};(all||[]).forEach(x=>{const k=x.e.engineer||'Not set';(byEng[k]=byEng[k]||[]).push(x)});
  const sum=all?`<div class="phsum">${Object.keys(byEng).sort().map(k=>`<span>${esc(k)}: <b>${byEng[k].length}</b></span>`).join('')}</div>`:'';
  const el=document.createElement('div');el.className='lpp';el.id='penBox';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Pending enquiries');
  el.innerHTML=`<div class="lpp-box phbox"><div class="lpp-head"><div class="lpp-ttl"><b>Weekly reminder – pending enquiries</b><small>Week of ${esc(weekKey().split('-').reverse().map((v,i)=>i<2?v.padStart(2,'0'):v).join('.'))} · enquiries not yet ordered</small></div><div class="lpp-btns"><button class="primary" id="penClose" type="button">Done</button></div></div>
   <div class="phbody">${mine.length||!all?`<h3 class="phh">Your enquiries (${mine.length})</h3>${mine.length?pendRows(mine,false):'<p class="hint">Nothing pending. Well done.</p>'}`:''}
   ${all?`<h3 class="phh">All sales engineers (${all.length})</h3>${sum}${all.length?pendRows(all,true):'<p class="hint">No pending enquiries.</p>'}`:''}</div></div>`;
  document.body.appendChild(el);document.getElementById('penClose').onclick=()=>el.remove();el.addEventListener('click',ev=>{if(ev.target===el)el.remove();const b=ev.target.closest&&ev.target.closest('[data-penopen]');if(b){el.remove();mod='sales';try{localStorage.setItem('lp-mod',mod)}catch(_){}openEnquiry(b.dataset.penopen)}})}
function pendCount(){if(!me||!perm().modules||perm().modules.sales===false)return 0;return (seesAllPend()?pendFor(true):pendFor(false)).length}
renderHome=(f=>function(){try{salesScope()}catch(_){}const r=f.apply(this,arguments);try{if(!me||view!=='home')return r;const n=pendCount();
  const bar=app.querySelector('.acct');if(bar&&n&&!document.getElementById('penBtn'))bar.querySelector('span').insertAdjacentHTML('afterend',`<button class="ghost" id="penBtn" type="button">Pending work <span class="pill Short">${n}</span></button>`);
  const k='lp-wk-'+me.id;let seen='';try{seen=localStorage.getItem(k)||''}catch(_){}
  if(n&&seen!==weekKey()&&!document.getElementById('penBox'))setTimeout(()=>{if(!me||view!=='home')return;try{localStorage.setItem(k,weekKey())}catch(_){}pendOpen()},400)}catch(e){console.error(e)}return r})(renderHome);
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('#penBtn');if(t){e.preventDefault();pendOpen()}},true);

