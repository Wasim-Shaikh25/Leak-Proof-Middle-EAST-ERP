/* ---------- Analysis: separate Purchase and Store reports ---------- */
function anVS(n,L,dk,f){const v={};L.forEach(x=>{const k=mKey(x[dk]);if(k!=null)v[k]=(v[k]||0)+f(x)});return{n,v}}
function anPoRecvDate(p){const R=(p.receipts||[]).map(x=>x.date);const M=moves.filter(x=>x.poId===p.id&&x.type==='in').map(x=>x.date);return [...R,...M].filter(has).sort((a,b)=>(dmy2t(a)||0)-(dmy2t(b)||0)).pop()||''}
function anPur(W){const pr=perm().prices;const pv=p=>poTotals(p).total;
  const P=pos.filter(p=>poStatus(p)!=='Cancelled'&&inWin(p.date,W));const openP=pos.filter(p=>!['Received','Cancelled'].includes(poStatus(p)));
  const R=prList.filter(p=>inWin(p.date,W));const openR=prOpen();const oO=openR.filter(p=>p.type!=='stock').length,oS=openR.length-oO;
  const recd=pos.filter(p=>poStatus(p)==='Received'&&inWin(p.date,W)).map(p=>({p,m:anPoRecvDate(p)})).filter(x=>x.m);
  const lead=avg(recd.map(x=>days(x.p.date,x.m)).filter(x=>x!=null&&x>=0));
  const conv=[];R.forEach(r=>{const ps=[...new Set((r.items||[]).map(i=>prItemPo(i)).filter(Boolean))];ps.forEach(po=>{const d=days(r.date,po.date);if(d!=null&&d>=0)conv.push({r,po,d})})});const cAvg=avg(conv.map(x=>x.d));
  const rc=[];pos.forEach(p=>(p.receipts||[]).forEach(x=>{if(inWin(x.date,W))rc.push({p,x})}));
  const months=anMonths(W,[...P.map(p=>p.date),...R.map(p=>p.date)]);
  const poRow=p=>[lk('data-poopen',p.id,p.poNo),esc(p.date),esc(p.supplier&&p.supplier.name),esc(p.jobNo),esc(poStatus(p)),money(pv(p))];const PH=['PO','Date','Supplier','Job / OA','Status','Total'];
  const prRowA=p=>[lk('data-propen',p.id,p.prNo||'Draft'),p.type==='stock'?'For stock':'For order',esc(p.date),esc(p.reqBy||''),(p.items||[]).length,esc(p.by||''),esc(prStatus(p))];const RH=['PR No.','Type','Date','Required by','Items','Raised by','Status'];
  const drills={prs:{t:'Purchase requisitions raised',h:RH,r:R.map(prRowA)},propen:{t:'Open purchase requisitions',h:RH,r:openR.map(prRowA)},
    conv:{t:'PR → PO time',h:['PR No.','PR date','PO','PO date','Days'],r:conv.map(x=>[lk('data-propen',x.r.id,x.r.prNo),esc(x.r.date),lk('data-poopen',x.po.id,x.po.poNo),esc(x.po.date),x.d])},
    pos:{t:'Purchase orders raised',h:PH,r:P.map(poRow)},open:{t:'Open purchase orders',h:PH,r:openP.map(poRow)},
    lead:{t:'Supplier lead time',h:['PO','Supplier','PO date','Received','Days'],r:recd.map(x=>[lk('data-poopen',x.p.id,x.p.poNo),esc(x.p.supplier&&x.p.supplier.name),esc(x.p.date),esc(x.m),days(x.p.date,x.m)])},
    rcpt:{t:'Supplier DN / invoice received',h:['Date','PO','Supplier','DN / invoice no.','Files','Received by'],r:rc.map(({p,x})=>[esc(x.date),lk('data-poopen',p.id,p.poNo),esc(p.supplier&&p.supplier.name),esc(x.ref||''),(x.files||[]).length,esc(x.by||'')])}};
  const stC={};P.forEach(p=>{const s=poStatus(p);stC[s]=(stC[s]||0)+1});
  return{drills,
    tiles:[tile('PRs raised',R.length,R.filter(p=>p.type!=='stock').length+' for order · '+R.filter(p=>p.type==='stock').length+' for stock','prs'),tile('Open PRs',openR.length,oO+' for order · '+oS+' for stock','propen'),tile('PR → PO time',cAvg!=null?Math.round(cAvg)+' days':'—','average','conv'),
      tile('POs raised',P.length,pr?'AED '+fmK(P.reduce((a,p)=>a+pv(p),0)):'','pos'),tile('Open POs',openP.length,pr?'AED '+fmK(openP.reduce((a,p)=>a+pv(p),0)):'','open'),tile('Supplier lead time',lead!=null?Math.round(lead)+' days':'—','PO → goods received','lead'),tile('Supplier DN / invoice',rc.length,'receipts recorded','rcpt')],
    cards:[pr?card('Purchase order value by month',vBars(months,[anVS('PO value',P,'date',pv)],{money:true,label:'Monthly PO value'}),'AED incl. VAT'):card('Purchase orders by month',vBars(months,[anVS('POs',P,'date',()=>1)],{label:'Monthly POs'})),
      card('Requisitions by month',vBars(months,[anVS('PR for order',R.filter(p=>p.type!=='stock'),'date',()=>1),anVS('PR for stock item',R.filter(p=>p.type==='stock'),'date',()=>1)],{label:'Monthly PRs'})),
      card(pr?'Top suppliers by PO value':'Top suppliers by POs',hBars(topBy(P,p=>p.supplier&&p.supplier.name,pr?pv:()=>1).map(r=>({l:r.l,v:r.v,x:r.c+' PO'})),{money:pr})),
      card('Purchase orders by status',hBars(Object.keys(stC).map(k=>({l:k,v:stC[k]})).sort((a,b)=>b.v-a.v))),
      card('Requisitions by status',hBars((()=>{const c={};R.forEach(p=>{const s=prStatus(p);c[s]=(c[s]||0)+1});return Object.keys(c).map(k=>({l:k,v:c[k]})).sort((a,b)=>b.v-a.v)})()))],
    rows:{'Purchase orders':P.map(p=>[p.poNo,p.date,p.supplier&&p.supplier.name,p.jobNo,poStatus(p),pr?pv(p):'']),'Requisitions':R.map(p=>[p.prNo,p.type==='stock'?'For stock':'For order',p.date,p.reqBy||'',(p.items||[]).length,p.by||'',prStatus(p)]),'Supplier DN invoice':rc.map(({p,x})=>[x.date,p.poNo,p.supplier&&p.supplier.name,x.ref||'',(x.files||[]).length,x.by||''])},
    heads:{'Purchase orders':['PO No.','Date','Supplier','Job / OA','Status','Total'],'Requisitions':['PR No.','Type','Date','Required by','Items','Raised by','Status'],'Supplier DN invoice':['Date','PO No.','Supplier','DN / invoice no.','Files','Received by']}}}
function anSto(W){const pr=perm().prices;const itn=id=>{const x=stock.find(y=>y.id===id);return x?itemLabel(x):'(removed item)'};
  const ins=moves.filter(m=>m.type==='in'&&inWin(m.date,W)),rcv=ins.filter(m=>m.poId),iss=moves.filter(m=>m.type==='out'&&inWin(m.date,W));
  const low=stock.filter(s=>has(s.min)&&qnum(s.qty)<=qnum(s.min));const sval=stock.reduce((a,s)=>a+qnum(s.qty)*qnum(s.rate),0);
  let pn=[];try{pn=partsNeeded()}catch(_){}const wait=pn.filter(p=>p.left>0),short=pn.filter(p=>p.status==='Short'||p.status==='Not in stock list');
  const months=anMonths(W,[...ins.map(m=>m.date),...iss.map(m=>m.date)]);
  const mvR=m=>[esc(m.date),esc(itn(m.itemId)),qnum(m.qty),esc(m.ref||''),esc(m.jobNo||''),esc(m.note||'')];const MH=['Date','Item','Qty','Reference','Job','Note'];
  const pnR=p=>[lk('data-anjob',p.j.id,p.d.gen.jobNo||'Untitled'),esc(p.c.name),esc(p.c.moc),p.need,p.issued,esc(p.item?itemLabel(p.item):'—'),esc(p.status)];const NH=['Job','Part','MOC','Needed','Issued','Stock item','Status'];
  const drills={ins:{t:'Stock in',h:MH,r:ins.map(mvR)},rcv:{t:'Goods received against POs',h:MH,r:rcv.map(mvR)},iss:{t:'Issues to jobs',h:MH,r:iss.map(mvR)},
    items:{t:'Stock items',h:['Item code','Description','MOC','In stock','Rate','Value'],r:stock.map(x=>[esc(x.code),esc(x.desc),esc(x.moc),qnum(x.qty),pr?money(qnum(x.rate)):'',pr?money(qnum(x.qty)*qnum(x.rate)):''])},
    low:{t:'Low stock',h:['Item code','Description','MOC','In stock','Minimum'],r:low.map(x=>[esc(x.code),esc(x.desc),esc(x.moc),qnum(x.qty),esc(x.min)])},
    wait:{t:'Parts waiting for jobs',h:NH,r:wait.map(pnR)},short:{t:'Parts short or not in the stock list',h:NH,r:short.map(pnR)}};
  return{drills,
    tiles:[tile('Stock in',ins.length,ins.reduce((a,m)=>a+qnum(m.qty),0)+' units','ins'),tile('Goods receipts',rcv.length,'against POs','rcv'),tile('Issues to jobs',iss.length,iss.reduce((a,m)=>a+qnum(m.qty),0)+' units','iss'),
      tile('Stock items',stock.length,pr&&sval?'AED '+fmK(sval)+' at last rate':'','items'),tile('Low stock',low.length,'at or below minimum','low'),tile('Parts waiting',wait.length,'for jobs','wait'),tile('Short / not stocked',short.length,'parts','short')],
    cards:[card('Stock in / out by month',vBars(months,[anVS('Units in',ins,'date',m=>qnum(m.qty)),anVS('Units issued',iss,'date',m=>qnum(m.qty))],{label:'Monthly stock movements'})),
      card('Most issued stock items',hBars(topBy(iss,m=>{const s=stock.find(x=>x.id===m.itemId);return s?itemLabel(s):''},m=>qnum(m.qty)))),
      pr?card('Highest stock value',hBars(stock.map(s=>({l:itemLabel(s),v:qnum(s.qty)*qnum(s.rate)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v).slice(0,10),{money:true}),'AED at last rate'):card('Largest stock quantities',hBars(stock.map(s=>({l:itemLabel(s),v:qnum(s.qty)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v).slice(0,10))),
      card('Low stock',low.length?`<table class="rg st"><thead><tr><th>Item</th><th>In stock</th><th>Minimum</th></tr></thead><tbody>${low.map(s=>`<tr><td>${esc(itemLabel(s))}</td><td class="m">${qnum(s.qty)}</td><td class="m">${esc(s.min)}</td></tr>`).join('')}</tbody></table>`:'<p class="hint">Nothing is below its minimum level.</p>')],
    rows:{'Stock list':stock.map(x=>[x.code,x.desc,x.moc,qnum(x.qty),x.min||'',pr?qnum(x.rate):'',pr?qnum(x.qty)*qnum(x.rate):'']),'Stock movements':[...ins,...iss].sort((a,b)=>(dmy2t(a.date)||0)-(dmy2t(b.date)||0)).map(m=>[m.date,m.type==='in'?'In':'Out',itn(m.itemId),qnum(m.qty),m.ref||'',m.jobNo||'']),'Low stock':low.map(x=>[x.code,x.desc,x.moc,qnum(x.qty),x.min])},
    heads:{'Stock list':['Item code','Description','MOC','In stock','Minimum','Rate','Value'],'Stock movements':['Date','In / out','Item','Qty','Reference','Job'],'Low stock':['Item code','Description','MOC','In stock','Minimum']}}}
AN_TABS.splice(AN_TABS.findIndex(t=>t[0]==='store'),1,['purchase','Purchase',anPur],['store','Store',anSto]);
analyticsBody=(function(f){return function(){const h=f();if(typeof PBM!=='undefined'&&PBM&&typeof DESK!=='undefined'&&!DESK&&['purchase','store','dispatch'].includes(anTab))return h.replace('<div class="rgstats anstats">','<p class="hint" style="margin:0 0 10px">Purchase, Store and Dispatch figures come from the desktop app. Open the desktop app to see this report.</p><div class="rgstats anstats">');return h}})(analyticsBody);
