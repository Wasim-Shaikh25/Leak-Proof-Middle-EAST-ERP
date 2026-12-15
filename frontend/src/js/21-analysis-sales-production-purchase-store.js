/* ---------- Analysis: Sales · Production · Purchase · Store · Dispatch ---------- */
let anTab='sales',anRange='12m',anFrom='',anTo='',anBr='',anEng='';try{anBr=localStorage.getItem('lp-an-br')||'';anEng=localStorage.getItem('lp-an-eng')||''}catch(_){}
const anKey=v=>String(v||'').trim().toLowerCase();
function enqPass(e){if(!anBr&&!anEng)return true;if(!e)return false;return(!anBr||anKey(enqBranch(e))===anBr)&&(!anEng||anKey(enqEng(e))===anEng)}
function jobPass(d){if(!anBr&&!anEng)return true;const e=d&&d.enq&&d.enq.id?enqById(d.enq.id):null;return enqPass(e||(d&&d.enq?{branch:d.enq.branch,engineer:d.enq.engineer}:null))}
try{const t=localStorage.getItem('lp-an-tab');if(t)anTab=t;const r=localStorage.getItem('lp-an-range');if(r)anRange=r}catch(_){}
const AN_RANGES=[['month','This month'],['3m','Last 3 months'],['12m','Last 12 months'],['year','This year'],['all','All time'],['custom','Custom']];
function anWindow(){const n=new Date(),y=n.getFullYear(),m=n.getMonth();const D=(a,b,c)=>new Date(a,b,c).getTime();
  if(anRange==='month')return[D(y,m,1),D(y,m+1,1)-1];if(anRange==='3m')return[D(y,m-2,1),D(y,m+1,1)-1];if(anRange==='12m')return[D(y,m-11,1),D(y,m+1,1)-1];if(anRange==='year')return[D(y,0,1),D(y+1,0,1)-1];
  if(anRange==='custom'){const f=dmy2t(anFrom),t=dmy2t(anTo);return[f??-Infinity,t!=null?t+864e5-1:Infinity]}return[-Infinity,Infinity]}
const inWin=(s,W)=>{const t=typeof s==='number'?s:dmy2t(s);return t!=null&&t>=W[0]&&t<=W[1]};
function anMonths(W,dates){let a=W[0],b=W[1];if(!isFinite(a)||!isFinite(b)){const ts=dates.map(x=>typeof x==='number'?x:dmy2t(x)).filter(x=>x!=null);if(!ts.length)return[];if(!isFinite(a))a=Math.min(...ts);if(!isFinite(b))b=Math.max(...ts,Date.now())}
  const out=[];let d=new Date(a);d=new Date(d.getFullYear(),d.getMonth(),1);const e=new Date(b);while(d<=e&&out.length<60){out.push({k:d.getFullYear()*100+d.getMonth(),l:d.toLocaleString('en-GB',{month:'short'})+' '+String(d.getFullYear()).slice(2)});d=new Date(d.getFullYear(),d.getMonth()+1,1)}return out}
const mKey=s=>{const t=typeof s==='number'?s:dmy2t(s);if(t==null)return null;const d=new Date(t);return d.getFullYear()*100+d.getMonth()};
const days=(a,b)=>{const x=typeof a==='number'?a:dmy2t(a),y=typeof b==='number'?b:dmy2t(b);return x!=null&&y!=null?Math.round((y-x)/864e5):null};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const fmK=v=>v>=1e6?(v/1e6).toFixed(v>=1e7?0:1)+'M':v>=1e3?(v/1e3).toFixed(v>=1e4?0:1)+'k':String(Math.round(v));
const pctS=(a,b)=>b?Math.round(a/b*100)+'%':'—';
/* ---- charts (SVG, hover tooltips) ---- */
function vBars(months,series,opts){opts=opts||{};if(!months.length)return '<p class="hint">No data in this period.</p>';const W=640,H=230,L=44,T=12,B=28,ph=H-T-B,pw=W-L-8;
  if(!series.some(s=>months.some(m=>(s.v[m.k]||0)>0)))return '<p class="hint">Nothing recorded in this period.</p>';const mx=Math.max(1,...series.flatMap(s=>months.map(m=>s.v[m.k]||0)));const nice=opts.money?(()=>{const p=Math.pow(10,Math.floor(Math.log10(mx)));const f=mx/p;return(f<=1?1:f<=2?2:f<=5?5:10)*p})():Math.max(4,Math.ceil(mx/4)*4);
  const gw=pw/months.length,bw=Math.max(3,Math.min(22,(gw-6)/series.length-2));let g='';
  for(let i=0;i<=4;i++){const y=T+ph-ph*i/4;g+=`<line x1="${L}" x2="${W-8}" y1="${y}" y2="${y}" class="vg"/><text x="${L-6}" y="${y+4}" class="vt" text-anchor="end">${opts.money?fmK(nice*i/4):nice*i/4}</text>`}
  months.forEach((m,i)=>{const x0=L+gw*i+(gw-bw*series.length-2*(series.length-1))/2;series.forEach((s,j)=>{const v=s.v[m.k]||0;const h=ph*v/nice;const x=x0+j*(bw+2),y=T+ph-h;
      if(h>0)g+=`<path d="M${x},${T+ph} V${y+Math.min(4,h)} Q${x},${y} ${x+Math.min(4,bw/2)},${y} H${x+bw-Math.min(4,bw/2)} Q${x+bw},${y} ${x+bw},${y+Math.min(4,h)} V${T+ph} Z" fill="var(--s${j+1})"/>`;
      g+=`<rect x="${x-1}" y="${T}" width="${bw+2}" height="${ph}" fill="transparent" data-tip="${esc(m.l+' · '+s.n+': '+(opts.money?'AED '+fm(v):v))}"/>`});
    if(i%Math.ceil(months.length/12)===0)g+=`<text x="${L+gw*i+gw/2}" y="${H-8}" class="vt" text-anchor="middle">${esc(m.l)}</text>`});
  const leg=series.length>1?`<div class="vleg">${series.map((s,j)=>`<span><i style="background:var(--s${j+1})"></i>${esc(s.n)}</span>`).join('')}</div>`:'';
  return `${leg}<div class="vscroll"><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="${esc(opts.label||'Chart')}">${g}</svg></div>`}
function hBars(rows,opts){opts=opts||{};if(!rows.length)return '<p class="hint">No data in this period.</p>';const mx=Math.max(1,...rows.map(r=>r.v));
  return `<div class="hbars">${rows.map(r=>`<div class="hb" data-tip="${esc(r.l+': '+(opts.money?'AED '+fm(r.v):r.v)+(r.x?' · '+r.x:''))}"><span class="hl" title="${esc(r.l)}">${esc(r.l)}</span><span class="ht">${r.v>0?`<i style="width:${Math.max(1.5,r.v/mx*100)}%"></i>`:''}</span><b>${opts.money?fmK(r.v):r.v}</b></div>`).join('')}</div>`}
let anDrill='';
const tile=(l,v,sub,dk)=>dk?`<button class="antile${anDrill===dk?' on':''}" data-andrill="${dk}" aria-pressed="${anDrill===dk}"><span>${l}</span><b>${v}</b>${sub?`<small>${sub}</small>`:''}</button>`:`<div><span>${l}</span><b>${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
const lk=(attr,id,txt)=>`<button class="linkbtn" ${attr}="${esc(id)}">${esc(txt||'—')}</button>`;
const money=v=>perm().prices?fm(v||0):'';
function drillHtml(D){const x=D&&D[anDrill];if(!x)return '';const R=x.r.slice(0,300);
  return `<section class="ancard drill" id="anDrillBox"><div class="drh"><h3>${esc(x.t)} <small>(${x.r.length})</small></h3><button class="ghost" data-andrill="${anDrill}">Close</button></div>${x.r.length?`<div class="scroll"><table class="rg st"><thead><tr>${x.h.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${R.map(row=>`<tr>${row.map(c=>`<td>${c==null?'':c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${x.r.length>300?'<p class="hint">Showing the first 300. Use “Download analysis (Excel)” for all.</p>':''}`:'<p class="hint">Nothing in this list for the selected period.</p>'}</section>`}
const card=(t,body,sub)=>`<section class="ancard"><h3>${t}</h3>${sub?`<p class="hint">${sub}</p>`:''}${body}</section>`;
function topBy(list,key,val,n){const m=new Map();list.forEach(x=>{const k=key(x);if(!has(k))return;const c=ckey(k);const o=m.get(c)||{l:String(k).trim(),v:0,c:0};o.v+=val(x);o.c++;m.set(c,o)});return [...m.values()].sort((a,b)=>b.v-a.v).slice(0,n||8)}
/* ---- data per area ---- */
function anSales(W){const EL=enqList.filter(enqPass);const E=EL.filter(e=>inWin(e.date,W));const Q=quoteList.filter(q=>has(q.quoteNo)&&inWin(q.date,W)&&enqPass(enqById(q.enqId)));const O=oaList.filter(o=>inWin(o.oaDate,W)&&enqPass(enqById(o.enqId)));
  const qv=q=>{const e=enqById(q.enqId);return e?quoTotals(q,e).total:0};const ov=o=>qnum(o.value);
  const quotedEnq=EL.filter(e=>{const q=quoteFor(e.id);return q&&has(q.quoteNo)&&inWin(q.date,W)});const won=quotedEnq.filter(e=>oaList.some(o=>o.enqId===e.id)).length;
  const tq=avg(EL.map(e=>{const q=quoteFor(e.id);return q&&has(q.quoteNo)&&inWin(q.date,W)?days(e.date,q.date):null}).filter(x=>x!=null&&x>=0));
  const tp=avg(O.map(o=>{const q=quoteList.find(x=>x.enqId===o.enqId);return q?days(q.date,o.recvDate||o.oaDate):null}).filter(x=>x!=null&&x>=0));
  const lines=E.flatMap(e=>e.lines||[]);const months=anMonths(W,[...E.map(e=>e.date),...Q.map(q=>q.date),...O.map(o=>o.oaDate)]);
  const S=(n,list,dk)=>{const v={};list.forEach(x=>{const k=mKey(x[dk]);if(k!=null)v[k]=(v[k]||0)+1});return{n,v}};
  const vS=(n,list,dk,f)=>{const v={};list.forEach(x=>{const k=mKey(x[dk]);if(k!=null)v[k]=(v[k]||0)+f(x)});return{n,v}};
  const src=['verbal','email','portal'].map(k=>({l:SRC[k],v:E.filter(e=>e.source===k).length})).filter(r=>r.v);
  const P=perm().prices;const VL=visitList.filter(v=>!anEng||anKey(v.visitedBy)===anEng);
  const grp=(keyF)=>{const m=new Map();const g=k=>{if(!m.has(anKey(k)))m.set(anKey(k),{l:k,enq:0,quoted:0,orders:0,qv:0,ov:0});return m.get(anKey(k))};
    E.forEach(e=>g(keyF(e)).enq++);Q.forEach(q=>{const e=enqById(q.enqId);const r=g(keyF(e));r.quoted++;r.qv+=qv(q)});O.forEach(o=>{const e=enqById(o.enqId);const r=g(keyF(e));r.orders++;r.ov+=ov(o)});
    return [...m.values()].sort((a,b)=>(P?b.ov-a.ov:0)||b.enq-a.enq||a.l.localeCompare(b.l))};
  const byBr=grp(enqBranch),byEng=grp(enqEng);
  const perfTbl=(rows,attr,label)=>rows.length?`<div class="scroll"><table class="rg st"><thead><tr><th>${label}</th><th>Enquiries</th><th>Quoted</th>${P?'<th>Quoted value</th>':''}<th>Orders</th>${P?'<th>Order value</th>':''}<th>Win rate</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.l===NOTSET?`<i>${NOTSET}</i>`:`<button class="linkbtn" ${attr}="${esc(anKey(r.l))}" title="Show only ${esc(r.l)}">${esc(r.l)}</button>`}</td><td class="m">${r.enq}</td><td class="m">${r.quoted}</td>${P?`<td class="m">${fm(r.qv)}</td>`:''}<td class="m">${r.orders}</td>${P?`<td class="m">${fm(r.ov)}</td>`:''}<td class="m">${pctS(r.orders,r.quoted)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No enquiries in this period.</p>';
  const eRow=e=>[lk('data-enqopen',e.id,e.enqNo),esc(e.date),esc(enqBranch(e)),esc(enqEng(e)),esc(SRC[e.source]||''),esc(e.customer.name),(e.lines||[]).length,esc(enqStatus(e))];
  const drills={enq:{t:'Enquiries',h:['Enquiry','Date','Branch','Sales engineer','Source','Customer','Lines','Status'],r:E.map(eRow)},
    quotes:{t:'Quotations',h:['Quotation','Date','Enquiry','Customer','Value incl. VAT'],r:Q.map(q=>{const e=enqById(q.enqId)||{customer:{}};return[lk('data-quoopen',q.enqId,q.quoteNo+' '+(q.rev||'')),esc(q.date),esc(e.enqNo||''),esc(e.customer.name||''),money(qv(q))]})},
    orders:{t:'Orders (OA)',h:['OA No.','OA date','PO / LOI','Customer','Enquiry','Value'],r:O.map(o=>[lk('data-oaopen',o.id,o.oaNo),esc(o.oaDate),esc(o.type+' '+o.poNo),esc(o.customer),esc(o.enqNo),money(ov(o))])},
    win:{t:'Quoted enquiries – won or open',h:['Enquiry','Customer','Quotation','Result'],r:quotedEnq.map(e=>{const q=quoteFor(e.id);const o=oaList.find(x=>x.enqId===e.id);return[lk('data-enqopen',e.id,e.enqNo),esc(e.customer.name),esc(q.quoteNo),o?'<span class="pill OK">Won · '+esc(o.oaNo)+'</span>':'<span class="pill In">Open</span>']})},
    e2q:{t:'Enquiry → quotation time',h:['Enquiry','Customer','Enquiry date','Quotation date','Days'],r:EL.filter(e=>{const q=quoteFor(e.id);return q&&has(q.quoteNo)&&inWin(q.date,W)}).map(e=>{const q=quoteFor(e.id);return[lk('data-enqopen',e.id,e.enqNo),esc(e.customer.name),esc(e.date),esc(q.date),days(e.date,q.date)??'']})},
    q2p:{t:'Quotation → PO time',h:['OA No.','Customer','Quotation date','PO received','Days'],r:O.map(o=>{const q=quoteList.find(x=>x.enqId===o.enqId);return[lk('data-oaopen',o.id,o.oaNo),esc(o.customer),esc(q?q.date:''),esc(o.recvDate||o.oaDate),q?days(q.date,o.recvDate||o.oaDate)??'':'']})},
    visits:{t:'Visit reports',h:['Visit No.','Date','Customer','Purpose','Next action'],r:VL.filter(v=>inWin(v.date,W)).map(v=>[lk('data-visopen',v.id,v.vrNo),esc(v.date),esc(v.customer),esc(v.purpose),esc(v.nextAction)])}};
  return{drills,tiles:[tile('Enquiries',E.length,`${lines.filter(l=>l.type==='repair').length} repair · ${lines.filter(l=>l.type!=='repair').length} new lines`,'enq'),tile('Quotations',Q.length,P?'AED '+fmK(Q.reduce((a,q)=>a+qv(q),0)):'','quotes'),tile('Orders (OA)',O.length,P?'AED '+fmK(O.reduce((a,o)=>a+ov(o),0)):'','orders'),tile('Win rate',pctS(won,quotedEnq.length),`${won} of ${quotedEnq.length} quoted enquiries`,'win'),tile('Enquiry → quote',tq!=null?Math.round(tq)+' days':'—','average','e2q'),tile('Quote → PO',tp!=null?Math.round(tp)+' days':'—','average','q2p'),tile('Visits',VL.filter(v=>inWin(v.date,W)).length,anEng?'':'','visits')],
    cards:[card('Enquiries, quotations and orders by month',vBars(months,[S('Enquiries',E,'date'),S('Quotations',Q,'date'),S('Orders (OA)',O,'oaDate')],{label:'Monthly counts'})),
      P?card('Quoted and ordered value by month',vBars(months,[vS('Quoted value',Q,'date',qv),vS('Order value',O,'oaDate',ov)],{money:true,label:'Monthly value'}),'AED incl. VAT'):'',
      P?card('Top customers by order value',hBars(topBy(O,o=>o.customer,ov).map(r=>({l:r.l,v:r.v,x:r.c+' OA'})),{money:true})):card('Top customers by enquiries',hBars(topBy(E,e=>e.customer.name,()=>1))),
      card('By branch',perfTbl(byBr,'data-anbr','Branch'),P?'values AED incl. VAT · tap a branch to filter':'tap a branch to filter'),
      card('By sales engineer',perfTbl(byEng,'data-aneng','Sales engineer'),P?'values AED incl. VAT · tap a name to filter':'tap a name to filter'),
      card('Enquiries by branch',hBars(topBy(E,enqBranch,()=>1))),card('Enquiries by sales engineer',hBars(topBy(E,enqEng,()=>1))),
      card('Enquiries by source',hBars(src)),
      card('Open enquiries waiting for a quotation',(()=>{const L=EL.filter(e=>{const q=quoteFor(e.id);return !(q&&has(q.quoteNo))}).map(e=>({e,age:days(e.date,Date.now())})).sort((a,b)=>(b.age||0)-(a.age||0)).slice(0,10);
        return L.length?`<table class="rg st"><thead><tr><th>Enquiry</th><th>Customer</th><th>Date</th><th>Age</th></tr></thead><tbody>${L.map(x=>`<tr><td><button class="linkbtn" data-enqopen="${esc(x.e.id)}">${esc(x.e.enqNo)}</button></td><td>${esc(x.e.customer.name)}</td><td>${esc(x.e.date)}</td><td class="m">${x.age??''} d</td></tr>`).join('')}</tbody></table>`:'<p class="hint">None – every enquiry has a quotation.</p>'})())],
    rows:{Enquiries:E.map(e=>[e.enqNo,e.date,enqBranch(e),enqEng(e),SRC[e.source]||'',e.customer.name,(e.lines||[]).length,enqStatus(e)]),Orders:O.map(o=>{const e=enqById(o.enqId);return[o.oaNo,o.oaDate,enqBranch(e),enqEng(e),o.type+' '+o.poNo,o.customer,o.enqNo,P?qnum(o.value):'']}),
      'By branch':byBr.map(r=>[r.l,r.enq,r.quoted,P?r.qv:'',r.orders,P?r.ov:'',pctS(r.orders,r.quoted)]),'By engineer':byEng.map(r=>[r.l,r.enq,r.quoted,P?r.qv:'',r.orders,P?r.ov:'',pctS(r.orders,r.quoted)])},
    heads:{Enquiries:['Enquiry No.','Date','Branch','Sales engineer','Source','Customer','Lines','Status'],Orders:['OA No.','OA Date','Branch','Sales engineer','PO / LOI','Customer','Enquiry','Value'],'By branch':['Branch','Enquiries','Quoted','Quoted Value','Orders','Order Value','Win rate'],'By engineer':['Sales engineer','Enquiries','Quoted','Quoted Value','Orders','Order Value','Win rate']}}}
function anProd(W){const J=visJobs().filter(isProdJob).map(j=>({id:j.id,d:norm(j.data)})).filter(x=>jobPass(x.d));const cf=(d,k)=>d.confirm&&d.confirm[k]&&d.confirm[k].at?d.confirm[k]:null;
  const ins=J.filter(x=>cf(x.d,'insp')&&inWin(cf(x.d,'insp').date,W)),cmp=J.filter(x=>cf(x.d,'done')&&inWin(cf(x.d,'done').date,W)),tst=J.filter(x=>cf(x.d,'test')&&inWin(cf(x.d,'test').date,W)),rdy=J.filter(x=>x.d.ready&&inWin(x.d.ready.date,W));
  const tat=avg(rdy.map(x=>days(x.d.order&&x.d.order.date,x.d.ready.date)).filter(v=>v!=null&&v>=0));
  const withDue=rdy.filter(x=>x.d.plan&&dmy2t(x.d.plan.due)!=null);const ontime=withDue.filter(x=>dmy2t(x.d.ready.date)<=dmy2t(x.d.plan.due)).length;
  const open=J.filter(x=>!x.d.ready&&!x.d.dispatch&&!x.d.invoice);const now=Date.now();const overdue=open.filter(x=>x.d.plan&&dmy2t(x.d.plan.due)!=null&&dmy2t(x.d.plan.due)<now);
  const stage=[['Awaiting inspection',x=>!cf(x.d,'insp')],['Inspected – in repair',x=>cf(x.d,'insp')&&!cf(x.d,'done')],['Completion report done',x=>cf(x.d,'done')&&!cf(x.d,'test')],['Tested – to dispatch',x=>cf(x.d,'test')]].map(([l,f])=>({l,v:open.filter(f).length}));
  const months=anMonths(W,[...ins.map(x=>cf(x.d,'insp').date),...rdy.map(x=>x.d.ready.date)]);const S=(n,L,g)=>{const v={};L.forEach(x=>{const k=mKey(g(x));if(k!=null)v[k]=(v[k]||0)+1});return{n,v}};
  const newP=ins.flatMap(x=>newParts(x.d).map(c=>({c})));
  const stg=x=>!cf(x.d,'insp')?'Awaiting inspection':!cf(x.d,'done')?'Inspected – in repair':!cf(x.d,'test')?'Completion report done':'Tested – to dispatch';
  const jl=x=>lk('data-anjob',x.id,x.d.gen.jobNo||'Untitled');
  const drills={open:{t:'Open repair jobs',h:['JO','OA','Customer','Tag','Stage','Due'],r:open.map(x=>[jl(x),esc(x.d.order.oaNo||''),esc(x.d.gen.customerName),esc(x.d.eqp.tagNo),esc(stg(x)),esc(x.d.plan?x.d.plan.due:'')])},
    insp:{t:'Inspections confirmed',h:['JO','Customer','Tag','Inspected on','By'],r:ins.map(x=>[jl(x),esc(x.d.gen.customerName),esc(x.d.eqp.tagNo),esc(cf(x.d,'insp').date),esc(memberName(cf(x.d,'insp').by))])},
    tested:{t:'Seal tests confirmed',h:['JO','Customer','Tag','Tested on','By'],r:tst.map(x=>[jl(x),esc(x.d.gen.customerName),esc(x.d.eqp.tagNo),esc(cf(x.d,'test').date),esc(memberName(cf(x.d,'test').by))])},
    ready:{t:'Ready for dispatch',h:['JO','OA','Customer','Ready on','DN'],r:rdy.map(x=>[jl(x),esc(x.d.order.oaNo||''),esc(x.d.gen.customerName),esc(x.d.ready.date),esc(x.d.dispatch?x.d.dispatch.dnNo:'')])},
    tat:{t:'Turnaround (PO received → ready)',h:['JO','OA','PO received','Ready','Days'],r:rdy.map(x=>[jl(x),esc(x.d.order.oaNo||''),esc(x.d.order.date||''),esc(x.d.ready.date),days(x.d.order&&x.d.order.date,x.d.ready.date)??''])},
    ontime:{t:'On-time delivery',h:['JO','OA','Due','Ready','Result'],r:withDue.map(x=>{const ok=dmy2t(x.d.ready.date)<=dmy2t(x.d.plan.due);return[jl(x),esc(x.d.order.oaNo||''),esc(x.d.plan.due),esc(x.d.ready.date),ok?'<span class="pill OK">On time</span>':'<span class="pill Short">Late '+days(x.d.plan.due,x.d.ready.date)+' d</span>']})},
    overdue:{t:'Overdue jobs',h:['JO','OA','Customer','Due','Days late','Stage'],r:overdue.map(x=>[lk('data-openplan',x.id,x.d.gen.jobNo||'Untitled'),esc(x.d.order.oaNo||''),esc(x.d.gen.customerName),esc(x.d.plan.due),days(x.d.plan.due,now),esc(stg(x))])}};
  return{drills,tiles:[tile('Open repair jobs',open.length,`${open.filter(x=>hasOrder(x.d)).length} with customer PO`,'open'),tile('Inspected',ins.length,'confirmed in period','insp'),tile('Tested',tst.length,'confirmed in period','tested'),tile('Ready for dispatch',rdy.length,'in period','ready'),tile('Turnaround',tat!=null?Math.round(tat)+' days':'—','PO received → ready','tat'),tile('On time',pctS(ontime,withDue.length),`${ontime} of ${withDue.length} with a due date`,'ontime'),tile('Overdue now',overdue.length,'past delivery due','overdue')],
    cards:[card('Jobs inspected, tested and ready by month',vBars(months,[S('Inspected',ins,x=>cf(x.d,'insp').date),S('Tested',tst,x=>cf(x.d,'test').date),S('Ready',rdy,x=>x.d.ready.date)],{label:'Monthly production'})),
      card('Open jobs by stage',hBars(stage)),
      card('Most replaced parts',hBars(topBy(newP,x=>x.c.name,()=>1)),'Parts marked “New” in inspections confirmed in this period'),
      card('Jobs per customer',hBars(topBy(ins,x=>x.d.gen.customerName,()=>1)),'Inspections confirmed in this period'),
      card('Overdue jobs',overdue.length?`<table class="rg st"><thead><tr><th>JO</th><th>OA</th><th>Customer</th><th>Due</th><th>Late</th></tr></thead><tbody>${overdue.map(x=>`<tr><td><button class="linkbtn" data-openplan="${esc(x.id)}">${esc(x.d.gen.jobNo||'Untitled')}</button></td><td>${esc(x.d.order.oaNo||'')}</td><td>${esc(x.d.gen.customerName)}</td><td>${esc(x.d.plan.due)}</td><td class="m">${days(x.d.plan.due,now)} d</td></tr>`).join('')}</tbody></table>`:'<p class="hint">No overdue jobs.</p>')],
    rows:{Jobs:J.map(x=>[x.d.gen.jobNo,x.d.order.oaNo||'',x.d.gen.customerName,x.d.eqp.tagNo,(cf(x.d,'insp')||{}).date||'',(cf(x.d,'done')||{}).date||'',(cf(x.d,'test')||{}).date||'',x.d.ready?x.d.ready.date:'',x.d.plan?x.d.plan.due:''])},
    heads:{Jobs:['JO No.','OA No.','Customer','Tag No.','Inspected','Completion report','Tested','Ready','Due']}}}
function anStore(W){const P=pos.filter(p=>poStatus(p)!=='Cancelled'&&inWin(p.date,W));const pv=p=>poTotals(p).total;const openP=pos.filter(p=>!['Received','Cancelled'].includes(poStatus(p)));
  const rcv=moves.filter(m=>m.type==='in'&&m.poId&&inWin(m.date,W)),iss=moves.filter(m=>m.type==='out'&&inWin(m.date,W));const low=stock.filter(s=>has(s.min)&&qnum(s.qty)<=qnum(s.min));
  const sval=stock.reduce((a,s)=>a+qnum(s.qty)*qnum(s.rate),0);const months=anMonths(W,[...P.map(p=>p.date),...iss.map(m=>m.date)]);const pr=perm().prices;
  const vS=(n,L,dk,f)=>{const v={};L.forEach(x=>{const k=mKey(x[dk]);if(k!=null)v[k]=(v[k]||0)+f(x)});return{n,v}};
  const lead=avg(pos.filter(p=>poStatus(p)==='Received'&&inWin(p.date,W)).map(p=>{const m=moves.filter(x=>x.poId===p.id&&x.type==='in').map(x=>x.date).sort((a,b)=>(dmy2t(a)||0)-(dmy2t(b)||0)).pop();return m?days(p.date,m):null}).filter(x=>x!=null&&x>=0));
  const poRow=p=>[lk('data-poopen',p.id,p.poNo),esc(p.date),esc(p.supplier&&p.supplier.name),esc(p.jobNo),esc(poStatus(p)),money(pv(p))];const itn=id=>{const x=stock.find(y=>y.id===id);return x?itemLabel(x):'(removed item)'};
  const drills={pos:{t:'Purchase orders raised',h:['PO','Date','Supplier','Job / OA','Status','Total'],r:P.map(poRow)},open:{t:'Open purchase orders',h:['PO','Date','Supplier','Job / OA','Status','Total'],r:openP.map(poRow)},
    lead:{t:'Supplier lead time',h:['PO','Supplier','PO date','Received','Days'],r:pos.filter(p=>poStatus(p)==='Received'&&inWin(p.date,W)).map(p=>{const m=moves.filter(x=>x.poId===p.id&&x.type==='in').map(x=>x.date).sort((a,b)=>(dmy2t(a)||0)-(dmy2t(b)||0)).pop();return[lk('data-poopen',p.id,p.poNo),esc(p.supplier&&p.supplier.name),esc(p.date),esc(m||''),m?days(p.date,m):'']})},
    rcv:{t:'Goods received against POs',h:['Date','Item','Qty','Reference','Job'],r:rcv.map(m=>[esc(m.date),esc(itn(m.itemId)),qnum(m.qty),esc(m.ref),esc(m.jobNo)])},
    iss:{t:'Issues to jobs',h:['Date','Item','Qty','Job','Note'],r:iss.map(m=>[esc(m.date),esc(itn(m.itemId)),qnum(m.qty),esc(m.jobNo),esc(m.note)])},
    items:{t:'Stock items',h:['Item code','Description','MOC','In stock','Rate','Value'],r:stock.map(x=>[esc(x.code),esc(x.desc),esc(x.moc),qnum(x.qty),money(qnum(x.rate)),money(qnum(x.qty)*qnum(x.rate))])},
    low:{t:'Low stock',h:['Item code','Description','MOC','In stock','Minimum'],r:low.map(x=>[esc(x.code),esc(x.desc),esc(x.moc),qnum(x.qty),esc(x.min)])}};
  return{drills,tiles:[tile('POs raised',P.length,pr?'AED '+fmK(P.reduce((a,p)=>a+pv(p),0)):'','pos'),tile('Open POs',openP.length,pr?'AED '+fmK(openP.reduce((a,p)=>a+pv(p),0)):'','open'),tile('Supplier lead time',lead!=null?Math.round(lead)+' days':'—','PO → goods received','lead'),tile('Goods receipts',rcv.length,'against POs','rcv'),tile('Issues to jobs',iss.length,iss.reduce((a,m)=>a+qnum(m.qty),0)+' units','iss'),tile('Stock items',stock.length,pr&&sval?'AED '+fmK(sval)+' at last rate':'','items'),tile('Low stock',low.length,'at or below minimum','low')],
    cards:[pr?card('Purchase order value by month',vBars(months,[vS('PO value',P,'date',pv)],{money:true,label:'Monthly PO value'}),'AED incl. VAT'):card('Purchase orders by month',vBars(months,[vS('POs',P,'date',()=>1)],{label:'Monthly POs'})),
      card(pr?'Top suppliers by PO value':'Top suppliers by POs',hBars(topBy(P,p=>p.supplier&&p.supplier.name,pr?pv:()=>1).map(r=>({l:r.l,v:r.v,x:r.c+' PO'})),{money:pr})),
      card('Most issued stock items',hBars(topBy(iss,m=>{const s=stock.find(x=>x.id===m.itemId);return s?itemLabel(s):''},m=>qnum(m.qty)))),
      card('Issues to jobs by month',vBars(months,[vS('Units issued',iss,'date',m=>qnum(m.qty))],{label:'Monthly issues'})),
      card('Low stock',low.length?`<table class="rg st"><thead><tr><th>Item</th><th>In stock</th><th>Minimum</th></tr></thead><tbody>${low.map(s=>`<tr><td>${esc(itemLabel(s))}</td><td class="m">${qnum(s.qty)}</td><td class="m">${esc(s.min)}</td></tr>`).join('')}</tbody></table>`:'<p class="hint">Nothing is below its minimum level.</p>')],
    rows:{'Purchase orders':P.map(p=>[p.poNo,p.date,p.supplier&&p.supplier.name,p.jobNo,poStatus(p),pr?pv(p):''])},heads:{'Purchase orders':['PO No.','Date','Supplier','Job / OA','Status','Total']}}}
function anDisp(W){const D=dns.filter(n=>inWin(n.date,W)),V=invoices.filter(v=>inWin(v.date,W));const vt=v=>dpTotals(v.items,v);const pr=perm().prices;
  const notInv=dns.filter(n=>!invoices.some(v=>v.dnId===n.id));const waiting=readyJobs();
  const r2d=avg(D.flatMap(n=>(n.jobIds||[]).map(id=>{const j=jobs.find(x=>x.id===id);const d=j&&norm(j.data);return d&&d.ready?days(d.ready.date,n.date):null})).filter(x=>x!=null&&x>=0));
  const d2i=avg(V.map(v=>v.dnDate?days(v.dnDate,v.date):null).filter(x=>x!=null&&x>=0));
  const months=anMonths(W,[...D.map(n=>n.date),...V.map(v=>v.date)]);const vS=(n,L,dk,f)=>{const v={};L.forEach(x=>{const k=mKey(x[dk]);if(k!=null)v[k]=(v[k]||0)+f(x)});return{n,v}};
  const dnRow=n=>[lk('data-dnopen',n.id,n.dnNo),esc(n.date),esc(n.buyer.name),esc(n.orderNo),esc((invoices.find(v=>v.dnId===n.id)||{}).invNo||'')];const ivRow=v=>{const t=vt(v);return[lk('data-invopen',v.id,v.invNo),esc(v.date),esc(v.buyer.name),esc(v.dnNo),money(t.tax),money(t.vat),money(t.total)]};
  const drills={dns:{t:'Delivery notes',h:['DN','Date','Customer','Customer PO','Invoice'],r:D.map(dnRow)},inv:{t:'Invoices',h:['Invoice','Date','Customer','DN','Taxable','VAT','Total'],r:V.map(ivRow)},invval:{t:'Invoiced value',h:['Invoice','Date','Customer','DN','Taxable','VAT','Total'],r:V.map(ivRow)},
    notinv:{t:'Delivery notes not invoiced',h:['DN','Date','Customer','Customer PO','Invoice'],r:notInv.map(dnRow)},waiting:{t:'Waiting to dispatch',h:['Job','Type','Customer','OA / PO','Ready since'],r:waiting.map(x=>[esc(jobLabel(x.d)),isSupply(x.d)?'New supply':'Repair',esc(x.d.gen.customerName),esc([x.d.order.oaNo,x.d.order.no].filter(has).join(' · ')),esc(x.d.ready.date)])},
    r2d:{t:'Ready → delivery note time',h:['DN','Job','Ready','DN date','Days'],r:D.flatMap(n=>(n.jobIds||[]).map(id=>{const j=jobs.find(x=>x.id===id);const d=j&&norm(j.data);return d&&d.ready?[lk('data-dnopen',n.id,n.dnNo),esc(jobLabel(d)),esc(d.ready.date),esc(n.date),days(d.ready.date,n.date)??'']:null}).filter(Boolean))},
    d2i:{t:'DN → invoice time',h:['Invoice','DN','DN date','Invoice date','Days'],r:V.filter(v=>v.dnDate).map(v=>[lk('data-invopen',v.id,v.invNo),esc(v.dnNo),esc(v.dnDate),esc(v.date),days(v.dnDate,v.date)??''])}};
  return{drills,tiles:[tile('Delivery notes',D.length,`${D.filter(n=>!has(n.orderNo)).length} without PO / LOI`,'dns'),tile('Invoices',V.length,'','inv'),tile('Invoiced',pr?'AED '+fmK(V.reduce((a,v)=>a+vt(v).total,0)):'—',pr?'VAT AED '+fmK(V.reduce((a,v)=>a+vt(v).vat,0)):'','invval'),tile('DNs not invoiced',notInv.length,'all time','notinv'),tile('Waiting to dispatch',waiting.length,'marked ready','waiting'),tile('Ready → DN',r2d!=null?Math.round(r2d)+' days':'—','average','r2d'),tile('DN → invoice',d2i!=null?Math.round(d2i)+' days':'—','average','d2i')],
    cards:[pr?card('Invoiced value by month',vBars(months,[vS('Taxable value',V,'date',v=>vt(v).tax),vS('VAT',V,'date',v=>vt(v).vat)],{money:true,label:'Monthly invoiced value'}),'AED'):'',
      card('Delivery notes and invoices by month',vBars(months,[vS('Delivery notes',D,'date',()=>1),vS('Invoices',V,'date',()=>1)],{label:'Monthly counts'})),
      card(pr?'Top customers by invoiced value':'Top customers by delivery notes',pr?hBars(topBy(V,v=>v.buyer.name,v=>vt(v).total).map(r=>({l:r.l,v:r.v,x:r.c+' invoice'+(r.c===1?'':'s')})),{money:true}):hBars(topBy(D,n=>n.buyer.name,()=>1))),
      card('Delivery notes not yet invoiced',notInv.length?`<table class="rg st"><thead><tr><th>DN</th><th>Date</th><th>Customer</th><th>Age</th></tr></thead><tbody>${notInv.slice(0,12).map(n=>`<tr><td><button class="linkbtn" data-dnopen="${esc(n.id)}">${esc(n.dnNo)}</button></td><td>${esc(n.date)}</td><td>${esc(n.buyer.name)}</td><td class="m">${days(n.date,Date.now())??''} d</td></tr>`).join('')}</tbody></table>`:'<p class="hint">Every delivery note is invoiced.</p>')],
    rows:{Invoices:V.map(v=>{const t=vt(v);return[v.invNo,v.date,v.buyer.name,v.dnNo,v.orderNo,pr?t.tax:'',pr?t.vat:'',pr?t.total:'']}),'Delivery notes':D.map(n=>[n.dnNo,n.date,n.buyer.name,n.orderNo,invoices.find(v=>v.dnId===n.id)?.invNo||''])},
    heads:{Invoices:['Invoice No.','Date','Customer','DN No.','Customer PO','Taxable','VAT','Total'],'Delivery notes':['DN No.','Date','Customer','Customer PO','Invoice']}}}
const AN_TABS=[['sales','Sales',anSales],['production','Production',anProd],['store','Purchase & Store',anStore],['dispatch','Dispatch',anDisp]];
function anBrEngHtml(){if(!['sales','production'].includes(anTab))return (anBr||anEng)?`<span class="hint">Branch / engineer filter applies to Sales and Production.</span>`:'';
  const O=(list,sel)=>list.map(v=>`<option value="${esc(anKey(v))}"${anKey(v)===sel?' selected':''}>${esc(v)}</option>`).join('');
  return `<select id="anBr" aria-label="Branch"><option value="">All branches</option>${O([...branchList(),NOTSET],anBr)}</select><select id="anEng" aria-label="Sales engineer"><option value="">All sales engineers</option>${O([...engineerList(),NOTSET],anEng)}</select>${anBr||anEng?'<button class="mini" id="anBrClear">Clear</button>':''}`}
function analyticsBody(){const W=anWindow();const T=AN_TABS.find(t=>t[0]===anTab)||AN_TABS[0];let R;try{R=T[2](W)}catch(e){console.error(e);R={tiles:[],cards:['<div class="empty"><p>Could not build this analysis.</p></div>'],rows:{},heads:{}}}
  return `<div class="home-head"><h1>Analysis</h1>${perm().exports?'<button class="ghost" id="anXlsx">Download analysis (Excel)</button>':''}</div>
  <div class="anfilters"><div class="seg" role="tablist">${AN_RANGES.map(([k,l])=>`<button role="tab" data-anrange="${k}" aria-selected="${anRange===k}">${l}</button>`).join('')}</div>${anRange==='custom'?`<input id="anFrom" placeholder="From dd.mm.yyyy" value="${esc(anFrom)}"><input id="anTo" placeholder="To dd.mm.yyyy" value="${esc(anTo)}"><button class="mini" id="anApply">Apply</button>`:''}${anBrEngHtml()}</div>
  <div class="htabs" role="tablist">${AN_TABS.map(([k,l])=>`<button role="tab" data-antab="${k}" aria-selected="${anTab===k}">${l}</button>`).join('')}</div>
  <div class="rgstats anstats">${R.tiles.join('')}</div>${drillHtml(R.drills)}<div class="angrid viz">${R.cards.join('')}</div><div id="vizTip" class="viztip" hidden></div>`}
async function anXlsx(){const W=anWindow();const sheets=[];const rl=(AN_RANGES.find(r=>r[0]===anRange)||[])[1]||'';
  for(const [k,l,f] of AN_TABS){if(!allowedMods().includes(k)&&!perm().admin)continue;let R;try{R=f(W)}catch(_){continue}
    Object.keys(R.rows).forEach(n=>{const h=R.heads[n];sheets.push({name:(l+' – '+n).replace(/[\\/?*\[\]:]/g,'').slice(0,31),xml:rgSheet({title:(l+' – '+n).toUpperCase(),sub:`Leak-Proof Pumps & Seals ME · ${rl}${anRange==='custom'?' '+anFrom+' – '+anTo:''} · ${today()}`,cols:h.map(x=>({h:x,w:Math.max(12,x.length+4),type:/Value|Total|Taxable|VAT/.test(x)?'m':'t'})),rows:R.rows[n],keyCols:new Set([0]),totals:true,freezeCols:1})})})}
  if(!sheets.length){toast('Nothing to export.');return}await saveFile(`Analysis ${stamp8()}.xlsx`,await xlsxBook(sheets))}
function analyticsClick(t){
  if(t.dataset.andrill){anDrill=anDrill===t.dataset.andrill?'':t.dataset.andrill;renderHome();if(anDrill){const b=document.getElementById('anDrillBox');b&&b.scrollIntoView({block:'nearest',behavior:'smooth'})}return true}
  if(t.dataset.anjob){openJob(t.dataset.anjob);return true}
  if(t.dataset.antab){anDrill='';anTab=t.dataset.antab;try{localStorage.setItem('lp-an-tab',anTab)}catch(_){}renderHome();return true}
  if(t.dataset.anrange){anRange=t.dataset.anrange;try{localStorage.setItem('lp-an-range',anRange)}catch(_){}renderHome();return true}
  if(t.dataset.anbr!=null&&t.dataset.anbr!==undefined&&t.hasAttribute('data-anbr')){anBr=t.dataset.anbr;anSaveF();renderHome();return true}
  if(t.hasAttribute('data-aneng')){anEng=t.dataset.aneng;anSaveF();renderHome();return true}
  if(t.id==='anBrClear'){anBr='';anEng='';anSaveF();renderHome();return true}
  if(t.id==='anApply'){anFrom=document.getElementById('anFrom').value.trim();anTo=document.getElementById('anTo').value.trim();renderHome();return true}
  if(t.id==='anXlsx'){(async()=>{t.disabled=true;try{await anXlsx()}catch(e){console.error(e);toast('Could not build the file.')}t.disabled=false})();return true}
  return false}
app.addEventListener('mouseover',ev=>{const el=ev.target.closest&&ev.target.closest('[data-tip]');const tip=document.getElementById('vizTip');if(!tip)return;if(!el){tip.hidden=true;return}tip.textContent=el.dataset.tip;tip.hidden=false});
app.addEventListener('mousemove',ev=>{const tip=document.getElementById('vizTip');if(!tip||tip.hidden)return;const x=Math.min(window.innerWidth-tip.offsetWidth-8,ev.clientX+14);tip.style.left=x+'px';tip.style.top=(ev.clientY+14)+'px'});

function anSaveF(){try{localStorage.setItem('lp-an-br',anBr);localStorage.setItem('lp-an-eng',anEng)}catch(_){}anDrill=''}
document.addEventListener('change',e=>{const t=e.target;if(!t||!['anBr','anEng'].includes(t.id))return;if(t.id==='anBr')anBr=t.value;else anEng=t.value;anSaveF();renderHome()});
