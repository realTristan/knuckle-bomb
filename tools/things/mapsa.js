// The first maps: what stood made of plain shapes in the mansion, the forest, the volcano, the studio and on the island
const PI=Math.PI,{sin,cos,abs,max,min}=Math,two=f=>[-1,1].map(f);
const IRON='#4a3f66',GOLD='#e0ae3e',WOOD_='#8a5740',DWOOD='#5a3528',BONE='#f1e8d4',TRIM='#d8cbb8',STONE_='#8d93ad',DSTONE='#6c7290',
 RED='#c0504a',TEAL='#3f8a7c',BLUE='#5a6fb0',PURPLE='#9b6fd0',PAGE='#f1ecde',NIGHT='#241a38',MAW='#5a0e2c',STEEL_='#7f8cab';
const BOOKS=[RED,TEAL,GOLD,BLUE,PURPLE,PAGE];
const lay=[-PI/2,0,0];   // a cut out lying flat: its y goes to -z
// a row of books: [left, wide, high, colour, lean]
const row=l=>{
 const out=[],f=([x,w,h,c,lean=0])=>Xf(Bx([0,h/2,0],[w/2-.008,h/2,.07],.025),[x,0,0],[0,0,lean]);
 for(let c=0;c<6;c++){const mine=l.filter(b=>b[3]==c);if(mine.length)out.push(P(U(0,mine.map(f)),BOOKS[c],{cl:.35,cs:.8}))}
 // one band across the spines of the fat ones
 out.push(P(U(0,l.filter((b,i)=>i%3==0).map(([x,w,h,c,lean=0])=>Xf(Bx([0,h*.72,.068],[w/2-.022,.028,.016],.01),[x,0,0],[0,0,lean]))),'#ffe9a8',{nl:1,cs:.6}));
 return out;
};

const THINGS={
 // ---------- books for the shelves: 0.96 m of them, the origin under the middle
 books:[()=>row([[-.41,.14,.54,0],[-.27,.13,.62,1],[-.155,.1,.46,5],[-.035,.14,.58,3],[.095,.11,.5,2],[.2,.1,.64,4],[.34,.13,.52,0,.2]]),260,{cell:.012,ink:.012}],
 books2:[()=>row([[-.4,.15,.5,4],[-.25,.12,.44,2],[-.11,.15,.64,0],[.03,.11,.56,5],[.145,.11,.6,1],[.28,.14,.46,3],[.41,.09,.55,2]]),260,{cell:.012,ink:.012}],
 // one that has had enough of the shelf: it snaps. Origin in the middle
 book:[()=>[
  P(U(0,Bx([0,-.07,0],[.26,.024,.19],.018),Xf(Bx([.26,.0,0],[.26,.024,.19],.018),[-.25,.062,0],[0,0,.14]),Cp([-.255,-.06,-.17],[-.255,-.06,.17],.035)),'#ffffff',{sk:1,cl:.4,cs:.7}),
  P(Bx([.015,-.035,0],[.235,.03,.165],.012),PAGE,{cs:.7}),
  P(U(0,[-.16,-.08,0,.08,.16].map(x=>Cp([x,-.015,.175],[x,.035,.185],.026,.006))),BONE,{cs:.5}),
  P(U(0,two(s=>El([s*.09+.02,.105,.04],[.05,.04,.05]))),'#fff27a',{e:1,cs:.5}),
  P(U(0,two(s=>El([s*.08+.02,.14,.05],[.018,.018,.024]))),NIGHT,{nl:1,cs:.45}),
 ],320,{cell:.01,ink:.01}],

 // ---------- the chandelier: hangs from the origin, a fat golden head with eight arms that hold its candles
 chandelier:[()=>{
  const arm=i=>{const a=i*PI/4,x=cos(a),z=sin(a);return Tu(.04,[[x*.3,-1.75,z*.3],[x*.8,-2.08,z*.8],[x*1.25,-2.1,z*1.25],[x*1.5,-1.9,z*1.5]],[.09,.075,.07,.065])};
  const on=f=>[0,1,2,3,4,5,6,7].map(i=>{const a=i*PI/4;return f(cos(a),sin(a),i)});
  const head=U(.12,El([0,-1.7,0],[.42,.46,.42]),Cp([0,-1.2,0],[0,-1.4,0],.12,.2),Cp([0,-2.05,0],[0,-2.38,0],.18,.06));
  const grin=In(.01,Of(head,.02),U(.02,Tu(.02,[[-.22,-1.83,.4],[0,-1.93,.42],[.22,-1.83,.4]],[.04,.07,.04])));
  return[
   P(U(0,[0,1,2,3,4].map(i=>To([0,-.14-i*.23,0],i%2?[1,0,0]:[0,0,1],.12,.045))),IRON,{m:1,cs:.7}),
   P(U(.05,head,on((x,z,i)=>arm(i))),GOLD,{m:1,cl:.8}),
   P(U(0,on((x,z)=>Cy([x*1.5,-1.93,z*1.5],[x*1.5,-1.81,z*1.5],.14,.03,.2))),GOLD,{m:1,cl:.8,cs:.8}),
   P(U(0,on((x,z,i)=>Cp([x*1.5,-1.81,z*1.5],[x*1.5,-1.55+(i%3)*.04,z*1.5],.065))),BONE,{cs:.8}),
   P(U(0,on((x,z,i)=>Cp([x*1.5,-1.43+(i%3)*.04,z*1.5],[x*1.5,-1.27+(i%3)*.04,z*1.5],.065,.012))),'#ffd34a',{e:1,cs:.7}),
   P(U(0,on((x,z)=>U(.02,Cp([x*1.12,-2.12,z*1.12],[x*1.12,-2.27,z*1.12],.025),Cp([x*1.12,-2.3,z*1.12],[x*1.12,-2.44,z*1.12],.07,.012)))),'#bfe8ff',{cl:1,e:1,cs:.7}),
   P(U(0,two(s=>El([s*.15,-1.62,.38],[.09,.1,.07]))),'#fffaf0',{cl:1,cs:.6}),
   P(U(0,two(s=>El([s*.14,-1.63,.445],[.035,.045,.03]))),NIGHT,{cs:.45,nl:1}),
   P(grin,MAW,{nl:1,cs:.45}),
  ];
 },3000,{cell:.024,ink:.022}],

 // ---------- a lamp shade: a crooked iron bell over the bulb. Origin in the bulb
 shade:[()=>{
  const bell=Su(.02,U(.1,El([0,.2,0],[.27,.2,.27]),Cy([0,.07,0],[0,.18,0],.46,.04,.25)),U(.03,El([0,.08,0],[.38,.16,.38]),Cy([0,-.2,0],[0,.08,0],.42,0)));
  return[
   P(bell,IRON,{m:1,cl:.6}),
   P(To([0,.08,0],[0,1,0],.43,.065),GOLD,{m:1,cl:.7,cs:.6}),
   P(U(.04,Cp([0,.36,0],[0,.46,0],.1,.07),Sp([0,.53,0],.085)),GOLD,{m:1,cs:.7}),
  ];
 },300,{cell:.014,ink:.016}],

 // ---------- one post of a banister: 0.9 m, origin on the floor. The rail lies on top
 baluster:[()=>[
  P(U(.035,Bx([0,.06,0],[.085,.06,.085],.02),El([0,.3,0],[.095,.19,.095]),Cp([0,.46,0],[0,.72,0],.04,.035),El([0,.74,0],[.07,.05,.07]),Bx([0,.85,0],[.075,.055,.075],.018)),TRIM,{cl:.3}),
 ],110,{cell:.014,ink:.012}],

 // ---------- a pillar of the cellar, 1 x 4 x 1 m, with somebody walled into the middle of it
 pillar:[()=>{
  const shaft=Su(.04,Bx([0,2,0],[.47,1.8,.47],.12),Tu(.01,[[-.4,.5,.49],[-.1,.9,.48],[-.22,1.25,.49]],.03),Tu(.01,[[.49,2.9,.2],[.48,2.4,-.05],[.49,2.1,.08]],.03));
  const face=U(.07,El([0,2.75,.42],[.34,.4,.16]),Cp([-.25,2.99,.53],[0,2.9,.57],.07),Cp([.25,2.99,.53],[0,2.9,.57],.07),Cp([0,2.86,.57],[0,2.66,.62],.06,.085));
  const maw=El([0,2.5,.57],[.17,.12,.1]);
  return[
   P(shaft,STONE_,{cf:(x,y,z)=>(Math.floor(y/.6)&1)?STONE_:'#99a0ba'}),
   P(U(0,Bx([0,.16,0],[.65,.16,.65],.06),Bx([0,.4,0],[.56,.1,.56],.05),Bx([0,3.85,0],[.65,.15,.65],.06),Bx([0,3.62,0],[.56,.1,.56],.05)),DSTONE),
   P(Su(.03,face,maw,two(s=>El([s*.14,2.83,.59],[.085,.07,.07]))),DSTONE),
   P(In(0,Of(face,.01),maw),NIGHT,{nl:1}),
   P(U(0,two(s=>Sp([s*.13,2.82,.525],.055))),'#ffd34a',{e:1,cs:.6}),
   P(U(0,[-.08,.08].map(x=>Cp([x,2.6,.55],[x,2.5,.57],.035,.012))),BONE,{cs:.5}),
   P(In(.015,Of(Bx([0,.16,0],[.65,.16,.65],.06),.025),U(0,El([.5,.3,.6],[.35,.18,.2]),El([-.65,.1,-.2],[.2,.22,.35]))),'#5d9a6a',{nl:1}),
  ];
 },800,{cell:.028,ink:.026}],

 // ---------- the grand piano of the ballroom. 2 x 2 m, keys to +z, and the keys are its teeth
 piano:[()=>{
  const plan=Poly([[-.96,-.78],[.96,-.78],[.96,-.25],[.9,.05],[.6,.3],[.42,.62],[.2,.9],[-.2,1.0],[-.7,.92],[-.96,.68]],.23,.08);
  const body=Su(.03,Xf(plan,[0,1.05,0],lay),Bx([0,1.2,.86],[.82,.14,.2],.04));
  const leg=(x,z)=>U(.06,El([x,.9,z],[.15,.1,.15]),Tu(.05,[[x,.9,z],[x*1.08,.5,z*1.04],[x,.14,z]],[.12,.07,.075]),El([x,.08,z+.03],[.11,.08,.13]));
  const lid=Xf(Xf(plan,[0,0,0],lay),[-.04,1.72,-.04],[0,0,.34]);
  return[
   P(body,NIGHT,{cl:.9}),
   P(U(0,leg(-.8,.6),leg(.8,.6),leg(-.35,-.72)),NIGHT,{cl:.8,cs:.8}),
   P(In(0,lid,Pl([0,1,0],9)),NIGHT,{cl:.9}),
   P(Cp([.66,1.24,.1],[.66,1.9,.1],.035),GOLD,{m:1,cs:.7}),
   P(Bx([0,1.1,.82],[.82,.05,.16],.015),PAGE,{cl:.7,cs:.8}),
   P(U(0,[-6,-5,-3,-2,-1,1,2,4,5].map(i=>Bx([i*.115,1.165,.76],[.032,.028,.09],.014))),'#14101f',{cl:.8,cs:.6}),
   P(U(0,two(s=>El([s*.42,1.07,1.0],[.17,.035,.035]))),GOLD,{m:1,cs:.5}),
   // two eyes on the front of the body, over the teeth
   P(U(0,two(s=>El([s*.3,1.42,.7],[.13,.14,.08]))),'#fffaf0',{cl:1,cs:.7}),
   P(U(0,two(s=>El([s*.27,1.4,.775],[.05,.065,.035]))),NIGHT,{nl:1,cs:.5}),
   P(U(0,two(s=>Cp([s*.16,1.52,.76],[s*.46,1.63,.72],.04))),NIGHT,{cs:.6}),
   // a candle that has run all over it
   P(U(.04,Cy([-.72,1.28,.35],[-.72,1.62,.35],.07,.02),El([-.72,1.3,.35],[.14,.04,.12])),BONE,{cs:.6}),
   P(Cp([-.72,1.7,.35],[-.72,1.82,.35],.045,.008),'#ffb02e',{e:1,cs:.5}),
   // the pedals
   P(U(0,Cp([0,.16,.4],[0,.9,.4],.045),two(s=>El([s*.1,.12,.52],[.06,.03,.14]))),GOLD,{m:1,cs:.6}),
  ];
 },2200,{cell:.022,ink:.022}],

 // ---------- a trunk in the attic, and whoever is in it still has his tongue out
 trunk:[()=>{
  const box=U(.05,Bx([0,.4,0],[.8,.36,.45],.09));
  const lid=Xf(U(.02,In(.04,Cy([-.8,0,0],[.8,0,0],.46,.08),Pl([0,-1,0],0)),Bx([0,.02,0],[.8,.06,.45],.04)),[0,.87,0],[-.07,0,0]);
  const strap=f=>In(.01,Of(f,.035),U(0,two(s=>Bx([s*.52,.7,0],[.07,1,1]))));
  return[
   P(box,'#8f4a5a',{cl:.3}),P(lid,'#a85a68',{cl:.35}),
   P(U(0,strap(box),strap(lid)),GOLD,{m:1,cl:.7,cs:.8}),
   P(U(0,two(s=>U(0,two(t=>Sp([s*.8,.08,t*.45],.085))))),GOLD,{m:1,cs:.7}),
   P(Su(.01,Bx([0,.68,.47],[.13,.15,.05],.04),U(0,Sp([0,.71,.52],.04),Bx([0,.65,.52],[.018,.06,.04],.008))),GOLD,{m:1,cl:.8,cs:.6}),
   P(U(.04,Tu(.03,[[-.28,.82,.4],[-.3,.74,.52],[-.32,.52,.5],[-.3,.38,.55]],[.07,.08,.09,.07])),'#ff7aa8',{cl:.9,cs:.6}),
   P(U(0,[-.5,-.14].map((x,i)=>Cp([x,.88,.43],[x,.76,.46],.035,.01))),BONE,{cs:.5}),
   P(U(0,two(s=>To([s*.82,.52,0],[0,0,1],.11,.035))),IRON,{m:1,cs:.6}),
  ];
 },800,{cell:.018,ink:.018}],

 // ---------- the iron post by the gate: twisted, with a claw that holds the fire at 4.1 m
 torch:[()=>{
  const twist=s=>Tu(.04,[0,1,2,3,4,5,6,7,8].map(i=>[cos(i*.9+s)*.08,.5+i*.38,sin(i*.9+s)*.08]),.06);
  return[
   P(U(.07,El([0,.1,0],[.3,.12,.3]),Cp([0,.12,0],[0,.55,0],.19,.11),twist(0),twist(PI),El([0,3.6,0],[.17,.11,.17]),Cp([0,3.6,0],[0,3.95,0],.08,.12)),IRON,{m:1,cl:.5}),
   P(U(.05,Su(.02,Cy([0,3.94,0],[0,4.18,0],.24,.04,.4),Cy([0,4.05,0],[0,4.5,0],.28,.03,.44)),[0,1,2,3].map(i=>{const a=i*PI/2+.4,x=cos(a),z=sin(a);return Tu(.03,[[x*.14,3.72,z*.14],[x*.42,3.95,z*.42],[x*.44,4.25,z*.44],[x*.34,4.42,z*.34]],[.055,.05,.045,.015])})),IRON,{m:1,cl:.5}),
   P(U(0,Sp([0,3.74,.17],.1),Bx([0,3.64,.18],[.05,.035,.05],.02)),BONE,{cs:.6}),
   P(U(0,two(s=>Sp([s*.04,3.75,.255],.027))),NIGHT,{nl:1,cs:.45}),
  ];
 },500,{cell:.022,ink:.02}],

 // ---------- the door of the cabin: the hinge at the origin, 1.9 wide and 3.7 high, with a knocker that looks back
 door:[()=>{
  const leaf=Su(.012,Bx([.95,1.85,0],[.95,1.85,.08],.04),[.47,.95,1.42].map(x=>Bx([x,1.85,.09],[.012,1.9,.03],.008)),[.47,.95,1.42].map(x=>Bx([x,1.85,-.09],[.012,1.9,.03],.008)));
  const both=f=>U(0,two(s=>f(s*.1)));
  return[
   P(leaf,'#a04f45',{cf:(x)=>(Math.floor(x/.475)&1)?'#a04f45':'#95463f'}),
   P(both(z=>U(0,[.6,3.1].map(y=>Bx([.93,y,z],[.86,.12,.045],.025)),Xf(Bx([0,0,0],[.11,1.45,.04],.025),[.95,1.85,z*.95],[0,0,.58]))),'#7a3a38',{cl:.25}),
   P(both(z=>U(0,[.6,3.1].map(y=>U(0,Bx([.3,y,z*1.4],[.3,.055,.035],.02),Sp([.62,y,z*1.4],.075))))),IRON,{m:1,cs:.7}),
   P(both(z=>U(.03,Sp([1.66,1.8,z*1.7],.11),Cy([1.66,1.8,0],[1.66,1.8,z*1.7],.06,.02))),'#e8b64a',{m:1,cl:.8,cs:.7}),
   P(El([.95,2.55,.1],[.2,.22,.08]),'#e8b64a',{m:1,cl:.6,cs:.7}),
   P(U(0,two(s=>Sp([.95+s*.075,2.6,.17],.038))),NIGHT,{nl:1,cs:.5}),
   P(To([.95,2.38,.19],[0,.25,1],.15,.035),IRON,{m:1,cs:.6}),
  ];
 },700,{cell:.028,ink:.022}],

 // ---------- a stalk of maize, 3 m, with a cob that grins. Many of them
 corn:[()=>{
  const leaf=i=>{const a=i*2.4,y=.4+i*.4,x=cos(a),z=sin(a);return Tu(.03,[[0,y,0],[x*.36,y+.42,z*.36],[x*.66,y+.4,z*.66],[x*.86,y+.08,z*.86]],[.06,.11,.085,.03])};
  return[
   P(U(.04,Tu(.03,[[0,0,0],[.04,1.5,0],[0,2.9,.05]],[.095,.075,.055]),[0,1,2,3,4,5].map(leaf)),'#95994f'),
   P(U(0,[-1,0,1].map(i=>Cp([0,2.86,.05],[i*.22,3.2-abs(i)*.08,.05+i*.08],.05,.018))),'#c9a95e'),
   P(Xf(El([0,0,0],[.13,.33,.13]),[.06,1.75,.14],[.3,0,-.2]),'#f2bf45',{cl:.5}),
   P(U(0,two(s=>Sp([.06+s*.055,1.81,.28],.032))),NIGHT,{nl:1,cs:.6}),
   P(Cp([.005,1.69,.27],[.11,1.69,.265],.022),MAW,{nl:1,cs:.6}),
  ];
 },240,{cell:.028,ink:.018}],

 // ---------- a metre of the steel leg under the platforms. Stacked; the banded one has the warning paint
 strut:[()=>[
  P(Su(.02,Bx([0,.5,0],[.46,.5,.46],.06),Bx([0,.5,.5],[.28,.34,.2],.08),Bx([0,.5,-.5],[.28,.34,.2],.08),Bx([.5,.5,0],[.2,.34,.28],.08),Bx([-.5,.5,0],[.2,.34,.28],.08)),'#647493',{m:1,cl:.3}),
  P(U(0,two(s=>U(0,Xf(Bx([0,0,0],[.045,.42,.035],.02),[0,.5,s*.31],[0,0,s*.65]),Xf(Bx([0,0,0],[.035,.42,.045],.02),[s*.31,.5,0],[s*.65,0,0])))),'#47577a',{m:1,cs:.8}),
 ],180,{cell:.022,ink:.02}],
 strut_band:[()=>{
  const band=Bx([0,0,0],[.52,.17,.52],.05),stripes=U(0,[-.34,0,.34].map(x=>U(0,Xf(Bx([0,0,0],[.07,.3,.6],.01),[x,0,0],[0,0,.7]),Xf(Bx([0,0,0],[.6,.3,.07],.01),[0,0,x],[.7,0,0]))));
  return[P(band,'#ffd23f',{cl:.4,cs:.7}),P(In(0,Of(band,.012),stripes),'#2a1d47',{nl:1,cs:.6})];
 },420,{cell:.016,ink:.018}],

 // ---------- a big round lamp on the side wall of the studio hall: origin in its middle, out is +z
 flood:[()=>[
  P(Su(.05,El([0,0,0],[1.3,1.3,.75]),Bx([0,0,.95],[2,2,.7],.05)),'#3f3566',{m:1,cl:.5}),
  P(El([0,0,.14],[1.0,1.0,.4]),'#fff3b0',{e:1}),
  P(To([0,0,.28],[0,0,1],1.12,.15),'#ffcb1f',{cl:.5}),
  P(U(0,[0,1,2,3].map(i=>Xf(Bx([0,0,0],[.5,.07,.55],.05),[sin(i*PI/2)*1.5,cos(i*PI/2)*1.5,.45],[cos(i*PI/2)*.45,0,-i*PI/2+0]))),'#241a38'),
 ],400,{cell:.05,ink:.04}],

 // ---------- the scenery of the studio: flats cut out of board and painted, a metre wide, stood in front of the cloths
 // a table mountain that frowns
 flat_mesa:[()=>{
  const f=(p,z,d)=>Xf(Poly(p,d,.008),[0,0,z]);
  return[
   P(f([[-.5,0],[.5,0],[.42,.3],[.36,.34],[.33,.72],[.24,.8],[-.26,.8],[-.33,.7],[-.36,.4],[-.44,.34]],0,.022),'#c8603f'),
   P(f([[-.34,.78],[-.3,.92],[-.14,.98],[.2,.96],[.32,.88],[.34,.74],[.18,.79],[.05,.72],[-.08,.8],[-.2,.74]],.02,.02),'#e8895a',{cs:.6}),
   P(U(0,two(s=>El([s*.14,.54,.025],[.075,.09,.022]))),'#ffe9c0',{cs:.6}),
   P(U(0,two(s=>El([s*.12,.52,.047],[.028,.038,.012]))),'#5a2a33',{nl:1,cs:.45}),
   P(U(0,two(s=>Cp([s*.05,.63,.04],[s*.23,.68,.035],.022))),'#8a3a32',{cs:.55}),
   P(Tu(.01,[[-.14,.3,.03],[0,.37,.035],[.14,.3,.03]],.028),'#8a3a32',{cs:.55}),
  ];
 },500,{cell:.007,ink:.006}],
 // a painted skyscraper with a pointed hat: 5 wide and 12.5 high at size 1
 flat_tower:[()=>{
  const win=[];for(let j=0;j<5;j++)for(const x of [-1.3,0,1.3])if((j*3+x*2+7)%5)win.push(Bx([x,1.6+j*1.75,.2],[.38,.5,.07],.04));
  return[
   P(Xf(Poly([[-2.5,0],[2.5,0],[2.15,6],[2.4,6.2],[1.9,10.2],[-1.9,10.2],[-2.4,6.2],[-2.15,6]],.17,.06),[0,0,0]),'#aaa7bd'),
   P(Xf(Poly([[-2.3,10.1],[2.3,10.1],[.35,11.7],[.12,13.4],[-.12,13.4],[-.35,11.7]],.14,.05),[0,0,0]),'#e65a92'),
   P(U(0,win),'#3a3560',{cs:.6}),
   P(El([0,10.6,.18],[.5,.5,.14]),'#ffe27a',{e:1}),
  ];
 },700,{cell:.07,ink:.07}],
 // a planet with its ring, painted on board. 11 m across at size 1, origin in the middle
 flat_planet:[()=>{
  const disc=(x,y,rx,ry,z,d)=>Xf(Poly(ring(24,a=>[x+cos(a)*rx,y+sin(a)*ry]),d,.05),[0,0,z]);
  const band=Su(0,disc(0,0,5.6,1.7,0,.17),disc(0,.28,4.1,1.0,0,2));
  return[
   P(disc(0,0,3.4,3.4,0,.14),'#ff8a5a'),
   P(U(0,disc(-1.1,1.4,.8,.7,.15,.05),disc(1.4,1.7,.45,.4,.15,.05),disc(.4,2.5,.35,.3,.15,.05)),'#d9603f',{cs:.6}),
   P(Xf(Su(0,band,Xf(Bx([0,3,0],[9,3,.09],0),[0,.1,0])),[0,0,.24],[0,0,.3]),'#4be1ff',{e:1}),
   P(U(0,two(s=>disc(s*1.0,.75,.52,.62,.17,.06))),'#fff6e6',{cs:.6}),
   P(U(0,two(s=>disc(s*.9,.68,.2,.28,.25,.035))),'#5a2a33',{nl:1,cs:.5}),
  ];
 },700,{cell:.06,ink:.06}],
 // the sun of the westerns, sweating. 7.2 across, origin in the middle
 flat_sun:[()=>{
  const cut=(p,z,d)=>Xf(Poly(p,d,.05),[0,0,z]),disc=(x,y,rx,ry,z,d)=>cut(ring(24,a=>[x+cos(a)*rx,y+sin(a)*ry]),z,d);
  return[
   P(cut(ring(24,(a,i)=>{const r=i%2?2.9:3.9;return[cos(a)*r,sin(a)*r]}),0,.1),'#ff9a3c'),
   P(disc(0,0,2.75,2.75,.1,.1),'#ffe27a'),
   P(U(0,two(s=>disc(s*.95,.55,.55,.45,.21,.05))),'#fff6e6',{cs:.6}),
   P(U(0,two(s=>disc(s*.85,.45,.2,.24,.28,.03))),'#5a2a33',{nl:1,cs:.5}),
   P(U(0,two(s=>Cp([s*.35,1.25,.24],[s*1.5,1.05,.24],.13))),'#c8603f',{cs:.6}),
   P(cut([[-1.25,-.65],[1.25,-.65],[.8,-1.4],[0,-1.65],[-.8,-1.4]],.21,.06),'#8a3a32',{cs:.6}),
   P(Cp([1.9,.2,.3],[1.9,-.35,.3],.06,.22),'#9fe0ff',{cl:.9,cs:.6}),
  ];
 },600,{cell:.045,ink:.045}],

 // ---------- a hollow in the split trunk with somebody at home. Origin in its middle, out is +z, half of it in the bark
 hollow:[()=>{
  const lip=Tu(.05,ring(12,a=>[cos(a)*.27+(a>3.4&&a<4.2?-.04:0),sin(a)*.38,.06]).concat([[.27,0,.06]]),.085);
  return[
   P(El([0,0,0],[.27,.38,.1]),'#160e28'),
   P(lip,'#5c4870',{cs:.8}),
   P(U(0,two(s=>El([s*.1,.06,.09],[.075,.085,.05]))),'#fff27a',{e:1,cs:.6}),
   P(U(0,two(s=>El([s*.09,.045,.135],[.025,.04,.018]))),NIGHT,{nl:1,cs:.45}),
  ];
 },400,{cell:.016,ink:.018}],

 // ---------- a wine rack that turns: 3 wide, 4 high, the bottoms of the bottles show on both faces
 winerack:[()=>{
  const at=f=>[0,1,2,3].flatMap(i=>[0,1,2].flatMap(j=>two(s=>f(-1.02+i*.68,.75+j*1.15,s,(i+j*4)))));
  const holes=[0,1,2,3].flatMap(i=>[0,1,2].map(j=>Cy([-1.02+i*.68,.75+j*1.15,-.6],[-1.02+i*.68,.75+j*1.15,.6],.27,.02)));
  const board=Su(.02,Bx([0,2,0],[1.5,2,.28],.07),two(s=>Bx([0,1.9,s*.45],[1.36,1.76,.22],.06)));
  const glass=(k,c)=>P(U(0,at((x,y,s,n)=>[x,y,s,n]).filter(q=>(q[3]%5==0)==(k==1)).map(([x,y,s])=>Cp([x,y,s*.06],[x,y,s*.21],.2))),c,{cl:1});
  return[
   P(board,WOOD_,{cl:.25}),
   P(U(0,[.17,1.33,2.48,3.63].map(y=>Bx([0,y,0],[1.44,.07,.27],.025)),[-1.36,-.68,0,.68,1.36].map(x=>Bx([x,1.9,0],[.05,1.74,.25],.02))),DWOOD),
   glass(0,'#3f8a5c'),glass(1,'#c0504a'),
   P(U(0,at((x,y,s)=>Sp([x,y,s*.38],.075))),GOLD,{m:1,cs:.7}),
  ];
 },1500,{cell:.032,ink:.028}],

 // ---------- a post of the rope bridge: 2.1 m of crooked timber with the rope wound round its head
 pole:[()=>[
  P(Su(.02,Tu(.03,[[0,0,0],[.03,1,0],[-.02,1.95,.02]],[.2,.16,.17]),El([.06,2.12,0],[.1,.08,.2])),'#7a4c3a',{cl:.2}),
  P(U(0,[1.4,1.52,1.64].map(y=>To([.005,y,.006],[.04,1,0],.17,.06))),'#cdb48a',{cs:.6}),
  P(Cp([.15,1.5,.08],[.24,1.12,.14],.045,.02),'#cdb48a',{cs:.6}),
 ],260,{cell:.018,ink:.018}],

 // ---------- the pad under the rocket: a ring of concrete, 7.4 across and 1 high, hazard paint on its rim
 launchpad:[()=>{
  const pad=Cy([0,0,0],[0,1,0],3.7,.14,3.42);
  return[
   P(pad,'#4d4069',{cf:(x,y,z)=>y>.66&&y<.9&&Math.hypot(x,z)>3.2?(Math.floor(Math.atan2(z,x)*9/PI+20)&1?'#ffd23f':'#2a1d47'):'#4d4069'}),
   P(U(0,ring(8,a=>Xf(Bx([0,0,0],[.28,.5,.16],.08),[sin(a)*3.58,.46,cos(a)*3.58],[0,a,0]))),'#8d93ad',{m:1}),
   P(U(0,ring(8,a=>Sp([sin(a+PI/8)*3.6,.36,cos(a+PI/8)*3.6],.13))),'#ff6a50',{e:1,cs:.7}),
  ];
 },900,{cell:.07,ink:.045}],
};
