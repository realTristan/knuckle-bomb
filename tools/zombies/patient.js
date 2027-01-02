// Gas Guzzler: a toothache bandage tied in two great ears on top, cheeks full, a spotted gown that will not close at the
// back over his spotted drawers, one fluffy slipper, and behind his hand the drip stand with the fat green bottle on it
(()=>{
const{BARE,bare,ball,two,where,slab,cut,front,back,cross,TORSO,LIMB,SHIN,hand,shoe,foot,tag}=ZBASE.ward,A=ZBASE.a;
const GOWN='#9fd6f0',DOT='#2f6fd0',BAND='#f6f2e4',GREEN='#3fbf46',GREEN2='#1f7a34',STEEL='#aab6cc',IRON='#5d6378',INK='#241a38',RED='#e8323c',PINK='#ff7aa8',YEL='#ffc93c',FUR='#5c3626',SKIN='#8e7cb4',TUBE='#f1e2b8';
const metal={r:.3,m:.8};
// spots over a surface, as one field
const dots=list=>U(0,list.map(([x,y,z,r=.075])=>ball([x,y,z],r)));

// ---------- head: look A's with puffed cheeks, bound up, and a thermometer sticking out of its mouth
function head(){
 const L=ZPAINT(bare(),{'#6fae9f':'#86b88a'});
 // the bandage: under the chin, up past the ears, knotted on top
 L.push(P(U(.03,two(s=>Tu(.03,[[0,-.14,.46],[s*.42,-.04,.34],[s*.61,.3,.2],[s*.6,.75,.14],[s*.36,1.1,.1],[0,1.2,.08]],[.085,.085,.09,.09,.09,.09]))),BAND,{r:.85}));
 L.push(P(U(.08,ball([0,1.28,.08],.17),two(s=>[Tu(.04,[[s*.08,1.3,.08],[s*.3,1.58,.06],[s*.5,1.72,.03]],[.1,.17,.07])]).flat()),BAND,{r:.85,cs:.8}));
 // the cheek that hurts, and the other one keeping it company
 L.push(P(U(0,ball([-.35,.22,.53],.175),ball([.34,.22,.53],.145)),'#86b88a',{r:.4,cl:.5,cs:.75}),P(U(0,ball([-.39,.25,.68],.06)),'#d4e34a',{r:.2,cl:1,nl:1,cs:.45}));
 // the thermometer, red to the top
 L.push(P(Cp([.14,.15,.7],[.52,.34,1.05],.045),'#e4ecff',{r:.15,cl:1,cs:.6}),P(U(.01,ball([.53,.345,1.06],.085),Cp([.52,.34,1.05],[.34,.25,.89],.052)),RED,{r:.2,cl:1,cs:.55}));
 return L;
}
// ---------- body: the gown, a fat belly in it, open down the back
function body(){
 const T=U(.16,TORSO(),El([0,.44,.12],[.48,.42,.42]),El([0,.1,0],[.4,.25,.31]));
 const S=Su(.02,U(.11,T,Cy([0,.3,0],[0,-.34,0],.34,.07,.54)),where((x,y,z)=>y+.33+.025*Math.cos(Math.atan2(x,z)*7)));
 // the gap: wide at the bottom, tied shut at the neck only
 const gap=y=>.04+Math.max(0,.98-y)*.27,open=where((x,y,z)=>Math.max(Math.abs(x)-gap(y),z+.04,y-1.0));
 const drawers=In(0,open,slab(-.9,.3));
 const L=cut(S,[[open,SKIN,-.03,{r:.7}],[drawers,'#fff6e6',-.012,{r:.8,nl:1}],[In(0,open,slab(.3,.37)),RED,-.008,{r:.6,cs:.7}],[slab(-.9,-.23),'#6fb4dc',.012,{r:.8,cs:.75}]],GOWN,{r:.8});
 const at=(x,y,r)=>[x,y,front(S,x,y),r],be=(x,y,r)=>[x,y,back(S,x,y),r];
 L.push(P(In(0,Of(S,.007),Su(0,dots([at(-.24,.86),at(.12,.66),at(-.08,.4),at(.3,.36),at(-.34,.2),at(.08,.1),at(.38,-.06),at(-.18,-.1),at(.16,-.22,.06),at(-.4,.62,.065),at(.36,.82,.065),be(-.4,.7),be(.4,.6),be(-.43,.2),be(.44,.05),be(.34,.94,.065),be(-.3,.98,.065),[-.55,.36,.02,.08],[.54,.2,.06,.08],[.47,.5,-.02,.07]]),open)),DOT,{r:.8,nl:1,cs:.55}));
 // hearts on the drawers
 const heart=(x,y)=>{const z=back(S,x,y)+.012;return U(.015,ball([x-.032,y+.016,z],.04),ball([x+.032,y+.016,z],.04),Cp([x,y-.044,z],[x,y,z],.012,.045))};
 L.push(P(U(0,heart(-.1,.14),heart(.12,-.02),heart(-.07,-.17),heart(.09,.22)),RED,{r:.6,nl:1,cs:.4}));
 // the two ties, done up wrong, and the collar
 const z=back(S,0,1.0)-.03;
 L.push(P(U(.012,Tu(.01,[[-.15,1.05,z],[0,.98,z-.02],[.15,.9,z]],.03),ball([0,.98,z-.03],.06),Tu(.01,[[0,.98,z-.02],[-.07,.82,z-.06],[-.06,.7,z-.07]],.028)),'#f6f2e4',{r:.8,cs:.6}),
  P(In(.008,Of(S,.018),mk((x,y,z)=>Math.max(Math.abs(y-1.03+.22*Math.max(0,1-Math.abs(x)*4))-.035,.05-z),[-.5,.6,0,.5,1.2,.7])),'#6fb4dc',{r:.8,cs:.65}));
 // a hazard sticker on his belly: this one is full
 const y=.52,x=.2,f=front(S,x,y)+.012;
 L.push(P(Xf(Poly([[-.15,-.1],[.15,-.1],[0,.16]],.025,.012),[x,y,f],[-.1,.32,0]),YEL,{r:.5,cs:.6}),P(U(0,Cp([x,y-.015,f+.04],[x,y+.065,f+.025],.022),ball([x,y-.06,f+.042],.027)),INK,{r:.6,nl:1,cs:.4}));
 return L;
}
// ---------- arms: short gown sleeves, a hospital band on one wrist, a plaster on the other arm
const limb=(more=[])=>cut(LIMB(),[[slab(-.4,.6),GOWN,.034,{r:.8}],[slab(-.43,-.34),'#6fb4dc',.05,{r:.8,cs:.7}],...more],SKIN,{r:.7});
const arm=()=>[...limb([[slab(-.93,-.83),'#f6f2e4',.022,{r:.4,cs:.65}]]),hand('#86b88a')];
const armR=()=>[...limb([[Su(0,slab(-.74,-.66),where((x,y,z)=>.04-z)),'#e8b48a',.016,{r:.8,cs:.55}]]),hand('#86b88a')];
// ---------- legs: bare and hairy. A pink rabbit slipper on one, nothing on the other
function leg(){
 const slip=In(.012,U(.1,El([0,-.83,.13],[.2,.14,.29]),ball([0,-.79,0],.17)),Pl([0,-1,0],.94));
 return[...cut(SHIN(),[[slab(-1,-.72),'#f6f2e4',.022,{r:.9,cs:.75}]],SKIN,{r:.7}),
  ...cut(slip,[[slab(-9,-.9),'#f6f2e4',.022,{r:.9,cs:.7}]],PINK,{r:.9}),
  P(U(.03,two(s=>Tu(.03,[[s*.07,-.74,.29],[s*.17,-.61,.31],[s*.28,-.56,.27]],[.05,.07,.03]))),PINK,{r:.9,cs:.7}),
  P(U(0,two(s=>ball([s*.07,-.775,.4],.035)),ball([0,-.84,.43],.04)),INK,{r:.3,nl:1,cs:.45})];
}
const leg2=()=>[...cut(BARE(),[],SKIN,{r:.7}),...foot('#86b88a')];

// ---------- the drip stand. Its bottle is at 0, 1.5, 0 (x -.9 of him), the pole he holds .9 in front of it
const POLE=.95,OUT=-.34;
function stand(){
 const bottle=U(.04,Cy([0,1.08,0],[0,1.86,0],.32,.14),El([0,1.84,0],[.3,.17,.3]));
 const wheels=[[-.22,-.26],[.22,-.26],[OUT,POLE+.18]];
 return[P(bottle,GREEN,{r:.22,cl:.9}),
  P(U(0,[1.22,1.72].map(y=>In(.008,Of(bottle,.016),slab(y-.045,y+.045)))),GREEN2,{r:.4,cs:.75}),
  // label with a skull that has seen too much
  P(In(.008,Of(bottle,.012),mk((x,y,z)=>Math.max(Math.abs(x)-.17,Math.abs(y-1.47)-.17,.1-z),[-.3,1.2,0,.3,1.8,.4])),YEL,{r:.5,cs:.65}),
  P(U(0,El([0,1.52,.34],[.09,.08,.035]),Bx([0,1.43,.34],[.05,.035,.025],.012),Tu(0,[[-.1,1.35,.335],[.1,1.39,.34]],.018),Tu(0,[[.1,1.35,.335],[-.1,1.39,.34]],.018)),INK,{r:.6,nl:1,cs:.4}),
  P(U(0,two(s=>ball([s*.035,1.525,.378],.022))),YEL,{r:.5,nl:1,cs:.35}),
  // valve: a brass neck and a red wheel
  P(U(.02,Cy([0,1.94,0],[0,2.14,0],.085,.02),Cp([0,2.06,0],[.14,2.06,.0],.045)),STEEL,metal),
  P(U(.01,To([0,2.2,0],[0,1,0],.13,.032),Bx([0,2.19,0],[.13,.022,.022],.01),Bx([0,2.19,0],[.022,.022,.13],.01)),RED,{r:.35,cl:.5,cs:.7}),
  // the trolley under it and the pole at the front
  P(U(.03,Cy([0,.98,0],[0,1.08,0],.24,.03),Cp([0,.24,0],[0,1.0,0],.07),Cp([-.22,.18,-.26],[0,.24,0],.055),Cp([.22,.18,-.26],[0,.24,0],.055),Cp([0,.24,0],[OUT,.2,POLE+.16],.06)),IRON,metal),
  P(U(0,Cp([OUT,.22,POLE],[OUT,2.72,POLE],.05),Tu(0,[[-.2,2.64],[-.18,2.76],[0,2.72],[.18,2.76],[.2,2.64]].map(([x,y])=>[OUT+x,y,POLE]),.034)),STEEL,metal),
  P(U(0,wheels.map(([x,z])=>Cy([x-.05,.11,z],[x+.05,.11,z],.11,.03))),INK,{r:.5,cs:.75}),
  // the drip bag, nearly empty
  P(Su(.01,Bx([OUT+.2,2.36,POLE],[.13,.2,.075],.06),Bx([OUT+.2,2.56,POLE],[.03,.025,.2],.01)),'#dff1ff',{r:.12,cl:1}),
  P(In(.008,Of(Bx([OUT+.2,2.36,POLE],[.13,.2,.075],.06),.008),slab(-9,2.3)),PINK,{r:.2,cl:1,cs:.7}),
  // and the gas hose, from the valve up to his mouth
  P(Tu(.02,[[.14,2.06,0],[.34,2.12,.02],[.52,2.02,.22],[.62,1.9,.42]],.052),TUBE,{r:.4,cl:.4})];
}
ZADD('patient',{head:[head,.031,1250],body:[body,.024,1150],arm:[arm,.026,240],armR:[armR,.026,240],leg:[leg,.024,240],leg2:[leg2,.026,150],stand:[stand,.024,520,.024]});
})();
