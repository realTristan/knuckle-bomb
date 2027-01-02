// Doctor Saw: a puffed cap, a mirror on a band, a mask he drools through, green scrubs under a long rubber apron, a saw
// as long as his leg in one hand and a coil of red tube in the other. He left his scissors in his own shoulder
(()=>{
const{bare,ball,two,where,slab,cut,front,cross,TORSO,LIMB,SHIN,hand,shoe,foot,tag}=ZBASE.ward,A=ZBASE.a;
const GREEN='#19a06c',GREEN2='#0f7a55',APRON='#e0a83a',APRON2='#b8801f',MASK='#bfe8ff',MASK2='#86bfe0',GLOVE='#ffd21f',STEEL='#c8d2e6',IRON='#77829a',TUBE='#e0452f',INK='#241a38',ORANGE='#ff7a1a',BLOOD='#93152c',SKIN='#8e7cb4';
const metal={r:.22,m:.75};

// ---------- head: look A's, most of it behind the mask. The jaw is hidden in there too
function head(){
 const L=bare();
 // the mask: one cup over nose and chin, three pleats, ties back round the ears
 const cup=U(.14,El([0,.2,.42],[.52,.31,.43]),El([0,.04,.36],[.36,.18,.35]));
 const env=In(.04,cup,where((x,y,z)=>Math.max(y-.46+x*x*.14,.17-z)));
 const pleat=d=>where((x,y,z)=>Math.abs(y-d-x*x*.12)-.028);
 L.push(...cut(env,[[pleat(.27),MASK2,-.016,{r:.7,cs:.5,nl:1}],[pleat(.11),MASK2,-.016,{r:.7,cs:.5,nl:1}],
  [where((x,y,z)=>.395-x*x*.14-y),'#ffffff',.012,{r:.7,cs:.55}]],MASK,{r:.7,cs:.6}));
 L.push(P(U(0,two(s=>[Tu(0,[[s*.44,.34,.52],[s*.6,.42,.28],[s*.66,.5,.06]],.032),Tu(0,[[s*.38,.07,.55],[s*.56,.14,.3],[s*.65,.38,.06]],.032)]).flat()),MASK2,{r:.7,cs:.7}));
 // what he has dribbled
 L.push(P(In(0,Of(env,.008),U(0,ball([.14,.1,.8],.1),ball([.2,.02,.76],.07))),'#6d8f3a',{r:.4,nl:1,cs:.6}));
 // the cap: full and soft, pulled down to the brows
 const puff=U(.16,El([0,1.04,-.12],[.7,.42,.64]),El([0,1.28,-.26],[.5,.32,.48]));
 const cap=Su(.02,puff,Pl([0,1,-.3],.75));
 L.push(...cut(cap,[[where((x,y,z)=>y-.3*z-.94),GREEN2,.022,{r:.8,cs:.75}]],GREEN,{r:.8}));
 // the mirror on its band
 L.push(P(In(.008,Of(cap,.032),where((x,y,z)=>Math.abs(y-.93-z*.08)-.05)),INK,{r:.5,cs:.75}));
 const at=f=>Xf(f,[.27,1.07,.66],[-.24,.2,0]);
 L.push(P(at(Su(.015,Cy([0,0,-.04],[0,0,.055],.25,.028,.275),Cy([0,0,-.2],[0,0,.2],.07,.01))),'#e4ecff',{r:.16,m:.75,cs:.7}),
  P(at(To([0,0,.035],[0,0,1],.27,.04)),IRON,{r:.3,m:.8,cs:.7}),P(at(Cy([0,0,-.06],[0,0,-.01],.08,.005)),INK,{r:.8,nl:1,cs:.7}));
 return L;
}
// ---------- body: scrubs with a V at the neck, a long yellow apron on strings, spattered
function body(){
 const T=TORSO(),S=Su(.02,U(.14,T,El([0,.16,.02],[.42,.28,.34])),where((x,y,z)=>y+.1));
 const vee=where((x,y,z)=>Math.max(Math.abs(x)-(y-.76)*.5,.08-z));
 const L=cut(S,[[vee,SKIN,-.022,{r:.7,nl:1}],[slab(-.9,.2),GREEN2,.006,{r:.8}]],GREEN,{r:.8});
 // collar round the V
 L.push(P(U(0,two(s=>Tu(0,[[s*.2,1.12,front(S,s*.2,1.12,.02)],[s*.1,.95,front(S,s*.1,.95,.02)],[0,.78,front(S,0,.78,.02)]],.034))),GREEN2,{r:.8,cs:.65}));
 // the apron: its own sheet from chest to knees, standing off his front
 const form=U(.12,Of(S,.035),Cy([0,.3,.04],[0,-.3,.12],.41,.05,.57));
 const sheet=In(.012,Su(.008,form,Of(form,-.055)),where((x,y,z)=>Math.max(Math.abs(x)-(.25+Math.max(0,.62-y)*.28),y-.7,-.32-y,.08-z)));
 L.push(P(sheet,APRON,{r:.3,cl:.5}));
 const on=(x,y,l=0)=>[x,y,front(form,x,y,l)];
 L.push(P(U(0,two(s=>Tu(0,[on(s*.22,.68,.01),on(s*.27,.86,.02),on(s*.24,1.06,.02)],.032))),APRON2,{r:.5,cs:.7}),
  P(In(.006,Of(form,.012),where((x,y,z)=>Math.max(Math.abs(y-.3)-.035,-.5-z))),APRON2,{r:.5,cs:.75}),
  P(In(0,Of(form,.008),U(0,ball(on(.14,.16),.11),ball(on(.24,.04),.06),ball(on(.06,.01),.035),ball(on(-.22,-.18),.085),ball(on(-.16,-.08),.04))),BLOOD,{r:.25,cl:.7,nl:1,cs:.55}));
 // a pocket with a thermometer that has seen things
 L.push(P(In(.006,Of(form,.02),mk((x,y,z)=>Math.max(Math.abs(x+.14)-.13,Math.abs(y-.17)-.085,.1-z),[-.4,0,0,.2,.35,1])),APRON2,{r:.5,cs:.65}),
  P(Cp(on(-.19,.22,.035),on(-.24,.43,.07),.035),'#f6f2e4',{r:.3,cs:.6}),P(ball(on(-.245,.45,.075),.05),'#e8323c',{r:.3,cs:.6}));
 L.push(...tag(S,.33,.8,.02));
 // the scissors, still in him
 const ring=c=>To(c,[0,0,1],.095,.045);
 L.push(P(U(.012,Tu(0,[[-.46,1.0,.08],[-.66,1.22,.16],[-.84,1.36,.2]],[.042,.056,.045]),Tu(0,[[-.44,1.04,.08],[-.68,1.2,.16],[-.76,1.45,.2]],[.042,.056,.045]),ring([-.93,1.42,.21]),ring([-.79,1.55,.21])),STEEL,metal));
 const last=L[L.length-1];last.f=Xf(Xf(last.f,[.45,-1,-.08]),[-.45,1,.08],[0,0,0],1.22);
 return L;
}
// ---------- arms: bare to the elbow from a short sleeve, long yellow washing up gloves
const limb=()=>cut(LIMB(),[[slab(-.4,.6),GREEN,.032,{r:.8}],[slab(-1.4,-.66),GLOVE,.018,{r:.28,cl:.7}],[slab(-.7,-.6),APRON,.042,{r:.3,cl:.6,cs:.7}]],SKIN,{r:.7});
// left: the tube, three loops of it hanging from his fist
const coil=()=>[0,1,2].map(i=>To([.03+i*.015,-1.5-i*.03,.2+(i-1)*.085],[(i-1)*.18,0,1],.3-i*.012,.05));
const arm=()=>[...limb(),hand(GLOVE),
 P(U(.012,coil(),Tu(.02,[[.31,-1.56,.28],[.46,-1.7,.34],[.42,-1.92,.36]],.05)),TUBE,{r:.25,cl:.8}),
 P(U(.01,Cy([.42,-1.9,.36],[.4,-2.02,.37],.085,.012),Cy([.4,-2,.37],[.39,-2.08,.37],.12,.015)),STEEL,metal)];
const armR=()=>[...limb(),hand(GLOVE)];
// ---------- the saw: grip at the origin, the blade running along +z, teeth down
function saw(){
 const edge=[[.14,.1],[1.34,.07]],n=9,pts=[[.14,.13],[1.3,.1],[1.42,0],[1.38,-.13]];
 for(let i=n-1;i>=0;i--){const z=.16+i*(1.18/n),y=-.25-(1-i/n)*.1;pts.push([z+.1,y+.1],[z+.03,y-.035])}
 pts.push([.14,-.34]);
 // drawn flat in z and y, then stood up
 const blade=Xf(Poly(pts,.032,.008),[0,0,0],[0,-Math.PI/2,0]);
 const grip=Su(.02,U(.05,Bx([0,-.08,0],[.085,.24,.17],.08),Bx([0,.06,.12],[.08,.09,.08],.04)),Bx([0,-.1,.0],[.2,.11,.065],.05));
 return[P(blade,STEEL,{...metal,cs:.62}),P(Cp([0,.115,.14],[0,.085,1.3],.055),IRON,metal),P(grip,ORANGE,{r:.4,cl:.5}),
  P(U(0,[-.22,.06].map(y=>Cp([-.1,y,.08],[.1,y,.08],.035))),GLOVE,{r:.25,m:.8,cs:.6}),
  P(In(.006,Of(blade,.006),U(0,ball([0,-.22,1.08],.17),ball([0,-.3,.9],.09),ball([0,-.1,1.24],.08))),BLOOD,{r:.2,cl:.9,nl:1,cs:.6})];
}
// ---------- legs: green trousers, white clogs, and on one foot a blue paper bootee he never took off
const trousers=[[slab(-.74,.6),GREEN,.035,{r:.8}],[slab(-.76,-.66),GREEN2,.05,{r:.8,cs:.7}]];
const leg=()=>[...cut(SHIN(),trousers,SKIN),...shoe('#f4f6ff','#241a38','#f4f6ff')];
const leg2=()=>[...cut(SHIN(),trousers,SKIN),...cut(In(.012,U(.1,El([0,-.83,.12],[.2,.14,.28]),ball([0,-.78,0],.16)),Pl([0,-1,0],.94)),[[slab(-.75,-.66),'#5aa8d8',.022,{r:.8,cs:.7}]],MASK2,{r:.8})];
// ---------- the tube let out: a loop to whirl over his head, and the length of it he hauls on. Both from his fist
const lasso=()=>[P(U(.03,To([0,0,.55],[0,1,0],.48,.055),Tu(0,[[0,0,0],[0,0,.1]],.055)),TUBE,{r:.25,cl:.8}),P(Cy([0,-.05,1.03],[0,.05,1.03],.14,.015),STEEL,metal)];
const line=()=>[P(Tu(0,[[0,0,0],[0,-.03,.6],[0,-.02,1.2],[0,.02,1.8],[0,.04,2.3]],.06),TUBE,{r:.25,cl:.8}),
 P(U(.02,Cy([0,.04,2.26],[0,.045,2.42],.09,.015),Cy([0,.045,2.4],[0,.05,2.52],.13,.015,.2)),STEEL,metal)];
ZADD('surgeon',{head:[head,.022,1450],body:[body,.026,950],arm:[arm,.025,460],armR:[armR,.026,250],leg:[leg,.026,210],leg2:[leg2,.026,190],saw:[saw,.018,300,.022],lasso:[lasso,.022,180],line:[line,.022,180]});
})();
