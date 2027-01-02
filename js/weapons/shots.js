// everything that flies, walks, buzzes or falls. One live list, one pool of meshes per type.
// 'mine' shots belong to a player I simulate and deal damage. Other shots are visuals of somebody else's.
import * as THREE from 'three';
import{G,V,WEAPONS,arr,clamp,rr,rng,skinOf,big}from'../core.js';
import{dye,dyed,ammoOf}from'../skins/ammo.js';
import{MORE}from'../guns/index.js';
import{kit}from'../guns/kit.js';
import{UP,rayWorld,rayPlayers,prey,friend,centre,eyeOf,gap,puff,smoke,cube,spark,burst,sound,toy}from'./util.js';
import{explode,hurt,hurtVehicle,shove,plainly}from'./combat.js';

export const live=[];
export const owners=new Map();           // player id -> firing state, shared with weapons.js
const LIMIT=150;
const d1=V(),d2=V(),d3=V(),vv=V(),Z=V(0,0,1),q1=new THREE.Quaternion();
const geos={},mats={};

// ---- look of each thing. The baked model wins, a toy version stands in until it exists
const S=(r,x=0,y=0,z=0)=>new THREE.SphereGeometry(r,14,10).translate(x,y,z);
const B=(w,h,d,x=0,y=0,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const C=(a,b,h,x=0,y=0,z=0)=>new THREE.CylinderGeometry(a,b,h,16).translate(x,y,z);
const TOYS={
  fist:()=>toy([[S(.5,0,0,.1),'#ee2f78'],[S(.22,.38,-.05,.2),'#ee2f78'],[C(.32,.36,.3).rotateX(1.57).translate(0,0,-.45),'#fff6e6']]),
  bee:()=>toy([[S(.2),'#ffcb1f'],[C(.205,.205,.07).rotateX(1.57),'#1c1230'],[S(.08,0,.03,.17),'#1c1230'],
    [S(.13).scale(1,.2,.6).translate(.17,.17,0),'#e8fbff'],[S(.13).scale(1,.2,.6).translate(-.17,.17,0),'#e8fbff']]),
  slice:()=>toy([[B(.6,.5,.14),'#e8a94f'],[C(.18,.18,.14).rotateX(1.57).translate(.17,.28,0),'#e8a94f'],
    [C(.18,.18,.14).rotateX(1.57).translate(-.17,.28,0),'#e8a94f'],[B(.46,.4,.17),'#ffdf9e']]),
  scoop:()=>toy([[S(.3),'#8feaff'],[S(.17,.1,.16,.06),'#ffb3d9'],[S(.08,-.1,.26,0),'#ee2f78']]),
  plunge:()=>toy([[new THREE.CylinderGeometry(.16,.36,.34,16).rotateX(1.57).translate(0,0,.1),'#e3271c'],
    [C(.05,.05,.8).rotateX(1.57).translate(0,0,-.45),'#d9a441']]),
  ball8:()=>toy([[new THREE.IcosahedronGeometry(.4,1),'#cfd6ee'],[C(.1,.1,.14,0,.42,0),'#ee2f78']]),
  jamjar:()=>toy([[C(.42,.42,.7),'#d3134f'],[C(.44,.44,.16,0,.43,0),'#ffcb1f'],[S(.13,.17,-.45,.05),'#8b1239'],[S(.13,-.17,-.45,.05),'#8b1239'],
    [S(.08,.14,.08,.4),'#1c1230'],[S(.08,-.14,.08,.4),'#1c1230']]),
  hole:()=>toy([[S(.55),'#0b0616']]),rock:()=>toy([[new THREE.IcosahedronGeometry(.5,1),'#6b4a45'],[S(.2,.3,.25,.2),'#ff8a2a'],[S(.17,-.3,-.1,.32),'#ffb01f'],[S(.18,0,-.38,-.2),'#ff8a2a']]),
  bomb:()=>toy([[S(.6).scale(1,1,1.5),'#ffcb1f'],[B(1.3,.08,.5,0,0,-.9),'#e3271c'],[B(.08,1.3,.5,0,0,-.9),'#e3271c']]),
};
// type -> [baked key, toy stand in, size]
const LOOK={
  rpg:['warhead','bomb',.75],boomerang:['boomerangB','slice',.62],jam:['jamB','jamjar',.72],nuke:['nukeB','bomb',1.5],
  blackhole:['blackhole','hole',.85],piano:['piano','jamjar',1.7],bees:['bee','bee',.75],toaster:['toast','slice',1],
  freeze:['iceB','scoop',1],plunger:['plungerB','plunge',1],disco:['discoB','ball8',.8],glove:['fistB','fist',1],
};
const PARTY=['#ffe14a','#4be1ff','#ff4f93','#7cf08a'];
const BUBBLE=new THREE.MeshBasicMaterial({color:'#ffb3f2',transparent:true,opacity:.32,depthWrite:false});
const EDGE=new THREE.MeshBasicMaterial({color:'#1c1230',side:THREE.BackSide});
const SHINE=new THREE.MeshBasicMaterial({color:'#fff'});
// made while a skinned shot starts, it is in the colours of that skin
const basic=c=>mats[c=dyed(c)]||(mats[c]=new THREE.MeshBasicMaterial({color:c}));
const shared=(k,f)=>geos[k]||(geos[k]=f());

function make(type){
  const g=new THREE.Group(),A=G.assets,L=LOOK[type],own=TYPES[type].make;
  if(own)own(g);
  else if(type=='bubble'){
    const ball=shared('ball',()=>new THREE.SphereGeometry(1,24,16));
    g.add(new THREE.Mesh(ball,BUBBLE));
    const rim=new THREE.Mesh(shared('rim',()=>new THREE.TorusGeometry(1,.045,8,40)),basic('#ee5ac8'));g.add(rim);g.rim=rim;
    const s=new THREE.Mesh(ball,SHINE);s.scale.set(.16,.1,.05);s.position.set(-.45,.5,.72);rim.add(s);
  }else if(type=='wave'){
    for(const[c,r,w]of[['#1c1230',1,.15],['#4be1ff',1,.085]])
      g.add(new THREE.Mesh(shared('wave'+w,()=>new THREE.TorusGeometry(r,w,6,36)),w>.1?EDGE:basic(c)));
  }else if(type=='puddle'){
    const d=shared('disc',()=>{
      const s=new THREE.Shape(),n=36;
      for(let i=0;i<=n;i++){const a=i/n*6.283,r=1+.16*Math.sin(a*5)+.1*Math.sin(a*3+1);s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
      return new THREE.ShapeGeometry(s).rotateX(-Math.PI/2);
    });
    for(const[c,s,y]of[['#1c1230',1.08,0],['#ff4a12',1,.012],['#ffb01f',.66,.024],['#fff0a0',.3,.036]]){
      const m=new THREE.Mesh(d,basic(c));m.scale.set(s,1,s);m.position.y=y;m.rotation.y=y*60;g.add(m);
    }
  }else{
    const baked=A.has(L[0]),key=baked?L[0]:'toy_'+L[1];
    if(!A.geo[key])A.geo[key]=A.ink[key]=(TOYS[L[1]]||TOYS.bomb)();
    g.toy=!baked;
    if(!baked)A.want?.(L[0]);
    const m=A.mesh(key);m.castShadow=type=='piano'||type=='nuke'||type=='jam';m.receiveShadow=false;
    const holder=new THREE.Group();holder.scale.setScalar(L[2]);
    if(baked&&type!='piano'){const q=A.geo[key];q.boundingBox||q.computeBoundingBox();q.boundingBox.getCenter(m.position).negate()}
    holder.add(m);g.add(holder);g.m=holder;
  }
  if(type=='piano'){
    const s=new THREE.Mesh(shared('dot',()=>new THREE.CircleGeometry(2.3,32).rotateX(-Math.PI/2)),
      new THREE.MeshBasicMaterial({color:'#1c1230',transparent:true,opacity:.2,depthWrite:false}));
    g.shadow=s;g.extra=s;
    // keys that light up when it lands
    const keys=g.keys=new THREE.Group(),bar=shared('key',()=>B(.28,.09,.13));
    for(let i=0;i<9;i++){const m=new THREE.Mesh(bar,basic(PARTY[i%4]));m.position.set(.8,.18,-.25+i*.19);keys.add(m)}
    g.m.add(keys);
  }
  if(type=='plunger'||type=='glove'){
    const r=new THREE.Group(),k=type=='glove';
    if(k&&A.has('spring')){const m=A.mesh('spring');m.castShadow=false;r.add(m)}
    else if(k){
      const pts=[];for(let i=0;i<=90;i++)pts.push(V(Math.cos(i*.7)*.2,Math.sin(i*.7)*.2,i/90));
      r.add(new THREE.Mesh(shared('coil',()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),220,.045,5)),basic('#c6cde0')));
    }else for(const[c,w]of[['#1c1230',.075],['#ffcb1f',.04]])
      r.add(new THREE.Mesh(shared('rope'+w,()=>new THREE.CylinderGeometry(w,w,1,7).rotateX(Math.PI/2).translate(0,0,.5)),w>.05?EDGE:basic(c)));
    g.rope=r;g.extra=r;
  }
  g.visible=false;return g;
}
// A thing that flies wears the animated skin of its gun, and takes it off again for the next owner. s = number of the skin.
// What warns or freezes keeps its look. Plain coloured parts, such as bubbles and ropes, take the colours instead
const SAME=new Set(['freeze','puddle','blackhole','lift_shaft','tongue']),dips=new Map();
function dip(m,s){
  const c='#'+m.color.getHexString(),q=dyed(c);if(q===c)return m;
  const k=m.uuid+s;let n=dips.get(k);
  if(!n){n=m.clone();n.color.set(q);dips.set(k,n)}
  return n;
}
function wear(g,type,s){
  const A=G.assets,e=s&&!SAME.has(type)&&A.fitted(s,G.scene)?A.gunMat(s):null,own=e?.m||null;
  if((g.wore||null)===own)return;
  g.wore=own;
  const was=dye(e?s:0);
  for(const r of[g,g.extra])r?.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.userData.m0||=o.material;
    if(o.kit){o.material=e?o.line?e.i:e.m:m;if(o.line)o.renderOrder=e?.i.transparent?1:0}
    // a streak fades by itself, so its material is its own already
    else if(type.endsWith('_arc')){const c=o.userData.c0||='#'+m.color.getHexString();m.color.set(dyed(c))}
    else if(m.isMeshBasicMaterial)o.material=e?dip(m,s):m;
  });
  dye(was);
}
export const pool={};
const CAP={rpg:20,boomerang:12,jam:12,bees:40,toaster:36,freeze:36,bubble:16,plunger:10,glove:10,disco:10,
  wave:18,puddle:14,piano:8,blackhole:8,nuke:8};

// ---- life cycle
export function add(type,by,mine,o,d,seed,extra){
  let n=0,old=null;for(const s of live)if(s.type==type){n++;old||=s}
  if(n>=CAP[type]||live.length>=LIMIT&&(old||=live[0]))drop(old,true);
  const q=pool[type]||(pool[type]=[]);let g=q.pop();
  // the real one has arrived since this stand in was made
  if(g?.toy&&G.assets.has(LOOK[type][0]))while(g){g.removeFromParent();g=q.pop()}
  const at=dye(0);g||=make(type);
  if(!g.parent)G.scene.add(g);
  if(g.extra&&!g.extra.parent)G.scene.add(g.extra);
  if(g.extra)g.extra.visible=false;
  g.visible=true;g.scale.setScalar(1);g.rotation.set(0,0,0);
  const s={type,by,mine,p:o.clone(),d:d.clone(),v:V(),off:V(),t:0,seed,f:rng(seed),g,skip:by,
    life:4,r:.15,n:0,hit:[],state:0,tick:0,done:false,...extra,o0:o.clone(),d0:d.clone(),x0:extra,born:G.time};
  const w=gunOf(s),skin=skinOf((G.players.get(by)||G.replay?.owner(by))?.look,w);s.dye=ammoOf(skin,w);wear(g,type,skin);
  live.push(s);dye(s.dye);TYPES[type].start?.(s);dye(at);place(s);return s;
}
// quiet: it is only put away, so nothing of its skin bursts out
export function drop(s,quiet){
  const i=live.indexOf(s);if(i<0)return;
  if(!quiet&&!s.caught&&!s.got&&s.dye&&!SILENT.has(s.type)&&!TYPES[s.type].stays&&s.v.lengthSq()>4)crumble(s);
  live.splice(i,1);s.done=true;s.g.visible=false;
  if(s.g.extra)s.g.extra.visible=false;
  pool[s.type].push(s.g);const was=dye(s.dye);TYPES[s.type].end?.(s);dye(was);
}
export function clearShots(){while(live.length)drop(live[live.length-1],true)}
export const dropOwner=id=>{for(let i=live.length;i--;)if(live[i]?.by===id)drop(live[i],true)};
// bits of the skin where it hit, at most once in a moment
const SILENT=new Set(['glove','plunger','wave','puddle','piano','boomerang']);
function crumble(s,k=.8){
  if(!s.dye||s.t-(s.burstT??-1)<.12)return;
  s.burstT=s.t;const was=dye(s.dye);G.fx?.crumbs?.(s.p,k);dye(was);
}

// move along velocity, stop at the first thing. Returns null | {wall} | {pl}
const res={wall:null,pl:null,head:false,veh:null};
function sweep(s,dt,o={}){
  const sp=s.v.length(),len=sp*dt;if(len<1e-5)return null;
  d1.copy(s.v).divideScalar(sp);
  if(kit.warp?.(s,d1,len))return null;             // into a portal pipe, out of the other (guns/h.js)
  const w=o.ghost?null:rayWorld(s.p,d1,len+s.r),wt=w&&w.kind!='none'&&w.t<=len+s.r?w.t:1e9;
  const h=o.noPl?null:rayPlayers(s.p,d1,Math.min(len,wt),s.skip,s.r,s.hit.length?s.hit:null,s.by);
  res.wall=res.pl=res.veh=null;
  const car=o.noPl?null:hitCar(s.p,d1,Math.min(len,h?h.t:wt),s.by,s.hit);
  if(car){s.p.addScaledVector(d1,car.t);res.veh=car.v;return res}
  if(h){s.p.addScaledVector(d1,h.t);res.pl=h.pl;res.head=h.head;return res}
  if(wt<1e9){if(s.mine&&w.raw?.post)G.props?.struck(w.raw,25,s.by);s.p.addScaledVector(d1,Math.max(0,wt-s.r));res.wall=w;return res}
  s.p.addScaledVector(s.v,dt);return null;
}
const car={t:0,v:null};
export function hitCar(o,d,max,by,skip){
  car.v=null;car.t=max;
  for(const v of G.vehicles?.list||[]){
    if(!v.p||v.hp<=0||v.dead||skip?.includes(v)||by&&(v.driver===by||v.by===by))continue;
    const r=v.r||1.4;d2.set(v.p.x-o.x,v.p.y+r*.7-o.y,v.p.z-o.z);
    const t=d2.dot(d),l=d2.lengthSq();if(l>r*r&&t<0)continue;
    const q=l-t*t;if(q>r*r)continue;
    const u=l<r*r?0:t-Math.sqrt(r*r-q);if(u<car.t){car.t=u;car.v=v}
  }
  return car.v?car:null;
}
function bounce(s,n,k,slide=.8){
  const q=s.v.dot(n);if(q<0)s.v.addScaledVector(n,-q*(1+k));
  s.v.multiplyScalar(slide);s.p.addScaledVector(n,.03);
}
function place(s){
  s.g.position.copy(s.p).addScaledVector(s.off,Math.max(0,1-s.t/.22));
}
const face=(s,v)=>{if(v.lengthSq()>.01)s.g.quaternion.setFromUnitVectors(Z,d3.copy(v).normalize())};
const boom=(s,r,dmg,o)=>{if(s.mine)explode(s.p,r,dmg,s.by,gunOf(s),o);drop(s,true)};
const owner=s=>G.players.get(s.by)||G.replay?.owner(s.by);   // the play of the match has its own
// the weapon a flying thing belongs to. Packs may have several kinds for one weapon
const gunOf=s=>TYPES[s.type].w||s.type;

// drags whoever fired towards s.p, on a rope or a tongue. True once there, or after `most` seconds. s.stuck starts at 0
function reel(s,o,dt,speed=30,near=2.1,most=1.15){
  s.stuck+=dt;eyeOf(o,d2).y-=.9;d3.copy(s.p).sub(d2);const l=d3.length();
  if(!s.mine)return l<near+.3||s.stuck>most+.05;
  if(l<near||s.stuck>most){if(l<5)o.v.y=Math.max(o.v.y,8);return true}
  o.v.lerp(d3.multiplyScalar(speed/l),Math.min(1,dt*16));o.ground=false;return false;
}

// ---- behaviours. step returns nothing, it calls drop or boom when finished
export const TYPES={
  rpg:{start(s){s.v.copy(s.d).multiplyScalar(46);s.life=2.4;s.r=.2},
    step(s,dt){
      const h=sweep(s,dt);face(s,s.v);s.g.rotateZ(s.t*9);
      G.fx?.trail?.('rocket',d2.copy(s.g.position).addScaledVector(d1.copy(s.v).normalize(),-.9),s.v);
      if(h||s.t>s.life)boom(s,3.5,90,{direct:h?.pl?.id});
    }},
  nuke:{start(s){s.v.copy(s.d).multiplyScalar(21);s.v.y+=3.5;s.life=7;s.r=.8},
    step(s,dt){
      s.v.y-=9*G.grav*dt;const h=sweep(s,dt);face(s,s.v);s.g.rotateZ(s.t*2);
      if((s.tick-=dt)<0){s.tick=.05;d3.copy(s.p).addScaledVector(s.v,-.05);smoke(d3,{s:rr(.16,.3),op:.45,life:.7,grow:.15})}
      s.g.scale.setScalar(1+.05*Math.sin(s.t*22));
      if(h||s.t>s.life)boom(s,9.5,170,{direct:h?.pl?.id,knock:1.7});
    }},
  toaster:{start(s){s.v.copy(s.d).multiplyScalar(33);s.v.y+=2.2;s.life=2.2;s.r=.22},
    step(s,dt){
      s.v.y-=17*G.grav*dt;const h=sweep(s,dt);
      face(s,s.v);s.g.rotateX(s.t*17);s.g.rotateZ(s.seed%7*.3);
      if((s.tick-=dt)<0){s.tick=.035;puff(s.g.position,{v:vv.set(0,1.5,0),s:rr(.1,.19),heat:1.5,life:.2})}
      if(h?.pl||h?.veh){strike(s,h,23,5);crumbs(s);return drop(s)}
      if(h?.wall){
        if(++s.n>3){crumbs(s);return drop(s)}
        bounce(s,h.wall.n,.72,.86);if(h.wall.n.y>.5)s.v.y=Math.max(s.v.y,4.5);
        sound('toast',s.p,{vol:.35,pitch:1.3+s.n*.15});crumbs(s,3);
      }
      if(s.t>s.life){crumbs(s);drop(s)}
    }},
  freeze:{start(s){s.v.copy(s.d).multiplyScalar(44);s.v.y+=1.4;s.life=1.8;s.r=.24},
    step(s,dt){
      s.v.y-=10*G.grav*dt;const h=sweep(s,dt);s.g.rotation.set(s.t*8,s.t*5,0);
      if((s.tick-=dt)<0){s.tick=.05;smoke(s.g.position,{s:.13,c:'#e9fcff',c2:'#9fe3f5',life:.35})}
      if(h?.pl||h?.veh)strike(s,h,16,2);
      if(h||s.t>s.life){
        sound('splash',s.p,{vol:.35,pitch:1.4});
        burst(cube,s.p,6,4,5,i=>({c:i%2?'#8feaff':'#ffb3d9',s:rr(.08,.18),life:.6}));
        if(h?.wall?.n.y>.5)G.fx?.splat?.(s.p,'#8feaff',1.1);
        drop(s);
      }
    }},
  bees:{start(s){
      s.v.copy(s.d).multiplyScalar(17);s.life=3;s.r=.16;s.seek=s.f()*.35;
      s.target=prey(s.p,s.by,45,s.d)?.id;s.ph=s.f()*6.28;
    },
    step(s,dt){
      let q=G.target(s.target);
      if(!q?.alive||s.by===s.target){q=s.t>.25?prey(s.p,s.by,24):null;s.target=q?.id}
      if(q&&s.t>s.seek*.5){
        centre(q,d2).sub(s.p);d2.y+=.25;
        const l=d2.length();d2.divideScalar(l||1);
        d2.x+=Math.sin(s.t*9+s.ph)*.3;d2.z+=Math.cos(s.t*8+s.ph)*.3;d2.y+=Math.sin(s.t*11+s.ph)*.22;
        s.v.lerp(d2.multiplyScalar(l<5?15:20),Math.min(1,dt*(5+s.t*3)));
      }
      const h=sweep(s,dt);face(s,s.v);s.g.rotateZ(Math.sin(s.t*40+s.ph)*.3);s.g.scale.setScalar(Math.min(1,.3+s.t*3));
      if((s.tick-=dt)<0){s.tick=.5;sound('bees_hum',s.p,{vol:.4,pitch:rr(.9,1.2)})}
      if(h?.pl||h?.veh){strike(s,h,9,2);popBee(s);return drop(s)}
      if(h?.wall){bounce(s,h.wall.n,1,.9);s.v.y+=5}
      if(s.t>s.life){popBee(s);drop(s)}
    },shot(s){popBee(s);sound('pop',s.p,{vol:.4,pitch:1.8});drop(s)},size:.42},
  bubble:{start(s){s.v.copy(s.d).multiplyScalar(26);s.life=2.6;s.r=.55},
    step(s,dt){
      s.v.multiplyScalar(Math.exp(-1.15*dt));s.v.y+=.8*dt;
      const h=sweep(s,dt),k=Math.min(1,.35+s.t*5),w=Math.sin(s.t*13)*.08;
      s.g.scale.set(.72*k*(1+w),.72*k*(1-w),.72*k*(1+w));s.g.rim.quaternion.copy(G.cam.quaternion);
      if(h?.pl||h?.veh){strike(s,h,20,5);popBubble(s);return drop(s)}
      if(h||s.t>s.life){popBubble(s);drop(s)}
    },shot(s){popBubble(s);drop(s)},size:.75},
  disco:{start(s){s.v.copy(s.d).multiplyScalar(23);s.v.y+=4;s.life=3;s.r=.38;s.fuse=9},
    step(s,dt){
      s.v.y-=20*G.grav*dt;const h=sweep(s,dt);s.fuse-=dt;
      s.g.rotation.set(0,s.t*7,0);s.g.scale.setScalar(s.fuse<.5?1+.25*Math.abs(Math.sin(s.fuse*24)):1);
      if((s.tick-=dt)<0){s.tick=.07;spark(s.p,{v:vv.set(rr(-7,7),rr(-2,7),rr(-7,7)),c:['#ee2f78','#4be1ff','#ffcb1f'][s.n++%3],life:.25})}
      if(h?.pl||h?.veh)s.fuse=0;
      if(h?.wall){bounce(s,h.wall.n,.45,.7);if(s.fuse>1){s.fuse=.7;sound('disco',s.p,{vol:.5})}}
      if(s.fuse<=0||s.t>s.life)boom(s,6,42,{knock:.35});
    }},
  jam:{start(s){s.v.copy(s.d).multiplyScalar(17);s.v.y+=5;s.life=7;s.r=.45;s.yaw=Math.atan2(s.d.x,s.d.z);s.hop=0},
    step(s,dt){
      if(!s.state){                                   // thrown through the air
        s.v.y-=22*G.grav*dt;const h=sweep(s,dt);s.g.rotation.set(s.t*9,s.yaw,0);
        if(h?.pl||h?.veh)return boom(s,3.2,78,{direct:h.pl?.id});
        if(h?.wall){if(h.wall.n.y>.5){s.state=1;s.v.set(0,3,0);s.p.y-=s.r;sound('jam',s.p)}else bounce(s,h.wall.n,.3)}
      }else{                                          // legs out, run at somebody
        if((s.tick-=dt)<0){s.tick=.25;s.target=prey(s.p,s.by,40)?.id}
        const q=G.target(s.target),near=q?.alive?gap(d2.copy(s.p).setY(s.p.y+.5),q):99;
        if(q?.alive){const a=Math.atan2(q.p.x-s.p.x,q.p.z-s.p.z);s.yaw+=Math.atan2(Math.sin(a-s.yaw),Math.cos(a-s.yaw))*Math.min(1,dt*9)}
        const sp=q?12.5:5;s.v.x=Math.sin(s.yaw)*sp;s.v.z=Math.cos(s.yaw)*sp;s.v.y-=26*G.grav*dt;
        d3.copy(s.v);s.p.addScaledVector(s.v,dt);
        const c=G.world?.collide?.(s.p,.4,1,s.v);let g=c?.ground;
        const fl=G.world?.ground?.(s.p.x,s.p.z,s.p.y+.4)??0;
        if(s.p.y<=fl+.02){s.p.y=fl;if(s.v.y<0)s.v.y=0;g=true}
        const stuck=Math.hypot(s.v.x,s.v.z)<sp*.5;
        if(g&&(stuck||q&&q.p.y>s.p.y+1.5&&near<6)){s.v.y=stuck?10:12}
        s.hop+=dt*17;
        s.g.rotation.set(0,s.yaw,Math.sin(s.hop)*.22);
        if(Math.abs(Math.sin(s.hop))<.25&&g&&s.n!=(s.hop/3.14|0)){s.n=s.hop/3.14|0;d3.copy(s.p).y+=.1;smoke(d3,{s:.16,c:'#fff6e8',c2:'#c9b199',life:.3});sound('tap',s.p,{vol:.4})}
        if(near<1.1||s.t>s.life)return boom(s,3.2,78,{direct:near<1.1?q.id:null});
      }
    },
    draw(s){s.g.position.y+=s.state?.62+Math.abs(Math.sin(s.hop))*.16:0;
      const k=s.t>s.life-1.2?1+.14*Math.sin(s.t*40):1;s.g.scale.setScalar(k)},
    shot(s){s.p.y+=.4;boom(s,3.2,78)},size:.6,up:.55},
  boomerang:{start(s){
      s.v.copy(s.d).multiplyScalar(34);s.life=4;s.r=.42;s.back=false;
      d1.crossVectors(s.d,UP).normalize();s.side=d1.clone();
    },
    step(s,dt){
      const o=owner(s);
      if(!s.back){
        s.v.addScaledVector(s.side,dt*(s.t<.3?15:-30));
        const h=sweep(s,dt);
        if(h?.pl||h?.veh){strike(s,h,40,9,1.5);sound('hit',s.p);if(h.veh)turn(s);s.hit.push(h.veh||h.pl.id)}
        else if(h?.wall){bounce(s,h.wall.n,.6);turn(s);sound('tap',s.p);burst(spark,s.p,5,6,5,()=>({}))}
        else if(s.t>.62)turn(s);
      }else{
        if(!o?.alive||s.t>s.life)return drop(s);
        eyeOf(o,d2).y-=.4;const l=d2.sub(s.p).length();
        if(l<1.5+dt*20){s.caught=true;return drop(s)}
        s.v.lerp(d2.multiplyScalar((30+s.t*9)/l),Math.min(1,dt*(6+s.t*5)));
        const h=sweep(s,dt,{ghost:true});
        if(h?.pl||h?.veh){strike(s,h,40,9,1.5);s.hit.push(h.veh||h.pl.id);sound('hit',s.p)}
      }
      if((s.tick-=dt)<0){s.tick=.16;sound('boomerang_spin',s.p,{vol:.5})}
      spark(s.g.position,{v:d3.copy(s.v).multiplyScalar(-.1),s:.5,c:'#ffe27a',life:.13,g:0});
      s.g.rotation.set(1.57,0,0);s.g.rotateX(s.t*24);
    },
    end(s){
      const k=owners.get(s.by);if(!k||k.out!==s)return;
      k.out=null;
      // the cooldown is that of what is in the hand, which may be something else by now
      const o=owner(s),held=o?.w=='boomerang';
      if(s.caught){if(held)k.cool=0;k.caughtT=G.time;if(o)sound('boomerang',o.p,{own:s.by===G.me,pitch:1.5})}
      else if(held)k.cool=Math.max(k.cool,.5);
    }},
  // extends out of the glove gun and snaps back
  glove:{start(s){s.life=.42;s.r=.42;s.len=0},
    step(s,dt){
      const o=owner(s);if(!o?.alive)return drop(s);
      eyeOf(o,s.p);
      if(!s.state){
        const to=Math.min(13,s.len+95*dt),w=rayWorld(s.p,s.d,to+.4),far=w.kind!='none'&&w.t<to+.4?Math.max(0,w.t-.4):1e9;
        const wb=w.b,wraw=w.raw,c=hitCar(s.p,s.d,Math.min(to,far),s.by),cv=c?.v;
        const h=c?null:rayPlayers(s.p,s.d,Math.min(to,far),s.by,.5);
        if(c||h){
          s.len=h?h.t:c.t;s.state=1;d3.copy(s.p).addScaledVector(s.d,s.len);
          if(h&&s.mine)hurt(h.pl,50,s.by,'glove',d2.copy(s.d).setY(Math.max(s.d.y,0)+.42).normalize(),{knock:36});
          if(cv&&s.mine)hurtVehicle(cv,50,s.by,'glove');
          bonk(d3);
        }else if(far<=to){
          s.len=far;s.state=1;d3.copy(s.p).addScaledVector(s.d,far);bonk(d3);
          if(s.mine){
            if(wraw&&wb)plainly(()=>G.world?.chip?.(wraw,60,true));
            if(far<5)shove(o,d2.copy(s.d).multiplyScalar(-15));     // punch a wall and fly off it
          }
        }else{s.len=to;if(to>=13)s.state=1}
      }else if((s.len-=52*dt)<=0)return drop(s);
      s.p.addScaledVector(s.d,s.len);
    },
    draw(s){rope(s);face(s,s.d)}},
  // flies out on a rope, sticks, then somebody gets yanked
  plunger:{start(s){s.v.copy(s.d).multiplyScalar(68);s.life=.75;s.r=.2;s.stuck=0},
    step(s,dt){
      const o=owner(s);if(!o?.alive)return drop(s);
      if(s.state==1){                                 // pulling the owner
        if(reel(s,o,dt))drop(s);
      }else if(s.state==2){                           // the monke is on its way to you
        s.stuck+=dt;const q=G.target(s.target);if(!q?.alive||s.stuck>.45)return drop(s);
        centre(q,s.p);
      }else{
        const h=sweep(s,dt);face(s,s.v);
        if(h?.pl){
          s.state=2;s.target=h.pl.id;centre(h.pl,d2);eyeOf(o,d3).sub(d2);const l=d3.length();
          d3.normalize();d3.y+=.3;d3.normalize();
          if(s.mine)hurt(h.pl,35,s.by,'plunger',d3,{knock:clamp(l*1.7,8,30)});
          sound('plunger',s.p,{pitch:1.3});crumble(s);
        }else if(h?.veh){if(s.mine)hurtVehicle(h.veh,30,s.by,'plunger');s.state=1}
        else if(h?.wall){
          s.state=1;sound('plunger',s.p,{pitch:.8});crumble(s,.5);
          burst(smoke,s.p,6,3,2,()=>({s:.2,c:'#fff6e8',c2:'#c9b199',life:.3}));
        }else if(s.t>s.life)drop(s);
      }
    },draw(s){rope(s)}},
  wave:{start(s){s.v.copy(s.d).multiplyScalar(30);s.life=.4+s.delay},
    step(s,dt){
      if(s.t<s.delay){s.g.visible=false;return}
      s.g.visible=true;s.p.addScaledVector(s.v,dt);const k=(s.t-s.delay)/.4;
      s.g.scale.setScalar(.35+k*2.5);face(s,s.d);if(s.t>s.life)drop(s);
    },draw(s){if(s.t>s.delay)s.g.scale.z*=1-.8*Math.min(1,(s.t-s.delay)/.4)}},
  puddle:{start(s){s.life=3.2},
    step(s,dt){
      const k=Math.min(1,s.t*7)*Math.min(1,(s.life-s.t)*3);s.g.scale.set(1.35*k,1,1.35*k);
      if((s.tick-=dt)<0){
        s.tick=.13;const a=rr(0,6.28),r=rr(0,1);d3.set(s.p.x+Math.cos(a)*r,s.p.y+.15,s.p.z+Math.sin(a)*r);
        puff(d3,{v:vv.set(0,rr(2,3.5),0),s:rr(.18,.36)*k,heat:1.5,c:'#8f8296',life:rr(.25,.45)});
      }
      if(s.mine&&(s.zap=(s.zap??.15)-dt)<0){
        s.zap=.35;
        for(const q of G.targets())
          if(q.alive&&Math.abs(q.p.y-s.p.y)<.9&&Math.hypot(q.p.x-s.p.x,q.p.z-s.p.z)<1.3+q.r*.5)hurt(q,6,s.by,'flame',UP);
      }
      if(s.t>s.life)drop(s);
    }},
  piano:{start(s){s.life=2;s.g.shadow.visible=true;s.yaw=s.f()*6.28;sound('whistle',s.p)},
    step(s){
      const k=Math.min(1,s.t/.85),h=s.g.shadow;
      h.position.copy(s.p).y+=.1;h.material.opacity=.15+k*.45;h.scale.setScalar(.35+k*1.25);
      if(k<1)return;
      if(!s.state){                                   // the first crash
        s.state=1;h.visible=false;
        if(s.mine)for(const q of G.targets()){
          if(!q.alive||Math.hypot(q.p.x-s.p.x,q.p.z-s.p.z)>2.7||q.p.y>s.p.y+4||q.p.y<s.p.y-3)continue;
          hurt(q,q.id===s.by?100:130,s.by,'piano',d2.set(0,-1,0));
        }
        if(s.mine)for(const v of G.vehicles?.list||[])if(!v.dead&&Math.hypot(v.p.x-s.p.x,v.p.z-s.p.z)<2.7+v.r&&Math.abs(v.p.y-s.p.y)<4)hurtVehicle(v,130,s.by,'piano');
        sound('piano_chord',s.p);d2.copy(s.p).y+=.15;G.fx?.ring?.(d2,6,.45,'#fff',1);
        burst(smoke,d2,16,8,3,()=>({drag:4,s:rr(.3,.7),c:'#fff6e8',c2:'#c9b199',op:.7,life:rr(.5,.9)}));
        G.fx?.shake?.(clamp(1-G.cam.position.distanceTo(s.p)/35,0,.6));
        return;
      }
      if(s.t<1.35)return;
      s.p.y+=.6;boom(s,7,120,{knock:1.8});
    },
    draw(s){const k=Math.min(1,s.t/.85);const q=Math.min(1,s.t/.14),keys=s.g.keys;
      keys.visible=!!s.state;
      if(s.state){
        const w=s.t-.85;s.g.position.y+=1.25;s.g.rotation.set(0,s.yaw,.14+Math.sin(w*70)*.05*(1+w*2));s.g.scale.setScalar(1+w*.25);
        keys.children.forEach((c,i)=>{c.visible=(i+(s.t*18|0))%3>0});return;
      }
      // hangs in the air for a moment, then drops
      s.g.position.y+=1.25+10*(1-k*k*k*k);s.g.rotation.set(0,s.yaw,Math.sin(s.t*22)*.12*(1-k));s.g.scale.setScalar(q*(1.7-.7*q))}},
  blackhole:{start(s){s.v.copy(s.d).multiplyScalar(22);s.v.y+=3;s.life=9;s.r=.5},
    step(s,dt){
      if(!s.state){
        s.v.y-=13*G.grav*dt;const h=sweep(s,dt);s.g.rotation.y=s.t*8;
        if(h||s.t>1.1){if(h?.wall)s.p.addScaledVector(h.wall.n,1.3);else s.p.y+=.4;openHole(s);
          if(s.mine)explode(s.p,1.5,0,s.by,'suck')}        // tells the others where it opened
        return;
      }
      const k=(s.t-s.t0)/2.8;s.g.rotation.y+=dt*(6+k*16);
      s.g.scale.setScalar((.9+Math.min(1,k*6)*1.1+.08*Math.sin(s.t*19))*(k>.9?Math.max(.05,(1-k)*10):1));
      const R=13;
      for(const q of G.targets()){
        if(!q.alive||!(G.mine(q)||q.zombie&&G.isHost)||friend(s.by,q)||big(q)||G.vehicles?.of?.(q.id))continue;
        centre(q,d2);d3.copy(s.p).sub(d2);const l=d3.length();if(l>R)continue;
        const f=(q.id===s.by?24:46)*(1.15-l/R)*dt;d3.divideScalar(l||1);
        q.v.addScaledVector(d3,f);if(q.v.y<3&&s.p.y>q.p.y)q.v.y+=f*.5;
        if(l<2.4)q.v.multiplyScalar(Math.exp(-5*dt));q.ground=false;
      }
      for(const v of G.vehicles?.list||[])if(!v.dead&&G.vehicles.simulates(v)){
        d3.copy(s.p).sub(v.p);const l=d3.length();if(l<R)v.v.addScaledVector(d3.normalize(),30*(1.15-l/R)*dt);
      }
      if((s.tick-=dt)<0){
        s.tick=.035;const a=rr(0,6.28),r=rr(4,9);d2.set(Math.cos(a)*r,rr(-1.5,5),Math.sin(a)*r);
        d3.copy(d2).multiplyScalar(-2.6);d1.crossVectors(d2,UP).multiplyScalar(.9);d3.add(d1);
        const c=['#a35cff','#4be1ff','#ffcb1f','#fff6e6','#ff8a5c'][s.n++%5];
        cube(d2.add(s.p),{v:d3,s:rr(.15,.5),c,life:.42,g:0,b:0});
        if(s.n%2)spark(d2,{v:d3,s:1.2,line:1.3,c:'#d9b3ff',life:.34,g:0});
      }
      if(s.mine&&(s.bite=(s.bite??.3)-dt)<0){s.bite=.55;explode(s.p,3.2+k*2,0,s.by,'suck')}
      G.fx?.shake?.(dt*clamp(1.6-G.cam.position.distanceTo(s.p)/14,0,1));
      if(k>=1)boom(s,7.5,130,{knock:2.2});
    }},
};
function openHole(s){
  s.state=1;s.t0=s.t;s.v.set(0,0,0);s.tick=0;sound('blackhole_open',s.p);
  G.fx?.ring?.(s.p,7,.5,'#a35cff',0);
}
// the owner's client keeps telling where its black hole is
export function syncHole(by,p){
  const s=live.find(s=>s.type=='blackhole'&&s.by===by&&!s.mine);
  if(s){s.p.copy(p);if(!s.state)openHole(s)}
}
function turn(s){if(!s.back){s.back=true;s.hit.length=0}}
function strike(s,h,dmg,knock,head=1){
  crumble(s);
  if(!s.mine)return;
  d3.copy(s.v).normalize();d3.y=Math.max(d3.y,.1);
  if(h.pl)hurt(h.pl,dmg*(h.head?head:1),s.by,gunOf(s),d3,{head:h.head&&head>1,knock});
  else if(h.veh)hurtVehicle(h.veh,dmg,s.by,gunOf(s));
}
const crumbs=(s,n=8)=>burst(cube,s.p,n,5,6,i=>({c:i%2?'#e8a94f':'#8a4a22',s:rr(.05,.14),life:.6}));
const popBee=s=>{puff(s.p,{s:.25,c:'#ffe27a',c2:'#e8a01c',life:.25});burst(spark,s.p,3,6,5,()=>({c:'#ffcb1f',life:.16}))};
function popBubble(s){
  sound('pop',s.p,{vol:.5,pitch:1.5});G.fx?.bubblepop?.(s.p,.9);
}
function bonk(p){
  G.fx?.crumbs?.(p,1);
  sound('hit',p,{pitch:.7});G.fx?.ring?.(p,2,.22,'#fff',0);
  puff(p,{s:.5,heat:1.6,life:.14});burst(spark,p,9,13,10,()=>({s:1.1,line:1}));
}
// stretch the rope or spring between the hands and the thing
function rope(s){
  const r=s.g.rope,o=owner(s);if(!o)return;
  muzzle(o,d2);d3.copy(s.g.position).sub(d2);const l=d3.length();
  r.visible=l>.1;r.position.copy(d2);r.quaternion.copy(q1.setFromUnitVectors(Z,d3.divideScalar(l||1)));r.scale.set(1,1,l);
}
// where shots leave the gun. The view model reports the real tip for me
export const tip={on:false,p:V(),q:V()};
export function muzzle(p,out){
  const left=WEAPONS[p.w]?.two&&p.side,x=left?-.45:.45;
  if(p.id===G.me&&tip.on)return out.copy(left?tip.q:tip.p);
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  return out.set(p.p.x+(c*x-s*1.1)*p.scale,p.p.y+1.6*p.scale,p.p.z+(-s*x-c*1.1)*p.scale);
}

export function stepShots(dt){
  dt*=G.shotPace||1;                                      // slow motion for the locker's stage
  for(let i=live.length;i--;){
    const s=live[i];if(!s)continue;
    dye(s.dye);
    if(dt>0){
      if(s.p.y<-28){drop(s,true);continue}                               // fell off the map
      s.t+=dt;TYPES[s.type].step(s,dt);
      if(s.dye&&!s.done&&!TYPES[s.type].stays&&s.type!='wave'&&s.v.lengthSq()>36)G.fx?.shed?.(s.g.position,s.v,dt);
    }
    if(!s.done){place(s);TYPES[s.type].draw?.(s)}
  }
  dye(0);
}
// ---- shooting at, pushing and blowing up things in the air
// closest shootable along a ray, for hitscan guns
const sh={t:0,s:null};
export function rayShots(o,d,max,by){
  sh.s=null;sh.t=max;
  for(const s of live){
    const T=TYPES[s.type];if(!T.size||s.by===by&&s.type!='jam'&&s.type!='bubble'&&!T.own)continue;
    if(s.by===by&&s.t<.15)continue;
    d2.copy(s.p).sub(o);if(T.up&&s.state)d2.y+=T.up;
    const t=d2.dot(d);if(t<0||t>sh.t||d2.lengthSq()-t*t>T.size*T.size)continue;
    sh.t=t;sh.s=s;
  }
  return sh.s?sh:null;
}
// pop it here. If it is not mine, a shot event naming its owner and number asks the owner to pop it
export function shootDown(s,by){
  if(s.mine)return shotDown(s);
  const p=G.players.get(by);if(!p)return;
  eyeOf(p,d2);drop(s);
  G.send('shot',{id:by,w:gunOf(s),o:arr(d2),d:[0,0,1],s:s.seed,x:s.by});
}
const shotDown=s=>{const was=dye(s.dye);TYPES[s.type].shot(s);dye(was)};
export function popShot(type,by,seed){
  const s=live.find(s=>gunOf(s)===type&&s.by===by&&s.seed===seed);
  if(!s||!TYPES[s.type].shot)return;
  if(s.mine)shotDown(s);else drop(s);
}
// boom box: everything in the cone flies back where it came from
const PUSH=new Set(['rpg','nuke','toaster','freeze','bees','bubble','disco','jam','boomerang','blackhole']);
export function pushShots(o,d,R,cone,by){
  for(const s of live){
    if(!PUSH.has(s.type)||s.by===by||s.type=='blackhole'&&s.state)continue;
    d2.copy(s.p).sub(o);const l=d2.length();if(l>R||d2.dot(d)<l*cone)continue;
    const sp=Math.max(20,s.v.length());s.v.copy(d).multiplyScalar(sp);s.v.y+=2;
    s.skip=null;s.life+=.8;s.target=s.by;if(s.type=='jam'){s.state=0;s.p.y+=.3}if(s.type=='boomerang')turn(s);
    burst(spark,s.p,5,8,7,()=>({c:'#4be1ff'}));
  }
}
// a trampoline: what falls onto it (not its owner's own) goes back the way it came
export function sendBack(at,R,by,f){
  for(const s of live){
    if(!PUSH.has(s.type)||s.by===by||s.v.y>=0||s.type=='blackhole'&&s.state||d2.copy(s.p).addScaledVector(s.v,.04).distanceTo(at)>R)continue;
    s.v.multiplyScalar(-1);s.skip=null;s.life+=1.5;s.target=s.by;if(s.type=='jam'){s.state=0;s.p.y+=.4}if(s.type=='boomerang')turn(s);
    f(s);
  }
}
// an explosion elsewhere ended somebody's shot: remove the copy nearest to it. Jam jars caught in it go off too
export function onBlast(p,d){
  if(d.w=='suck')return syncHole(d.by,p);
  let best=null,bd=14;
  for(const s of live)if(!s.mine&&s.by===d.by&&gunOf(s)===d.w&&!TYPES[s.type].stays){const l=s.p.distanceTo(p);if(l<bd){bd=l;best=s}}
  if(best)drop(best,true);
  for(const s of live)if(s.mine&&s.type=='jam'&&s.p.distanceTo(p)<d.r)s.life=Math.min(s.life,s.t+.12);
}
// ---- the packs bring their own. look:[mesh, toy stand in, size], cap: most at once, push: the boom box can send it back
for(const w in MORE)for(const k in MORE[w].shots||{}){
  const T=TYPES[k]=MORE[w].shots[k];
  T.w=w;LOOK[k]=T.look||['banana','slice',1];CAP[k]=T.cap||12;if(T.push)PUSH.add(k);
}
// [mesh, size] of what flies out of weapon w, for the locker. null when it is a bullet or something without a mesh of its own
export const flier=w=>{for(const k in TYPES){const T=TYPES[k],L=LOOK[k];if((T.w||k)===w&&!T.make&&L)return[L[0],L[2]]}return null};
Object.assign(kit,{live,owners,add,drop,reel,sweep,bounce,face,boom,strike,owner,rope,muzzle,hitCar,rayShots,shootDown,pushShots,sendBack,basic,shared,toys:TOYS,EDGE});
