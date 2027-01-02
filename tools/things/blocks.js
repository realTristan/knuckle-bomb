// What is built out of blocks but is meant to be a thing: these hang on the blocks and cover them (src/maps/dress.ts,
// dev/plain/blocks.txt), and the gates between the areas of the Zombies maps. Origins on the floor in the middle, front +z.
// A cover is a little fatter than its blocks (.08), with corners no rounder than .16, so that no cube edge looks out.
const PI=Math.PI,{sin,cos,max,min,abs,hypot,floor}=Math,two=f=>[-1,1].map(f);
const NIGHT='#1c1230',INK_='#2a2040',IRON='#514868',STEEL_='#aab4cc',WHITE='#fffaf0',CREAM_='#fff0d8',GOLD='#ffb91f',YEL_='#ffd23f',RED='#e0414f',PINK_='#ff6f9e',
 TEAL_='#2fa59a',BLUE='#3f6fd0',GRAPE='#8d5cc4',GREEN_='#4f9a54',LIME='#9dff4a',RUST='#b5653f',ORANGE='#f08a2c',WOODEN='#9a6a48',STONE='#a7a0b6',DARKSTONE='#6f6887',GLASSY='#34405e',SLIME='#8fe83a';
// a box given by its two corners
const B=(x0,y0,z0,x1,y1,z1,r=.12)=>Bx([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],r);
// and a cover for the blocks from x0..x1, y0..y1, z0..z1
const cover=(x0,y0,z0,x1,y1,z1,r=.15)=>B(x0-.08,y0-(y0?.08:.02),z0-.08,x1+.08,y1+.08,z1+.08,r);
const stripes=(k,a,b,f=(x)=>x)=>(x,y,z)=>((floor(f(x,y,z)/k)%2)+2)%2?b:a;
// eyes looking out of the front (d = 1) or the back (d = -1)
const eye=(x,y,z,r,d=1,look=0)=>[P(Sp([x,y,z],r),WHITE,{cl:1,cs:.7}),P(Sp([x+look*r*.3,y-r*.08,z+d*r*.72],r*.5),NIGHT,{nl:1,cs:.5})];
const eyes=(y,z,r,gap,o={})=>[two(s=>eye(s*gap,y,z,r,1,-s*.5)),o.one?[]:two(s=>eye(s*gap,y,-z,r,-1,-s*.5))].flat(2);
const tyre=(x,y,z,r,w=.22)=>[P(Su(.03,Cy([x-w,y,z],[x+w,y,z],r,.14),Cy([x-w-.1,y,z],[x-w+.06,y,z],r*.5,.02),Cy([x+w-.06,y,z],[x+w+.1,y,z],r*.5,.02)),'#2d2740',{r:.8}),P(Cy([x-w+.02,y,z],[x+w-.02,y,z],r*.44,.06),STEEL_,{m:1})];

// ---------- cars of blocks: 2 wide, 5 long, one high, with a cab of 2 x 2 behind the middle
const carBack=()=>[
 P(In(.02,cover(-1,0,-2.5,1,1,2.5),Pl([0,0,1],.5)),WHITE,{sk:1,cl:.6}),
 tyre(-1.08,.5,-1.55,.5),tyre(1.08,.5,-1.55,.5),
 P(B(-1.14,.16,-2.72,1.14,.46,-2.48,.1),STEEL_,{m:1}),
 P(U(0,two(s=>B(s*.9-.2,.6,-2.64,s*.9+.2,.86,-2.52,.07))),RED,{e:1}),
 P(B(-.38,.5,-2.62,.38,.78,-2.55,.03),CREAM_,{nl:1}),
 P(U(.03,Cy([.55,.3,-2.5],[.55,.3,-2.85],.11,.04)),IRON,{m:1}),
];
const carFront=()=>[
 P(In(.02,cover(-1,0,-2.5,1,1,2.5),Pl([0,0,-1],-.5)),WHITE,{sk:1,cl:.6}),
 tyre(-1.08,.5,1.55,.5),tyre(1.08,.5,1.55,.5),
 // the lamps are its eyes, one lid hangs, the grille grins
 eye(-.66,.72,2.62,.24,1,.6),eye(.66,.72,2.62,.24,1,-.6),
 P(In(.02,El([.66,.72,2.62],[.29,.3,.27]),Pl([.3,-1,0],-.63)),'#5c5478',{cs:.6}),
 P(B(-.66,.2,2.52,.66,.5,2.66,.1),NIGHT,{nl:1}),
 P(U(0,[-.42,-.14,.16,.44].map((x,i)=>B(x-.09,.36-(i==2?.08:0),2.6,x+.09,.49,2.72,.03))),WHITE,{cs:.5}),
 P(B(-1.14,.04,2.5,1.14,.22,2.74,.08),STEEL_,{m:1}),
];
const carCab=()=>{
 const S=cover(-1,1,-1.5,1,2,.5,.16);
 const pane=U(0,B(-.86,1.22,-1.3,.86,1.82,-.86,.08),B(-.86,1.22,-.7,.86,1.82,.34,.08));
 return[
  P(S,WHITE,{sk:1,cl:.6}),
  P(In(.01,Of(S,.025),U(0,B(-2,1.22,-1.32,2,1.84,-.62,.1),B(-2,1.22,-.46,2,1.84,.3,.1))),GLASSY,{cl:1,m:1,cs:.6}),
  P(In(.01,Of(S,.025),U(0,B(-.82,1.22,-3,.82,1.84,3,.1))),GLASSY,{cl:1,m:1,cs:.6}),
  // whoever drove it is still at the wheel
  P(In(.01,Of(S,.05),El([-.36,1.5,.6],[.27,.27,.3])),CREAM_,{cs:.5,nl:1}),
  P(In(.01,Of(S,.075),U(0,two(s=>Sp([-.36+s*.1,1.53,.6],.075)))),NIGHT,{cs:.5,nl:1}),
  P(B(-1.1,1.9,-1.62,1.1,2.14,.62,.1),WHITE,{sk:1,cl:.5}),
  P(U(0,two(s=>B(s*1.08-.08,1.5,.2,s*1.08+.2*s+.08,1.7,.4,.05))),IRON,{m:1}),
 ];
};
// an ambulance: 3 wide, the box 4 long and 3 high behind, the cab 2 long and 2 high in front. Cells z -3..3.
// Its face, its lamps and the crosses on its flanks are zpower.js's, so these stay close to the blocks
const ambbox=()=>{
 const box=B(-1.52,0,-3.02,1.52,3.02,1.02,.06);
 return[
  P(box,WHITE,{cl:.5,cf:(x,y,z)=>y>.95&&y<1.25?RED:WHITE}),
  P(In(.01,Of(box,.02),B(-3,2.15,-2.7,3,2.75,-1.9,.1)),GLASSY,{cl:1,m:1,cs:.6}),
  P(In(.01,Of(box,.03),U(0,B(-.2,1.6,-4,.2,2.4,-2,.04),B(-.4,1.8,-4,.4,2.2,-2,.04))),RED,{cs:.5,nl:1}),
 ];
};
const ambcab=()=>{
 const cab=B(-1.52,0,.98,1.52,2.02,3.02,.06);
 return[
  P(cab,WHITE,{cl:.6}),
  P(In(.01,Of(cab,.025),U(0,B(-1.25,1.25,2,1.25,1.85,4,.12),B(-3,1.25,1.35,3,1.85,2.55,.12))),GLASSY,{cl:1,m:1,cs:.6}),
 ];
};
// the truck for those who did not make it: 4 wide, cab 2 long and 3 high in front (z 1.5..3.5), an open bed of 5 behind
const truck=()=>{
 const cab=cover(-2,0,1.5,2,3,3.5),floor_=cover(-2,0,-3.5,2,1,1.5);
 return[
  P(cab,'#2f6f62',{cl:.5,cf:(x,y)=>y>2?CREAM_:'#2f6f62'}),
  P(floor_,IRON,{cl:.3,m:1}),
  two(s=>P(cover(s*1.5-.5,1,-3.5,s*1.5+.5,2,1.5),'#2f6f62',{cl:.4,cf:(x,y,z)=>abs(((z+9)%1.25)-.6)<.07?'#214f47':'#2f6f62'})),
  P(In(.01,Of(cab,.025),U(0,B(-1.7,1.25,2.5,1.7,1.9,5,.12),B(-3,1.25,2.2,3,1.9,3.1,.12))),GLASSY,{cl:1,m:1,cs:.6}),
  eye(-1.2,.75,3.62,.3,1,.5),eye(1.2,.75,3.62,.3,1,-.5),
  P(B(-.7,.3,3.52,.7,.85,3.65,.08),NIGHT,{nl:1}),
  P(U(0,two(s=>Cp([s*.2,.62,3.68],[s*.52,.62,3.68],.07))),STEEL_,{m:1,cs:.6}),
  P(B(-2.16,.02,3.5,2.16,.24,3.76,.08),STEEL_,{m:1}),
 ];
};
// ---------- a bus lying on its side: 10 long (x), 5 deep, 4 high. A way through at x -1..1 in the front, a hole in the top
const bus=()=>{
 const front=cover(-5,0,-2.5,-1,3,-1.5),front2=cover(1,0,-2.5,5,3,-1.5),back=cover(-5,0,1.5,5,3,2.5),roof=Su(.02,cover(-5,3,-2.5,5,4,2.5),B(2,2.5,-1.5,3,4.5,1.5,.05));
 const win=(f,x0,x1)=>P(In(.01,Of(f,.03),U(0,Array.from({length:floor((x1-x0)/1.3)},(_,i)=>B(x0+.2+i*1.3,1.15,-4,x0+1.25+i*1.3,2.55,-2,.18)))),GLASSY,{cl:1,m:1,cs:.6});
 return[
  P(front,'#f0b52e',{cl:.5,cf:(x,y)=>y>.75&&y<1.1?NIGHT:'#f0b52e'}),
  P(front2,'#f0b52e',{cl:.5,cf:(x,y)=>y>.75&&y<1.1?NIGHT:'#f0b52e'}),
  win(front,-4.9,-1),win(front2,1.1,5),
  P(back,'#4a4064',{cl:.2,m:1,cf:(x,y)=>abs(((x+9)%2.5)-1.25)<.1?'#37304f':'#4a4064'}),
  P(roof,'#e0a428',{cl:.4,cf:(x,y,z)=>abs(z)<.25?RED:'#e0a428'}),
  // the windows of the other side look at the sky
  P(In(.01,Of(roof,.03),U(0,[-4.2,-2.4,-.6,3.6].map(x=>B(x-.65,3.5,.55,x+.65,5,1.9,.2)),[-4.2,-2.4,-.6,3.6].map(x=>B(x-.65,3.5,-1.9,x+.65,5,-.55,.2)))),GLASSY,{cl:1,m:1,cs:.6}),
  P(U(0,two(s=>B(s<0?-1.22:.86,0,-2.72,s<0?-.86:1.22,3,-2.4,.1))),STEEL_,{m:1}),
 ];
};
// ---------- a skip of rubbish: 4 long, 2 high, 2 deep
const skip=()=>{
 const S=cover(-2,0,-1,2,2,1,.14);
 return[
  P(S,'#4a8a66',{cl:.35,m:1,cf:(x,y)=>y<1.05&&abs(((x+9)%1)-.5)<.07?'#356a4e':'#4a8a66'}),
  P(B(-2.16,1.72,-1.16,2.16,1.98,1.16,.1),'#356a4e',{cl:.4,m:1}),
  P(U(0,two(s=>Xf(B(-.94,-.07,-1.1,.94,.07,1.1,.06),[s*1.0,2.12,0],[0,0,s*.05]))),'#3d3458',{cl:.5}),
  P(U(0,two(s=>B(s*2.06-.14,1.18,-.4,s*2.06+.14,1.4,.4,.06))),STEEL_,{m:1}),
  // something lives in it
  P(U(.1,El([.5,2.18,.5],[.42,.22,.38]),El([.86,2.14,.62],[.24,.16,.22])),'#2d2740',{cl:.7}),
  eye(.38,2.34,.78,.14,1,-.4),eye(.7,2.34,.78,.14,1,.3),
  two(d=>P(U(0,Poly([[-1.15,.45],[-.75,.75],[-.35,.5],[.05,.8],[.4,.45],[.1,.62],[-.35,.35],[-.75,.58]],.03,.015)),CREAM_,{nl:1,cs:.5,...{}})).map((p,i)=>({...p,f:Xf(p.f,[.2,0,(i?1:-1)*1.09])})),
 ];
};
// a shipping box: 6 long, 3 high, 3 deep
const crate=()=>{
 const S=cover(-3,0,-1.5,3,3,1.5,.1);
 return[
  P(S,'#4f8a64',{cl:.35,m:1,cf:(x,y,z)=>y>.22&&y<2.78&&abs(x)<2.8&&((x+9)%.5)<.16?'#3f6f55':'#4f8a64'}),
  P(U(0,two(a=>two(b=>B(a*3.04-.13,0,b*1.54-.13,a*3.04+.13,3.12,b*1.54+.13,.05)))),'#2f5a46',{m:1}),
  P(U(0,[-.7,-.25,.25,.7].map(z=>Cp([3.14,.3,z],[3.14,2.7,z],.05))),STEEL_,{m:1,cs:.6}),
  P(U(0,two(s=>B(3.1,1.2,s*.47-.16,3.24,1.36,s*.47+.16,.04))),GOLD,{cs:.6}),
  two(d=>P(B(-1.2,1.15,d*1.6-.04,1.2,2.05,d*1.6+.04,.04),CREAM_,{cs:.6})),
  two(d=>P(U(0,two(s=>Sp([s*.45,1.72,d*1.66],.17))),NIGHT,{nl:1,cs:.5})),
  two(d=>P(Tu(.02,[[-.6,1.32,d*1.66],[-.2,1.45,d*1.66],[.2,1.3,d*1.66],[.6,1.44,d*1.66]],.05),NIGHT,{nl:1,cs:.5})),
 ];
};
// ---------- the water tank on its tower: over a square of 3 x 3, 4 high. A rounded barrel with a face under a pointed hat
const tank=()=>{
 const S=U(.1,B(-1.62,0,-1.62,1.62,3.98,1.62,.28));
 return[
  P(S,'#b7795a',{cl:.25,cf:(x,y,z)=>{const u=abs(x)>abs(z)?z:x;return ((u+9)%.5)<.07?'#9a5f46':'#b7795a'}}),
  P(U(0,[.35,2.05,3.6].map(y=>B(-1.7,y-.12,-1.7,1.7,y+.12,1.7,.3))),IRON,{m:1,cl:.4}),
  P(U(.08,Cy([0,3.9,0],[0,5.3,0],2.3,.08,.12),Sp([0,5.38,0],.2)),RUST,{cl:.4,m:1}),
  P(To([0,3.98,0],[0,1,0],2.18,.09),IRON,{m:1}),
  eyes(2.85,1.6,.34,.55,{one:1}),
  P(In(.01,Of(S,.04),El([0,1.25,1.7],[.75,.42,.4])),NIGHT,{nl:1,cs:.6}),
  P(U(0,[-.35,.05,.4].map((x,i)=>B(x-.15,1.45-(i==1?.08:0),1.6,x+.15,1.66,1.7,.04))),WHITE,{cs:.5}),
  P(Tu(.04,[[1.2,.6,1.6],[1.5,.5,1.72],[1.6,.1,1.72]],.13),STEEL_,{m:1}),
  P(El([1.62,-.05,1.74],[.16,.3,.16]),'#7fd0ff',{cl:1,cs:.7}),
 ];
};
// ---------- one metre of a scalloped awning edge, hung from the top of a roof: its back sits on the side of the blocks
const valance=()=>[
 P(U(.01,B(-.51,-1.06,-.02,.51,.06,.14,.05),two(s=>Cy([s*.25,-1.04,-.02],[s*.25,-1.04,.14],.25,.04))),WHITE,{sk:1,cl:.35}),
 P(B(-.52,-.07,.08,.52,.09,.2,.05),GOLD,{m:1}),
 P(U(0,two(s=>Sp([s*.25,-1.28,.08],.08))),GOLD,{m:1,cs:.6}),
];

// ---------------------------------------- gates. The way through is 5 wide and 4.4 high, posts stand at x = +-2.8.
// Between y 4.4 and 5.6 the beam is no deeper than .26 (.34 at Deep Line): the name of the area is painted on it.
const beam=(c,o={},hz=.26,y0=4.4,y1=5.6)=>P(B(-2.75,y0,-hz,2.75,y1,hz,.09),c,{cl:.35,...o});
const posts=f=>[f(-2.8,-1),f(2.8,1)].flat(3);
const plinth=(c,y=.35)=>posts(x=>[P(B(x-.4,0,-.66,x+.4,y,.66,.1),c,{cl:.3})]);
const band=(y,c,r=.36,o={})=>posts(x=>[P(Cy([x,y-.09,0],[x,y+.09,0],r,.05),c,{cl:.6,...o})]);
const col=(c,o={},r=.3,top=5.6,hz=.56)=>posts(x=>[P(B(x-r,0,-hz,x+r,top,hz,.2),c,{cl:.4,...o})]);

const motel=()=>[
 // Scream Inn: coral posts in neon rings, and across the top the key of room 13
 col('#e2735f'),plinth(TEAL_),
 posts(x=>[[1.3,2.7,4.1].map(y=>P(B(x-.36,y-.08,-.62,x+.36,y+.08,.62,.07),'#5ff2ff',{e:1})),P(U(.06,Sp([x,6.0,0],.36),Cp([x,5.6,0],[x,5.9,0],.16)),PINK_,{e:1})]),
 beam(TEAL_),
 P(U(.03,To([-1.9,6.4,0],[0,0,1],.55,.17),B(-1.4,6.26,-.15,1.9,6.54,.15,.1),B(.9,5.75,-.14,1.2,6.4,.14,.06),B(1.5,5.9,-.14,1.9,6.4,.14,.06)),GOLD,{m:1,cl:.7}),
 two(d=>eye(-2.1,6.45,d*.18,.17,d,.4)),two(d=>eye(-1.68,6.45,d*.18,.17,d,-.4)),
 P(Cp([-.7,5.55,0],[-.5,6.4,0],.05),IRON,{m:1}),
 P(Xf(B(-.55,-.35,-.12,.55,.35,.12,.14),[.1,6.95,0],[0,0,.12]),PINK_,{cl:.6}),
 two(d=>P(Xf(Tu(.01,[[-.28,.16,0],[-.22,-.18,0]],.05),[.1,6.95,d*.13],[0,0,.12]),WHITE,{cs:.5,nl:1})),
 two(d=>P(Xf(Tu(.01,[[0,.18,0],[.3,.14,0],[.08,0,0],[.28,-.08,0],[0,-.18,0]],.05),[.1,6.95,d*.13],[0,0,.12]),WHITE,{cs:.5,nl:1})),
];
const junkyard=()=>{
 const car=(x,y,c,i)=>[P(Xf(U(.08,B(-.55,-.3,-.62,.55,.18,.62,.16),B(-.36,.1,-.6,.3,.44,.6,.14)),[x,y,0],[0,0,(i%2?.07:-.06)]),c,{cl:.4,m:1}),
  P(Xf(B(-.28,.14,-.66,.22,.34,.66,.05),[x,y,0],[0,0,(i%2?.07:-.06)]),GLASSY,{cl:1,cs:.6}),
  two(s=>two(d=>P(To([x+s*.36,y-.28,d*.62],[0,0,1],.16,.09),'#2d2740')))];
 return[
  col(IRON,{m:1},.2,4.6,.5),plinth('#5c3a30',.25),
  posts((x,s)=>[TEAL_,RUST,'#d9a32e','#c9566a',BLUE].map((c,i)=>car(x+s*(i%2?.1:.02),.5+i*.98,s>0?c:[RUST,BLUE,'#c9566a',TEAL_,'#d9a32e'][i],i+(s>0)))),
  beam(RUST,{m:1,cf:(x,y)=>(((x*1.4+y*1.4)%1)+1)%1<.5&&(y<4.62||y>5.38)?NIGHT:RUST}),
  P(Su(.04,Cy([0,6.55,-.3],[0,6.55,.3],.95,.1),Cy([0,6.55,-.5],[0,6.55,.5],.42,.04),B(-2,6.55,-1,2,9,1,.01)),RED,{cl:.7}),
  P(U(0,two(s=>B(s*.68-.27,6.5,-.31,s*.68+.27,6.95,.31,.06))),STEEL_,{m:1}),
  eyes(5.95,.32,.23,.36),
  P(Tu(.02,[[0,6.9,0],[0,7.3,0]],.07),IRON,{m:1}),
  two(s=>P(Su(.03,Cy([s*1.85,5.6,0],[s*1.85,6.5,0],.5,.15),Cy([s*1.85,6.2,0],[s*1.85,6.7,0],.24,.05)),'#2d2740')),
 ];
};
const playground=()=>[
 // two fat crayons, a ruler across them and a rainbow over that
 posts((x,s)=>{const c=s<0?RED:BLUE;return[P(Cy([x,0,0],[x,5.5,0],.42,.1),c,{cl:.5}),P(Cy([x,5.45,0],[x,6.15,0],.4,.04,.1),'#f2d2a8',{cl:.2}),P(Cy([x,6.05,0],[x,6.5,0],.16,.06,.04),c,{cl:.5}),
  P(U(0,[1.1,4.2].map(y=>Cy([x,y-.28,0],[x,y+.28,0],.47,.05))),NIGHT,{cl:.4}),P(U(0,[1.1,4.2].map(y=>Cy([x,y-.12,0],[x,y+.12,0],.49,.04))),c,{cl:.5}),
  two(d=>[...eye(x-.15,2.95,d*.42,.14,d,.3),...eye(x+.17,2.95,d*.42,.14,d,-.3),P(Tu(.02,[[x-.22,2.55,d*.42],[x,2.38,d*.46],[x+.24,2.57,d*.42]],.05),NIGHT,{nl:1,cs:.5})])]}),
 beam(YEL_,{cf:(x,y)=>y>5.3&&abs((((x+9)%.5)+.5)%.5-.25)<.06?NIGHT:YEL_}),
 [[2.1,RED],[1.75,GOLD],[1.4,GREEN_],[1.05,BLUE]].map(([r,c])=>P(In(.02,To([0,5.5,0],[0,0,1],r,.19),Pl([0,-1,0],-5.55)),c,{cl:.5})),
 two(s=>P(U(.15,Sp([s*1.75,5.85,0],.35),Sp([s*2.15,5.8,0],.28),Sp([s*1.35,5.8,0],.27)),WHITE,{cl:.3})),
 P(Sp([0,6.0,0],.42),PINK_,{cl:.8}),eyes(6.08,.36,.13,.16),
];
const skullAt=(x,y,z,s,d)=>[
 P(Su(.04*s,U(.15*s,El([x,y,z],[.5*s,.48*s,.34*s]),B(x-.26*s,y-.62*s,z-.22*s,x+.26*s,y-.2*s,z+.22*s,.1*s)),two(i=>Sp([x+i*.19*s,y-.02*s,z+d*.34*s],.15*s)),Sp([x,y-.24*s,z+d*.34*s],.07*s)),CREAM_,{cl:.4}),
 P(U(0,two(i=>Sp([x+i*.19*s,y-.02*s,z+d*.19*s],.11*s))),LIME,{e:1,cs:.6}),
];
const graveyard=()=>[
 // two stones with skulls, a black iron arch and a big one with bat wings looking both ways
 col(STONE,{cl:.15,cf:(x,y,z)=>(floor(y*1.5)+floor((x+z)*2))%5==0?DARKSTONE:STONE},.3,5.4),plinth(DARKSTONE,.5),
 posts(x=>[P(B(x-.42,5.3,-.66,x+.42,5.58,.66,.08),DARKSTONE),two(d=>skullAt(x,6.05,d*.08,.75,d))]),
 beam(INK_,{m:1}),
 P(U(0,[-2.0,-1.35,1.35,2.0].map(x=>Cy([x,5.55,0],[x,6.5-abs(x)*.12,0],.07,.02,.07)),[-2.0,-1.35,1.35,2.0].map(x=>Cy([x,6.4-abs(x)*.12,0],[x,6.85-abs(x)*.12,0],.17,.02,.01)),Tu(.03,[[-2.6,5.7,0],[-1.6,6.15,0],[-.7,6.05,0]],.07),Tu(.03,[[2.6,5.7,0],[1.6,6.15,0],[.7,6.05,0]],.07)),IRON,{m:1}),
 two(s=>P(Poly([[s*.4,6.5],[s*1.1,7.45],[s*2.5,7.5],[s*2.0,7.0],[s*2.15,6.6],[s*1.65,6.75],[s*1.5,6.25],[s*1.05,6.55],[s*.55,6.0]],.09,.05),'#4a3766',{cl:.3})),
 two(d=>skullAt(0,6.45,d*.1,1.45,d)),
];
const circus=()=>[
 // striped poles, a scalloped valance and a clown's hat with his nose under it
 posts(x=>[P(Cy([x,0,0],[x,5.7,0],.33,.08),WHITE,{cl:.6}),
  P(U(0,[1.0,2.0,3.0,4.0,5.0].map(y=>Cy([x,y-.24,0],[x,y+.24,0],.37,.05))),RED,{cl:.6}),
  P(U(.05,Sp([x,6.0,0],.4),Cy([x,5.6,0],[x,5.75,0],.4,.05)),GOLD,{m:1}),
  P(Cp([x,6.2,0],[x,6.9,0],.05),IRON,{m:1}),P(Poly([[x,6.95],[x+(x<0?.8:-.8),6.72],[x,6.45]],.035,.015),x<0?YEL_:'#5ff2ff',{cl:.5,cs:.6})]),
 plinth('#2f4fa8',.5),
 beam(RED,{cf:x=>(floor((x+9)/.55)%2)?CREAM_:RED}),
 P(U(0,[-2.2,-1.65,-1.1,-.55,0,.55,1.1,1.65,2.2].map(x=>Cy([x,4.4,-.2],[x,4.4,.2],.25,.05))),'#2f4fa8',{cl:.5}),
 P(U(.01,B(-2.75,5.52,-.32,2.75,5.72,.32,.07)),GOLD,{m:1}),
 // the clown's head peeps over the top
 P(El([0,6.4,0],[.85,.78,.5]),'#fbf3e6',{cl:.35}),
 two(s=>P(U(.2,Sp([s*.95,6.55,0],.42),Sp([s*1.25,6.2,0],.34),Sp([s*.95,6.05,0],.3)),ORANGE,{cl:.3})),
 eyes(6.6,.4,.2,.3),
 P(Sp([0,6.28,.52],.22),RED,{cl:1}),P(Sp([0,6.28,-.52],.22),RED,{cl:1}),
 two(d=>P(Tu(.03,[[-.46,6.08,d*.38],[-.2,5.9,d*.46],[.2,5.9,d*.46],[.46,6.08,d*.38]],.08),RED,{cl:.6,cs:.7})),
 P(Xf(U(.08,Cy([0,0,0],[0,1.15,0],.55,.06,.06),To([0,.04,0],[0,1,0],.55,.1)),[.1,6.98,0],[0,0,-.24]),'#2f4fa8',{cl:.5}),
 P(Sp([.4,8.12,0],.2),YEL_,{cl:.6}),
];
const cane=(x,s)=>{const pts=[[x,0,0],[x,5.6,0],[x-s*.1,6.15,0],[x-s*.5,6.5,0],[x-s*.95,6.35,0],[x-s*1.05,5.95,0]],on=[...[.9,1.9,2.9,3.9,4.9].map(y=>[[x,y,0],[0,1,0]]),[[x-s*.04,5.9,0],[-s*.25,1,0]],[[x-s*.5,6.5,0],[-s,0,0]],[[x-s*1.0,6.22,0],[-s*.3,-1,0]]];
 return[P(Tu(0,pts,.29),WHITE,{cl:.9}),P(U(0,on.map(([c,d])=>{const l=hypot(...d),u=d.map(v=>v/l*.2);return Cy(c.map((v,i)=>v-u[i]),c.map((v,i)=>v+u[i]),.33,.05)})),RED,{cl:.9})]};
const park=()=>[
 // candy canes, and the coaster runs over the top with a car stuck on it
 posts((x,s)=>[cane(x,s)]),plinth('#17a398',.4),
 beam('#17a398',{cf:(x,y)=>abs(((x*1.0+9)%.7)-.35)<.07?CREAM_:'#17a398'}),
 two(d=>P(Tu(.02,[[-2.6,5.65,d*.22],[-1.8,6.5,d*.22],[-.9,6.9,d*.22],[0,6.55,d*.22],[.9,6.0,d*.22],[1.8,6.15,d*.22],[2.6,5.7,d*.22]],.1),RED,{m:1,cl:.6})),
 P(U(0,[[-1.8,6.4],[-.9,6.8],[0,6.46],[.9,5.9],[1.8,6.05]].map(([x,y])=>Cp([x,y,-.22],[x,y,.22],.07))),CREAM_),
 P(U(0,[[-1.8,6.4],[0,6.46],[1.8,6.05]].map(([x,y])=>Cp([x,5.55,0],[x,y,0],.08))),STEEL_,{m:1}),
 P(Xf(Su(.05,B(-.55,0,-.4,.55,.6,.4,.22),B(-.4,.35,-.3,.4,.9,.3,.1)),[-1.2,6.88,0],[0,0,.34]),YEL_,{cl:.9}),
 P(U(0,two(s=>El([-1.42+s*.2,7.52+s*.07,0],[.18,.2,.18]))),'#f5c08c',{cl:.4}),
 two(d=>[...eye(-1.62,7.56,d*.16,.07,d),...eye(-1.24,7.68,d*.16,.07,d)]),
 P(Sp([1.35,7.1,0],.36),PINK_,{cl:1}),P(Sp([1.95,7.35,0],.3),'#5ff2ff',{cl:1}),P(Sp([1.75,6.75,0],.27),YEL_,{cl:1}),
 P(U(0,Cp([1.35,6.8,0],[1.5,6.05,0],.03),Cp([1.95,7.1,0],[1.55,6.05,0],.03),Cp([1.75,6.55,0],[1.52,6.05,0],.03)),IRON,{cs:.6}),
];
const power=()=>[
 // two small cooling towers with a fat pipe between, and a lightning sign that still works
 posts(x=>[P(U(.06,Cy([x,0,0],[x,2.9,0],.56,.05,.34),Cy([x,2.9,0],[x,5.6,0],.34,.05,.5)),'#c9c2b4',{cl:.2,cf:(a,y)=>y>5.15?RED:y<.7?(((floor((a+y)*3)%2)+2)%2?NIGHT:YEL_):'#c9c2b4'}),
  P(El([x,5.6,0],[.42,.14,.42]),SLIME,{e:1}),P(U(.2,Sp([x,6.0,0],.32),Sp([x+(x<0?.28:-.28),6.4,0],.4),Sp([x+(x<0?.05:-.05),6.82,0],.3)),'#eef4e4',{cl:.2})]),
 beam(IRON,{m:1,cf:(x,y)=>(y<4.66||y>5.34)&&(((floor((x+y)*2.2)%2)+2)%2)?YEL_:IRON}),
 P(Cp([-2.4,5.95,0],[2.4,5.95,0],.26),'#6fce3a',{cl:.6}),
 P(U(0,[-1.5,1.5].map(x=>Cy([x-.14,5.95,0],[x+.14,5.95,0],.36,.04))),STEEL_,{m:1}),
 P(Poly([[-.15,5.7],[.75,6.9],[.2,6.85],[.65,7.95],[-.65,6.55],[-.05,6.6]],.17,.07),YEL_,{e:1}),
 two(s=>P(Sp([s*1.0,6.38,0],.22),LIME,{e:1})),
];
const hospital=()=>[
 // two giant pills, a white beam and a red cross with a heart trace
 posts((x,s)=>[P(Cp([x,.35,0],[x,5.6,0],.4),WHITE,{cl:1,cf:(a,y)=>(s<0?y<2.9:y>2.9)?RED:WHITE}),P(To([x,2.9,0],[0,1,0],.4,.05),STEEL_,{m:1}),
  two(d=>[...eye(x-.15,3.75,d*.4,.14,d,.4),...eye(x+.17,3.75,d*.4,.14,d,-.4),P(Tu(.02,[[x-.2,3.3,d*.4],[x,3.42,d*.44],[x+.22,3.28,d*.4]],.05),NIGHT,{nl:1,cs:.5})])]),
 plinth(TEAL_,.4),
 beam(WHITE,{cf:(x,y)=>y<4.62||y>5.38?TEAL_:WHITE}),
 P(U(.03,B(-.36,5.65,-.22,.36,7.55,.22,.12),B(-.95,6.25,-.22,.95,6.95,.22,.12)),RED,{cl:.8}),
 two(d=>P(Tu(0,[[-2.4,5.95,0],[-1.6,5.95,0],[-1.35,6.6,0],[-1.05,5.7,0],[-.8,5.95,0],[-.3,5.95,0],[.8,5.95,0],[1.05,6.7,0],[1.35,5.65,0],[1.6,5.95,0],[2.4,5.95,0]],.07),'#5fffa0',{e:1,cs:.7})),
 eyes(6.62,.22,.22,.28),
];
// ---------- Deep Line
const tickets=()=>[
 // two ticket barriers stood on end, and a torn ticket as big as a door
 col('#3f9c98',{m:1},.34,5.2,.6),plinth(NIGHT,.3),
 posts(x=>[P(B(x-.4,5.1,-.64,x+.4,5.75,.64,.22),MUSTARD_,{cl:.6}),two(d=>[P(B(x-.22,3.0,d*.56-.06,x+.22,3.6,d*.56+.06,.05),NIGHT,{nl:1}),P(Sp([x,2.45,d*.57],.16),LIME,{e:1,cs:.6})]),two(d=>eye(x,5.46,d*.6,.22,d))]),
 beam(MUSTARD_,{},.34,4.8,6.0),
 P(Su(.02,Xf(B(-1.6,-.62,-.16,1.6,.62,.16,.08),[0,6.75,0],[0,0,.07]),two(s=>Cy([s*1.7,6.75+s*.11,-1],[s*1.7,6.75+s*.11,1],.3,.02))),'#ffd9a0',{cl:.3,cf:(x,y)=>abs(x-.7)<.04&&((y*8)%2+2)%2<1?NIGHT:'#ffd9a0'}),
 two(d=>P(Xf(U(0,B(-1.2,.12,-.03,.4,.3,.03,.02),B(-1.2,-.3,-.03,0,-.14,.03,.02),B(.95,-.35,-.03,1.25,.35,.03,.02)),[0,6.75,d*.17],[0,0,.07]),RED,{cs:.5,nl:1})),
];
const MUSTARD_='#efb743';
const platforms=()=>[
 // signals with their lamps, and the station clock between them
 col('#2d2748',{m:1},.24,5.7,.56),plinth(MUSTARD_,.5),
 posts(x=>[P(B(x-.36,3.4,-.66,x+.36,5.3,.66,.2),NIGHT,{cl:.5}),two(d=>[[4.9,'#ff4a4a'],[4.35,'#ffd23f'],[3.8,'#55ff88']].map(([y,c])=>P(Sp([x,y,d*.64],.2),c,{e:1,cs:.6}))),P(Sp([x,5.85,0],.24),MUSTARD_,{m:1})]),
 beam('#3f9c98',{},.34,4.8,6.0),
 P(U(.03,Cy([0,6.9,-.25],[0,6.9,.25],.9,.1),B(-.25,5.9,-.2,.25,6.2,.2,.06)),RED,{cl:.7}),
 two(d=>P(Cy([0,6.9,d*.23],[0,6.9,d*.3],.7,.02),CREAM_,{cl:.4,cs:.7})),
 two(d=>P(U(0,Cp([0,6.9,d*.33],[0,7.35,d*.33],.05),Cp([0,6.9,d*.33],[.3,6.75,d*.33],.06),ring(12,a=>Sp([sin(a)*.57,6.9+cos(a)*.57,d*.31],.04))),NIGHT,{nl:1,cs:.5})),
 two(s=>P(Sp([s*.55,7.75,0],.27),GOLD,{m:1})),
];
const tunnels=()=>[
 // the mouth of a tunnel in old brick, and something in the dark over it looking back
 col('#8a5a52',{cl:.1,cf:(x,y,z)=>(((y*2.4)%1)+1)%1<.12||(((x+z+floor(y*2.4)*.35)*1.6%1)+1)%1<.08?'#5f3c3a':'#8a5a52'},.36,4.9,.6),
 posts(x=>[P(B(x-.46,0,-.7,x+.46,.5,.7,.08),'#6f5a66')]),
 beam('#3b2c44',{},.34,4.8,6.0),
 Array.from({length:11},(_,i)=>{const a=PI*(.04+i*.92/10);return P(Xf(B(-.34,-.24,-.5,.34,.24,.5,.09),[-cos(a)*2.9,5.1+sin(a)*2.4,0],[0,0,PI/2-a]),i%2?'#9a675a':'#7d504d',{cl:.1})}),
 P(In(.02,Cy([0,5.1,-.3],[0,5.1,.3],2.75,.05),Pl([0,-1,0],-5.95)),NIGHT,{nl:1}),
 two(d=>[-1,1].map(s=>P(El([s*.62,6.55,d*.33],[.38,.26,.1]),YEL_,{e:1,cs:.7}))),
 two(d=>[-1,1].map(s=>P(El([s*.55,6.53,d*.44],[.09,.2,.05]),NIGHT,{nl:1,cs:.5}))),
 two(d=>P(U(0,[-.6,-.2,.2,.6].map((x,i)=>Cy([x,6.22,d*.34],[x,5.96,d*.34],.13,.02,.01))),WHITE,{cs:.5})),
];
const depot=()=>[
 // two buffer stops stood up, a gantry, a gear wheel and a spanner
 col('#b23a3a',{m:1,cf:(x,y,z)=>(((floor((y+abs(x))*1.6)%2)+2)%2&&y<1.6)?'#ffd23f':'#b23a3a'},.3,5.4,.56),plinth(IRON,.3),
 posts((x,s)=>[two(d=>[P(Cy([x,2.5,d*.5],[x,2.5,d*.86],.18,.04),STEEL_,{m:1}),P(Cy([x,2.5,d*.82],[x,2.5,d*.98],.36,.06),NIGHT)]),P(Sp([x,5.65,0],.34),STEEL_,{m:1})]),
 beam('#8d93a8',{m:1,cf:(x,y)=>abs((((x+y)%1.1)+1.1)%1.1-.55)<.09||abs((((x-y)%1.1)+1.1)%1.1-.55)<.09?'#5c6178':'#8d93a8'},.34,4.8,6.0),
 P(Su(.04,U(.02,Cy([-.5,6.95,-.2],[-.5,6.95,.2],.9,.06),ring(9,a=>Xf(B(-.2,-.22,-.2,.2,.22,.2,.06),[-.5+sin(a)*.98,6.95+cos(a)*.98,0],[0,0,-a]))),Cy([-.5,6.95,-1],[-.5,6.95,1],.26,.02)),MUSTARD_,{m:1,cl:.6}),
 two(d=>[...eye(-.82,7.3,d*.22,.18,d,.4),...eye(-.18,7.3,d*.22,.18,d,-.4)]),
 P(Su(.02,U(.04,Cp([.6,6.15,0],[1.9,7.35,0],.18),Cy([2.1,7.55,-.16],[2.1,7.55,.16],.46,.06),Cy([.45,6.02,-.16],[.45,6.02,.16],.3,.06)),Xf(B(-.17,0,-1,.17,.8,1,.02),[2.1,7.55,0],[0,0,-.8])),STEEL_,{m:1,cl:.7}),
];
const mall=()=>[
 // towers of presents and a shopping bag that wants to be bought
 posts((x,s)=>[[[0,.62,1.5,'#ff5d8f'],[1.5,.54,1.2,'#5fd0c0'],[2.7,.58,1.35,'#ffc23d'],[4.05,.48,1.05,'#8d6fd8']].map(([y,h,t,c],i)=>[P(B(x-.4,y,-h,x+.4,y+t,h,.1),c,{cl:.6,cf:(a,b,z)=>abs(a-x)<.09||abs(b-y-t*.5)<.09?WHITE:c})]),P(U(.06,To([x-.18,5.28,0],[0,0,1],.18,.07),To([x+.18,5.28,0],[0,0,1],.18,.07),Sp([x,5.18,0],.1)),WHITE,{cl:.7})]),
 beam('#f3d6d2',{cf:(x,y)=>y<4.98?(((floor((x+9)/.45)%2)+2)%2?WHITE:'#ff5d8f'):'#f3d6d2'},.34,4.8,6.0),
 P(B(-1.1,5.9,-.42,1.1,7.55,.42,.16),'#ff5d8f',{cl:.6}),
 two(d=>P(In(.02,To([0,7.5,d*.22],[0,0,1],.55,.09),Pl([0,-1,0],-7.52)),CREAM_,{cl:.5})),
 eyes(6.98,.42,.24,.4),
 two(d=>P(Tu(.03,[[-.55,6.45,d*.44],[-.2,6.24,d*.46],[.2,6.24,d*.46],[.55,6.45,d*.44]],.08),NIGHT,{nl:1,cs:.6})),
 two(s=>P(Xf(Poly([[-.3,.35],[.3,.35],[.3,-.3],[0,-.5],[-.3,-.3]],.08,.04),[s*1.85,6.5,0],[0,0,s*.25]),YEL_,{cl:.6})),
];
const sewer=()=>[
 // two fat pipes bent over, a valve wheel, slime, and somebody's eyes in the pipe
 posts((x,s)=>[P(Tu(.02,[[x,0,0],[x,5.4,0],[x-s*.25,6.05,0],[x-s*.85,6.35,0],[x-s*1.5,6.35,0]],.4),'#4f9a54',{cl:.6,m:1}),
  P(U(0,[.35,2.4,4.5].map(y=>Cy([x,y-.16,0],[x,y+.16,0],.52,.05))),'#356a4e',{m:1}),P(Cy([x-s*1.38,6.35,0],[x-s*1.66,6.35,0],.52,.05),'#356a4e',{m:1}),
  P(U(.14,El([x-s*1.6,6.15,0],[.22,.2,.3]),Cp([x-s*1.62,6.05,0],[x-s*1.62,5.72,0],.07,.12)),SLIME,{cl:1})]),
 beam('#5c6a48',{cf:(x,y)=>y>5.3-abs(sin(x*3.1))*.4?SLIME:'#5c6a48'},.34,4.8,6.0),
 P(U(.02,To([0,7.05,0],[0,0,1],.72,.13),B(-.72,6.98,-.07,.72,7.12,.07,.04),B(-.07,6.33,-.07,.07,7.77,.07,.04),Cy([0,7.05,-.2],[0,7.05,.2],.22,.05)),RED,{cl:.7}),
 P(Cp([0,5.9,0],[0,6.4,0],.14),STEEL_,{m:1}),
 two(d=>[...eye(-.25,7.08,d*.2,.17,d,.4),...eye(.25,7.08,d*.2,.17,d,-.4)]),
];
const bunker=()=>{
 const bags=(x,s)=>Array.from({length:10},(_,i)=>P(Xf(El([0,0,0],[.5,.31,.66]),[x+(i%2?.06:-.06),.28+i*.52,0],[0,(i%2?.1:-.1)*s,0]),i%3?'#a8976a':'#93845c',{cl:.1}));
 return[
  posts(bags),
  beam('#6f6a50',{cf:(x,y)=>(y<5.06||y>5.74)&&(((floor((x+y)*2)%2)+2)%2)?YEL_:'#6f6a50'},.34,4.8,6.0),
  // a rocket that missed lies across the top
  P(U(.05,Cp([-1.5,6.55,0],[.9,6.55,0],.5),Cy([.9,6.55,0],[2.1,6.55,0],.5,.03,.05)),WHITE,{cl:.7,cf:x=>x>1.25?RED:x>-.2&&x<.15?RED:WHITE}),
  P(U(.02,Xf(Poly([[0,0],[-.75,.7],[-.75,-.7]],.07,.03),[-1.3,6.55,0]),Xf(Poly([[0,0],[-.75,.7],[-.75,-.7]],.07,.03),[-1.3,6.55,0],[PI/2,0,0])),RED,{cl:.6}),
  two(d=>[...eye(.45,6.7,d*.46,.18,d,.5),...eye(.92,6.7,d*.46,.16,d,.5)]),
  P(U(0,two(s=>B(s*1.0-.14,5.95,-.3,s*1.0+.14,6.15,.3,.05))),IRON,{m:1}),
  posts(x=>[P(Cy([x,5.2,0],[x,5.5,0],.3,.05),IRON,{m:1}),P(El([x,5.6,0],[.24,.3,.24]),'#ff4a4a',{e:1})]),
 ];
};
const baths=()=>[
 // two columns of an old bath house, water in curls, and the duck that runs the place
 posts(x=>[P(Cy([x,.4,0],[x,5.2,0],.34,.04,.28),'#f1ece0',{cl:.5,cf:(a,y,z)=>abs(((Math.atan2(z,a-x)*2.55%1)+1)%1-.5)<.1?'#d5cebc':'#f1ece0'}),P(B(x-.5,0,-.62,x+.5,.45,.62,.1),'#d5cebc'),
  P(U(.08,B(x-.5,5.2,-.62,x+.5,5.5,.62,.08),two(d=>two(s=>To([x+s*.34,5.14,d*.5],[0,0,1],.13,.08)))),'#f1ece0',{cl:.5}),
  P(U(.15,Sp([x,5.75,0],.34),Sp([x+.28,5.62,.15],.22),Sp([x-.26,5.65,-.15],.24)),'#dff8ff',{cl:1})]),
 beam('#3f9c98',{cf:(x,y)=>y>5.35+sin(x*4.2)*.2?'#dff8ff':y<4.62?'#f1ece0':'#3f9c98'},.34,4.8,6.0),
 P(U(.18,El([0,6.5,0],[.95,.6,.55]),Cp([-.7,6.6,0],[-1.25,6.95,0],.3,.1)),YEL_,{cl:.8}),
 P(Sp([.5,7.28,0],.52),YEL_,{cl:.8}),
 P(U(.06,El([1.08,7.18,0],[.32,.11,.28]),El([1.04,7.02,0],[.26,.08,.22])),ORANGE,{cl:.7}),
 two(d=>eye(.68,7.45,d*.4,.15,d,.6)),
 P(U(.1,two(s=>Sp([s*1.5,6.25,0],.26)),Sp([1.9,6.15,.1],.18),Sp([-1.9,6.1,-.1],.2)),'#dff8ff',{cl:1}),
];

// ---------- the clown's head of the circus (maps/stop/circus.ts) covers its stepped wall of blocks, in tiles that break one
// by one. A tile faces +z; its origin is on the floor under the middle of the face. FY, FZS: the edges of the tiles
const FY=[0,2,5,8,11,14.2],FZS=[-8.1,-5,-2,2,5,8.1],SKIN_='#fbf3e6',BLUE_='#3f6fd0';
const head=(c,r)=>()=>{
 const y0=FY[r],y1=FY[r+1],x0=FZS[c],x1=FZS[c+1];
 const whole=Su(.02,U(.02,Cy([0,6,-.58],[0,6,.58],8.05,.16),B(-8.08,0,-.58,8.08,2.05,.58,.16)),B(-2.92,-1,-2,2.92,4,2,.05),B(-1.92,3.5,-2,1.92,4.94,2,.05));
 const tile=In(.02,whole,Bx([(x0+x1)/2,(y0+y1)/2,0],[(x1-x0)/2+.015,(y1-y0)/2+.015,2],.02));
 const paint=(x,y,z)=>{
  const d=hypot(x,y-6);
  if(y<2.02)return ((floor(x+20)+floor(y))%2)?BLUE_:CREAM_;
  if(z<0){ // the back of the head, seen from inside the tent: curls of orange hair over a pale neck
   return d>4.4+sin(Math.atan2(y-6,x)*11)*.6?ORANGE:SKIN_}
  if((x/4.3)**2+((y-3.1)/3.1)**2<1)return RED;
  if(d>7.55)return CREAM_;
  return SKIN_;
 };
 return[P(tile,SKIN_,{cl:.35,cf:paint,nl:1,cs:1.6})];
};
// ---------- the digger that sank (maps/stop/playground.ts): origin under the middle of its body, which is 6 x 2 x 4 from y 1
const digbody=()=>{
 const S=cover(-3,1,-2,3,3,2,.16);
 return[
  P(S,'#ffd23f',{cl:.5,cf:(x,y,z)=>y<1.4?'#3d3458':'#ffd23f'}),
  P(In(.01,Of(S,.03),U(0,[-2.3,-1.8,-1.3,-.8].map(x=>B(x-.12,1.65,-4,x+.12,2.65,4,.05)))),'#3d3458',{cs:.5,nl:1}),
  P(B(-3.14,1.5,-1.5,-2.96,2.6,1.5,.07),'#f2b92e',{cl:.4}),
  P(U(0,two(s=>Cy([-3.1,2.2,s*1.05],[-3.24,2.2,s*1.05],.24,.04))),'#fff0b0',{e:1,cs:.7}),
  // a smoking pipe
  P(Cy([-1.9,3,.9],[-1.9,4.3,.9],.24,.05),IRON,{m:1}),
  P(Cy([-1.9,4.2,.9],[-1.9,4.4,.9],.31,.04),'#2d2740',{m:1}),
 ];
};
// the cab over its back end: 2 x 3 x 2, y 3..6
const digcab=()=>{
 const S=cover(1,3,-2,3,6,0,.16);
 return[
  P(S,'#ffd23f',{cl:.5}),
  P(In(.01,Of(S,.03),U(0,B(1.25,3.35,-3,2.75,5.15,1,.16),B(0,3.35,-1.75,4,5.15,-.25,.16))),GLASSY,{cl:1,m:1,cs:.6}),
  P(B(.82,5.9,-2.18,3.18,6.24,.18,.12),'#f2b92e',{cl:.4}),
  P(Sp([2,6.4,-1],.24),ORANGE,{e:1}),
  // it looks out of its own windscreen
  eye(1.6,4.6,.12,.36,1,.5),eye(2.4,4.6,.12,.36,1,-.5),
  P(Tu(.03,[[1.5,3.9,.14],[1.8,3.68,.16],[2.2,3.68,.16],[2.5,3.9,.14]],.07),NIGHT,{nl:1,cs:.6}),
 ];
};
// ---------- the banana of the theme park (maps/park.ts): its blocks run from y 3 to 9 in a slab 2 deep; the pink stem under it
const banana=()=>{
 const S=Poly([[-2.25,2.92],[1.25,2.92],[2.45,3.9],[3.15,5.3],[3.22,7.2],[3.06,9.06],[1.9,9.06],[1.78,7],[1.5,6.2],[.7,6.05],[-1.05,5.15],[-2.25,4.2]],1.08,.16);
 const stem=cover(-1,1,-1,1,3,1,.16);
 return[
  P(S,YEL_,{cl:.6,cf:(x,y)=>y>8.05||x<-1.75?'#7a4a30':YEL_}),
  P(stem,PINK_,{cl:.4}),
  P(U(0,[1.25,2.75].map(y=>B(-1.14,y-.1,-1.14,1.14,y+.1,1.14,.08))),GOLD,{m:1}),
  two(d=>[...eye(-.55,4.25,d*1.16,.34,d,.4),...eye(.3,4.4,d*1.16,.34,d,-.4),P(Tu(.04,[[-.8,3.62,d*1.11],[-.3,3.28,d*1.14],[.3,3.28,d*1.14],[.8,3.7,d*1.11]],.09),NIGHT,{nl:1,cs:.6})]),
 ];
};
// ---------- a ticket barrier over two blocks in a row (z), one high
const barrier=()=>{
 const S=cover(-.5,0,-1,.5,1,1,.16);
 return[
  P(S,'#aab4cc',{m:1,cl:.5,cf:(x,y,z)=>z>0?RED:'#aab4cc'}),
  P(B(-.62,1,-1.14,.62,1.2,1.14,.08),INK_,{cl:.4}),
  eye(-.24,1.34,.55,.19,1,.4),eye(.24,1.34,.55,.19,1,-.4),
  two(d=>P(B(d*.56-.05,.55,-.75,d*.56+.05,.75,-.15,.02),NIGHT,{nl:1})),
  two(d=>P(Sp([d*.58,.65,.4],.13),LIME,{e:1,cs:.6})),
 ];
};
// ---------- the end of a carriage 4 wide and 4 high: it looks out, lamps and buffers under it. Back on the blocks
const trainend=()=>[
 two(s=>eye(s*.75,2.3,.22,.52,1,-s*.4)),
 two(s=>P(Cy([s*1.5,.75,0],[s*1.5,.75,.3],.3,.05),'#fff0b0',{e:1,cs:.7})),
 P(B(-1.1,.75,0,1.1,1.25,.14,.06),NIGHT,{nl:1}),
 P(U(0,[-.7,-.25,.25,.7].map(x=>B(x-.16,1.03,.05,x+.16,1.22,.2,.03))),WHITE,{cs:.5}),
 two(s=>[P(Cy([s*1.25,.35,0],[s*1.25,.35,.55],.14,.03),STEEL_,{m:1}),P(Cy([s*1.25,.35,.5],[s*1.25,.35,.68],.33,.06),NIGHT)]),
 P(B(-1.9,3.4,0,1.9,3.75,.18,.08),YEL_,{cl:.5}),
];
// ---------- two wheels of a carriage and the frame between them, against its side (+x)
const bogie=()=>[
 P(B(-.05,.35,-1.35,.16,.65,1.35,.06),IRON,{m:1}),
 tyre(.14,.46,-.85,.46,.1),tyre(.14,.46,.85,.46,.1),
];
const flat=(f)=>()=>f().flat(9);
const THINGS={
 carback:[carBack,900],
 carfront:[carFront,1400],
 carcab:[carCab,900],
 ambbox:[ambbox,700],
 ambcab:[ambcab,600],
 truck:[truck,2000],
 digbody:[digbody,1600],
 digcab:[digcab,1200],
 bus:[bus,3000],
 skip:[skip,1400],
 crate:[crate,1800],
 tank:[tank,2000],
 valance:[valance,160],
 barrier:[barrier,800],
 trainend:[trainend,1200],
 bogie:[bogie,400],
 banana:[banana,1600],
};
for(const[k,f]of Object.entries({motel,junkyard,playground,graveyard,circus,park,power,hospital,tickets,platforms,tunnels,depot,mall,sewer,bunker,baths}))THINGS['gate_'+k]=[f,k=='circus'||k=='park'?4000:3200];
for(let c=0;c<5;c++)for(let r=0;r<5;r++){const x=Math.max(Math.abs(FZS[c]),Math.abs(FZS[c+1])),near=hypot(Math.max(FZS[c],-FZS[c+1],0),Math.max(FY[r]-6,6-FY[r+1],0));
 // the middle tile at the bottom is the mouth, and a corner with nothing of the head in it has no tile
 if(!(c==2&&r==0)&&(near<7.6||r==0))THINGS['face'+c+r]=[head(c,r),500,{ink:0}]}
for(const k in THINGS)THINGS[k][0]=flat(THINGS[k][0]);
