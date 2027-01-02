// Look C, the bone gang: skeleton monkes that will not stay dead, each in what it was buried in
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]);
const BONE='#dfd3b0',BONE2='#a8977a',CRACK='#43252a',VOID='#22102c',HIDE='#7a4434',HIDE2='#4a2626',PINK='#cf8576',RAG='#aab5a6',RAG2='#a2977e',
 SUIT='#34506e',SUIT2='#47698a',SHIRT='#d9d2bd',TIE='#d4243e',GOLD='#f4b62c',SHOE='#3a2230',LEATHER='#30233c',LEATHER2='#4a3558',STEELC='#a9b2c6',JEANS='#3f6a96',
 RED='#b5232f',PURPLE='#5b2f8c',TEAL='#159e98',FLAME='#ffb92e',TAPE='#d8cfb8';
const any=[-9,-9,-9,9,9,9],F=(d,b=any)=>mk(d,b),wob=(x,y,z)=>Math.sin(x*23+z*11)*.55+Math.sin(z*29-x*7+y*5)*.45;
const zig=(x,z,n=6,d=.08)=>(Math.abs(((Math.atan2(x,z)*n/6.2832)%1+1)%1-.5)*2-.5)*d;
const bone=(f,o={})=>P(f,BONE,{r:.55,...o});
// the point of a surface nearest to p
const onto=(f,p,lift=0)=>{let[x,y,z]=p;for(let i=0;i<12;i++){const d=f.d(x,y,z)-lift,e=.004,a=f.d(x+e,y,z)-f.d(x-e,y,z),b=f.d(x,y+e,z)-f.d(x,y-e,z),c=f.d(x,y,z+e)-f.d(x,y,z-e),l=Math.hypot(a,b,c)||1;x-=a/l*d;y-=b/l*d;z-=c/l*d}return[x,y,z]};
// a dark crack lying on a surface, thick where it starts
const crack=(f,pts,r=.018)=>{const q=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<3;k++)q.push(onto(f,pts[i].map((v,j)=>v+(pts[i+1][j]-v)*k/3),.004));q.push(onto(f,pts[pts.length-1],.004));
 return P(Tu(0,q,q.map((_,i)=>r*(1-.75*i/(q.length-1)))),CRACK,{nl:1,r:.9,cs:.6})};
const shell=(env,t)=>Su(.008,env,Of(env,-t));
// wraps of dirty cloth around a limb or a skull: a skin over f, cut to slanted slices
const wrapOn=(f,at,n,h,t=.04)=>{const N=V(...n).normalize();return In(.008,Of(f,t),F((x,y,z)=>{const u=(x-at[0])*N.x+(y-at[1])*N.y+(z-at[2])*N.z;return Math.abs(u)-h}))};
const rag=(f,o={})=>P(f,RAG,{r:.9,...o});
// a tuft of stiff dead fur
const tuft=(list,c=HIDE2,r=.07)=>P(U(.035,list.map(([a,b])=>Cp(a,b,r,.008))),c,{r:.85,cs:.75});
// a square tooth, turned to look out of the mouth
const peg=(x,y,z,w,h,ry=x*2.2,rz=0)=>Xf(Bx([0,0,0],[w,h,.036],Math.min(w,h)*.7),[x,y,z],[0,ry,rz]);

// ---------- head: a big cracked monke skull with a loose wide grin. Joint at the neck. The embers in its sockets are a part of their own
const SOCK=s=>Xf(El([0,0,0],[.215,.185,.23]),[s*.24,.545,.55],[0,0,s*.22]);
const skullForm=()=>{
 const cran=El([0,.7,-.07],[.57,.52,.53]),muzzle=U(.1,El([0,.31,.36],[.37,.17,.29]),El([0,.4,.46],[.2,.14,.17])),
  brow=Tu(.08,[[-.53,.65,.22],[-.34,.79,.46],[-.05,.7,.55],[.05,.7,.55],[.34,.79,.46],[.53,.65,.22]],[.085,.115,.09,.09,.115,.085]),
  cheek=[-1,1].map(s=>U(.07,ball([s*.4,.39,.3],.125),Tu(.03,[[s*.42,.41,.3],[s*.6,.43,.1],[s*.54,.5,-.14]],[.085,.06,.07])));
 const solid=U(.09,cran,muzzle,brow,cheek);
 return Su(.028,solid,SOCK(-1),SOCK(1),[-1,1].map(s=>Xf(El([0,0,0],[.045,.082,.12]),[s*.05,.385,.66],[0,0,-s*.42])),
  [-1,1].map(s=>El([s*.47,.27,.2],[.1,.085,.2])),El([0,.06,.5],[.46,.165,.42]))};
function head(){
 const sk=skullForm(),mouth=El([0,.215,.34],[.31,.075,.27]);
 const ear=(s,torn)=>{const c=[s*.74,.66,-.06],cut=torn?[ball([s*.96,.82,-.06],.12)]:[];
  return[P(U(.03,Su(.015,Xf(To([0,0,0],[0,0,1],.18,.07),c,[0,s*.25,0]),cut),Cp([s*.5,.6,-.1],[s*.6,.62,-.08],.07,.06)),HIDE,{r:.75}),
   P(Su(.01,Xf(El([0,0,0],[.18,.19,.035]),[s*.74,.66,-.065],[0,s*.25,0]),cut),PINK,{r:.8,nl:1})]};
 
 const teeth=[-.275,-.095,-.012,.08,.27].map((x,i)=>peg(x,.178+x*x*1.05,.365+.285*Math.sqrt(1-(x/.38)**2),i==1||i==2?.039:.036,.058-(i==0||i==4?.012:0),x*2.3,[.08,-.05,.04,-.12,.1][i]));
 return[bone(sk),P(U(0,[-1,1].map(s=>Xf(El([0,0,0],[.195,.168,.08]),[s*.24,.545,.43],[0,0,s*.22]))),VOID,{r:.9,nl:1}),
  P(El([0,.385,.54],[.1,.085,.045]),VOID,{r:.9,nl:1,cs:.8}),
  P(mouth,VOID,{r:.9,nl:1}),
  bone(U(0,teeth),{cs:.55,r:.35}),
  bone(U(0,[-1,1].map(s=>Cp([s*.182,.25,.58],[s*.196,.085,.625],.052,.006))),{cs:.5,r:.3}),
  P(peg(.17,.205,.615,.035,.055,.45),GOLD,{r:.2,m:.8,cs:.5}),
  crack(sk,[[.06,1.24,0],[.2,1.08,.3],[.07,.97,.44],[.23,.83,.52]],.045),crack(sk,[[.2,1.08,.3],[.38,1.01,.27]],.03),
  ...ear(-1,0),...ear(1,1),
  tuft([[[-.22,1.08,-.2],[-.34,1.3,-.3]],[[-.08,1.12,-.24],[-.12,1.38,-.42]],[[-.34,.98,-.28],[-.52,1.12,-.44]],[[-.14,1.0,-.46],[-.2,1.12,-.68]]])  ];
}
// ---------- jaw: a thick loose mandible, grinning. Joint at the back of the mouth
function jaw(){
 const man=U(.075,[-1,1].map(s=>Tu(.045,[[s*.43,.17,-.07],[s*.41,-.04,-.01],[s*.31,-.13,.23],[s*.17,-.165,.43],[0,-.17,.49]],[.055,.08,.072,.085,.09])),[-1,1].map(s=>ball([s*.43,.16,-.07],.078)),El([0,-.175,.45],[.17,.085,.1]));
 const T2=[[-.255,-.075,.37,.032,.05],[-.17,-.085,.455,.037,.052],[-.082,-.083,.51,.037,.055],[.012,-.08,.525,.036,.06],[.19,-.088,.44,.038,.048],[.262,-.07,.36,.03,.045]];
 return[bone(man),P(El([0,-.125,.2],[.27,.05,.26]),VOID,{r:.9,nl:1}),
  bone(U(0,T2.map(([x,y,z,w,h],i)=>peg(x,y,z,w,h,x*2.4,[-.1,.06,-.04,.14,-.08,.1][i]))),{cs:.55,r:.35}),
  crack(man,[[.05,-.1,.56],[.1,-.17,.55],[.07,-.24,.5]],.016)];
}
// ---------- the ember that looks out of a socket. Its middle
const ember=()=>[P(El([0,0,0],[.074,.07,.05]),'#ff7a14',{e:1,cf:(x,y,z)=>Math.hypot(x,y)>.052?'#ff4a10':'#ffb01c'}),P(El([.006,.004,.04],[.036,.036,.026]),'#fff2a0',{e:1,cs:.5,nl:1})];

// ---------- spine and pelvis, shared by all bodies
const spine=(y0,y1,s=1,z=-.13,bow=.12)=>{const n=Math.round((y1-y0)/(.125*s))+1,q=[];for(let i=0;i<n;i++){const k=i/(n-1),y=y0+(y1-y0)*k,zz=z-Math.sin(k*3.14)*bow;
  q.push(U(.025,El([0,y,zz],[.095*s,.052*s,.09*s]),Cp([-.15*s,y,zz-.01],[.15*s,y,zz-.01],.032*s),Cp([0,y,zz],[0,y-.04*s,zz-.11*s],.045*s,.025*s)))}
 return[bone(U(0,q),{cs:.85}),P(Tu(.02,[[0,y0,z-.01],[0,(y0+y1)/2,z-bow-.01],[0,y1,z-.01]],.05*s),BONE2,{r:.7})]};
// ribs from the back bone round to the breast bone
const ribs=(list,rad,front=.26)=>U(0,list.map(([y,rx,rz])=>U(0,[-1,1].map(s=>Tu(.02,[0,1,2,3,4,5].map(i=>{const a=2.95-(2.95-front)*i/5;return[s*rx*Math.sin(a),y-.075*Math.cos(a),rz*Math.cos(a)]}),[rad*.9,rad,rad*1.05,rad,rad*.92,rad*.75])))));
// how far forward a surface reaches at x,y
const front=(f,x,y,lift=.02)=>{let z=.9;while(z>-.2&&f.d(x,y,z)>lift)z-=.008;return[x,y,z]};

// ---------- walker body: a cheap suit hanging open over an empty chest. Joint at the hips
function body(){
 const env=U(.2,El([0,.72,0],[.52,.47,.39]),El([0,.93,-.05],[.6,.25,.35]),El([0,.4,-.02],[.41,.3,.31]));
 const gap=y=>.15+Math.max(0,1.06-y)*.22,open=F((x,y,z)=>Math.max((Math.abs(x)-gap(y))*.9,-.02-z));
 const jacket=Su(.012,shell(env,.06),open,El([0,1.13,.06],[.24,.17,.24]),F((x,y,z)=>y-.37-zig(x,z,7,.11)),El([.04,.58,-.4],[.17,.25,.2]),
  [-1,1].map(s=>ball([s*.62,.9,0],.14)));
 const lapel=U(.01,[-1,1].map(s=>U(.02,Tu(.02,[[.16,1.1],[.25,.94],[.18,.9],[.27,.74],[.33,.52]].map(([x,y])=>front(env,s*Math.max(x,gap(y)+.02),y,.0)),[.04,.07,.04,.048,.03]))));
 const cage=ribs([[.9,.36,.25],[.74,.38,.265],[.58,.33,.25],[.44,.25,.2]],.052,.3);
  return[P(jacket,SUIT,{r:.8}),P(lapel,SUIT2,{r:.6,cs:.8}),
  bone(cage,{cs:.85}),bone(U(.03,Cp([0,.94,.28],[0,.6,.29],.07,.048),ball([0,.96,.27],.085))),
  bone(U(.02,[-1,1].map(s=>Tu(.02,[[s*.05,1.01,.28],[s*.24,1.03,.21],[s*.42,.98,.04]],[.062,.048,.072])))),
  ...spine(.14,1.14,1,-.13,.08),
  // collar, tie knot and the tie, pulled loose and hanging crooked
  P(U(0,[-1,1].map(s=>Tu(.03,[[s*.2,1.12,.2],[s*.14,1.1,.34],[s*.17,.97,.42]],[.035,.062,.012]))),SHIRT,{r:.7,cs:.7}),
  P(Su(0,U(.03,Xf(El([0,0,0],[.075,.068,.055]),[.02,.975,.455],[0,0,.25]),Xf(Poly([[-.035,0],[.04,0],[.105,-.36],[.03,-.5],[-.075,-.37]],.026,.012),[.03,.93,.465],[.18,0,.13]))),TIE,{r:.5,cs:.75}),
  // trousers' seat and belt on the hip bones
  P(Su(.02,El([0,.08,0],[.34,.2,.27]),F((x,y,z)=>.18-y)),SUIT,{r:.8}),P(In(.01,Of(El([0,.08,0],[.34,.2,.27]),.03),F((x,y,z)=>Math.abs(y-.135)-.032)),HIDE2,{r:.4}),
  P(Bx([.02,.15,.275],[.06,.05,.02],.012),GOLD,{r:.2,m:.8,cs:.55}),
  // old hide and fur on the shoulder, a dead flower in the buttonhole
  P(In(.015,Of(env,.045),F((x,y,z)=>Math.max(.9+zig(x-.3,z,7,.09)-y,.22-x))),HIDE,{r:.85}),
  tuft([[[.46,1.06,-.06],[.66,1.24,-.14]],[[.54,.98,-.14],[.76,1.06,-.26]],[[.38,1.08,-.18],[.46,1.28,-.34]]],HIDE2,.08)];
}
// a fist of knuckle bones: palm, three thick fingers and a thumb, every joint a knob. s sizes it, at: where the wrist is
const hand=([ox,oy,oz],s=1)=>{const p=(x,y,z)=>[ox+x*s,oy+y*s,oz+z*s],f=[-1,0,1].flatMap(i=>{const x=i*.115,J=[p(x*.6,-.06,.02),p(x,-.19,.08),p(x*1.15,-.31,.14),p(x*1.1,-.33,.26)];
   return[Tu(.015,J,[.042*s,.038*s,.034*s,.02*s]),ball(J[1],.065*s),ball(J[2],.052*s)]});
 const t=[p(-.1,-.02,.05),p(-.2,-.11,.14),p(-.16,-.2,.24)];
 return U(.022,El(p(0,-.05,.02),[.15*s,.1*s,.095*s]),f,Tu(.02,t,[.055*s,.045*s,.022*s]),ball(t[1],.064*s))};
// two bones of a forearm with a gap between them
const forearm=(a,b,s=1)=>U(.02,[-1,1].map(k=>U(.05,Tu(.02,[[a[0]+k*.055*s,a[1],a[2]],[a[0]+k*.1*s,(a[1]+b[1])/2,(a[2]+b[2])/2],[b[0]+k*.065*s,b[1],b[2]]],[.068*s,.043*s,.058*s]),ball([a[0]+k*.06*s,a[1],a[2]],.083*s),ball([b[0]+k*.065*s,b[1],b[2]],.07*s))));
// ---------- walker arm: a torn sleeve, then bare bone. Joint at the shoulder
function arm(){
 const up=Tu(.07,[[0,0,0],[0,-.5,-.09]],[.175,.135]),sleeve=Su(.012,U(.08,up,ball([0,0,0],.19)),F((x,y,z)=>y+.44-zig(x,z+.08,5,.11)));
 return[P(sleeve,SUIT,{r:.8}),bone(U(.04,Cp([0,-.25,-.05],[0,-.55,-.09],.07,.075),ball([0,-.57,-.09],.105))),
  bone(forearm([0,-.6,-.08],[0,-1.04,.1])),bone(hand([0,-1.08,.12])),
  // what is left of the shirt cuff, and a button
  P(In(.01,Su(0,Cy([0,-.93,.055],[0,-1.07,.115],.16,.02),Cy([0,-.85,.02],[0,-1.15,.15],.118,.01)),F((x,y,z)=>y+1.06-zig(x,z-.09,5,.06))),SHIRT,{r:.7,cs:.65}),
  P(ball([.14,-1.0,.14],.032),GOLD,{r:.2,m:.8,cs:.45})];
}
// ---------- walker leg: suit trousers ripped off at the shin, one shoe burst at the toe. Joint at the hip, the sole is .95 below
function leg(){
 const tr=Tu(.07,[[0,0,0],[0,-.42,.1],[0,-.68,.02]],[.185,.14,.13]);
 const shoe=Su(.02,U(.08,El([0,-.855,.12],[.17,.115,.26]),Cp([0,-.85,-.01],[0,-.76,-.01],.115,.1)),F((x,y,z)=>y+.945),F((x,y,z)=>Math.max(.27-z,-.885-y)));
 return[P(Su(.012,tr,F((x,y,z)=>y+.6-zig(x,z-.05,5,.1)),Xf(El([0,0,0],[.1,.085,.09]),[.02,-.41,.26],[0,0,.4])),SUIT,{r:.8}),
  bone(ball([0,-.41,.13],.09)),bone(U(.04,Cp([0,-.52,.08],[0,-.82,0],.062,.06),Cp([.07,-.55,.06],[.06,-.8,-.01],.03))),
  P(shoe,SHOE,{r:.25,cl:.6}),P(Su(.005,In(.01,Of(El([0,-.855,.12],[.17,.115,.26]),.03),F((x,y,z)=>Math.abs(y+.93)-.028)),F((x,y,z)=>.28-z)),HIDE2,{r:.7,cs:.7}),
  bone(U(.012,[-1,0,1].map(i=>ball([i*.085,-.9,.33-Math.abs(i)*.035],.052))),{cs:.6})];
}
// ---------- runner: a biker vest with the collar up, studs, a chain. Nothing under it but ribs
function body_biker(){
 const env=U(.2,El([0,.74,0],[.5,.45,.38]),El([0,.93,-.05],[.56,.24,.34]),El([0,.46,-.02],[.38,.3,.29]));
 const gap=y=>.17+Math.max(0,1.05-y)*.14,vest=Su(.012,shell(env,.06),F((x,y,z)=>Math.max((Math.abs(x)-gap(y))*.9,-.02-z)),El([0,1.14,.08],[.24,.18,.24]),F((x,y,z)=>y-.46),
  [-1,1].map(s=>El([s*.58,.86,0],[.17,.25,.26])));
 const collar=U(.02,[-1,1].map(s=>Tu(.05,[[s*.12,1.15,-.22],[s*.34,1.13,-.02],[s*.33,1.04,.27],[s*.18,.86,.4]],[.06,.078,.07,.025])),Cp([-.12,1.15,-.22],[.12,1.15,-.22],.06));
 const studs=U(0,[-1,1].flatMap(s=>[.8,.66,.53].map(y=>ball(front(env,s*(gap(y)+.07),y,.012),.033)).concat([0,1,2].map(i=>Cp([s*(.36+i*.08),1.12-i*.055,-.02],[s*(.4+i*.11),1.24-i*.05,-.02],.042,.005)))));
 const chain=Tu(.01,[[-.3,.7,.4],[-.16,.58,.43],[.04,.54,.43],[.22,.58,.42],[.33,.66,.38]],.032);
 // on the back: a banana over two bolts
 const emblem=U(0,Tu(.02,[[-.2,.86],[-.12,.72],[.04,.66],[.18,.73],[.22,.84]].map(([x,y])=>onto(env,[x,y,-.5],.006)),[.018,.045,.055,.042,.014]));
 return[P(vest,LEATHER,{r:.25,cl:.45}),P(collar,LEATHER2,{r:.25,cl:.45}),P(studs,STEELC,{r:.2,m:.9,cs:.55}),P(chain,STEELC,{r:.2,m:.9,cs:.5}),
  P(emblem,FLAME,{r:.4,cs:.7,nl:1}),
  bone(ribs([[.9,.34,.24],[.74,.36,.255],[.58,.31,.235],[.43,.22,.19]],.055,.3),{cs:.85}),bone(U(.03,Cp([0,.93,.3],[0,.6,.33],.078,.052),ball([0,.95,.29],.085))),
  bone(U(.02,[-1,1].map(s=>Tu(.02,[[s*.05,1.0,.28],[s*.25,1.03,.22],[s*.46,.97,.04]],[.062,.048,.072])))),
  ...spine(.14,1.14,1,-.12,.08),
  P(Su(.02,El([0,.08,0],[.32,.2,.26]),F((x,y,z)=>.18-y)),JEANS,{r:.85}),P(In(.01,Of(El([0,.08,0],[.32,.2,.26]),.032),F((x,y,z)=>Math.abs(y-.13)-.04)),HIDE2,{r:.4}),
  P(U(.015,[-.2,-.1,.1,.2].map(x=>ball([x,.14,.268-x*x*.8],.027))),STEELC,{r:.2,m:.9,cs:.5}),P(Xf(Cy([0,0,0],[0,0,.04],.075,.015),[0,.14,.26]),GOLD,{r:.2,m:.8,cs:.55})];
}
function arm_biker(){
 return[bone(U(.06,ball([0,0,0],.15),Cp([0,-.05,0],[0,-.52,-.09],.083,.075),ball([0,-.57,-.09],.11))),
  P(ball([0,.03,0],.165),HIDE,{r:.85}),tuft([[[.06,.1,0],[.17,.25,-.05]],[[-.06,.1,-.04],[-.14,.25,-.1]],[[0,.08,-.1],[0,.18,-.26]]],HIDE2,.065),
  rag(wrapOn(Cp([0,-.05,0],[0,-.52,-.09],.083,.075),[0,-.3,-.045],[.25,1,0],.07,.028)),
  bone(forearm([0,-.6,-.08],[0,-1.04,.1])),
  // fingerless glove
  P(U(.04,Cy([0,-.93,.055],[0,-1.08,.12],.135,.035),El([0,-1.135,.14],[.175,.11,.12])),LEATHER,{r:.25,cl:.45,cs:.8}),
  P(U(0,[0,1,2,3].map(i=>{const a=i*1.571+.8;return Cp([Math.cos(a)*.11,-.98,.07+Math.sin(a)*.11],[Math.cos(a)*.24,-.96,.07+Math.sin(a)*.24],.05,.006)})),STEELC,{r:.2,m:.9,cs:.6}),
  bone(hand([0,-1.08,.12]))];
}
function leg_biker(){
 const tr=Tu(.07,[[0,0,0],[0,-.42,.1],[0,-.74,.01]],[.175,.13,.115]);
 const boot=Su(.02,U(.08,El([0,-.855,.11],[.17,.115,.25]),Cp([0,-.86,0],[0,-.62,.01],.135,.14)),F((x,y,z)=>y+.945));
 return[P(Su(.012,tr,F((x,y,z)=>y+.72),El([0,-.41,.25],[.13,.1,.1]),Xf(Bx([0,0,0],[.1,.015,.1],.008),[-.05,-.25,.2],[0,0,.25])),JEANS,{r:.85}),
  bone(ball([0,-.41,.14],.095)),
  P(boot,SHOE,{r:.25,cl:.6}),P(In(.01,Of(boot,.02),F((x,y,z)=>-.9-y)),HIDE2,{r:.8}),P(In(.01,Of(boot,.022),F((x,y,z)=>Math.abs(y+.73)-.032)),LEATHER2,{r:.3}),
  P(Bx([.15,-.73,.03],[.025,.05,.05],.012),STEELC,{r:.2,m:.9,cs:.55})];
}
// ---------- the big one: a wrestler. A cage of ribs like a barrel, a title belt, a hide over the shoulders. Joint at the hips
function brute(){
 const env=U(.22,El([0,.98,-.02],[.74,.47,.45]),El([0,1.22,-.16],[.66,.36,.38]),El([0,.55,0],[.48,.35,.34]));
 const hide=Su(.015,In(.01,shell(Of(env,.09),.075),F((x,y,z)=>1.2+zig(x,z,11,.13)-y-z*.15-Math.abs(x)*.12)),El([0,1.42,.34],[.38,.4,.4]));
 const plate=U(.03,Xf(Poly([[-.3,-.02],[-.19,.17],[0,.22],[.19,.17],[.3,-.02],[.17,-.18],[0,-.23],[-.17,-.18]],.04,.022),[0,.26,.44]));
 const gem=El([0,.265,.485],[.095,.095,.04]);
 const hips=El([0,.06,0],[.47,.27,.37]);
 return[bone(ribs([[1.2,.53,.32],[.94,.6,.38],[.68,.47,.32]],.1,.27),{cs:.85}),
  bone(U(.05,Cp([0,1.28,.38],[0,.9,.43],.12,.095),ball([0,1.33,.37],.14))),
  bone(U(.03,[-1,1].map(s=>Tu(.03,[[s*.08,1.4,.34],[s*.4,1.43,.26],[s*.76,1.3,.02]],[.105,.08,.125])))),
  ...spine(.16,1.5,1.5,-.18,.17),
  // what is left inside: a dark heart that still burns
  P(El([-.13,.98,.06],[.17,.19,.15]),'#6e1626',{r:.5}),P(U(0,Tu(.02,[[-.2,1.08,.18],[-.12,.98,.22],[-.17,.86,.19]],.022),Tu(.02,[[-.12,.98,.22],[-.04,.95,.17]],.018)),'#ff9a1e',{e:1,cs:.6,nl:1}),
  P(hide,HIDE,{r:.85}),
  tuft([-1,1].flatMap(s=>[[[s*.6,1.48,-.05],[s*.92,1.68,-.08]],[[s*.72,1.34,.04],[s*1.08,1.38,.02]],[[s*.5,1.56,-.18],[s*.66,1.86,-.3]],[[s*.7,1.38,-.24],[s*.98,1.48,-.42]],[[s*.26,1.54,-.28],[s*.32,1.78,-.52]]]),HIDE2,.115),
  // bone spurs through the hide
  bone(U(0,[-1,1].map(s=>Cp([s*.72,1.44,-.1],[s*.98,1.92,-.06],.095,.008))),{cs:.75}),
  // trunks and the belt
  P(Su(.02,hips,F((x,y,z)=>.22-y)),PURPLE,{r:.7}),P(In(.01,Of(hips,.015),F((x,y,z)=>Math.abs(Math.abs(x)-.34)-.035+Math.max(0,y-.2))),FLAME,{r:.5,cs:.7}),
  P(In(.015,shell(El([0,.24,0],[.52,.4,.43]),.09),F((x,y,z)=>Math.abs(y-.26)-.12)),RED,{r:.35,cl:.4}),
  P(plate,GOLD,{r:.18,m:.85,cs:.7}),P(gem,RED,{r:.15,cl:1,cs:.7}),
  P(U(0,[-1,1].flatMap(s=>[Xf(Cy([0,0,0],[0,0,.05],.082,.02),[s*.37,.26,.31],[0,s*.9,0])])),GOLD,{r:.18,m:.85,cs:.6}),
  P(U(0,[[-.21,.33],[.21,.33],[-.17,.14],[.17,.14]].map(([x,y])=>ball([x,y,.485],.028))),'#fff0b0',{r:.15,m:.7,cs:.5})];
}
// its arm: bones as thick as posts, taped, and a fist that drags
function fist(){
 const up=U(.08,ball([0,0,0],.23),Cp([0,-.05,0],[0,-.55,-.1],.13,.115),ball([0,-.62,-.1],.18));
 const fa=forearm([0,-.64,-.09],[0,-1.08,.1],1.6),wr=Cy([0,-.86,.0],[0,-1.16,.13],.215,.04);
 return[bone(up),P(wrapOn(Cp([0,-.05,0],[0,-.55,-.1],.13,.115),[0,-.34,-.06],[0,1,.15],.075,.04),RED,{r:.5}),
  tuft([[[.06,-.28,-.1],[.24,-.2,-.24]],[[-.06,-.28,-.1],[-.24,-.2,-.24]],[[0,-.3,-.14],[0,-.22,-.36]]],TAPE,.06),
  bone(fa),rag(U(.02,Su(.01,wr,[-.93,-1.04].map(y=>F((x,Y,z)=>Math.abs(Y-y-x*.18)-.014))),Tu(.02,[[.18,-1.0,.02],[.3,-1.16,-.06],[.26,-1.36,-.08]],[.05,.04,.028]))),
  bone(hand([0,-1.18,.13],1.75))];
}
function leg_champ(){
 const limb=Tu(.07,[[0,0,0],[0,-.42,.1],[0,-.7,.01]],[.2,.14,.13]);
 const boot=Su(.02,U(.08,El([0,-.85,.11],[.19,.125,.27]),Cp([0,-.86,0],[0,-.55,.03],.145,.165)),F((x,y,z)=>y+.945));
 return[P(Su(.012,limb,F((x,y,z)=>y+.6-zig(x,z-.05,5,.09)),El([.03,-.4,.26],[.12,.13,.1])),PURPLE,{r:.7}),bone(ball([0,-.41,.14],.105)),
  P(boot,RED,{r:.3,cl:.5}),P(In(.01,Of(boot,.022),F((x,y,z)=>-.9-y)),SHOE,{r:.7}),P(In(.01,Of(boot,.022),F((x,y,z)=>Math.abs(y+.56)-.035)),FLAME,{r:.4,cs:.7}),
  P(In(.01,Of(boot,.032),F((x,y,z)=>Math.max(Math.abs(((y+.87)/.09%1+1)%1-.5)*.09-.024,Math.abs(y+.72)-.11,.08-z,Math.abs(x)-.1))),TAPE,{r:.6,cs:.6,nl:1})];
}
// ---------- what only one kind wears, in the head's place. The runner: a red-hot crest of fur
const crest=()=>[P(U(.04,[0,1,2,3,4,5].map(i=>{const a=.78-i*.42,y=.7+Math.cos(a)*.48,z=-.07+Math.sin(a)*.49,l=.62-Math.abs(i-1.5)*.07;return Cp([0,y,z],[(i%2)*.12-.06,y+Math.cos(a-.35)*l,z+Math.sin(a-.35)*l],.14,.006)})),'#e8352a',{r:.6}),
 P(Tu(.02,[[0,1.14,.18],[0,1.23,-.08],[0,1.1,-.42],[0,.86,-.58]],.085),HIDE2,{r:.85})];
const wrap=()=>{const cran=El([0,.7,-.07],[.57,.52,.53]);
 return[rag(wrapOn(cran,[-.33,.97,0],[.66,1,-.1],.062,.035)),
  tuft([[[.1,1.16,-.12],[.34,1.34,-.06]],[[.02,1.18,-.2],[.16,1.42,-.24]],[[.2,1.12,-.22],[.46,1.22,-.28]]],HIDE2,.085)]};
// the champion: half of his old mask, still laced on
function mask(){
 const cran=U(.09,El([0,.7,-.07],[.57,.52,.53]),Tu(.08,[[-.53,.65,.22],[-.34,.79,.46],[-.05,.7,.55]],[.085,.115,.09]),ball([-.4,.39,.3],.125),Tu(.03,[[-.42,.41,.3],[-.6,.43,.1],[-.54,.5,-.14]],[.085,.06,.07]),El([0,.4,.46],[.2,.14,.17]));
 const edge=(x,y,z)=>x-.03-.07*(Math.abs(((y*3.2)%1+1)%1-.5)*2-.5);
 const cover=Su(.012,Of(cran,.035),Of(cran,-.03),F((x,y,z)=>-edge(x,y,z)),F((x,y,z)=>y-.31-Math.max(0,-z)*.14),Xf(El([0,0,0],[.25,.2,.3]),[-.245,.55,.56],[0,0,-.22]));
 const over=Of(cran,.052),on=q=>Tu(.01,q.map(p=>onto(over,p,0)),.038);
 return[P(cover,TEAL,{r:.25,cl:.6}),
  P(In(.008,Of(cran,.062),F((x,y,z)=>Math.max(Math.abs(Math.hypot((x+.245)/.27,(y-.55)/.225)-1)*.23-.022,.2-z,edge(x,y,z)))),FLAME,{r:.3,cl:.5,cs:.65}),
  P(U(0,Tu(0,[[-.12,.93,.5],[-.24,1.1,.34],[-.18,1.22,.08]].map(p=>onto(over,p,0)),[.07,.05,.008]),Tu(0,[[-.32,.9,.42],[-.52,.94,.14],[-.52,.88,-.2]].map(p=>onto(over,p,0)),[.068,.046,.008])),FLAME,{r:.3,cl:.5,cs:.65,nl:1})
  ];
}

ZADD('c',{head:[head,.022,1100],jaw:[jaw,.018,230,.022],ember:[ember,.014,32,.012],body:[body,.022,880,.022],arm:[arm,.022,390,.02],leg:[leg,.021,220,.022],
 rbody:[body_biker,.022,880,.022],rarm:[arm_biker,.02,380,.02],rleg:[leg_biker,.021,220,.022],
 brute:[brute,.027,1100,.03],fist:[fist,.025,380,.028],bleg:[leg_champ,.022,230,.025],mask:[mask,.022,200,.022],wrap:[wrap,.022,90,.022],crest:[crest,.024,120,.022]});
})();
