function b64bytes(b){const bin=atob(b);const by=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)by[i]=bin.charCodeAt(i);return by}
const xe=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
function shiftRef(ref,after,n){return ref.replace(/([A-Z]+)(\d+)/g,(m,c,r)=>+r>after?c+(+r+n):m)}
function buildJO(sheet,tables,d){const rows=scopeOf(d);const FIRST=15,LAST=41,cap=LAST-FIRST+1;const extra=Math.max(0,rows.length-cap);
  if(extra){const sdA=sheet.indexOf('<sheetData>'),sdB=sheet.indexOf('</sheetData>');let sd=sheet.slice(sdA,sdB);
    sd=sd.replace(/<row r="(\d+)"/g,(m,r)=>+r>LAST?`<row r="${+r+extra}"`:m).replace(/<c r="([A-Z]+)(\d+)"/g,(m,c,r)=>+r>LAST?`<c r="${c}${+r+extra}"`:m);
    const tplRow=(sd.match(new RegExp(`<row r="${LAST-1}"[^>]*>.*?</row>`))||[])[0];
    let add='';for(let k=1;k<=extra;k++){const R=LAST+k;add+=tplRow.replace(/<row r="\d+"/,`<row r="${R}"`).replace(/<c r="([A-Z]+)\d+"/g,`<c r="$1${R}"`)}
    const endLast=sd.indexOf('</row>',sd.indexOf(`<row r="${LAST}"`))+6;sd=sd.slice(0,endLast)+add+sd.slice(endLast);
    let tail=sheet.slice(sdB);tail=tail.replace(/(sqref|ref)="([^"]+)"/g,(m,a,v)=>`${a}="${shiftRef(v,LAST,extra)}"`);
    sheet=sheet.slice(0,sdA).replace(/<dimension ref="([^"]+)"/,(m,v)=>`<dimension ref="${shiftRef(v,LAST,extra)}"`)+sd+tail;
    for(const k in tables){tables[k]=tables[k].replace(/ref="([^"]+)"/g,(m,v)=>{if(v==='A14:I41')return `ref="A14:I${LAST+extra}"`;return `ref="${shiftRef(v,LAST,extra)}"`})}}
  function setCell(ref,val){if(!has(val))return;const re=new RegExp(`<c r="${ref}"([^>]*?)(/>|>[\\s\\S]*?</c>)`);const m=re.exec(sheet);if(!m)return;
    const st=(/ s="(\d+)"/.exec(m[1])||[])[0]||'';const num=/^-?\d+(\.\d+)?$/.test(String(val).trim());
    const x=num?`<c r="${ref}"${st}><v>${String(val).trim()}</v></c>`:`<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${xe(val)}</t></is></c>`;
    sheet=sheet.slice(0,m.index)+x+sheet.slice(m.index+m[0].length)}
  const g=d.gen,e=d.eqp;
  setCell('C8',g.jobNo);setCell('G8',e.tagNo);setCell('C9',g.sealReceivedDate);setCell('C11',e.sealMake);setCell('G11',e.sealTypeApi);setCell('C12',e.sealDrawingNo);
  setCell('G12',[e.shaftSize,e.sealSize].filter(has).join(' / '));
  rows.forEach((r,i)=>{const R=FIRST+i;let act=r.action||'';let rem=String(r.obs||'');
    const c=d.comps.filter(c=>c.kind==='part'&&has(c.name)&&inScope(c))[i];const first=String(c&&c.obs||'').split('\n').map(x=>x.trim()).filter(Boolean)[0]||'';
    rem=first.replace(/\.$/,'')||r.findings||'';if(/lapp/i.test(act)){act='Reuse';rem=rem?rem+' – Lapping':'Lapping'}
    setCell('A'+R,String(i+1));setCell('B'+R,r.desc);setCell('C'+R,r.posNo);setCell('D'+R,r.moc);setCell('E'+R,r.qty);setCell('F'+R,act);setCell('I'+R,rem)});
  return{sheet,tables}}
async function exportJO(btn){if(!current)return;if(!window.JSZip){toast('Excel export could not load. Check your connection and reload.');return}
  const label=btn.textContent;btn.disabled=true;btn.textContent='Building…';
  try{if(dirty)await flush();const d=clone(current.data);const z=await JSZip.loadAsync(b64bytes(JO_TPL));
    const sp='xl/worksheets/sheet1.xml';const tables={};z.forEach((path)=>{if(/^xl\/tables\/table\d+\.xml$/.test(path))tables[path]=null});
    for(const k in tables)tables[k]=await z.file(k).async('string');
    const r=buildJO(await z.file(sp).async('string'),tables,d);z.file(sp,r.sheet);for(const k in r.tables)z.file(k,r.tables[k]);
    const blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const name=((has(d.gen.jobNo)?d.gen.jobNo.trim():'JO').replace(/[\\/:*?"<>|]+/g,'-'))+'.xlsx';
    const c=window.claude;let dl=null;try{dl=c&&c.use?await c.use('downloads'):null}catch(_){}
    if(dl){try{await lpSave(dl,{filename:name,data:blob});toast('JO sheet saved')}catch(e){const k=e&&e.code;if(k!=='declined')toast(k==='rate_limited'?'A save is already open. Try again in a moment.':'The JO sheet could not be saved here.')}}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
  }catch(e){console.error(e);toast('JO sheet export failed. Try again.')}
  btn.disabled=false;btn.textContent=label}


