// How a room is reached. Two versions with one interface:
//   await open(kind,{code,not},{join(id),leave(id),host(id),data(id,text),lost()})
//   -> {id,host,code,pub,ids:Set,rtt, send(text,to), tell(word), close()}   or throws an Error whose message is the reason
// kind: quick (a public room with space), public (a new public room), private (a new room), join (by code).
// Ids and the host are given by the relay. Players never connect to each other, so nobody sees another player's address.
import{RELAY_URL}from'../config.js';
const LOCALHOST=['localhost','127.0.0.1'].includes(location.hostname),q=new URLSearchParams(location.search);
const TEST=LOCALHOST&&/^ws:\/\/127\.0\.0\.1:\d+$/.test(q.get('relay')||'')?q.get('relay'):'';
export const isLocal=LOCALHOST&&q.get('net')==='local';
const URL_=TEST||(/^wss:\/\/[a-z0-9.-]+$/.test(RELAY_URL)?RELAY_URL:'');
export const canPlay=isLocal||!!URL_;
export const VERSION=1,CODE='BCDFGHJKMNPQRTVWXY',MAX=8;
const ID=/^[A-Za-z0-9]{6,20}$/,ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const text=(n,abc)=>{
 let s='';const max=256-256%abc.length;
 while(s.length<n)for(const b of crypto.getRandomValues(new Uint8Array(n)))if(b<max&&s.length<n)s+=abc[b%abc.length];
 return s};
const REASON={4001:'version',4002:'not found',4003:'full',4004:'many',4008:'today',4009:'removed'};

function openRelay(kind,{code='',not=''},on){return new Promise((done,fail)=>{
 const ws=new WebSocket(`${URL_}/${kind}?v=${VERSION}&code=${code}&not=${not}`),ids=new Set();
 let me=null,asked=0,beat=0,shut=false;
 const late=setTimeout(()=>{shut=true;ws.close();fail(Error('offline'))},10000);
 const ping=()=>{if(ws.readyState===1){asked=performance.now();ws.send('ping')}};
 ws.onmessage=({data})=>{
  if(shut||typeof data!=='string'||data.length>2e6)return;
  if(data==='pong'){if(me&&asked){const r=Math.min(3000,performance.now()-asked);me.rtt=me.rtt?me.rtt*.6+r*.4:r;asked=0}return}
  const k=data[0],s=data.slice(1);
  if(k==='w'&&!me){
   let w;try{w=JSON.parse(s)}catch{return}
   if(!ID.test(w?.id)||!ID.test(w.host)||!/^[A-Z]{5}$/.test(w.code)||!Array.isArray(w.ids))return;
   clearTimeout(late);for(const i of w.ids.slice(0,MAX))if(ID.test(i))ids.add(i);
   me={id:w.id,host:w.host,code:w.code,pub:!!w.pub,ids,rtt:0,
    send(t,to){if(ws.readyState===1&&ws.bufferedAmount<200000)ws.send(to?'@'+to+' '+t:'*'+t)},
    tell(word){if(ws.readyState===1)ws.send('!'+word)},
    close(){shut=true;clearInterval(beat);ws.close(1000)}};
   beat=setInterval(ping,20000);ping();done(me);return}
  if(!me)return;
  if(k==='x'){over({code:+s});ws.close();return}
  if(k==='j'&&ID.test(s)&&ids.size<16){ids.add(s);on.join(s)}
  else if(k==='l'&&ids.delete(s))on.leave(s);
  else if(k==='h'&&(s===me.id||ids.has(s))){me.host=s;on.host(s)}
  else if(k==='b')for(const line of data.split('\n').slice(1,400)){
   if(shut)return;
   const i=line.indexOf(' '),from=line.slice(0,i);if(ids.has(from))on.data(from,line.slice(i+1))}};
 const over=async e=>{
  clearTimeout(late);clearInterval(beat);if(shut)return;shut=true;
  if(me)return on.lost(REASON[e.code]||'offline');
  if(REASON[e.code])return fail(Error(REASON[e.code]));
  // the relay answers but takes no sockets: most likely its free daily limit is used up
  const there=await fetch(URL_.replace(/^ws/,'http'),{mode:'no-cors',cache:'no-store',credentials:'omit'}).then(()=>true,()=>false);
  fail(Error(there?'today':'offline'))};
 ws.onclose=over})}

// The same rules between tabs of one browser, with no relay. For testing only.
async function openTabs(kind,{code='',not=''},on){
 if(kind==='quick'){
  for(let n=0;n<6;n++){const c='QB'+CODE[n]+'BB';if(c===not)continue;try{return await openTab('quick',c,on)}catch(e){if(e.message!=='full')throw e}}
  throw Error('full')}
 return openTab(kind,kind==='join'?code:text(5,CODE),on)}
async function openTab(kind,code,on){
 const ch=new BroadcastChannel('kb:'+code),id=text(12,ABC),at=Date.now()+Math.random(),all=new Map([[id,{at,away:0}]]),ids=new Set();
 let me=null,shut=false,buf=[];
 const post=(k,s,to)=>{if(!shut)ch.postMessage({f:id,k,s,to})};
 const first=()=>[...all].sort((a,b)=>a[1].away-b[1].away||a[1].at-b[1].at||(a[0]<b[0]?-1:1))[0][0];
 const elect=()=>{if(!me||all.has(me.host)&&!all.get(me.host).away)return;const h=first();if(h!==me.host){me.host=h;on.host(h)}};
 const leave=f=>{if(!all.delete(f))return;ids.delete(f);if(me)on.leave(f);elect()};
 const act=({f,k,s,to})=>{
  if(to&&to!==id)return;
  if(k==='in'||k==='ok'){if(k==='in')post('ok',{at,away:all.get(id).away,n:me?all.size:0,pub:me?.pub},f);if(!all.has(f)&&typeof s?.at==='number'){all.set(f,{at:s.at,away:s.away?1:0,n:s.n,pub:s.pub});ids.add(f);if(me)on.join(f)}}
  else if(k==='out')leave(f);
  else if(k==='d'&&ids.has(f))on.data(f,s);
  else if(k==='c'&&all.has(f)){if(s==='away'||s==='back'){all.get(f).away=s==='away'?1:0;elect()}else if(me&&s==='kick '+id&&f===me.host){shut=true;ch.close();on.lost('removed')}}};
 ch.onmessage=e=>{const m=e.data||{};if(shut||typeof m.f!=='string'||!ID.test(m.f)||m.f===id)return;if(!me&&m.k==='d')buf.push(m);else act(m)};
 const close=()=>{if(shut)return;post('out');shut=true;ch.close();removeEventListener('pagehide',close)};
 addEventListener('pagehide',close);
 post('in',{at});await new Promise(r=>setTimeout(r,350));
 const in_=[...all.values()].some(m=>m.n>0);
 if(kind==='join'&&!in_){close();throw Error('not found')}
 if(all.size>MAX){close();throw Error('full')}
 me={id,host:first(),code,pub:kind==='quick'||kind==='public'||[...all.values()].some(m=>m.pub),ids,rtt:1,send:(s,to)=>post('d',s,to),
  tell(w){if(w==='away'||w==='back')all.get(id).away=w==='away'?1:0;post('c',w);elect()},close};
 setTimeout(()=>{for(const m of buf)act(m);buf=[]});
 return me}

export const open=(kind,o,on)=>isLocal?openTabs(kind,o,on):URL_?openRelay(kind,o,on):Promise.reject(Error('unavailable'));
