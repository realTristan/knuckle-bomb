// Weapon pack h: wall gun, portal pipes, shrink ray, decoy balloon pump, gravity boots gun. Same toolbox as parts.js.
const PACK=(()=>{
 const{cos,sin,PI}=Math;
 const ORANGE='#ff7a1f',BRICK='#d9482b',BLUE='#2f6bff',LIME='#8ee03a',RED='#e3271c',VIOLET='#7c3df0',AQUA='#39d5ff',GLOSS={r:.15,cl:1,sk:1};
 const Z=(a,b,r,k=.03)=>Cy([0,0,a],[0,0,b],r,k);
 // one toy brick with four studs
 const brick=(x,y,z,s=1)=>U(.015,Bx([x,y,z],[.17*s,.1*s,.17*s],.025),[-1,1].flatMap(i=>[-1,1].map(j=>Cy([x+i*.08*s,y+.08*s,z+j*.08*s],[x+i*.08*s,y+.15*s,z+j*.08*s],.05*s,.015))));
 // ---- a brick layer: a fat mixer box, a square mouth, a trowel for a sight
 const wallgun=()=>[
  P(Su(.02,U(.1,Bx([0,.02,-.05],[.28,.24,.5],.1),Bx([0,.02,-.6],[.2,.2,.2],.08)),[-1,1].map(s=>Bx([s*.29,.02,-.05],[.025,.13,.34],.02))),ORANGE,PAINT),
  P(U(0,[-1,1].map(s=>Bx([s*.27,.02,-.05],[.02,.11,.32],.015))),PLUM,{r:.4,m:.4}),
  P(Su(.02,Bx([0,.02,.62],[.25,.2,.24],.05),Bx([0,.02,.85],[.16,.12,.2],.02)),'#9aa2b8',STEEL),
  P(U(.02,Su(.02,Bx([0,.02,.86],[.28,.23,.07],.03),Bx([0,.02,.9],[.17,.13,.3],.02))),YEL,PAINT),
  P(Su(.02,Bx([0,.36,-.12],[.24,.14,.3],.05),Bx([0,.5,-.12],[.19,.14,.25],.03)),YEL,PAINT),
  P(Xf(Poly([[-.14,0],[.14,0],[0,.24]],.018),[0,.27,.36],[0,0,0]),CHROME,STEEL),
  P(U(0,[-.42,-.28,-.14].map(z=>To([0,.02,z-.35],[0,0,1],.21,.03))),INK,RUB),
  P(U(0,[-1,1].flatMap(s=>[[-.4,.16],[.3,.16],[-.4,-.12],[.3,-.12]].map(q=>Sp([s*.29,q[1],q[0]],.035)))),CHROME,STEEL),
  P(Tu(.04,[[0,-.18,.2],[0,-.3,.4],[0,-.12,.6]],.05),INK,RUB),
  GRIP(-.25,-.18),GRIP(.3,-.2)];
 // the bricks waiting on top, and the pusher in the mouth
 const hopper=()=>[P(U(0,brick(-.08,.45,-.22,.85),brick(.08,.5,.02,.85)),BRICK,PAINT),P(brick(-.04,.6,-.05,.75),CREAM,PAINT)];
 const piston=()=>[P(Bx([0,.02,.82],[.15,.11,.07],.02),'#5d6378',STEEL),P(brick(0,0,.95,.8),BRICK,PAINT)];
 // ---- two tanks and one pipe
 const mouth=(c,z,r)=>[P(Su(.02,Cy([0,.04,z-.14],[0,.04,z+.1],r,.04),Cy([0,.04,z-.3],[0,.04,z+.3],r-.08,.01)),LIME,PAINT),
  P(Su(.02,Cy([0,.04,z+.06],[0,.04,z+.2],r+.06,.04),Cy([0,.04,z-.2],[0,.04,z+.4],r-.07,.01)),c,PAINT)];
 const portal=()=>[
  P(U(.08,Bx([0,.02,-.15],[.2,.2,.42],.1),Z(-.1,.4,.17)),PLUM,PAINT),
  P(Cp([-.3,.08,-.42],[-.3,.08,.12],.15),AQUA,GLOSS),P(Cp([.3,.08,-.42],[.3,.08,.12],.15),ORANGE,GLOSS),
  P(U(0,[-1,1].flatMap(s=>[-.35,.04].map(z=>To([s*.3,.08,z],[0,0,1],.155,.025)))),CHROME,STEEL),
  P(Tu(.02,[[-.3,.2,.1],[-.24,.38,.3],[-.08,.26,.5]],.045),AQUA,RUB),P(Tu(.02,[[.3,.2,.1],[.24,.38,.3],[.08,.26,.5]],.045),ORANGE,RUB),
  ...mouth(PINK,.72,.28),
  P(U(0,ring(8,a=>Sp([cos(a)*.29,.04+sin(a)*.29,.6],.032))),CHROME,STEEL),
  P(Cy([0,.18,-.3],[0,.36,-.3],.05,.02),'#9aa2b8',STEEL),
  GRIP(-.22,-.15),GRIP(.3,-.14)];
 const valve=()=>[P(U(.02,To([0,.4,-.3],[0,1,0],.15,.032),[0,1,2].map(i=>Xf(Bx([0,0,0],[.15,.018,.022],.012),[0,.4,-.3],[0,i*PI/3,0]))),RED,PAINT),P(Sp([0,.41,-.3],.055),YEL,PAINT)];
 // a pipe that stands on a wall or floor, its mouth towards +z
 const pipe=c=>()=>[
  P(Su(.03,Z(-.05,.55,.62,.05),Z(-.3,.9,.5)),LIME,GLOSS),
  P(Su(.03,Z(.48,.74,.76,.07),Z(.2,1,.52)),c,GLOSS),
  P(Su(.02,Z(-.04,.1,.75,.05),Z(-.3,.4,.5)),'#5d6378',STEEL),
  P(U(0,ring(6,a=>Sp([cos(a)*.68,sin(a)*.68,.11],.07))),YEL,PAINT),
  P(Z(-.02,.05,.52,.02),'#150c28',{r:1}),
  P(To([0,0,.14],[0,0,1],.4,.035),c,{e:1}),P(To([0,0,.09],[0,0,1],.22,.03),'#fff',{e:1})];
 // ---- a retro ray gun
 const shrinkray=()=>[
  P(U(.14,El([0,.06,-.18],[.25,.27,.42]),Cp([0,.06,.1],[0,.06,.55],.13,.08)),RED,GLOSS),
  // three swept fins with a bead on each tip
  P(U(.02,[-2.1,0,2.1].map(a=>Xf(In(.025,U(.09,Cp([0,.17,-.1],[0,.5,-.52],.1,.05),Cp([0,.17,-.46],[0,.5,-.52],.08,.05)),Bx([0,.4,-.3],[.04,.4,.4],.035)),[0,.06,0],[0,0,a]))),YEL,PAINT),
  P(U(0,[-2.1,0,2.1].map(a=>Sp([-sin(a)*.5,.06+cos(a)*.5,-.52],.075))),LIME,{r:.15,cl:1,e:.5}),
  P(El([0,.32,-.15],[.14,.13,.2]),AQUA,{r:.05,cl:1}),
  P(El([0,.3,-.15],[.07,.07,.1]),LIME,{e:1}),
  P(To([0,.28,-.15],[0,1,0],.16,.03),CHROME,STEEL),
  P(Cy([0,.06,.5],[0,.06,1],.06,.02),'#9aa2b8',STEEL),
  P(Su(.02,Cy([0,.06,.94],[0,.06,1.12],.1,.03,.24),Cy([0,.06,1.04],[0,.06,1.3],.04,.01,.22)),YEL,PAINT),
  P(Sp([0,.06,1.13],.085),LIME,{e:1}),
  P(U(0,[-1,1].map(s=>El([s*.23,.08,-.2],[.05,.1,.16]))),CREAM,PAINT),
  P(Tu(.02,[[.2,.15,-.4],[.34,.34,-.2],[.16,.38,.15],[0,.16,.4]],.028),INK,RUB),
  GRIP(-.22,-.15)];
 const rings=()=>[P(U(0,[[.6,.22],[.73,.18],[.86,.14]].map(q=>To([0,.06,q[0]],[0,0,1],q[1],.035))),CHROME,STEEL),P(U(0,[[.6,.22],[.73,.18],[.86,.14]].map(q=>Sp([0,.06+q[1],q[0]],.062))),LIME,{e:1})];
 // ---- a balloon pump with a rolled up you on the end
 const decoy=()=>[
  P(Su(.02,Cy([0,0,-.6],[0,0,.45],.22,.06),[-.4,.25].map(z=>Su(.005,Z(z-.02,z+.02,.3),Z(z-.1,z+.1,.205)))),AQUA,PAINT),
  P(U(0,[-.5,.35].map(z=>Z(z-.06,z+.06,.25))),VIOLET,PAINT),
  P(Cy([0,0,.4],[0,0,.72],.09,.02),CHROME,STEEL),
  P(Su(.02,Cy([0,0,.62],[0,0,.78],.17,.03,.13),Z(.72,1,.08)),VIOLET,PAINT),
  P(Cy([0,.18,-.05],[0,.4,-.05],.13,.04),CREAM,PAINT),P(Cy([0,.38,-.05],[0,.43,-.05],.1,.02),INK,{r:.4}),
  P(Tu(.02,[[0,.4,.02],[.03,.46,.12],[0,.4,.22],[0,.2,.3]],.022),RED,RUB),
  P(Tu(.03,[[.18,-.1,-.45],[.36,-.22,-.15],[.3,-.18,.3],[.1,-.08,.5]],.04),INK,RUB),
  GRIP(-.28,-.2),GRIP(.3,-.22)];
 const pump=()=>[P(Cy([0,0,-1.05],[0,0,-.55],.06,.01),CHROME,STEEL),P(Cp([-.2,0,-1.08],[.2,0,-1.08],.08),YEL,PAINT)];
 // the limp monke: head with ears, two arms, a knot
 const balloon=()=>[
  P(U(.04,El([0,0,.98],[.22,.22,.2]),[-1,1].map(s=>Sp([s*.23,.05,.94],.09)),[-1,1].map(s=>Cp([s*.14,-.14,.92],[s*.32,-.24,.86],.07,.085))),'#b5703a',GLOSS),
  P(U(.05,El([0,-.04,1.13],[.15,.14,.08]),[-1,1].map(s=>Sp([s*.23,.05,.99],.05))),'#f0c092',GLOSS),
  P(U(0,[-1,1].map(s=>Sp([s*.07,.04,1.19],.05))),'#fff',{r:.2,cl:1}),
  P(U(0,[-1,1].map(s=>Sp([s*.065,.035,1.235],.022))),INK,{r:.3}),
  P(Tu(.01,[[-.07,-.07,1.2],[0,-.1,1.215],[.07,-.07,1.2]],.015),INK,{r:.4}),
  P(Cp([0,0,.74],[0,0,.8],.04,.08),RED,GLOSS)];
 // the stopper on the back of the doll
 const plug=()=>[P(Su(.02,Cy([0,0,-.05],[0,0,.14],.14,.04),Cy([0,0,.08],[0,0,.3],.07,.01)),CREAM,PAINT),P(Cy([0,0,.04],[0,0,.2],.065,.02),RED,PAINT),P(To([0,0,.02],[0,0,1],.15,.03),VIOLET,PAINT)];
 // ---- a boot cannon: a magnet around the barrel and a boot in the mouth
 const boot=(z,y,s)=>[
  P(Su(.02,U(.07,Cp([0,y+.02*s,z-.08*s],[0,y+.27*s,z-.1*s],.125*s,.14*s),El([0,y-.02*s,z+.08*s],[.14*s,.13*s,.25*s])),Bx([0,y-.23*s,z],[.4,.12*s,.6],.01),Cy([0,y+.24*s,z-.1*s],[0,y+.6*s,z-.1*s],.085*s,.01)),VIOLET,GLOSS),
  P(U(.02,Bx([0,y-.125*s,z+.05*s],[.15*s,.035*s,.29*s],.03),Bx([0,y-.17*s,z-.14*s],[.13*s,.045*s,.08*s],.02)),YEL,PAINT),
  P(To([0,y+.28*s,z-.1*s],[0,1,0],.13*s,.04*s),CREAM,PAINT),
  P(U(0,[0,1,2].map(i=>Cp([-.06*s,y+(.17-.045*i)*s,z+(.04+.07*i)*s],[.06*s,y+(.17-.045*i)*s,z+(.04+.07*i)*s],.018*s))),CREAM,RUB)];
 const upgun=()=>[
  P(U(.08,Cy([0,0,-.62],[0,0,.5],.22,.07),Bx([0,0,-.55],[.18,.24,.22],.1)),'#35294f',PAINT),
  P(Su(.02,Cy([0,0,.42],[0,0,.78],.3,.05,.34),Z(.55,1.2,.25,.02)),YEL,PAINT),
  ...[-1,1].flatMap(s=>[P(Tu(.03,[[s*.18,.1,-.35],[s*.4,.16,-.1],[s*.4,.16,.45]],.09),RED,PAINT),P(Cy([s*.4,.16,.43],[s*.4,.16,.66],.095,.02),CHROME,STEEL)]),
  P(U(0,[-1,1].map(s=>Tu(.01,[[s*.4,.16,.68],[s*.3,.32,.76],[s*.38,.4,.86],[s*.24,.52,.9]],.022))),AQUA,GLOSS),
  // two fat arrows that only know one direction
  P(Cy([0,.18,.02],[0,.62,.02],.04,.01),CHROME,STEEL),
  P(U(.015,[.31,.52].map(y=>U(.03,[-1,1].map(s=>Cp([s*.17,y,.02],[0,y+.16,.02],.062,.07))))),LIME,GLOSS),
  GRIP(-.26,-.18),GRIP(.22,-.2)];
 const coil=()=>[P(U(0,[-.24,-.08,.08,.24].map(z=>To([0,0,z],[0,0,1],.245,.042))),'#d98a3a',{r:.3,m:.8}),P(U(0,ring(3,a=>Bx([cos(a)*.27,sin(a)*.27,0],[.04,.04,.3],.02))),CHROME,STEEL)];
 // what flies: a boot with little wings, going up arrows behind
 const flyer=()=>[...boot(0,0,1.25),
  P(U(.02,[-1,1].flatMap(s=>[0,1,2].map(i=>Cp([s*.16,.12,-.14],[s*(.44-.05*i),.34-.11*i,-.28-.03*i],.055,.018)))),'#fff',{cl:1,r:.3})];
 return{meshes:{wallgun,wallgun_hopper:hopper,wallgun_piston:piston,'wallgun.brick':()=>[P(brick(0,0,0,1.7),'#fff',PAINT)],
   portal,portal_valve:valve,'portal.pipe':pipe(AQUA),'portal.pipeb':pipe(ORANGE),
   shrinkray,shrinkray_rings:rings,
   decoy,decoy_pump:pump,decoy_balloon:balloon,'decoy.valve':plug,
   upgun,upgun_boot:()=>boot(.95,0,1),upgun_coil:coil,'upgun.boot':flyer},
  tris:{wallgun:3600,portal:3600,shrinkray:3400,decoy:3200,upgun:3400,'wallgun.brick':300,'portal.pipe':1500,'portal.pipeb':1500,'decoy.balloon':900,decoy_balloon:1200,upgun_boot:900,'upgun.boot':1100},
  cell:{'portal.pipe':.035,'portal.pipeb':.035},
  grips:{wallgun:{r:[0,-.36,-.31],l:[0,-.38,.24]},portal:{r:[0,-.33,-.28],l:[0,-.32,.24]},shrinkray:{r:[0,-.33,-.28],l:[.0,-.12,.38]},
   decoy:{r:[0,-.4,-.34],l:[0,-.4,.24]},upgun:{r:[0,-.38,-.32],l:[0,-.4,.16]}}};
})();
