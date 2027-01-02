// The things of the kitchen, studio, ship, sky, space and mall that are built out of blocks: these hang on the blocks
// (src/maps/mapcovers.ts). Face pieces stand with z = 0 on the side of the blocks, y = 0 on the floor, front +z.
// A cover is a little fatter than its blocks. Pieces that lie edge to edge have no outline (nl), so no line is drawn
// twice: the rods on the edges draw it.
const PI=Math.PI,{sin,cos,sqrt,max,min,abs,hypot,floor}=Math,two=f=>[-1,1].map(f);
const NIGHT='#1c1230',IRON='#514868',STEEL_='#aab4cc',WHITE='#fffaf0',CREAM_='#fff0d8',GOLD='#ffb91f',YEL_='#ffd23f',RED='#e0414f',PINK_='#ff6f9e',
 LEAF='#3fae5a',MONKE='#8a5638',SKIN='#f0b98a',GLASSY='#34405e',TONGUE='#ff7aa8';
const B=(x0,y0,z0,x1,y1,z1,r=.12)=>Bx([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],r);
// an eye that looks to +z. look: where the pupil goes, -1..1
const eye=(x,y,z,r,look=0,flat=.6)=>[P(El([x,y,z],[r,r*1.08,r*flat]),WHITE,{cl:1,cs:.7}),P(El([x+look*r*.3,y-r*.08,z+r*flat*.8],[r*.48,r*.52,r*.3]),NIGHT,{nl:1,cs:.5})];
const star=(x,y,z,R,c)=>P(Xf(Poly(Array.from({length:16},(_,i)=>{const a=i/16*2*PI,q=i%2?R*.62:R;return[sin(a)*q,cos(a)*q]}),.07,.02),[x,y,z]),c,{cs:.7,cl:.4});

// ---------------------------------------- cereal boxes: 9 high, the broad sides 10 with a way in 4 wide and 5 high.
// Painted white here, tinted per box; what is grey comes out as a darker shade of it
const DARK='#a8a8a8';
const card=(a,b,y0,y1)=>[
 P(B(a,y0,-.02,b,y1,.09,.02),'#ffffff',{sk:1,nl:1,cl:.3}),
 y1>6&&y0<7?P(B(a,max(y0,6),.03,b,min(y1,7),.115,.02),CREAM_,{nl:1}):null,
 y1==9?P(Cp([a,9.05,.03],[b,9.05,.03],.11),DARK,{sk:1,cs:.7}):null,
];
const corner=(x,y0,y1)=>P(Cp([x,max(y0,.1),.02],[x,y1==9?9.05:y1,.02],.11),DARK,{sk:1,cs:.7});
// beside the way in, low: s says which side
const jamb=s=>[card(min(s*2,s*5.09),max(s*2,s*5.09),0,5),corner(s*5.05,0,5),P(Cp([s*2.02,.1,.06],[s*2.02,5,.06],.1),DARK,{sk:1,cs:.7})];
const flank=s=>[card(min(s*2,s*5.09),max(s*2,s*5.09),5,9),corner(s*5.05,5,9),star(s*3.5,7.9,.13,.9,GOLD),P(Sp([s*3.5,7.9,.2],.3),RED,{cs:.6,cl:.6})];
// over the way in: two big eyes, and teeth that make the door a mouth
const brow=()=>[
 card(-2,2,5,9),
 eye(-.82,7.3,.16,.8,.7,.45),eye(.82,7.3,.16,.8,-.7,.45),
 two(s=>P(Cp([s*.25,8.2,.2],[s*1.45,8.5,.2],.13),NIGHT,{nl:1,cs:.6})),
 P(Cp([-2.05,5.08,.08],[2.05,5.08,.08],.13),NIGHT,{cs:.7}),
 P(U(0,[-1.35,-.45,.45,1.35].map((x,i)=>B(x-.34,4.55+(i%2)*.12,.0,x+.34,5.1,.17,.12))),WHITE,{cs:.6,cl:.5}),
];
// the narrow sides: a happy bowl low, the name plate high
const side=()=>[
 card(-3,3,0,5),
 P(In(.01,El([0,2.6,.02],[2.35,1.9,.3]),Pl([0,1,0],2.55)),WHITE,{cl:.7}),
 P(Cp([-2.25,2.55,.18],[2.25,2.55,.18],.16),RED,{cs:.6,cl:.5}),
 eye(-.6,1.78,.3,.33,.5),eye(.6,1.78,.3,.33,-.5),
 P(Tu(.03,[[-.55,1.22,.3],[0,1.0,.32],[.55,1.22,.3]],.08),NIGHT,{nl:1,cs:.6}),
 P(Tu(.04,[[1.2,2.6,.16],[1.9,3.7,.16],[2.35,4.25,.16]],[.11,.12,.24]),STEEL_,{m:1,cs:.7}),
];
const sidetop=()=>[
 card(-3,3,5,9),
 P(El([0,8,.08],[2.5,.72,.16]),YEL_,{cl:.6}),
 [-1.4,0,1.4].map((x,i)=>star(x,8+(i==1?.08:0),.22,.42,i==1?RED:PINK_)),
 eye(-1,5.9,.14,.42,.4,.5),eye(1,5.9,.14,.42,-.4,.5),
];
// what is in the box, painted big: a heap of five
const AT=[[0,0],[-.95,-.45],[.9,-.5],[-.55,.7],[.65,.65]];
const flakes=()=>AT.map(([x,y],i)=>P(Xf(Di(El([0,0,0],[.62,.44,.14]),(a,b)=>.05*sin(a*9)*sin(b*9),.06),[x,y,.18],[0,0,i*1.3]),i%2?'#ffb02e':'#e8862a',{cs:.8,cl:.4}));
const pops=()=>AT.map(([x,y],i)=>P(Sp([x,y,.16],.44-(i%3)*.04),i%2?'#c98a3f':'#f2c15a',{cl:.6}));
const loops=()=>AT.map(([x,y],i)=>P(To([x,y,.2],[(i%3-1)*.15,(i%2)*.15,1],.34,.17),[RED,YEL_,'#6fd04a',PINK_,'#ff9a2a'][i],{cl:.6,cs:.8}));
// the lid: 6 across, 5 of the length, from y = 0 on the roof
const lid=()=>[
 P(B(-3.09,-.02,-2.5,3.09,.09,2.5,.02),DARK,{sk:1,nl:1,cl:.2}),
 P(In(.01,B(-2.5,.05,-2.2,2.5,.15,2.2,.04),Pl([1,0,.35],2.4),Pl([-1,0,.35],2.4)),'#d8d8d8',{sk:1,cl:.2}),
];

// ---------------------------------------- mugs: the middle of the mug is x = z = 0, its outer side 4.3 from there
const R=4.3,on=(a,y,r=R)=>[sin(a)*r,y,cos(a)*r];
const mugeyes=()=>two(s=>{const a=s*.3,turn=[0,a,0],at=on(a,3.95,R-.02);
 return[P(Xf(El([0,0,0],[.78,.86,.36]),at,turn),WHITE,{cl:1,cs:.7}),P(Xf(El([-s*.2,-.08,.28],[.36,.42,.2]),at,turn),NIGHT,{nl:1,cs:.6}),
  P(Xf(Cp([-.62,.98+s*.1,.1],[.62,.98-s*.1,.1],.14),at,turn),NIGHT,{nl:1,cs:.6})]});
const mugmouth=()=>{
 const line=[-.46,-.3,-.12,.08,.28,.46].map((a,i)=>on(a,[2.45,1.85,1.55,1.5,1.75,2.5][i],R+.03));
 return[
  P(Tu(.05,line,.16),NIGHT,{cs:.6,nl:1}),
  P(Xf(El([0,0,0],[.46,.5,.2]),on(.12,1.2,R+.02),[0,.12,0]),TONGUE,{cs:.7}),
 ];
};
// the handle: towards +x, its middle at z = .5, over the blocks from 4 to 6 out and 1 to 5 high
const handle=()=>{
 const S=Su(.06,B(3.95,.9,-.1,6.12,5.12,1.1,.32),B(3,2.08,-1,4.92,3.92,2,.3));
 return[P(S,'#ffffff',{sk:1,cl:.8}),P(In(.01,Of(S,.03),B(5.6,1.9,.38,7,4.1,.62,.05)),CREAM_,{cs:.6})];
};
const spout=()=>[
 P(Su(.08,In(.05,El([0,6.0,4.05],[1.15,1.15,1.6]),Pl([0,1,0],6.12),Pl([0,0,-1],-3.9)),El([0,6.35,4.1],[.72,.8,1.18])),'#ffffff',{sk:1,cl:.8}),
 P(El([0,4.9,5.22],[.15,.26,.15]),'#7fd0ff',{cl:1,cs:.7}),
];
const teabag=()=>[
 P(Tu(.02,[[.2,6.08,3.5],[.1,6.14,4.25],[0,5.9,4.48],[0,4.2,4.45]],.06),CREAM_,{cs:.6}),
 P(Xf(B(-.62,-.72,-.1,.62,.72,.1,.1),[0,3.45,4.42],[0,0,.12]),YEL_,{cl:.5}),
 P(Xf(El([0,0,0],[.22,.44,.07]),[0,3.4,4.54],[0,0,.7]),LEAF,{cs:.6}),
];

// ---------------------------------------- bread. Faces stand at z = 0 on the end of the loaf
const loafface=()=>[
 eye(-.95,2.5,.08,.56,.5,.5),eye(.95,2.5,.08,.56,-.5,.5),
 two(s=>P(In(.01,El([s*.95,2.5,.08],[.62,.66,.36]),Pl([s*.3,-1,0],-2.82)),'#c98a45',{cs:.6})),
 P(Tu(.03,[[-.9,1.3,.1],[-.35,.92,.12],[.35,.92,.12],[.9,1.3,.1]],.13),NIGHT,{nl:1,cs:.6}),
 two(s=>P(El([s*1.65,1.6,.02],[.42,.26,.12]),PINK_,{cs:.7,nl:1})),
];
// one cut in the crust, across the top of the loaf (half depth 3), hung from y = 0 at the top
const slash=()=>[P(Tu(.06,[[-.6,-.42,-2.2],[-.25,-.01,-1.35],[.1,.03,0],[.35,-.01,1.35],[.6,-.42,2.2]],[.1,.24,.28,.24,.1]),'#ffe2a0',{cl:.3})];
const bunface=()=>[
 eye(-1,2.75,-.05,.55,.5,.5),eye(1,2.75,-.05,.55,-.5,.5),
 P(El([0,1.55,.1],[.62,.5,.26]),NIGHT,{cs:.6}),
 P(El([0,1.28,.26],[.34,.24,.14]),TONGUE,{nl:1,cs:.6}),
 two(s=>P(El([s*1.9,1.9,-.22],[.4,.26,.14]),PINK_,{cs:.7,nl:1})),
];
// sesame on the crown of the bun, y = 0 at the very top
const seeds=()=>[[0,0],[-1.2,.5],[1.3,-.4],[-.5,-.9],[.6,.9],[-2,-.3],[2.1,.4]].map(([x,z],i)=>
 P(Xf(El([0,0,0],[.24,.11,.13]),[x,.08-(x/4)**2*.9-(z/2.6)**2*.7,z],[0,i*1.9,-x*.16]),CREAM_,{cs:.6,cl:.4}));

// ---------------------------------------- the rocket: its axis is x = z = 0, its skin 4.85 out, narrowing from y 14
const nose=()=>[
 P(Su(.1,El([0,17.9,0],[3.15,6,3.15]),B(-5,8,-5,5,17.85,5,.02)),'#ee2f78',{cl:.8}),
 P(To([0,18,0],[0,1,0],3.05,.22),GOLD,{m:1}),
 P(To([0,20.7,0],[0,1,0],2.74,.14),WHITE,{cl:.5}),
 P(U(.06,Cp([0,23.7,0],[0,24.6,0],.09),Sp([0,24.7,0],.26)),YEL_,{cl:1}),
];
const porthole=()=>{const y=11.5;return[
 P(Cy([0,y,4.3],[0,y,4.9],1.55,.1),GLASSY,{cl:1,m:1}),
 P(To([0,y,4.85],[0,0,1],1.6,.3),STEEL_,{m:1}),
 P(U(0,Array.from({length:8},(_,i)=>Sp([sin(i*PI/4)*1.6,y+cos(i*PI/4)*1.6,5.16],.11))),GOLD,{m:1,cs:.6}),
 two(s=>P(El([s*.92,y-.05,4.95],[.36,.36,.18]),MONKE,{cs:.7})),
 P(El([0,y-.18,4.95],[.9,.88,.3]),MONKE,{cl:.4}),
 P(El([0,y-.48,5.18],[.62,.46,.2]),SKIN,{cs:.7}),
 eye(-.3,y+.12,5.2,.25,.5,.5),eye(.3,y+.12,5.2,.25,-.5,.5),
 P(Tu(.02,[[-.28,y-.5,5.38],[0,y-.66,5.4],[.28,y-.5,5.38]],.05),NIGHT,{nl:1,cs:.4}),
]};
// a fin towards +x over a column of blocks 6 high, from 5 to 6 out, its middle at z = 0
const fin=()=>[
 P(Poly([[4.35,0],[6.14,0],[6.14,6.15],[5.4,6.7],[4.35,8.2]],.6,.14),'#ee2f78',{cl:.7}),
 P(Cp([6.14,.6,0],[6.14,5.8,0],.14),GOLD,{m:1}),
 two(d=>P(Sp([5.5,3,d*.58],.28),CREAM_,{cs:.6,nl:1})),
];

// ---------------------------------------- the dome of the moon: a ball of 5.65 round (0, .5, 0), four ways in
const D=5.65;
// its legs stand where the bent blocks beside a way in really end
const arch=()=>{
 const side=[[1.68,0,4.5],[1.68,1.5,4.85],[1.65,2.8,4.85],[1.45,3.7,4.3],[.85,4.25,3.9]],
  pts=[...side.map(([s,y,z])=>[-s,y,z]),[0,4.45,3.8],...[...side].reverse()];
 return[
  P(Tu(.03,pts,.3),STEEL_,{m:1}),
  P(Sp([0,4.5,4.05],.25),RED,{e:1,cs:.6}),
  two(s=>P(Sp([s*1.68,1.5,5.12],.15),YEL_,{e:1,cs:.6})),
 ];
};
const domeport=()=>{
 const n=[0,.33,.94],c=[0,2.4,5.3],q=[0,2.4+.2*n[1],5.3+.2*n[2]];
 return[
  P(Cy(c.map((v,i)=>v-n[i]*.35),c.map((v,i)=>v+n[i]*.12),.82,.05),GLASSY,{cl:1,m:1,cs:.8}),
  P(To(c.map((v,i)=>v+n[i]*.08),n,.88,.2),STEEL_,{m:1}),
  two(s=>eye(q[0]+s*.27,q[1],q[2],.22,-s*.5,.5)),
 ];
};
// the dish on top, y = 0 at the top of the ball
const dish=()=>[
 P(U(.1,Cy([0,-.3,0],[0,.25,0],.8,.1,.5),Cp([0,.2,0],[0,.9,0],.17)),IRON,{m:1}),
 P(Xf(Su(.05,El([0,0,0],[1.25,1.25,.5]),El([0,0,.42],[1.1,1.1,.42])),[0,1.7,0],[-.5,0,0]),WHITE,{cl:.7}),
 P(Tu(.03,[[0,1.6,0],[0,2.0,.8]],.06),IRON,{m:1}),
 P(Sp([0,2.04,.86],.18),RED,{e:1,cs:.6}),
 eye(-.38,1.9,.06,.24,.5),eye(.38,1.9,.06,.24,-.5),
];

// ---------------------------------------- the funnel: round already (1.62 out), 4 high. y = 0 at its foot, axis 0
const funnelrim=()=>[P(To([0,4.02,0],[0,1,0],1.38,.32),'#3a4270',{m:1})];
const funnelband=()=>[P(To([0,0,0],[0,1,0],1.66,.13),GOLD,{m:1,cs:.7})];
const funnelface=()=>[
 two(s=>{const a=s*.36,at=[sin(a)*1.62,1.55,cos(a)*1.62],t=[0,a,0];return[
  P(Xf(El([0,0,0],[.44,.5,.24]),at,t),WHITE,{cl:1,cs:.7}),P(Xf(El([-s*.12,-.04,.2],[.2,.24,.12]),at,t),NIGHT,{nl:1,cs:.5})]}),
 P(Tu(.03,[-.6,-.3,0,.3,.6].map((a,i)=>[sin(a)*1.68,[.85,.55,.45,.55,.85][i],cos(a)*1.68]),.1),NIGHT,{nl:1,cs:.6}),
];

// ---------------------------------------- the mill: axis 0, y = 0 at its foot, the tower 3 out at the foot and 2.75 at 7
const millroof=()=>{
 const S=In(.18,B(-4,6.9,-4,4,10.6,4,.05),two(s=>Pl([s,1,0],10.65*.7071)),two(s=>Pl([0,1,s],10.65*.7071)));
 // a plane has no bounds of its own (Pl says 9 each way), which would cut the top off
 S.b=[-4,6.9,-4,4,10.6,4];
 return[
  P(S,RED,{cl:.35,cf:(x,y)=>(((y*1.6)%1)+1)%1<.3?'#b73a30':'#e8433f'}),
  P(U(0,two(s=>B(s*3.5-.17,6.84,-3.67,s*3.5+.17,7.1,3.67,.1)),two(s=>B(-3.67,6.84,s*3.5-.17,3.67,7.1,s*3.5+.17,.1))),'#8d5a3a',{cl:.3}),
  P(U(.05,Cp([0,10.4,0],[0,11.2,0],.09),Sp([0,11.25,0],.24)),GOLD,{m:1}),
 ];
};
// a round window, on the side of the tower: at y 5.5, z 2.72
const millwindow=()=>[
 P(To([0,5.5,2.72],[0,0,1],.72,.17),'#c98a52',{cl:.4}),
 P(U(0,B(-.07,4.85,2.66,.07,6.15,2.86,.03),B(-.65,5.43,2.66,.65,5.57,2.86,.03)),'#c98a52',{cs:.7}),
];
const milleye=()=>[
 P(To([0,5.5,2.74],[0,0,1],.74,.17),'#c98a52',{cl:.4}),
 eye(0,5.5,2.72,.68,0,.4),
 P(In(.01,El([0,5.5,2.72],[.74,.78,.44]),Pl([.25,-1,0],-5.78)),'#c98a52',{cs:.7}),
];
// round a way in: w is half its width
const milldoor=(w,teeth)=>()=>{
 const z=s=>sqrt(2.96**2-s*s)+.02,pts=[[-w-.08,0],[-w-.08,2],[-w-.05,3.8],[-w*.6,4.15],[0,4.22],[w*.6,4.15],[w+.05,3.8],[w+.08,2],[w+.08,0]].map(([s,y])=>[s,y,z(s)]);
 return[
  P(Tu(.03,pts,.19),'#8d5a3a',{cl:.3}),
  teeth?P(U(0,[-.25,.25].map(x=>B(x-.2,3.55,2.76,x+.2,4.14,3.02,.08))),WHITE,{cs:.5}):null,
 ];
};
// the shaft the sails turn on, y = 0 at its middle, from the wall at z = 0
const millshaft=()=>[P(Cy([0,0,-.2],[0,0,1.6],.34,.08),IRON,{m:1}),P(Cy([0,0,-.1],[0,0,.22],.7,.08),'#c98a52',{cl:.3})];

// ---------------------------------------- the top of the greenhouse, y = 0 at the top of its glass
const crown=()=>[
 P(In(.05,El([0,-.9,0],[3,1.35,3]),Pl([0,-1,0],.45)),'#35c46a',{cl:.6}),
 P(To([0,-.4,0],[0,1,0],2.75,.17),WHITE,{cl:.5}),
 P(Tu(.06,[[0,.3,0],[.1,1.1,0],[-.05,1.75,0]],[.22,.17,.14]),LEAF,{cl:.4}),
 two(s=>P(Xf(El([0,0,0],[.9,.14,.46]),[s*.82,1.75+s*.1,0],[0,0,s*.4]),'#6fd04a',{cl:.7})),
 P(U(.12,[0,1,2,3,4].map(i=>Sp([cos(i*1.2566)*.34,2.25+sin(i*1.2566)*.34,0],.24))),PINK_,{cl:.6}),
 P(Sp([0,2.25,0],.3),YEL_,{cl:.7}),
 eye(-.13,2.32,.28,.11,.3),eye(.13,2.32,.28,.11,-.3),
];

// ---------------------------------------- an arcade cabinet of blocks: 2 wide, 3 high, 1 deep, front +z
const cabinet=()=>{
 const S=B(-1.08,0,-.58,1.08,3.08,.58,.16);
 return[
  P(S,'#ffffff',{sk:1,cl:.6}),
  P(In(.01,Of(S,.025),U(0,two(s=>B(s*1.1-.3,.25,-.4,s*1.1+.3,2.5,.4,.2)))),NIGHT,{cs:.7}),
  P(B(-.9,1.5,.5,.9,2.52,.65,.1),NIGHT,{nl:1}),
  P(B(-.76,1.62,.6,.76,2.4,.68,.05),'#3ad0e8',{e:1,cs:.7}),
  two(s=>P(B(s*.34-.15,2.02,.66,s*.34+.15,2.3,.71,.04),NIGHT,{e:1,cs:.5})),
  P(U(0,[-.48,-.24,0,.24,.48].map((x,i)=>B(x-.12,1.74+(i%2)*.1,.66,x+.12,1.88+(i%2)*.1,.71,.02))),NIGHT,{e:1,cs:.5}),
  P(B(-1.14,2.66,.46,1.14,3.12,.78,.12),YEL_,{cl:.6}),
  [-.62,0,.62].map(x=>P(Sp([x,2.89,.8],.13),RED,{e:1,cs:.6})),
  P(Xf(B(-1.12,-.13,-.28,1.12,.13,.28,.09),[0,1.25,.72],[.22,0,0]),IRON,{m:1}),
  P(Cp([-.55,1.32,.74],[-.62,1.66,.8],.07),STEEL_,{m:1,cs:.6}),
  P(Sp([-.62,1.7,.81],.17),RED,{cl:1,cs:.7}),
  [[.25,YEL_],[.6,'#6fd04a']].map(([x,c])=>P(El([x,1.43,.74],[.15,.09,.15]),c,{cl:1,cs:.6})),
  P(B(-.35,.4,.54,.35,.86,.63,.05),IRON,{m:1}),
  P(B(-.07,.52,.6,.07,.76,.67,.02),GOLD,{e:1,cs:.5}),
 ];
};
// ---------------------------------------- the grill of blocks, 3 x 1 x 2, and the burger of blocks on top of it
const grill=()=>{
 const S=B(-1.58,0,-1.08,1.58,1.02,1.08,.12);
 return[
  P(S,STEEL_,{m:1,cl:.4}),
  P(B(-1.4,.18,1.02,1.4,.74,1.13,.05),IRON,{m:1}),
  [-.95,-.32,.32,.95].map(x=>P(Cy([x,.46,1.06],[x,.46,1.24],.16,.05),RED,{cl:.7,cs:.7})),
 ];
};
const burger=()=>{
 const slab=(y0,y1,o=0,r=.2)=>B(-1.58-o,y0,-1.08-o,1.58+o,y1,1.08+o,r);
 return[
  P(slab(.98,1.38,0,.18),'#e8a24e',{cl:.35}),
  P(slab(1.34,1.62,.05,.13),'#6f3a26',{cl:.35}),
  P(U(.06,slab(1.58,1.7,.08,.05),[[-1.1,1],[.5,1],[1.3,-1],[-.4,-1]].map(([x,s])=>Cp([x,1.62,s*1.16],[x,1.36,s*1.17],.16,.1))),YEL_,{cl:.4}),
  P(Di(slab(1.68,1.84,.12,.07),(x,y,z)=>.05*sin(x*7)*sin(z*7),.06),'#6fd04a',{cl:.4}),
  P(U(.25,slab(1.8,2.08,-.02,.13),El([0,2.04,0],[1.6,.88,1.1])),'#f0ac52',{cl:.5}),
  [[-.7,2.76,.3],[.1,2.93,-.2],[.75,2.75,.2],[-.2,2.84,.45],[-.85,2.66,-.4]].map(([x,y,z],i)=>P(Xf(El([0,0,0],[.15,.07,.09]),[x,y,z],[0,i*1.7,-x*.35]),CREAM_,{cs:.7,nl:1})),
  eye(-.45,2.42,.93,.3,.5,.5),eye(.45,2.42,.93,.3,-.5,.5),
  P(Tu(.02,[[-.4,2.02,1.1],[0,1.9,1.16],[.4,2.02,1.1]],.07),NIGHT,{nl:1,cs:.6}),
 ];
};
// on the counter, y = 0 on its top
const fries=()=>[
 [[-.38,.1,-.1],[-.2,.34,.12],[0,.2,-.14],[.18,.38,.06],[.36,.14,-.06],[.06,.3,.2],[-.3,.24,.18]].map(([x,h,z])=>P(Xf(B(-.09,-.5,-.09,.09,.5,.09,.04),[x,.9+h,z*.9],[z*.7,0,-x*.35]),YEL_,{cl:.3,cs:.8})),
 P(Su(.02,In(.02,B(-.58,.0,-.36,.58,1.0,.36,.07),Pl([1,-.22,0],.5),Pl([-1,-.22,0],.5)),El([0,1.08,0],[.5,.22,.6])),RED,{cl:.5}),
 eye(-.19,.52,.36,.15,.5),eye(.19,.52,.36,.15,-.5),
];
const soda=()=>[
 P(Cy([0,0,0],[0,1.25,0],.38,.06,.52),WHITE,{cl:.5,cf:(x,y)=>y>.35&&y<.75?RED:WHITE}),
 P(Cy([0,1.23,0],[0,1.38,0],.56,.05),'#3aa0ff',{cl:.7}),
 P(Tu(.02,[[.05,1.3,0],[.15,1.85,0],[.5,2.05,0]],.08),PINK_,{cl:.6}),
];
const slider=()=>[
 P(Cy([0,0,0],[0,.28,0],.62,.12),'#e8a24e',{cl:.35}),
 P(Cy([0,.26,0],[0,.48,0],.67,.1),'#6f3a26',{cl:.35}),
 P(Cy([0,.46,0],[0,.57,0],.72,.05),'#6fd04a',{cl:.4}),
 P(In(.03,El([0,.56,0],[.65,.55,.65]),Pl([0,-1,0],-.55)),'#f0ac52',{cl:.5}),
 [[-.28,1.03,.1],[.2,1.06,-.15],[.05,1.08,.25]].map(([x,y,z])=>P(El([x,y,z],[.09,.05,.06]),CREAM_,{cs:.7,nl:1})),
];

const THINGS={
 jambl:[()=>jamb(-1),300],jambr:[()=>jamb(1),300],flankl:[()=>flank(-1),450],flankr:[()=>flank(1),450],brow:[brow,700],
 side:[side,700],sidetop:[sidetop,650],lid:[lid,150],
 flakes:[flakes,500],pops:[pops,350],loops:[loops,600],
 mugeyes:[mugeyes,600],mugmouth:[mugmouth,300],handle:[handle,500],spout:[spout,400],teabag:[teabag,400],
 loafface:[loafface,700],slash:[slash,150],bunface:[bunface,650],seeds:[seeds,300],
 nose:[nose,900],porthole:[porthole,1500],fin:[fin,450],
 arch:[arch,700],domeport:[domeport,600],dish:[dish,800],
 funnelrim:[funnelrim,300],funnelband:[funnelband,220],funnelface:[funnelface,600],
 millroof:[millroof,1200],millwindow:[millwindow,350],milleye:[milleye,550],
 millfront:[milldoor(1.5),350],millback:[milldoor(.5,1),400],millshaft:[millshaft,300],
 crown:[crown,1700],
 cabinet:[cabinet,1400],grill:[grill,500],burger:[burger,2000],fries:[fries,700],soda:[soda,450],slider:[slider,500],
};
for(const k in THINGS){const f=THINGS[k][0];THINGS[k][0]=()=>f().flat(9)}
