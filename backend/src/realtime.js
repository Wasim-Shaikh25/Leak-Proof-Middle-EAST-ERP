/* Server-Sent Events: every signed-in browser gets every change as {c: collection, op: 'put'|'del', id, data}. */
const clients=new Set();
export function eventsHandler(req,res){
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
  res.write('retry: 3000\n\n');const c={res,memberId:req.me.id};clients.add(c);
  const hb=setInterval(()=>res.write(': ping\n\n'),25000);
  req.on('close',()=>{clearInterval(hb);clients.delete(c)})}
export function broadcast(msg){const line=`data: ${JSON.stringify(msg)}\n\n`;for(const c of clients){try{c.res.write(line)}catch(_){}}}
/* close the streams of a member who was switched off or deleted */
export function dropMember(id){for(const c of clients)if(c.memberId===id){try{c.res.end()}catch(_){}clients.delete(c)}}
