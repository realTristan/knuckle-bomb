// The Excavator: a giant mole of a miner. A long snout with a star of a nose, shovel paws, a hard hat far too small,
// and somebody's pickaxe left in his back
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const FUR='#5a4152',FUR2='#3d2c3c',PINK='#e78f95',PINK2='#c4687a',HAT='#ffb81c',STEEL='#aab4c8',GLASS='#8fe6ff',DENIM='#3f6a96',DENIM2='#2d4d70',LEATHER='#6b4023',CLAW='#f1e2b8',DARK='#1c0f26',TOOTH='#fff1c9',RED='#d8202e',WOOD='#c08a4a',MUD='#7a5232';

function head(){
 const skull=U(.2,El([0,.62,-.1],[.6,.56,.54]),El([0,.4,.1],[.6,.36,.42]),two(s=>ball([s*.34,.34,.18],.24)));
 const snout=Cp([0,.46,.3],[0,.4,1.2],.34,.15);
 const solid=Su(.03,U(.18,skull,snout),El([0,.05,.6],[.4,.14,.5]),two(s=>ball([s*.23,.66,.52],.12)));
 const L=cut(solid,[[where((x,y,z)=>.72-z),PINK,.008,{r:.6,nl:1}],[oval(0,.28,.42,.17,.2),'#8a6a70',.006,{r:.8,nl:1}]],FUR,{r:.9});
 // the star of a nose
 const tip=[0,.41,1.33];
 L.push(P(U(.04,ball(tip,.15),Array.from({length:9},(_,i)=>{const a=i*.698+.35;return Cp(tip,[Math.sin(a)*.25,.43+Math.cos(a)*.23,1.3+.05*(i%2)],.064,.038)})),PINK2,{r:.3,cl:.7,cs:.6}),
  P(U(0,two(s=>ball([s*.062,.43,1.47],.042))),DARK,{r:.6,nl:1,cs:.5}));
 // whiskers
 L.push(P(U(0,[-1,1].flatMap(s=>[[.52,.5],[.34,.36]].map(([y,y2],i)=>tube([[s*.2,.42-i*.04,.88-i*.1],[s*.5,y,.92-i*.12],[s*.86,y2,.86-i*.14]],[.045,.036,.022],0)))),'#f6f2e4',{r:.7,nl:1,cs:.6}));
 // round goggles with thick lenses, tiny eyes swimming behind them
 for(const s of[-1,1]){const c=[s*.24,.72,.55];
  L.push(P(In(.01,ball([c[0],c[1],.46],.19),half([0,0,.55],[0,0,-1])),GLASS,{r:.08,cl:1,cs:.6}),P(To([c[0],c[1],.56],[s*.2,-.05,1],.185,.055),STEEL,{m:.8,r:.3,cs:.6}),
   P(ball([c[0]-s*.02+(s<0?.03:0),c[1]+(s<0?-.04:.02),.665],s<0?.045:.062),DARK,{r:.2,cl:1,nl:1,cs:.4}),P(ball([c[0]+.07,c[1]+.07,.65],.025),'#ffffff',{e:1,nl:1,cs:.4}))}
 L.push(P(U(.02,tube([[-.07,.72,.62],[0,.75,.66],[.07,.72,.62]],[.032,.032,.032],0),two(s=>tube([[s*.42,.72,.5],[s*.57,.72,.22],[s*.6,.7,-.06]],[.055,.055,.055],0))),'#3a2230',{r:.7,cs:.6}));
 // buck teeth under the snout
 L.push(teeth([[-.085,.16,.82,.07,.12,.05],[.085,.15,.82,.07,.14,-.04]],TOOTH,{cs:.5}),hole(L.slice(),solid,oval(0,.15,.29,.095,.4),'#3a1020'));
 // the hard hat, dented and tipped, and its lamp
 const at=f=>Xf(f,[.06,1.14,-.1],[-.14,0,-.17]);
 const dome=at(In(.01,El([0,0,0],[.46,.36,.46]),Pl([0,-1,0],0))),hat=U(.03,Su(.02,dome,ball([-.34,1.5,.1],.14)),at(El([0,.01,.03],[.57,.055,.59])),at(Cp([0,.35,-.24],[0,.34,.2],.055)));
 L.push(P(hat,HAT,{r:.3,cl:.6,cs:.8}),P(at(Cp([0,.14,.38],[0,.15,.54],.11,.14)),'#5d6378',{r:.3,m:.8,cs:.6}),P(at(ball([0,.15,.54],.11)),'#fff6a8',{e:1,nl:1,cs:.5}));
 // small ears
 for(const s of[-1,1])L.push(...cut(Xf(El([0,0,0],[.13,.14,.075]),[s*.62,.66,-.16],[0,s*.6,0]),[[Xf(El([0,0,0],[.07,.08,.07]),[s*.64,.66,-.09],[0,s*.6,0]),PINK,-.012,{r:.6,nl:1,cs:.6}]],FUR,{r:.9,cs:.8}));
 // tufts
 L.push(P(spikes([[[-.44,.28,.22],[-.76,.14,.2],.13],[[-.46,.44,.08],[-.84,.4,.02],.13],[[.44,.28,.22],[.74,.12,.24],.13],[[.46,.44,.08],[.82,.38,.04],.13]],.05),FUR,{r:.9,cs:.8}));
 return L;
}
function jaw(){
 const chin=Su(.03,U(.08,El([0,-.03,.28],[.3,.12,.28]),El([0,.06,.14],[.34,.12,.18])),El([0,.09,.36],[.22,.07,.24]));
 const J=[P(chin,PINK,{r:.6}),teeth([[-.06,.055,.53,.045,.045,.1],[.06,.05,.53,.045,.05,-.08]],TOOTH)];
 J.push(hole(J.filter(q=>q.c==J[0].c).slice(0,1),chin,topOval(0.36,0.19,0.19,-0.02),'#3a1020'));
 return J;
}
// a barrel of a belly in bib overalls, one strap gone
function body(){
 const H=U(.25,El([0,.3,.02],[.68,.52,.58]),El([0,.74,0],[.62,.46,.5]),El([0,1.08,-.08],[.66,.4,.44]),two(s=>ball([s*.52,1.02,-.04],.3)),Cp([0,1.15,0],[0,1.4,.2],.34,.3));
 const pants=U(0,slab(-.6,.36),where((x,y,z)=>Math.max(Math.abs(x)-.36,y-.86,-z+.1)),
  // the one strap still up
  where((x,y,z)=>Math.max(Math.abs(x+.3-(y-.86)*.12)-.085,.8-y)),where((x,y,z)=>Math.max(Math.abs(Math.abs(x)-.24)-.08,.3-y,z+.1)));
 const L=cut(H,[
  [oval(0,.75,.5,.6,.1),'#8a6a70',.008,{r:.9,nl:1}],
  [pants,DENIM,.035,{r:.9}],
  [where((x,y,z)=>Math.max(Math.abs(y-.4)-.05)),DENIM2,.05,{r:.8,cs:.7}],
  [oval(.36,.14,.17,.15,.2),MUD,.05,{r:.9,nl:1}],
 ],FUR,{r:.9});
 // the bib pocket, buttons, the loose strap hanging
 const pz=front(H,0,.6);
 L.push(P(In(0,Of(H,.052),where((x,y,z)=>Math.max(Math.abs(x)-.18,Math.abs(y-.6)-.13,.2-z))),DENIM2,{r:.9,cs:.7}),
  P(U(0,two(s=>ball([s*.27,.82,front(H,s*.27,.82)+.05],.062))),HAT,{r:.3,m:.8,cs:.6}),
  P(tube([[.28,.84,front(H,.28,.84)+.06],[.46,.66,front(H,.46,.66)+.1],[.5,.42,front(H,.5,.42)+.12],[.6,.24,front(H,.6,.24)+.08]],[.07,.065,.06,.05],0),DENIM,{r:.9,cs:.7}));
 // a carrot in the bib pocket
 L.push(P(Cp([.06,.6,pz+.08],[.12,.86,pz+.12],.045,.085),'#ff7a1a',{r:.5,cs:.6}),P(spikes([[[.12,.9,pz+.12],[.06,1.04,pz+.13],.045],[[.13,.9,pz+.12],[.22,1.03,pz+.13],.045]],.02),'#3fae4a',{r:.7,cs:.6}));
 // the pickaxe left in his back
 L.push(P(Cp([.18,.86,-.4],[.72,1.72,-.86],.065,.075),WOOD,{r:.6,cs:.7}),
  P(U(.03,tube([[.34,1.9,-.86],[.54,1.82,-.88],[.72,1.72,-.86],[.9,1.54,-.84],[1.0,1.3,-.8]],[.012,.07,.11,.07,.012],0),ball([.74,1.74,-.87],.12)),STEEL,{m:.8,r:.35,cs:.7}));
 // a stub of a tail
 L.push(P(Cp([0,.1,-.5],[0,.2,-.8],.1,.04),PINK,{r:.6,cs:.8}));
 return L;
}
// short arms, and a paw like a shovel with four great claws
function arm(){
 const l=U(.14,ball([0,0,0],.25),Tu(.12,[[0,0,0],[0,-.44,-.08],[0,-.86,.08]],[.23,.19,.18]));
 const paw=U(.12,Xf(El([0,0,0],[.38,.32,.13]),[0,-1.12,.18],[-.25,0,0]),ball([0,-.94,.1],.19),[-1.5,-.5,.5,1.5].map(i=>Cp([i*.13,-1.2,.2],[i*.22,-1.38,.28],.115,.095)),Cp([.24,-1.0,.16],[.44,-1.14,.24],.1,.075));
 return[P(l,FUR,{r:.9}),P(To([0,-.8,.06],[0,1,-.35],.19,.06),LEATHER,{r:.6,cs:.75}),P(paw,PINK,{r:.75}),
  P(U(0,[-1.5,-.5,.5,1.5].map(i=>tube([[i*.22,-1.37,.28],[i*.26,-1.56,.38],[i*.27,-1.64,.56]],[.082,.058,.012],0)),tube([[.44,-1.14,.24],[.58,-1.24,.36],[.6,-1.28,.52]],[.07,.05,.012],0)),CLAW,{r:.3,cl:.5,cs:.65})];
}
// a stubby leg in overalls, in a great work boot
const shin=()=>Tu(.08,[[0,0,0],[0,-.4,.05],[0,-.72,0]],[.23,.19,.17]);
function leg(){
 const boot=In(.015,U(.09,El([0,-.83,.1],[.2,.14,.3]),ball([0,-.82,.3],.16),Cp([0,-.62,0],[0,-.8,0],.19,.19)),Pl([0,-1,0],.95));
 return[...cut(shin(),[[slab(-.6,.6),DENIM,.03,{r:.9}],[slab(-.6,-.5),DENIM2,.055,{r:.9,cs:.75}]],FUR),...cut(boot,[[slab(-9,-.89),DARK,.028,{r:.8,cs:.75}],[where((x,y,z)=>Math.max(.3-z,-.89-y)),STEEL,.012,{m:.7,r:.35,cs:.7,nl:1}]],LEATHER,{r:.6,cl:.25})];
}
// the other boot is long gone
function leg2(){
 const foot=In(.015,U(.08,El([0,-.85,.1],[.2,.12,.27]),[-1,0,1].map(i=>ball([i*.125,-.89,.34-Math.abs(i)*.03],.085))),Pl([0,-1,0],.95));
 return[...cut(shin(),[[where((x,y,z)=>Math.max(-.42-.08*Math.sin(Math.atan2(x,z)*5)-y)),DENIM,.03,{r:.9}]],FUR),P(foot,PINK,{r:.6}),
  P(U(0,[-1,0,1].map(i=>Cp([i*.125,-.86,.4-Math.abs(i)*.03],[i*.135,-.9,.5-Math.abs(i)*.03],.04,.012))),CLAW,{r:.4,cs:.6})];
}
ZADD('mole',{head:[head,.025,1900,.026],jaw:[jaw,.022,220,.024],body:[body,.028,1950,.028],arm:[arm,.026,640,.026],leg:[leg,.026,280],leg2:[leg2,.026,300]});
})();
