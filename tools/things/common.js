// What many maps share: palms, firs, lamps, bounce pads, sign boards, the beach, torches, dishes, lights and flags
const PI=Math.PI,{sin,cos,atan2,hypot,abs,sqrt,max,min,floor}=Math,two=f=>[-1,1].map(f),lie=[-PI/2,0,0];
const CYAN_='#4be1ff',GOLD='#ffb91f',IRON='#4a3668',NIGHT='#1c1230',WOODEN='#a8663c',DARKWOOD='#6e3c24',STEEL_='#aab4cc',RED='#e23a2b',ORANGE_='#ff7a2f',SNOW='#eef6ff';
const fract=v=>v-floor(v),clamp01=v=>max(0,min(1,v));

// ---------- palm
// a trunk that leans to +z by half a metre and swells at the foot, with a ring for every year
const trunk=(H,r,ring)=>{const p=[],q=[];for(let i=0;i<=7;i++){const t=i/7;p.push([0,H*t*.985+.05,.5*t*t]);q.push(r*(1-.42*t)+r*.65*max(0,1-t*6))}
 const F=Di(Tu(.05,p,q),(x,y,z)=>-.07*fract(y/ring)**2+.02,.07);
 return[P(F,WOODEN,{cl:.15}),P(U(.06,[0,1,2,3,4].map(i=>{const a=i*1.257+.4;return Cp([cos(a)*r*.7,.16,sin(a)*r*.7],[cos(a)*r*2.1,.04,sin(a)*r*2.1],r*.42,r*.18)})),DARKWOOD)]};
// one fat leaf going out towards angle a: it rises, droops, folds along the middle and is torn into fingers
const frond=(a,L,W,lift,drop,off=0)=>{const ca=cos(a),sa=sin(a),mid=u=>lift*u*(1-u)*4-drop*u*u,
 w=u=>W*max(0,sin(PI*min(1,.1+.9*u)))**.6*(1-.7*max(0,1-abs(fract(u*2.8+off)-.5)*3.2)*clamp01(u*4-.5));
 const f=mk((x,y,z)=>{const r=x*ca+z*sa,s=-x*sa+z*ca,u=clamp01(r/L),h=mid(u)-.3*abs(s)*(.4+u);return max((abs(y-h)-.11)*.62,(abs(s)-w(u))*.7,-r,r-L)},
  [-L,-drop-1,-L,L,lift+.5,L]);
 const q=[];for(let i=0;i<=6;i++){const u=i/6*.86;q.push([ca*L*u,mid(u)+.02,sa*L*u])}
 return U(.08,f,Tu(.03,q,[.17,.14,.12,.1,.085,.07,.05]))};
const coconut=(c,r)=>Di(Sp(c,r),(x,y,z)=>.022*sin(x*31)*sin(y*29+1)*sin(z*33),.03);

// ---------- fir
// a ragged skirt of needles: tips hang down, the edge goes in and out. grow makes it fatter for the snow on it
const tier=(yb,R,h,n,turn,grow=0)=>mk((x,y,z)=>{const q=hypot(x,z),a=atan2(z,x)+turn,jag=1-.24*abs(sin(a*n*.5))-.07*sin(a*3+yb),Y=y+.62*min(1.25,q/R)**2,t=(Y-yb)/h;
 return max((q-(R*jag*max(0,1-t)**1.25+.16))*.62,yb-Y,(Y-yb-h)*.8)-grow},[-R-.3,yb-1.1,-R-.3,R+.3,yb+h+.3,R+.3]);
const snowline=(yb,R,turn,lo)=>mk((x,y,z)=>{const q=hypot(x,z),a=atan2(z,x)+turn,Y=y+.62*min(1.25,q/R)**2;return(yb+lo+.24*sin(a*5+yb*3)+.1*sin(a*11)-Y)*.8},[-9,-9,-9,9,99,9]);

const STEM=()=>Di(Cy([0,0,0],[0,3.4,0],.46,.04,.27),(x,y,z)=>.018*sin(atan2(z,x)*11+y*2),.03);

// ---------- sign boards, made for words eight metres wide and two high
const framePath=(hw,hh,wob)=>{const p=[];for(const[a,b,c,d]of[[-1,1,1,1],[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1]])for(let i=0;i<4;i++){const t=i/4,x=a+(c-a)*t,y=b+(d-b)*t;p.push([x*hw+(i?wob*sin(i*2.3+a*3+b):0),y*hh+(i?wob*cos(i*1.7+a+b*5):0),.03])}p.push(p[0]);return p};
const board=(col,frame,wob,extra,paint)=>[
 P(Bx([0,0,-.03],[4.06,1.08,.08],.03),col,{cf:paint,cl:.2}),
 P(Tu(.06,framePath(4.16,1.17,wob),.155),frame,{cl:.4}),
 ...extra];
const corners=(f,x=4.14,y=1.15)=>[-1,1].flatMap(a=>[-1,1].map(b=>f(a*x,b*y,a,b)));

// ---------- a parasol cloth built by hand, every other gore of one colour: eight ribs, the edge sags between them
const canopy=(odd,R=2.15)=>{const M=new T.Matrix4().compose(V(0,3.25,0),new T.Quaternion().setFromEuler(new T.Euler(-.14,0,.17)),V(1,1,1)),
 at=(a,k,up)=>{const sc=abs(sin(a*4)),E=R-.22*sc;return V(cos(a)*k*E,.86*(1-k*k)-.16*sc*k+up,sin(a)*k*E).applyMatrix4(M).toArray()};
 const p=[],idx=[],tri=(a,b,c)=>{const n=p.length/3;p.push(...a,...b,...c);idx.push(n,n+1,n+2)},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 for(let g=odd;g<16;g+=2){const a=g*PI/8,b=a+PI/8;
  for(let k=0;k<4;k++){const u=k/4,v=(k+1)/4;quad(at(a,u,.05),at(b,u,.05),at(b,v,.05),at(a,v,.05));quad(at(a,u,-.04),at(a,v,-.04),at(b,v,-.04),at(b,u,-.04))}
  quad(at(a,1,.05),at(b,1,.05),at(b,1,-.04),at(a,1,-.04))}
 const pos=new Float32Array(p),q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(pos,3));q.setIndex(idx);q.computeVertexNormals();
 return{f:mk(()=>9,[-R-.5,2.4,-R-.5,R+.5,4.4,R+.5]),geo:()=>({pos,N:q.attributes.normal.array,idx:idx.slice()})}};

// ---------- the dish, in its own frame: the bowl looks along +z
const bowl=(R,d,t,grow=0)=>mk((x,y,z)=>{const q=hypot(x,y),k=(q/R)**2;return max((abs(z-d*k)-t)*.75,q-R-grow)},[-R-.2,-R-.2,-t-.1,R+.2,R+.2,d+t+.1]);

const THINGS={
 // ---------- palm: two trunks (about 7 and 13 tall) and one crown
 palm_trunk:[()=>trunk(7,.34,.62),260,{cell:.06,ink:.05}],
 palm_tall:[()=>trunk(13,.38,.86),340,{cell:.08,ink:.06}],
 palm_crown:[()=>{
  const F=[0,1,2,3,4,5,6,7].map(i=>{const a=i/8*2*PI+PI/2+PI/8,low=i%2;return frond(a,low?3.15:2.7,low?.62:.55,low?1.0:1.45,low?1.6:.6,i*.31)});
  const nut=[0,-.8,.7],face=(x,y,o=.01)=>onto(Sp(nut,.54),[x*1.35,(y+.34)*1.35+nut[1],nut[2]+2],[x*.8,(y+.34)*1.35+nut[1],nut[2]],o);
  return[
   P(U(.03,F.filter((_,i)=>i%2==0)),'#3cc46a',{cl:.35}),P(U(.03,F.filter((_,i)=>i%2)),'#1d8f5e',{cl:.35}),
   P(U(.1,Cp([0,-.6,0],[0,.22,0],.26,.17),Cp([0,.2,0],[.12,.72,-.05],.13,.02),Cp([0,.15,0],[-.25,.5,.12],.11,.02)),'#8fd64a',{cl:.4}),
   P(U(0,coconut([-.6,-.55,.05],.44),coconut([.57,-.6,-.1],.42),coconut([0,-.35,-.25],.45)),'#7a4a2a',{cl:.2}),
   P(coconut(nut,.54),'#a8683a',{cl:.3}),
   // it has been asleep up there for weeks
   P(U(0,two(s=>Tu(.02,[face(s*.07,-.22),face(s*.15,-.29),face(s*.24,-.22)],.045))),NIGHT,{nl:1,cs:.7,lk:1}),
   P(Tu(.02,[face(-.18,-.44),face(-.06,-.52),face(.08,-.52),face(.2,-.42)],[.035,.06,.06,.035]),CREAM,{cs:.7,lk:1}),
  ]},1300,{cell:.05,ink:.05}],

 // ---------- bounce pad: a squat rubber mushroom on springs. The skin is about .4 high
 pad:[()=>{
  const flat=(f)=>Xf(f,[0,.385,0],lie),arrow=flat(Poly([[-.24,-.12],[.24,-.12],[.24,.5],[.6,.5],[0,1.12],[-.6,.5],[-.24,.5]],.04,.03));
  const mouth=To([0,.39,.62],[0,1,0],.25,.085);
  return[
   P(Cy([0,0,0],[0,.08,0],1.88,.03,1.82),NIGHT,{cl:.3}),
   P(U(0,ring(7,a=>Di(Cy([cos(a)*1.72,.03,sin(a)*1.72],[cos(a)*1.55,.33,sin(a)*1.55],.22,.03),(x,y,z)=>.06*sin(y*66),.07))),STEEL_,{m:1,cl:.5,cs:.5}),
   P(Di(To([0,.33,0],[0,1,0],1.4,.14),(x,y,z)=>.014*max(0,sin(atan2(z,x)*24)),.03),'#3a2a5a',{cl:.5}),
   P(U(0,ring(10,a=>Sp([cos(a+.2)*1.42,.47,sin(a+.2)*1.42],.14))),GOLD,{m:1,cl:.8,cs:.55}),
   P(Su(.05,Cy([0,.18,0],[0,.375,0],1.32,.06),El([0,.62,0],[1.3,.27,1.3])),CYAN_,{cl:.9}),
   P(arrow,CREAM,{cl:.5,cs:.7}),
   P(mouth,PINK,{cl:.8,cs:.6}),P(El([0,.37,.62],[.24,.02,.24]),NIGHT,{nl:1,cs:.6}),
   P(U(0,two(s=>El([s*.62,.39,.3],[.23,.07,.28]))),'#ffffff',{cl:1,cs:.6}),P(U(0,two(s=>El([s*.6,.455,.23],[.11,.04,.13]))),NIGHT,{cs:.45,nl:1}),
  ]},1500,{cell:.035,ink:.035}],

 // ---------- fir: eight tall, snow on every skirt, a face in the trunk
 fir:[()=>{
  const stem=STEM();
  const T=[[2.45,2.25,2.5,11,0],[3.9,1.8,2.3,10,.5],[5.2,1.35,2.1,8,.15]],F=T.map(t=>tier(...t)),
   tip=Tu(.1,[[0,6.1,0],[-.04,6.9,0],[.06,7.5,0],[.34,7.9,.05],[.52,7.88,.05]],[.72,.4,.22,.09,.05]);

  return[
   P(U(.05,F,tip),'#217a5c',{sk:1}),
   P(U(.04,T.map(([yb,R,h,n,turn],i)=>Di(In(.09,tier(yb,R,h,n,turn,.13),snowline(yb,R,turn,.66)),(x,y,z)=>.05*sin(x*5.1)*sin(y*4.3+2)*sin(z*4.7),.06)),In(.05,Of(tip,.07),Pl([.25,-1,0],-6.65))),SNOW,{cl:.3}),
   P(U(.06,stem,[0,1,2,3].map(i=>{const a=i*1.6+.9;return Cp([cos(a)*.22,.2,sin(a)*.22],[cos(a)*.72,.04,sin(a)*.72],.18,.07)})),'#7a4a30'),
  ]},1000,{cell:.055,ink:.045}],

 // the knot face of the trunk, placed like the tree
 firface:[()=>{const stem=STEM(),at=(x,y,o=0)=>onto(stem,[x,y,2],[x,y,0],o);return[
   // the knot face
   P(U(0,two(s=>El(at(s*.19,1.44,-.02),[.16,.18,.1]))),'#fff3d8',{cl:.7,cs:.9}),
   P(U(0,two(s=>Sp(at(s*.15,1.41,.1),.08))),NIGHT,{cs:.6,nl:1}),
   P(U(.02,two(s=>Cp(at(s*.05,1.6,.1),at(s*.34,1.8,.04),.085,.06)),Cp(at(0,1.28,.03),at(0,1.08,.1),.08,.12)),DARKWOOD,{cs:.9}),
   P(In(.015,Of(stem,.012),El([0,.76,.44],[.26,.13,.22])),NIGHT,{cs:.8,nl:1}),
   P(U(0,two(s=>Cp(at(s*.1,.87,.01),at(s*.1,.78,.02),.055,.035))),CREAM,{cs:.6,nl:1}),
  ]},360,{cell:.03,ink:.03}],

 // ---------- street lamp: cast iron with a swan neck and a banana for a bulb, which hangs at [0,4.45,.72]
 lamp:[()=>{
  const ban=Tu(.03,[[0,4.66,.72],[0,4.48,.79],[0,4.3,.76],[0,4.19,.64]],[.09,.17,.15,.06]);
  return[
   P(U(.08,Cy([0,0,0],[0,.18,0],.42,.05,.38),Cy([0,.1,0],[0,.62,0],.3,.06,.16),Cp([0,.5,0],[0,3.75,0],.13,.095),
     Tu(.04,[[0,3.7,0],[0,4.4,.02],[0,4.88,.22],[0,5.04,.5],[0,4.94,.72],[0,4.76,.72]],[.1,.085,.08,.075,.07,.08]),
     To([0,1.05,0],[0,1,0],.13,.065),To([0,3.35,0],[0,1,0],.11,.06),Tu(.03,[[0,3.95,.05],[0,4.25,.4],[0,4.5,.28],[0,4.38,.18]],.05)),IRON,{cl:.5}),
   P(U(0,ring(6,a=>Sp([cos(a)*.33,.19,sin(a)*.33],.065))),GOLD,{m:1,cl:.7,cs:.6}),
   P(Su(.02,Cy([0,4.62,.72],[0,4.86,.72],.32,.04,.08),Cy([0,4.5,.72],[0,4.68,.72],.24,.02,.2)),IRON,{cl:.5,cs:.7}),
   P(ban,'#ffe04a',{e:1,cs:.6}),P(Sp([0,4.17,.62],.062),'#8a5a24',{cs:.5}),
   // a cage that has been walked into
   P(U(.02,ring(3,a=>Tu(.02,[[cos(a+.5)*.24,4.66,.72+sin(a+.5)*.24],[cos(a+.5)*.31,4.42,.72+sin(a+.5)*.31],[cos(a+.5)*.18,4.14,.72+sin(a+.5)*.18],[0,4.05,.72]],.028)),Sp([0,4.04,.72],.065)),IRON,{cl:.5,cs:.6}),
   P(In(.01,Of(Cp([0,.5,0],[0,3.75,0],.13,.095),.025),Xf(Bx([0,0,0],[.3,.24,.3],.08),[0,1.72,.15],[0,0,.25])),PINK,{cs:.45,cl:.5}),
   P(U(0,two(s=>Sp([s*.055,1.8,.135],.032)),Tu(.01,[[-.08,1.69,.125],[0,1.63,.14],[.08,1.69,.125]],.022)),NIGHT,{nl:1,cs:.35}),
  ]},800,{cell:.034}],

 // ---------- sign boards
 sign_plank:[()=>board('#6a3c22','#c07c42',.035,[
  P(U(0,corners((x,y)=>Sp([x,y,.17],.13))),'#6b6488',{m:1,cl:.6,cs:.6}),
  // a plank nailed on where the frame gave up, and a banana peel left on top
  P(Xf(Bx([0,0,0],[.5,.14,.07],.04),[-3.55,1.18,.16],[0,0,.42]),'#d99a52',{cl:.2}),
  P(U(.04,Sp([2.5,1.4,.05],.13),[[-.42,-.28,.14],[.1,-.5,.22],[.46,-.18,.1]].map(([x,y,z])=>Tu(.04,[[2.5,1.44,.05],[2.5+x*.55,1.42,z*.8],[2.5+x,1.4+y,z+.1]],[.1,.08,.035]))),'#ffd21f',{cl:.5,cs:.7}),
 ],(x,y,z)=>abs(fract((y+1.08)/.72)-.5)>.468?'#2e170c':floor((y+1.08)/.72)%2?'#5c3320':'#6e4026'),620,{cell:.055,ink:.045}],
 sign_tin:[()=>board('#24365a','#9aa6c4',.018,[
  P(U(0,corners((x,y)=>Sp([x,y,.16],.14)),[-1.4,1.4].flatMap(x=>[-1,1].map(s=>Sp([x,s*1.17,.16],.11)))),'#e8ecf8',{m:1,cl:.8,cs:.6}),
  P(Xf(Su(.01,Bx([0,0,0],[.36,.3,.04],.03),corners((x,y)=>Sp([x,y,.06],.06),.25,.19)),[3.7,-.93,.15],[0,0,-.3]),'#e8913c',{m:1,cl:.4,cs:.7}),
  P(U(.03,two(s=>Cy([s*2.9,1.2,0],[s*2.9,1.55,0],.09,.02))),'#6b7399',{m:1}),
  P(U(0,two(s=>Sp([s*2.9,1.68,0],.19))),'#ff5a3c',{e:1}),
 ],(x,y,z)=>abs(fract(x/1.62)-.5)>.485?'#16223c':'#27395e'),620,{cell:.055,ink:.045}],
 sign_neon:[()=>board('#221446','#ee2f78',.012,[
  P(U(0,[-3.2,-1.6,0,1.6,3.2].map(x=>Sp([x,1.25,.16],.14))),'#fff3b0',{e:1,cs:.6}),
  P(U(0,[-2.4,-.8,.8,2.4].map(x=>Sp([x,-1.23,.16],.14))),CYAN_,{e:1,cs:.6}),
  P(U(0,corners((x,y)=>Sp([x,y,.14],.24))),GOLD,{m:1,cl:.8}),
  // a star that has come loose
  P(Xf(Poly([0,1,2,3,4,5,6,7,8,9].map(i=>[sin(i*PI/5)*(i%2?.24:.55),cos(i*PI/5)*(i%2?.24:.55)]),.09,.05),[-3.95,1.2,.22],[0,0,.35]),'#ffe23d',{e:1,cs:.7}),
 ]),620,{cell:.055,ink:.045}],

 // ---------- the beach: a crooked parasol, a deck chair at [1.7,0,0] and what somebody left there
 parasol:[()=>{
  const top=[-.15,4.16,-.12];
  const side=x=>[[x,.46,1.15],[x,.34,.4],[x,.22,-.25],[x,.72,-.72],[x,1.3,-1.12]];
  const cloth=(i)=>{const p=side(1.7);return U(0,[-.33,-.11,.11,.33].filter((_,j)=>j%2==i).map(o=>U(.02,p.slice(1).map((q,k)=>{const a=p[k],d=[q[1]-a[1],q[2]-a[2]],L=hypot(...d);return Xf(Bx([0,0,0],[.112,.045,L/2+.02],.025),[1.7+o,(a[1]+q[1])/2+.05,(a[2]+q[2])/2],[-atan2(d[0],d[1]),0,0])}))))};
  return[
   ...[0,1].map(i=>{const c=canopy(i);return P(c.f,i?CREAM:'#ee2f78',{geo:c.geo,sk:i?0:1,cl:.3})}),
   P(U(.03,Tu(.03,[[0,0,0],[.02,1.6,0],[-.06,3,-.04],top],[.09,.075,.065,.05]),Cy([0,0,0],[0,.16,0],.26,.05,.14)),CREAM,{cl:.5}),
   P(U(.04,Sp([top[0]-.02,top[1]+.1,top[2]-.02],.14),Cp([top[0],top[1],top[2]],[top[0]-.08,top[1]+.36,top[2]-.06],.06,.03)),GOLD,{m:1,cl:.8}),
   P(U(.02,two(s=>U(.02,Tu(.03,side(1.7+s*.56),.07),Tu(.02,[[1.7+s*.58,0,.95],[1.7+s*.57,.36,.4],[1.7+s*.57,.72,-.72]],.062),Tu(.02,[[1.7+s*.58,0,-1.05],[1.7+s*.57,.72,-.72],[1.7+s*.57,.62,.2]],.062))),Cp([1.14,1.3,-1.12],[2.26,1.3,-1.12],.065),Cp([1.14,.46,1.15],[2.26,.46,1.15],.065)),WOODEN,{cl:.3}),
   P(cloth(0),'#35c4e0',{cl:.2}),P(cloth(1),CREAM,{cl:.2}),
   // a coconut with a straw and a little umbrella of its own
   P(Su(.02,Sp([.7,.22,.72],.24),Bx([.7,.5,.72],[.3,.14,.3],.02)),'#7a4a2a',{cl:.2,cs:.7}),P(Cy([.7,.34,.72],[.7,.37,.72],.17,.01),'#fff1d8',{cs:.5}),
   P(Tu(.02,[[.66,.34,.7],[.56,.7,.68],[.4,.76,.68]],.035),RED,{cs:.5}),
   P(U(0,Cp([.76,.34,.74],[.86,.68,.8],.02)),CREAM,{cs:.4}),P(Cy([.84,.62,.79],[.87,.74,.82],.18,.02,.02),GOLD,{cs:.5}),
   // and the sunglasses they left on the sand
   P(U(.02,two(s=>To([2.5+s*.15,.06,.95],[0,1,.2],.11,.042)),Cp([2.44,.07,.95],[2.56,.07,.95],.03)),NIGHT,{cl:1,cs:.5}),
  ]},2400,{cell:.034}],

 // ---------- a tiki pole that bites its own fire bowl. Four tall
 torch:[()=>{
  const head=U(.14,Cp([0,2.05,0],[0,2.58,0],.3,.34),El([0,1.98,.08],[.3,.22,.27])),
   flame=(x,y,z,h,r,lean)=>U(r*.5,Cp([x,y,z],[x+lean*.3,y+h*.3,z],r*.85,r*.8),Tu(r*.4,[[x+lean*.3,y+h*.26,z],[x+lean,y+h*.64,z],[x+lean*.35,y+h,z]],[r*.8,r*.45,r*.05]));
  return[
   P(U(.07,Cp([0,.15,0],[0,2,0],.17,.15),head,Cy([0,0,0],[0,.2,0],.34,.07,.24),two(s=>El([s*.34,2.36,0],[.09,.18,.09]))),WOODEN,{cl:.15,cf:(x,y,z)=>sin(atan2(z,x)*9+y*1.4)>.8?'#8f5230':WOODEN}),
   P(U(.02,two(s=>Cp([s*.04,2.52,.36],[s*.3,2.68,.26],.085,.06)),Cp([0,2.46,.32],[0,2.26,.4],.06,.1)),DARKWOOD,{cl:.2}),
   P(U(0,two(s=>El([s*.15,2.43,.29],[.1,.085,.07]))),'#ffe23d',{e:1,cs:.5}),P(U(0,two(s=>Sp([s*.13,2.42,.355],.04))),NIGHT,{cs:.4,nl:1}),
   // grinning with the effort
   P(In(.02,Of(head,.018),El([0,2.06,.3],[.25,.12,.2])),'#3a1420',{cs:.6}),
   P(U(0,[-.16,-.055,.055,.16].map(x=>Bx([x,2.12-abs(x)*.12,.33-x*x*1.4],[.045,.05,.035],.02))),CREAM,{cs:.5}),
   P(Su(.03,Cy([0,2.74,0],[0,3.12,0],.26,.06,.5),Sp([0,3.42,0],.43)),'#5d5478',{m:1,cl:.5}),
   P(U(0,[-.24,-.08,.08,.24].map(x=>Cp([x*.9,2.72,.33-x*x*.7],[x*1.15,3.0,.47-x*x*1.1],.075,.028))),CREAM,{cl:.5,cs:.6}),
   P(U(.01,[1.0,1.1,1.2].map(y=>To([0,y,0],[.06,1,0],.16,.05)),[1.72,1.82].map(y=>To([0,y,0],[-.05,1,0],.155,.05))),'#e8c98c',{cs:.6}),
   P(U(.05,flame(0,3.16,0,.86,.27,.08),flame(-.2,3.1,.05,.5,.13,-.14),flame(.21,3.1,-.04,.55,.13,.14)),'#ff7a1e',{e:1}),
   P(flame(0,3.16,.17,.46,.15,-.04),'#ffd23d',{e:1,cs:.7}),
  ]},1300,{cell:.032}],

 // ---------- the dish, eleven wide. It turns round [0,0,0], which sits on top of its mast
 dish:[()=>{
  const R=5.4,at=f=>Xf(f,[0,1.5,1.7],[-.62,0,0]),back=(a,q)=>[cos(a)*q,sin(a)*q,1.15*(q/R)**2-.2];
  const B=Di(bowl(R,1.15,.13),(x,y,z)=>.09*max(0,1-hypot(x+2.4,y-1.6)/1.1)-.05*max(0,1-hypot(x-1.5,y+2.8)/.8),.1);
  return[
   P(at(B),'#eef0f8',{cl:.4}),
   P(at(Su(.02,To([0,0,1.15],[0,0,1],R,.2),Bx([R*.8,R*.75,1.15],[.35,.35,.5],.05))),ORANGE_,{cl:.5}),
   P(at(U(.05,ring(8,a=>Tu(.05,[back(a,.5),back(a,2.4),back(a,3.9),back(a,R-.2)],[.22,.18,.15,.11])),To([0,0,.25],[0,0,1],3,.11),Cy([0,0,-.75],[0,0,.05],.95,.15,1.15))),'#b7c0dc',{cl:.4}),
   P(U(.15,Cp([0,.9,.9],[0,.1,0],.5,.55),Cy([0,-.55,0],[0,.5,0],.9,.12,.75),two(s=>Cp([s*.6,.1,.2],[s*.5,1.1,1],.22,.18))),'#6b7399',{m:1,cl:.4}),
   // three arms and what they hold up: it wants to see
   P(at(U(.04,ring(3,a=>Tu(.03,[[cos(a+PI/2)*4.4,sin(a+PI/2)*4.4,.75],[cos(a+PI/2)*2,sin(a+PI/2)*2,2.7],[0,0,3.35]],.11)),Cy([0,0,3],[0,0,3.5],.5,.08,.62))),ORANGE_,{cl:.5}),
   P(at(Sp([0,0,3.85],.68)),'#fffaf0',{cl:1}),P(at(Sp([.06,-.08,4.41],.3)),PINK,{cl:.8,cs:.7}),P(at(Sp([.07,-.1,4.62],.16)),NIGHT,{cl:1,cs:.6}),
   P(at(In(.05,Of(Sp([0,0,3.85],.68),.07),Pl([0,-1,-.35],-1.75))),'#d8532e',{cl:.4}),
   // patched
   P(at(In(.02,Of(B,.05),Xf(Bx([0,0,0],[.85,.7,3],.08),[-2.3,-1.7,0],[0,0,.4]))),'#8fa0cc',{cl:.4,cs:.6}),
   P(at(U(0,[[-3.1,-1.4],[-2.4,-2.45],[-1.5,-2],[-2.2,-.95]].map(([x,y])=>Sp([x,y,1.15*(x*x+y*y)/R/R+.2],.13)))),GOLD,{m:1,cs:.6}),
  ]},2200,{cell:.085,ink:.08}],
 // its mast, seven high: a gear box and a ladder
 mast:[()=>[
  P(U(.12,Cy([0,0,0],[0,.4,0],1.55,.1,1.4),Cy([0,.3,0],[0,5.8,0],1.15,.1,.68),Cy([0,5.7,0],[0,6.9,0],.5,.08,.45),[2,4].map(y=>To([0,y,0],[0,1,0],1.13-y*.085,.13))),'#8b97b8',{m:1,cl:.4}),
  P(Su(.04,Cy([0,5.45,0],[0,5.95,0],1.55,.1,1.65),Cy([0,5.75,0],[0,6.3,0],1.3,.05)),GOLD,{cl:.5}),
  P(U(.03,Bx([-1.05,1.25,.4],[.55,.75,.6],.14)),ORANGE_,{cl:.4}),
  P(U(0,[0,1,2].map(i=>Bx([-1.62,1.05+i*.25,.4],[.06,.06,.36],.03))),NIGHT,{cs:.6,nl:1}),
  P(U(0,Sp([-1.3,1.75,1.02],.14)),'#7dffb0',{e:1,cs:.6}),P(U(0,Sp([-.88,1.75,1.02],.14)),'#ff5a5a',{e:1,cs:.6}),
  P(Tu(.05,[[-1,.6,.6],[-.9,.25,1.3],[-.2,.35,1.5],[.5,.2,1.6]],.1),NIGHT),
  P(U(.02,two(s=>Tu(.02,[[s*.38,.3,1.45],[s*.38,5.5,.92],[s*.38,6.4,1.0],[s*.38,6.2,1.45]],.085)),[0,1,2,3,4,5,6].map(i=>{const t=(i+.6)/7;return Cp([-.38,.3+5.2*t,1.45-.53*t],[.38,.3+5.2*t,1.45-.53*t],.07)}),[1.2,4.4].map(y=>Cp([0,y,.5],[-.38,y,1.4-.1*y],.08))),CREAM,{cs:.55}),
 ],1100,{cell:.065,ink:.06}],
 // the aerial of the station, seven high, that a dish turns round
 aerial:[()=>[
  P(U(.08,Cy([0,0,0],[0,6.9,0],.5,.08,.3),[.9,2.6,5.6].map((y,i)=>To([0,y,0],[0,1,0],.46-i*.05,.16))),'#dfe6f7',{m:1,cl:.5}),
  P(U(.04,Bx([0,3.6,.42],[.3,.42,.22],.1),two(s=>Tu(.03,[[0,6.3,0],[s*.75,6.8,0],[s*.8,7.4,0]],.09))),ORANGE_,{cl:.4}),
  P(U(0,two(s=>Sp([s*.8,7.45,0],.17))),CYAN_,{e:1}),P(Sp([0,7.3,0],.52),'#ff5a5a',{cl:.9}),P(U(0,two(s=>Sp([s*.18,7.42,.44],.13))),'#fffaf0',{cl:1,cs:.6}),P(U(0,two(s=>Sp([s*.16,7.43,.57],.06))),NIGHT,{cs:.4,nl:1}),
 ],600,{cell:.05,ink:.05}],

 // the arm that holds the station's dish clear of its aerial: a collar at [0,0,0], the dish sits at [0,0,2]
 boom:[()=>[
  P(U(.15,Cy([0,-.45,0],[0,.45,0],.68,.1),Tu(.08,[[0,0,.4],[0,-.15,1.2],[0,0,2.05]],[.3,.22,.28])),'#6b7399',{m:1,cl:.4}),
  P(U(0,To([0,.3,0],[0,1,0],.68,.09),To([0,-.3,0],[0,1,0],.68,.09)),ORANGE_,{cl:.5}),
 ],260,{cell:.05,ink:.05}],

 // ---------- the light on a corner of an arena, from the top of the wall. It looks to +z
 flood:[()=>{
  const pole=[[0,0,0],[0,1,-.05],[0,2.1,-.12],[0,3,.05],[0,3.35,.35]];
  const heads=[[-.55,3.35,.45,-.35],[.55,3.38,.45,.35],[0,3.95,.4,0]],head=([x,y,z,a],f)=>Xf(f,[x,y,z],[.55,a,0]);
  return[
   P(U(.04,Tu(.04,pole,.2)),GOLD,{cl:.4,cf:(x,y,z)=>fract((y+z*.4)/.9)<.5?NIGHT:GOLD}),
   P(U(.05,Cy([0,0,0],[0,.22,0],.45,.06,.36),Cp([-.5,3.32,.3],[.5,3.34,.3],.12),Cp([0,3.3,.3],[0,3.85,.3],.12)),IRON,{m:1,cl:.4}),
   P(U(0,heads.map(h=>head(h,Su(.03,U(.12,Cy([0,0,-.3],[0,0,.2],.3,.1,.42),Sp([0,0,-.28],.25)),Cy([0,0,.16],[0,0,.6],.33,.02))))),'#5a4a86',{m:1,cl:.5}),
   P(U(0,heads.map(h=>head(h,El([0,0,.17],[.34,.34,.12])))),'#fff3b0',{e:1}),
   // heavy lids: it has been a long shift
   P(U(0,heads.map(h=>head(h,In(.02,Su(.02,Sp([0,0,.14],.44),Sp([0,0,.14],.35)),Pl([0,-1,-.25],-.17),Pl([0,0,-1],-.14))))),ORANGE_,{cl:.4,cs:.7}),
  ]},900,{cell:.032}],

 // ---------- a torn flag, 2.4 long from its pole at x 0, and the head carved on top of the mast
 flag:[()=>{
  const wave=x=>.2*sin(x*2.7)*min(1,x*1.4),sheet=(t,f)=>mk((x,y,z)=>max((abs(z-wave(x))-t)*.7,f(x,y+.07*x*sin(x*1.9))),[-.1,-.9,-.45,2.5,.9,.45]);
  const F=sheet(.045,(x,y)=>max(-x,x-2.35,abs(y)-.6+.04*x,(1-(abs(y)/.45))*.75-(2.35-x),.11-hypot(x-1.2,y-.33)));
  const moon=sheet(.07,(x,y)=>max(hypot(x-.9,y)-.34,.31-hypot(x-.9,y-.16)));
  return[
   P(F,'#ee2f78',{sk:1}),
   P(moon,'#ffe23d',{cs:.6}),
   P(U(0,[-.45,0,.45].map(y=>To([0,y,0],[0,1,0],.15,.05))),CREAM,{cs:.6}),
  ]},520,{cell:.035}],
 flagtop:[()=>[
  P(U(.08,Sp([0,.36,0],.3),two(s=>El([s*.31,.38,0],[.11,.13,.07])),Cy([0,-.05,0],[0,.14,0],.15,.04,.2)),WOODEN,{cl:.2}),
  P(U(.07,El([0,.27,.23],[.22,.14,.14]),two(s=>Sp([s*.1,.43,.23],.12))),'#e8b98a',{cl:.3}),
  P(U(0,two(s=>Sp([s*.095,.43,.34],.05))),NIGHT,{cl:1,cs:.45,nl:1}),
  P(Tu(.02,[[-.12,.25,.35],[0,.2,.38],[.12,.25,.35]],.025),NIGHT,{cs:.4,nl:1}),
  P(U(.03,Cy([0,.58,0],[0,.74,0],.24,.04,.18),Cy([0,.58,0],[0,.61,0],.36,.01)),RED,{cl:.5}),
 ],420,{cell:.022}],
 // one of the bunting, hung from [0,0,0], the rope along x
 pennant:[()=>[P(Xf(Poly([[-.36,0],[.36,0],[.1,-.62],[0,-.95],[-.1,-.62]],.035,.015),[0,0,0]),'#ffcb1f',{sk:1}),P(Cp([-.37,-.02,0],[.37,-.02,0],.055),CREAM)],64,{cell:.03,ink:.03,loose:1}],

 // ---------- the lamp on a wall: bolted base, glass dome, two bars. The dome takes the paint
 bulkhead:[()=>[
  P(U(.02,Cy([0,0,-.18],[0,0,-.04],.38,.03,.34),ring(4,a=>Sp([cos(a+PI/4)*.32,sin(a+PI/4)*.32,-.03],.055))),'#4a3f6a',{m:1,cl:.5}),
  P(El([0,0,-.02],[.27,.27,.29]),'#ffe27a',{sk:1,e:1}),
  P(U(0,El([-.08,.11,.25],[.055,.08,.03])),'#ffffff',{e:1,cs:.6}),
  P(U(.03,two(s=>Tu(.02,[[s*.12,.34,-.05],[s*.12,.25,.2],[s*.12,0,.32],[s*.12,-.25,.2],[s*.12,-.34,-.05]],.03)),To([0,0,-.02],[0,0,1],.3,.035)),'#35294f',{m:1,cl:.6,cs:.7}),
 ],300,{cell:.022,ink:.018}],
 // the same without its glass, round a lamp that blinks
 bulbcage:[()=>[
  P(Su(.02,Cy([0,0,-.34],[0,0,-.14],.38,.04,.35),Sp([0,0,0],.27)),'#4a3f6a',{m:1,cl:.5}),
  P(U(.03,two(s=>Tu(.02,[[s*.13,.34,-.18],[s*.14,.26,.2],[s*.14,0,.33],[s*.14,-.26,.2],[s*.13,-.34,-.18]],.024)),To([0,0,.02],[0,0,1],.31,.026)),'#35294f',{m:1,cl:.6,cs:.7}),
 ],200,{cell:.018,ink:.012}],
};
