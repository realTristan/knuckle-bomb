// Look B, the infected: near black wet fur, and out of it breaks hot glowing growth. Colour borders are real edges
(()=>{
// Infected: near black wet fur on lean muscle, and out of it breaks hot glowing growth. Scraps of gown, scrubs, restraints, hazmat.
// Every colour border is a real edge: a form of its own or a shell cut by a smooth shape, never paint on vertices.
// FUR, VIOLET, SKIN, CLOTH and PANTS are what src/zombies/look2.ts repaints, keep them in step with its list
const FUR='#2e2843',VIOLET='#3d2c50',SKIN='#a08c9e',DARK='#170f26',CLOTH='#b4dcd2',PANTS='#3c6470',TOOTH='#fff1c9',RAW='#a3224f',DEEP='#3a0a22',TONGUE='#d84a86',BONE='#e6d7b4',LEATHER='#6e3f28',BRASS='#d6a83c',CANVAS='#c7b28a',HAZ='#e9bf17',RUBBER='#28222f';
const GOO='#78ff1e',STONE='#8d8798';
const GRN={hot:'#eaffa0',mid:'#6ef51c',edge:'#1c8f30'},MAG={hot:'#ffc4ee',mid:'#ff2ea6',edge:'#b30f86'};
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]);
const patch=(a,b,k=1)=>(x,y,z)=>Math.sin(x*6.1*k+y*3.3)+Math.sin(y*7.7*k-z*5.2)+Math.sin(z*6.4*k+x*4.1+1.7)>.85?b:a;
const fur=(f,o={})=>P(f,FUR,{r:.85,...o});
const skin=(f,c=SKIN,o={})=>P(f,c,{r:.6,...o});
const half=fn=>mk(fn,[-9,-9,-9,9,9,9]);
// a torn hem: a few clean points all round
const points=(x,z,a)=>a*(Math.abs((Math.atan2(x,z)*2.2+9)%1-.5)*2-.5);
const band=(lo,hi,tear=.08)=>half((x,y,z)=>Math.max(y-hi,lo+points(x,z,tear)-y));
// a skin-tight layer over a shape, cut to a region. lift keeps it clear of what is under it
const shell=(body,region,lift,c,o={})=>P(In(.012,Of(body,lift),region),c,{r:.8,...o});
const belt=(body,fn,w,lift,c,o={})=>shell(body,half((x,y,z)=>Math.abs(fn(x,y,z))-w),lift,c,{r:.5,cs:.8,...o});
const snap=(f,p)=>{let q=[...p],n=[0,0,1];for(let i=0;i<8;i++){const e=.004,d=f.d(...q),g=[f.d(q[0]+e,q[1],q[2])-f.d(q[0]-e,q[1],q[2]),f.d(q[0],q[1]+e,q[2])-f.d(q[0],q[1]-e,q[2]),f.d(q[0],q[1],q[2]+e)-f.d(q[0],q[1],q[2]-e)],l=Math.hypot(...g)||1;n=g.map(v=>v/l);q=q.map((v,j)=>v-n[j]*d)}return{p:q,n}};
const add=(a,n,k)=>a.map((v,i)=>v+n[i]*k);
// a glowing split in the hide: a fat spindle in a raw lip, from the first point to the last
const gash=(base,from,to,g,r=.055)=>{const at=(t,out)=>{const s=snap(base,from.map((v,i)=>v+(to[i]-v)*t));return add(s.p,s.n,out)};
 const spindle=(w,out,end)=>U(.03,Cp(at(0,out-w*.5),at(.5,out),w*end,w),Cp(at(.5,out),at(1,out-w*.5),w,w*end));
 return[P(spindle(r*1.45,-r*.95,.3),RAW,{r:.35,cl:1,cs:.85}),P(spindle(r,-r*.25,.18),g.mid,{e:1,nl:1,lk:1,cell:r*.72,cf:(x,y,z)=>{const m=at(.5,r*.7);return Math.hypot(x-m[0],y-m[1],z-m[2])<r*1.5?g.hot:g.mid}})]};
// a round ball that stays round: it keeps its own corners when the part is thinned out
const orb=(c,r,col,o={},k=.34)=>P(ball(c,r),col,{cell:Math.max(.018,r*k),lk:1,...o});
// boils: a raw mound with a hot dome sitting in it, brighter at the crown
const boils=(base,list,g,ring=RAW)=>{const q=list.map(([x,y,z,r])=>({...snap(base,[x,y,z]),r}));
 return[P(In(.04,Of(base,.035),U(0,q.map(q=>ball(q.p,q.r*1.25)))),ring,{r:.35,cl:1}),
 ...q.map(q=>{const top=add(add(q.p,q.n,q.r*.8),[-.2,.7,.5],q.r*.3);
  return orb(add(q.p,q.n,-q.r*.02),q.r*.82,g.mid,{e:1,nl:1,cf:(x,y,z)=>{const m=Math.hypot(x-top[0],y-top[1],z-top[2])/q.r;return m<.55?g.hot:m<1.15?g.mid:g.edge}},q.r>.2?.25:.38)})]};
const glow=(f,g,o={})=>P(f,g.mid,{e:1,nl:1,...o});
const drip=(a,l,g,r=.035)=>glow(U(.03,Tu(.02,[a,[a[0],a[1]-l*.6,a[2]+.01],[a[0]+.01,a[1]-l,a[2]]],[r,r*.5,r*.7]),ball([a[0]+.01,a[1]-l,a[2]],r*1.2)),g,{cs:.7});
const teeth=(list,r=.05)=>P(U(0,list.map(([a,b,k=1])=>Cp(a,b,r*k,.008))),TOOTH,{r:.3,cl:.8,cs:.6,nl:1});
// a hooked claw or horn through three points
const claw=(a,b,c,r)=>U(.01,Cp(a,b,r,r*.68),Cp(b,c,r*.68,.008));
const claws=(list,c=BONE)=>P(U(0,list.map(([a,b,c,r])=>claw(a,b,c,r))),c,{r:.35,cl:.8,cs:.7});
// wet locks of fur: flat thick clumps curling to a point
const locks=(list,r=.09)=>fur(U(.04,list.map(([a,b,c,k=1])=>U(.03,Cp(a,b,r*k*1.2,r*k*.75),Cp(b,c,r*k*.75,.012)))),{cs:.9});
const buckle=(base,p,s=.07)=>{const q=snap(base,p);return P(Su(0,Xf(Bx([0,0,0],[s,s*.8,.035],.014),add(q.p,q.n,.02),new T.Quaternion().setFromUnitVectors(V(0,0,1),V(...q.n))),ball(add(q.p,q.n,.065),s*.4)),BRASS,{r:.3,m:.8,cs:.6})};
// a face: one form proud of the fur, with sockets that have a dark floor
const sockets=(face,holes)=>[P(Su(.02,face,holes),SKIN,{r:.6}),P(In(.01,Of(face,-.06),U(0,holes.map(h=>Of(h,.02)))),DARK,{r:.8,nl:1,cs:.8})];
// the one ordinary eye that has no idea, under a lid that sits wrong, and the cluster of hot ones
const goodEye=(c,r,tilt)=>[orb(c,r,'#f6f0dc',{r:.25,cl:1},.55),orb(add(c,[-.18,.3,.94],r*.95),r*.27,'#1a0b22',{e:1,nl:1},.95),
 skin(In(.008,Of(ball(c,r),.022),half((x,y,z)=>c[1]+r*.52+(x-c[0])*tilt-y)),'#735f80',{cs:.6})];
const cluster=(list,g)=>list.flatMap(([x,y,z,r])=>[orb([x,y,z],r,g.mid,{e:1,nl:1,cf:(a,b,c)=>Math.hypot(a-x+r*.4,b-y-r*.45,c-z-r*.8)<r*.72?g.hot:g.mid},.7),
 orb([x+r*.08,y-r*.05,z+r*.92],r*.3,'#16071e',{e:1,nl:1},1)]);

// ---------- the walker's head: heavy brow, chimp face, boils on the left side of the skull. Joint at the neck
function head(){const g=GRN;
 const skull=U(.14,El([0,.65,-.1],[.54,.46,.5]),two(s=>ball([s*.3,.4,.14],.17)),El([0,.36,0],[.36,.3,.34]));
 const holes=[El([-.25,.57,.6],[.205,.18,.17]),El([.23,.585,.6],[.15,.15,.16])];
 const face=Su(.03,U(.08,two(s=>El([s*.23,.58,.35],[.27,.23,.22])),El([0,.37,.41],[.35,.2,.29]),El([0,.48,.5],[.15,.12,.17]),Tu(.04,[[-.5,.66,.3],[-.33,.76,.5],[-.05,.72,.6]],[.06,.085,.07]),Tu(.04,[[.05,.74,.6],[.31,.83,.5],[.5,.7,.3]],[.07,.085,.06])),El([0,.13,.5],[.27,.18,.32]));
 const nose=U(.05,El([0,.47,.69],[.1,.07,.07]));
 const ear=(s,torn)=>{const c=[s*.62,.62,-.08],rot=[0,s*.4,s*-.15],f=Su(.02,Xf(El([0,0,0],[.22,.25,.08]),c,rot),torn?[ball([s*.84,.74,0],.14)]:[]);
  return[fur(Su(.02,f,Xf(El([0,0,0],[.13,.16,.065]),[s*.63,.62,.02],rot))),P(In(.01,f,Xf(El([0,0,0],[.14,.17,.06]),[s*.62,.62,-.01],rot)),'#8e3a66',{r:.5,nl:1,cs:.7})]};
 return[fur(Su(.03,skull,holes,El([0,.13,.5],[.27,.18,.32]))),...sockets(face,holes),...ear(-1,0),...ear(1,1),
  skin(nose,'#7c6585',{cs:.7}),...two(s=>P(ball(snap(nose,[s*.07,.46,.8]).p,.032),DARK,{r:.8,nl:1,cs:.5})),
  ...goodEye([.23,.585,.505],.125,.25),
  ...cluster([[-.31,.61,.54,.082],[-.17,.555,.56,.064],[-.33,.49,.53,.046]],g),
  P(In(.02,El([0,.22,.34],[.27,.13,.27]),U(0,skull,face)),DEEP,{r:.6,nl:1}),
  glow(El([0,.15,.22],[.17,.055,.09]),g,{lk:1,cell:.055}),
  teeth([[[-.2,.29,.62],[-.22,.1,.73],1.3],[[-.07,.3,.68],[-.07,.19,.77],1],[[.07,.3,.68],[.075,.2,.77],.9],[[.2,.29,.62],[.22,.13,.72],1.15]]),
  ...boils(skull,[[-.34,1.04,.12,.18],[-.55,.86,.0,.11],[-.1,1.1,.2,.085]],g),
  locks([[[.1,1.02,.1],[.2,1.24,.04],[.36,1.28,-.14],1.25],[[-.04,1.02,-.18],[-.04,1.22,-.36],[.04,1.2,-.58],1.25],[[.38,.8,-.26],[.58,.88,-.42],[.7,.76,-.58]]])];
}
// ---------- the jaw, split down the middle and hanging open in two petals. Joint at the back of the mouth
function jawOf(g,wide,long,tw){return()=>{
 const w=wide,l=long,arc=two(s=>Tu(.07,[[s*.32*w,.13,0],[s*.33*w,-.06*l,.2],[s*.23*w,-.14*l,.42],[s*.08*w,-.17*l,.52]],[.085,.1,.105,.09]));
 const chin=Su(.025,U(.07,arc,El([0,-.1*l,.24],[.25*w,.09,.24])),El([0,.07,.28],[.22*w,.13,.27]),Cp([0,-.16*l,.66],[0,-.3*l,.5],.045,.02));
 return[skin(chin,SKIN,{cs:.9}),P(In(.01,Of(chin,-.018),El([0,.05,.28],[.25*w,.15,.3])),DEEP,{r:.5,nl:1}),
  teeth([[-.2,.4,1.1],[-.075,.49,.9],[.08,.49,.85],[.2,.4,1.05]].map(([x,z,k])=>[[x*w,-.09*l,z],[x*w*1.08,.04,z+.03],k]),.046),
  P(Tu(.05,[[0,-.03,.14],[tw*.3,-.04,.4],[tw*.9,-.09*l,.58],[tw*1.4,-.23*l,.64]],[.075,.08,.075,.045]),TONGUE,{r:.2,cl:1,cs:.9}),
  drip([tw*1.4,-.26*l,.64],.14,g)]}}
// ---------- body: lean and hunched, a gown hanging off one side, the other side split open. Joint at the hips
const chest=()=>U(.12,El([0,.08,0],[.27,.19,.21]),El([0,.34,.02],[.21,.25,.18]),El([0,.68,.05],[.4,.3,.29]),El([0,.93,-.15],[.38,.29,.28]),two(s=>ball([s*.4,.9,-.02],.16)),two(s=>El([s*.17,.76,.22],[.18,.13,.11])),Cp([0,.92,.02],[0,1.13,.2],.19,.15));
function body(){const g=GRN,t=chest();
 // the gown: everything right of a line from the left shoulder to the right hip
 const gown=Su(.015,In(.012,Of(t,.048),band(.25,1.06,.1),half((x,y,z)=>-(x+(y-.62)*.22+.11))),ball([.24,.46,.34],.085));
 return[fur(t),
  P(gown,CLOTH,{r:.9}),
  shell(t,band(-.13,.2,0),.032,PANTS),belt(t,(x,y,z)=>y-.2,.045,.062,LEATHER),buckle(Of(t,.062),[.06,.2,.3],.075),
  // ribs standing out of the bare side, round a glowing split
  skin(U(0,[0,1,2].map(i=>Tu(.02,[[-.06,.66-i*.14,.35-i*.05],[-.2,.65-i*.135,.33-i*.045],[-.35+i*.06,.71-i*.13,.18]].map(p=>{const s=snap(t,p);return add(s.p,s.n,.012)}),[.03,.046,.022]))),SKIN,{cs:.75}),
  ...gash(t,[-.02,.86,.38],[-.07,.44,.3],g,.075),
  ...boils(t,[[-.42,1.04,-.02,.2],[-.24,1.14,-.14,.13],[-.55,.82,.06,.105],[-.34,.94,-.3,.12]],g),
  // the spine coming through
  claws([[1.04,-.32,.085],[.8,-.42,.095],[.54,-.28,.075]].map(([y,z,r])=>{const s=snap(t,[0,y,z-.1]);return[add(s.p,s.n,-.04),add(s.p,[0,.35,-1],r*1.4),add(s.p,[0,.95,-1],r*2.1),r]})),
  locks([[[.4,1.02,-.1],[.6,1.16,-.22],[.72,1.06,-.4],1.15],[[.06,1.14,-.24],[.06,1.3,-.44],[.04,1.22,-.64]]],.095)];
}
// ---------- arm: thin above the elbow, huge below, a hand of hooks. Joint at the shoulder
const limbOf=()=>U(.07,ball([0,0,0],.14),Tu(.05,[[0,0,0],[0,-.46,-.1]],[.125,.095]),Tu(.06,[[0,-.46,-.1],[0,-.74,-.03],[0,-1.02,.13]],[.105,.2,.115]));
const handOf=()=>U(.05,El([0,-1.12,.18],[.18,.13,.14]),[-1,0,1].map(i=>Tu(.03,[[i*.09,-1.15,.22],[i*.16,-1.27,.31],[i*.17,-1.34,.4]],[.075,.062,.052])),Tu(.03,[[-.1,-1.06,.24],[-.21,-1.11,.36],[-.2,-1.18,.44]],[.07,.052,.044]));
const hooks=(k=1)=>claws([...[-1,0,1].map(i=>[[i*.17,-1.33,.39],[i*.19,-1.46*k,.52*k],[i*.17,-1.6*k,.5*k],.05]),[[-.2,-1.17,.43],[-.22,-1.25,.55],[-.17,-1.38,.57],.042]]);
const cuff=(limb,y,w,lift,c)=>belt(limb,(a,b,c)=>b-y,w,lift,c);
const spur=(y,z,r)=>claws([[[0,y,z],[0,y-.02,z-.13],[0,y-.16,z-.21],r]]);
function arm(){const g=GRN,limb=limbOf();
 return[fur(limb),skin(handOf()),hooks(),
  shell(limb,band(-.26,9,.09),.045,CLOTH),
  ...boils(limb,[[.07,-.7,.2,.095],[-.18,-.82,.04,.07]],g),
  ...gash(limb,[-.04,-.6,.16],[.0,-.92,.24],g,.05),
  cuff(limb,-.99,.04,.034,'#eef2ee'),spur(-.48,-.17,.065),
  locks([[[0,-.64,-.18],[.02,-.76,-.34],[0,-.94,-.34]],[[.14,-.68,-.08],[.26,-.82,-.14],[.26,-.98,-.12],.8]],.085)];
}
// ---------- leg: thin, crooked back like a dog's, long toes. Joint at the hip, the sole is .95 below
const shank=(k=1)=>U(.05,Tu(.04,[[0,0,0],[0,-.36,.15*k]],[.155*k,.095*k]),Tu(.04,[[0,-.36,.15*k],[0,-.68,-.09*k]],[.09*k,.072*k]),Tu(.04,[[0,-.68,-.09*k],[0,-.86,.06]],[.07*k,.085]));
const paw=()=>U(.04,El([0,-.87,.09],[.14,.08,.18]),[-1,0,1].map(i=>Tu(.03,[[i*.07,-.87,.15],[i*.12,-.885,.32]],[.062,.05])));
const toenails=()=>claws([-1,0,1].map(i=>[[i*.12,-.875,.33],[i*.135,-.875,.43],[i*.145,-.93,.48],.034]));
function leg(){const limb=shank();
 return[fur(limb),skin(paw(),'#735f80'),toenails(),shell(limb,band(-.46,.3,.09),.04,PANTS),
  ...boils(Of(limb,.04),[[.1,-.3,.2,.06]],GRN)];
}

// ---------- the runner: narrow, long in the face, bat ears, magenta shards, out of a straitjacket
const mix=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),Math.max(0,Math.min(1,t))).getHexString();
const shards=(list,g,ring)=>[...list.map(([a,b,c,d,e,f,r])=>{const L=(d-a)**2+(e-b)**2+(f-c)**2;return P(Cp([a,b,c],[d,e,f],r,.01),g.mid,{e:1,cs:.75,cf:(x,y,z)=>{const t=((x-a)*(d-a)+(y-b)*(e-b)+(z-c)*(f-c))/L;return t<.6?mix(g.edge,g.mid,t/.6):mix(g.mid,g.hot,(t-.6)/.4)}})}),
 ...ring?[P(U(0,list.map(([a,b,c,,,,r])=>ball([a,b,c],r*1.15))),RAW,{r:.35,cl:1,cs:.9})]:[]];
function rhead(){const g=MAG;
 const skull=U(.13,El([0,.66,-.1],[.41,.43,.47]),two(s=>ball([s*.24,.42,.14],.13)),El([0,.36,0],[.28,.28,.32]));
 const holes=[El([-.19,.57,.57],[.16,.14,.15]),El([.19,.57,.57],[.14,.135,.15])],mouth=El([0,.14,.54],[.2,.18,.36]);
 const face=Su(.03,U(.07,two(s=>El([s*.18,.57,.34],[.2,.18,.2])),El([0,.38,.46],[.26,.17,.36]),El([0,.47,.62],[.13,.11,.15]),Tu(.03,[[-.42,.72,.28],[-.24,.74,.52],[-.04,.68,.6]],[.045,.07,.055]),Tu(.03,[[.04,.68,.6],[.24,.74,.52],[.42,.72,.28]],[.055,.07,.045])),mouth);
 const ear=(s,torn)=>{const f=Su(.015,In(.02,Tu(.05,[[s*.3,.76,-.1],[s*.56,1.05,-.16],[s*.68,1.5,-.26]],[.17,.14,.014]),half((x,y,z)=>Math.abs(z+.15-(y-.8)*-.18)-.07)),torn?[ball([s*.76,1.14,-.16],.12)]:[]);
  return[fur(f),P(Tu(.02,[[s*.36,.84,-.06],[s*.53,1.08,-.12],[s*.62,1.32,-.18]],[.07,.065,.012]),'#a8356e',{r:.5,nl:1,cs:.8})]};
 return[fur(Su(.03,skull,holes,mouth)),...sockets(face,holes),...ear(-1,0),...ear(1,1),
  ...two(s=>P(ball(snap(face,[s*.055,.47,.82]).p,.03),DARK,{r:.8,nl:1,cs:.5})),
  ...goodEye([.19,.57,.475],.11,-.2),
  ...cluster([[-.235,.6,.52,.07],[-.125,.545,.53,.05],[-.245,.495,.5,.036]],g),
  P(In(.02,El([0,.23,.38],[.2,.13,.33]),U(0,skull,face)),DEEP,{r:.6,nl:1}),
  glow(El([0,.165,.25],[.13,.05,.09]),g,{lk:1,cell:.048}),
  teeth([[[-.15,.28,.64],[-.18,.08,.69],1.2],[[-.05,.29,.75],[-.05,.18,.8],.85],[[.05,.29,.75],[.055,.19,.8],.8],[[.15,.28,.64],[.18,.11,.69],1.05]],.044),
  ...shards([[0,1.04,.18,.05,1.54,.26,.1],[-.07,1.04,-.06,-.24,1.74,-.2,.135],[.1,.98,-.24,.38,1.5,-.48,.11]],g,1),
  locks([[[.28,.34,.06],[.46,.28,-.08],[.58,.14,-.24],.8],[[-.28,.34,.06],[-.46,.28,-.08],[-.58,.14,-.24],.8],[[0,.72,-.5],[0,.7,-.72],[0,.52,-.9]]],.085)];
}
function rbody(){const g=MAG;
 const t=U(.11,El([0,.08,0],[.24,.18,.2]),El([0,.33,.01],[.17,.25,.15]),El([0,.67,.04],[.37,.29,.26]),El([0,.92,-.15],[.33,.27,.26]),two(s=>ball([s*.34,.9,-.02],.14)),Cp([0,.92,.02],[0,1.13,.2],.16,.13));
 const jacket=Su(.015,In(.012,Of(t,.048),band(.4,1.05,.11)),El([0,.92,.4],[.19,.4,.26]));
 return[fur(t),
  P(jacket,CANVAS,{r:.9}),
  belt(t,(x,y,z)=>y-.55,.045,.08,LEATHER),buckle(Of(t,.08),[-.14,.55,.3],.065),buckle(Of(t,.08),[.18,.55,.3],.055),
  belt(Of(t,.002),(x,y,z)=>Math.abs(x)-.25-(y-.8)*.1+(y<.55?9:0),.038,.07,LEATHER),
  shell(t,band(-.13,.2,0),.032,PANTS),belt(t,(x,y,z)=>y-.19,.035,.055,LEATHER),
  skin(U(0,[0,1].flatMap(i=>two(s=>Tu(.02,[[s*.04,.37-i*.1,.2],[s*.14,.39-i*.1,.18],[s*.22,.47-i*.1,.08]].map(p=>{const q=snap(t,p);return add(q.p,q.n,.01)}),[.022,.034,.018])))),SKIN,{cs:.75}),
  ...gash(t,[-.01,.98,.36],[-.02,.66,.34],g,.06),
  ...shards([[-.2,1.02,-.24,-.86,1.76,-.44,.17],[-.34,.9,-.16,-1.0,1.14,-.3,.12],[.18,1.06,-.24,.62,1.72,-.46,.135],[.34,.9,-.18,.86,1.1,-.34,.095],[0,.7,-.3,.02,.84,-.8,.085]],g,1),
  ...boils(t,[[-.36,1.02,.08,.1],[-.2,1.12,-.06,.075]],g)];
}
function rarm(){const g=MAG,limb=U(.06,ball([0,0,0],.12),Tu(.04,[[0,0,0],[0,-.48,-.11]],[.1,.075]),Tu(.05,[[0,-.48,-.11],[0,-.74,-.04],[0,-1.04,.13]],[.085,.145,.09]));
 return[fur(limb),skin(handOf()),
  claws([...[-1,0,1].map(i=>[[i*.17,-1.33,.39],[i*.23,-1.56,.58],[i*.2,-1.84,.5],.052]),[[-.2,-1.17,.43],[-.24,-1.28,.6],[-.18,-1.48,.6],.042]]),
  shell(limb,band(-.24,9,.1),.045,CANVAS),
  // the other end of the sleeve, still strapped to the wrist
  shell(limb,band(-1.0,-.8,.09),.04,CANVAS),cuff(limb,-.96,.032,.07,LEATHER),
  ...boils(limb,[[.07,-.66,.14,.07]],g),
  ...gash(limb,[-.03,-.6,.14],[.0,-.9,.22],g,.04),spur(-.5,-.17,.06),
  locks([[[0,-.6,-.16],[.02,-.7,-.3],[0,-.88,-.34],.9]],.08)];
}
function rleg(){const limb=U(.045,Tu(.04,[[0,0,0],[0,-.36,.18]],[.135,.075]),Tu(.04,[[0,-.36,.18],[0,-.68,-.12]],[.072,.055]),Tu(.04,[[0,-.68,-.12],[0,-.86,.06]],[.055,.07]));
 return[fur(limb),skin(paw(),'#735f80'),toenails(),shell(limb,band(-.28,.3,.08),.04,PANTS),cuff(limb,-.16,.035,.07,LEATHER),
  ...boils(limb,[[.07,-.5,.12,.05]],MAG)];
}

// ---------- the big one: a hazmat suit it has outgrown, split down the front, and a sac of the stuff on one shoulder
const bulk=()=>U(.2,El([0,.12,0],[.43,.27,.33]),El([0,.52,.04],[.48,.38,.38]),El([0,.96,.03],[.78,.47,.45]),El([0,1.24,-.22],[.6,.42,.4]),two(s=>ball([s*.7,1.14,0],.31)),two(s=>El([s*.31,1.04,.32],[.32,.24,.18])),Cp([0,1.2,.08],[0,1.4,.28],.27,.22));
function brute(){const g=GRN,t=bulk();
 // how far outside the split: it widens from the belt up, and the sac shoulder has burst right through
 const split=(x,y,z)=>z<.05?9:Math.abs(x)-(.07+Math.max(0,y-.4)*.44);
 const suit=Su(.02,In(.012,Of(t,.056),band(-.14,1.24,.14),half((x,y,z)=>-split(x,y,z))),ball([.52,1.4,.05],.5));
 return[fur(t),
  P(suit,HAZ,{r:.45,cl:.4}),
  // the rubber seal along the torn front, the belt, and what held the air tank
  P(Su(.01,In(.01,Of(t,.085),half((x,y,z)=>Math.max(Math.abs(split(x,y,z))-.045,.3-y,y-1.22))),ball([.52,1.4,.05],.52)),RUBBER,{r:.5,cs:.8}),
  belt(t,(x,y,z)=>y-.26,.085,.095,RUBBER),buckle(Of(t,.095),[0,.26,.5],.13),
  P(U(.04,two(s=>Cp([s*.24,.5,-.5],[s*.24,1.1,-.66],.2))),'#d9dfe8',{r:.35,m:.7}),P(U(0,two(s=>Cp([s*.24,1.12,-.66],[s*.24,1.34,-.7],.085))),RUBBER,{r:.5,cs:.8}),
  // the chest has split: teeth of ribs round a furnace
  P(In(.01,Of(t,.014),Tu(.06,[[0,1.06,.46],[0,.86,.47],[0,.66,.42],[0,.5,.37]],[.08,.14,.11,.04])),DEEP,{r:.5,nl:1,cs:.8}),
  ...gash(Of(t,.012),[0,1.04,.48],[0,.52,.4],g,.1),
  teeth([1.0,.82,.66].flatMap((y,i)=>two(s=>{const a=snap(t,[s*(.19-i*.018),y,.52]),b=snap(t,[s*.04,y-.06,.52]);return[add(a.p,a.n,.01),add(b.p,b.n,.07),1.2-i*.14]})),.056),
  // the sac
  ...boils(U(.1,t,ball([.7,1.6,-.1],.3)),[[.74,1.9,-.04,.38],[.3,1.86,-.16,.22],[1.1,1.54,.04,.23],[.9,1.54,.36,.15]],g,FUR),
  fur(ball([.68,1.56,-.1],.36)),
  claws([[-.66,1.4,-.14,-1,1],[-.38,1.52,-.24,-.4,1],[-.84,1.2,-.14,-1,.5]].map(([x,y,z,dx,dy])=>{const s=snap(t,[x,y,z]),a=add(s.p,s.n,.16);return[add(s.p,s.n,-.05),a,add(a,[dx*.5,dy,-.5],.18),.11]})),
  locks([[[-.86,1.22,0],[-1.08,1.2,-.08],[-1.18,.98,-.16],1.1],[[-.74,1.34,.08],[-.98,1.46,.02],[-1.16,1.38,-.16]]],.13)];
}
function bhead(){const g=GRN;
 const skull=U(.14,El([0,.56,-.1],[.5,.4,.46]),two(s=>ball([s*.31,.36,.14],.18)),El([0,.3,.04],[.42,.28,.34]));
 const holes=[El([-.23,.52,.59],[.17,.135,.15]),El([.23,.52,.59],[.14,.125,.15])],mouth=El([0,.12,.5],[.33,.18,.32]);
 const face=Su(.03,U(.08,two(s=>El([s*.23,.52,.34],[.25,.19,.22])),El([0,.33,.38],[.42,.2,.28]),Tu(.05,[[-.52,.6,.26],[-.3,.68,.53],[-.03,.64,.58]],[.07,.1,.085]),Tu(.05,[[.03,.64,.58],[.3,.7,.53],[.52,.62,.26]],[.085,.1,.07])),mouth);
 const nose=El([0,.43,.65],[.13,.08,.08]);
 return[fur(Su(.03,skull,holes,mouth)),...sockets(face,holes),
  skin(nose,'#7c6585',{cs:.7}),...two(s=>P(ball(snap(nose,[s*.08,.43,.76]).p,.036),DARK,{r:.8,nl:1,cs:.5})),
  ...two(s=>fur(Su(.02,Xf(El([0,0,0],[.15,.17,.075]),[s*.57,.5,-.1],[0,s*.4,0]),ball([s*.64,.52,-.02],.085)))),
  ...goodEye([.23,.52,.515],.105,.3),
  ...cluster([[-.29,.54,.55,.066],[-.165,.515,.56,.055],[-.29,.45,.52,.038]],g),
  P(In(.02,El([0,.22,.32],[.33,.13,.26]),U(0,skull,face)),DEEP,{r:.6,nl:1}),
  glow(El([0,.14,.2],[.19,.055,.09]),g,{lk:1,cell:.058}),
  teeth([[[-.26,.26,.54],[-.29,.08,.6],1.15],[[-.09,.26,.63],[-.09,.16,.68],.95],[[.09,.26,.63],[.09,.15,.68],.9],[[.26,.26,.54],[.29,.1,.6],1.1]],.056),
  ...boils(skull,[[-.3,.88,.14,.13],[-.46,.74,.12,.08]],g),
  locks([[[-.2,.94,.14],[-.3,1.1,.06],[-.46,1.06,-.1]]],.08),
  locks([[[.1,.9,.04],[.16,1.06,-.1],[.3,1.04,-.32],1.2],[[-.08,.92,-.1],[-.08,1.08,-.28],[0,1.02,-.52],1.2]],.09)];
}
// the huge arm, grown all over
function fist(){const g=GRN,limb=U(.13,ball([0,0,0],.24),Tu(.1,[[0,0,0],[0,-.5,-.1]],[.21,.16]),Tu(.1,[[0,-.5,-.1],[0,-.82,-.04],[0,-1.1,.12]],[.19,.36,.23]));
 const hand=U(.07,El([0,-1.28,.18],[.33,.22,.26]),[-1.5,-.5,.5,1.5].map(i=>Tu(.04,[[i*.14,-1.32,.3],[i*.2,-1.48,.4],[i*.2,-1.52,.48]],[.105,.085,.072])),Tu(.04,[[-.24,-1.18,.3],[-.39,-1.3,.46],[-.35,-1.4,.56]],[.11,.085,.068]));
 return[fur(limb),skin(hand),
  claws([...[-1.5,-.5,.5,1.5].map(i=>[[i*.2,-1.51,.47],[i*.22,-1.62,.6],[i*.2,-1.74,.56],.068]),[[-.35,-1.39,.55],[-.37,-1.47,.68],[-.31,-1.6,.68],.06]]),
  ...boils(limb,[[.08,-.74,.34,.17],[-.28,-.88,.14,.12],[.24,-.66,-.24,.15],[-.2,-.06,.16,.1]],g),
  ...gash(limb,[-.14,-.74,.3],[.02,-1.04,.34],g,.07),
  claws([[[0,-.54,-.24],[0,-.58,-.46],[0,-.78,-.58],.11],[[0,-.76,-.36],[0,-.86,-.54],[0,-1.08,-.56],.09]]),
  locks([[[-.24,-.84,-.16],[-.44,-.98,-.26],[-.46,-1.2,-.2]],[[.24,-.84,-.16],[.44,-.98,-.26],[.46,-1.2,-.2],.9]],.12)];
}
// the other arm, still in its sleeve and glove
function barm(){const limb=U(.1,ball([0,0,0],.24),Tu(.1,[[0,0,0],[0,-.52,-.1]],[.22,.18]),Tu(.1,[[0,-.52,-.1],[0,-.8,-.03],[0,-1.08,.12]],[.18,.24,.17]));
 const glove=U(.06,El([0,-1.24,.17],[.23,.18,.2]),[-1,0,1].map(i=>Tu(.03,[[i*.11,-1.3,.28],[i*.15,-1.44,.34],[i*.14,-1.47,.22]],[.088,.082,.072])),Tu(.03,[[-.18,-1.16,.28],[-.25,-1.28,.4],[-.16,-1.38,.42]],[.085,.072,.062]));
 return[fur(limb),shell(limb,band(-.96,9,0),.045,HAZ,{r:.45,cl:.4}),
  P(glove,RUBBER,{r:.4,cl:.8}),cuff(limb,-.94,.055,.075,RUBBER),
  ...boils(Of(limb,.045),[[.18,-.5,.08,.1],[-.02,-.42,.18,.06]],GRN)];
}
function bleg(){const limb=Tu(.07,[[0,0,0],[0,-.42,.11],[0,-.78,-.02]],[.17,.12,.1]),boot=U(.07,Cp([0,-.66,0],[0,-.86,.02],.135,.14),El([0,-.86,.12],[.165,.095,.24]));
 return[fur(limb),shell(limb,band(-.66,9,0),.04,HAZ,{r:.45,cl:.4}),
  P(boot,RUBBER,{r:.4,cl:.8}),cuff(limb,-.62,.045,.085,RUBBER),
  ...boils(Of(limb,.04),[[.06,-.4,.22,.07]],GRN)];
}
// ---------- what only one kind wears. Joints as the head's, except the cheeks (the mouth) and the rock (its middle)

ZADD('b',{head:[head,.024,1150],jaw:[jawOf(GRN,1,1,.14),.019,240,.02],body:[body,.025,920],arm:[arm,.022,370,.024],leg:[leg,.022,220,.024],
 rhead:[rhead,.023,1150,.026],rjaw:[jawOf(MAG,.82,1.25,-.2),.019,240,.02],rbody:[rbody,.025,920],rarm:[rarm,.022,370,.024],rleg:[rleg,.022,220,.022],
 bhead:[bhead,.024,1100],bjaw:[jawOf(GRN,1.25,.9,-.15),.021,240,.022],brute:[brute,.03,1000,.035],fist:[fist,.028,400,.03],barm:[barm,.029,380,.03],bleg:[bleg,.025,240,.026]});
})();
