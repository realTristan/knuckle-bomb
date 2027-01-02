// Look A, rotten monkes: players once, dead a few weeks. Colours are constants, other kinds swap them with ZPAINT
(()=>{
const FUR='#5c3626',FLESH='#8e7cb4',TEAL='#6fae9f',HOOD='#1f6fe0',JEANS='#3a3358',BONE='#f1e2b8',TOOTH='#fff3cc',
 BLOOD='#5e0b18',GORE='#93152c',DARK='#1c0f26',GLOW='#9dff2e',INKY='#241a38',WHITE='#f6f2e4',STEEL='#aab6cc',
 RED='#d8202e',YEL='#ffc814',GREEN='#0f9d58',PURPLE='#6a2bc4',VEST='#d6f21c',STRIPE='#e9eef5',BOOT='#6b4023';
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),all=[-9,-9,-9,9,9,9];
const where=g=>mk(g,all);
const slab=(lo,hi)=>where((x,y,z)=>Math.max(lo-y,y-hi));
const rag=(lo,hi,a=.05)=>where((x,y,z)=>Math.max(y-hi,lo+a*(Math.sin(x*19+z*7)+Math.sin(z*23-x*5))*.7-y));
// a skin laid on a shape: its surface pushed out by o, only inside the region
const on=(f,region,o=.018)=>In(.008,Of(f,o),region);
// a flat drawing in x and y, pushed through z (numbers, patches on chests)
const through=(f,z0=-9,z1=9)=>mk((x,y,z)=>Math.max(f.d(x,y,0),z0-z,z-z1),[f.b[0],f.b[1],z0,f.b[3],f.b[4],z1]);
const fur=(f,o={})=>P(f,FUR,{r:.85,...o});
const bone=(f,o={})=>P(f,BONE,{r:.35,cl:.3,...o});
const meat=(f,o={})=>P(f,GORE,{r:.25,cl:.8,...o});
const blotch=(c,r,k=23)=>Di(ball(c,r),(x,y,z)=>.035*Math.sin(x*k+y*13)*Math.sin(y*k-z*17)+.02*Math.sin(z*31+x*11),.06);
const drip=(a,l,r=.03)=>U(.03,Tu(.02,[a,[a[0],a[1]-l*.6,a[2]+.01],[a[0]+.01,a[1]-l,a[2]]],[r,r*.45,r*.7]),ball([a[0]+.01,a[1]-l,a[2]],r*1.15));

// ---------- one surface, cut into pieces of different stuff. Nothing lies on anything else: each piece is cut out of what is
// under it and set back in, a little proud or a little sunk, so every edge is a real step. list: [region, colour, lift, how],
// a later one wins over an earlier one
const cut=(S,list,base,how)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const box=(c,h,r=.02)=>Bx(c,h,r);
// above or below a straight line through a, across n
const half=(a,n)=>{const l=Math.hypot(...n);return where((x,y,z)=>((x-a[0])*n[0]+(y-a[1])*n[1]+(z-a[2])*n[2])/l)};
// a V torn into an edge: tip, how wide at the other end, how tall (down when negative)
const notch=(x,y,w,h)=>where((X,Y,Z)=>{const k=(Y-y)/h;return Math.max(-k,Math.abs(X-x)-w*k,.08-Z)});
// where the front of a shape is
const front=(f,x,y)=>{let z=1.4;while(z>-.2&&f.d(x,y,z)>0)z-=.005;return z};
// a rounded lip running round an oval on the front of a shape
const lip=(f,cx,cy,rx,ry,r,n=28,out=0)=>U(0,Tu(0,Array.from({length:n+1},(_,i)=>{const a=i/n*6.2832,x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;return[x,y,front(f,x,y)+out]}),r));

const locks=list=>U(.06,list.map(([a,b,c])=>Tu(.04,[a,b,c],[.13,.09,.012])));
const hair=()=>[fur(locks([[[-.2,1.05,.12],[-.32,1.3,.18],[-.52,1.32,.14]],[[-.08,1.08,-.1],[-.14,1.36,-.14],[-.32,1.46,-.24]]]),{cs:.85})];
// ---------- heads. A monke's: round skull, heart-shaped face, big round ears. m: the side that has rotted to the bone (+1 its left)
// eye positions are the same in all three, so hats and lids of the other kinds still fit
function head(v=0){
 const m=v==2?-1:1,X=x=>x*m,E=v==2?[-.25,.55,.52]:[-.23,.55,.5],H=[.25,.54,.52];
 const live=m>0?E:[.25,.55,.52],dead=m>0?H:[-.25,.55,.52];
 const skull=U(.16,El([0,.6,-.04],[.61,.55,.54]),El([0,.37,.08],[.52,.33,.44]),two(s=>ball([s*.33,.3,.24],.2)));
 const muzzle=U(.1,El([0,.3,.4],[v==2?.5:.43,.22,.3]),El([0,.38,.5],[.24,.15,.22]));
 const brow=U(.07,two(s=>Tu(.06,[[s*.5,.74,.3],[s*.3,s==m?.8:.84,.5],[s*.06,s==m?.74:.7,.58]],[.085,.12,.085])));
 const sockets=[ball([live[0],live[1],.6],.175),ball([dead[0],dead[1],.6],.15)];
 const nose=m>0?El([-.07,.41,.73],[.035,.045,.08]):El([.07,.41,.73],[.035,.045,.08]);
 const face=Su(.035,U(.07,skull,muzzle,brow),sockets,nose,El([0,.085,.52],[.38,.15,.34]));
 // the heart-shaped mask, and the oval where the skin is gone
 const mask=In(0,U(.07,ball([-.24,.57,.55],.27),ball([.24,.57,.55],.27),El([0,.28,.52],[.46,.27,.36])),half([0,0,.1],[0,0,-1]));
 const O=[X(.3),.5,.27,.36],gone=where((x,y,z)=>Math.max((Math.hypot((x-O[0])/O[2],(y-O[1])/O[3])-1)*.27,.1-z));
 const L=cut(face,[[mask,TEAL,.012,{r:.6,nl:1}],[gone,BONE,-.012,{r:.35,cl:.3,nl:1}],
  // the holes, black to the bottom
  [OVAL(live[0],live[1],.185,.185,.2),'#3d2450',-.014,{r:.6,nl:1,cs:.7}],[OVAL(dead[0],dead[1],.165,.175,.2),DARK,-.016,{r:.7,nl:1,cs:.6}]],FUR,{r:.85});
 // the torn edge of the skin, rolled and raw
 L.push(P(lip(face,O[0],O[1],O[2],O[3],.019,34),'#7a1020',{r:.6,cs:.55}));
 // upper teeth in the dark of the mouth
 L.push(P(In(.02,El([0,.17,.4],[.36,.085,.3]),skull),'#2c0616',{r:.4,nl:1}),
  P(U(0,[[-.21,.095,.07],[-.07,.065,.058],[.07,.065,.058],[.21,.085,.064]].map(([x,l,w])=>{const z=.73-x*x*1.15;return Cp([X(x),.21,z],[X(x*1.02),.21-l,z+.012],w,w*.42)})),TOOTH,{r:.2,cl:.9,cell:.034,lk:1}));
 // the heavy lid, the dead white eye and its pupil
 L.push(P(In(0,ball([live[0],live[1],.5],.188),half([live[0],live[1]+.095,.5],[-m*.24,-1,.05])),FLESH,{r:.6,cs:.6}));
 L.push(P(ball([live[0],live[1],.5],.168),WHITE,{r:.15,cl:1,cell:.062,lk:1}),
  P(ball([live[0]+m*.02,live[1]-.015,.645],.058),v==1?'#3a2448':'#6c769a',{r:.2,cl:1,cell:.03,lk:1,nl:1}));
 // ears: big monke ears, one bitten
 for(const s of[-1,1]){const c=[s*.68,.57,-.04],bit=s==m;let f=Xf(El([0,0,0],[.23,.25,.095]),c,[0,s*.38,0]);if(bit)f=Su(.015,f,ball([s*.93,.74,0],.15));
  const inner=Xf(El([0,0,0],[.135,.155,.085]),[s*.69,.57,.055],[0,s*.38,0]);
  L.push(...cut(f,[[inner,bit?FLESH:'#c47a98',-.018,{r:.6,nl:1,cs:.7}]],FUR,{r:.85,cs:.8}))}
 // what is left of the hair: a few thick locks
 const tuft=v!=1?[]:[[[-.02,1.08,.08],[-.08,1.34,.12],[-.22,1.44,.08]],[[0,1.08,-.14],[0,1.36,-.24],[-.1,1.46,-.42]]]
  ;
 if(tuft.length)L.push(fur(locks(tuft),{cs:.85}));
 if(v==0){
  // the other eye, out on its nerve, swinging by its cheek
  L.push(P(Tu(.02,[[.28,.47,.58],[.36,.37,.75],[.47,.34,.78],[.56,.26,.75],[.55,.17,.72]],[.026,.017,.016,.017,.024]),'#b8566e',{r:.3,cl:.7,cs:.4}),
   P(ball([.55,.1,.72],.125),WHITE,{r:.15,cl:1,cell:.05,lk:1}),
   P(ball([.54,.085,.815],.07),'#e8a81c',{r:.15,cl:1,nl:1,cell:.036,lk:1}),P(ball([.535,.083,.875],.032),DARK,{r:.1,cl:1,nl:1,cell:.024,lk:1}),
   P(ball([H[0],H[1],.5],.045),'#ff3b2e',{e:1,nl:1,cell:.028,lk:1}),
   meat(drip([-.2,.16,.7],.13,.024),{cs:.5}));
 }
 if(v==1){
  // a sweatband, an old stitched cut, and the tongue hanging out
  const band=(w,lift)=>In(0,Of(skull,lift),Xf(box([0,0,0],[2,w,2],.005),[0,.94,0],[-.1,0,.08]));
  L.push(P(band(.095,.05),RED,{r:.8,cs:.8}),P(band(.028,.066),WHITE,{r:.8,cs:.55}),
   P(U(0,Tu(0,[[-.4,.46,front(face,-.4,.46)],[-.34,.36,front(face,-.34,.36)],[-.3,.24,front(face,-.3,.24)]],.018),[[-.39,.43],[-.33,.33]].map(([x,y])=>Cp([x-.065,y-.035,front(face,x-.065,y-.035)],[x+.065,y+.035,front(face,x+.065,y+.035)],.018))),INKY,{r:.7,nl:1,cs:.4}),
   P(ball([H[0],H[1],.5],.05),GLOW,{e:1,nl:1,cell:.028,lk:1}));
 }
 if(v==2){
  // a site helmet, cracked, jammed down over one brow, and a ring through the nose
  const tilt=[-.1,0,-.1],at=f=>Xf(f,[0,.97,-.04],tilt),dome=at(El([0,0,0],[.7,.48,.66])),under=at(Pl([0,-1,0],0));
  const shell=U(.025,In(.01,dome,under),In(.01,at(El([0,.01,.03],[.77,.17,.8])),at(box([0,.01,0],[1,.045,1],.01))),at(Cp([0,.47,-.4],[0,.45,.28],.07)));
  const crack=U(0,Tu(0,[[.24,1.54,.2],[.13,1.36,.52],[.27,1.24,.58],[.17,1.08,.72]],.03));
  L.push(P(Su(.006,shell,crack,ball([-.53,1.3,.36],.13)),YEL,{r:.3,cl:.6,cs:.8}),P(In(.01,Of(dome,-.045),under),'#3a1a10',{r:.9,nl:1}),
   P(ball([dead[0],dead[1],.5],.055),'#ff5a1e',{e:1,nl:1,cell:.028,lk:1}),
   P(In(.01,To([0,.31,.78],[0,.25,1],.11,.026),Pl([0,1,0],.37)),STEEL,{r:.3,m:.8,cs:.45}));
 }
 return L;
}
// ---------- jaw: the chin, closing under the muzzle and running up into the cheeks. Joint at the back of the mouth
function jaw(){
 const chin=Su(.03,U(.09,El([0,-.075,.24],[.33,.125,.27]),two(s=>Tu(.06,[[s*.33,.13,0],[s*.29,0,.08],[s*.19,-.07,.28]],[.085,.105,.105]))),El([0,.07,.33],[.24,.11,.24]));
 return[...cut(chin,[[half([-.1,0,0],[1,-.6,0]),BONE,-.01,{r:.35,cl:.3,nl:1}]],TEAL,{r:.6}),
  P(In(.01,Of(chin,-.02),El([0,.06,.3],[.28,.13,.28])),'#2c0616',{r:.6,nl:1}),
  P(El([.02,-.02,.3],[.12,.045,.17]),'#c2456a',{r:.2,cl:1,nl:1,cs:.7}),
  P(U(0,[[-.17,.105,.062],[.015,.07,.05],[.18,.095,.058]].map(([x,l,w])=>{const z=.47-x*x*2.4;return Cp([x,-.045,z],[x*1.04,-.045+l,z+.012],w,w*.42)})),TOOTH,{r:.2,cl:.9,cell:.032,lk:1})];
}
// ---------- the chest of all but the big one, with a hole in the side: ribs, and something glowing in there
const TORSO=()=>U(.18,El([0,.12,0],[.36,.24,.28]),El([0,.42,.05],[.37,.3,.3]),El([0,.76,.03],[.5,.34,.33]),El([0,.86,-.13],[.4,.3,.3]),two(s=>ball([s*.4,.88,0],.19)),Cp([0,.92,.04],[0,1.1,.14],.2,.17));
const OVAL=(cx,cy,rx,ry,z0=.08)=>where((x,y,z)=>Math.max((Math.hypot((x-cx)/rx,(y-cy)/ry)-1)*Math.min(rx,ry),z0-z));
// what shows in the hole: dark red, everywhere under the skin
const inside=(T,x,y,rx,ry)=>{const o=OVAL(x,y,rx+.07,ry+.07);return[where((a,b,c)=>Math.max(o.d(a,b,c),T.d(a,b,c)+.03)),'#34040f',.002,{r:.4,nl:1,cs:.8}]};
// the wound: a raw lip round it, ribs across, and the glow behind them
function wound(T,x,y,rx,ry){const z=front(T,x,y),sgn=Math.sign(x);
 return[P(lip(T,x,y,rx,ry,.024,30,.008),'#7a1020',{r:.6,cs:.55}),
  P(ball([x,y,z-.12],Math.min(rx,ry)*.62),GLOW,{e:1,cs:.6,nl:1}),P(ball([x-sgn*.02,y+.03,z-.06],Math.min(rx,ry)*.26),'#eaffa0',{e:1,cs:.5,nl:1}),
  bone(U(0,[-.5,.5].map(k=>{const Y=y+ry*k,w=rx*Math.sqrt(1-k*k*.6)+.01;return Tu(0,[[x-w,Y+.02,front(T,x-w,Y+.02)],[x,Y,front(T,x,Y)+.006],[x+w,Y-.02,front(T,x+w,Y-.02)]],.024)})),{cs:.5})];
}
// ---------- the walker: a ripped hoodie and jeans
function body(){
 const T=TORSO(),hx=.21,hy=.51,rx=.155,ry=.17;
 const over=(lo,hi)=>Su(0,slab(lo,hi),OVAL(hx,hy,rx,ry),notch(-.2,.44,.09,-.18),notch(.08,.4,.06,-.14),El([0,1.13,.2],[.23,.2,.24]),OVAL(-.34,.9,.09,.07));
 const hollow=OVAL(hx,hy,rx,ry);
 const L=cut(Su(.02,T,In(0,Of(T,.1),hollow,where((x,y,z)=>-T.d(x,y,z+.13)))),[
  [over(.3,1.4),HOOD,.038,{r:.9,cs:.9}],
  [Su(0,over(.3,.37),OVAL(hx,hy,rx+.06,ry+.06)),'#163f8c',.05,{r:.9,cs:.7}],
  [slab(-.3,.3),JEANS,.022,{r:.9}],[slab(.22,.3),'#3b2414',.034,{r:.6,cs:.7}],inside(T,hx,hy,rx,ry)],FLESH,{r:.75});
 L.push(...wound(T,hx,hy,rx,ry));
 // the pocket, the hood bunched behind, two cords
 L.push(P(In(0,Of(T,.056),through(box([-.15,.5,0],[.15,.085,1],.06),.1,1)),'#1652b0',{r:.9,cs:.8}),
  P(U(.1,Tu(.08,[[-.36,1.0,.02],[-.3,1.07,-.26],[0,1.06,-.38],[.3,1.07,-.26],[.36,1.0,.02]],[.08,.13,.16,.13,.08])),HOOD,{r:.9}),
  P(U(.01,two(s=>Tu(.01,[[s*.1,.96,front(T,s*.1,.96)+.05],[s*.11,.87,front(T,s*.11,.87)+.052],[s*(.11+.01*s),.78-s*.03,front(T,s*(.11+.01*s),.78-s*.03)+.055]],.016))),'#c9d2e6',{r:.8,cs:.45}),
  P(U(0,two(s=>ball([s*(.11+.01*s),.765-s*.03,front(T,s*(.11+.01*s),.765-s*.03)+.056],.026))),STEEL,{m:.8,r:.3,cs:.45}),
  P(box([0,.26,front(T,0,.26)+.04],[.075,.05,.025],.012),STEEL,{m:.8,r:.3,cs:.5}));
 return L;
}
// ---------- the runner: a basketball vest, number and all, over bare rotten shoulders
function runbody(){
 const T=TORSO(),hx=-.22,hy=.46,rx=.14,ry=.15,hollow=OVAL(hx,hy,rx,ry);
 const arms=r=>two(s=>ball([s*.52,.9,.02],r)),neck=g=>El([0,1.14,.24],[.22+g,.3+g,.34+g]);
 const vest=g=>Su(0,slab(.3-g,1.4),arms(.24+g),neck(g),hollow);
 const num=U(0,Tu(0,[[-.13,.8,0],[-.08,.85,0],[-.08,.58,0]],.032),Tu(0,[[.01,.85,0],[.15,.85,0],[.07,.73,0],[.14,.66,0],[.1,.58,0],[.01,.58,0]],.032));
 const L=cut(Su(.02,T,In(0,Of(T,.1),hollow,where((x,y,z)=>-T.d(x,y,z+.13)))),[
  [vest(.0),YEL,.026,{r:.8,cs:.75}],[Su(0,vest(-.055),slab(-9,.37)),GREEN,.036,{r:.8}],
  [Su(0,through(num,.1,1),hollow),WHITE,.052,{r:.8,cs:.5}],
  [Su(0,slab(-.3,.3),notch(-.24,.2,.06,-.2)),PURPLE,.028,{r:.85}],[slab(.22,.29),YEL,.042,{r:.7,cs:.7}],inside(T,hx,hy,rx,ry)],FLESH,{r:.75});
 L.push(...wound(T,hx,hy,rx,ry));
 return L;
}
// ---------- arms: thick as a monke's, with a big hand. Joint at the shoulder
const LIMB=()=>U(.08,Tu(.06,[[0,0,0],[0,-.5,-.08],[0,-.98,.1]],[.16,.125,.15]),ball([0,0,0],.17));
function hand(c=TEAL){
 const palm=U(.09,El([0,-1.13,.17],[.23,.21,.18]),[-1,0,1].map(i=>Tu(.04,[[i*.14,-1.2,.22],[i*.18,-1.39,.28],[i*.17,-1.42,.44]],[.097,.092,.08])),Tu(.05,[[-.16,-1.06,.22],[-.28,-1.18,.32],[-.22,-1.28,.43]],[.1,.085,.07]));
 return[P(palm,c,{r:.65,cs:.85})];
}
// a sleeve ending in a clean cut with two tears, and a cuff
const sleeve=(lo,c,cuff,more=[])=>[[Su(0,slab(lo,.6),where((X,Y,Z)=>Math.max(Math.abs(X-.03)-.55*(lo+.14-Y),Y-lo-.14,.02-Z)),...more),c,.03,{r:.9}],[Su(0,slab(lo+.14,lo+.21),...more),cuff,.044,{r:.9,cs:.7}]];
// a wound on a limb: raw and sunk, inside the given ball
const raw=(g)=>[g,GORE,-.012,{r:.25,cl:.8,nl:1,cs:.7}];
const limb=(l,list,skin=FLESH)=>cut(l,list,skin,{r:.75});
function arm(){return[...limb(LIMB(),[...sleeve(-.66,HOOD,'#163f8c')]),...hand()]}
// the broken one: the bone has come out through the sleeve, above the elbow
function arm2(){return[...limb(LIMB(),[...sleeve(-.74,HOOD,'#163f8c'),raw(ball([-.12,-.46,.08],.15))]),...hand(),
  bone(U(.015,Tu(.015,[[-.04,-.56,0],[-.15,-.47,.1],[-.23,-.37,.14]],[.075,.052,.048]),ball([-.28,-.35,.15],.062),ball([-.21,-.31,.15],.062)),{cs:.45})]}
// the runner's: bare, a sweatband on the wrist, tape, a long bite
function runarm(){return[...limb(LIMB(),[
  [Su(0,ball([0,0,0],.25),slab(-9,-.06)),FUR,.012,{r:.85}],
  raw(El([.1,-.4,.05],[.13,.17,.15])),
  [slab(-.9,-.74),RED,.032,{r:.9,cs:.7}],[slab(-.845,-.795),WHITE,.044,{r:.9,cs:.55}]]),...hand(),
  bone(Tu(.01,[[.075,-.3,.04],[.095,-.5,.04]],[.035,.03]),{cs:.45})]}
// ---------- legs: short and thick. Joint at the hip, the sole is .95 below
const SHIN=()=>Tu(.08,[[0,0,0],[0,-.42,.09],[0,-.8,-.01]],[.19,.135,.12]);
// a chunky sneaker: sole, upper, toe cap, laces
const shoe=(up,trim,high)=>{const u=U(.08,El([0,-.83,.1],[.17,.12,.24]),ball([0,-.84,.27],.125),high?Cp([0,-.62,0],[0,-.82,.03],.145,.15):ball([0,-.8,0],.135)),S=In(.012,u,Pl([0,-1,0],.935));
 return[...cut(S,[[slab(-9,-.885),WHITE,.026,{r:.6,cs:.7}],[where((x,y,z)=>Math.max(.27-z,-.885-y,y+.8)),trim==WHITE?WHITE:trim,.012,{r:.5,cs:.7,nl:1}]],up,{r:.45,cl:.4}),
  P(U(0,[.14,.21].map((z,i)=>Cp([-.08,-.712-i*.022,z],[.08,-.712-i*.022,z],.022))),trim,{r:.7,cs:.45})]};
const jeans=(lo,hole,c=JEANS,lift=.032)=>[Su(0,slab(lo,.6),hole||[]),c,lift,{r:.9}];
function leg(){return[...limb(SHIN(),[jeans(-.74),raw(OVAL(0,-.42,.11,.06,.04))]),...shoe(RED,WHITE)]}
// one shoe lost: a bare foot, and the shin showing
function leg2(){const foot=U(.06,El([0,-.86,.09],[.165,.09,.23]),[-1,0,1].map(i=>ball([i*.11,-.885,.32-Math.abs(i)*.03],.07)));
 return[...limb(SHIN(),[[Su(0,slab(-.48,.6),where((X,Y,Z)=>Math.max(Math.abs(X)-.6*(-.3-Y),Y+.3,.02-Z))),JEANS,.032,{r:.9}],raw(El([0,-.62,.15],[.09,.13,.13]))]),
  P(foot,TEAL,{r:.65}),bone(Tu(.01,[[0,-.52,.12],[0,-.72,.075]],[.045,.038]),{cs:.5}),
  P(U(0,[-1,0,1].map(i=>El([i*.11,-.868,.388-Math.abs(i)*.03],[.034,.027,.032]))),DARK,{r:.5,nl:1,cs:.45})];
}
function runleg(){return[...limb(SHIN(),[
  [slab(-.38,.6),PURPLE,.045,{r:.85}],[where((x,y,z)=>Math.max(Math.abs(z)-.045,.06-Math.abs(x),-.38-y)),YEL,.058,{r:.8,cs:.7}],
  [slab(-.9,-.56),WHITE,.022,{r:.9,cs:.75}],[slab(-.64,-.6),RED,.03,{r:.9,cs:.55}],
  raw(El([.12,-.47,.08],[.08,.07,.1]))]),...shoe(WHITE,RED,true)]}
// the big one's: work trousers, a strapped knee pad, boots
function bruteleg(){const l=SHIN(),boot=In(.012,U(.08,El([0,-.82,.1],[.18,.13,.25]),ball([0,-.83,.26],.14),Cp([0,-.62,0],[0,-.8,.02],.16,.16)),Pl([0,-1,0],.935));
 return[...limb(l,[jeans(-.72,null,JEANS,.045),[slab(-.47,-.41),YEL,.06,{r:.8,cs:.6}]]),
  P(In(.02,Of(l,.088),El([0,-.44,.2],[.13,.14,.14])),'#2a2236',{r:.4,cl:.5,cs:.65}),
  ...cut(boot,[[slab(-9,-.87),INKY,.03,{r:.8,cs:.75}],[where((x,y,z)=>Math.max(.28-z,-.87-y)),STEEL,.014,{m:.7,r:.35,cs:.65,nl:1}]],BOOT,{r:.6,cl:.25})];
}
// ---------- the big one: a work vest over a wall of a chest
const HULK=()=>U(.22,El([0,.14,0],[.46,.28,.36]),El([0,.55,.07],[.56,.4,.43]),El([0,.98,.02],[.82,.48,.46]),El([0,1.22,-.2],[.6,.42,.4]),two(s=>ball([s*.72,1.16,0],.32)),Cp([0,1.2,.1],[0,1.4,.28],.27,.22));
function brute(){
 const H=HULK(),hx=.2,hy=.6,rx=.17,ry=.18,hollow=OVAL(hx,hy,rx,ry,.1);
 // the vest stands open down the front
 const open=mk((x,y,z)=>Math.max(Math.abs(x)-(.16+Math.max(0,y-.5)*.22),.05-z),all),right=OVAL(.3,.6,.24,.25),armhole=two(s=>ball([s*.86,1.16,0],.33)),neck=El([0,1.5,.22],[.3,.24,.34]);
 const gaps=[open,right,neck,...armhole],vest=g=>Su(0,g,gaps);
 const L=cut(Su(.02,H,In(0,Of(H,.1),hollow,where((x,y,z)=>-H.d(x,y,z+.15)))),[
  [Su(0,slab(-.3,.4),hollow),JEANS,.03,{r:.9}],
  [vest(slab(.4,2)),VEST,.046,{r:.75}],
  [vest(slab(.48,.59)),STRIPE,.06,{r:.3,m:.4,cs:.75}],[vest(where((x,y,z)=>Math.max(Math.abs(Math.abs(x)-.52)-.052,.59-y))),STRIPE,.06,{r:.3,m:.4,cs:.75}],
  [Su(0,slab(.28,.39),hollow),'#2a1a10',.056,{r:.6,cs:.7}],inside(H,hx,hy,rx,ry)],FLESH,{r:.75});
 L.push(...wound(H,hx,hy,rx,ry));
 // the belt buckle
 L.push(
  P(Su(.008,box([-.03,.335,front(H,0,.335)+.055],[.13,.085,.035],.02),box([-.03,.335,front(H,0,.335)+.09],[.065,.035,.035],.01)),YEL,{r:.25,m:.8,cs:.5}),
  // the crowbar that did not stop it, in over the shoulder
  P(U(.015,Tu(.02,[[.42,1.36,-.34],[.72,1.78,-.34],[.94,2.08,-.34],[1.02,2.24,-.3],[.94,2.34,-.24],[.82,2.28,-.2]],[.062,.062,.062,.056,.048,.03])),RED,{r:.35,cl:.5,cs:.6}),
  meat(To([.5,1.5,-.34],[.55,.8,0],.08,.04),{cs:.6}));
 return L;
}
// its arm: a torn flannel shoulder, and a fist that drags
function fist(){
 const l=U(.14,ball([0,0,0],.28),Tu(.12,[[0,0,0],[0,-.55,-.1],[0,-1,.12]],[.24,.2,.3]));
 const F=[-1.5,-.5,.5,1.5],hd=U(.022,U(.06,El([0,-1.2,.18],[.34,.25,.27])),F.map(i=>Tu(.02,[[i*.17,-1.26,.34],[i*.19,-1.46,.41],[i*.185,-1.54,.22]],[.097,.09,.07])),Tu(.03,[[-.28,-1.1,.28],[-.37,-1.27,.44],[-.27,-1.38,.55]],[.115,.095,.07]));
 const shirt=slab(-.32,.6),stripe=U(0,slab(-.19,-.13),where((x,y,z)=>Math.max(Math.abs(Math.abs(x)-.13)-.028,-.32-y)));
 return[...limb(l,[[shirt,RED,.035,{r:.9}],[stripe,'#6a0f1c',.043,{r:.9,nl:1,cs:.7}],[slab(-.34,-.27),'#6a0f1c',.06,{r:.9,cs:.7}],
   [slab(-1.02,-.9),INKY,.028,{r:.9,cs:.75}],
   raw(El([.18,-.56,.08],[.14,.17,.16]))]),
  P(hd,TEAL,{r:.65}),
  P(U(0,F.map(i=>El([i*.19,-1.47,.497],[.052,.062,.03])),El([-.27,-1.385,.61],[.05,.05,.03])),DARK,{r:.35,cl:.5,cs:.45})];
}
// the runner has a kitchen knife in the top of its head
function crest(){const at=f=>Xf(f,[.22,1.05,.02],[.12,0,-.5]);
 return[P(at(Su(.006,Xf(Bx([0,0,0],[.09,.22,.022],.012),[0,.1,0]),Xf(Bx([0,0,0],[.2,.05,.2],.002),[-.1,-.07,0],[0,0,.7]))),STEEL,{m:.8,r:.25,cs:.55}),
  P(at(Bx([0,.33,0],[.125,.032,.055],.02)),YEL,{m:.6,r:.3,cs:.55}),P(at(Cp([0,.38,0],[0,.63,0],.066,.075)),INKY,{r:.6,cs:.65}),
  P(at(U(0,[.45,.55].map(y=>ball([0,y,.072],.022)))),STEEL,{m:.8,r:.3,cs:.4}),
  meat(U(.03,To([.17,1.08,.02],[-.45,.9,.1],.09,.04),drip([.14,1.08,.16],.16,.028)),{cs:.6})];
}

ZBASE.a={bare:()=>head(3),hoodie:body,sleeve:arm,jeans:leg};
ZADD('a',{head:[()=>head(0),.026,1250],runhead:[()=>head(1),.026,1200],brutehead:[()=>head(2),.026,1200],jaw:[jaw,.022,260,.024],
 body:[body,.028,900],runbody:[runbody,.028,900],brute:[brute,.036,1000,.032],arm:[arm,.026,360],arm2:[arm2,.026,360],runarm:[runarm,.026,360],fist:[fist,.03,380,.03],
 leg:[leg,.026,200],leg2:[leg2,.026,200],runleg:[runleg,.026,200],bruteleg:[bruteleg,.026,230],hair:[hair,.024,100,.026],knife:[crest,.022,120,.022]});
})();
