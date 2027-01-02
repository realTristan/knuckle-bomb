// The landmarks of the city and the island: crane, wrecking ball, fountain statue, rocket, death ray, the face over the gate, smoke and lava
const PI=Math.PI,{sin,cos,atan2,hypot,abs,sqrt,max,min,floor}=Math,two=f=>[-1,1].map(f);
const IRON='#4a4266',DEEP_='#2a2140',GUN='#8a90b4',RUST='#b5652f',GOLD='#ffc21f',STONE='#f1e2c4',MOSS='#63ad4a',WATER='#8feaff',ROSE='#ee2f78',WHITE='#fff6e6';

// ---------- exact tubes, for lattices and chains: path of points, radius, sides. Open ends are closed by a blunt cap
const sweep=(list,sides=6)=>{const pos=[],N=[],idx=[];
 for(const[path,r,shut]of list){const pts=path.map(p=>V(...p)),n=pts.length,base=pos.length/3;let u=null;
  for(let i=0;i<n;i++){const a=pts[shut?(i+n-1)%n:max(0,i-1)],b=pts[shut?(i+1)%n:min(n-1,i+1)],t=b.clone().sub(a).normalize();
   u=u?u.sub(t.clone().multiplyScalar(u.dot(t))).normalize():(abs(t.y)<.9?V(0,1,0):V(1,0,0)).cross(t).normalize();const v=t.clone().cross(u);
   for(let j=0;j<sides;j++){const c=cos(j/sides*2*PI),s=sin(j/sides*2*PI),d=u.clone().multiplyScalar(c).addScaledVector(v,s);
    pos.push(pts[i].x+d.x*r,pts[i].y+d.y*r,pts[i].z+d.z*r);N.push(d.x,d.y,d.z)}}
  for(let i=0;i<(shut?n:n-1);i++)for(let j=0;j<sides;j++){const a=base+i*sides+j,b=base+i*sides+(j+1)%sides,c=base+((i+1)%n)*sides+(j+1)%sides,d=base+((i+1)%n)*sides+j;idx.push(a,b,c,a,c,d)}
  if(!shut)for(const[i,q,s]of[[0,1,-1],[n-1,n-2,1]]){const t=pts[i].clone().sub(pts[q]).normalize(),m=pos.length/3;pos.push(pts[i].x+t.x*r*.25,pts[i].y+t.y*r*.25,pts[i].z+t.z*r*.25);N.push(t.x,t.y,t.z);
   for(let j=0;j<sides;j++){const a=base+i*sides+j,b=base+i*sides+(j+1)%sides;s>0?idx.push(a,b,m):idx.push(b,a,m)}}}
 const P0=new Float32Array(pos),bb=[0,1,2].map(k=>min(...pos.filter((_,i)=>i%3==k))).concat([0,1,2].map(k=>max(...pos.filter((_,i)=>i%3==k))));
 return{f:mk(()=>9,bb),o:{geo:()=>({pos:P0,N:new Float32Array(N),idx:idx.slice()})}}};
const pipes=(list,col,o={},sides)=>{const q=sweep(list,sides);return P(q.f,col,{...o,...q.o})};
const bar=(a,b,r)=>[[a,b],r];

// ---------- crane. A lattice of round chords, two metres to a piece, so the paint can change with each
const mast=()=>{const a=.62,C=[[-a,-a],[a,-a],[a,a],[-a,a]],L=[];
 C.forEach(([x,z],i)=>{const[p,q]=C[(i+1)%4],ins=v=>v*.98;L.push(bar([x,0,z],[x,2,z],.13),bar([ins(x),.12,ins(z)],[ins(p),.12,ins(q)],.07),bar([ins(x),.2,ins(z)],[ins(p),1.9,ins(q)],.075))});
 C.forEach(([x,z])=>L.push(bar([x,0,z],[x,.24,z],.185)));
 return[pipes(L,'#ffffff',{sk:1,cl:.5},6)]};
const jib=()=>{const a=.36,lo=.1,hi=.9,L=[];
 for(const[y,z]of[[lo,-a],[lo,a],[hi,-a],[hi,a]])L.push(bar([0,y,z],[2,y,z],.095));
 for(const z of[-a,a])L.push(bar([.06,lo,z],[.06,hi,z],.06),bar([.1,lo,z],[1.0,hi,z],.055),bar([1.0,hi,z],[1.96,lo,z],.055));
 for(const y of[lo,hi])L.push(bar([.06,y,-a],[.06,y,a],.06),bar([.1,y,-a],[1.96,y,a],.055));
 for(const[y,z]of[[lo,-a],[lo,a],[hi,-a],[hi,a]])L.push(bar([0,y,z],[.16,y,z],.135));
 return[pipes(L,'#ffffff',{sk:1,cl:.5},6)]};

// the driver: a round booth at the top of the mast, front +z. He has been asleep since lunch
const cab=()=>{
 const B=Bx([0,1,0],[.95,.97,.95],.34),win=Bx([0,1.18,1],[.7,.52,.3],.2),side=Bx([0,1.18,0],[1.3,.48,.55],.2);
 const HZ=1.04,hd=[.08,1.16,HZ],head=Sp(hd,.38),muzzle=Xf(El([0,0,0],[.25,.17,.15]),[.1,1.02,HZ+.3],[0,0,-.28]);
 const onh=(x,y)=>onto(U(.04,head,muzzle),[hd[0]+x*2,y+(y-hd[1]),HZ+2],[hd[0]+x,y,HZ],.005);
 return[
  P(B,'#2fc4e8',{cl:.55}),
  P(In(.01,Of(B,.018),U(0,win,side)),DEEP_,{cl:.9}),
  P(Tu(.03,[[-.66,.72,.94],[-.66,1.6,.94],[-.45,1.7,.95],[.45,1.7,.95],[.66,1.6,.94],[.66,.72,.94],[-.66,.72,.94]],.075),YEL,{cl:.5,cs:.8}),
  P(U(.04,head,Sp([hd[0]-.34,hd[1]+.12,HZ-.02],.14),Sp([hd[0]+.33,hd[1]-.08,HZ-.02],.14)),'#9a5f3a',{cl:.15,cs:.7}),
  P(muzzle,'#f2c89a',{cl:.2,cs:.7}),
  // eyes shut, mouth open, a bubble
  P(U(0,two(s=>Tu(.01,[onh(s*.15-.09,1.27-s*.04),onh(s*.15,1.2-s*.04),onh(s*.15+.09,1.27-s*.04)],.034))),INK,{cs:.5,nl:1,lk:1}),
  P(In(.01,Of(muzzle,.012),El([.09,.95,HZ+.46],[.09,.06,.12])),'#5a0e2c',{cs:.5,nl:1}),
  P(Sp([.46,.9,HZ+.34],.1),'#d8f6ff',{cl:1,cs:.7}),
  // a hard hat slid over one ear, arms folded on the sill
  P(Xf(U(.03,Su(.02,El([0,0,0],[.33,.25,.33]),Pl([0,1,0],0)),Cy([0,-.02,.02],[0,.045,.02],.4,.025)),[hd[0]-.1,hd[1]+.31,HZ],[0,0,.22]),YEL,{cl:.8,cs:.8}),
  P(U(.06,Cp([-.5,.74,1.0],[.08,.75,1.1],.13,.11),Cp([.6,.74,1.0],[.14,.72,1.14],.13,.1)),'#ff7a2f',{cl:.3,cs:.8}),
  P(U(.03,Sp([.12,.76,1.19],.12),Sp([-.02,.78,1.17],.1)),'#f2c89a',{cl:.2,cs:.7}),
  // the turntable under the jib and a lamp on the back
  P(U(.03,Cy([0,0,0],[0,.16,0],1.05,.04),Cy([0,1.86,0],[0,2,0],.72,.03)),DEEP_,{cl:.4}),
  P(In(.01,Of(B,.018),Bx([0,1.3,-1],[.55,.36,.3],.18)),DEEP_,{cl:.9}),
  P(U(0,[0,1,2].map(i=>Bx([0,.42+i*.17,-.96],[.45,.045,.06],.035))),DEEP_,{cl:.4,cs:.8}),
 ]};

// weights on straps under the end of the jib, 3 m wide. Hangs from the origin, a face on both sides
const weights=()=>{
 const slab=(y,h,w=1.48)=>Bx([0,y,0],[w,h,.98],.13),mid=slab(-1.2,.52,1.52);
 const face=s=>{const on=(x,y)=>onto(mid,[x,y,s*3],[x,y,0],0);const F=Of(mid,.035),pr=(x,y,rx,ry,turn=0)=>Xf(El([0,0,0],[rx,ry,.5]),[x,y,s*.98],[0,0,turn]);
  return[P(In(.01,F,U(0,two(q=>pr(q*.55,-1.02,.3,.2)))),WHITE,{cs:.6,cl:.6}),
   P(In(.01,Of(mid,.07),U(0,two(q=>pr(q*.5*1,-1.07,.12,.13)))),INK,{cs:.5,nl:1}),
   P(U(0,two(q=>Tu(.02,[on(q*.92,-.76),on(q*.2,-.94)],.075))),INK,{cs:.6}),
   P(In(.01,F,Xf(Poly([[-.62,.1],[-.3,-.04],[.3,-.04],[.62,.1],[.4,-.24],[-.4,-.24]],.5,.02),[0,-1.42,s*.98])),'#5a0e2c',{cs:.6}),
   P(In(.01,Of(mid,.065),U(0,[-.25,.05,.3].map((x,i)=>Xf(Poly([[-.11,0],[.11,0],[0,-.16-i%2*.03]],.5,.008),[x,-1.45,s*.98])))),WHITE,{cs:.45,nl:1})]};
 return[
  P(U(0,slab(-.5,.17,1.4),slab(-1.9,.17,1.4)),'#a59bb8',{cl:.2}),P(mid,ROSE,{cl:.35}),
  ...face(1),...face(-1),
  P(U(.03,two(q=>U(.02,Bx([q*.9,-.2,0],[.1,.2,.12],.04),To([q*.9,-.12,0],[0,0,1],.14,.055))),two(q=>Bx([q*1.52,-1.2,0],[.06,.9,.14],.03))),GUN,{m:1,cl:.5}),
 ]};

// bolted to the ground
const foot=()=>[
 P(Cy([0,0,0],[0,.3,0],2.45,.08,2.3),'#7b7390',{cl:.3}),
 P(U(.04,Su(.02,Bx([0,.33,0],[1.15,.17,1.15],.07),Bx([0,.5,0],[.45,.1,.45],.05))),DEEP_,{cl:.4}),
 P(In(.01,Of(Cy([0,0,0],[0,.3,0],2.45,.08,2.3),.014),Su(0,Cy([0,0,0],[0,1,0],2.02,0),Cy([0,0,0],[0,1,0],1.62,0)),mk((x,y,z)=>(((atan2(z,x)/6.2832*14)%1+1)%1-.5)*.6,[-3,0,-3,3,1,3])),YEL,{cl:.4,cs:.8}),
 P(U(0,ring(8,a=>Cy([cos(a+.39)*1.84,.25,sin(a+.39)*1.84],[cos(a+.39)*1.84,.5,sin(a+.39)*1.84],.17,.06))),CHROME,{m:1,cl:.7,cs:.8}),
];

// ---------- the chain hangs from the origin, 8 m down
const chain=()=>{const L=[];
 for(let i=0;i<12;i++){const y=-.45-i*.66,p=[];for(let k=0;k<12;k++){const top=k<6,a=top?k/5*PI:PI+(k-6)/5*PI,x=cos(a)*.24,v=sin(a)*.24+(top?.2:-.2);p.push(i%2?[0,y+v,x]:[x,y+v,0])}L.push([p,.1,1])}
 return[pipes(L,GUN,{m:1,cl:.5},6)]};
// the ball, its middle at the origin: dented iron that has had enough
const wreck=()=>{
 const R=1.7,dent=(x,y,z,r)=>{const l=hypot(x,y,z);return Sp([x/l*(R+r*.72),y/l*(R+r*.72),z/l*(R+r*.72)],r)};
 const B=Su(.12,Sp([0,0,0],R),dent(1,.5,-.3,.7),dent(-.7,-.6,.2,.55),dent(-.2,.3,-1,.8),dent(.4,-1,.5,.5));
 const on=(x,y,o=0)=>onto(B,[x*1.6,y*1.6,4],[x*.4,y*.4,0],o),coat=(k,f)=>In(.015,Of(B,k),f);
 const front=(x,y,rx,ry,turn=0)=>Xf(El([0,0,0],[rx,ry,1.2]),[x,y,1.7],[0,0,turn]);
 const plate=(x,y,z,hx,hy,turn)=>{const l=hypot(x,y,z),n=V(x/l,y/l,z/l),q=new T.Quaternion().setFromUnitVectors(V(0,0,1),n);q.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),turn));
  const at=(u,v)=>{const p=V(u,v,R).applyQuaternion(q);return p.normalize().multiplyScalar(R+.08).toArray()};
  return[P(coat(.075,Xf(Bx([0,0,R],[hx,hy,.8],.12),[0,0,0],q)),RUST,{cl:.35}),P(U(0,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>Sp(at(a*(hx-.17),b*(hy-.17)),.11))),'#d9c9a8',{m:1,cl:.7,cs:.7})]};
 return[
  P(B,IRON,{m:1,cl:.5}),
  P(coat(.05,U(0,two(s=>front(s*.58,.28,.4,.32,s*.25)))),WHITE,{cl:.9}),
  P(coat(.11,U(0,two(s=>front(s*.48,.22,.14,.17)))),INK,{cl:.9,nl:1,cs:.6}),
  P(U(.05,two(s=>Tu(.06,[on(s*1.15,.88,.05),on(s*.6,.62,.1),on(s*.12,.36,.06)],[.11,.18,.13]))),DEEP_,{cl:.4}),
  // teeth gritted
  P(coat(.04,Xf(Bx([0,0,0],[.82,.28,1],.24),[0,-.62,1.5])),'#5a0e2c',{cl:.2}),
  P(coat(.08,U(0,[-.54,-.18,.18,.54].map(x=>Xf(Bx([0,0,0],[.14,.1,1],.05),[x,-.5,1.5])),[-.36,0,.36].map(x=>Xf(Bx([0,0,0],[.13,.09,1],.05),[x,-.77,1.5])))),WHITE,{cl:.7,cs:.6}),
  ...plate(-.75,.75,.15,.52,.4,.5),...plate(.9,-.35,-.5,.6,.48,-.3),...plate(-.35,-.15,-1,.5,.6,.2),
  // the eye the chain hangs from
  P(U(.08,Cy([0,1.55,0],[0,1.86,0],.5,.07,.34),To([0,2.08,0],[0,0,1],.27,.11)),GUN,{m:1,cl:.6}),
 ]};

// ---------- the statue of the fountain: a fat monke with his banana, spitting. The water of the basin is at y 1
const statue=()=>{
 const stem=Cy([0,.8,0],[0,2.02,0],.9,.1,.72);
 const body=U(.22,El([0,2.62,-.04],[.88,.76,.72]),El([0,3.05,-.06],[.62,.5,.52]),two(s=>U(.1,El([s*.62,2.22,.2],[.38,.32,.5]),El([s*.6,2.13,.7],[.28,.17,.34]))),Tu(.08,[[0,2.3,-.65],[.75,2.15,-.55],[.9,2.4,-.05]],[.15,.13,.11]));
 const HC=[0,3.72,.1],head=U(.16,El(HC,[.66,.62,.6]),two(s=>El([s*.26,3.52,.45],[.32,.27,.28])));
 const muzzle=El([0,3.5,.66],[.36,.25,.26]),face=U(.05,head,muzzle);
 const on=(x,y,o=.01)=>onto(face,[x,y,3],[x,y,0],o);
 const ban=[[-.88,2.72,.5],[-.55,2.38,.9],[0,2.28,1.04],[.55,2.45,.94],[.9,2.95,.55]];
 const arm=s=>Tu(.08,[[s*.66,3.15,-.02],[s*1.02,2.68,.18],[s*.8,2.36,.7]],[.25,.2,.16]);
 const water=[[0,3.46,1.0],[.28,3.62,1.38],[.72,3.45,1.75],[1.15,2.85,2.05],[1.46,1.95,2.25],[1.6,.92,2.34]];
 return[
  P(stem,STONE,{cl:.35}),
  P(U(.03,To([0,1.98,0],[0,1,0],.74,.11),To([0,1.0,0],[0,1,0],.9,.12)),GOLD,{m:1,cl:.7}),
  P(U(.07,body,head,two(s=>U(.04,Su(.06,El([s*.72,3.84,.02],[.27,.29,.14]),El([s*.74,3.84,.2],[.14,.16,.11]))))),STONE,{cl:.4}),
  P(muzzle,'#dcc497',{cl:.4,cs:.8}),
  P(U(0,two(s=>arm(s))),STONE,{cl:.4}),
  P(Tu(.03,ban,[.12,.24,.27,.23,.09]),GOLD,{cl:.7,m:1}),
  P(U(0,Cp(ban[0],[-1.02,2.9,.38],.09,.06),Cp(ban[4],[.98,3.12,.46],.08,.06)),'#7a4a2a',{cs:.7}),
  P(U(0,two(s=>U(.05,Sp([s*.8,2.38,.75],.19),[0,1,2].map(i=>Cp([s*(.66-i*.12),2.46-i*.02,.86],[s*(.62-i*.12),2.24,.98],.075))))),STONE,{cl:.4,cs:.8}),
  // eyes squeezed with joy, lips pushed out, nostrils
  P(U(0,two(s=>Tu(.02,[on(s*.1,3.8,.015),on(s*.235,3.93,.025),on(s*.37,3.8,.015)],.062))),DEEP_,{cs:.7}),
  P(U(0,two(s=>Sp(on(s*.07,3.62,-.005),.042))),DEEP_,{cs:.5,nl:1}),
  P(To([0,3.46,.94],[0,0,1],.115,.068),'#c9a878',{cl:.5,cs:.7}),
  // water, splash and the coins of many wishes
  P(Tu(.04,water,[.07,.08,.095,.11,.125,.14]),WATER,{cl:1}),
  P(U(0,To([1.6,.91,2.34],[0,1,0],.36,.06),[0,1,2,3,4].map(i=>{const a=i*1.257;return Cp([1.6+cos(a)*.16,0.92,2.34+sin(a)*.16],[1.6+cos(a)*.34,1.17,2.34+sin(a)*.34],.06,.09)})),'#e6fbff',{cl:1,cs:.8}),
  P(U(0,[[1.7,.6],[-1.5,1.4],[-2.3,.1],[-.7,2.3],[1.2,-1.7],[-1.2,-2],[2.3,-.8],[.4,2.1]].map(([x,z])=>Cy([x,.84,z],[x,.98,z],.22,.04))),GOLD,{m:1,cl:.9,cs:.6}),
  // moss where the pigeons sit
  P(In(.03,Of(head,.02),El([-.25,4.3,-.05],[.36,.18,.34])),MOSS,{cs:.8}),
  P(In(.03,Of(body,.022),El([.65,3.15,-.35],[.4,.35,.4])),MOSS,{cs:.8}),
  P(In(.03,Of(stem,.022),El([-.6,1.35,.55],[.45,.28,.45])),MOSS,{cs:.8}),
 ]};

// ---------- the rocket: one fat war machine of 22 m, nose art to the front. Stands on the pad at y 1
const HULL=[[2.4,1.25],[3.6,1.7],[6,1.93],[9.5,1.98],[13,1.9],[16,1.75],[18.4,1.45],[20.3,.95],[21.5,.45],[22,.14]];
const radius=y=>{let i=1;while(i<HULL.length-1&&y>HULL[i][0])i++;const p=HULL[i-2]||HULL[0],a=HULL[i-1],b=HULL[i],n=HULL[i+1]||HULL[i],t=max(0,min(1,(y-a[0])/(b[0]-a[0]))),m0=(b[1]-p[1])/(b[0]-p[0]||1),m1=(n[1]-a[1])/(n[0]-a[0]||1),h=b[0]-a[0],t2=t*t,t3=t2*t;
 return(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*b[1]+(t3-t2)*h*m1};
const rocket=()=>{
 const hull=mk((x,y,z)=>max((hypot(x,z)-radius(y))*.9,2.4-y,y-22),[-2,2.4,-2,2,22,2]);
 const band=(y,h,k=.07)=>In(.04,Of(hull,k),Bx([0,y,0],[3,h,3],.02));
 const fz=(x,y,o)=>[x,y,sqrt(max(0,(radius(y)+o)**2-x*x))];
 const FRONT=Bx([0,10,2.2],[3,5,2],.01),art=(k,pts)=>In(.02,Of(hull,k),Poly(pts,3,.04),FRONT);
 const fin=a=>Xf(U(.1,Poly([[1.3,8.2],[2.5,6.2],[3.35,3.6],[3.45,1.6],[2.55,1.6],[2.2,3.1],[1.3,3.4]],.17,.14),Cp([3,1.9,0],[3.05,1.3,0],.36,.5)),[0,0,0],[0,a,0]);
 const feet=a=>Xf(Cy([3.05,1,0],[3.05,1.34,0],.62,.1,.5),[0,0,0],[0,a,0]);
 const A=[0,1,2,3].map(i=>i*PI/2+PI/4);
 const grin=[[-1.45,9.5],[-.8,8.9],[0,8.75],[.8,8.9],[1.45,9.5],[1.15,7.7],[.5,7],[-.5,7],[-1.15,7.7]];
 return[
  P(hull,'#f4f1ea',{cl:.6}),
  P(U(0,band(5.2,.5),band(12.7,.45),band(17.3,.25,.06)),ROSE,{cl:.6}),
  P(In(.04,Of(hull,.05),Bx([0,21,0],[3,1.8,3],.01)),ROSE,{cl:.7}),
  P(U(0,[5.2,12.7].map(y=>ring(10,a=>Sp([cos(a+.16)*(radius(y)+.1),y,sin(a+.16)*(radius(y)+.1)],.17)))),CHROME,{m:1,cl:.8,cs:.7}),
  P(U(.08,A.map(fin)),ROSE,{cl:.55}),P(U(0,A.map(feet)),DEEP_,{cl:.4}),
  // bells
  P(U(.05,Su(.04,Cy([0,1.05,0],[0,2.65,0],1.15,.08,.75),Cy([0,.5,0],[0,1.5,0],.9,.02,.7)),To([0,2.35,0],[0,1,0],.95,.16)),GUN,{m:1,cl:.6}),
  P(Cy([0,1.35,0],[0,1.75,0],.82,.05),'#ff7a2f',{e:1}),
  // a shark grin and eyes that mean it
  P(art(.05,grin),'#5a0e2c',{cl:.25}),
  P(art(.1,[[-1.38,9.5],[-.8,8.95],[0,8.8],[.8,8.95],[1.38,9.5],[1.0,9.2],[.82,8.25],[.5,8.85],[.17,8.05],[-.17,8.75],[-.5,8.05],[-.82,8.85],[-1,8.3],[-1.1,9.15]]),WHITE,{cl:.7,cs:.8}),
  P(art(.1,[[-1.1,7.75],[-.72,8.35],[-.45,7.65],[-.14,8.2],[.14,7.45],[.46,8.15],[.74,7.6],[1.1,8],[1.05,7.7],[.48,7.1],[-.48,7.1]]),WHITE,{cl:.7,cs:.8}),
  P(In(.02,Of(hull,.05),FRONT,U(0,two(s=>Xf(El([0,0,0],[.58,.46,3]),[s*.75,10.55,1.5],[0,0,s*.34])))),YEL,{cl:.8,cs:.8}),
  P(In(.02,Of(hull,.11),FRONT,U(0,two(s=>Xf(El([0,0,0],[.15,.3,3]),[s*.64,10.46,1.5])))),INK,{cs:.7,nl:1}),
  P(U(.05,two(s=>Tu(.05,[fz(s*1.45,11.45,.08),fz(s*.75,11.05,.14),fz(s*.18,10.7,.1)],[.13,.2,.15]))),DEEP_,{cl:.4}),
  // on the back a star, and a patch where somebody disagreed
  P(In(.02,Of(hull,.05),Poly(ring(10,(a,i)=>[sin(a)*(i%2?.5:1.15),15+cos(a)*(i%2?.5:1.15)]),3,.03),Bx([0,15,-2.2],[3,3,2],.01)),ROSE,{cl:.6,cs:.8}),
  P(In(.02,Of(hull,.06),Xf(Bx([0,0,0],[.8,.6,3],.15),[.25,9.6,-2],[0,0,.3]),Bx([0,9.6,-2.2],[3,2,2],.01)),'#b5652f',{cl:.4,cs:.8}),
  P(U(0,[[-.55,.38],[.55,.38],[.55,-.38],[-.55,-.38]].map(([a,b])=>{const x=.25+a*.955-b*.295,y=9.6+a*.295+b*.955;return Sp([x,y,-sqrt((radius(y)+.08)**2-x*x)],.13)})),CHROME,{m:1,cs:.6}),
  // the tip
  P(U(.04,Cy([0,21.8,0],[0,22.45,0],.11,.03),Sp([0,22.6,0],.28)),GOLD,{m:1,cl:.8,cs:.8}),
 ]};
// a porthole on the hull, which is at z 0. Somebody did not want to go
const porthole=()=>{
 const ban=Tu(.08,[[.05,-.75,.18],[-.07,-.35,.26],[-.04,.1,.3],[.05,.42,.3]],[.14,.27,.3,.29]);
 const dome=U(.05,ban,Sp([.03,.22,.28],.31));
 const on=(x,y,o=.01)=>onto(dome,[x,y,3],[x,y,.25],o);
 return[
  P(Cy([0,0,-.5],[0,0,.1],1.0,.06),GUN,{m:1,cl:.5}),
  P(Cy([0,0,0],[0,0,.14],.88,.02),'#8ff0ff',{cl:1,nl:1}),
  P(To([0,0,.16],[0,0,1],1.0,.2),GUN,{m:1,cl:.7}),
  P(U(0,ring(8,a=>Sp([cos(a+.39)*1.02,sin(a+.39)*1.02,.34],.11))),GOLD,{m:1,cl:.8,cs:.7}),
  P(dome,'#ffe23d',{cl:.5}),
  P(Cp([.05,-.72,.18],[.14,-.84,.18],.09,.07),'#7a4a2a',{cs:.7}),
  // the helmet
  P(To([.03,.17,.47],[0,0,1],.37,.075),WHITE,{cl:.8,cs:.8}),
  P(U(0,two(s=>El([.03+s*.125,.28,.56],[.105,.13,.07]))),'#ffffff',{cl:1,cs:.6}),
  P(U(0,two(s=>Sp([.03+s*.1,.27,.625],.045))),INK,{cs:.5,nl:1}),
  P(U(0,two(s=>Tu(.01,[[.03+s*.26,.42,.54],[.03+s*.05,.5,.58]],.033))),'#7a4a2a',{cs:.5}),
  P(El([.03,.05,.58],[.08,.1,.05]),'#5a0e2c',{cs:.5}),
  // hands flat on the glass
  P(U(0,two(s=>U(.05,El([s*.57,-.2,.36],[.17,.18,.09]),[-1,0,1].map(i=>Cp([s*.57+i*.11,-.14,.37],[s*.57+i*.15+s*.01,.1-abs(i)*.05,.37],.063)),Cp([s*.52,-.25,.37],[s*.34,-.12,.4],.065)))),WHITE,{cl:.4,cs:.6}),
  P(U(0,two(s=>Cp([s*.62,-.28,.3],[s*.76,-.52,.2],.09,.11))),ROSE,{cs:.8}),
 ]};

// ---------- the death ray: turns on its own middle, looks along +z, the ray leaves at [0,.4,6]
const ray=()=>{
 const chamber=U(.35,El([0,.35,-.35],[1.35,1.28,1.6]),Cp([0,.4,.4],[0,.4,1.6],.8,.65));
 const coil=(z,R,r)=>To([0,.4,z],[0,0,1],R,r);
 const prong=a=>{const p=(r,z)=>[cos(a)*r,.4+sin(a)*r,z];return Tu(.08,[p(.55,3.9),p(1.15,4.5),p(1.12,5.3),p(.62,5.85)],[.22,.2,.15,.06])};
 return[
  P(chamber,ROSE,{cl:.65}),
  P(In(.04,Of(chamber,.05),Bx([0,.35,-.9],[2,2,.17],.02)),YEL,{cl:.6}),
  // barrel and coils
  P(Cp([0,.4,1.4],[0,.4,4.2],.45,.36),GUN,{m:1,cl:.5}),
  P(U(0,coil(2.05,.64,.27),coil(2.75,.56,.24),coil(3.4,.49,.21)),YEL,{cl:.75}),
  P(U(.08,Cy([0,.4,3.85],[0,.4,4.45],.74,.12,.62),[0,1,2].map(i=>prong(i*2.0944+PI/2))),DEEP_,{m:1,cl:.5}),
  // the eye at its end
  P(Sp([0,.4,4.65],.58),'#ff2b3d',{e:1}),
  P(El([0,.4,5.2],[.085,.34,.08]),INK,{cl:1,nl:1,cs:.6}),
  P(Sp([-.2,.62,5.16],.09),'#ffffff',{e:1,cs:.6}),
  // one heavy lid, so it frowns
  P(In(.03,Su(0,Sp([0,.4,4.65],.72),Sp([0,.4,4.65],.59)),Pl([0,-1,.5],-1.9)),DEEP_,{cl:.4,cs:.7}),
  // the seat of the one who pays for all this
  P(U(.12,Bx([0,1.7,-.65],[.52,.14,.5],.12),Xf(Bx([0,0,0],[.58,.75,.15],.14),[0,2.25,-1.2],[-.18,0,0])),'#6a3b2a',{cl:.4}),
  P(U(.04,two(s=>Cp([s*.62,1.72,-.9],[s*.62,1.95,-.25],.09))),GUN,{m:1,cl:.5}),
  P(U(.03,Cp([.62,1.95,-.25],[.62,2.35,-.12],.06)),GUN,{m:1}),P(Sp([.62,2.45,-.1],.17),'#ff2b3d',{cl:1,cs:.8}),
  // a golden fin and cables to the barrel
  P(Xf(U(.05,Poly([[-.4,0],[.5,0],[-.1,.6],[-1,1.05],[-.75,.4]],.1,.08)),[0,1.15,-1.75],[0,-PI/2,0]),GOLD,{m:1,cl:.6}),
  P(U(0,two(s=>Tu(.05,[[s*.95,.0,-1.35],[s*1.55,-.25,-.2],[s*1.4,-.15,1.3],[s*.62,.15,2.4]],.13))),INK,{cl:.4}),
  P(U(0,two(s=>U(.05,Sp([s*.95,0,-1.35],.24),Sp([s*.62,.15,2.4],.2)))),YEL,{cl:.6}),
  // the fork it sits in, down to the top of the drum
  P(U(.1,Cy([0,-1.6,0],[0,-1.28,0],1.35,.07,1.2),two(s=>Tu(.08,[[s*.5,-1.35,-.1],[s*1.25,-.9,-.15],[s*1.4,.05,-.2]],[.28,.25,.23]))),GUN,{m:1,cl:.5}),
  P(U(0,two(s=>Cy([s*1.2,.15,-.2],[s*1.68,.15,-.2],.34,.08))),YEL,{cl:.6}),
 ]};
// what it stands on, three metres high
const drum=()=>{
 const D=Cy([0,0,0],[0,2.7,0],2.3,.14,1.85);
 return[
  P(D,'#4a3c66',{cl:.3}),
  P(U(.04,Cy([0,2.6,0],[0,3,0],2.08,.1),To([0,.2,0],[0,1,0],2.26,.17)),GUN,{m:1,cl:.5}),
  P(In(.02,Of(D,.05),Bx([0,1.95,0],[3,.28,3],.02)),YEL,{cl:.5}),
  P(In(.02,Of(D,.09),Bx([0,1.95,0],[3,.4,3],.02),mk((x,y,z)=>(((atan2(z,x)/6.2832*10+y*.3)%1+1)%1-.5)*.9,[-3,0,-3,3,3,3])),INK,{nl:1,cs:.5}),
  P(U(0,ring(8,a=>Sp([cos(a+.39)*2.2,.75,sin(a+.39)*2.2],.16))),CHROME,{m:1,cl:.7,cs:.8}),
  // a hatch with a wheel, on two sides
  ...two(s=>P(U(.02,Xf(Bx([0,.9,0],[.55,.65,.17],.16),[0,0,s*2.14],[-s*.155,0,0])),ROSE,{cl:.5})),
  P(U(0,two(s=>U(.03,To([0,.95,s*2.42],[0,0,1],.27,.07),Bx([0,.95,s*2.42],[.27,.045,.05],.02),Bx([0,.95,s*2.42],[.045,.27,.05],.02),Cp([0,.95,s*2.25],[0,.95,s*2.42],.08)))),GOLD,{m:1,cl:.8,cs:.7}),
 ]};

// ---------- the face of the mountain over the big gate, 9 m wide. Middle at [0,0,0], it leans back with the rock
const gate=()=>{
 const S=y=>-.4*y,ROCK_='#67558a',at=(x,y,o=0)=>[x,y,S(y)+o];
 const brow=U(.3,two(s=>Tu(.25,[at(s*.15,.5,.5),at(s*1.5,1.0,.62),at(s*3,1.45,.45),at(s*4.35,1.1,-.1)],[.46,.66,.6,.38])),
  Tu(.25,[at(0,.75,.4),at(0,-.15,.62),at(0,-.75,.75)],[.4,.36,.52]),two(s=>Sp(at(s*.38,-.88,.62),.34)));
 const cheek=U(.3,two(s=>Tu(.25,[at(s*4.35,1.1,-.2),at(s*4.3,-.35,.1),at(s*3,-1.0,.25),at(s*1.2,-1.05,.2)],[.4,.52,.45,.35])));
 const lip=Tu(.2,[at(-4.1,-1.3,-.1),at(-2.4,-1.45,.35),at(0,-1.38,.5),at(2.4,-1.45,.35),at(4.1,-1.3,-.1)],[.36,.4,.42,.4,.36]);
 const back=U(.2,Xf(Bx([0,0,0],[4.2,1.5,.9],.5),[0,0,-1.25],[-.38,0,0]));
 const eye=(s,rx,ry,y,z,d)=>Xf(El([0,0,0],[rx,ry,d]),at(s*2.2,y,z),[-.38,0,s*.2]);
 const cracks=U(0,[[[-3.8,1.45],[-3.3,1.05],[-3.55,.75]],[[1.2,1.35],[1.55,.95],[1.35,.68]],[[-.2,-.1],[.18,-.45],[-.02,-.75]]].map(l=>Tu(.02,l.map(([x,y])=>onto(brow,[x,y,S(y)+3],[x,y,S(y)-1],.005)),.06)));
 const fang=(x,h,r,lean=0)=>Cp(at(x,-1.5,.35),[x+lean,-1.5-h,S(-1.5-h)+.4],r,r*.22);
 return[
  P(back,'#3a2a55',{cl:.1}),
  P(brow,'#8b7bb0',{cl:.15}),
  P(U(.15,cheek,lip),ROCK_,{cl:.15}),
  // slits that burn, lids heavy over them
  P(U(0,two(s=>eye(s,1.15,.46,.12,-.1,.5))),'#ffb02e',{e:1}),
  P(U(0,two(s=>eye(s,.16,.36,.06,.37,.12))),'#5a0e2c',{e:1,cs:.6}),
  P(U(.05,two(s=>Xf(Bx([0,0,0],[1.35,.24,.4],.2),at(s*2.15,.52,.18),[-.38,0,s*.25]))),ROCK_,{cl:.15}),
  P(U(0,two(s=>Tu(.15,[at(s*.95,-.3,.05),at(s*2.2,-.48,.25),at(s*3.45,-.15,.05)],.2))),ROCK_,{cl:.15}),
  P(U(0,two(s=>Sp(at(s*.22,-1.0,1.02),.15))),INK,{cs:.7,nl:1}),
  // teeth, some of them chipped
  P(U(0,fang(-3.35,.75,.36,-.1),fang(-1.5,.52,.3),Su(.02,fang(1.5,.68,.33),Bx([1.75,-2.2,1.2],[.32,.2,.8],.02)),fang(3.35,.72,.35,.12),fang(-.5,.3,.24),fang(.55,.28,.22)),'#fff0d0',{cl:.4,cs:.8}),
  P(cracks,DEEP_,{cs:.6,nl:1,lk:1}),
 ]};

// ---------- smoke: a cauliflower of radius 1. One in five has seen things
const PUFF=[[0,0,0,.68],[.52,.12,.18,.46],[-.5,.06,.25,.44],[.14,.52,.1,.46],[-.3,.4,-.3,.44],[.28,.06,-.5,.46],[-.2,-.3,-.2,.48],[.3,-.26,.3,.4],[-.22,.12,.52,.4],[.42,.4,-.18,.34]];
const cloud=()=>U(.05,PUFF.map(([x,y,z,r])=>Sp([x,y,z],r)));
const puff=()=>[P(cloud(),'#ffffff',{sk:1})];
const skull=()=>{const B=U(.12,cloud(),El([0,.08,.5],[.58,.52,.45]),El([0,-.38,.55],[.33,.22,.3]));const on=(k,f)=>In(.02,Of(B,k),f,Pl([0,0,-1],-.3));
 return[P(B,'#ffffff',{sk:1}),
  P(on(.02,U(0,two(s=>Xf(El([0,0,0],[.19,.21,1]),[s*.25,.15,.9],[0,0,s*.35])),Xf(Poly([[-.08,0],[.08,0],[0,.14]],1,.02),[0,-.22,.9]))),'#8f7ba8',{nl:1,cs:.7}),
  P(on(.022,U(0,[-.2,-.067,.067,.2].map(x=>Bx([x,-.43,.9],[.045,.09,1],.02)))),'#8f7ba8',{nl:1,cs:.6})]};

// ---------- on the lava: a crust that has cracked, about a metre across
const crust=()=>{
 const slab=Di(El([0,.0,0],[.6,.22,.54]),(x,y,z)=>.04*sin(x*9)*sin(z*8+1),.05);
 const cut=[[[-.6,.02],[-.1,.08],[.14,-.1],[.62,-.06]],[[-.1,.08],[-.02,.55]],[[.14,-.1],[.04,-.56]]].map(l=>U(0,l.slice(1).map((p,i)=>{const[ax,az]=l[i],[bx,bz]=p,L=hypot(bx-ax,bz-az);return Xf(Bx([0,0,0],[L/2+.04,.3,.085],.02),[(ax+bx)/2,.22,(az+bz)/2],[0,-atan2(bz-az,bx-ax),0])})));
 return[P(Su(.02,slab,cut),'#453759',{cl:.15}),P(El([0,-.01,0],[.53,.17,.47]),'#ff8a2a',{e:1})];
};
const THINGS={
 mast:[mast,390,{cell:.05,ink:.045}],
 jib:[jib,390,{cell:.05,ink:.04}],
 cab:[cab,2200,{cell:.028,ink:.035}],
 weights:[weights,1300,{cell:.032,ink:.04}],
 foot:[foot,700,{cell:.045,ink:.04}],
 chain:[chain,1800,{cell:.05,ink:.04}],
 wreck:[wreck,2800,{cell:.036,ink:.05}],
 statue:[statue,3200,{cell:.032,ink:.035}],
 rocket:[rocket,4000,{cell:.07,ink:.07}],
 porthole:[porthole,1800,{cell:.022,ink:.03}],
 ray:[ray,4000,{cell:.045,ink:.045}],
 drum:[drum,1200,{cell:.05,ink:.045}],
 gate:[gate,2600,{cell:.07,ink:.06}],
 puff:[puff,500,{cell:.04,ink:.03}],
 skull:[skull,750,{cell:.03,ink:.03}],
 crust:[crust,300,{cell:.025}],
};
