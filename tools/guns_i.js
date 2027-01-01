// Weapon pack i: grappling monkey, swap cannon, magnet mine, remote duck, trampoline launcher. Same toolbox as parts.js.
const PACK=(()=>{
 const{cos,sin,PI}=Math;
 const RED='#e3271c',BLUE='#2f6df6',FUR='#8a5230',SKIN='#f2c48a',DUCK='#ffd21f',BEAK='#ff8a1e',GLOSS={r:.15,cl:1,sk:1};
 const move=(parts,to,s=1)=>parts.map(p=>({...p,f:Xf(p.f,to,[0,0,0],s)}));
 // ---- a real monke, small: the same sculpt as the players, feet near y -.5, looking along +z
 // lk:0 because locked pupils would eat the whole triangle budget of something this small
 const small=(parts,to,s)=>parts.map(p=>({...p,f:Xf(p.f,to,[0,0,0],s),o:p.o.cf?{...p.o,cf:(x,y,z)=>p.o.cf((x-to[0])/s,(y-to[1])/s,(z-to[2])/s)}:{...p.o,lk:0}}));
 const stub=[.1,.14,.18,.21,.23,.25].map(z=>[0,.9,-z]);
 const monke=(pose={})=>small(monkeParts({c:RED,hat:'goggles',mouth:.9,tail:stub,...pose}),[0,-.5,0],.3);
 const tail=()=>[
  P(Tu(.02,[[0,-.23,-.06],[.03,-.28,-.4],[.14,-.05,-.62],[.16,.22,-.56],[.1,.3,-.4]],.055),FUR,{r:.7}),
  P(U(.02,Cp([.1,.3,-.4],[.1,.36,-.24],.045),[-1,0,1].map(i=>Tu(.02,[[.1,.36,-.24],[.1+i*.11,.47,-.17],[.1+i*.17,.4,-.04]],.032))),CHROME,STEEL)];
 // held: on a coil of rope, ready to be thrown
 const pal_m=()=>move(monke({hands:[[-1.25,2.05,.5],[1,1.85,1]],hs:['open','fist']}),[0,.24,.5]);
 const monkey=()=>[
  P(U(.02,[0,1,2].map(i=>To([0,-.18+i*.07,.5],[0,1,0],.26-i*.02,.045))),'#c99a5a',{r:.9}),
  P(Tu(.02,[[.24,-.1,.5],[.36,.05,.66],[.3,.22,.78]],.035),'#c99a5a',{r:.9}),
  P(U(.02,Cp([.3,.22,.78],[.3,.34,.8],.05),[-1,0,1].map(i=>Tu(.02,[[.3,.34,.8],[.3+i*.11,.46,.83],[.3+i*.18,.38,.86]],.032))),CHROME,STEEL),
  GRIP(.5,-.08)];
 const runner=()=>move([...monke({hands:[[-.9,1.35,1.05],[.9,1.7,1]],hs:['open','open'],feet:[[-.5,.2,-.35],[.48,.42,-.55]],mouth:1.15}),...tail()],[0,.5,0]);
 // what it took: a crate, with a banana for the road
 const loot=()=>[...small(PROPS.crate[0](),[0,-.21,0],.28),...bananaParts().map(q=>({...q,f:Xf(q.f,[0,.27,0],[0,.4,0],.3)}))];
 // ---- swap cannon: a fork with two balls going round each other
 const swapper=()=>[
  P(Su(.03,U(.1,Bx([0,.12,-.25],[.25,.26,.48],.13),Cy([0,.14,.1],[0,.14,.6],.2,.05),El([0,.14,-.75],[.2,.22,.17])),[-1,1].map(s=>Bx([s*.27,.12,-.25],[.03,.07,.28],.02))),MINT,PAINT),
  P(In(.02,Of(Bx([0,.12,-.25],[.25,.26,.48],.13),.02),Bx([0,.12,-.2],[.6,.6,.09],.02)),CREAM,PAINT),
  P(U(.03,To([0,.14,.62],[0,0,1],.22,.06),[-1,1].map(s=>Tu(.04,[[s*.22,.14,.6],[s*.48,.14,.95],[s*.46,.14,1.4],[s*.26,.14,1.62]],[.08,.065,.055,.03]))),PLUM,{r:.35,m:.5}),
  P(U(.02,[-1,1].map(s=>Sp([s*.26,.14,1.62],.075))),YEL,{e:1}),
  P(Cy([0,.14,.5],[0,.14,.86],.085,.02),CHROME,STEEL),
  // two arrows chasing each other on top
  P(U(.02,Tu(.02,[[-.16,.44,-.5],[-.06,.56,-.32],[.08,.56,-.12],[.15,.46,.02]],.035),Cy([.15,.47,.01],[.2,.37,.12],.09,.01,.005)),BEAK,PAINT),
  P(U(.02,Tu(.02,[[.16,.42,.1],[.06,.6,-.06],[-.08,.62,-.3],[-.15,.52,-.46]],.03),Cy([-.15,.52,-.45],[-.2,.41,-.56],.085,.01,.005)),'#39d5ff',PAINT),
  bolts([[.24,.28,-.5],[-.24,.28,-.5],[.24,-.05,-.5],[-.24,-.05,-.5]],.035),
  GRIP(-.42,-.12)];
 // the two who are about to change places
 const head=(c,at,s)=>monkeParts({c,hat:'helmet',mouth:.9,tail:stub}).filter(p=>p.f.b[4]>1.6&&!['glove','shoe','vest'].includes(p.o.tag))
  .map(p=>({...p,o:{...p.o,lk:0},f:Xf(Xf(In(.03,p.f,Pl([0,-1,0],-1.4)),[0,-2.16,-.1]),at,[0,-1.9,0],s)}));
 const orbs=(z,y,s,gap)=>[...head(RED,[gap,y,z],s),...head(BLUE,[-gap,y,z],s)];
 const rotor=()=>orbs(1.14,.14,.17,.2);
 const bolt=()=>[...orbs(0,0,.2,.24),P(Tu(.02,[[-.24,-.14,0],[-.08,.02,.06],[.08,-.22,-.06],[.24,-.1,0]],.032),'#fff6a0',{e:1})];
 // ---- magnet mine: a fat puck with a horseshoe magnet on its back. Flat side down at y = 0
 const puck=()=>[
  P(Su(.04,Cy([0,.04,0],[0,.24,0],.56,.09),Cy([0,.18,0],[0,.34,0],.36,.08)),'#4a2f7a',{r:.3,cl:.8,sk:1}),
  P(To([0,.15,0],[0,1,0],.56,.055),'#ffcb1f',PAINT),
  P(Tu(.04,[[-.24,.34,-.22],[-.25,.4,.08],[-.15,.44,.24],[0,.45,.28],[.15,.44,.24],[.25,.4,.08],[.24,.34,-.22]],.095),RED,GLOSS),
  P(U(0,[-1,1].map(s=>Cp([s*.238,.335,-.25],[s*.235,.325,-.38],.098))),CHROME,STEEL),
  bolts([0,1,2,3,4,5].map(i=>[cos(i*PI/3+.5)*.45,.25,sin(i*PI/3+.5)*.45]),.045),
  P(U(0,[0,1,2].map(i=>Cp([cos(i*2.1+1)*.5,.08,sin(i*2.1+1)*.5],[cos(i*2.1+1)*.68,.02,sin(i*2.1+1)*.68],.05,.015))),PLUM,{r:.4,m:.4}),
  P(U(0,[-.11,.11].map(x=>Sp([x,.24,.34],.07))),'#fff',{cl:1}),
  P(U(0,[-.1,.1].map(x=>Sp([x,.235,.405],.032))),INK,{r:.2})];
 const lamp=(y,z)=>[P(Sp([0,y,z],.1),'#ff4f5a',{e:1}),P(To([0,y-.06,z],[0,1,0],.09,.025),CHROME,STEEL)];
 const magnetmine=()=>[
  P(Su(.03,Cy([0,-.24,.5],[0,-.16,.5],.4,.03),Bx([0,-.28,.34],[.13,.07,.22],.05)),PLUM,{r:.4,m:.4}),
  P(U(.02,[-1,1].map(s=>Tu(.04,[[s*.36,-.2,.5],[s*.54,-.14,.5],[s*.52,.02,.5]],[.06,.055,.04]))),CHROME,STEEL),
  GRIP(.3,-.3)];
 const magPuck=()=>move(puck(),[0,-.15,.5]);
 const magLamp=()=>lamp(.24,.5);
 const mine=()=>[...puck(),...lamp(.4,-.04)];
 // ---- a bath duck with dynamite on its back, sitting on y = 0, beak along +z
 const bird=()=>[
  P(Su(.08,El([0,.3,-.05],[.36,.3,.46]),Cp([0,.38,-.38],[0,.62,-.58],.17,.04),Sp([0,.72,.24],.25),Cp([0,.4,.16],[0,.62,.24],.17)),DUCK,{r:.25,cl:.7,sk:1}),
  P(U(.05,[-1,1].map(s=>Xf(El([0,0,0],[.07,.16,.27]),[s*.34,.36,-.1],[.35,s*.12,0]))),'#ffc21a',{r:.3,cl:.6}),
  P(U(.04,El([0,.68,.5],[.15,.055,.13]),El([0,.61,.46],[.11,.035,.1])),BEAK,GLOSS),
  P(U(0,[-1,1].map(s=>Sp([s*.11,.8,.44],.065))),'#fff',{cl:1}),
  P(U(0,[-1,1].map(s=>Sp([s*.11,.8,.5],.032))),INK,{r:.2}),
  P(U(.01,[-.11,0,.11].map(x=>Cp([x,.62,-.28],[x,.62,.04],.055))),RED,PAINT),
  P(U(0,[-.22,-.02].map(z=>Bx([0,.63,z],[.19,.055,.028],.015))),PLUM,RUB),
  P(Tu(.02,[[0,.64,-.28],[.04,.76,-.34],[.14,.8,-.3]],.018),'#c99a5a',{r:.9}),
  P(Sp([.15,.81,-.3],.045),'#ffe27a',{e:1})];
 // the remote that drives it: sticks, a dial and a long aerial
 const duck=()=>[
  P(Su(.04,Bx([0,.02,.3],[.56,.13,.3],.11),[-1,1].map(s=>Cp([s*.48,0,.24],[s*.54,-.14,-.02],.13,.1))),BLUE,PAINT),
  P(Bx([0,.15,.3],[.42,.02,.21],.015),CREAM,PAINT),
  P(U(0,[-1,1].map(s=>To([s*.27,.18,.24],[0,1,0],.1,.028))),PLUM,RUB),
  P(U(0,[[-.07,.18,.16],[.07,.18,.16]].map(p=>Sp(p,.04))),RED,GLOSS),
  P(U(.02,Cp([.42,.14,.5],[.6,.6,.72],.026),Cp([.42,.1,.5],[.44,.2,.52],.06)),CHROME,STEEL),
  P(Sp([.62,.65,.745],.075),RED,GLOSS),
  bolts([[-.46,.15,.48],[.46,.15,.12],[-.46,.15,.12]],.03)];
 const sticks=()=>[-1,1].flatMap(s=>[P(Cp([s*.27,.17,.24],[s*.27,.33,.24],.028),CHROME,STEEL),P(Sp([s*.27,.36,.24],.07),s<0?RED:YEL,GLOSS)]);
 const pal=()=>move(bird(),[0,.15,.44],.55);
 // ---- trampoline launcher: a fat pipe with a folded pad in its mouth
 const trampo=()=>[
  P(Su(.02,Cy([0,.18,-1.05],[0,.18,.95],.33,.06),Cy([0,.18,-1.25],[0,.18,-.85],.38,.06)),'#ff6a1e',GLOSS),
  P(U(.03,Su(.02,Cy([0,.18,.8],[0,.18,1.25],.36,.04,.52),Cy([0,.18,1.05],[0,.18,1.4],.34,.01,.5)),To([0,.18,-.7],[0,0,1],.34,.06),To([0,.18,.35],[0,0,1],.34,.06)),BLUE,PAINT),
  P(U(0,[-.35,-.12,.11].map(z=>To([0,.18,z],[0,0,1],.34,.035))),CHROME,STEEL),
  P(U(.04,Bx([0,.58,-.15],[.09,.09,.28],.05),Bx([0,-.18,-.5],[.18,.09,.26],.08)),PLUM,RUB),
  P(U(.02,To([0,.72,.1],[0,0,1],.09,.03),Cy([.34,.18,-.3],[.5,.18,-.3],.13,.03),Cp([.5,.18,-.3],[.6,.32,-.3],.035)),YEL,PAINT),
  bolts([[.32,.35,-.9],[-.32,.35,-.9],[.32,.01,-.9],[-.32,.01,-.9]],.045),
  GRIP(-.4,-.18),GRIP(.45,-.18)];
 const folded=()=>[
  P(To([0,.18,1.38],[0,0,1],.42,.08),BLUE,PAINT),
  P(Cy([0,.18,1.34],[0,.18,1.42],.38,.02),INK,RUB),
  P(U(0,ring(8,a=>Cp([cos(a)*.4,.18+sin(a)*.4,1.42],[cos(a)*.27,.18+sin(a)*.27,1.45],.028))),CHROME,STEEL),
  P(U(0,[To([0,.18,1.44],[0,0,1],.16,.035),Sp([0,.18,1.43],.06)]),YEL,PAINT)];
 // the pad on the ground, and its mat apart so that it can dip
 const pad=()=>[
  P(To([0,.46,0],[0,1,0],1.3,.16),BLUE,GLOSS),
  P(U(0,ring(8,a=>To([cos(a)*1.3,.46,sin(a)*1.3],[-sin(a),0,cos(a)],.17,.035))),YEL,PAINT),
  P(U(.03,ring(6,a=>U(.04,Cp([cos(a)*1.3,.42,sin(a)*1.3],[cos(a)*1.48,.06,sin(a)*1.48],.08),Sp([cos(a)*1.48,.07,sin(a)*1.48],.11)))),CHROME,STEEL),
  P(U(0,ring(14,a=>Tu(.01,[[cos(a)*1.16,.46,sin(a)*1.16],[cos(a+.06)*1.06,.52,sin(a+.06)*1.06],[cos(a-.04)*.98,.44,sin(a-.04)*.98],[cos(a)*.9,.46,sin(a)*.9]],.028))),CHROME,STEEL)];
 const mat=()=>[
  P(Cy([0,.43,0],[0,.5,0],.94,.025),'#241a3e',{r:.8}),
  P(To([0,.5,0],[0,1,0],.7,.04),RED,PAINT),
  P(U(0,[0,1,2,3,4].map(i=>Cp([0,.505,0],[sin(i*PI*.4)*.42,.505,cos(i*PI*.4)*.42],.1,.02))),YEL,PAINT)];
 return{meshes:{monkey,monkey_pal:pal_m,monkey_tail:()=>move(tail(),[0,.24,.5]),'monkey.run':runner,'monkey.loot':loot,swapper,swapper_rotor:rotor,'swapper.bolt':bolt,
   magnetmine,magnetmine_puck:magPuck,magnetmine_lamp:magLamp,'magnetmine.mine':mine,duck,duck_stick:sticks,duck_pal:pal,'duck.bird':bird,trampo,trampo_pad:folded,'trampo.pad':pad,'trampo.mat':mat},
  tris:{monkey:1400,monkey_pal:4200,monkey_tail:600,'monkey.run':4200,'monkey.loot':1600,swapper:3400,swapper_rotor:3000,'swapper.bolt':2600,magnetmine:1200,magnetmine_puck:2800,magnetmine_lamp:200,'magnetmine.mine':2200,
   duck:2800,duck_stick:400,duck_pal:900,'duck.bird':2200,trampo:3400,trampo_pad:900,'trampo.pad':2200,'trampo.mat':600},
  cell:{'trampo.pad':.03,monkey_pal:.009,'monkey.run':.01,'monkey.loot':.009,swapper_rotor:.008,'swapper.bolt':.009},
  grips:{monkey:{r:[0,-.3,.44],l:[-.46,.1,.6]},swapper:{r:[0,-.32,-.5],l:[-.3,-.05,.3]},magnetmine:{r:[0,-.5,.25],l:[-.6,-.1,.5]},duck:{r:[.52,-.14,.08],l:[-.52,-.14,.08]},trampo:{r:[0,-.4,-.46],l:[0,-.4,.38]}}};
})();
