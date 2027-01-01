// node dev/relay.test.js <folder that has wrangler in node_modules>   runs relay/ for real on this machine and talks to it
const{spawn}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert');
const tools=path.resolve(process.argv[2]||'.'),ORIGIN='http://127.0.0.1:9911',PORT=9912;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kb-relay-'));
for(const f of['worker.js','wrangler.jsonc'])fs.copyFileSync(path.join(__dirname,'../relay',f),path.join(dir,f));
const w=spawn(process.execPath,[path.join(tools,'node_modules/wrangler/bin/wrangler.js'),'dev','--ip','127.0.0.1','--port',''+PORT,'--var','ALLOWED_ORIGIN:'+ORIGIN],
 {cwd:dir,env:{...process.env,WRANGLER_SEND_METRICS:'false',CI:'1',NO_PROXY:'127.0.0.1,localhost'},detached:true});
let log='';w.stdout.on('data',d=>log+=d);w.stderr.on('data',d=>log+=d);
const stop=()=>{try{process.kill(-w.pid)}catch{}fs.rmSync(dir,{recursive:true,force:true})};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),http='http://127.0.0.1:'+PORT,until=async(n,f,ms=5000)=>{for(const t=Date.now();Date.now()-t<ms;await wait(25)){const v=await f();if(v)return v}throw Error('timed out: '+n)};
function join(p,origin=ORIGIN,v=1){return new Promise(done=>{
 const s=new WebSocket(`ws://127.0.0.1:${PORT}/${p}${p.includes('?')?'&':'?'}v=${v}`,{headers:{origin}});
 const c={s,log:[],lines:[],w:null,code:null,gone:null,host:null,send:t=>s.send(t)};
 s.onmessage=({data:d})=>{c.log.push(d);if(d[0]==='w'){c.w=JSON.parse(d.slice(1));c.host=c.w.host;done(c)}if(d[0]==='h')c.host=d.slice(1);if(d[0]==='x')c.gone=+d.slice(1);if(d[0]==='b')c.lines.push(...d.split('\n').slice(1))};
 s.onclose=e=>{c.gone??=e.code;c.shut=Date.now();done(c)};s.onerror=()=>{}})}
const ok=n=>console.log('ok  '+n);
(async()=>{
 await until('wrangler',()=>fetch(http).then(()=>true,()=>false),60000);
 // who may come in
 const up={Upgrade:'websocket',Connection:'Upgrade','Sec-WebSocket-Key':'dGhlIHNhbXBsZSBub25jZQ==','Sec-WebSocket-Version':'13'};
 assert.equal((await fetch(http+'/quick')).status,403);assert.equal((await fetch(http+'/quick',{headers:{origin:ORIGIN}})).status,426);
 assert.equal((await fetch(http+'/quick',{method:'POST',headers:{origin:ORIGIN}})).status,405);
 for(const o of['https://evil.example',ORIGIN+'.evil.example','null',''])assert.equal((await join('quick',o)).w,null,o);
 assert.equal((await join('quick',ORIGIN,2)).gone,4001);assert.equal((await join('join?code=BBBBB')).gone,4002);assert.equal((await join('join?code=../..')).gone,4002);ok('origin, version and code checks');
 // private room
 const a=await join('private'),b=await join('join?code='+a.w.code),c=await join('join?code='+a.w.code);
 assert.match(a.w.code,/^[BCDFGHJKMNPQRTVWXY]{5}$/);assert.equal(a.w.host,a.w.id);assert.equal(b.w.host,a.w.id);assert.equal(c.w.ids.length,2);
 await until('join notes',()=>a.log.includes('j'+b.w.id)&&a.log.includes('j'+c.w.id));ok('private room');
 // one broadcast holds everybody, each line stamped with the true sender
 a.send('*one');b.send('*two');b.send('*'+c.w.id+' fake');
 await until('merged',()=>c.lines.length===3);assert.deepEqual(c.lines,[a.w.id+' one',b.w.id+' two',b.w.id+' '+c.w.id+' fake']);
 assert(c.log.filter(x=>x[0]==='b').length<=2);assert(!a.lines.some(l=>l.startsWith(a.w.id)));
 a.send('@'+b.w.id+' psst');await until('direct',()=>b.lines.some(l=>l.endsWith('psst')));await wait(150);assert(!c.lines.some(l=>l.endsWith('psst')));ok('merging, stamps and private frames');
 b.send('!kick '+a.w.id);b.send('!busy');await wait(150);assert.equal(a.gone,null);
 // host
 a.send('!away');await until('host moves',()=>c.host===b.w.id&&a.host===b.w.id);a.send('!back');await wait(100);assert.equal(c.host,b.w.id);
 b.s.close();await until('next host',()=>c.host===a.w.id);await until('leave note',()=>c.log.includes('l'+b.w.id));ok('host hands over and leaves');
 const k=await join('join?code='+a.w.code);a.send('!kick '+k.w.id);await until('kick',()=>k.gone===4009);ok('host can remove a player');
 // hostile frames
 for(const[bad,code]of[['*'+'x'.repeat(70000),4007],['*a\nh'+c.w.id,4007],['zzz',4007],['@ x',4007],[new Uint8Array(10),4007]]){
  const h=await join('join?code='+a.w.code);h.send(bad);await until('closed '+code,()=>h.gone===code)}
 const f=await join('join?code='+a.w.code);for(let i=0;i<400;i++)f.send('*spam');await until('flood',()=>f.gone===4005);
 a.send('*still here');await until('others fine',()=>c.lines.some(l=>l.endsWith('still here')));ok('bad frames and floods are cut off');
 // public rooms fill up, then the next one opens. One address gets ten seats
 a.s.close();c.s.close();await wait(200);
 const q=[];for(let i=0;i<9;i++)q.push(await join('quick'));
 assert.equal(new Set(q.slice(0,8).map(x=>x.w.code)).size,1);assert.notEqual(q[8].w.code,q[0].w.code);
 assert.equal((await join('join?code='+q[0].w.code)).gone,4003);
 const ten=await join('quick');assert(ten.w);assert.equal((await join('quick')).gone,4004);ok('eight a room, ten an address');
 // sleep: with nothing said for a while the object is put away and must wake up knowing everything
 for(const x of q)x.lines.length=0;
 await wait(13000);q[1].send('*awake');await until('after sleep',()=>q[2].lines.some(l=>l===q[1].w.id+' awake'));
 q[0].s.close();await until('host after sleep',()=>q[3].host===q[1].w.id);q[2].send('ping');await until('pong',()=>q[2].log.includes('pong'));ok('works after hibernation');
 // somebody silent in a busy room is dropped
 const t=setInterval(()=>{for(const i of[1,2,3])q[i].send('*tick')},400);
 await until('silent ones out',()=>q[4].gone===4006&&q[5].gone===4006,14000);clearInterval(t);assert.equal(q[1].gone,null);ok('silent players dropped');
 console.log('all good');
})().catch(e=>{console.log('FAILED',e.message,'\n'+log.slice(-1500));process.exitCode=1}).finally(()=>{stop();process.exit()});
