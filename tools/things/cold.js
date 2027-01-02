// The station in orbit and the base in the snow: reactor, junk, masts, engines, panels, the cable car, ice and floes
const PI=Math.PI,{sin,cos,atan2,hypot,abs,sqrt,max,min,floor}=Math,two=f=>[-1,1].map(f);
const NIGHT='#1c1230',DARK='#3a2f6c',STEEL_='#aab4cc',GUN='#6b73a0',CHALK='#eef1fb',ORANGE_='#ff7a2f',GOLD='#ffc21f',COPPER='#e07a34',ROSE='#ee2f78',LIME='#8dff3c',AQUA='#4be1ff',ICY='#bfeaff',FROST='#f4fcff',BONE='#f3ead2',MAW='#5a0e2c',WOOD_='#b5723f';
// exact tubes, for lattices, rings and cables: [path, radius, closed], sides. Open ends get a blunt cap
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
const circle=(n,r,f)=>Array.from({length:n},(_,i)=>{const a=i/n*2*PI;return f(cos(a)*r,sin(a)*r)});
// a skin on a body: what of the shape lies within off of its surface
const skin=(body,off,...cut)=>In(0,Of(body,off),...cut);

// a ring of the gyro: a machined band with a lit groove on both faces, four clamps with studs
const gyro=(R,lit,steel)=>{
 const round=(r,z,n=48)=>circle(n,r,(x,y)=>[x,y,z]),clamp=a=>f=>Xf(f,[0,0,0],[0,0,a]),C=[.4,1.97,3.54,5.11];
 return[
  pipes([[round(R,0),.15,1]],steel,{m:1,cl:.6},8),
  pipes([[round(R,.14),.06,1],[round(R,-.14),.06,1]],lit,{e:1},5),
  P(U(0,C.map(a=>clamp(a)(Su(.03,Bx([R,0,0],[.2,.36,.25],.08),Bx([R,0,0],[.5,.07,.5],.02))))),DARK,{cl:.5}),
  P(U(0,C.flatMap(a=>[-1,1].flatMap(s=>[-1,1].map(q=>clamp(a)(Sp([R,s*.22,q*.25],.1)))))),GOLD,{m:1,cl:.9,cs:.6}),
  P(U(0,C.map(a=>clamp(a+.79)(U(.04,Cy([R,0,-.2],[R,0,.2],.2,.06),Sp([R+.17,0,0],.11))))),ORANGE_,{cl:.6,cs:.8}),
 ]};
const panel=broke=>{
 const crack=[[.5,3.6],[.15,2.2],[.75,1.2],[-.3,.35],[.1,-.6],[-1.1,-1.35],[-.8,-2.3],[-1.6,-3.6]];
 // drawn in z and y, thin along x
 const line=(pts,r)=>Tu(0,pts.map(([z,y])=>[0,y,z]),r),cut=broke?U(0,line(crack,.13),line([[-.3,.35],[-1.7,.9],[-2.4,.6]],.09),line([[.1,-.6],[1.4,-.9],[2.1,-1.8]],.09)):null;
 const corner=broke?Xf(Bx([0,0,0],[1,1.15,1.15],0),[0,3.6,3.6],[PI/4,0,0]):null,drop=f=>broke?Su(.02,f,corner):f;
 const cells=k=>U(0,[0,1,2,3].flatMap(i=>[0,1,2,3].filter(j=>(i+j)%2==k).flatMap(j=>[-1,1].map(s=>Bx([s*.15,-2.4+j*1.6,-2.4+i*1.6],[.075,.72,.72],.02)))));
 const clean=f=>broke?Su(0,f,cut,corner):f;
 return[
  P(drop(Bx([0,0,0],[.13,3.3,3.3],.08)),DARK,{cl:.5}),
  P(clean(cells(0)),'#2f5fe0',{cl:1}),P(clean(cells(1)),'#4488ff',{cl:1}),
  P(drop(Su(.04,Bx([0,0,0],[.22,3.5,3.5],.16),Bx([0,0,0],[1,3.18,3.18],.1))),CHALK,{cl:.5}),
  P(U(0,[-3.34,0,3.34].flatMap(y=>[-3.34,0,3.34].filter(z=>(y||z)&&!(broke&&y>0&&z>0)).map(z=>Bx([0,y,z],[.3,.24,.24],.1)))),GOLD,{m:1,cl:.8}),
  ...broke?[P(In(0,Bx([0,0,0],[.27,3.1,3.1],0),U(0,line(crack,.075),line([[-.3,.35],[-1.7,.9],[-2.4,.6]],.055),line([[.1,-.6],[1.4,-.9],[2.1,-1.8]],.055)),mk((x,y,z)=>y+z-5.4,[-9,-9,-9,9,9,9])),'#eafaff',{cl:1,nl:1,cs:.7}),
   P(Tu(.03,[[0,3.4,1.7],[.15,3.0,2.2],[-.1,2.7,2.6],[.05,2.9,3.0]],.07),NIGHT),P(Sp([.05,2.9,3.05],.14),AQUA,{e:1})]:[],
 ]};
const pylon=H=>{
 const top=H-.55,w=y=>.66-.3*y/top,C=[[-1,-1],[1,-1],[1,1],[-1,1]],at=(i,y)=>[C[i][0]*w(y),y,C[i][1]*w(y)],L=[],Z=[],n=5;
 for(let i=0;i<4;i++){L.push([[at(i,.05),at(i,top)],.105]);
  for(let k=0;k<n;k++){const a=top*k/n+.1,b=top*(k+1)/n-.05;Z.push([[at(i,k%2?b:a),at((i+1)%4,k%2?a:b)],.055],[[at(i,a),at((i+1)%4,a)],.05])}}
 const ladder=[];const lz=y=>w(y)+.2;
 for(const x of[-.2,.2])ladder.push([[[x,.1,lz(0)],[x,top-.3,lz(top)]],.04]);
 for(let y=.45;y<top-.35;y+=.42)ladder.push([[[-.2,y,lz(y)],[.2,y,lz(y)]],.03]);
 const W=H,R=1.53,flat=(r,y)=>circle(36,r,(x,z)=>[x,y,z]);
 const by=W+.62,bird=U(.12,El([0,by,0],[.3,.33,.38]),Sp([0,by+.34,.18],.22));
 return[
  pipes([...L,...Z],ORANGE_,{cl:.4},6),
  pipes(ladder,'#46508c',{cl:.4},5),
  P(U(0,C.map(([x,z])=>Bx([x*.66,.09,z*.66],[.22,.09,.22],.06))),DARK,{cl:.4}),
  // head, axle and the wheel in the groove of which the rope runs
  P(U(.08,Bx([0,top,0],[.45,.13,.45],.07),Cy([0,top,0],[0,W+.24,0],.17,.05)),DARK,{cl:.5}),
  pipes([[flat(R,W),.14,1]],GOLD,{m:1,cl:.6},8),
  pipes([[flat(R+.09,W+.15),.065,1],[flat(R+.09,W-.15),.065,1]],GOLD,{m:1,cl:.6},5),
  pipes([0,1,2,3,4,5].map(i=>{const a=i*PI/3+.26;return[[[cos(a)*.2,W,sin(a)*.2],[cos(a)*R,W,sin(a)*R]],.085]}),STEEL_,{m:1,cl:.5},6),
  P(U(.05,Cy([0,W-.22,0],[0,W+.22,0],.34,.09),Sp([0,W+.23,0],.17)),ROSE,{cl:.7}),
  // icicles off the rim
  P(U(0,[[.2,.5],[.75,.3],[1.35,.62],[2.5,.4],[3.3,.55],[3.9,.28],[4.7,.48],[5.6,.36]].map(([a,h])=>Cp([cos(a)*(R+.08),W-.17,sin(a)*(R+.08)],[cos(a)*(R+.08),W-.17-h,sin(a)*(R+.08)],.075,.008))),ICY,{cl:1,cs:.6}),
  // a fat bird with a bobble hat, feathers up against the cold
  P(U(.05,bird,Tu(.03,[[0,by,-.3],[0,by+.08,-.55],[0,by+.2,-.68]],[.12,.07,.03])),'#3a4a7a',{cl:.3,cs:.8}),
  P(skin(bird,.025,El([0,by-.08,.3],[.23,.24,.22])),FROST,{cs:.7}),
  P(U(0,two(s=>El([s*.1,by+.39,.34],[.085,.09,.06]))),'#fffaf0',{cl:1,cs:.5}),
  P(U(0,two(s=>Sp([s*.085,by+.38,.4],.035))),NIGHT,{cs:.4,nl:1}),
  P(U(0,two(s=>Cp([s*.02,by+.46,.4],[s*.18,by+.52,.36],.035))),NIGHT,{cs:.5,nl:1}),
  P(Cp([0,by+.3,.36],[0,by+.22,.56],.07,.015),GOLD,{cl:.6,cs:.6}),
  P(U(.04,Su(.02,Sp([0,by+.47,.15],.21),Pl([0,1,-.25],by+.47-.04)),Sp([0,by+.74,.1],.085)),'#e8303f',{cs:.7}),
  P(U(0,two(s=>Cp([s*.13,W+.24,.05],[s*.14,by-.25,.05],.045))),GOLD,{cs:.6}),
 ]};

const THINGS={
 // ---------- the reactor: a star in a cage, with one eye on the hub. It pulses, so all of it is one thing
 core:[()=>{
  const R=2.65,S=Sp([0,0,0],R);
  const on=(a,b,r=R)=>[r*sin(a)*cos(b),r*sin(b),r*cos(a)*cos(b)];
  // three arms of fire that wind round it, and cells between them
  const arm=k=>Tu(.08,Array.from({length:15},(_,i)=>{const t=i/14;return on(.85+k*2.09+t*2.5,-1.05+t*2.1,R)}),Array.from({length:15},(_,i)=>.06+.3*sin(PI*(i+.5)/15)));
  const cells=[];for(let i=0;i<26;i++){const y=1-(i+.5)/13,a=i*2.4,b=Math.asin(y*.93);if(!(cos(a)>.35&&abs(b)<.8))cells.push(Sp(on(a,b),.3+.14*((i*7)%3)/2))}
  const front=mk((x,y,z)=>hypot(x,y-.05)-1.55,[-9,-9,-9,9,9,9]);
  const ball=Sp([0,.2,1.72],1.2),lid=mk((x,y,z)=>(.42+.52*abs(x)-y)*.85,[-9,-9,-9,9,9,9]);
  const grin=Tu(.05,[[-.95,-1.18,2.34],[-.4,-1.42,2.28],[.25,-1.36,2.3],[.95,-1.02,2.28]],[.07,.25,.23,.07]);
  const claws=[60,120,180,240,300].map(d=>d*PI/180);
  return[
   P(S,'#ff3d7f',{cl:.6}),
   P(Su(.05,In(.02,Of(S,.07),U(.1,arm(0),arm(1),arm(2))),front,Sp(on(0,-.5),1.2)),'#ffd23a',{e:1}),
   P(Su(.05,In(.02,Of(S,.04),U(0,cells)),Of(U(.1,arm(0),arm(1),arm(2)),.12),front,Sp(on(0,-.5),1.2)),'#ff8a2a',{e:1}),
   // the eye
   P(ball,'#fff8ea',{cl:1}),
   P(In(.02,Of(ball,.035),Cy([-.04,.05,2],[-.04,.05,4],.6,.02)),'#ffb01f',{e:1}),
   P(In(.02,Of(ball,.075),Cy([-.04,.05,2],[-.04,.05,4],.31,.02)),NIGHT,{cl:.5,nl:1}),
   P(Sp([.13,.24,2.96],.11),'#ffffff',{e:1,cs:.6}),
   P(In(.04,Of(ball,.13),lid),DARK,{cl:.4}),
   P(Su(.03,In(.01,Of(S,.06),grin),Tu(.02,[[-.7,-1.22,2.5],[0,-1.4,2.5],[.7,-1.14,2.5]],.06)),MAW,{cl:.3}),
   P(In(.01,Of(S,.13),U(0,[[-.46,-1.25],[-.1,-1.31],[.28,-1.28],[.62,-1.14]].map(([x,y],i)=>Cp([x,y+.08,2.4],[x+.02,y-.09-.04*(i%2),2.4],.1,.035)))),BONE,{cl:.8,cs:.6}),
   // the cage: a cap on top and below, and claws that hold on from both
   P(U(.1,two(s=>U(.15,Cy([0,s*2.42,0],[0,s*2.86,0],1.0,.14,.66),Sp([0,s*2.93,0],.27),
     claws.map(a=>U(.08,Tu(.06,[.94*PI/2,.72*PI/2,.5*PI/2,.28*PI/2].map(b=>on(a,s*b,2.8)),[.22,.19,.16,.14]),Sp(on(a,s*.27*PI/2,2.8),.25)))))),STEEL_,{m:1,cl:.5}),
   P(U(0,two(s=>U(0,claws.map(a=>Sp(on(a,s*.27*PI/2,3.01),.11))))),GOLD,{m:1,cl:.9,cs:.6}),
   P(U(0,two(s=>U(0,[0,1,2,3,4,5].map(i=>Sp([cos(i*1.05)*.82,s*2.68,sin(i*1.05)*.82],.12))))),GOLD,{m:1,cl:.9,cs:.6}),
  ]},3800,{cell:.05,ink:.06}],

 // ---------- the reactor column, from the keel at y 2.9 to the top deck. Coils, glass and a worried face on each floor
 column:[()=>{
  const decks=[1.6,7.6,13.6],glass=[[2.4,6.8],[8.4,12.8],[14.4,16.6]],steel=[],glow=[],coil=[],pipe=[],cable=[],warn=[],mark=[],dial=[],rim=[],needle=[],mouth=[],teeth=[];
  for(const y of[.45,...decks,16.85])steel.push(Cy([0,y-.45,0],[0,y+.45,0],1.78,.22),To([0,y+.47,0],[0,1,0],1.5,.16),To([0,y-.47,0],[0,1,0],1.5,.16));
  for(const[a,b]of[[.9,1.2],...glass]){glow.push(Cy([0,a-.4,0],[0,b+.4,0],1.12,.05));
   const n=floor((b-a)/1.05);for(let i=0;i<n;i++){const y=a+(b-a)*(i+.5)/n;coil.push([circle(22,1.27,(x,z)=>[x,y,z]),.2,1])}}
  for(const a of[.785,2.356,3.927,5.498])pipe.push([[[cos(a)*1.56,.2,sin(a)*1.56],[cos(a)*1.56,17,sin(a)*1.56]],.17]);
  cable.push([Array.from({length:40},(_,i)=>{const t=i/39,a=t*7+.9;return[cos(a)*1.62,2.2+t*13.8,sin(a)*1.62]}),.075]);
  // on the side of the hub (+x and +z), at eye height over each deck
  for(const[i,d]of decks.entries()){const y=d+2.15,turn=[PI/2,0,-PI/2][i],at=f=>Xf(f,[0,y,0],[0,turn,0]);
   rim.push(at(U(.06,two(s=>Cy([s*.52,.3,1.15],[s*.52,.3,1.72],.47,.08)),Bx([0,-.4,1.45],[.86,.28,.2],.12))));
   dial.push(at(U(0,two(s=>Cy([s*.52,.3,1.6],[s*.52,.3,1.77],.35,.03)))));
   needle.push(at(U(0,two(s=>U(.02,Cp([s*.52,.3,1.79],[s*.52-s*.14,.3+[-.2,.18,.02][i],1.79],.06,.04),Sp([s*.52,.3,1.78],.09))))));
   mouth.push(at(Bx([0,-.4,1.65],[.68,.16,.06],.05)));
   teeth.push(at(U(0,[-2,-1,0,1,2].map(k=>Bx([k*.25,-.4+[.05,.015,0,.015,.05][k+2]*[1,-1,2][i],1.71],[.085,.11,.05],.04)))));
   // a warning plate with a banana skin to slip on
   const w=f=>Xf(f,[0,d+3.7,0],[0,turn+PI,0]);
   if(i<2)warn.push(w(Xf(Poly([[-.75,-.55],[.75,-.55],[0,.72]],.1,.07),[0,0,1.5])));
   if(i<2)mark.push(w(U(.04,[[-.4,-.38],[0,-.43],[.4,-.34]].map(([x,yy])=>Cp([0,-.06,1.61],[x,yy,1.61],.11,.04)),Tu(.03,[[0,-.06,1.61],[.04,.17,1.61],[.17,.28,1.61]],[.12,.09,.04]))));
  }
  return[
   P(U(0,glow),AQUA,{e:1}),
   P(U(0,steel),DARK,{cl:.5}),
   pipes(coil,COPPER,{m:1,cl:.6},7),
   pipes(pipe,STEEL_,{m:1,cl:.5},8),
   pipes(cable,NIGHT,{cl:.3},6),
   P(U(0,rim),CHALK,{cl:.5}),P(U(0,dial),'#fff8c8',{e:1,cs:.7}),P(U(0,needle),ROSE,{cs:.5,nl:1}),
   P(U(0,mouth),MAW,{cl:.3}),P(U(0,teeth),BONE,{cl:.6,cs:.6}),
   P(U(0,warn),GOLD,{cl:.5}),P(U(0,mark),NIGHT,{cs:.6,nl:1}),
   P(U(0,[.45,...decks,16.85].map(y=>U(0,circle(8,1.76,(x,z)=>Sp([x,y,z],.15))))),ORANGE_,{cl:.6,cs:.7}),
  ]},3900,{cell:.06,ink:.05}],

 // ---------- under the core, from y 4.5: a squat emitter that holds its fingers up to the star
 drum:[()=>{
  const B=U(.25,Cy([0,0,0],[0,.7,0],2.08,.2,1.8),Cy([0,.5,0],[0,5.6,0],1.25,.1),Cy([0,5.4,0],[0,6.3,0],1.3,.15,1.4));
  const prong=a=>{const c=cos(a),s=sin(a),p=(r,y)=>[c*r,y,s*r];return U(.06,Tu(.08,[p(1.15,6.1),p(1.34,6.75),p(1.24,7.25),p(1.0,7.4)],[.2,.16,.14,.11]),Sp(p(1.0,7.4),.16))};
  const x=(y,z,r)=>[r,y,z];
  return[
   P(B,DARK,{cl:.5}),
   P(U(0,To([0,.72,0],[0,1,0],1.72,.17),To([0,6.3,0],[0,1,0],1.28,.15)),GOLD,{m:1,cl:.7}),
   pipes([1.75,2.55,3.35,4.15,4.95].map(y=>[circle(24,1.4,(x,z)=>[x,y,z]),.25,1]),COPPER,{m:1,cl:.6},8),
   P(Cy([0,6.2,0],[0,6.42,0],1.0,.08),AQUA,{e:1}),
   P(U(0,[.52,1.57,2.62,3.67,4.71,5.76].map(prong)),STEEL_,{m:1,cl:.5,cs:.8}),
   pipes([.9,2.3,3.98,5.38].map(a=>[[[1.75,.5],[1.68,1.4],[1.68,4.8],[1.58,5.9]].map(([r,y])=>[sin(a)*r,y,cos(a)*r]),.16]),ORANGE_,{cl:.5},8),
   // a big dial towards the hub, and a mug somebody left on the ledge
   P(Cy([0,3,1.3],[0,3,1.92],.72,.12),CHALK,{cl:.5}),P(Cy([0,3,1.8],[0,3,1.98],.54,.03),'#fff8c8',{e:1}),
   P(U(.03,Cp([0,3,2.0],[.33,3.28,2.0],.08,.045),Sp([0,3,2.0],.13)),ROSE,{cs:.6,nl:1}),
   P(Su(.03,Cy([-.75,.65,1.55],[-.75,1.2,1.55],.27,.07),Cy([-.75,.95,1.55],[-.75,1.5,1.55],.18,.02)),ROSE,{cl:.8,cs:.6}),
   P(To([-1.06,.92,1.55],[0,0,1],.16,.06),ROSE,{cl:.8,cs:.6}),
   P(U(0,circle(10,1.93,(x,z)=>Sp([x,.4,z],.17))),ORANGE_,{cl:.6,cs:.7}),
  ]},2800,{cell:.06,ink:.05}],

 // ---------- one of the two rings round the star, in the x y plane. The code spins it
 gyro_a:[()=>gyro(3.55,AQUA,'#d7def5'),1500,{cell:.035,ink:.04}],
 gyro_b:[()=>gyro(4.08,GOLD,'#d7def5'),1600,{cell:.035,ink:.04}],

 // ---------- under the hub: one belly with ribs, little thrusters and a hatch. From y -3.5, its lid at 7.4
 keel:[()=>{
  const prof=[[0,1.6],[.5,2.6],[2,4.6],[3.6,6.4],[5,7.6],[6.1,8.2],[6.9,8.25],[7.4,7.8]];
  const at=y=>{let i=1;while(i<prof.length-1&&prof[i][0]<y)i++;const[a,p]=prof[i-1],[b,q]=prof[i];return p+(q-p)*max(0,min(1,(y-a)/(b-a)))};
  const B=mk((x,y,z)=>{const r=at(y);return max((hypot(x,z)-r)*.75,-y,y-7.4)},[-8.4,0,-8.4,8.4,7.4,8.4]);
  const polar=(a,y,off=0)=>{const r=at(y)+off;return[sin(a)*r,y,cos(a)*r]};
  const ribs=[];for(let i=0;i<12;i++){const a=(i+.5)/12*2*PI;ribs.push([[.3,1.2,2.4,3.6,4.8,6,6.9].map(y=>polar(a,y,.02)),.24])}
  const vent=a=>[0,1,2].map(i=>Xf(Bx([0,0,0],[1.0,.13,.3],.1),polar(a,3.5+i*.52,.0),[-.75+i*.06,a,0]));
  const jet=a=>{const p=polar(a,3.0,-.2),d=[sin(a),-.75,cos(a)],q=k=>p.map((v,i)=>v+d[i]*k);return{bell:Su(.05,Cp(q(.2),q(1.9),.5,.95),Sp(q(2.45),.95)),neck:Cy(q(0),q(.8),.75,.15),glow:Sp(q(1.4),.52)}};
  const jets=[.785,2.356,3.927,5.498].map(jet),H=polar(0,4.3,-.1),tilt=[.55,0,0],hatch=f=>Xf(f,H,tilt);
  return[
   P(B,'#545d8c',{cl:.4}),
   pipes(ribs,ORANGE_,{cl:.5},7),
   P(U(0,To([0,6.55,0],[0,1,0],8.25,.35),To([0,.25,0],[0,1,0],2.0,.3)),ORANGE_,{cl:.5}),
   P(Su(.08,Sp([0,.1,0],1.35),Pl([0,1,0],1.1)),CHALK,{cl:.6}),P(Sp([0,-.75,0],.6),ROSE,{cl:1}),
   P(U(0,[PI/2,PI,-PI/2].flatMap(vent)),NIGHT,{cl:.6}),
   P(U(0,jets.map(j=>U(.1,j.neck,j.bell))),STEEL_,{m:1,cl:.5}),
   P(U(0,jets.map(j=>j.glow)),AQUA,{e:1}),
   // the hatch, and whoever is behind its window
   P(hatch(U(.1,Cy([0,0,-.4],[0,0,.38],1.5,.18),[-1,1].map(s=>Bx([s*1.5,0,.15],[.3,.2,.2],.1)))),CHALK,{cl:.5}),
   P(hatch(To([0,0,.38],[0,0,1],.92,.2)),GOLD,{m:1,cl:.8}),
   P(hatch(Cy([0,0,.2],[0,0,.47],.85,.05)),NIGHT,{cl:.9}),
   P(hatch(U(0,two(s=>El([s*.34,.08,.48],[.27,.33,.14])))),'#fffaf0',{cl:1,cs:.7}),
   P(hatch(U(0,two(s=>Sp([s*.27,.03,.62],.12)))),NIGHT,{cs:.5,nl:1}),
   P(hatch(U(0,ring(8,a=>Sp([cos(a)*1.25,sin(a)*1.25,.4],.13)))),ORANGE_,{cl:.6,cs:.6}),
  ]},3800,{cell:.06,ink:.06}],

 // ---------- the mast of a solar wing, 7 m from the deck: a truss, a hinge motor that naps, and loops of cable
 strut:[()=>{
  const H=7,legs=[0,1,2].map(i=>PI+i*2.094),at=(a,y)=>{const r=.62-.18*y/H;return[sin(a)*r,y,cos(a)*r]},L=[],Z=[];
  for(const a of legs)L.push([[at(a,.1),at(a,H-.9)],.11]);
  for(let i=0;i<5;i++)for(let k=0;k<3;k++){const y=.35+i*1.08;Z.push([[at(legs[k],y),at(legs[(k+1)%3],y+1.02)],.06])}
  const cab=[[[0,.3,.6],[.2,1.3,.78],[-.15,2.4,.58],[.12,3.6,.74],[-.12,4.8,.56],[.15,5.3,.68],[0,5.9,.48]],.07];
  return[
   pipes([...L,...Z],CHALK,{cl:.5},6),
   pipes([cab],NIGHT,{cl:.3},6),pipes([[cab[0].map(([x,y,z])=>[-x*1.2-.3,y*.93+.1,z*.9]),.055]],ROSE,{cl:.6},6),
   P(U(.1,Cy([0,0,0],[0,.35,0],.78,.1,.66),legs.map(a=>Sp(at(a,.3),.2))),DARK,{cl:.4}),
   P(U(0,circle(6,.64,(x,z)=>Sp([x,.36,z],.1))),GOLD,{m:1,cs:.6}),
   P(U(.06,[2.1,4.3].map(y=>U(0,legs.map((a,k)=>Cp(at(a,y),at(legs[(k+1)%3],y),.09)),legs.map(a=>Sp(at(a,y),.17))))),ORANGE_,{cl:.5,cs:.8}),
   // the motor
   P(U(.12,Cy([0,5.7,0],[0,6.05,0],.62,.1),Cy([-.62,6.35,0],[.62,6.35,0],.52,.16),Cp([0,6.35,0],[0,6.7,0],.22,.18)),ORANGE_,{cl:.5}),
   P(U(0,two(s=>Cy([s*.6,6.35,0],[s*.82,6.35,0],.3,.07))),STEEL_,{m:1,cl:.6,cs:.8}),
   P(U(0,two(s=>El([s*.25,6.42,.46],[.17,.19,.09]))),'#fffaf0',{cl:1,cs:.6}),
   P(U(0,two(s=>Bx([s*.25,6.55,.53],[.2,.085,.06],.05))),DARK,{cs:.5,nl:1}),
   P(U(0,two(s=>Sp([s*.25,6.39,.54],.065))),NIGHT,{cs:.4,nl:1}),
   P(Tu(.02,[[-.18,6.1,.49],[0,6.15,.52],[.18,6.08,.49]],.04),NIGHT,{cs:.4,nl:1}),
  ]},1700,{cell:.028}],

 // ---------- what drifts by. Each about 1.4 m, round its middle
 // a moon boot that somebody will miss
 boot:[()=>{
  const B=U(.16,El([0,-.2,.22],[.36,.28,.52]),Tu(.1,[[0,-.18,-.16],[0,.25,-.2],[0,.55,-.22]],[.33,.3,.34]));
  return[
   P(Su(.04,B,Cy([0,.48,-.22],[0,1,-.22],.23,.03)),CHALK,{cl:.4}),
   P(Cy([0,.42,-.22],[0,.5,-.22],.24,.02),MAW),
   P(Di(Bx([0,-.47,.14],[.41,.11,.66],.1),(x,y,z)=>.035*max(0,sin(z*19))*(y<-.5?1:.3),.05),'#454b78',{cl:.3}),
   P(U(0,To([0,.56,-.22],[0,1,0],.3,.07),skin(B,.035,Bx([0,.12,0],[1,.065,1],.02))),ORANGE_,{cl:.6}),
   P(skin(B,.05,Bx([0,-.05,.4],[.5,.5,.055],.02),Pl([0,-1,0],.14)),ROSE,{cl:.6,cs:.7}),
   // a bit of monke stayed inside
   P(U(.06,Tu(.05,[[0,.35,-.22],[.08,.92,-.26]],[.13,.1]),Sp([.17,.98,-.27],.15),Sp([-.03,1.0,-.25],.14)),BONE,{cl:.5,cs:.8}),
  ]},650,{cell:.022}],
 // a banana that took a helmet and forgot the suit
 bubble:[()=>{
  const F=Tu(.08,[[-.14,-.72,0],[.06,-.4,.04],[.1,0,.08],[0,.38,.06],[-.18,.68,0]],[.09,.23,.28,.22,.08]);
  const H=Su(.04,Sp([0,0,0],.76),Sp([0,0,0],.66),Sp([0,.04,.78],.64),Sp([0,-.95,0],.5));
  return[
   P(H,CHALK,{cl:.9}),
   P(F,'#ffe23d',{cl:.5}),
   P(U(0,two(s=>Cy([s*.68,0,-.05],[s*.86,0,-.05],.24,.08))),STEEL_,{m:1,cl:.6}),P(U(0,two(s=>Sp([s*.86,0,-.05],.11))),ROSE,{cl:1,cs:.7}),
   P(U(0,Sp([-.15,.71,0],.1),Sp([-.14,-.75,0],.11)),'#6b4423'),
   P(U(0,two(s=>El([.08+s*.13,.13,.33],[.12,.14,.08]))),'#fffaf0',{cl:1,cs:.6}),
   P(U(0,two(s=>Sp([.08+s*.1,.11,.41],.055))),NIGHT,{cs:.45,nl:1}),
   P(skin(F,.03,El([.08,-.17,.36],[.16,.1,.2])),MAW,{cs:.6,nl:1}),
   P(To([0,-.64,0],[0,1,0],.44,.1),ORANGE_,{cl:.6}),
   P(Tu(.03,[[0,-.72,-.3],[.35,-.92,-.4],[.62,-.7,-.3],[.82,-.85,0]],.065),NIGHT,{cs:.8}),
   P(U(.03,Cp([0,.7,-.1],[0,.94,-.14],.04),Sp([0,.97,-.14],.09)),ROSE,{cl:1,cs:.7}),
  ]},800,{cell:.022}],
 // a satellite that has been in a fight
 satellite:[()=>{
  const B=Su(.08,Bx([0,0,0],[.36,.42,.34],.12),Sp([.45,.35,.35],.25));
  const wing=(s,tilt)=>{const at=f=>Xf(f,[s*.4,0,0],[0,0,tilt]);return{arm:at(Cp([0,0,0],[s*.28,0,0],.06)),frame:at(Bx([s*.72,0,0],[.46,.3,.045],.035)),cells:at(U(0,[0,1,2].flatMap(i=>[-1,1].flatMap(j=>[-1,1].map(k=>Bx([s*(.44+i*.28),j*.135,k*.042],[.115,.11,.022],.015))))))}};
  const W=[wing(-1,.12),wing(1,-.55)];
  return[
   P(B,GOLD,{m:1,cl:.6}),
   P(U(0,W.map(w=>U(.02,w.arm,w.frame))),CHALK,{cl:.5}),
   P(U(0,W.map(w=>w.cells)),'#2f6fe8',{cl:1,cs:.6}),
   P(Su(.03,Cp([0,.5,0],[0,.72,.05],.06,.07),Sp([0,0,0],0)),STEEL_,{m:1}),
   P(Su(.03,El([0,.8,.08],[.42,.2,.42]),El([0,.93,.1],[.39,.2,.39])),CHALK,{cl:.5}),
   P(U(.02,Cp([0,.75,.09],[.04,1.05,.14],.03),Sp([.04,1.07,.14],.08)),ROSE,{cl:1,cs:.6}),
   // one eye left, and a plaster over the other
   P(Cy([-.1,.04,.28],[-.1,.04,.46],.2,.04),STEEL_,{m:1,cs:.7}),P(Sp([-.1,.04,.45],.13),AQUA,{e:1,cs:.6}),P(Sp([-.08,.05,.57],.055),NIGHT,{cs:.4,nl:1}),
   P(U(0,[-.75,.75].map(a=>Xf(Bx([0,0,0],[.15,.04,.025],.02),[.18,.08,.35],[0,0,a]))),'#f2b48c',{cs:.5,nl:1}),
   P(Tu(.02,[[-.2,-.4,0],[-.28,-.7,.1],[-.1,-.82,.2],[-.22,-1,.18]],.045),NIGHT,{cs:.7}),
  ]},800,{cell:.022}],
 // the one thing that never gets fixed in orbit
 toilet:[()=>{
  const bowl=Su(.05,U(.14,Cy([0,-.6,0],[0,-.44,0],.34,.07,.28),Cp([0,-.48,.02],[0,-.1,.1],.18,.24),El([0,.02,.16],[.4,.3,.48])),Pl([0,-1,0],-.14),El([0,.17,.2],[.29,.2,.36]));
  return[
   P(bowl,CHALK,{cl:.8}),
   P(El([0,.01,.2],[.28,.06,.35]),'#39a8e8',{cl:1}),
   P(Su(.03,El([0,.17,.17],[.43,.07,.51]),El([0,.17,.2],[.27,.3,.34])),ROSE,{cl:.5}),
   P(U(.07,Bx([0,.4,-.33],[.39,.32,.15],.09),Cp([0,.1,-.3],[0,.1,-.05],.14)),CHALK,{cl:.8}),
   P(Bx([0,.76,-.33],[.43,.06,.19],.05),CHALK,{cl:.8}),
   P(U(.03,Cy([.38,.57,-.28],[.47,.57,-.28],.07,.02),Cp([.46,.57,-.28],[.48,.52,-.1],.045)),GOLD,{m:1,cl:1,cs:.6}),
   // the roll, on its way
   P(Su(.02,Cy([-.62,.32,-.2],[-.36,.32,-.2],.19,.04),Cy([-.8,.32,-.2],[-.2,.32,-.2],.06,.01)),'#fffdf4',{cs:.8}),
   P(Tu(.02,[[-.5,.48,-.18],[-.62,.56,.1],[-.8,.4,.36],[-.7,.52,.66],[-.86,.7,.86]],.045),'#fffdf4',{cs:.8}),
   // and somebody's fish, free at last
   P(Xf(U(.04,El([0,0,0],[.09,.15,.21]),Xf(Poly([[0,0],[-.18,.14],[-.18,-.14]],.035,.02),[0,0,-.17],[0,-PI/2,0])),[.08,1.12,.14],[.45,0,0]),'#ff9a1e',{cl:.8,cs:.6}),
   P(U(0,two(s=>Sp([.08+s*.08,1.12,.27],.036))),NIGHT,{cs:.4,nl:1}),
   P(U(.03,[[-.05,.9,.05,.055],[.16,.98,.1,.045]].map(([x,y,z,r])=>Sp([x,y,z],r))),'#8fd4ff',{cl:1,cs:.6}),
  ]},850,{cell:.022}],

 // ---------- an engine at the end of the duel deck, nozzle to +z
 engine:[()=>{
  const bellOut=mk((x,y,z)=>{const t=max(0,min(1,(z+.5)/2.7)),r=1.35+1.25*t**.65;return max((hypot(x,y)-r)*.8,-.5-z,z-2.2)},[-2.7,-2.7,-.5,2.7,2.7,2.2]);
  const hollow=mk((x,y,z)=>{const t=max(0,min(1,(z+.5)/2.7)),r=1.0+1.25*t**.65;return max((hypot(x,y)-r)*.8,.1-z)},[-2.5,-2.5,.1,2.5,2.5,3]);
  const loop=a=>{const c=cos(a),s=sin(a),p=(r,z)=>[c*r,s*r,z];return[[p(1.7,-1.3),p(2.0,-.8),p(1.9,-.15),p(2.14,.55),p(2.36,1.15)],.17]};
  return[
   P(Su(.08,bellOut,hollow),CHALK,{cl:.5}),
   P(U(0,To([0,0,2.2],[0,0,1],2.42,.19),To([0,0,.55],[0,0,1],2.08,.15)),ORANGE_,{cl:.6}),
   P(U(.15,Cy([0,0,-2],[0,0,-1.35],1.9,.18),Cy([0,0,-1.5],[0,0,-.4],1.15,.1),Cy([0,0,-.75],[0,0,-.3],1.5,.12)),DARK,{cl:.5}),
   P(El([0,0,.15],[1.15,1.15,.35]),AQUA,{e:1}),P(Sp([0,0,.4],.42),'#eaffff',{e:1}),
   pipes([.4,1.65,2.75,3.95,5.05].map(loop),COPPER,{m:1,cl:.6},7),
   P(U(0,circle(8,1.6,(x,y)=>Sp([x,y,-1.4],.2))),GOLD,{m:1,cl:.8,cs:.8}),
   // a tag nobody pulled off before launch
   P(Xf(U(.01,Su(.01,Bx([0,-.6,0],[.28,.55,.06],.05),Cy([0,-.18,-.2],[0,-.18,.2],.08,0))),[.75,-2.15,2.3],[0,0,.25]),ROSE,{cl:.5,cs:.7}),
   P(Tu(.02,[[.4,-2.36,2.3],[.7,-2.55,2.38],[.79,-2.33,2.3]],.05),STEEL_,{m:1,cs:.7}),
  ]},1600,{cell:.055,ink:.05}],

 // ---------- a solar panel of the duel, thin along x, 7 by 7 round its middle
 panel:[()=>panel(false),2000,{cell:.045,ink:.045}],
 panel_cracked:[()=>panel(true),2600,{cell:.045,ink:.045}],

 // ---------- a tower of the cable car: a lattice, a spoked wheel for the rope, and a bird that will not leave
 pylon:[()=>pylon(7.9),3000,{cell:.028}],
 pylon_tall:[()=>pylon(8.9),3100,{cell:.028}],

 // ---------- a bench of the chair lift. Origin on the rope, the seat 1.9 below. sk: the slats take the paint
 seat:[()=>{
  const slat=(y,z,h,d)=>Bx([0,y,z],[.74,h,d],.04),arm=s=>[[[0,-.18,0],[s*.24,-.42,-.12],[s*.74,-.66,-.38],[s*.79,-1.2,-.48],[s*.79,-1.92,-.44],[s*.79,-2.02,.3]],.055];
  return[
   P(U(.08,Bx([0,0,0],[.1,.12,.24],.06),Cy([0,-.28,0],[0,-.08,0],.08,.03)),DARK,{cl:.5}),
   P(U(0,two(s=>Cy([-.15,.09,s*.15],[.15,.09,s*.15],.1,.03))),STEEL_,{m:1,cs:.7}),
   pipes([arm(-1),arm(1),[[[-.79,-1.6,-.47],[.79,-1.6,-.47]],.045]],'#46508c',{cl:.5},7),
   P(U(0,[-.13,.08,.29].map((z,i)=>slat(-1.9-(i==2?.025:0),z,.04,.095)),[-1.33,-1.57].map((y,i)=>Xf(Bx([0,0,0],[.74,.095,.035],.03),[0,y,-.4+i*.02],[-.12,0,0]))),'#ffffff',{sk:1,cl:.4}),
   // the bar over the lap, swung down
   pipes([[[[-.79,-1.55,-.45],[-.81,-1.6,.22],[-.66,-1.66,.44],[.66,-1.66,.44],[.81,-1.6,.22],[.79,-1.55,-.45]],.045]],GOLD,{m:1,cl:.6},7),
   // snow on the back, and an icicle or two
   P(U(.07,[[-.55,.085],[-.4,.06],[.45,.075],[.62,.06]].map(([x,r])=>El([x,-1.23,-.43],[r*2.3,r,r*1.2]))),FROST,{cs:.7}),
   P(U(.02,[[-.6,.24],[-.48,.15],[.3,.19]].map(([x,h])=>Cp([x,-1.94,.32],[x,-1.94-h,.32],.045,.008))),ICY,{cl:1,cs:.6}),
  ]},800,{cell:.018}],
 // whoever missed the last stop. Sits on the bench, so the same origin
 rider:[()=>{
  const X=-.2,skull=U(.07,El([X,-1.1,-.14],[.24,.23,.22]),El([X,-1.24,0],[.17,.12,.15]));
  const socket=s=>El([X+s*.095,-1.08,.1],[.08,.085,.08]);
  return[
   P(Su(.025,U(.03,skull,two(s=>To([X+s*.27,-1.1,-.14],[0,0,1],.07,.035))),socket(-1),socket(1),El([X,-1.18,.18],[.035,.03,.05])),BONE,{cl:.35}),
   P(U(0,two(s=>El([X+s*.095,-1.08,.055],[.055,.06,.04]))),NIGHT,{cs:.5,nl:1}),
   P(Sp([X+.1,-1.085,.095],.025),AQUA,{e:1,cs:.4}),
   P(In(.005,Of(skull,.012),Bx([X,-1.27,.15],[.11,.035,.1],.02)),NIGHT,{cs:.5,nl:1}),
   P(U(0,[-.07,-.023,.023,.07].map(x=>Bx([X+x,-1.27,.138],[.017,.03,.022],.008))),FROST,{cs:.4,nl:1}),
   // ribs, hips, and bones in all directions
   P(U(.02,Tu(.03,[[X,-1.3,-.18],[X,-1.55,-.22],[X,-1.8,-.12]],.05),[-1.42,-1.52,-1.62].map((y,i)=>two(s=>Tu(.02,[[X,y,-.24],[X+s*(.19-i*.02),y-.02,-.12],[X+s*.04,y-.07,.03]],.028))),Cp([X,-1.4,.035],[X,-1.64,.035],.032),El([X,-1.82,-.1],[.16,.07,.11])),BONE,{cl:.35,cs:.8}),
   P(U(.02,
     Tu(.02,[[X-.18,-1.38,-.14],[X-.36,-1.6,.08],[X-.25,-1.66,.41]],.045),Sp([X-.25,-1.66,.43],.08),
     Tu(.02,[[X+.18,-1.38,-.14],[X+.42,-1.3,.02],[X+.5,-.98,.08]],.045),Sp([X+.5,-.94,.08],.075),[-1,0,1].map(i=>Cp([X+.5,-.94,.08],[X+.5+i*.08,-.8,.08],.028)),
     two(s=>U(.02,Tu(.02,[[X+s*.09,-1.81,-.08],[X+s*.17,-1.8,.4],[X+s*.19,-2.26,.48]],.052),Sp([X+s*.17,-1.8,.4],.075),El([X+s*.19,-2.3,.55],[.08,.05,.13])))),BONE,{cl:.35,cs:.8}),
   // a scarf that did not help
   P(U(.04,To([X,-1.34,-.13],[0,1,.2],.14,.065),Tu(.03,[[X+.12,-1.34,-.06],[X+.38,-1.4,-.08],[X+.62,-1.33,-.17],[X+.86,-1.4,-.2]],[.07,.062,.058,.05])),'#e8303f',{cl:.2,cs:.8}),
   P(U(0,[.35,.57,.79].map(t=>In(.005,Of(Tu(.03,[[X+.12,-1.34,-.06],[X+.38,-1.4,-.08],[X+.62,-1.33,-.17],[X+.86,-1.4,-.2]],[.07,.062,.058,.05]),.012),Bx([X+t,-1.37,-.15],[.035,.3,.3],.01)))),FROST,{cs:.5,nl:1}),
   // frost on the crown
   P(U(.03,[[-.1,.09],[.01,.14],[.12,.08]].map(([x,h])=>Cp([X+x,-.91,-.16],[X+x*1.5,-.91+h,-.18],.05,.008))),ICY,{cl:1,cs:.6}),
  ]},1500,{cell:.013,ink:.018}],

 // ---------- the rope runs through these: rollers on a grip, and a neck that goes down into the gearbox under it
 grip:[()=>{
  return[
   P(U(.07,Bx([0,.3,0],[1.9,.1,.18],.08),Bx([0,.16,0],[.35,.22,.26],.1),Cp([0,.1,0],[0,-1.2,0],.17)),DARK,{cl:.5}),
   P(U(0,two(s=>U(0,[-.27,.27].map(d=>Su(.02,Cy([s*1.7+d,0,-.22],[s*1.7+d,0,.22],.24,.05),To([s*1.7+d,0,0],[0,0,1],.1,.035)))))),'#8d96c2',{m:1,cl:.6}),
   P(U(0,two(s=>U(.04,two(q=>Bx([s*1.7,.14,q*.28],[.5,.2,.05],.04))))),ORANGE_,{cl:.5}),
   P(U(0,two(s=>U(0,[-.27,.27].flatMap(d=>[-1,1].map(q=>Sp([s*1.7+d,0,q*.34],.085)))))),GOLD,{m:1,cl:.8,cs:.7}),
   P(U(0,two(s=>Cp([s*1.25,.42,0],[s*.5,.42,0],.07))),STEEL_,{m:1,cs:.8}),
   P(U(.03,Cy([0,.38,0],[0,.5,0],.13,.04),Sp([0,.55,0],.11)),ROSE,{cl:1,cs:.7}),
  ]},900,{cell:.028}],
 // fills the cube the rope bears on: a gearbox, a yoke down over the stem to the cabin roof
 hub:[()=>{
  const B=Bx([0,.5,0],[.52,.5,.52],.18);
  return[
   P(B,'#647493',{cl:.4}),
   P(U(0,[.12,.88].map(y=>skin(B,.04,Bx([0,y,0],[1,.075,1],.02)))),ORANGE_,{cl:.6}),
   pipes([-1,1].map(s=>[[[s*.44,.4,0],[s*.86,.15,0],[s*.96,-.5,0],[s*.93,-1.4,0],[s*.72,-1.96,0]],.11]),ORANGE_,{cl:.5},8),
   P(U(0,two(s=>U(.04,Bx([s*.72,-1.97,0],[.22,.07,.3],.05),Sp([s*.72,-1.9,.17],.09),Sp([s*.72,-1.9,-.17],.09)))),DARK,{cl:.5,cs:.8}),
   // two cog wheels on the faces: eyes that go nowhere
   P(U(0,two(s=>Su(.02,Cy([0,.52,s*.44],[0,.52,s*.6],.3,.04),ring(8,a=>Sp([cos(a)*.31,.52+sin(a)*.31,s*.58],.07))))),STEEL_,{m:1,cl:.6,cs:.6}),
   P(U(0,two(s=>Sp([0,.52,s*.6],.12))),GOLD,{m:1,cl:.9,cs:.6}),
   P(U(0,two(s=>U(0,two(q=>Sp([s*.53,.5+q*.2,0],.09))))),GOLD,{m:1,cl:.9,cs:.6}),
  ]},800,{cell:.024}],

 // ---------- what falls on you: one long spike and two short ones, round the middle of the long one
 icicle:[()=>{
  const ridge=f=>Di(f,(x,y,z)=>.012*sin(atan2(z,x)*4+y*5),.02);
  return[
   P(U(.02,ridge(Tu(.02,[[0,.62,0],[.02,.1,0],[-.02,-.28,.01],[0,-.75,0]],[.2,.12,.085,.012])),ridge(Cp([-.17,.62,.03],[-.33,-.08,.06],.12,.012)),ridge(Cp([.17,.62,-.03],[.32,.14,-.06],.11,.012))),'#7cc8ff',{cl:1}),
   P(U(.1,El([0,.65,0],[.27,.1,.2]),El([-.17,.64,.03],[.15,.09,.14]),El([.17,.64,-.03],[.14,.08,.13])),FROST,{cl:.4}),
   P(U(0,[Cp([.05,.36,.15],[.03,-.05,.105],.03,.012),Cp([-.23,.38,.135],[-.27,.16,.13],.024,.012)]),'#eaffff',{e:1,cs:.5,nl:1}),
  ]},420,{cell:.018,ink:.022}],

 // ---------- far out in the sea of ice: a cracked floe, and who lives on it. Its top at y 0
 floe:[()=>{
  const out=[1,.86,1.03,.9,1.05,.84,.98,.93,1.04].map((k,i)=>[cos(i/9*2*PI)*4.4*k,sin(i/9*2*PI)*4.4*k]);
  const slab=(h,y,s=1)=>Xf(Poly(out.map(([x,z])=>[x*s,z*s]),h,.14),[0,y,0],[PI/2,0,0]);
  const crack=Tu(0,[[-4.6,.02,-.6],[-2.2,.02,.3],[-.8,.02,-.5],[.9,.02,.4],[1.7,.02,2.1],[2.4,.02,4.6]],[.17,.2,.17,.2,.16,.24]);
  return[
   P(Su(.05,slab(.28,-.28),crack),FROST,{cl:.2}),
   P(slab(.34,-.72,.86),'#7fcdf0',{cl:.6}),
   P(U(.15,[[-2.7,-1.8,.8],[-2,-2.4,.55],[2.6,-1.2,.45]].map(([x,z,r])=>El([x,-.05,z],[r,r*.55,r*.8]))),FROST,{cl:.2}),
  ]},380,{cell:.08,ink:.07}],
 penguin:[()=>{
  const B=U(.2,El([0,.58,0],[.42,.58,.38]),Sp([0,1.15,.02],.32));
  return[
   P(B,'#28305c',{cl:.5}),
   P(skin(B,.025,U(.1,El([0,.55,.36],[.29,.46,.26]),two(s=>El([s*.11,1.18,.32],[.13,.14,.2])))),FROST,{cl:.3}),
   P(U(0,two(s=>Sp([s*.11,1.18,.36],.055))),NIGHT,{cs:.5,nl:1}),
   P(Cp([0,1.07,.31],[0,1.03,.56],.09,.02),ORANGE_,{cl:.6,cs:.7}),
   P(U(0,two(s=>El([s*.18,.04,.18],[.15,.06,.24]))),ORANGE_,{cl:.6}),
   P(U(0,two(s=>Tu(.05,[[s*.36,.82,0],[s*.52,.55,.04],[s*.55,.3,.1]],[.09,.07,.03]))),'#28305c',{cl:.5}),
   // sunglasses pushed up, it is on holiday
   P(U(.02,two(s=>El([s*.13,1.37,.23],[.12,.08,.07])),Cp([-.1,1.37,.28],[.1,1.37,.28],.025)),ROSE,{cl:1,cs:.6}),
  ]},380,{cell:.022}],
};
