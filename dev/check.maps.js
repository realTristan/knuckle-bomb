// node dev/check.maps.js [id ...]   builds every map without a browser: places, paths, breaking and mending. HIGH=12 also draws it from that height
(async()=>{
const o=await require('./node.js')(),{G,world:_}=o,W=G.world,V=G.V||((x,y,z)=>new o.THREE.Vector3(x,y,z)),{MAPS}=await import('../js/maps/list.js');
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;if(!c||process.env.ALL)console.log((c?'  pass  ':'  FAIL  ')+n+(x===''?'':'  '+x))};
const want=process.argv.slice(2);await G.maps.all();
for(const id of MAPS)for(const mode of['match','duel',...id=='city'?['practice']:[]]){
 if(want.length&&!want.includes(id))continue;
 ok(id+' loads',G.maps.has(id));
 const t=performance.now(),m=o.build(id,mode),t1=performance.now(),nav=o.makeNav(W),t2=performance.now();
 const a=nav.nearest(m.spawns[0]),out=[],P=m.spots,at=q=>[q.x,q.y,q.z].map(c=>+c.toFixed(1)).join();
 let reach=0,home=0;for(const n of nav.nodes){if(nav.path(a,n,out,{now:0}))reach++;if(nav.path(n,a,out,{now:0}))home++}
 console.log(`${id} ${mode}: ${m.n} blocks, ${m.builds.length} builds, ${m.posts.length} posts, ${m.spawns.length} spawns, ${m.crates.length} crates, ${(P.power||[]).length} power, built in ${Math.round(t1-t)} ms, paths ${Math.round(t2-t1)} ms, bots reach ${reach} and come back from ${home} of ${nav.nodes.length}`);
 ok('size',m.bx<46&&m.bz<46&&m.builds.length<32&&m.n<14000);
 // a place: on a floor, room to stand, dry. Bots must get away from a spawn, for the others it is only said
 const good=(x,y,z)=>{const g=W.ground(x,z,y+.9);return Math.abs(g-y)<.1&&!W.hazard(x,g,z)&&W.free(V(x,g+.02,z))&&Math.abs(x)<m.bx-.8&&Math.abs(z)<m.bz-.8};
 const near=p=>{for(let r=.5;r<7;r+=.5)for(let a=0;a<6.28;a+=.4)for(const dy of[0,1,-1,.5,2,-2,3,-3]){const x=+(p.x+Math.cos(a)*r).toFixed(1),z=+(p.z+Math.sin(a)*r).toFixed(1);if(good(x,p.y+dy,z)&&good(x+.5,p.y+dy,z)&&good(x-.5,p.y+dy,z))return`try ${x}, ${p.y+dy}, ${z}`}return'nothing near'};
 const place=(k,p,strict)=>{const bad0=bad,y=W.ground(p.x,p.z,p.y+.9),n=nav.nearest(V(p.x,y,p.z));
  ok(k+' '+at(p)+' stands on something',Math.abs(y-p.y)<.3,'floor '+y);ok(k+' '+at(p)+' has room',W.free(V(p.x,y+.02,p.z)));ok(k+' '+at(p)+' is safe',!W.hazard(p.x,y,p.z));
  ok(k+' '+at(p)+' is inside',Math.abs(p.x)<m.bx-.7&&Math.abs(p.z)<m.bz-.7);
  const go=n&&Math.hypot(n.x-p.x,n.z-p.z)<5&&nav.path(a,n,out,{now:0}),back=n&&nav.path(n,a,out,{now:0});if(strict)ok(k+' '+at(p)+' is connected',go&&back,`there ${go}, back ${back}`);else if(!go)console.log('  note  no bot path to '+k+' '+at(p));if(bad>bad0)console.log('        '+near(p))};
 m.spawns.forEach((p,i)=>place('spawn '+i,p,1));
 if(mode=='match'){
  ok('enough places',m.spawns.length>=10&&m.crates.length>=7&&(P.power||[]).length>=10);
  m.crates.forEach((p,i)=>{place('crate '+i,p);const up=W.ground(p.x,p.z,200);if(up-p.y>.6)console.log('  note  crate '+i+' falls through a roof at '+up)});
  P.power.forEach((p,i)=>place('power '+i,p));place('banana',V(P.banana.x,W.ground(P.banana.x,P.banana.z,P.banana.y+.9),P.banana.z));
 }
 for(const k of['buggy','buggy2','tank','chopper'])if(P[k]){const p=P[k],y=W.ground(p.x,p.z,p.y+.9);ok(k+' stands',Math.abs(y-p.y)<.3&&!W.hazard(p.x,y,p.z),y);
  const r=k=='tank'?2.4:1.9;for(const[x,z]of[[r,r],[-r,r],[r,-r],[-r,-r]])ok(k+' has room',!W.solid(p.x+x,p.y+.6,p.z+z)&&!W.solid(p.x+x,p.y+1.6,p.z+z)&&W.ground(p.x+x,p.z+z,p.y+.9)>p.y-.6,`${x} ${z}`)}
 for(const k in P)if(k.startsWith('boat')){const p=P[k];let free=true;for(let x=-2;x<=2;x+=.5)for(let z=-2;z<=2;z+=.5)if(W.ground(p.x+x,p.z+z,3)>.1)free=false;ok(k+' floats with room',free&&!!W.hazard(p.x,0,p.z));
  let dry=0;for(let a=0;a<6.28;a+=.2)for(const r of[2,3,4])if(W.ground(p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,1.5)>=1)dry=1;ok(k+' can be reached from a dock',dry)}
 // the whole round is open water, as wide as a boat
 for(const[i,l]of(m.lanes||[]).entries())l.forEach((a,j)=>{const b=l[(j+1)%l.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let q=0;q<n;q++){const x=a[0]+(b[0]-a[0])*q/n,z=a[1]+(b[1]-a[1])*q/n;let free=true;for(let u=0;u<6.28;u+=.4)if(W.ground(x+Math.cos(u)*1.3,z+Math.sin(u)*1.3,3)>.1)free=false;if(!free){ok('lane '+i+' is free',false,`from ${a} to ${b} at ${x.toFixed(1)},${z.toFixed(1)}`);break}}});
 if(mode=='duel'){
  const[p,q]=P.duel,eye=V(p.x,p.y+2.3,p.z),d=V(q.x,q.y+2.3,q.z).sub(eye),l=d.length(),h=W.ray(eye,d.normalize(),l);ok('nobody sees the other at the start',h&&h.t<l-1);
  ok('both sides are the same place turned round',Math.abs(p.x+q.x)<.01&&Math.abs(p.z+q.z)<.01);
  let odd=0;for(let x=-m.bx+.5;x<m.bx;x++)for(let z=-m.bz+.5;z<m.bz;z++)for(const y of[1.5,4.5,9])if(Math.abs(W.ground(x,z,y)-W.ground(-x,-z,y))>.01)odd++;ok('every block has its twin',!odd,odd+' differ')}
 // the same holes on two pages, and everything back
 const whole=W.state(),hits=()=>{for(let i=0;i<14;i++)W.blast(V(Math.sin(i*2.4)*m.bx*.8,1+i%5*3,Math.cos(i*1.7)*m.bz*.8),4,i)};
 hits();const one=W.state();W.setState(whole);ok('mends',W.state()==whole);hits();ok('breaks the same twice',W.state()==one&&one!=whole);W.setState(one);ok('a late page sees the same',W.state()==one&&one.length<6e4,one.length);W.setState(whole);
 // what hangs in the air would fall at the first hit
 {const id=(x,y,z)=>x<-46||z<-46||y<0||x>45||z>45||y>43?-1:m.grid[x+46+92*(z+46+92*y)]-1,see=new Uint8Array(m.n),L=[];for(let i=0;i<m.n;i++)if(m.base[i]||m.rest[i]){see[i]=1;L.push(i)}
 while(L.length){const i=L.pop();for(const[a,b,c]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const n=id(m.X[i]+a,m.Y[i]+b,m.Z[i]+c);if(n>=0&&n<m.n&&!see[n]&&m.B[n]==m.B[i]){see[n]=1;L.push(n)}}}
 const air={};for(let i=0;i<m.n;i++)if(!see[i]&&!m.builds[m.B[i]].hard){const k=m.builds[m.B[i]].name;(air[k]||=[]).push([m.X[i],m.Y[i],m.Z[i]].join())}for(const k in air)ok('nothing hangs in the air',air[k].length<1,k+' '+air[k].length+': '+air[k].slice(0,6).join(' '))}
 // nobody gets stuck: drop a body everywhere and see that it ends up somewhere free
 let stuck=0;for(let x=-m.bx+1;x<m.bx;x+=1.5)for(let z=-m.bz+1;z<m.bz;z+=1.5)for(const y of[0,4,9,16]){const p=V(x,y,z);for(let i=0;i<8;i++)W.collide(p,.62,2.9,V(0,-1,0));if(!isFinite(p.x+p.y+p.z)||p.y<-.01||Math.abs(p.x)>m.bx||Math.abs(p.z)>m.bz||!W.free(p))stuck++}ok('nobody gets stuck',stuck<4,stuck);
 if(process.env.HIGH)for(let z=-m.bz;z<m.bz;z++){let s='';for(let x=-m.bx;x<m.bx;x++){const y=W.ground(x+.5,z+.5,+process.env.HIGH);s+=W.hazard(x+.5,y,z+.5)?'~':y?y>35?'#':Math.ceil(y-.01).toString(36):'.'}console.log(s)}
}
console.log(bad?bad+' FAILED':'all passed');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
