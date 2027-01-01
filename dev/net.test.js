// node dev/net.test.js [real]   several tabs in one browser play together over a BroadcastChannel (?net=local).
// Without "real" the other modules are replaced by tiny stand ins, so only the protocol is under test.
const run=require('./run.js'),real=process.argv.includes('real'),assert=require('assert');
const SKIP=real?'':'&skip=input,world,fx,audio,player,vehicles,weapons,monkes,bots,chaos,ui,locker';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(name,f,ms=15000)=>{const t=Date.now();let last;while(Date.now()-t<ms){last=await f();if(last)return last;await wait(120)}throw Error('timed out: '+name)};
let steps=0;const ok=n=>{steps++;console.log('ok  '+n)};

async function stubs(p){if(!real)await p.evaluate(()=>{
 G.bots={fill(n){
  const have=[...G.players.values()].filter(x=>x.bot);
  for(const b of have.splice(n))this.remove(b.id);
  for(let i=0;have.length<n&&i<8;i++){const id='bot'+i;if(G.players.has(id))continue;
   const b=window.mk({id,name:'Bot',bot:true});b.p.set(i*3-10,0,5);G.players.set(id,b);have.push(b);G.local('join',{id})}},
  remove(id){if(G.players.has(id)){G.local('gone',{id});G.players.delete(id)}}};
 return import('/js/core.js').then(m=>{window.mk=m.makePlayer})})}

run({url:'?net=local'+SKIP,w:220,h:130},async(A,er,{context,base})=>{
 const tab=async n=>{
  const p=await context.newPage();
  p.on('pageerror',e=>er.push(n+' page: '+e.message));
  p.on('console',m=>['error','warning'].includes(m.type())&&!/fonts|ERR_|GL Driver|GPU stall|preload/.test(m.text())&&er.push(n+': '+m.text().slice(0,300)));
  await p.goto(base+'?net=local'+SKIP);await p.waitForFunction(()=>window.G&&G.ready,null,{timeout:90000});await stubs(p);return p};
 A.on('console',m=>m.type()==='warning'&&/schema/.test(m.text())&&er.push('A: '+m.text()));
 await stubs(A);
 const see=p=>p.evaluate(()=>({me:G.me,host:G.isHost,on:G.online,st:G.net.status,hostId:G.net.hostId,mode:G.mode,time:G.time,code:G.net.code,
  pl:[...G.players.values()].map(x=>({id:x.id,bot:x.bot,owner:x.owner,name:x.name,hp:x.hp,alive:x.alive,score:x.score,splats:x.splats,x:x.p.x,z:x.p.z,move:x.move,grab:x.grab&&x.grab.toArray()}))}));
 const humans=s=>s.pl.filter(x=>!x.bot).length,me=s=>s.pl.find(x=>x.id===s.me);

 // private room
 const hosted=A.evaluate(()=>G.net.host(false));
 await until('host is on',async()=>(await see(A)).on);assert.equal(await hosted,true);
 let a=await see(A);assert.match(a.code,/^[BCDFGHJKMNPQRTVWXY]{5}$/);assert(a.host);ok('room made '+a.code);
 const B=await tab('B');
 assert.equal(await B.evaluate(c=>G.net.join(c),a.code),true);
 await until('A and B see each other',async()=>humans(await see(A))===2&&humans(await see(B))===2);
 let b=await see(B);assert(!b.host);assert.equal(b.hostId,a.me);ok('second player joined');
 await until('players alive',async()=>{const s=await see(B);return s.pl.every(x=>x.alive)||real&&s.pl.filter(x=>x.alive).length>5});
 await until('eight seats',async()=>(await see(A)).pl.length===8&&(await see(B)).pl.length===8);
 b=await see(B);assert(b.pl.filter(x=>x.bot).every(x=>x.owner===a.me));
 const clock=Math.abs((await see(A)).time-(await see(B)).time);assert(clock<1.5,'clock '+clock);ok('bots, seats and clock agree');

 // movement and the animation fields
 const park=(p,x,z,more)=>p.evaluate(([x,z,more])=>{const s=G.self();clearInterval(window.hold);const f=()=>{s.p.set(x,0,z);s.v.set(0,0,0);if(more)Object.assign(s,{move:'climb',grabHand:'left',grab:G.V(x,2,z-1)})};f();window.hold=setInterval(f,10)},[x,z,more]);
 await park(A,2,0,true);await park(B,2,6);
 await until('B sees A move',async()=>{const x=(await see(B)).pl.find(x=>x.id===a.me);return Math.abs(x.x-2)<.2&&Math.abs(x.z)<.2&&(real||x.move==='climb'&&x.grab&&x.grab[2]===-1)});
 await until('A sees B move',async()=>{const x=(await see(A)).pl.find(x=>x.id===b.me);return Math.abs(x.z-6)<.2});ok('both see each other move');

 // hit, die, score
 const hitHim=p=>p.evaluate(to=>{const me=G.self();G.players.get(to).safe=0;G.send('shot',{id:me.id,w:'sniper',o:[me.p.x,2,me.p.z],d:[0,0,1],s:1});G.rules.hit(to,70,{by:me,w:'sniper',head:false})},b.me);
 await B.evaluate(()=>{G.self().safe=0;G.self().hp=100});
 await hitHim(A);await until('hp drops',async()=>me(await see(B)).hp<60);
 await until('A sees the hp',async()=>(await see(A)).pl.find(x=>x.id===b.me).hp<60);
 const sc=me(await see(A)).score;await hitHim(A);
 await until('B died',async()=>me(await see(B)).splats===0&&(await see(A)).pl.find(x=>x.id===a.me).score>=sc+5);
 await until('B sees the score',async()=>(await see(B)).pl.find(x=>x.id===a.me).score>=sc+5);ok('hit, splat and score reach both');
 await until('B is back',async()=>me(await see(B)).alive&&(await see(A)).pl.find(x=>x.id===b.me).alive);ok('respawn');

 // late joiner
 const C=await tab('C');await C.evaluate(c=>G.net.join(c),a.code);
 await until('C is in',async()=>humans(await see(C))===3&&humans(await see(A))===3&&humans(await see(B))===3);
 let c=await see(C);assert(c.pl.find(x=>x.id===a.me).score>=sc+5);assert(Math.abs(c.time-(await see(A)).time)<1.5);assert.equal(c.pl.length,8);ok('late joiner has score and clock');

 // a hostile page, straight on the channel
 const H=await context.newPage();await H.goto(base+'style.css');
 await H.evaluate(room=>{
  const ch=new BroadcastChannel('kb:'+room),post=(k,s)=>ch.postMessage({f:window.id,k,s});let n=0;
  const raw=window.raw=s=>post('d',s),j=window.j=(...ev)=>raw(JSON.stringify([Math.round(performance.now()),null,ev]));
  window.st=l=>raw(JSON.stringify([Math.round(performance.now()),l,[]]));window.post=post;
  // a new face each time, or being muted would hide what the later messages do
  window.enter=async()=>{if(n)post('out');window.id='HostileHost'+ ++n;post('in',{at:Date.now()+1e6});await new Promise(r=>setTimeout(r,200));j(['hi',{v:1,n:[1,1],look:{char:0,fit:0,skin:0}}]);
   await new Promise(r=>setTimeout(r,500));st([[0,0,0,0,0,0,0,0,0,100,0,0,1]])}},a.code);
 await H.evaluate(()=>window.enter());
 await until('hostile page gets a seat like anyone',async()=>humans(await see(A))===4);
 const n=await H.evaluate(async([A,B])=>{
  const{j,raw,st}=window,p=[0,1,0];let id;
  const list=()=>[
   ()=>j(['score',{id,n:50,total:9999}]),()=>j(['over',{ranks:[]}]),()=>j(['golden',{id}]),()=>j(['chaosgo',{k:'nuke'}]),()=>j(['rematch',{s:1}]),
   ()=>j(['rebuild',{b:1}]),()=>j(['take',{i:1,id}]),()=>j(['crate',{i:1,p,k:'nuke'}]),()=>j(['veh',{i:1,k:'tank',p}]),
   ()=>j(['sync',{t:1,end:1,phase:'results',rows:[],golden:null,round:99}]),()=>j(['init',{world:'x',mods:{}}]),
   ()=>j(['die',{id:B,by:id,p}]),()=>j(['hurt',{id:B,dmg:1,hp:1,by:id}]),()=>j(['spawn',{id:A,p}]),()=>j(['status',{id:B,k:'ice',t:5}]),
   ()=>j(['hit',{to:B,by:A,dmg:100,w:'sniper'}]),()=>j(['hit',{to:B,by:id,dmg:1e9,w:'rpg'}]),()=>j(['hit',{to:B,by:id,dmg:-50,w:'rpg'}]),
   ()=>j(['hit',{to:B,by:id,dmg:90,w:'sniper'}]),                 // never fired one
   ()=>j(['hit',{to:B,by:id,dmg:100,w:'__proto__'}]),()=>j(['hit',{to:'constructor',by:id,dmg:10,w:'rpg'}]),
   ()=>raw('[5,null,[["boom",{"p":[1e999,0,0],"r":5,"by":"'+id+'"}]]]'),()=>j(['boom',{p,r:1e6,by:id}]),()=>j(['boom',{p,r:29,by:id,w:'nuke'}]),()=>j(['brk',{i:Array(5000).fill(1)}]),
   ()=>raw('[5,null,[["hi",{"__proto__":{"polluted":1},"v":1,"n":[0,0],"look":{"char":0,"fit":0,"skin":0},"constructor":{"prototype":{"polluted":1}}}]]]'),
   ()=>raw('[5,null,[["init",{"world":null,"mods":{"rules":{"__proto__":{"polluted":1}}}}]]]'),()=>j(['__proto__',{}]),()=>j(['constructor',{}]),()=>j(['toString',null]),
   ()=>raw('{{{'),()=>raw(''),()=>raw('['.repeat(2000)),()=>raw(123),()=>raw({a:1}),()=>raw('"s"'),()=>raw('[1e400,null,[]]'),()=>raw('[1,null,'+'['.repeat(500)+']'.repeat(500)+']'),
   ()=>st([[A,...p,0,0,0,0,0,100,0,0,1]]),()=>st([[0,1e5,0,0,0,0,0,0,0,100,0,0,1]]),()=>st([[0,null,0,0,0,0,0,0,0,100,0,0,1]]),()=>st('x'),()=>st([[0]]),
   ()=>j(['emote',{id,k:'<img src=x onerror=alert(1)>'}]),()=>j(['hi',{v:1,n:['<b>','x'],look:{}}]),()=>j(['shot',{id,w:'rpg',o:[80,80,80],d:[0,0,1]}]),
   ()=>raw('x'.repeat(3e6))];
  // spread out, so that the count of bad messages is not what saves the others
  const n=(id='x',list().length);
  for(let i=0;i<n-1;i++){if(i%7===0)await window.enter();id=window.id;list()[i]();await new Promise(r=>setTimeout(r,60))}
  await window.enter();return n},[a.me,b.me]);
 await wait(500);
 let a2=await see(A),b2=await see(B);c=await see(C);
 assert(a2.host&&!b2.host&&b2.hostId===a.me&&c.hostId===a.me);assert(b2.time>5&&b2.mode==='match');
 assert(a2.pl.every(x=>x.score<60));assert(me(b2).alive&&me(b2).hp>60,'B unharmed');
 for(const p of[A,B,C])assert.equal(await p.evaluate(()=>({}).polluted===undefined&&!document.querySelector('img[onerror]')),true);
 ok(n+' kinds of bad messages ignored');
 await H.evaluate(()=>{window.raw('x'.repeat(3e6));window.fl=setInterval(()=>{for(let i=0;i<300;i++)window.j(['boom',{p:[0,0,0],r:3,by:window.id}])},50)});
 await until('flooder thrown out',async()=>(await Promise.all([A,B,C].map(p=>p.evaluate(()=>G.net.blocked.size)))).every(n=>n===1),25000);
 await H.evaluate(()=>{clearInterval(window.fl);window.j(['hi',{v:1,n:[1,1],look:{char:0,fit:0,skin:0}}])});await wait(800);
 a2=await see(A);assert.equal(humans(a2),3);assert((await see(B)).on&&(await see(C)).on);
 await H.evaluate(()=>window.post('out'));await H.close();ok('flooder dropped for the session');

 // host leaves
 const t0=Date.now();await A.evaluate(()=>{G.net.leave()});
 await until('B is host',async()=>(await see(B)).host&&(await see(C)).hostId===b.me,2000);ok('next host in '+(Date.now()-t0)+' ms');
 a2=await see(A);assert(!a2.on&&a2.me==='me'&&a2.mode==='menu');
 await wait(1200);b2=await see(B);c=await see(C);
 assert.equal(humans(b2),2);assert.equal(b2.pl.length,8);assert.equal(c.pl.length,8);assert(c.pl.filter(x=>x.bot).every(x=>x.owner===b.me));
 assert(c.time>5);ok('bots and clock go on');
 // the old host comes back as a guest
 await A.evaluate(c=>G.net.join(c),a.code);await until('A is back',async()=>humans(await see(B))===3&&!(await see(A)).host);ok('old host rejoins as guest');
 // tab closed
 await B.close();
 await until('A or C takes over',async()=>{const x=await see(A),y=await see(C);return x.hostId===y.hostId&&x.host!==y.host&&humans(x)===2},9000);ok('closed tab handled');
 // rematch: the host starts again, the guest follows
 const hostTab=(await see(A)).host?A:C,guest=hostTab===A?C:A;
 await hostTab.evaluate(()=>{for(const p of G.players.values())p.score=9;G.start('match')});
 await until('guest follows a rematch',async()=>{const x=await see(hostTab),y=await see(guest);return x.time<12&&Math.abs(x.time-y.time)<1.5&&humans(x)===2&&humans(y)===2&&y.pl.every(q=>q.score<9)});ok('rematch');
 for(const p of[A,C])await p.evaluate(()=>G.net.leave());

 // bad code, then public play: both meet, and a full lobby sends people on
 assert.equal(await A.evaluate(()=>G.net.join('ab')),false);assert.equal(await A.evaluate(()=>G.net.join('BBBBB')),false);assert.equal((await see(A)).st,'failed');
 assert.equal(await A.evaluate(()=>G.net.quick()),true);assert.equal(await C.evaluate(()=>G.net.quick()),true);
 await until('quick players meet',async()=>humans(await see(A))===2&&humans(await see(C))===2&&(await see(A)).hostId===(await see(C)).hostId,12000);ok('quick match');
 const F=await context.newPage();await F.goto(base+'style.css');
 await F.evaluate(code=>{for(let i=0;i<6;i++){const ch=new BroadcastChannel('kb:'+code),id='FillerFill'+i,post=(k,s,to)=>ch.postMessage({f:id,k,s,to}),me={at:Date.now()+1e5+i,away:0,n:3};
  const say=()=>post('d',JSON.stringify([Math.round(performance.now()),null,[['hi',{v:1,n:[1,1],look:{char:0,fit:0,skin:0}}]]]));
  ch.onmessage=e=>{if(e.data.k==='in')post('ok',me,e.data.f)};post('in',me);setInterval(say,900)}},(await see(A)).code);
 await until('room is full',async()=>humans(await see(A))===8);assert.equal((await see(A)).pl.length,8);
 const D=await tab('D');assert.equal(await D.evaluate(()=>G.net.quick()),true);
 const d=await see(D);assert(d.host&&humans(d)===1&&d.code!==(await see(A)).code);ok('full room: moved on to the next');
 for(const p of[A,C,D])await p.evaluate(()=>{G.net.leave();G.net.leave()});
 await wait(300);assert((await see(A)).st==='off');
 console.log(steps+' checks passed');
});
