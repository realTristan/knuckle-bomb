// What splash bay, the island, the snow, the temple, the forest, the city and the junkyard of Last Stop build out of
// blocks and mean as a thing: these hang on the blocks (src/maps/herd.ts, dev/plain/blocks.txt). Front is +z.
// Careful: a piece must hide its blocks. A rounded box that is e fatter than a block on every side still holds all of
// the block while its corners are rounder than no more than 3*e.
const PI=Math.PI,{sin,cos,max,min,abs,hypot,floor}=Math,two=f=>[-1,1].map(f);
const NIGHT='#1c1230',IRON='#514868',STEEL_='#aab4cc',WHITE='#fffaf0',CREAM_='#fff0d8',GOLD='#ffb91f',YEL_='#ffd23f',RED='#e0414f',PINK_='#ff6f9e',
 TEAL_='#2fa59a',RUST='#b5653f',ORANGE='#f08a2c',WOODEN='#9a5a38',DARKWOOD='#6e3c24',STONE='#b9ac8c',DARKSTONE='#8a8264',GLASSY='#34405e',JADE='#2fb58f',SAND='#e9c580',FUR='#7c4a30',IVORY='#fff6e6',COAL='#2a2040';
const B=(x0,y0,z0,x1,y1,z1,r=.12)=>Bx([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],r);
const eye=(x,y,z,r,d=1,look=0)=>[P(Sp([x,y,z],r),WHITE,{cl:1,cs:.8}),P(Sp([x+look*r*.3,y-r*.08,z+d*r*.72],r*.5),NIGHT,{nl:1,cs:.6})];

// ---------- ships. A bulwark one metre long over a rail block, a little outwards of it is +z
const bulwark=()=>[
 P(B(-.54,.9,-.6,.54,1.18,.6,.13),GOLD,{m:1}),
];
// the bow: a curling stem with a grinning sea beast on it. Origin where the deck meets the tip, +z forward
const figurehead=()=>[
 P(Tu(.1,[[0,-3.2,.05],[0,-1.6,.55],[0,-.2,.9],[0,.6,1.35]],[.25,.34,.4,.42]),DARKWOOD,{cl:.3}),
 P(U(.25,El([0,.85,1.75],[.62,.6,.8]),El([0,.62,2.35],[.46,.36,.5])),TEAL_,{cl:.6}),
 P(U(0,two(s=>Cp([s*.38,1.3,1.5],[s*.72,1.85,1.15],.16,.03))),GOLD,{m:1}),
 two(s=>eye(s*.36,1.18,2.24,.24,1,-s*.4)),
 P(B(-.34,.38,2.4,.34,.56,2.86,.08),NIGHT,{nl:1}),
 P(U(0,[-.2,0,.2].map(x=>Cp([x,.56,2.8],[x,.42,2.86],.08,.02))),WHITE,{cs:.6}),
 P(U(0,two(s=>Sp([s*.16,.9,2.8],.09))),NIGHT,{nl:1,cs:.6}),
];
// a window of the captain: arched, glowing, with a lantern over it. Origin under its sill on the wall, +z out
const sterngallery=()=>[
 P(B(-.9,-.26,-.02,.9,0,.4,.1),GOLD,{m:1}),
 P(U(0,B(-.68,0,-.02,.68,.95,.16,.08),Cy([0,.95,-.02],[0,.95,.16],.68,.06)),GOLD,{m:1}),
 P(U(0,B(-.48,.1,0,.48,.95,.22,.05),Cy([0,.95,0],[0,.95,.22],.48,.04)),'#ffd66b',{e:1}),
 P(U(0,B(-.05,.08,.14,.05,1.4,.26,.02),B(-.5,.66,.14,.5,.76,.26,.02)),DARKWOOD,{nl:1}),
 P(El([0,1.9,.3],[.2,.26,.2]),'#ffe27a',{e:1}),P(Cy([0,2.1,.3],[0,2.3,.3],.22,.04,.05),IRON,{m:1}),P(Cp([0,2.2,0],[0,2.25,.3],.05),IRON,{m:1}),
];
// a gun looking out of the side: origin on the hull, +z out
const cannon=()=>[
 P(To([0,0,.05],[0,0,1],.46,.12),DARKWOOD,{cl:.3}),
 P(Su(.02,U(.05,Cy([0,0,-.1],[0,0,.8],.27,.05,.23),To([0,0,.74],[0,0,1],.24,.07),To([0,0,.25],[0,0,1],.27,.05)),Cy([0,0,.4],[0,0,1.2],.14,.02)),COAL,{m:1}),
];
const porthole=()=>[
 P(To([0,0,.05],[0,0,1],.34,.09),GOLD,{m:1}),
 P(El([0,0,0],[.32,.32,.1]),'#6fd8ff',{cl:1,m:1}),
 P(Sp([-.1,.1,.1],.07),WHITE,{e:1,nl:1}),
];
// a big eye for a bow, on the hull, +z out
const bigeye=()=>[
 P(El([0,0,.04],[.72,.8,.2]),WHITE,{cl:.8}),P(El([.1,-.06,.22],[.34,.38,.14]),NIGHT,{nl:1}),P(Sp([.2,.1,.36],.1),WHITE,{e:1,nl:1}),
 P(Tu(.04,[[-.8,.7,.1],[-.1,1.02,.2],[.75,.82,.1]],.13),NIGHT,{cl:.3}),
];
const fender=()=>[P(To([0,0,.14],[0,0,1],.42,.18),COAL,{cl:.2}),P(Tu(.01,[[0,.4,.14],[0,1.25,.05]],.05),CREAM_,{nl:1})];
// the rounded edge of a roof, one metre, its back on the side of the blocks, its top a little over theirs
const rooflip=()=>[P(B(-.52,-.3,-.16,.52,.1,.2,.14),WHITE,{sk:1,cl:.5})];
// the chimney over a block of 2 x 2 x 2, origin at its foot
const funnel=()=>[
 P(Cy([0,0,0],[0,2.1,0],1.52,.22,1.44),RED,{cl:.5}),
 P(Cy([0,.9,0],[0,1.35,0],1.58,.08),CREAM_,{cl:.5}),
 P(Su(.04,Cy([0,2,0],[0,2.6,0],1.58,.16),Cy([0,2.2,0],[0,3,0],1.1,.05)),COAL,{m:1}),
 two(s=>eye(s*.46,1.7,1.4,.26,1,-s*.5)),
];
// the bowsprit: over a row of 6 blocks along +z, origin at the foot of its first
const sprit=()=>[
 P(B(-.6,-.08,-.1,.6,1.08,6.05,.3),WOODEN,{cl:.3}),
 P(Cp([0,.5,5.8],[0,1.1,7.6],.42,.12),WOODEN,{cl:.3}),
 P(U(0,[.4,2.4,4.4].map(z=>B(-.66,-.14,z,.66,1.14,z+.3,.3))),GOLD,{m:1}),
];
// ---------- the yellow submarine: over its tower of 3 x 2 x 3, origin at the middle of its foot
const subtower=()=>[
 P(B(-1.62,-.1,-1.62,1.62,2.08,1.62,.3),YEL_,{cl:.6,cf:(x,y)=>y>1.05?ORANGE:YEL_}),
 P(To([0,2.08,0],[0,1,0],1.25,.14),STEEL_,{m:1}),
 two(s=>[P(Xf(To([0,0,0],[0,0,1],.4,.09),[s*1.62,1,0],[0,PI/2,0]),GOLD,{m:1}),P(El([s*1.62,1,0],[.08,.38,.38]),'#6fd8ff',{cl:1,m:1})]),
];
// the periscope: over 2 blocks up and 1 forward at the top
const periscope=()=>[
 P(B(-.6,-.1,-.6,.6,2.05,.6,.3),STEEL_,{m:1}),
 P(B(-.62,.92,-.6,.62,2.1,1.6,.32),IRON,{m:1}),
 P(To([0,1.5,1.62],[0,0,1],.34,.1),GOLD,{m:1}),
 eye(0,1.5,1.56,.3,1,.4),
];
const propeller=()=>[
 P(Cp([0,0,0],[0,0,-.9],.5,.28),RUST,{m:1}),
 P(Sp([0,0,-1.05],.3),GOLD,{m:1}),
 [0,1,2].map(i=>P(Xf(El([0,.72,0],[.34,.72,.09]),[0,0,-.72],[0,.45,i*2.094]),GOLD,{m:1})),
];
// ---------- the sandcastle: a round tower over a column of 2 blocks, and the roof of the upper one
const turretfoot=()=>[P(Di(Cy([0,0,0],[0,2.05,0],.86,.2,.76),(x,y,z)=>.025*sin(y*11)+.012*sin(x*23)*sin(z*19),.05),SAND),P(B(-.18,0,.66,.18,.6,.9,.16),DARKWOOD,{nl:1})];
const turrettop=()=>[
 P(Di(Cy([0,0,0],[0,2.05,0],.78,.18),(x,y,z)=>.012*sin(x*23)*sin(z*19)*sin(y*17),.04),SAND),
 P(U(0,[0,1,2,3,4,5].map(i=>B(cos(i*1.047)*.62-.22,1.9,sin(i*1.047)*.62-.22,cos(i*1.047)*.62+.22,2.35,sin(i*1.047)*.62+.22,.1))),'#f2d797'),
 P(Cy([0,2.1,0],[0,3.2,0],.6,.06,.02),'#dcb36c'),
 P(Cp([0,3.1,0],[0,3.9,0],.05),DARKWOOD,{nl:1}),P(Poly([[0,3.9],[.75,3.65],[0,3.38]],.05,.02),PINK_),
 P(Sp([0,1.2,.74],.16),COAL,{nl:1}),
];
// one face of the keep: 3 wide and 3 high, on the side of the blocks, +z out
const keepface=()=>[
 P(Di(B(-1.55,-.1,-.3,1.55,2.08,.16,.18),(x,y,z)=>.02*sin(y*13+sin(x*4))+.01*sin(x*29)*sin(y*31),.04),SAND),
 two(s=>eye(s*.5,1.5,.14,.22,1,-s*.4)),
 P(In(.01,El([0,.62,.14],[.55,.42,.14]),Pl([0,1,0],.75)),COAL,{nl:1}),
 P(U(0,two(s=>B(s*.2-.13,.58,.2,s*.2+.13,.76,.3,.04))),WHITE),
 P(Sp([1.15,.25,.22],.18),PINK_),P(Sp([-1.2,.18,.2],.13),'#8fd8ff'),
];
const merlon=()=>[P(Di(B(-.58,-.06,-.58,.58,1.04,.58,.28),(x,y,z)=>.012*sin(x*23)*sin(z*19)*sin(y*17),.03),'#f2d797')];
// ---------- the mammoth. Its trunk over 4 blocks up and one more to the front (-x) at the bottom
const trunk=()=>[
 P(Di(Tu(.2,[[.1,4.1,0],[0,2.6,0],[0,1.1,0],[0,-.45,0],[-1,-.5,0],[-1.7,.1,0]],[.9,.8,.78,.78,.76,.34]),(x,y,z)=>.03*sin(y*13),.05),FUR,{cl:.2}),
];
// a tusk over 3 blocks along -x and the one up at its end, origin at the root
const tusk=()=>[P(Tu(.15,[[.4,.5,0],[-1,.28,0],[-2.3,.45,0],[-2.75,1.35,0],[-2.45,2.55,0]],[.8,.78,.76,.66,.1]),IVORY,{cl:.8})];
// eyes that cover a block each, 2 apart, looking to -x
const mamface=()=>[
 two(s=>[P(Sp([0,0,s],.9),WHITE,{cl:1}),P(Sp([-.72,-.08,s*.92],.38),NIGHT,{nl:1}),P(Sp([-1.02,.1,s*.84],.1),WHITE,{e:1,nl:1}),P(Tu(.05,[[-.6,.95,s*.35],[-.75,.78,s*1.1],[-.45,.45,s*1.75]],.22),'#5a3422')]),
];
const mamear=()=>[P(B(-1.1,-1.6,-.62,1.1,1.6,.62,.3),FUR,{cl:.2}),P(El([-.1,-.1,.62],[.7,1.1,.14]),'#c98a7a'),P(El([-.1,-.1,-.62],[.7,1.1,.14]),'#c98a7a')];
// a fringe of fur under the belly, one metre along x, hanging from y=0
const fringe=()=>[P(U(.08,[-.34,0,.34].map((x,i)=>Cp([x,.5,0],[x+(i-1)*.05,-.55-.2*(i%2),.12],.24,.03))),'#6a3c28',{cl:.2})];
const tuft=()=>[P(U(.1,[-.7,0,.7].map((x,i)=>Cp([x*.5,0,0],[x,.9+.35*(i==1),0],.3,.04))),'#6a3c28',{cl:.2})];
// ---------- cable car cabins. A fat post over 5 blocks up
const cabpost=()=>[P(B(-.62,-.08,-.62,.62,5.08,.62,.3),WHITE,{sk:1,cl:.6}),P(U(0,[.25,4.65].map(y=>B(-.68,y,-.68,.68,y+.22,.68,.1))),STEEL_,{m:1})];
// a quarter of the roof over 2.5 x 2.5, its outer corner at +x +z, origin in the middle of the whole roof
const cabroof=()=>{const q=B(0,-.08,0,2.62,1.08,2.62,.3);return[
 P(q,WHITE,{sk:1,cl:.6}),
 P(In(.05,El([0,.85,0],[2.35,.75,2.35]),B(0,.9,0,3,2,3,.02)),CREAM_,{cl:.4}),
]};
const cabsill=()=>[P(B(-.62,-.06,-.6,.62,1.08,.6,.28),WHITE,{cl:.5}),P(B(-.66,.86,-.64,.66,1.12,.64,.12),STEEL_,{m:1})];
const cabfloor=()=>[P(B(-2.62,-.14,-2.62,2.62,.35,2.62,.18),IRON,{m:1}),P(B(-2.68,.3,-2.68,2.68,.52,2.68,.1),STEEL_,{m:1})];
const hanger=()=>[P(B(-.6,-.08,-.6,.6,2.05,.6,.3),COAL,{m:1}),P(U(0,[.3,1.5].map(y=>B(-.66,y,-.66,.66,y+.22,.66,.1))),GOLD,{m:1})];
// ---------- the snowman. Coal eyes and a grin on a head of radius 3, origin at its middle
const snowface=()=>[
 two(s=>[P(Sp([s*1.05,1.0,2.72],.55),COAL,{cl:1}),P(Sp([s*.88,1.18,3.18],.14),WHITE,{e:1,nl:1}),P(Tu(.04,[[s*.4,1.9,2.6],[s*1.6,2.15,2.2]],.16),COAL)]),
 P(U(0,[-1.75,-1.2,-.62,0,.62,1.2,1.75].map(x=>Sp([x,-1.3+x*x*.2,2.78-x*x*.11],.25))),COAL,{cl:1}),
];
// the carrot over 3 blocks forward, origin at the back of the first
const carrot=()=>[P(Di(Tu(.1,[[0,.5,-.4],[0,.5,1.4],[0,.52,3.0],[0,.62,4.5]],[.9,.82,.72,.06]),(x,y,z)=>.04*max(0,sin(z*7))**8,.06),ORANGE,{cl:.4})];
const coalbutton=()=>[P(Sp([0,0,0],.7),COAL,{cl:1}),P(Sp([-.18,.22,.6],.12),WHITE,{e:1,nl:1})];
// a twig arm over 6 blocks along +x, origin at the foot of the first. hand: it holds up 4 more at the end
const armbeam=()=>B(-.1,-.1,-.6,6.1,1.08,.6,.32);
const twigarm=()=>[P(Di(U(.15,armbeam(),Cp([2.4,.9,0],[3.3,2.1,0],.28,.07),Cp([6,.5,0],[7,.9,0],.34,.08),Cp([6,.5,0],[6.9,-.2,0],.3,.08),Cp([6,.5,0],[6.7,.5,.8],.28,.07)),(x,y,z)=>.03*sin(x*9)*sin(y*8+z*7),.05),WOODEN,{cl:.15})];
const twigup=()=>[P(Di(U(.2,B(-.6,-.1,-.6,.6,4.05,.6,.32),Cp([0,3.8,0],[-.9,4.9,0],.3,.07),Cp([0,3.8,0],[.9,4.8,0],.3,.07),Cp([0,3.8,0],[0,5.3,0],.32,.08)),(x,y,z)=>.03*sin(y*9)*sin(x*8+z*7),.05),WOODEN,{cl:.15})];
// ---------- the stone head. Its brow over 12 blocks in a row of 2, origin at its foot in the middle, +z out
const hbrow=()=>[P(Di(U(.5,Tu(.2,[[-5.6,1.0,.2],[-3.4,1.5,.65],[-.6,.9,.6]],[.85,1.0,.85]),Tu(.2,[[5.6,1.0,.2],[3.4,1.5,.65],[.6,.9,.6]],[.85,1.0,.85]),B(-6.05,-.05,-.6,6.05,2.05,.1,.25)),(x,y,z)=>.04*sin(x*3)*sin(y*5),.08),STONE,{cl:.2})];
// an eye socket of 3 x 3, the gold eye in it. Origin in the middle of the front of the blocks behind
const heye=()=>[
 P(Su(.08,To([0,0,.75],[0,0,1],1.55,.48),B(-9,1.6,-9,9,9,9,.01)),STONE),
 P(B(-1.55,-1.55,-.1,1.55,1.55,1.05,.25),COAL,{nl:1}),
 P(Sp([0,0,.95],.72),'#ffb02e',{e:1}),P(El([0,0,1.62],[.2,.52,.16]),NIGHT,{e:1,nl:1}),P(Sp([-.24,.28,1.55],.14),WHITE,{e:1,nl:1}),
];
// the nose over 2 x 5, origin at its foot
const hnose=()=>[P(Di(U(.4,Tu(.2,[[0,4.5,.5],[0,2,1.7]],[.9,1.0]),B(-1.08,-.08,-.1,1.08,3.08,2.08,.3),B(-1.08,2.9,-.1,1.08,5.08,1.08,.3)),(x,y,z)=>.03*sin(y*4)*sin(x*5),.06),STONE,{cl:.2}),
 P(U(0,two(s=>El([s*.56,.75,2.08],[.3,.4,.16]))),COAL,{nl:1})];
const htooth=()=>[P(B(-.62,-.08,-.6,.62,1.08,.62,.3),IVORY,{cl:.6}),P(Cp([0,.1,.28],[0,-1.1,.28],.46,.08),IVORY,{cl:.6})];
// the lips above and under the mouth, 8 long
const hlip=()=>[P(Tu(.15,[[-4.2,-.35,.1],[-2.2,.25,.6],[0,.05,.75],[2.2,.25,.6],[4.2,-.35,.1]],[.4,.55,.5,.55,.4]),'#a8946c',{cl:.2})];
// an ear of 2 x 6 x 3 with a gold plug in it, origin at the foot in the middle, +x out
const hear=()=>[
 P(Di(B(-1.08,0,-1.58,1.1,6.08,1.58,.32),(x,y,z)=>.04*sin(y*3)*sin(z*4),.06),STONE),
 P(To([1.15,4,0],[1,0,0],.85,.28),DARKSTONE),
 P(To([1.2,1.5,0],[1,0,0],.82,.3),GOLD,{m:1}),P(El([1.15,1.5,0],[.3,.55,.55]),JADE,{cl:1}),
];
// a plume of the crown over 2 x 2 x 2 blocks, origin at its foot. tall: the middle one
const plume=(h,c)=>()=>[
 P(U(.1,B(-1.08,0,-1.08,1.08,h-.4,1.08,.3),El([0,h-.35,0],[1.15,.75,.95])),c,{cl:.5}),
 P(U(0,[.4,h*.55].map(y=>B(-1.15,y,-1.15,1.15,y+.3,1.15,.14))),GOLD,{m:1}),
 P(Sp([0,h-.6,1.05],.34),IVORY,{cl:1}),
];
// ---------- the stone serpent: details for a head 6 wide that looks to +z
const seye=()=>[P(Sp([0,0,0],.95),STONE),P(Sp([0,.05,.32],.78),'#ffd23f',{cl:1}),P(El([0,.05,1.05],[.18,.56,.14]),NIGHT,{e:1,nl:1}),P(Sp([-.24,.34,.98],.13),WHITE,{e:1,nl:1}),
 P(Tu(.1,[[-1.1,.75,.2],[0,1.15,.6],[1.1,.75,.2]],.28),'#1f7a62',{cl:.3})];
const stongue=()=>[P(U(.15,B(-1.1,-.06,-.1,1.1,.9,5.05,.3),Cp([-.4,.4,4.8],[-1.2,.4,6.8],.4,.1),Cp([.4,.4,4.8],[1.2,.4,6.8],.4,.1)),RED,{cl:.6}),P(Tu(.01,[[0,.93,.4],[0,.93,4.6]],.07),'#a3243a',{nl:1})];
const sfang=()=>[P(Cp([0,.5,0],[0,-.85,.1],.58,.08),IVORY,{cl:.8}),P(B(-.6,-.05,-.6,.6,1.05,.6,.3),IVORY,{cl:.8})];
// an icicle over a column of blocks, its foot at y 0, one block high (stretched for longer ones)
const icicle=()=>[P(U(.1,B(-.57,0,-.57,.57,1.04,.57,.22),Cp([0,.2,0],[0,-.7,0],.34,.03)),'#bfeeff',{cl:1})];
const screst=()=>[P(B(-.6,-.05,-1.05,.6,2.05,1.05,.3),WHITE,{sk:1,cl:.4}),P(El([0,2.4,-.25],[.34,1.9,.8]),WHITE,{sk:1,cl:.4}),P(B(-.66,.35,-1.1,.66,.7,1.1,.14),GOLD,{m:1})];
const snout=()=>[P(U(0,two(s=>El([s*.8,0,0],[.42,.34,.3]))),'#1f7a62'),P(U(0,two(s=>El([s*.8,0,.22],[.22,.17,.14]))),NIGHT,{nl:1})];
// ---------- the camp. Canvas down one wall of the tent, 2 m along z: origin at the outer foot, +x out
const tentside=()=>[
 P(Xf(Di(B(-.1,-.1,-1.02,.2,6.14,1.02,.12),(x,y,z)=>.05*sin(z*PI)**2*sin(y*.52),.08),[0,0,0],[0,0,0]),'#d95f49',{cf:(x,y,z)=>abs(z)<.34?'#ffe1a0':'#d95f49'}),
 P(Poly([[-.05,-.05],[1.05,-.05],[.16,2.2],[-.05,2.4]],.9,.08),'#b9473c'),
 P(Cp([1,.35,0],[1.5,-.05,0],.09,.05),WOODEN,{nl:1}),
];
// half of its roof, 2 m along z: from the wall at x=0 (y=0) up to the middle at x=-3
const tentroof=()=>[P(Poly([[.24,-.04],[-1,1.22],[-3.02,1.34],[-3.02,-.04]],1.02,.09),'#ffe1a0',{cf:(x,y,z)=>abs(z)<.34?'#d95f49':'#ffe1a0'}),
 P(Cp([-3,1.36,-1],[-3,1.36,1],.17),WOODEN,{cl:.2})];
const tentflap=()=>[P(Tu(.1,[[0,5.6,0],[.1,3.4,.05],[0,2.6,0],[.18,.1,.1]],[.5,.34,.24,.5]),'#b9473c'),P(To([.06,2.7,0],[0,1,0],.3,.08),GOLD,{m:1})];
// a log to sit on over 4 blocks along z, round its middle
const log=()=>[P(Di(B(-.68,-.18,-2.1,.68,1.12,2.1,.46),(x,y,z)=>.03*sin(x*17+sin(z*3))*sin(y*15),.04),WOODEN,{cl:.15}),
 two(s=>[P(Cy([0,.47,s*2.02],[0,.47,s*2.2],.46,.06),'#e0b07a'),P(To([0,.47,s*2.22],[0,0,1],.24,.04),WOODEN,{nl:1})])];
const winframe=()=>[P(Su(.03,B(-1.14,-.64,-.08,1.14,.64,.16,.3),B(-.9,-.42,-1,.9,.42,1,.22)),STEEL_,{m:1}),P(B(-.05,-.5,.02,.05,.5,.12,.03),STEEL_,{m:1}),P(B(-1.22,-.74,-.04,1.22,-.56,.26,.08),WOODEN)];
const vent=()=>[P(B(-1.15,0,-.65,1.15,.4,.65,.18),STEEL_,{m:1}),P(Cy([.4,.3,0],[.4,1.2,0],.22,.04),IRON,{m:1}),P(Cy([.4,1.15,0],[.4,1.4,0],.42,.06,.12),RUST,{m:1})];
// ---------- the monke on the roof of the arcade: its pixels, blown round. Cut in four, origin as the whole thing:
// x 0 in the middle of its 11 columns, y 0 under its lowest row, one block thick
const MONKE=['00111111100','01111111110','11100100111','11100100111','01111111110','00110001100','00111111100','00011111000'];
const monkecells=(c0,c1,r0,r1)=>{const got=[];for(let j=r0;j<r1;j++)for(let i=c0;i<c1;i++)if(MONKE[j][i]=='1')got.push([i-5.5,7-j]);return got};
const monke=(c0,c1,r0,r1)=>()=>[P(U(.22,monkecells(c0,c1,r0,r1).map(([x,y])=>B(x-.1,y-.1,-.66,x+1.1,y+1.1,.66,.32))),'#3fe07f',{cl:.6})];
// its face: eyes in the two holes of each side, nose and grin, on both faces. Same origin
const monkeeyes=()=>[two(d=>[two(s=>eye(s*1.5,4.9,d*.45,.72,d,-s*.35)),P(U(0,two(s=>Sp([s*.32,3.75,d*.68],.2))),NIGHT,{nl:1}),P(Tu(.06,[[-2.3,2.75,d*.66],[-1,2.15,d*.72],[1,2.15,d*.72],[2.3,2.75,d*.66]],.2),NIGHT,{nl:1}),P(B(-.55,1.62,d*.62-.14,.55,2.12,d*.62+.14,.1),WHITE),two(s=>P(Tu(.05,[[s*.5,5.95,d*.66],[s*2.4,6.35,d*.62]],.26),'#1f9a54'))])];
// ---------- the water tank: a quarter of its two hoops, of its hat, and its face. Round 2.6, 4 high, origin at its foot
const arcq=(R,y,r)=>In(.01,To([0,y,0],[0,1,0],R,r),B(-.02,-9,-.02,9,99,9,.01));
const tankhoop=()=>[P(U(0,arcq(2.78,.28,.34),arcq(2.62,2.5,.17)),IRON,{m:1})];
const tankhat=()=>[P(In(.01,U(.08,Cy([0,3.9,0],[0,5.2,0],3.05,.1,2.3),Cy([0,5.1,0],[0,6.2,0],2.3,.1,.1)),B(-.02,0,-.02,9,9,9,.01)),RUST,{cl:.4,m:1,cf:(x,y,z)=>y<4.15?'#8a4a30':RUST}),P(In(.01,Sp([0,6.25,0],.34),B(-.02,0,-.02,9,9,9,.01)),GOLD,{m:1})];
const tankface=()=>[two(s=>eye(s*.75,.5,0,.5,1,-s*.45)),P(El([0,-.9,-.1],[1,.5,.28]),NIGHT,{nl:1}),P(U(0,[-.45,.05,.5].map((x,i)=>B(x-.2,-.66-(i==1?.1:0),.06,x+.2,-.42,.22,.05))),WHITE),
 P(Tu(.04,[[-1.3,1.15,.05],[-.35,1.25,.18]],.13),NIGHT),P(Tu(.04,[[1.3,1.4,.05],[.35,1.15,.18]],.13),NIGHT)];
// ---------- the junkyard. A car pressed flat over len x 1 x 3 blocks, along x, origin at its foot in the middle
const wreck=len=>()=>{const h=len/2,body=Di(B(-h-.04,-.02,-1.58,h+.04,1.04,1.58,.24),(x,y,z)=>.02*sin(x*3.1+z*2)*sin(y*7+x),.03),
  n=max(1,floor((len-1)/1.3)),w=(len-1.1)/n;return[
 P(body,WHITE,{sk:1,cl:.45,m:1}),
 P(In(.01,Of(body,.025),U(0,Array.from({length:n},(_,i)=>B(-h+.6+i*w,.48,-3,-h+.5+(i+1)*w,.84,3,.14)))),GLASSY,{cl:1,m:1}),
 two(s=>P(B(s*h-.1,.1,-1.2,s*h+.16,.34,1.2,.09),STEEL_,{m:1})),
 two(s=>P(Sp([h+.04,.62,s*.95],.22),CREAM_,{cl:1})),
 P(Sp([h+.22,.6,.95],.09),NIGHT,{nl:1}),
 P(B(h-.05,.4,-.4,h+.08,.55,.4,.05),NIGHT,{nl:1}),
]};
// a cube out of the press, 2 x 2 x 2
const bale=()=>[
 P(Di(B(-1.07,-.03,-1.07,1.07,2.06,1.07,.22),(x,y,z)=>.06*sin(x*4.3+y*2)*sin(y*5.1+z*3)*sin(z*3.7+x),.08),WHITE,{sk:1,m:1,cl:.3}),
 P(U(0,[.55,1.45].map(y=>Su(.01,B(-1.15,y,-1.15,1.15,y+.12,1.15,.05),B(-1.05,0,-1.05,1.05,3,1.05,.1)))),IRON,{m:1}),
 P(To([.45,1.02,1.08],[0,0,1],.34,.13),COAL),P(Sp([-.5,1.1,1.08],.24),CREAM_,{cl:1}),P(Sp([-.5,1.08,1.28],.1),NIGHT,{nl:1}),
 P(Tu(.02,[[-1,1.75,1.1],[-.3,1.62,1.16],[.5,1.8,1.1]],.07),STEEL_,{m:1}),
];
// 2 m of the bus on its side: its flank towards -z with windows and a stripe. Origin at the foot, z 0 on the blocks
const busflank=()=>{const S=B(-1.02,-.02,-.14,1.02,4.06,.1,.1);return[
 P(S,'#3f8f86',{cl:.5,cf:(x,y)=>y>1&&y<2?CREAM_:'#3f8f86'}),
 P(B(-1.03,.86,-.2,1.03,1.02,0,.05),GOLD,{m:1}),
 P(U(0,two(s=>B(s*.5-.36,2.35,-.24,s*.5+.36,3.5,-.08,.16))),GLASSY,{cl:1,m:1}),
]};
// its underside (+z), with the pipes
const busbelly=()=>[P(B(-1.02,-.02,-.1,1.02,4.06,.12,.1),IRON,{m:1,cf:(x,y)=>abs(x)<.1?'#3a3354':IRON}),P(Cp([-1,2,.2],[1,2.2,.2],.14),RUST,{m:1}),P(B(-.6,3,0,.6,3.6,.24,.1),COAL,{m:1})];
// its other flank, which now looks at the sky: a frame round the windows, 2 long, 5 across (z), on top at y 0
const bustop=()=>[
 P(Su(.03,B(-1.02,-.1,-2.6,1.02,.12,2.6,.1),two(s=>B(-.8,-1,s*1.05-.62,.8,1,s*1.05+.62,.18))),GOLD,{cl:.5}),
 P(B(-1.03,.05,-.22,1.03,.18,.22,.06),RED,{cl:.5}),
];
// the round end of it: a fat frame over the corners, at x 0
const busend=()=>[P(U(.2,two(s=>B(-.14,0,s*2.32-.3,.14,4.9,s*2.32+.3,.14)),B(-.14,3.9,-2.6,.14,5.1,2.6,.2)),GOLD,{cl:.5})];

const flat=(f)=>()=>f().flat(9);
const THINGS={
 bulwark:[bulwark,90],figurehead:[figurehead,1600],sterngallery:[sterngallery,1200],cannon:[cannon,300],porthole:[porthole,180],bigeye:[bigeye,300],fender:[fender,160],rooflip:[rooflip,60],funnel:[funnel,700],sprit:[sprit,600],
 subtower:[subtower,800],periscope:[periscope,600],propeller:[propeller,500],
 turretfoot:[turretfoot,300],turrettop:[turrettop,600],keepface:[keepface,650],merlon:[merlon,120],
 trunk:[trunk,700],tusk:[tusk,400],mamface:[mamface,600],mamear:[mamear,300],fringe:[fringe,90],tuft:[tuft,150],
 cabpost:[cabpost,250],cabroof:[cabroof,300],cabsill:[cabsill,120],cabfloor:[cabfloor,300],hanger:[hanger,220],
 snowface:[snowface,900],carrot:[carrot,500],coalbutton:[coalbutton,150],twigarm:[twigarm,600],twigup:[twigup,500],
 hbrow:[hbrow,900],heye:[heye,900],hnose:[hnose,700],htooth:[htooth,250],hlip:[hlip,400],hear:[hear,800],plumetall:[plume(4.1,RED),600],plumejade:[plume(2.1,JADE),500],plumered:[plume(2.1,RED),500],
 icicle:[icicle,150],seye:[seye,600],stongue:[stongue,500],sfang:[sfang,200],screst:[screst,300],snout:[snout,200],
 tentside:[tentside,350],tentroof:[tentroof,300],tentflap:[tentflap,300],log:[log,500],winframe:[winframe,350],vent:[vent,350],
 monke0:[monke(0,6,0,4),700],monke1:[monke(6,11,0,4),700],monke2:[monke(0,6,4,8),700],monke3:[monke(6,11,4,8),700],monkeeyes:[monkeeyes,1600],
 tankhoop:[tankhoop,300],tankhat:[tankhat,400],tankface:[tankface,700],
 wreck3:[wreck(3),320],wreck4:[wreck(4),360],wreck5:[wreck(5),400],bale:[bale,450],busflank:[busflank,250],busbelly:[busbelly,200],bustop:[bustop,220],busend:[busend,200],
};
for(const k in THINGS)THINGS[k][0]=flat(THINGS[k][0]);
