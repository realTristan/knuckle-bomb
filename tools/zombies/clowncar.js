// The clown car: a tiny round car with a face, stuffed with dead clowns. Its body, a wheel, and what hangs out of it
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const RED='#e4242e',YEL='#ffc814',CREAM='#fff0cf',TEAL='#12b5a5',PURPLE='#6a2bc4',DARK='#1c0f2c',INKY='#241a38',CHROME='#c3cce0',BRASS='#f2a81c',WHITE='#f6f2e4',ORANGE='#ff6a10',PINK='#ff3f9a',GREEN='#6fae9f',TOOTH='#fff3cc';
const cut=(S,list,base,how)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const front=(f,x,y)=>{let z=2.2;while(z>-1&&f.d(x,y,z)>0)z-=.006;return z};
const side=(f,s,y,z)=>{let x=1.6;while(x>0&&f.d(s*x,y,z)>0)x-=.006;return s*x};
const PAINT={r:.25,cl:.8};
// wheels sit at x .98, y .46, z .88
const HULL=()=>Su(.05,U(.16,Bx([0,.76,-.05],[.92,.4,1.3],.36),El([0,.84,.72],[.86,.46,.72]),El([0,1.22,-.28],[.9,.65,.96])),
 [-1,1].flatMap(s=>[-.88,.9].map(z=>Cy([s*.62,.46,z],[s*1.4,.46,z],.53,.05))));
function body(){
 const H=HULL();
 // windows: round ones at the sides, a windscreen, a hole in the roof and the back window out
 const sides=U(0,two(s=>El([s*.88,1.42,-.24],[.4,.32,.43]))),screen=In(.06,El([0,1.48,.52],[.55,.24,.5]),where((x,y,z)=>.2-z)),roof=El([0,1.84,-.24],[.46,.22,.46]),rear=El([0,1.34,-1.2],[.52,.34,.4]);
 const holes=U(0,sides,roof,rear);
 const top=Su(0,where((x,y,z)=>1.66-y),holes,screen);
 // a door off another car, a stripe and a grinning mouth
 const door=Su(0,where((x,y,z)=>Math.max(.1-x,Math.abs(z-.01)-.31,y-1.04,.5-y))),stripe=where((x,y,z)=>Math.max(Math.abs(y-.66)-.06,z-.74));
 const grin=where((x,y,z)=>Math.max(.75-z,(Math.hypot(x/.62,(y-.8-x*x*.5)/.2)-1)*.18));
 // paint is laid on the hull, a step proud. The windows and the mouth are cut out of it, dark and a little sunk
 const dark=U(0,holes,grin),lay=list=>[P(Su(0,H,dark,screen),RED,PAINT),...list.map(([g,c,lift,o])=>P(In(0,Of(H,lift),g),c,o))];
 const L=lay([[Su(0,top,door),CREAM,.045,PAINT],[Su(0,door,dark),TEAL,.05,PAINT],[Su(0,screen,holes),'#8fd8ff',.05,{r:.08,cl:1,cs:.6}]]);
 L.push(P(In(0,Of(H,-.016),dark),DARK,{r:.9,nl:1,cs:.6}));
 // chrome frames, fat tubes sunk to their middle
 const ringAt=(cx,cy,cz,rx,ry,f)=>Tu(0,Array.from({length:17},(_,i)=>{const a=i/16*6.2832;return f(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,cz)}),.085);
 L.push(P(U(0,[-1,1].map(s=>ringAt(0,1.42,-.24,.43,.33,(u,y,z)=>{const zz=z+u;return[side(H,s,y,zz)+s*.04,y,zz]}))),CHROME,{r:.25,m:.8,cs:.6}));
 // mudguards
 L.push(P(In(.02,U(0,[-1,1].flatMap(s=>[-.88,.9].map(z=>To([s*.9,.46,z],[1,0,0],.57,.105)))),where((x,y,z)=>.42-y)),YEL,{r:.25,cl:.8,cs:.8}));
 // teeth in the grille, and a bumper hanging off at one end
 const gz=(x,y)=>front(H,x,y)+.0;
 L.push(P(U(0,[-.33,-.11,.11,.33].map((x,i)=>{const y=.93+x*x*.5;return Cp([x,y,gz(x,y)+.01],[x,y-(i==1?.09:.13),gz(x,y-.12)+.05],.095,.045)})),TOOTH,{r:.2,cl:.9,cs:.6,lk:1}));
 L.push(P(Tu(.03,[[-.86,.24,1.08],[-.62,.38,1.38],[0,.46,1.51],[.62,.5,1.38],[.9,.56,1.08]],.075),CHROME,{r:.25,m:.8,cs:.75}));
 // headlamps for eyes, one lid half shut
 for(const s of[-1,1]){const z=gz(s*.54,1.14),c=[s*.54,1.16,z-.01];
  L.push(P(To(c,[0,.15,1],.26,.055),CHROME,{r:.25,m:.8,cs:.65}),P(El(c,[.25,.25,.15]),'#fff3a8',{r:.1,cl:1,cs:.5}),P(ball([s*.48,1.13,z+.14],.085),INKY,{r:.15,cl:1,cs:.5,nl:1}));
  if(s<0)L.push(P(In(0,El(c,[.28,.28,.18]),where((x,y,z)=>1.23-y-(x+.54)*.3)),RED,{...PAINT,cs:.6}))}
 // the nose
 L.push(P(ball([0,1.2,gz(0,1.2)+.08],.18),'#ff2436',{r:.1,cl:1,cs:.5}),P(ball([-.06,1.28,gz(0,1.2)+.22],.04),WHITE,{e:1,nl:1,cs:.4}));
 // tail lamps, exhaust
 L.push(P(U(0,two(s=>ball([s*.66,.86,-1.32],.11))),'#ff8a10',{r:.15,cl:1,cs:.6}),P(Su(0,Cy([.45,.42,-1.15],[.5,.42,-1.62],.11,.02),Cy([.48,.42,-1.4],[.52,.42,-1.8],.065,.01)),CHROME,{r:.3,m:.8,cs:.6}));
 // the horn on the roof: a brass bell on a bent pipe, and a rubber bulb
 const pipe=Tu(.02,[[.58,1.6,-.8],[.68,1.98,-.92],[.7,2.14,-.8],[.7,2.18,-.6]],.065);
 const bell=Su(.01,Cy([.7,2.18,-.66],[.72,2.2,-.12],.08,.02,.28),Cy([.71,2.19,-.4],[.73,2.21,.1],.02,.01,.25));
 L.push(P(U(.03,pipe,bell),BRASS,{r:.22,m:.8,cs:.6}),P(El([.62,1.72,-.9],[.17,.2,.17]),INKY,{r:.4,cl:.5,cs:.7}));
 return L;
}
function wheel(){
 const tyre=Su(.02,U(.06,Cy([-.15,0,0],[.15,0,0],.44,.13)),Cy([.06,0,0],[.3,0,0],.27,.03));
 const star=U(.02,[0,1,2,3,4].map(i=>{const a=i*1.2566;return Cp([.09,0,0],[.09,Math.cos(a)*.24,Math.sin(a)*.24],.07,.03)}));
 return[P(tyre,'#2b2140',{r:.85}),P(Cy([0,0,0],[.09,0,0],.275,.02),WHITE,{r:.4,cs:.7}),P(star,RED,{r:.3,cl:.6,cs:.65}),P(ball([.14,0,0],.08),CHROME,{r:.25,m:.8,cs:.6})];
}
// ---------- two clowns, small and cheap: as big as a head, joint at the neck
const mug=v=>()=>{
 const skin=v?GREEN:WHITE,hc=v?PINK:ORANGE;
 const skull=U(.14,El([0,.42,-.02],[.38,.36,.34]),El([0,.22,.14],[.33,.22,.28]));
 const grin=where((x,y,z)=>Math.max(.15-z,(Math.hypot(x/.25,(y-.2-x*x*1.3)/(v?.13:.085))-1)*.08));
 const L=cut(skull,[[grin,v?DARK:RED,v?-.016:.012,{r:.5,nl:1,cs:.6}]],skin,{r:.7});
 const fz=(x,y)=>front(skull,x,y);
 L.push(P(ball([0,.34,fz(0,.34)+.04],.095),'#ff2436',{r:.12,cl:1,cs:.65}));
 L.push(P(U(0,two(s=>ball([s*.15,.48,fz(s*.15,.48)-.01],s>0&&v?.11:.085))),WHITE,{r:.15,cl:1,cs:.6}),P(U(0,two(s=>ball([s*.14,.47,fz(s*.15,.48)+(s>0&&v?.1:.072)],.035))),INKY,{r:.2,nl:1,cs:.45}));
 L.push(P(U(0,(v?[-.08,.06]:[-.14,-.05,.05,.14]).map(x=>{const y=.22+x*x*1.3+(v?.06:.02);return Cp([x,y,fz(x,y)+.01],[x,y-.075,fz(x,y-.07)+.02],.036,.018)})),TOOTH,{r:.2,cl:.9,cs:.6,lk:1}));
 // ears
 L.push(P(U(0,two(s=>El([s*.42,.42,-.04],[.11,.14,.07]))),'#5c3626',{r:.85,cs:.75}));
 const lock=(a,b,c)=>Tu(.04,[a,b,c],[.12,.11,.04]);
 if(v)L.push(P(U(.06,[[[0,.7,0],[0,.92,-.02],[.12,1.04,-.04]],[[0,.68,-.08],[-.14,.88,-.14],[-.3,.9,-.16]],[[0,.68,.06],[.16,.84,.16],[.28,.82,.2]]].map(q=>lock(...q))),hc,{r:.7,cs:.85}));
 else{L.push(P(U(.06,[-1,1].flatMap(s=>[[[.28,.6,-.06],[.52,.8,-.06],[.62,1.0,-.04]],[[.3,.56,-.08],[.6,.6,-.08],[.8,.54,-.08]],[[.26,.6,-.18],[.44,.66,-.36],[.62,.78,-.46]]].map(q=>lock(...q.map(([x,y,z])=>[x*s,y,z]))))),hc,{r:.7,cs:.85}));
  const at=f=>Xf(f,[-.06,.74,0],[.05,0,.25]);
  L.push(P(at(Cy([0,0,0],[0,.32,0],.16,.02,.05)),TEAL,{r:.4,cl:.4,cs:.65}),P(at(ball([0,.34,0],.065)),YEL,{r:.8,cs:.55}))}
 return L;
};
// ---------- a leg out of a window, its joint at the sill, the shoe at the far end: up y
function gam(){
 const S=Tu(.06,[[0,-.1,0],[0,.35,.03],[0,.66,0]],[.17,.14,.11]);
 const shoe=U(.11,El([0,.86,.06],[.16,.11,.2]),El([0,.9,.38],[.2,.17,.2]),Cp([0,.72,0],[0,.86,0],.11,.12));
 return[...cut(S,[[where((x,y,z)=>Math.abs(y-.32)-.16),PURPLE,.035,{r:.7,cs:.7}]],YEL,{r:.75}),
  ...cut(shoe,[[where((x,y,z)=>y-.79-z*.08),WHITE,.032,{r:.35,cs:.7}]],RED,{r:.2,cl:.8})];
}
// an arm out of a window: joint at the sill, glove up y
function wave(){
 const S=Tu(.06,[[0,-.1,0],[0,.3,0],[0,.55,.04]],[.14,.12,.15]);
 const palm=U(.06,El([0,.75,.05],[.15,.17,.09]),[-1,0,1].map(i=>Tu(.02,[[i*.08,.84,.05],[i*.16,1.04-Math.abs(i)*.03,.05]],[.062,.055])),Cp([-.1,.7,.07],[-.25,.8,.1],.065,.05));
 return[P(S,PURPLE,{r:.75}),P(To([0,.58,.045],[0,1,.1],.15,.055),YEL,{r:.7,cs:.65}),P(palm,WHITE,{r:.5})];
}
ZADD('clowncar',{body:[body,.028,1900,.03],wheel:[wheel,.024,130,.028],muga:[mug(0),.022,380,.022],mugb:[mug(1),.022,300,.022],gam:[gam,.022,150,.022],wave:[wave,.022,140,.022]});
})();
