// Bouncer: a bald slab of a monke behind a riot shield with a No Entry sign on it. Take the shield and there is a pink heart
(()=>{
const{two,ball,where,slab,cut,OVAL,front,torn,through}=ZK1,A=ZBASE.a;
const FLESH='#8e7cb4',TEAL='#6fae9f',SKIN='#c9907e',SKIN2='#a06a68',BONE='#f1e2b8',TEE='#2c2638',TEE2='#463c58',JEANS='#3a3358',GOLD='#ffc814',WHITE='#f6f2e4',RED='#e8232f',PINK='#ff5f97',
 PLATE='#4a6694',RIM='#26304a',GLASS='#9fe4ff',STEEL='#aab6cc',INKY='#241a38',BOOT='#2e2438',LENS='#1c1830';
// ---------- head: look A's, shaved, with a heavy brow, a small moustache and an earpiece
function head(){
 const L=ZK1.head({fur:SKIN});
 // stubble on top and a scar through it
 const dome=El([0,.6,-.04],[.61,.55,.54]);
 L.push(P(In(0,Of(dome,.022),where((x,y,z)=>.99+.2*z-y)),SKIN2,{r:.9,nl:1}));
 // a brow like a shelf, one end up
 L.push(P(Tu(.06,[[-.5,.76,.4],[-.24,.79,.64],[0,.7,.66],[.22,.76,.65],[.48,.84,.42]],[.06,.085,.07,.085,.06]),INKY,{r:.8,cs:.7}));
 // the earpiece and its curly lead
 L.push(P(U(.02,ball([.79,.55,.08],.085),Cp([.79,.55,.08],[.7,.38,.24],.035)),INKY,{r:.3,cl:.6,cs:.7}),P(Tu(.02,[[.78,.52,.08],[.8,.3,.02],[.7,.16,.0],[.72,.02,-.08],[.58,-.04,-.14]],.045),WHITE,{r:.5,cs:.7}));
 return L;
}
// the shades: on his nose until something surprises him
function shades(){
 const lens=U(0,two(s=>El([s*.24,.56,.74],[.2,.125,.05])));
 return[P(Su(.006,lens,Pl([0,-1,0],-.675)),LENS,{r:.08,cl:1,cs:.7}),
  P(U(.012,Tu(0,[[-.45,.67,.71],[-.24,.685,.79],[0,.67,.76],[.24,.685,.79],[.45,.67,.71]],.032),two(s=>Tu(0,[[s*.44,.67,.71],[s*.62,.67,.4],[s*.68,.62,.06]],.028))),GOLD,{m:.8,r:.25,cs:.6})];
}
// ---------- the chest: a black tee two sizes small, a neck with folds, a chain
const TRUNK=()=>U(.2,El([0,.1,0],[.4,.26,.31]),El([0,.48,.05],[.46,.34,.35]),El([0,.82,.02],[.68,.4,.39]),El([0,1.0,-.14],[.5,.34,.33]),two(s=>ball([s*.55,.96,0],.24)),Cp([0,1.0,.02],[0,1.28,.12],.33,.3));
function body(){
 const T=TRUNK(),vneck=mk((x,y,z)=>Math.max(Math.abs(x)-(y-.84)*.75,.04-z,.84-y),[-9,-9,-9,9,9,9]);
 const tee=Su(0,slab(.24,1.16),vneck);
 // the heart, with a curl of ribbon across it
 const heart=U(.02,ball([-.12,.72,0],.15),ball([.12,.72,0],.15),Poly([[-.255,.66],[0,.38],[.255,.66],[0,.74]],1,.01));
 const L=cut(T,[
  [tee,TEE,.034,{r:.8}],
  [Su(0,tee,where((x,y,z)=>-(y-1.06))),TEE2,.048,{r:.8,cs:.75}],
  [Su(0,through(heart,.1,1),vneck),PINK,.05,{r:.5,cl:.4,cs:.65}],
  [Su(0,In(0,through(heart,.1,1),where((x,y,z)=>Math.abs(y-.62-.12*Math.sin(x*9))-.045)),vneck),WHITE,.066,{r:.7,nl:1,cs:.55}],
  [slab(-.3,.24),JEANS,.024,{r:.9}],
  [slab(.17,.26),INKY,.046,{r:.5,cl:.3,cs:.7}]],FLESH,{r:.75});
 // folds at the back of the neck
 L.push(P(U(0,[1.17,1.28].map(y=>Tu(0,[[-.26,y-.02,-.14],[0,y,-.23],[.26,y-.02,-.14]].map(([x,Y,z])=>[x,Y,front(T,x,Y,-1)-.005]),.045))),FLESH,{r:.75,cs:.75}));
 // the chain and what hangs from it
 const chain=[[-.3,1.16],[-.2,1.04],[-.08,.95],[0,.93],[.08,.95],[.2,1.04],[.3,1.16]].map(([x,y])=>[x,y,front(T,x,y)+.035]);
 L.push(P(Tu(0,chain,.038),GOLD,{m:.9,r:.25,cs:.65}),P(ball([0,.88,front(T,0,.88)+.06],.065),GOLD,{m:.9,r:.25,cs:.65}));
 L.push(P(Bx([0,.215,front(T,0,.215)+.05],[.09,.07,.03],.015),GOLD,{m:.8,r:.3,cs:.6}));
 return L;
}
// ---------- arms: short sleeves stretched round the muscle, a gold watch
function arm(){
 const l=U(.1,ball([0,0,0],.24),El([0,-.28,-.04],[.23,.3,.22]),Tu(.08,[[0,-.28,-.05],[0,-.58,-.08],[0,-.98,.1]],[.18,.14,.17]));
 const L=cut(l,[[slab(-.34,.6),TEE,.03,{r:.8}],[slab(-.4,-.31),TEE2,.046,{r:.8,cs:.7}],[slab(-.94,-.84),GOLD,.035,{m:.8,r:.3,cs:.7}]],FLESH,{r:.75});
 const hd=U(.05,El([0,-1.13,.15],[.22,.2,.19]),[-1.5,-.5,.5,1.5].map(i=>Tu(.02,[[i*.1,-1.2,.24],[i*.11,-1.31,.3],[i*.11,-1.28,.17]],[.075,.065,.055])),Tu(.03,[[-.17,-1.05,.2],[-.22,-1.17,.33],[-.08,-1.2,.36]],[.085,.075,.062]));
 L.push(P(hd,TEAL,{r:.65,cs:.8}),P(ball([0,-.89,front(l,0,-.89)+.05],.075),WHITE,{r:.2,cl:1,cs:.6}));
 return L;
}
function leg(){
 const l=Tu(.08,[[0,0,0],[0,-.42,.07],[0,-.8,0]],[.21,.16,.14]),boot=In(.012,U(.08,El([0,-.82,.09],[.18,.13,.25]),ball([0,-.83,.25],.14),Cp([0,-.6,0],[0,-.8,.01],.16,.16)),Pl([0,-1,0],.935));
 return[...cut(l,[[slab(-.72,.6),JEANS,.03,{r:.9}]],FLESH),...cut(boot,[[slab(-9,-.87),INKY,.03,{r:.8,cs:.75}]],BOOT,{r:.35,cl:.6})];
}
// ---------- the shield: a curved slab, knees to chin, drawn about the middle of its back
function shield(){
 const W=.66,bend=f=>mk((x,y,z)=>f.d(x,y,z+.3*x*x),[f.b[0],f.b[1],f.b[2]-.16,f.b[3],f.b[4],f.b[5]]);
 const flat=(pts,h,z,r=.05)=>Xf(Poly(pts,h,r),[0,0,z]);
 const out=[[-W,.66],[-.44,.8],[.44,.8],[W,.66],[W,-.6],[.4,-.8],[-.4,-.8],[-W,-.6]];
 const S=bend(flat(out,.055,0,.045)),thru=f=>mk((x,y,z)=>Math.max(f.d(x,y,0),-z-.3*x*x),[f.b[0],f.b[1],-.2,f.b[3],f.b[4],.3]);
 const inner=Poly([[-W+.1,.6],[-.4,.7],[.4,.7],[W-.1,.6],[W-.1,-.55],[.36,-.7],[-.36,-.7],[-W+.1,-.55]],1,.04);
 const rim=mk((x,y,z)=>-inner.d(x,y,0),[-9,-9,-9,9,9,9]);
 const disc=(cx,cy,r)=>mk((x,y,z)=>Math.hypot(x-cx,y-cy)-r,[cx-r,cy-r,-1,cx+r,cy+r,1]);
 const slot=Poly([[-.4,.55],[.4,.55],[.4,.36],[-.4,.36]],1,.06),cy=-.17;
 return[...cut(S,[
  [rim,RIM,.028,{r:.5,cl:.3}],
  [thru(slot),GLASS,.012,{r:.05,cl:1,cs:.75}],
  [thru(disc(0,cy,.38)),WHITE,.022,{r:.4,cl:.6,cs:.75}],
  [thru(disc(0,cy,.31)),RED,.03,{r:.35,cl:.6,cs:.75}],
  [thru(Poly([[-.22,cy+.075],[.22,cy+.075],[.22,cy-.075],[-.22,cy-.075]],1,.02)),WHITE,.042,{r:.4,cl:.6,cs:.65}]],PLATE,{r:.3,cl:.7,m:.3}),
  // bolts, and two things that stuck to it
  P(bend(U(0,[[-.54,.6],[.54,.6],[-.54,-.54],[.54,-.54]].map(([x,y])=>ball([x,y,.08],.05)))),STEEL,{m:.8,r:.3,cs:.6}),
  P(Tu(.01,[[.3,.18,.0],[.48,.34,.2]],.036),WHITE,{r:.5,cs:.65}),P(ball([.5,.36,.23],.075),'#36c6ff',{r:.3,cl:.8,cs:.65})];
}
ZADD('shield',{head:[head,.026,1150],shades:[shades,.022,220,.022],body:[body,.03,820],arm:[arm,.028,360],leg:[leg,.028,200],shield:[shield,.03,600]});
})();
