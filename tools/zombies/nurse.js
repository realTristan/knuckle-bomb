// Night Nurse: two buns and a folded cap, a night cape over a white dress that stands out round her knees, red lips, long
// lashes, one shoe and one stocking with the toes out. In her hand a syringe nobody would sit still for, in the other her bag
(()=>{
const{BARE,bare,ball,two,where,slab,cut,front,cross,TORSO,LIMB,SHIN,hand,shoe,foot,tag}=ZBASE.ward,A=ZBASE.a;
const DRESS='#f4f6ff',TRIM='#c3c9da',RED='#e8323c',CAPE='#2c3a86',CAPE2='#1e2760',HAIR='#8a2a6a',INK='#241a38',GOLD='#ffc93c',STEEL='#aab6cc',GLOW='#8dff3c',SKIN='#8e7cb4',BAG='#30233c';

// ---------- head: look A's, with her make up on and her hair put up
function head(){
 const L=bare();
 // two great buns, high on the sides, and a fringe swept over one brow
 L.push(P(U(.07,two(s=>ball([s*.62,1.06,-.16],.31)),Tu(.12,[[-.56,1.0,-.12],[-.24,1.13,-.04],[.24,1.13,-.04],[.56,1.0,-.12]],[.14,.15,.15,.14]),Tu(.06,[[.2,1.13,.14],[-.14,1.04,.44],[-.46,.86,.4]],[.13,.1,.03])),HAIR,{r:.35,cl:.4}));
 L.push(P(U(0,two(s=>To([s*.56,1.01,-.13],[s*.8,.5,-.1],.22,.045))),GOLD,{r:.3,m:.8,cs:.75}));
 // lips, painted by somebody in a hurry
 L.push(P(U(.035,Tu(.03,[[-.3,.2,.63],[-.14,.27,.76],[0,.235,.775],[.14,.27,.76],[.33,.23,.61]],[.025,.065,.05,.065,.018])),'#d8142c',{r:.15,cl:1,cs:.6}));
 // lashes, and a beauty spot
 L.push(P(U(0,[[[-.36,.65,.69],[-.5,.75,.66]],[[-.28,.71,.71],[-.34,.84,.69]],[[-.18,.72,.71],[-.17,.84,.7]],[[.34,.63,.69],[.48,.73,.65]],[[.27,.68,.7],[.33,.81,.68]]].map(([a,b])=>Cp(a,b,.048,.022))),INK,{r:.6,nl:1,cs:.45}),
  P(ball([-.34,.25,.66],.035),INK,{r:.5,nl:1,cs:.4}));
 return L;
}
// ---------- the cap: a folded white crown that spreads as it goes up, and the cross on it. Worn on the head
const capForm=()=>Xf(Poly([[-.27,0],[.27,0],[.44,.39],[.2,.44],[-.2,.44],[-.44,.39]],.085,.035),[0,1.16,.17],[-.16,0,0]);
const onCap=f=>Xf(f,[0,1.16,.17],[-.16,0,0]);
const cap=()=>[P(capForm(),DRESS,{r:.7,cs:.8}),P(onCap(cross([0,.22,.095],.15,.028)),RED,{r:.4,cs:.6,nl:1}),
 P(onCap(Bx([0,.035,.005],[.3,.035,.1],.02)),INK,{r:.6,cs:.7})];
// the cross when she heals: her cap's and her bag's light up. Round its own middle
const glow=()=>[P(cross([0,0,0],.2,.04),'#d6ff5a',{e:1,cs:.6,cf:(x,y,z)=>Math.max(Math.abs(x),Math.abs(y))>.13?GLOW:'#f4ffd0'})];
// ---------- body: a dress with a wide skirt, a red belt, a cape to the elbows with its red lining showing
function body(){
 const T=U(.15,El([0,.12,0],[.35,.24,.28]),El([0,.45,.04],[.31,.3,.27]),El([0,.78,.04],[.46,.32,.33]),El([0,.88,-.12],[.38,.28,.29]),two(s=>ball([s*.38,.9,0],.18)),Cp([0,.92,.04],[0,1.1,.14],.19,.16));
 const S=Su(.02,U(.1,T,Cy([0,.36,0],[0,-.38,0],.27,.07,.62)),where((x,y,z)=>y+.37+.03*Math.cos(Math.atan2(x,z)*9)));
 const L=cut(S,[[slab(-.9,-.27),TRIM,.014,{r:.8,cs:.75}],[slab(.23,.34),RED,.03,{r:.35,cl:.5,cs:.7}]],DRESS,{r:.75});
 // the cape: over the shoulders and down the back, open in front
 const env=U(.22,El([0,.86,-.04],[.66,.3,.4]),El([0,.98,-.02],[.48,.24,.34]),El([0,.64,-.18],[.56,.4,.32]));
 const open=where((x,y,z)=>Math.max(Math.abs(x)-(.14+Math.max(0,1.06-y)*.52),.02-z));
 const cape=Su(.012,Su(.008,env,Of(env,-.06)),open,El([0,1.14,.06],[.23,.18,.23]),where((x,y,z)=>y-.52-.05*Math.cos(x*9)));
 L.push(P(cape,CAPE,{r:.8}),P(In(.008,Of(cape,.012),slab(-9,.6)),RED,{r:.5,cs:.75}));
 L.push(P(U(.02,two(s=>Tu(.03,[[s*.08,1.13,.3],[s*.28,1.14,.18],[s*.42,1.08,-.02]],[.06,.05,.04]))),CAPE2,{r:.7,cs:.75}),
  P(U(0,ball([-.13,1.03,.37],.05),ball([.13,1.03,.37],.05),Tu(0,[[-.13,1.03,.37],[0,.97,.4],[.13,1.03,.37]],.024)),GOLD,{r:.25,m:.8,cs:.6}));
 L.push(...tag(S,.15,.66,.022));
 // a watch pinned on, upside down as they wear them
 const z=front(S,-.16,.6)+.02;
 L.push(P(U(0,Cy([-.16,.56,z-.02],[-.16,.56,z+.03],.09,.012),Cp([-.16,.64,z],[-.16,.72,z-.005],.025)),GOLD,{r:.25,m:.8,cs:.6}),P(Cy([-.16,.56,z],[-.16,.56,z+.045],.062,.004),DRESS,{r:.3,nl:1,cs:.55}));
 return L;
}
// ---------- arms: a puffed sleeve with a red edge, bare from there
const sleeve=()=>cut(U(.08,LIMB(),ball([0,-.14,-.02],.22)),[[slab(-.34,.6),DRESS,.028,{r:.75}],[slab(-.42,-.32),RED,.045,{r:.5,cs:.7}]],SKIN,{r:.7});
const arm=()=>[...sleeve(),hand('#6fae9f',.92)];
// the other holds her bag by its two handles
function bagarm(){
 const y=-1.52,z=.2,bag=U(.07,Bx([0,y,z],[.31,.2,.19],.09),Cp([-.22,y+.17,z],[.22,y+.17,z],.1));
 return[...arm(),P(Su(.006,bag,Bx([0,y+.275,z],[.4,.016,.4],.004)),BAG,{r:.25,cl:.6}),
  P(Tu(.02,[[-.15,y+.22,z],[-.12,-1.22,z+.02],[.12,-1.22,z+.02],[.15,y+.22,z]],.045),BAG,{r:.4,cs:.75}),
  P(U(0,two(s=>Cy([0,y-.02,z+s*.17],[0,y-.02,z+s*.215],.15,.01))),DRESS,{r:.5,cs:.65}),
  P(U(0,two(s=>cross([0,y-.02,z+s*.225],.11,.02))),RED,{r:.4,nl:1,cs:.55})];
}
// ---------- legs: a white stocking laddered at the knee
const stocking=lo=>[[slab(lo,.6),DRESS,.018,{r:.8}],[Su(0,ball([.02,-.4,.22],.13),ball([.05,-.4,.25],.05)),'#6fae9f',.024,{r:.65,nl:1,cs:.7}],[slab(-.12,-.06),RED,.03,{r:.5,cs:.7}]];
const leg=()=>[...cut(SHIN(),stocking(-1),SKIN),...shoe(DRESS,'#241a38',RED)];
const leg2=()=>[...cut(BARE(),[...stocking(-.73),[slab(-.74,-.68),RED,.03,{r:.5,cs:.7}]],SKIN),...foot('#6fae9f')];

// ---------- the syringe: held by the barrel, needle up (+y)
function syringe(){
 const y=v=>v;
 return[P(Cy([0,-.12,0],[0,.74,0],.17,.035),GLOW,{e:1,cf:(x,y,z)=>y>.46?'#dff6ff':Math.sin(y*30)>.8?'#eaffd0':GLOW}),
  P(U(0,[.06,.22,.38].map(v=>In(.004,Of(Cy([0,-.12,0],[0,.74,0],.17,.035),.008),Bx([0,v,.17],[.08,.018,.1],.004)))),INK,{r:.6,nl:1,cs:.5}),
  P(U(.015,Cy([0,.72,0],[0,.82,0],.2,.02),Cp([0,.82,0],[0,.93,0],.09,.05),Cy([0,-.18,0],[0,-.09,0],.25,.025),Cy([0,-.5,0],[0,-.14,0],.06,.01),Cy([0,-.58,0],[0,-.46,0],.18,.03)),STEEL,{r:.3,m:.8,cs:.75}),
  P(Tu(0,[[0,.9,0],[0,1.46,0]],[.04,.014]),'#e4ecff',{r:.2,m:.7,cs:.6}),
  P(U(.02,ball([0,1.52,0],.06),Cp([0,1.51,0],[0,1.44,0],.05,.012)),GLOW,{e:1,cs:.6})];
}
ZADD('nurse',{head:[head,.031,1150],cap:[cap,.022,140],body:[body,.026,820],arm:[arm,.026,275],bagarm:[bagarm,.025,420],leg:[leg,.025,265],leg2:[leg2,.025,310],
 syringe:[syringe,.022,220,.022],glow:[glow,.02,80]});
})();
