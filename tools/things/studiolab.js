// The film studio (src/maps/studio.ts) and the volcano lab (src/maps/volcano.ts)
const PI=Math.PI,{sin,cos,atan2,hypot,abs,max,min}=Math,two=f=>[-1,1].map(f);
const NIGHT='#1c1230',RED='#e23a2b',GOLD='#ffb91f',WHITE='#fffaf0',STEEL_='#aab4cc',IRON='#4a3668',BODY='#3f5c96',WOODEN='#a8663c',DARKWOOD='#6e3c24',ORANGE_='#ff7a2e',ALU='#dfe4f2',GOO='#4fe07a',WEED='#1f9a63';
// worn paint: chips on the surface of f, [x,y,z,wide,high,deep]
const chips=(f,l,c='#f2dfe6')=>P(In(0,Of(f,.012),U(0,l.map(([x,y,z,a,b,d=a])=>El([x,y,z],[a,b,d])))),c,{nl:1,cs:.6});

// ---------- the drill. Two fat flutes wound round a dark shaft
const flute=turn=>{const p=[];for(let i=0;i<=33;i++){const a=turn+i*PI/6,y=1.35+i*.25;p.push([sin(a)*.94,y,cos(a)*.94])}return Tu(.04,p,.31)};

const THINGS={
 // ---------- the film camera: one big eye that has seen too many takes. Lens to +z
 camera:[()=>{
  const B=U(.22,Bx([0,3.02,-.08],[.5,.55,.8],.25),El([0,3.02,-.55],[.54,.5,.42]));
  const leg=a=>Tu(.05,[[sin(a)*.18,2.36,cos(a)*.18],[sin(a)*.78,.1,cos(a)*.78]],[.11,.085]);
  const reel=z=>Su(.02,Cy([-.13,4.1,z],[.13,4.1,z],.51,.07),ring(5,a=>Cy([-.3,4.1+cos(a)*.29,z+sin(a)*.29],[.3,4.1+cos(a)*.29,z+sin(a)*.29],.115,.02)));
  const A=[PI/3,PI,-PI/3];
  return[
   P(U(.03,A.map(leg)),WOODEN,{cl:.3}),
   P(U(0,A.map(a=>El([sin(a)*.79,.09,cos(a)*.79],[.17,.11,.17]))),NIGHT,{cl:.6}),
   P(U(.03,To([0,1.15,0],[0,1,0],.51,.045),Cy([0,2.24,0],[0,2.5,0],.3,.06,.36)),IRON,{m:1,cl:.5}),
   P(Tu(.03,[[-.2,2.4,-.2],[-.5,2.18,-.75],[-.62,1.98,-1.05]],[.06,.055,.055]),STEEL_,{m:1}),P(Cp([-.6,2.0,-1.02],[-.7,1.86,-1.22],.105),NIGHT,{cl:.6}),
   P(B,BODY,{cl:.55,sk:1}),
   P(In(.02,Of(B,.022),Bx([0,3.02,-.3],[1,.1,2],.01),Bx([0,3.02,-.35],[2,2,.5],.05)),GOLD,{m:1,cl:.6}),
   // the eye: a hood, dark glass, a glint and a lid that is nearly shut
   P(Su(.03,U(.08,Cy([0,3.0,.55],[0,3.0,1.15],.36,.08),Cy([0,3.0,1.0],[0,3.0,1.48],.4,.07,.55)),Cy([0,3.0,1.18],[0,3.0,2],.43,.03)),ALU,{m:1,cl:.6}),
   P(El([0,3.0,1.18],[.41,.41,.17]),NIGHT,{cl:1}),
   P(El([0,2.95,1.32],[.2,.22,.08]),'#4be1ff',{cl:1,cs:.6}),
   P(El([0,2.93,1.385],[.11,.13,.05]),NIGHT,{nl:1,cs:.5}),
   P(Sp([-.1,3.04,1.4],.055),WHITE,{e:1,cs:.4}),
   P(In(.03,El([0,3.0,1.21],[.45,.45,.25]),Pl([0,-1,-.2],-3.36)),BODY,{cl:.5,sk:1,cs:.6}),
   // two reels, as ears
   P(U(0,reel(-.56),reel(.5)),'#ee2f78',{cl:.5,cs:.8}),
   P(U(0,[-.56,.5].map(z=>Cy([-.18,4.1,z],[.18,4.1,z],.13,.05))),GOLD,{m:1,cl:.8,cs:.7}),
   P(U(.04,[-.56,.5].map(z=>Cp([0,3.45,z*.75],[0,3.68,z],.14,.11))),IRON,{m:1}),
   // a lamp that says it is rolling
   P(Cy([0,3.5,.48],[0,3.66,.48],.13,.04),NIGHT),P(El([0,3.72,.48],[.105,.12,.105]),'#ff3b3b',{e:1,cs:.6}),
   // the crank, with a banana for a handle
   P(U(.04,Cy([.46,2.9,-.4],[.66,2.9,-.4],.17,.05),Tu(.03,[[.62,2.9,-.4],[.66,2.62,-.17]],.065)),STEEL_,{m:1,cl:.5,cs:.8}),
   P(Tu(.02,[[.66,2.62,-.17],[.84,2.58,-.17],[1.0,2.64,-.14],[1.1,2.8,-.1]],[.075,.105,.095,.045]),'#ffd52e',{cl:.6,cs:.7}),
   P(Sp([1.12,2.83,-.09],.06),'#6e3c24',{cs:.6}),
   chips(B,[[.5,3.5,-.5,.2,.1],[-.52,2.6,.3,.12,.09],[.5,2.55,.4,.1,.07]],'#b9c8ee'),
  ]},2200,{cell:.028,ink:.035}],

 // ---------- the water tower: crooked legs under the tank (extra_watertank), with a tap that never shuts
 towerlegs:[()=>{
  const at=(sx,sz,y)=>{const bow=sin(y/8*PI)*.13;return[sx*(2.52-y*.025+bow*sx*sz*.5),y,sz*(2.52-y*.025-bow*.4)]};
  const posts=[];for(const sx of[-1,1])for(const sz of[-1,1])posts.push(Tu(.06,[0,2.7,5.4,8].map(y=>at(sx,sz,y)),[.3,.26,.25,.24]));
  const side=[[[-1,1],[1,1]],[[1,1],[1,-1]],[[1,-1],[-1,-1]],[[-1,-1],[-1,1]]];
  const braces=side.flatMap(([a,b],i)=>[[.9,4.1],[4.4,7.4]].flatMap(([lo,hi],j)=>{
   const p=Cp(at(...a,lo),at(...b,hi),.13),q=Cp(at(...b,lo),at(...a,hi),.13);
   return i==0&&j==0?[p,Cp(at(...b,lo),[-.6,1.5,2.4],.13,.11)]:[p,q]}));
  return[
   P(U(.05,posts),WOODEN,{cl:.2}),
   P(U(0,braces),DARKWOOD,{cl:.15}),
   P(U(.06,side.map(([a,b])=>Cp(at(...a,7.75),at(...b,7.75),.25))),WOODEN,{cl:.2}),
   P(U(0,side.map(([a])=>Bx([a[0]*2.52,.18,a[1]*2.52],[.46,.2,.46],.1))),'#a9a4be'),
   P(U(0,side.flatMap(([a])=>[2.7,5.4].map(y=>To(at(...a,y),[0,1,0],.27,.07)))),IRON,{m:1,cl:.5,cs:.8}),
   // a pipe down one leg, its tap, and the bucket that gave up catching
   P(Tu(.04,[[1.3,7.9,1.3],[1.9,7.0,2.1],[2.1,5.4,2.68],[2.18,3.4,2.72],[2.18,3.1,3.0]],.1),STEEL_,{m:1,cl:.5,cs:.8}),
   P(U(.03,To([2.18,3.38,3.02],[0,1,0],.24,.055),Cp([2.18,3.12,3.0],[2.18,3.38,3.02],.07),Cp([1.96,3.38,3.02],[2.4,3.38,3.02],.045)),RED,{cl:.6,cs:.7}),
   P(Su(.03,Cy([2.18,1.7,3.0],[2.18,2.4,3.0],.34,.05,.46),Cy([2.18,2.15,3.0],[2.18,3,3.0],.38,.02)),STEEL_,{m:1,cl:.4,cs:.8}),
   P(Tu(.02,[[1.74,2.38,3.0],[2.18,2.86,3.02],[2.62,2.38,3.0]],.05),IRON,{cs:.7}),
   P(U(.05,El([2.18,2.26,3.0],[.38,.08,.38]),El([2.18,2.86,3.02],[.09,.14,.09]),El([2.46,2.05,3.36],[.08,.17,.08])),'#4be1ff',{cl:1,cs:.6}),
   chips(U(.05,posts),[[2.5,1.4,2.6,.15,.5],[-2.4,3.8,2.4,.2,.4],[2.4,6.3,-2.4,.15,.3],[-2.5,1.0,-2.6,.2,.4]],'#d99a62'),
  ]},1700,{cell:.055,ink:.05}],

 // ---------- a film lamp, its middle at the origin, lens to +z. The same head on the girders and on the stands
 spot:[()=>{
  const B=U(.2,Cy([0,0,-.55],[0,0,.5],.74,.15,.92),El([0,0,-.55],[.72,.72,.45]));
  const door=(a,w)=>Xf(Bx([0,.27,0],[w,.3,.045],.04),[sin(-a)*.86,cos(a)*.86,.74],[0,0,a]);
  return[
   P(Su(.03,B,[-.22,.08].map(z=>To([0,0,z-.25],[0,0,1],.92,.06))),BODY,{cl:.55,sk:1}),
   P(Su(.02,Cy([0,0,.4],[0,0,.78],1.0,.08),Cy([0,0,.62],[0,0,1],.8,.02)),ALU,{m:1,cl:.6}),
   P(El([0,0,.6],[.82,.82,.18]),'#fff3b0',{e:1}),
   // barn doors, none of them straight
   P(U(0,[0,1,2,3].map(i=>Xf(door(i*PI/2+[.06,-.04,0,.05][i],i%2?.46:.56),[0,0,0]))),'#2c2748',{cl:.35}),
   P(U(0,two(s=>Cy([s*.7,0,0],[s*1.06,0,0],.2,.06))),GOLD,{m:1,cl:.7,cs:.8}),
   P(Tu(.04,[[0,.2,-.93],[0,.62,-1.12],[.3,.9,-.8]],.075),NIGHT,{cs:.8}),
   // a moth that got what it wanted
   P(U(.03,two(s=>[Xf(El([0,0,0],[.22,.13,.05]),[.22+s*.19,.27,.775],[0,0,s*.45]),Xf(El([0,0,0],[.14,.09,.05]),[.22+s*.13,.08,.775],[0,0,-s*.6])])),'#a8815e',{cs:.5}),
   P(U(.04,El([.22,.19,.8],[.062,.19,.065]),two(s=>Tu(.01,[[.22,.34,.8],[.22+s*.14,.5,.8]],.028))),'#4a2c22',{cs:.5}),
  ]},900,{cell:.03,ink:.04}],
 // what holds it: arms to the sides of the head, and a stem down to y -1.9. Turned over it hangs from a girder
 yoke:[()=>[
  P(Tu(.08,[[-1.12,.04,0],[-1.14,-.75,0],[-.65,-1.24,0],[0,-1.34,0],[.65,-1.24,0],[1.14,-.75,0],[1.12,.04,0]],.11),IRON,{m:1,cl:.5}),
  P(Cp([0,-1.34,0],[0,-1.94,0],.16,.14),IRON,{m:1,cl:.5}),
  P(U(0,two(s=>Cy([s*1.04,0,0],[s*1.32,0,0],.2,.07))),RED,{cl:.6,cs:.8}),
 ],300,{cell:.035,ink:.04}],
 // a pole, three sandbags and the cable nobody taped down
 stand:[()=>{
  const bag=(x,y,z,t)=>Xf(U(.14,El([0,0,0],[.44,.16,.25]),two(s=>Sp([s*.36,0,0],.14))),[x,y,z],[0,t,0]);
  return[
   P(U(.04,Cy([0,0,0],[0,2.3,0],.15,.04),Cy([0,2.2,0],[0,4.5,0],.1,.03)),STEEL_,{m:1,cl:.5}),
   P(U(.03,ring(3,a=>Tu(.04,[[0,.9,0],[sin(a)*.72,.08,cos(a)*.72]],[.08,.07]))),IRON,{m:1}),
   P(U(0,bag(.38,.17,.14,-.9),bag(-.4,.17,.08,1.0),bag(0,.2,-.42,.05)),'#d9b26a',{cl:.1}),
   P(Cy([0,2.16,0],[0,2.44,0],.22,.07),GOLD,{m:1,cl:.6,cs:.8}),
   P(Tu(.03,[[.1,4.3,0],[.3,3.4,.05],[.12,2.3,.1],[.32,1.1,.1],[.62,.08,.46],[1.05,.06,.35]],.055),NIGHT,{cs:.8}),
  ]},550,{cell:.028,ink:.03}],

 // ---------- the saucer, a prop: a rim round the deck of blocks (y 5 to 6), a belly under it. Origin on the floor under its middle
 ufo:[()=>{
  const belly=In(.1,El([0,5.08,0],[5.55,1.35,5.55]),Pl([0,1,0],5.08));
  const rim=U(.18,To([0,5.48,0],[0,1,0],5.7,.47),Su(.05,Cy([0,5.0,0],[0,5.4,0],5.7,.1),Cy([0,4,0],[0,7,0],5.2,.05)));
  const on=(a,r,y)=>[sin(a)*r,y,cos(a)*r],tape=(a,y,t,l)=>Xf(Bx([0,0,0],[l,.13,.14],.05),on(a,6.13,y),[0,a,t]);
  const win=a=>on(a,3.9,4.22);
  return[
   P(belly,'#aab6d8',{cl:.6,m:1}),
   P(rim,'#dfe4f2',{cl:.7,sk:1}),
   P(In(.04,Of(rim,.03),Bx([0,5.22,0],[7,.09,7],.02)),'#ee2f78',{cl:.5,nl:1,cs:.8}),
   P(U(0,ring(16,a=>Sp(on(a,6.15,5.52),.23))),'#ffe27a',{e:1,cs:.6}),
   // the hatch, and the light that beams nobody up
   P(U(.1,To([0,3.8,0],[0,1,0],1.5,.2),Cy([0,3.8,0],[0,4.2,0],1.5,.1)),IRON,{m:1,cl:.5}),
   P(El([0,3.76,0],[1.05,.3,1.05]),'#7dffb0',{e:1}),
   // portholes, and a banana in one of them who is the whole crew
   P(U(0,[0,1,2,3,4].map(i=>To(win(i*PI*2/5),on(i*PI*2/5,.75,-.66),.46,.12))),GOLD,{m:1,cl:.7,cs:.8}),
   P(U(0,[0,1,2,3,4].map(i=>Sp(on(i*PI*2/5,3.68,4.38),.48))),'#2a2258',{cl:1}),
   P(Tu(.04,[on(-.08,4.12,3.94),on(.01,4.2,4.2),on(.06,4.14,4.46)],[.1,.17,.08]),'#ffd52e',{cl:.6,cs:.6}),
   P(U(0,two(s=>Sp(on(.01+s*.022,4.36,4.28),.062))),NIGHT,{cs:.5,nl:1}),
   // gaffer tape holds it together
   P(U(0,tape(.9,5.4,.7,.5),tape(.9,5.4,-.7,.5),tape(2.6,5.36,.5,.55),tape(4.3,5.45,-.4,.6),tape(5.6,5.4,.9,.45),tape(5.6,5.4,-.5,.4)),'#8d93a6',{cs:.6}),
   // its price tag is still on
   P(Tu(.02,[on(-.75,6.0,5.1),on(-.75,6.14,4.6),on(-.75,6.1,4.15)],.045),NIGHT,{cs:.6}),
   P(Su(.02,Xf(Poly([[-.38,-.48],[.38,-.48],[.38,.22],[0,.55],[-.38,.22]],.07,.04),on(-.75,6.1,3.8),[0,-.75,.12]),Sp(on(-.75,6.1,4.13),.1)),'#fff0c8',{cl:.3,cs:.6}),
  ]},4000,{cell:.075,ink:.06}],
 // one of its three legs: a knee, a piston, more tape. Out is +z
 ufoleg:[()=>[
  P(U(.08,Tu(.05,[[0,.3,.06],[0,2.45,.34]],[.2,.27]),Tu(.05,[[0,2.45,.34],[0,4.7,-.05]],[.33,.42])),ALU,{m:1,cl:.6}),
  P(Tu(.03,[[0,1.35,-.18],[0,3.5,-.3]],.11),STEEL_,{m:1,cl:.5,cs:.8}),
  P(U(0,Cp([0,1.35,-.18],[0,1.35,.2],.08),Cp([0,3.5,-.3],[0,3.5,.14],.08)),IRON,{m:1,cs:.8}),
  P(Sp([0,2.45,.34],.44),'#ee2f78',{cl:.6}),
  P(U(0,two(s=>Cy([s*.32,2.45,.34],[s*.54,2.45,.34],.17,.06))),GOLD,{m:1,cl:.7,cs:.8}),
  P(U(.12,Cy([0,.05,0],[0,.3,0],.72,.1,.5),Sp([0,.32,.05],.27)),IRON,{m:1,cl:.5}),
  P(U(0,ring(4,a=>Sp([sin(a+PI/4)*.5,.28,cos(a+PI/4)*.5],.1))),GOLD,{m:1,cs:.7}),
  P(U(0,Xf(To([0,0,0],[0,1,0],.33,.085),[0,3.02,.24],[-.4,0,.14]),Xf(To([0,0,0],[0,1,0],.37,.085),[0,3.28,.19],[-.1,0,-.16])),'#8d93a6',{cs:.6}),
 ],600,{cell:.035,ink:.04}],

 // ---------- the drill, 3 across and 17 high: a screw in the pit, an angry motor over the middle deck, a beacon on top.
 // Two things, the screw and the head. The guide rails round it are plain beams in the map
 drill:[()=>[
   // the screw and its bit
   P(Cy([0,1.2,0],[0,10.6,0],.82,.1),IRON,{m:1,cl:.5}),
   P(flute(0),ALU,{m:1,cl:.8}),P(flute(PI),STEEL_,{m:1,cl:.8}),
   P(Cy([0,.02,0],[0,1.4,0],.1,.05,1.15),ALU,{m:1,cl:.8}),
   P(U(0,[1.6,9.9].map(y=>U(.08,Cy([0,y-.34,0],[0,y+.34,0],1.48,.14),ring(4,a=>Sp([sin(a)*1.42,y,cos(a)*1.42],.22))))),ORANGE_,{cl:.5}),
  ],2800,{cell:.065,ink:.06}],
 drillhead:[()=>{
  const motor=U(.25,Cy([0,10.5,0],[0,13.3,0],1.36,.4),Bx([0,11.9,0],[1.06,1.2,1.06],.35));
  const face=s=>{const f=(x,y,d)=>[s*x,y,s*d];return[
   P(U(0,two(e=>El(f(e*.42,12.35,1.3),[.3,.31,.16]))),WHITE,{cl:1,cs:.7}),
   P(U(0,two(e=>Sp(f(e*.36,12.28,1.45),.12))),NIGHT,{cs:.5,nl:1}),
   P(U(0,two(e=>Cp(f(e*.1,12.52,1.47),f(e*.78,12.86,1.36),.14,.1))),'#2a1d47',{cs:.8}),
   P(Bx(f(0,11.35,1.31),[.72,.38,.12],.1),NIGHT,{cl:.3}),
   P(U(0,[-.48,-.16,.16,.48].flatMap(x=>[[x,11.61,11.44],[x+.04,11.09,11.26]]).map(([x,a,b])=>Cp(f(x,a,1.43),f(x,b,1.45),.105,.03))),WHITE,{cl:.5,cs:.6}),
  ]};
  const dial=s=>{const q=(y,z,d)=>[s*d,y,z];return[
   P(To(q(12,0,1.37),[1,0,0],.4,.11),GOLD,{m:1,cl:.8,cs:.8}),P(Cy(q(12,0,1.1),q(12,0,1.4),.4,.03),WHITE,{cl:.5}),
   P(Cp(q(12,0,1.43),q(12.22,s*.19,1.43),.05,.03),RED,{cs:.4,nl:1}),P(Sp(q(12,0,1.43),.08),NIGHT,{cs:.5,nl:1}),
  ]};
  return[
   P(motor,BODY,{cl:.55,sk:1}),
   P(U(0,[10.65,13.15].map(y=>To([0,y,0],[0,1,0],1.34,.14))),GOLD,{m:1,cl:.7}),
   ...face(1),...face(-1),...dial(1),...dial(-1),
   // up through the crown: a neck, a green beacon in its cage, a plate for the lamp
   P(U(.15,Cy([0,13.2,0],[0,14.2,0],1.0,.15,.8),Cy([0,14.1,0],[0,15.25,0],.72,.08),Cy([0,15.15,0],[0,15.5,0],.95,.1)),IRON,{m:1,cl:.5}),
   P(El([0,15.95,0],[.62,.75,.62]),'#7dffb0',{e:1}),
   P(U(.05,ring(4,a=>Tu(.04,[[sin(a)*.82,15.4,cos(a)*.82],[sin(a)*.84,16.2,cos(a)*.84],[sin(a)*.5,16.85,cos(a)*.5],[0,16.95,0]],.085)),To([0,16.05,0],[0,1,0],.83,.07),Cy([0,16.82,0],[0,17.05,0],.34,.07)),GOLD,{m:1,cl:.7,cs:.7}),
   chips(motor,[[1.1,13,1,.3,.14],[-1.25,10.9,.7,.25,.2],[-.9,13,-1.1,.2,.16]],'#b9c8ee'),
  ]},3200,{cell:.05,ink:.055}],

 // ---------- the warning lamps: a post, a grumpy cup with a cage, and the dome that blinks (its own part, middle at 0)
 post:[()=>[
  P(U(.05,Cy([0,0,0],[0,.14,0],.44,.05),Cy([0,.1,0],[0,1.2,0],.12,.03)),IRON,{m:1,cl:.5}),
  P(U(0,ring(4,a=>Sp([sin(a+PI/4)*.31,.15,cos(a+PI/4)*.31],.07))),STEEL_,{m:1,cs:.7}),
  P(Su(.02,Cy([0,.42,0],[0,.76,0],.17,.06),[0]
   .map(()=>Bx([0,.59,0],[.4,.05,.4],.01))),GOLD,{cl:.5,cs:.8}),
 ],200,{cell:.022,ink:.025}],
 cage:[()=>{
  const cup=U(.1,Cy([0,-.66,0],[0,-.34,0],.4,.1,.6),Cy([0,-.4,0],[0,-.22,0],.6,.06));
  return[
   P(cup,'#ffcb1f',{cl:.55}),
   P(U(0,ring(4,a=>Tu(.03,[[sin(a+PI/4)*.57,-.28,cos(a+PI/4)*.57],[sin(a+PI/4)*.6,.18,cos(a+PI/4)*.6],[sin(a+PI/4)*.36,.52,cos(a+PI/4)*.36],[0,.6,0]],.05)),To([0,.1,0],[0,1,0],.6,.045),Sp([0,.62,0],.11)),IRON,{m:1,cl:.6,cs:.8}),
   P(U(0,two(s=>El([s*.16,-.44,.5],[.105,.1,.07]))),WHITE,{cl:1,cs:.6}),
   P(U(0,two(s=>Sp([s*.14,-.45,.565],.045))),NIGHT,{cs:.5,nl:1}),
   P(U(0,two(s=>Cp([s*.04,-.38,.56],[s*.28,-.29,.54],.05,.035))),NIGHT,{cs:.6,nl:1}),
   P(Tu(.02,[[-.12,-.6,.46],[0,-.56,.48],[.12,-.6,.46]],.032),NIGHT,{cs:.5,nl:1}),
  ]},600,{cell:.018,ink:.022}],
 dome:[()=>[
  P(Di(U(.1,Cy([0,-.3,0],[0,.08,0],.45,.04),El([0,.06,0],[.45,.42,.45])),(x,y,z)=>.018*cos(atan2(z,x)*12),.02),'#ffffff',{cl:1}),
 ],260,{cell:.025,ink:.018}],

 // ---------- a vat of green goo with somebody in it, 3 across and 4.6 high. Glass is shiny green, nothing is see through
 vat:[()=>{
  const glass=U(.2,Cy([0,1.2,0],[0,3.5,0],1.25,.3),El([0,3.4,0],[1.22,.62,1.22]));
  const onz=(x,y,o=0)=>onto(glass,[x,y,4],[x*.6,y,0],o);
  return[
   P(U(.15,Cy([0,0,0],[0,.34,0],1.5,.1),Cy([0,.2,0],[0,1.25,0],1.22,.1,1.38),Cy([0,1.1,0],[0,1.4,0],1.42,.1)),IRON,{m:1,cl:.5}),
   P(U(0,ring(8,a=>Sp([sin(a+.39)*1.38,.86,cos(a+.39)*1.38],.13))),STEEL_,{m:1,cs:.7}),
   P(glass,GOO,{cl:1}),
   // one eye, looking at whoever is looking
   P(El(onz(0,2.75,-.18),[.5,.52,.34]),WHITE,{cl:1,cs:.8}),
   P(El(onz(.04,2.7,.13),[.21,.24,.1]),NIGHT,{cl:1,cs:.6,nl:1}),
   P(Sp(onz(-.04,2.8,.22),.07),WHITE,{e:1,cs:.5}),
   P(Tu(.04,[onz(-.6,3.05,.03),onz(-.2,3.38,.06),onz(.25,3.36,.06),onz(.6,3.1,.03)],[.09,.14,.14,.09]),WEED,{cl:.6,cs:.8}),
   // arms pressed on the glass
   P(U(0,Tu(.06,[onz(-.15,2.2,0),onz(-.6,1.8,.06),onz(-.95,2.0,.06),onz(-1.0,2.45,.05),onz(-.8,2.6,.05)],[.22,.18,.14,.1,.07]),Tu(.06,[onz(.18,2.18,0),onz(.45,1.65,.06),onz(.85,1.6,.06),onz(1.05,1.9,.05),onz(.9,2.05,.05)],[.2,.17,.13,.09,.06])),WEED,{cl:.6,cs:.8}),
   P(U(0,[[.75,3.2,.13],[.9,2.65,.085],[-.9,3.15,.09]].map(([x,y,r])=>Sp(onz(x,y,0),r))),'#d6ffe2',{e:1,cs:.6}),
   // the lid, with a pipe back in and a wheel to let it out
   P(U(.14,Cy([0,3.8,0],[0,4.16,0],1.02,.12),El([0,4.14,0],[.75,.35,.75])),STEEL_,{m:1,cl:.6}),
   P(Tu(.06,[[.3,4.3,0],[.75,4.5,0],[1.35,4.18,0],[1.42,2.6,0],[1.36,1.3,0]],.14),ORANGE_,{cl:.5,cs:.8}),
   P(U(.03,To([-.18,4.5,.1],[0,1,0],.33,.07),Cp([-.18,4.2,.1],[-.18,4.5,.1],.07),Cp([-.5,4.5,.1],[.14,4.5,.1],.05)),RED,{cl:.6,cs:.7}),
  ]},1600,{cell:.04,ink:.045}],
};
