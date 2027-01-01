const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
let seed=7;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+R()*(b-a);
const mc={};const M=(c,o={})=>{const k=c+JSON.stringify(o);return mc[k]||(mc[k]=new T.MeshLambertMaterial({color:c,...o}))};
const B=(c,o={})=>new T.MeshBasicMaterial({color:c,...o});
const add=(g,geo,mat,p=[0,0,0],r=[0,0,0],s=[1,1,1])=>{const m=new T.Mesh(geo,typeof mat==='object'?mat:M(mat));m.position.set(...p);m.rotation.set(...r);m.scale.set(...(Array.isArray(s)?s:[s,s,s]));m.castShadow=m.receiveShadow=true;g.add(m);return m};
const box=(g,c,w,h,d,p,r)=>add(g,new T.BoxGeometry(w,h,d),c,p,r);
const sph=(g,c,r,p,s)=>add(g,new T.SphereGeometry(r,24,18),c,p,[0,0,0],s);
const cyl=(g,c,a,b,h,p,r)=>add(g,new T.CylinderGeometry(a,b,h,20),c,p,r);
const tor=(g,c,a,b,p,r)=>add(g,new T.TorusGeometry(a,b,12,28),c,p,r);
const limb=(g,c,a,b,r0,r1)=>{const d=b.clone().sub(a),m=add(g,new T.CylinderGeometry(r1,r0,d.length(),14),c);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m};
const INK='#231a3a',YEL='#ffcb1f';
const TEAM={pink:'#f0377e',blue:'#2f6df6',lime:'#ff8a1e'};
let scene,cam,FXL=[];const puf=(x,y,z,sz,o={})=>FXL.push({p:V(x,y,z),sz,rot:(R()-.5)*1.2,seed:R()*4,...o});
function glow(p,s,c,o=1){const k=document.createElement('canvas');k.width=k.height=128;const x=k.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const m=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(k),blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:o,fog:false}));m.position.copy(p);m.scale.set(s,s,1);scene.add(m)}
function setup(top,bot,fog=[70,230],sun=[40,70,35]){FXL=[];scene=new T.Scene();const k=document.createElement('canvas');k.width=4;k.height=512;const x=k.getContext('2d'),g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,top);g.addColorStop(.72,bot);x.fillStyle=g;x.fillRect(0,0,4,512);const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;scene.background=t;scene.fog=new T.Fog(bot,...fog);
 scene.add(new T.HemisphereLight('#dff3ff','#c98a6a',1.25));const s=new T.DirectionalLight('#fff0d0',3.1);s.position.set(...sun);s.castShadow=true;s.shadow.mapSize.set(4096,4096);Object.assign(s.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:220});s.shadow.bias=-.0006;s.shadow.normalBias=.06;scene.add(s);scene.add(s.target)}
function blocks(list){const m=new T.InstancedMesh(new T.BoxGeometry(.98,.98,.98),new T.MeshLambertMaterial(),list.length),o=new T.Object3D(),c=new T.Color();list.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.rotation.set(...(b[4]||[0,0,0]));o.scale.setScalar(b[5]||1);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(b[3]))});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
function building(X,Z,w,d,h,col,win,hits=[]){const L=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let z=0;z<d;z++){const e=x==0||z==0||x==w-1||z==d-1,fl=y%5==0||y==h-1;if(!e&&!fl)continue;const px=X+x-w/2+.5,pz=Z+z-d/2+.5,py=y+.5;let cut=false,near=false;for(const H of hits){const q=Math.hypot(px-H[0],py-H[1],pz-H[2])+rr(-.7,.7);if(q<H[3])cut=true;else if(q<H[3]+1.1)near=true}
  if(cut){if(R()<.5){const H=hits[0],k=rr(1.2,2.4);L.push([H[0]+(px-H[0])*k+rr(-2,2),Math.max(.4,H[1]+(py-H[1])*k+rr(-4,3)),H[2]+(pz-H[2])*k+rr(-2,2),e?col:'#8d7f99',[R()*6,R()*6,R()*6],rr(.4,.95)])}continue}
  const c=e?(x==0||x==w-1?z:x):0,n=(x==0||x==w-1)?d:w,cor=(x==0||x==w-1)&&(z==0||z==d-1);const isW=e&&!cor&&!fl&&y%5>=2&&y%5<=3&&c%3!=0&&c<n-1;
  const cc=new T.Color(near?'#5b4a63':!e?'#b9aec2':isW?win:fl&&e?'#fff6e6':col);cc.offsetHSL(0,0,rr(-.018,.018));L.push([px,py,pz,cc])}
 blocks(L)}
function palm(x,z,h=6){const g=new T.Group();let p=V(0,0,0);for(let i=0;i<6;i++){const q=V(Math.sin(i*.35)*.5,h*(i+1)/6,0);limb(g,i%2?'#a8663c':'#8f5230',p,q,.3-.02*i,.26-.02*i);p=q}for(let i=0;i<8;i++){const a=i/8*6.28,l=add(g,new T.ConeGeometry(.5,3.2,4),i%2?'#1fa67a':'#178a68');l.scale.set(1,1,.25);const d=V(Math.cos(a),-.25,Math.sin(a)).normalize();l.quaternion.setFromUnitVectors(V(0,1,0),d);l.position.copy(p).addScaledVector(d,1.5)}for(let i=0;i<3;i++)sph(g,YEL,.25,[p.x+Math.cos(i*2)*.4,p.y-.35,Math.sin(i*2)*.4],[1,1.5,1]);g.position.set(x,0,z);scene.add(g)}
function boom(x,y,z,s,smoke=1){const g=new T.Group();
 if(smoke)for(let i=0;i<20;i++){const v=V(rr(-1,1),rr(-.5,1.1),rr(-1,1)).normalize().multiplyScalar(s*rr(.7,1.35));puf(x+v.x,y+v.y+s*.25,z+v.z,s*rr(.75,1.25),{age:rr(.2,.56),heat:0,cl:'#8d7f9c',cd:'#4a3c5e',op:.9})}
 for(let i=0;i<13;i++){const v=V(rr(-1,1),rr(-.8,1),rr(-1,1)).normalize().multiplyScalar(s*rr(.15,.85));puf(x+v.x,y+v.y,z+v.z,s*rr(.8,1.3),{age:rr(.08,.4),heat:rr(.9,1.25),op:.95})}
 for(let i=0;i<16;i++){const v=V(rr(-1,1),rr(-.5,1),rr(-1,1)).normalize();const m=limb(g,B(i%2?'#ffcb1f':'#ff7a1e'),v.clone().multiplyScalar(1.5),v.clone().multiplyScalar(rr(2,3)),.05,.004);m.castShadow=false}
 g.position.set(x,y,z);g.scale.setScalar(s);scene.add(g);glow(V(x,y,z),s*8,'rgba(255,150,40,.6)')}
function tracer(a,b,c='#fff3a0',r=.05){const A=V(...a),D=V(...b);for(let i=0;i<5;i++){const t=i/5+.05;const m=limb(scene,B(c),A.clone().lerp(D,t),A.clone().lerp(D,t+.11),r,r);m.castShadow=false}}
function rocket(p,d,s=1){const g=new T.Group();cyl(g,'#fff6e6',.2,.2,1,[0,0,0],[1.57,0,0]);add(g,new T.ConeGeometry(.22,.5,16),'#f0377e',[0,0,.75],[1.57,0,0]);for(const r of[0,1.57])box(g,'#f0377e',.8,.06,.35,[0,0,-.4],[0,0,r]);add(g,new T.ConeGeometry(.2,1.2,12),B('#ffb01f'),[0,0,-1.1],[-1.57,0,0]);g.quaternion.setFromUnitVectors(V(0,0,1),V(...d).normalize());g.position.set(...p);g.scale.setScalar(s);scene.add(g);const D=V(...d).normalize();for(let i=0;i<26;i++){const q=V(...p).addScaledVector(D,-(1.5+i*.42)*s);puf(q.x+rr(-.15,.15),q.y+rr(-.1,.2),q.z+rr(-.15,.15),(.35+i*.045)*s,{age:.1+i*.024,heat:i<4?1:0,cl:'#ffffff',cd:'#c9c2dc',op:.9})}}
function ball(p,c){const g=new T.Group();const m=add(g,new T.SphereGeometry(1.9,28,20),new T.MeshLambertMaterial({color:'#bdf3ff',transparent:true,opacity:.28}),[0,1.9,0]);m.castShadow=false;for(const r of[[0,0,0],[0,1.57,0],[1.57,0,0]])tor(g,c,1.9,.09,[0,1.9,0],r);monke({c,p:[0,.45,0],s:.82,to:g,hands:[[-1,2.5,.4],[1,1.2,.9]],feet:[[-.4,.2,.6],[.4,.2,-.5]],hat:'helmet',mouth:1});g.position.set(...p);scene.add(g);return g}
function crane(x,y,z,l=26){const g=new T.Group();for(let i=0;i<8;i++)box(g,i%2?INK:YEL,1,1,1,[0,i+.5,0]);for(let i=-6;i<l;i++)box(g,i%2?INK:YEL,.99,.55,.7,[i,8.3,0]);box(g,'#f0377e',2,1.8,1.8,[-5.5,7.6,0]);cyl(g,INK,.06,.06,9,[l-3,3.7,0]);sph(g,INK,1.9,[l-3,-1.6,0]);g.position.set(x,y,z);scene.add(g);return g}
function world(o={}){const hits=o.hits||{};const gr='#f2dcc0';
 cyl(scene,o.ground||gr,46,42,3,[0,-1.5,0]);cyl(scene,'#b56a4c',42,25,12,[0,-9,0]);cyl(scene,'#8e4a45',25,8,10,[0,-20,0]);
 if(!o.ground){box(scene,'#4d4463',92*.9,.08,7,[0,.03,0]);box(scene,'#4d4463',7,.08,92*.9,[0,.035,0]);for(let i=-9;i<10;i++){if(Math.abs(i)<3)continue;box(scene,'#fff6e6',2,.05,.35,[i*4,.09,0]);box(scene,'#fff6e6',.35,.05,2,[0,.09,i*4])}cyl(scene,'#fff6e6',12,12,.14,[0,.06,0])}
 building(0,0,11,11,o.tall??25,'#ffb52e','#3b2b66',hits.bank);building(-22,-20,13,11,17,'#f5547f','#4be1ff',hits.arcade);building(22,-21,12,12,20,'#fff0d8','#2f9fd0',hits.hotel);building(-23,20,14,12,9,'#ff7f3d','#3b2b66',hits.garage);building(22,21,9,9,13,'#23a99b','#fff3b0',hits.silo);building(-34,-2,7,8,12,'#8c5cf0','#ffe27a');building(35,0,7,7,15,'#4c8df5','#fff3b0');
 if(!o.nocrane)crane(0,o.tall??25,0);banana(scene,[-22,20.5,-20],3.2,[0,.2,0]);cyl(scene,'#8d93a8',.4,.4,3,[-22,18,-20]);
 // hotel pool, silo rocket, bridge
 box(scene,'#4be1ff',6,.3,6,[22,20.1,-21]);const n=G.nuke();n.position.set(22,15.5,21);n.rotation.x=-1.57;n.scale.setScalar(3);scene.add(n);
 for(let i=0;i<20;i++)if(!(o.brk&&i>8&&i<13))box(scene,i%2?'#8d5a3a':'#a86d46',.9,.2,2.4,[-15.5+i*1.62,14-Math.sin(i/19*3.14)*1.8,-20]);
 [[-10,-34],[9,-35],[-38,11],[37,12],[-10,33],[10,34],[-12,12],[12,-12],[12,13],[-12,-11],[33,-26],[-34,-28],[33,32]].forEach(p=>palm(...p,rr(5,7.5)));
 for(const[x,z]of[[-16,5],[16,-6],[5,18],[-5,-26]]){cyl(scene,INK,1.9,2.1,.4,[x,.2,z]);cyl(scene,B('#4be1ff'),1.5,1.5,.1,[x,.45,z])}
 if(!o.nocars){buggy([-12,0,26],[0,.7,0],'#2f6df6');tank([12,0,4],[0,-.8,0],'#f0377e')}}
function clouds(n=14){for(let i=0;i<n;i++){const a=R()*6.28,d=rr(75,130),y=rr(-15,38);for(let j=0;j<9;j++)puf(Math.cos(a)*d+j*2.6-10,y+rr(-1,1.6),Math.sin(a)*d+rr(-3,3),rr(5,8.5),{age:rr(.05,.2),ink:0,cl:'#ffffff',cd:'#d9e4f4',op:.92})}}
const look=(p,t,f)=>{cam=new T.PerspectiveCamera(f,innerWidth/innerHeight,.05,500);cam.position.set(...p);cam.lookAt(...t)};
const SK=['#1596d6','#ffd9b0'];
function mushroom(x,z,s){const g=new T.Group(),q=(a,b,c,r,o)=>puf(x+a*s,b*s,z+c*s,r*s,o);
 for(let i=0;i<46;i++){const y=i*.3,a=R()*6.28,w=1+Math.pow(Math.abs(y-6)/6,2)*1.3;q(Math.cos(a)*w*.7,y,Math.sin(a)*w*.7,rr(1.3,2),{age:rr(.2,.4),heat:rr(.6,1.05),cl:'#ffc9a0',cd:'#6b2f4a',op:.85})}
 for(let i=0;i<64;i++){const a=R()*6.28,b=rr(-.7,1.5),w=6*Math.cos(b)*rr(.7,1);q(Math.cos(a)*w,14+Math.sin(b)*3.8,Math.sin(a)*w,rr(3,4.4),{age:rr(.12,.42),heat:b<0?rr(.4,.8):rr(.75,1.25),cl:'#ffd2a8',cd:'#7a2c50',op:.85})}
 for(let i=0;i<70;i++){const a=i/70*6.28,w=rr(7,13);q(Math.cos(a)*w,rr(.3,1.6),Math.sin(a)*w,rr(1.5,2.8),{age:rr(.2,.55),cl:'#ffe9cf',cd:'#b0705f',op:.7})}
 g.position.set(x,0,z);g.scale.setScalar(s);const t=new T.Mesh(new T.RingGeometry(8.9,9.7,80),new T.MeshBasicMaterial({color:'#fff3c0',transparent:true,opacity:.55,side:2,depthWrite:false}));t.rotation.x=1.57;t.position.y=9.5;g.add(t);scene.add(g);glow(V(x,13*s,z),48*s,'rgba(255,190,70,.5)')}
const S={
 fps(){setup(...SK);world({hits:{bank:[[3,13,5,5.2]],arcade:[[-17,8,-15,4]]},nocars:1});clouds();
  boom(4,13,7,3.2);boom(-15.5,8,-14,2);rocket([11,9.5,14],[-7,3.2,-7],1.1);
  monke({c:TEAM.blue,p:[11,7.5,16],r:[.2,-2.3,0],jet:2,gun:'rpg',hat:'helmet',gp:[.7,1.7,.4],hands:[[-.4,1.5,1],[.8,1.5,.5]],feet:[[-.5,.2,-.4],[.5,.1,.2]]});
  monke({c:TEAM.pink,p:[-4.5,0,19.5],r:[0,.55,.05],gun:'shotgun',hat:'goggles',angry:1,mouth:.9,gp:[.5,1.3,.9],hands:[[0,1.2,1.5],[.6,1.2,.8]],feet:[[-.5,.3,.7],[.5,.15,-.5]]});
  monke({c:TEAM.lime,p:[-10,4.5,12],r:[.3,.9,.4],hat:'cone',mouth:1.1,hands:[[-1.3,2.5,.3],[1.3,1.9,1.1]],feet:[[-.6,.3,.5],[.5,.1,-.5]]});
  monke({c:TEAM.pink,p:[7.5,.1,3.5],r:[0,-.3,0],gun:'sniper',hat:'shades',gp:[.4,1.5,.8],hands:[[0,1.4,1.7],[.5,1.4,.6]],s:1});
  buggy([14,1.6,8],[-.25,-.9,.15],TEAM.blue);tracer([1.3,2.1,26],[-3.8,1.7,20.5]);tracer([1.3,2.1,26],[-9,5.5,12.5],'#fff3a0',.06);
  look([.4,2.6,30],[.6,6,0],74);const g=new T.Group();scene.add(cam);cam.add(g);const w=G.minigun();w.scale.setScalar(.34);w.position.set(.52,-.44,-.75);w.rotation.set(.08,3.14+.17,0);g.add(w);hold(w,'minigun',TEAM.blue);add(g,new T.ConeGeometry(.16,.5,7),B('#fff3a0'),[.35,-.33,-1.85],[-1.57,0,0]);add(g,new T.OctahedronGeometry(.16,0),B('#ff9a1f'),[.36,-.34,-1.65])},
 nuke(){setup('#5b1f6e','#ff9a4d',[60,210]);world({tall:9,nocrane:1,hits:{bank:[[2,9,3,6]],arcade:[[-17,12,-16,7]],hotel:[[17,13,-17,6]]},nocars:1,brk:1});mushroom(0,-12,1.75);
  const d=[];for(let i=0;i<260;i++){const a=rr(0,6.28),q=rr(6,40);d.push([Math.cos(a)*q,rr(2,34),Math.sin(a)*q-8,['#ffb52e','#f5547f','#fff0d8','#8c5cf0'][i%4],[R()*6,R()*6,R()*6],rr(.5,1.5)])}blocks(d);
  const rag=(c,p,r,hat,s=1.3)=>monke({c,p,r,hat,s,mouth:1.5,hands:[[-1.5,2.4,.3],[1.5,2.6,.2]],feet:[[-.9,.1,.5],[.9,.3,-.3]]});
  rag(TEAM.pink,[-9,8,25],[-.5,.5,.7],'goggles');rag(TEAM.lime,[9,11,24],[-.3,-.4,-.9],'cone');rag(TEAM.blue,[2.5,4,31],[-.7,.1,.3],'helmet');buggy([-15,15,12],[.8,.4,1.1],TEAM.blue);
  look([0,4,42],[0,14,0],66)},
 meteor(){setup(...SK,[90,260]);world({hits:{hotel:[[17,16,-17,5]]}});boom(17,15,-15,3);boom(-20,10,16,1.6);
  const g=monke({c:TEAM.blue,p:[-9,41,20],r:[.9,2.2,.15],s:2.6,hat:'helmet',angry:1,hands:[[-1.5,2.7,.9],[1.5,2.7,.9]],feet:[[-.6,0,-.3],[.6,.1,-.5]],look:[-.7,0,0]});
  for(let i=0;i<46;i++){const t=i/46,w=1.2+t*1.4;puf(-11-t*11+rr(-w,w),44.5+t*14+rr(-w,w),21-t*3+rr(-w,w),rr(2,2.9)*(1+t*1.1),{age:.08+t*.6,heat:1.3-t*.9,cl:'#c9b8c4',cd:'#4a3a52',op:.85})}
  for(const[r,w]of[[6,.35],[3.6,.25]])tor(scene,B('#ffffff'),r,w,[9,.5,17],[1.57,0,0]);cyl(scene,B('#f0377e',{transparent:true,opacity:.45}),5.8,5.8,.1,[9,.35,17]);
  look([-18,62,38],[3,16,1],58)},
 map(){setup(...SK,[150,420]);world();clouds(18);crane;look([34,92,78],[-9,0,2],36)},
 hero(){setup(...SK);world({hits:{bank:[[2,15,5,5]],hotel:[[17,9,-16,4]]},nocars:1});clouds();boom(3,15,8,3.6);boom(17,8,-14,2.4);rocket([-9,20,10],[1,-.35,-.2],1.3);
  monke({c:TEAM.pink,p:[8.6,5.4,23],r:[-.05,-.35,-.14],s:2.35,jet:2,gun:'rpg',hat:'goggles',angry:1,mouth:1,gp:[.75,1.95,.45],gr:[-.1,-.25,0],hands:[[-1.3,2.2,1],[.85,1.55,.75]],feet:[[-.7,.2,.5],[.5,.1,-.5]]});
  monke({c:TEAM.blue,p:[-9,3,22],r:[0,.5,-.2],gun:'minigun',hat:'helmet',s:1.3,jet:2,hands:[[-.2,1.2,1],[.7,1.1,.5]],gp:[.5,1.1,.6]});
  buggy([0,1.2,17],[-.3,.5,.1],TEAM.lime);look([2,7,38],[1.5,10.5,0],58)},
 crew(){setup('#ffcb1f','#ffcb1f',[500,900],[18,40,38]);cyl(scene,'#ffb800',300,300,.2,[0,-.1,0]);
  monke({c:TEAM.blue,p:[-9,0,0],r:[0,.25,0],hat:'helmet',gun:'minigun',s:2.1,angry:1,hands:[[.1,1,1.3],[.9,1,.6]],gp:[.7,1,.7]});
  monke({c:TEAM.pink,p:[-3,.0,0],r:[0,.1,0],hat:'goggles',gun:'rpg',jet:1,s:1.9,mouth:.9,gp:[.75,1.95,.2],gr:[-.35,0,0],hands:[[-1.2,2.6,.6],[.85,1.6,.6]]});
  monke({c:'#7c3df0',fur:'#a7a3bd',p:[3,0,0],r:[0,-.15,0],hat:'shades',gun:'sniper',s:1.85,mouth:.25,gp:[1.05,1.55,.4],gr:[-1.35,0,0],hands:[[-1,.9,.4],[1.05,1.3,.5]]});
  monke({c:TEAM.lime,fur:'#4a3a6e',p:[9,0,0],r:[0,-.3,0],hat:'cone',s:1.9,mouth:1.2,hands:[[-1.2,2.5,.5],[1.1,1.2,.9]],extra(g){const n=G.nuke();n.position.set(-1.2,3.3,.4);n.rotation.set(0,.9,0);n.scale.setScalar(.75);g.add(n);const j=G.jam();j.position.set(1.15,1.7,.55);j.scale.setScalar(.7);g.add(j)}});
  look([0,4.4,21],[.3,3.7,0],32)},
 guns(){setup('#ffcb1f','#ffcb1f',[500,900],[8,30,30]);scene.background=null;const k=['minigun','rpg','sniper','shotgun','glove','boomerang','jam','bees','flame','blackhole','piano','nuke'];const hw=6,hh=6*innerHeight/innerWidth;cam=new T.OrthographicCamera(-hw,hw,hh,-hh,.1,100);cam.position.set(0,0,40);k.forEach((n,i)=>{const g=G[n](),w=new T.Group();w.add(g);const b=new T.Box3().setFromObject(g),c=b.getCenter(V()),z=b.getSize(V());g.position.sub(c);w.rotation.set(n=='piano'?.5:.32,n=='jam'?.65:n=='piano'?-.95+1.9:1.15,0,'XYZ');if(n=='piano')w.rotation.set(.55,-.75,0);w.scale.setScalar(n=='jam'||n=='piano'||n=='blackhole'||n=='glove'||n=='nuke'||n=='boomerang'?(n=='jam'?1.25:n=='piano'?1.45:1.9)/Math.max(z.x,z.y,z.z):2.55/z.z);const cw=hw*2/4,ch=hh*2/3;w.position.set(-hw+cw*(i%4+.5),hh-ch*(Math.floor(i/4)+.5),0);scene.add(w)})},
 rides(){setup('#2f6df6','#2f6df6',[500,900],[20,40,30]);cyl(scene,'#255be0',300,300,.2,[0,-.1,0]);buggy([-12.3,0,0],[0,.6,0],TEAM.lime);tank([-4.2,0,-.5],[0,.55,0],TEAM.pink);chopper([5,1,-1],[.05,.7,0],'#23a99b');ball([12.6,0,0],YEL);look([0,15,28],[0,2.2,0],23)},
 move(){setup(...SK,[60,200]);box(scene,'#f2dcc0',140,30,30,[0,-15,0]);building(13,-3,10,8,13,'#f5547f','#4be1ff');building(-34,-16,12,8,12,'#8c5cf0','#ffe27a');building(-14,-20,12,8,9,'#23a99b','#fff3b0');building(34,-9,11,8,10,'#ffb52e','#3b2b66',[[29,8,-5,3.5]]);clouds(20);for(const x of[-26,-4,24])palm(x,-8,6);
  const r=1.57,C=TEAM.pink,s=1.5;
  monke({c:C,p:[-20,0,3],r:[.45,r,0],s,hat:'goggles',jet:1,hands:[[-.7,.2,1.4],[.7,.5,1.2]],feet:[[-.4,.1,-.7],[.4,.5,.2]],look:[-.4,0,0]});
  monke({c:C,p:[-9,3,3],r:[.15,r-.35,0],s,hat:'goggles',jet:1,mouth:1,hands:[[-1.4,1.8,-.5],[1.4,1.8,-.4]],feet:[[-.4,.2,.6],[.4,.1,-.5]]});
  monke({c:C,p:[5,6.3,3],r:[0,r,0],s,hat:'goggles',jet:1,mouth:1,hands:[[-.5,1.9,1.5],[.5,1.3,1.5]],feet:[[-.4,.4,.9],[.4,.1,.7]]});
  monke({c:C,p:[13,16,3],r:[.1,r-.45,0],s,hat:'goggles',jet:2,mouth:1,hands:[[-1.3,2.3,0],[1.3,2.3,.1]]});
  monke({c:C,p:[26,13,3],r:[.35,r-.4,0],s,hat:'goggles',jet:1,gun:'rpg',angry:1,gp:[.75,1.9,.4],gr:[.35,0,0],hands:[[-1,1.2,1],[.8,1.5,.6]]});
  const P=[[-18,2,3],[-14,5,3],[-9,6.5,3],[-3,7.6,3],[4,8.5,3],[6,11,3],[9,16,3],[13,20,3],[19,19,3],[26,16,3]].map(p=>V(p[0],p[1],p[2]-1.5));const q=new T.CatmullRomCurve3(P);for(let i=0;i<64;i++){const a=q.getPoint(i/64),b=q.getPoint((i+.5)/64);limb(scene,B('#ffffff'),a,b,.12,.12).castShadow=false}
  for(const p of[[-16.5,.3,3],[8,9.3,3]])for(let i=0;i<16;i++)puf(p[0]+rr(-1,1),p[1]+rr(0,.8),p[2]+rr(-.5,1),rr(.6,1.1),{age:rr(.1,.5),cl:'#ffffff',cd:'#d9c3b0',op:.85});boom(29,8.5,-2,2);look([3,10,45],[3,9,0],40)}
};
const SKN=['','Bubblegum drip','Disco','Lava','Aquarium','Galaxy','Thunder','Liquid gold'];
Object.assign(S,{
 skins(){setup('#1c1230','#1c1230',[500,900],[8,30,30]);scene.background=null;const hw=8,hh=8*innerHeight/innerWidth;cam=new T.OrthographicCamera(-hw,hw,hh,-hh,.1,100);cam.position.set(0,0,40);['shotgun','sniper','rpg','minigun','rpg','minigun','shotgun','minigun'].forEach((n,i)=>{const g=G[n](i+1>7?0:i+1),w=new T.Group();if(i>6)return;w.add(g);const b=new T.Box3().setFromObject(g),c=b.getCenter(V()),z=b.getSize(V());g.position.sub(c);w.rotation.set(.3,1.05,0,'XYZ');w.scale.setScalar(3.7/z.z);w.position.set(-hw+4*(i%4+.5)+(i>3?2:0),hh-(i>3?1.5:.5)*hh,0);scene.add(w)})},
 fits(){setup('#7c3df0','#7c3df0',[500,900],[18,40,38]);cyl(scene,'#6a2fd8',300,300,.2,[0,-.1,0]);const A={c:TEAM.blue,s:1.6};
  monke({...A,fit:'banana',p:[-11.4,0,0],r:[0,.3,0],mouth:1.1,hands:[[-1.2,1.9,.3],[1.2,1.0,.4]]});monke({...A,c:'#35c46a',fit:'dino',p:[-5.7,0,0],r:[0,.2,0],mouth:.8,hs:['open','open'],hands:[[-.95,1.5,.5],[.95,1.5,.5]]});monke({...A,fit:'space',fur:'#a7a3bd',p:[0,0,0],mouth:.2,jet:1,hands:[[-.9,.8,.35],[1.0,2.1,.3]],hs:['fist','open']});monke({...A,c:'#e3264a',fit:'king',hat:'crown',fur:'#5a2f52',p:[5.7,0,0],r:[0,-.2,0],mouth:.2,angry:1,hands:[[-.6,1.0,.55],[.6,1.0,.55]]});monke({...A,c:'#ff5a1f',avskin:3,p:[11.4,0,0],r:[0,-.3,0],mouth:1,angry:1,hands:[[-1.2,1.7,.5],[1.2,1.7,.5]]});look([0,5.2,31],[0,3.1,0],22.5)},
 splat(){setup('#2f6df6','#2f6df6',[500,900],[14,40,34]);cyl(scene,'#2a62e6',300,300,.2,[0,-.1,0]);const C=TEAM.pink,X=[-12.4,-6.2,0,7.4];
  monke({c:C,p:[X[0]+.5,0,0],r:[0,.5,.0],s:1.7,hat:'cone',mouth:.3});
  {const g=monke({c:C,p:[X[1],0,0],r:[-.15,.5,-.3],s:1.7,hat:'cone',mouth:1.5,eye:0,hands:[[-1.2,1.9,.3],[1.2,2.1,.1]],feet:[[-.5,.1,.5],[.5,.4,.3]]});g.scale.set(2,1.35,1.9);for(let i=0;i<9;i++){const a=i*.7;const m=limb(scene,B(i%2?'#ffcb1f':'#fff'),V(X[1]+.2+Math.cos(a)*1.1,2+Math.sin(a)*1.1,2.3),V(X[1]+.2+Math.cos(a)*rr(1.9,2.6),2+Math.sin(a)*rr(1.9,2.6),2.3),.11,.01);m.castShadow=false}}
  {const g=monke({c:C,p:[X[2],0,0],r:[0,.3,0],s:2.15,hat:'cone',mouth:1.5,hands:[[-1.35,1.6,.4],[1.35,1.6,.4]],feet:[[-.6,.1,.3],[.6,.1,.3]]});g.scale.set(2.5,2.1,2.5);g.traverse(m=>{if(m.userData.main){m.material=toon();m.material.userData.u.uF.value=.5}})}
  for(let i=0;i<34;i++){const a=rr(0,6.28),q=rr(.2,2.3);puf(X[3]+Math.cos(a)*q,2.7+Math.sin(a)*q*.9,rr(-1.4,.4),rr(1,1.9),{age:rr(.12,.45),heat:q<1?1.1:0,cl:i%3?'#ff9cc4':'#ffe9a8',cd:i%3?'#d81f63':'#f2a51a',op:.9})}
  for(let i=0;i<18;i++){const a=i/18*6.28+rr(-.1,.1),q=rr(2.3,4.1);banana(scene,[X[3]+Math.cos(a)*q,3+Math.sin(a)*q*.8,rr(.2,1.6)],rr(.42,.6),[R()*6,R()*6,R()*6])}
  for(let i=0;i<14;i++){const a=i/14*6.28;const m=limb(scene,B(i%2?'#ffcb1f':'#fff'),V(X[3]+Math.cos(a)*2,2.8+Math.sin(a)*1.9,-1.2),V(X[3]+Math.cos(a)*rr(3.6,5),2.8+Math.sin(a)*rr(3.2,4.2),-1.2),.16,.01);m.castShadow=false}
  const ps=monkeParts({c:C,p:[0,0,0],hat:'cone',fur:undefined}).filter(p=>p.o.tag=='hat');const h=bake(ps,.03);h.scale.setScalar(1.7);h.rotation.set(.4,0,-.6);h.position.set(X[3]-1.6,1.2,2);scene.add(h);const gl=bake(monkeParts({c:C}).filter(p=>p.o.tag=='shoe'),.03);gl.scale.setScalar(1.7);gl.rotation.set(-.4,.7,.5);gl.position.set(X[3]+.3,.1,2.6);scene.add(gl);
  look([0,5.2,27],[0.4,2.9,0],27)},
 podium(){setup(...SK);world({hits:{bank:[[2,15,5,6]],hotel:[[17,9,-16,4]]},nocars:1});clouds();const pd=(x,h,c)=>scene.add(Object.assign(bake([P(U(.0,Bx([x,h/2,24],[2.1,h/2,1.7],.15)),c,PAINT),P(Bx([x,h,24],[2.2,.14,1.8],.1),'#fff6e6',PAINT)],.05,.1)));pd(0,3.4,YEL);pd(-4.6,2.3,'#ee2f78');pd(4.6,1.5,'#ff8a1e');
  monke({c:TEAM.blue,p:[0,3.5,24],r:[0,.1,0],s:1.55,hat:'crown',mouth:1.3,hands:[[-1.2,2.7,.3],[1.0,2.9,.3]],extra(g){banana(g,[1.0,3.6,.35],.8,[0,0,.2])}});
  monke({c:TEAM.pink,p:[-4.6,2.4,24],r:[0,.3,0],s:1.35,hat:'goggles',jet:1,mouth:.6,hands:[[-1.1,2.5,.5],[.9,.9,.5]]});monke({c:TEAM.lime,fur:'#4a3a6e',p:[4.6,1.6,24],r:[0,-.3,0],s:1.35,hat:'cone',angry:1,mouth:.25,hands:[[-.55,1.35,.62],[.55,1.25,.66]]});
  for(let i=0;i<160;i++)box(scene,B([YEL,'#ee2f78','#4be1ff','#fff','#ff8a1e'][i%5]),.22,.03,.12,[rr(-13,13),rr(1,15),rr(17,30)],[R()*6,R()*6,R()*6]).castShadow=false;
  look([0,6,39],[0,6.3,20],42)}
});
const ev=(n,f,sk)=>S['ev_'+n]=()=>{setup(...(sk||SK));f();look([0,17,52],[0,11,0],50)};
ev('nuke',()=>{world({tall:8,nocrane:1,hits:{bank:[[2,8,3,6]]},nocars:1});mushroom(0,-6,1.25)},['#5b1f6e','#ff9a4d']);
ev('lava',()=>{world({ground:'#ff5a1f',nocars:1});scene.add(new T.PointLight('#ff5a1f',900,80));for(let i=0;i<40;i++){const a=R()*6.28,q=rr(8,44);cyl(scene,B(i%2?'#ffcb1f':'#ff8a1f'),rr(.8,2),1,.15,[Math.cos(a)*q,.1,Math.sin(a)*q])}},['#4a1550','#ff8a5c']);
ev('king',()=>{world({hits:{bank:[[3,18,5,6]]},nocars:1});monke({c:TEAM.pink,fur:'#5a2f52',p:[-13,0,10],r:[0,.5,0],s:7,hat:'crown',angry:1,mouth:1.2,hands:[[-1.4,2.7,.6],[1.5,1.9,.2]]});boom(1,18,6,2.6)},);
ev('piano',()=>{world({nocars:1});[[-20,22,14],[-8,30,18],[6,20,22],[16,29,12],[25,17,16],[-28,33,6],[1,12,28]].forEach(p=>{const g=G.piano();g.position.set(...p);g.rotation.set(R()*2,R()*6,R());g.scale.setScalar(2.4);scene.add(g)});boom(13,2,22,2.3)});
ev('float',()=>{world({hits:{arcade:[[-17,12,-15,5]]},nocars:1});const d=[];for(let i=0;i<150;i++)d.push([rr(-34,34),rr(3,34),rr(-5,28),['#ffb52e','#f5547f','#8c5cf0','#fff0d8'][i%4],[R()*6,R()*6,R()*6],rr(.6,1.5)]);blocks(d);buggy([-13,14,20],[.7,.5,.8],TEAM.blue);tank([13,19,16],[.5,-.8,.5],TEAM.pink);monke({c:TEAM.lime,p:[0,10,28],r:[.4,.3,.6],s:1.8,hat:'cone',mouth:1,hands:[[-1.4,2.3,0],[1.4,2.1,.2]]})},['#3a2a8c','#9fd8ff']);
ev('mini',()=>{world({nocars:1});for(let i=0;i<7;i++){const x=-18+i*6,c=Object.values(TEAM)[i%3];monke({c,p:[x,i%2?0:6,24],r:[0,i<3?1.1:-1.1,0],s:1.9,jet:i%2?1:2,hat:['helmet','goggles','cone'][i%3],angry:1,mouth:1,gun:'minigun',gp:[.6,1.1,.6],hands:[[0,1.1,1.2],[.7,1.1,.5]]});tracer([x+(i<3?4:-4),(i%2?2:8),26],[x+(i<3?20:-20),rr(3,16),22],'#ffe45c',.13)}});
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(renderer.domElement);
window.go=n=>{TIME.value=2.3;HEAT.value=.6;seed=7+n.length*13;renderer.setSize(innerWidth,innerHeight);renderer.setClearColor(0,0);S[n]();if(FXL.length){const f=FX(FXL.length);f.write(FXL,cam);scene.add(f.m)}renderer.render(scene,cam)};
