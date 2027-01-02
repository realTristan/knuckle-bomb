// Last Stop (src/maps/stop.ts) and Deep Line (src/maps/subway.ts, subway.train.js, subway/)
const PI=Math.PI,{sin,cos,atan2,hypot,abs,max,min}=Math,two=f=>[-1,1].map(f);
const NIGHT='#1c1230',IRON='#514868',DARK='#3d3458',TEAL_='#3f9c98',RED='#e0525f',GOLD='#ffb91f',YEL_='#ffc23d',WHITE='#fffaf0',CREAM_='#fff0d8',STEEL_='#aab4cc',
 STONE='#a39aae',TILE_='#8d85a6',WOODEN='#8a5f48',DARKWOOD='#6e4636',RUSTY='#b5653f',GREEN_='#4f8a64',SLIME='#9dff4a',LAMP_='#ffd27a',BRICK_='#9a5a52',TAR='#4a3e56',ROAD_='#6a5a74',EARTH='#7a5a64';
// an eye looking to +z: white ball, dark pupil, glint
const peeper=(x,y,z,r,look=0)=>[P(Sp([x,y,z],r),WHITE,{cl:1,cs:.7}),P(Sp([x+look*r*.3,y,z+r*.72],r*.48),NIGHT,{nl:1,cs:.5})];
const board=(w,h,d,round)=>Bx([0,0,0],[w,h,d],round);
// stripes of two colours along x + y
const hazard=(k,a=YEL_,b=NIGHT)=>(x,y)=>((x+y)/k%2+2)%2<1?a:b;

const THINGS={
 // ---------- where zombies come out of the station floor: a grate torn open from below, and somebody still down there
 grate:[()=>[
  P(Cy([0,0,0],[0,.07,0],1.08,.02),NIGHT,{nl:1}),
  P(U(0,ring(7,(a,i)=>Xf(Bx([0,0,0],[.3,.07,.2],.05),[cos(a)*1.2,.09+(i%3)*.04,sin(a)*1.2],[(i%2?.22:-.14)*sin(a),-a+PI/2,(i%2?-.2:.24)*cos(a)]))),TILE_,{cl:.15}),
  P(U(.04,Tu(.03,[[-.95,.08,-.35],[-.4,.16,-.4],[-.05,.52,-.2],[.08,.6,.08]],[.08,.075,.07,.045]),Tu(.03,[[.95,.08,-.3],[.6,.2,-.34],[.46,.62,-.5],[.22,.7,-.62]],[.08,.075,.07,.045]),Tu(.03,[[-.85,.08,.45],[-.3,.1,.5],[.35,.1,.52],[.9,.1,.42]],.07)),STEEL_,{m:1,cl:.4}),
  ...two(s=>P(El([s*.17+.05,.08,.02],[.11,.07,.08]),'#ffe23d',{e:1,cs:.6})),
  P(U(.08,El([-.72,.15,.78],[.24,.08,.18]),Cp([-.62,.14,.66],[-.38,.09,.4],.07,.04)),SLIME,{cl:1,cs:.8}),
 ],220,{cell:.045}],

 // ---------- the lamp that hangs in the station, its top at [0,0,0]: a chipped enamel shade and one fat bulb
 hanglamp:[()=>{
  return[
   P(U(.12,Cy([0,-.5,0],[0,-.22,0],.84,.04,.46),El([0,-.22,0],[.46,.24,.46])),TEAL_,{cl:.6}),
   P(Cy([0,-.56,0],[0,-.47,0],.9,.035),CREAM_,{cl:.4}),
   P(Cy([0,0,0],[0,.14,0],.13,.04),DARK),
   P(El([0,-.6,0],[.38,.22,.38]),LAMP_,{e:1}),
  ]},140,{cell:.045}],

 // ---------- the platform lamp: a fluted iron post with two swan necks. The globes are zcore_lampglobes, so that one can flicker
 lamppost:[()=>[
  P(U(.06,Cy([0,0,0],[0,.5,0],.36,.05,.28),Cp([0,.4,0],[0,4.5,0],.15,.11),To([0,1.15,0],[0,1,0],.15,.07),
    two(s=>Tu(.04,[[0,4.25,0],[s*.28,4.75,0],[s*.62,4.78,0],[s*.7,4.52,0]],.07)),Sp([0,4.62,0],.17)),DARK,{cl:.5}),
  P(U(0,two(s=>Cy([s*.7,4.4,0],[s*.7,4.58,0],.3,.03,.08))),TEAL_,{cl:.5}),
  P(El([.06,.55,.24],[.13,.1,.08]),'#ff7aa8',{cl:.9,cs:.7}),
  ...two(s=>P(Sp([s*.085,2.3,.13],.06),WHITE,{cs:.5})),
  P(U(0,two(s=>Sp([s*.085,2.29,.185],.03))),NIGHT,{nl:1,cs:.35}),
 ],260,{cell:.042,ink:.035}],
 lampglobes:[()=>[P(U(0,two(s=>El([s*.7,4.2,0],[.24,.27,.24]))),LAMP_,{e:1})],90,{cell:.03,ink:.03}],

 // ---------- the head of a pillar of the great hall, [0,0,0] on top of the blocks: an iron slab and four monkeys holding the roof
 capital:[()=>{
  const face=a=>{const at=(x,y,z)=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)];
   return{head:U(.08,Sp(at(0,-.5,1.0),.4),two(s=>Sp(at(s*.42,-.4,.98),.16))),muzzle:El(at(0,-.64,1.32),[.23,.16,.15]),eyes:two(s=>Sp(at(s*.14,-.42,1.38),.075)),hands:two(s=>Sp(at(s*.72,-.05,1.28),.17))}};
  const F=[0,1,2,3].map(i=>face(i*PI/2));
  return[
   P(U(.1,Bx([0,.42,0],[1.52,.3,1.52],.12),Bx([0,.02,0],[1.22,.18,1.22],.1)),IRON,{cl:.4,m:1}),
   P(U(0,ring(4,a=>Sp([cos(a+PI/4)*1.9,.44,sin(a+PI/4)*1.9],.14))),GOLD,{m:1,cl:.6,cs:.7}),
   P(U(0,F.map(f=>f.head)),WOODEN,{cl:.2}),
   P(U(0,F.map(f=>f.muzzle),F.flatMap(f=>f.hands)),'#e8b98a',{cl:.3}),
   P(U(0,F.flatMap(f=>f.eyes)),NIGHT,{nl:1,cs:.6}),
  ]},800,{cell:.045}],

 // ---------- the board behind every neon sign, 6 by 2.4: a dented tin box in a bolted frame
 signboard:[()=>[
  P(board(2.9,1.1,.08,.07),'#2a2040',{cl:.25}),
  P(Su(.02,board(3.02,1.22,.11,.1),board(2.8,1.02,.5,.06)),'#6b5a8a',{cl:.5,m:1,cf:(x,y,z)=>(x>1.9&&y<-.9)||(x<-2.3&&y>.9)?RUSTY:'#6b5a8a'}),
  P(U(0,two(s=>two(t=>Sp([s*2.91,t*1.12,.1],.11))).flat()),GOLD,{m:1,cl:.7,cs:.7}),
 ],260,{cell:.05,ink:.045}],

 // ---------- the carriage of Deep Line: old, round and not happy to be here. Twelve long, both ends have the face
 car:[()=>{
  const body=U(.12,Bx([0,1.82,0],[5.55,1.12,1.25],.34),Bx([0,3.02,0],[5.3,.22,1.0],.22));
  const ends=f=>two(q=>f(q)),win=[-4.4,-1.5,1.5,4.4],doors=[-2.95,2.95];
  const sides=f=>two(v=>f(v)).flat();
  // a monkey in a window: head and two ears, dark against the light
  const rider=(x,v,dx=0)=>U(.12,Sp([x+dx,2.14,v*1.37],.23),two(s=>Sp([x+dx+s*.23,2.24,v*1.37],.11)),Bx([x+dx,1.9,v*1.37],[.34,.1,.08],.08));
  return[
   P(body,STEEL_,{m:1,cl:.5}),
   P(U(.1,Bx([0,3.28,0],[5.3,.12,1.14],.11),Bx([0,3.43,0],[4.2,.14,.72],.13)),CREAM_,{cl:.3}),
   P(U(0,[-3.6,-1.2,1.2,3.6].map(x=>Bx([x,3.56,0],[.5,.09,.42],.08))),IRON,{m:1}),
   P(In(0,Of(body,.03),Bx([0,1.12,0],[5.5,.26,2],0)),RED,{cl:.6}),
   P(Bx([0,.66,0],[5.4,.2,1.18],.14),IRON,{cl:.3}),
   // bogies and wheels, one lump each
   P(U(0,sides(v=>[-4,4].map(x=>U(.06,Bx([x,.5,v*1.05],[1.3,.13,.16],.08),two(s=>Cy([x+s*.82,.37,v*.98],[x+s*.82,.37,v*1.3],.37,.09)))))),NIGHT,{cl:.4}),
   // windows and doors: one dark band each side with the lit panes set in it
   P(U(0,sides(v=>Bx([0,2.25,v*1.24],[5.15,.62,.08],.07))),IRON,{cl:.4}),
   P(U(0,sides(v=>win.map(x=>Bx([x,2.25,v*1.31],[.68,.46,.07],.06)))),'#ffe9a0',{e:1}),
   P(U(0,rider(-4.4,1,.1),rider(4.4,-1,-.1)),'#4a3050',{nl:1,cs:.8}),
   P(U(0,sides(v=>doors.map(x=>Bx([x,1.75,v*1.35],[.48,1.03,.13],.08)))),RED,{cl:.6}),
   P(U(0,sides(v=>doors.map(x=>Bx([x,2.22,v*1.47],[.3,.4,.05],.05)))),'#ffe9a0',{e:1}),
   // the face at each end: lamps for eyes under heavy lids, and a grille full of teeth
   P(U(0,ends(q=>two(s=>Sp([q*5.5,2.4,s*.6],.4)))),IRON,{m:1,cl:.5}),
   P(U(0,ends(q=>two(s=>Sp([q*5.75,2.38,s*.6],.27)))),'#ffe9a0',{e:1}),
   P(U(0,ends(q=>two(s=>Sp([q*6.0,2.34,s*.52],.1)))),NIGHT,{nl:1,cs:.7}),
   P(U(0,ends(q=>two(s=>Cp([q*5.88,2.9,s*1.0],[q*5.95,2.64,s*.2],.12,.1)))),RED,{cl:.5}),
   P(U(0,ends(q=>Bx([q*5.52,1.42,0],[.26,.4,.9],.18))),NIGHT),
   P(U(0,ends(q=>[-.55,0,.55].flatMap(z=>[Cp([q*5.8,1.76,z],[q*5.82,1.48,z],.2,.07),Cp([q*5.8,1.08,z+.27],[q*5.82,1.34,z+.27],.17,.07)]).slice(0,5))),WHITE,{cl:.6,cs:.8}),
   P(U(0,ends(q=>Bx([q*5.6,.72,0],[.32,.16,1.22],.1))),YEL_,{cl:.4}),
  ]},3000,{cell:.075,ink:.045}],

 // ---------- a mouth of the tunnel: a brick horseshoe that has eaten a lot of trains. The track runs along z, the front is +z
 portal:[()=>{
  const blocks=[0,1,2,3].flatMap(i=>two(s=>Bx([s*2.6,.55+i*1.06,0],[i%2?.54:.62,.5,i%2?.96:1.04],.1)));
  const vous=[-3,-2,-1,1,2,3].map(i=>Xf(Bx([0,0,0],[.5,.5,i%2?1.0:1.08],.12),[i*.93,5.04-i*i*.062,0],[0,0,-i*.12]));
  return[
   P(U(0,blocks.filter((_,i)=>(i>>1)%2==0),vous.filter((_,i)=>i%2==0)),BRICK_,{cl:.15}),
   P(U(0,blocks.filter((_,i)=>(i>>1)%2),vous.filter((_,i)=>i%2)),'#7d4a4a',{cl:.15}),
   // teeth of the mouth, hazard paint on the jambs
   P(U(0,[-2,-1.2,-.4,.4,1.2,2].map((x,i)=>Cp([x,4.52-x*x*.07,.78],[x,4.05-x*x*.04+(i%2)*.1,.82],.2,.04))),CREAM_,{cl:.5}),
   P(U(0,two(s=>Bx([s*2.06,1.9,.98],[.17,1.8,.1],.07))),YEL_,{cf:(x,y,z)=>hazard(.55)(abs(x),y)}),
   // the keystone: a monkey skull that saw one train too close
   P(U(.14,Sp([0,5.3,.95],.55),El([0,4.9,1.08],[.34,.26,.3]),two(s=>Sp([s*.52,5.35,.9],.2))),CREAM_,{cl:.3}),
   P(U(0,two(s=>El([s*.21,5.36,1.43],[.17,.2,.1]))),NIGHT,{nl:1,cs:.8}),
   P(U(0,Sp([-.2,5.36,1.5],.07)),'#ff5a4a',{e:1,cs:.6}),
   P(U(0,[-.15,0,.15].map(x=>Bx([x,4.78,1.36],[.045,.1,.05],.02))),NIGHT,{nl:1,cs:.6}),
   // moss and a drip
   P(U(.15,El([-2.75,4.5,.85],[.5,.2,.3]),Cp([-2.9,4.5,.95],[-2.95,3.85,1.08],.12,.07),El([2.2,5.3,.9],[.45,.16,.25])),'#6fae4a',{cl:.4}),
  ]},1500,{cell:.06,ink:.05}],

 // ---------- the cage a warning light sits in, the light at [0,0,0], the wall behind at -z
 warnlamp:[()=>[
  P(Cy([0,0,-.26],[0,0,-.12],.46,.04),IRON,{m:1,cl:.4}),
  P(U(0,two(s=>Tu(.02,[[s*.4,0,-.12],[s*.32,0,.34],[0,0,.46]],.06)),Tu(.02,[[0,-.4,-.12],[0,-.32,.34],[0,0,.46]],.06)),DARK,{m:1}),
  P(Su(.03,Cy([0,.16,-.1],[0,.4,.14],.5,.05,.42),Sp([0,0,0],.45)),YEL_,{cl:.5}),
 ],220,{cell:.022,ink:.028}],

 // ---------- the gantry over the parked trains: two A legs, a striped beam, and a trolley lowering a motor that sulks
 crane:[()=>{
  const legs=two(s=>U(.05,Cp([s*12.5,.1,0],[s*12.5,8,0],.25,.22),two(t=>Cp([s*12.5,.15,t*.95],[s*12.5,3.6,0],.14,.14))));
  return[
   P(U(.05,legs),YEL_,{cl:.4}),
   P(U(0,two(s=>Bx([s*12.5,.16,0],[.42,.16,1.2],.08))),IRON,{cl:.3}),
   P(Bx([0,8.3,0],[12.75,.36,.36],.1),YEL_,{cl:.4}),
   P(U(0,two(s=>Bx([s*12.85,8.3,0],[.34,.5,.5],.1))),RED,{cl:.5}),
   // the trolley and its wheels
   P(Bx([-2.5,7.68,0],[.8,.3,.6],.14),TEAL_,{cl:.5}),
   P(U(0,two(s=>two(t=>Cy([-2.5+s*.55,7.92,t*.38],[-2.5+s*.55,7.92,t*.54],.2,.03))).flat()),NIGHT,{cl:.4,cs:.8}),
   // chain, hook and load
   P(U(0,[0,1,2,3,4,5,6].map(i=>To([-2.5,7.3-i*.27,0],i%2?[1,0,0]:[0,0,1],.14,.055))),STEEL_,{m:1,cs:.55}),
   P(U(.03,To([-2.5,5.5,0],[0,0,1],.19,.075),two(s=>Cp([-2.5,5.35,0],[-2.5+s*.55,5.12,0],.05,.05))),IRON,{m:1,cs:.6}),
   P(U(.1,Bx([-2.5,4.75,0],[.68,.42,.56],.2),two(s=>Cp([-2.5+s*.34,5.05,0],[-2.5+s*.34,5.22,0],.17,.17))),RUSTY,{cl:.4,m:1}),
   P(U(0,[-.26,0,.26].map(x=>Bx([-2.5+x,4.75,0],[.06,.3,.65],.04))),IRON,{m:1,cs:.7}),
   ...two(s=>peeper(-2.5+s*.27,4.92,.58,.15,-s)).flat(),
   P(U(0,two(s=>Cp([-2.5+s*.48,5.14,.66],[-2.5+s*.08,5.04,.7],.05,.05))),NIGHT,{cs:.6}),
   P(Tu(.02,[[-2.75,4.5,.64],[-2.5,4.62,.66],[-2.25,4.5,.64]],.04),NIGHT,{nl:1,cs:.6}),
  ]},1700,{cell:.075,ink:.05}],

 // ---------- a switch cabinet that bites. Front +z
 cabinet:[()=>{
  const B=U(.08,Bx([0,1.12,0],[.76,1.02,.36],.12),Bx([0,2.17,.03],[.84,.08,.42],.06));
  return[
   P(B,STEEL_,{m:1,cl:.4,cf:(x,y,z)=>y<.4+.12*sin(x*7)?RUSTY:STEEL_}),
   P(U(0,two(s=>Bx([s*.55,.08,0],[.16,.1,.34],.04))),IRON),
   // the door hangs ajar
   P(Xf(Bx([.4,0,0],[.4,.8,.05],.04),[-.62,1.15,.4],[0,-.16,0]),'#8d93a8',{m:1,cl:.4}),
   P(Xf(Poly([[-.24,-.2],[.24,-.2],[0,.23]],.035,.02),[-.23,1.62,.53],[0,-.16,0]),YEL_,{cl:.4,cs:.7}),
   P(Xf(Poly([[.02,.13],[-.08,-.03],[-.01,-.03],[-.05,-.16],[.09,.02],[.01,.02],[.07,.13]],.028,.008),[-.225,1.58,.566],[0,-.16,0]),NIGHT,{nl:1,cs:.4}),
   P(Xf(Cp([.68,-.08,.07],[.68,.16,.07],.045),[-.62,1.15,.4],[0,-.16,0]),RED,{cl:.6,cs:.7}),
   // insulators like two horns, and cables that got out
   P(U(0,two(s=>U(.02,Cp([s*.42,2.22,0],[s*.44,2.5,0],.07,.05),To([s*.43,2.34,0],[0,1,0],.09,.035)))),TEAL_,{cl:.8,cs:.7}),
   P(Tu(.03,[[.5,.5,.33],[.72,.35,.55],[.55,.08,.72],[.1,.07,.66]],.06),NIGHT,{cl:.6}),
   P(Sp([.08,.07,.65],.09),GOLD,{m:1,cs:.7}),
   P(U(0,[0,1,2].map(i=>Bx([.42,.72+i*.16,.37],[.2,.035,.03],.02))),NIGHT,{nl:1,cs:.5}),
   ...two(s=>P(Sp([.42+s*.14,1.66,.36],.1),'#ffe23d',{e:1,cs:.6})),
   P(U(0,two(s=>Sp([.42+s*.12,1.66,.45],.045))),NIGHT,{nl:1,cs:.4}),
  ]},700,{cell:.028}],

 // ---------- a railway signal with two hooded eyes, its ladder and a little flag arm. The lit lamp is at [0,3.95,.3]
 signal:[()=>[
  P(U(.06,Cp([0,.1,0],[0,3.2,0],.13,.11),Cy([0,0,0],[0,.22,0],.32,.05,.24)),IRON,{m:1,cl:.4}),
  P(Bx([0,3.65,0],[.34,.65,.22],.18),NIGHT,{cl:.4}),
  P(U(0,[3.95,3.4].map(y=>Su(.02,To([0,y,.22],[0,0,1],.23,.06),Bx([0,y-.34,.3],[.4,.22,.3],.02)))),DARK,{cl:.5,cs:.8}),
  P(El([0,3.95,.2],[.18,.18,.09]),'#4a2438',{cl:1}),P(El([0,3.4,.2],[.18,.18,.09]),'#1f4a3a',{cl:1}),
  P(Sp([0,4.36,0],.14),GOLD,{m:1,cs:.7}),
  P(U(.02,two(s=>Cp([s*.16,.15,-.4],[s*.16,3.3,-.16],.038,.038)),[.5,1,1.5,2,2.5,3].map(y=>Cp([-.16,y,-.4+y*.076],[.16,y,-.4+y*.076],.03,.03)),Cp([0,3.1,-.05],[0,3.1,-.18],.06,.06)),STEEL_,{m:1,cs:.6}),
  P(Xf(Bx([.4,0,0],[.36,.11,.04],.035),[.1,2.75,0],[0,0,-.38]),RED,{cl:.5,cf:(x,y,z)=>x>.55&&x<.72?WHITE:RED}),
  P(Sp([.12,2.75,0],.09),STEEL_,{m:1,cs:.7}),
 ],500,{cell:.028,ink:.03}],

 // ---------- the sign over a ticket booth, 2.6 long: a bolted tin box with a stub of a ticket sticking out
 boothsign:[()=>[
  P(board(1.26,.31,.085,.07),'#2a2040',{cl:.3}),
  P(Su(.02,board(1.32,.37,.11,.1),board(1.16,.22,.5,.05)),TEAL_,{cl:.5}),
  P(U(0,two(s=>Cp([s*.9,-.34,0],[s*.9,-.55,0],.07,.07))),IRON,{m:1}),
  P(U(0,two(s=>two(t=>Sp([s*1.23,t*.29,.11],.05))).flat()),GOLD,{m:1,cs:.6}),
  P(Xf(Su(.01,Bx([0,0,0],[.22,.14,.035],.02),two(s=>Sp([s*.23,0,0],.07))),[.45,-.44,0],[0,0,-.2]),'#ff9ac0',{cs:.6}),
 ],300,{cell:.022,ink:.028}],

 // ---------- the hands of the station clock: a fat arrow and a banana that tells minutes. Pivot at [0,0,0], face +z
 hands:[()=>[
  P(U(.03,Cp([0,-.08,0],[0,.5,0],.055,.045),Poly([[-.13,.44],[.13,.44],[0,.68]],.035,.015)),NIGHT,{cl:.5,cs:.7}),
  P(Tu(.02,[[.02,0,.05],[.24,-.07,.05],[.46,-.05,.05],[.62,.08,.05]],[.05,.095,.085,.035]),'#ffd21f',{cl:.6,cs:.7}),
  P(Sp([0,0,.08],.085),RED,{cl:.9,cs:.7}),
 ],160,{cell:.016,ink:.02}],

 // ---------- rubble of the old tunnels
 brick:[()=>[P(Su(.02,Bx([0,0,0],[.31,.09,.19],.035),Sp([.31,.09,.17],.14),Sp([-.33,.1,-.08],.09)),'#e8e0ee',{sk:1,cl:.1})],44,{cell:.022,ink:.02}],
 timber:[()=>[P(U(.01,Bx([-.06,0,0],[.4,.07,.12],.025),Cp([.3,.02,-.07],[.5,.05,-.08],.05,.012),Cp([.3,-.01,.06],[.44,-.01,.07],.045,.012)),'#e8e0ee',{sk:1,cl:.1}),P(Sp([-.3,.07,0],.04),IRON,{nl:1,cs:.6})],60,{cell:.018,ink:.018}],

 // ---------- what is left of the fence round Last Stop: a crooked post, and a plank to the next one along +x
 fencepost:[()=>[P(U(.03,Cp([0,0,0],[0,1.44,0],.13,.09),Sp([.02,1.47,0],.085)),'#7a5645',{cl:.1})],44,{cell:.04,ink:.035}],
 fence:[()=>[
  P(U(.03,Cp([0,0,0],[0,1.44,0],.13,.09),Sp([.02,1.47,0],.085)),'#7a5645',{cl:.1}),
  P(Tu(.04,[[0,.97,.07],[1.35,.9,.09],[2.7,.99,.08],[3.9,.93,.06]],[.085,.1,.08,.085]),'#b57d52',{cl:.15}),
 ],90,{cell:.05,ink:.035}],

 // ---------- the mast that carries the ARCADE sign, with a banana on top that fell for it
 mast:[()=>[
  P(U(.08,Cy([0,0,0],[0,.5,0],.4,.06,.3),Cp([0,.4,0],[0,9.3,0],.18,.14),[2.4,5,7.5].map(y=>To([0,y,0],[0,1,0],.18,.07))),IRON,{m:1,cl:.4}),
  P(U(0,two(s=>Cp([0,8.4+s*.65,0],[.34,8.4+s*.65,0],.09,.08))),DARK,{m:1}),
  P(Sp([0,9.5,0],.26),RED,{cl:.8}),
  P(Tu(.03,[[-.55,9.95,0],[-.3,9.72,0],[0,9.68,0],[.34,9.8,0],[.52,10.05,0]],[.05,.13,.16,.12,.04]),'#ffe23d',{cl:.5,cs:.8}),
  P(Tu(.05,[[.05,.6,.2],[.24,3,.2],[-.06,5.5,.18],[.12,8.2,.17]],.055),NIGHT,{cl:.5,cs:.7}),
 ],320,{cell:.055,ink:.04}],

 // ---------- one hanging cloth of the car wash, its top at [0,0,0], across z
 rag:[()=>[
  P(Cp([0,-.02,-.32],[0,-.02,.32],.11,.11),'#8d93a8',{m:1}),
  P(U(0,[-.25,0,.25].map((z,i)=>Tu(.03,[[0,-.1,z],[.08*(i-1),-.75,z],[-.05,-1.5-(i%2)*.2,z]],[.11,.125,.09]))),'#ffffff',{sk:1,cl:.3}),
 ],120,{cell:.028,ink:.028}],

 // ---------- the awning over the front doors, twelve stripes less the one that went missing
 awning:[()=>{
  const stripe=i=>{const x=-5.5+i,drop=i==7?-.18:0,lean=i==7?-.22:0;
   return Xf(U(.06,Bx([0,.06,-.02],[.47,.06,.73],.05),Bx([0,-.02,.7],[.47,.15,.07],.06),Cy([0,-.17,.63],[0,-.17,.77],.34,.03)),[x,drop,0],[0,0,lean])};
  const of=k=>[0,1,2,3,4,5,6,7,9,10,11].filter(i=>i%2==k).map(stripe);
  return[
   P(U(0,of(0)),CREAM_,{cl:.2}),
   P(U(0,of(1)),RED,{cl:.2}),
   P(Cp([-6,.08,-.76],[6,.08,-.76],.09,.09),IRON,{m:1}),
   // patched once, and a banana skin that missed the bin
   P(Xf(Bx([0,0,0],[.22,.04,.2],.03),[-2.5,.13,.1],[0,.4,0]),'#79c4ae',{cs:.7}),
   P(U(.05,Sp([3.5,.17,.25],.11),[[-.3,.2],[.32,.14],[.04,-.34]].map(([x,z])=>Tu(.04,[[3.5,.2,.25],[3.5+x*.6,.19,.25+z*.6],[3.5+x,.13,.25+z]],[.08,.06,.03]))),'#ffe23d',{cl:.5,cs:.6}),
  ]},800,{cell:.04,ink:.035}],

 // ---------- a plank nailed across a window, its face to +z
 nailplank:[()=>[
  P(Su(.02,Bx([0,0,0],[.57,.105,.042],.03),Sp([.58,.08,0],.08),Sp([-.59,-.06,0],.07)),'#ffffff',{sk:1,cl:.1}),
  ...two(s=>P(El([s*.4,.005*s,.044],[.05,.05,.028]),IRON,{nl:1,cs:.5})),
 ],56,{cell:.024,ink:.018}],

 // ---------- on the diner roof: an extractor with a bent fan, and a vent in a tin hat
 rooffan:[()=>[
  P(U(.1,Bx([0,.4,0],[.76,.38,.76],.14),Bx([0,.08,0],[.86,.08,.86],.06)),STEEL_,{m:1,cl:.4}),
  P(Su(.02,Cy([0,.72,0],[0,1.06,0],.66,.06),Cy([0,.84,0],[0,1.3,0],.54,.02)),IRON,{m:1,cl:.4}),
  P(U(.03,Cy([0,.8,0],[0,1.04,0],.14,.06),ring(4,(a,i)=>Xf(El([.3,0,0],[.22,.04,.12]),[0,.93+(i==1?.06:0),0],[.3,a,i==1?.3:0]))),RUSTY,{cl:.5,cs:.8}),
  P(U(0,[-.45,0,.45].map(x=>Bx([x,.4,.76],[.09,.22,.035],.03))),NIGHT,{nl:1,cs:.6}),
 ],500,{cell:.032}],
 vent:[()=>[
  P(U(.08,Cp([0,.05,0],[0,1.15,0],.3,.28),To([0,.14,0],[0,1,0],.32,.09),To([0,.8,0],[0,1,0],.29,.05)),RUSTY,{cl:.4,m:1}),
  P(U(.03,Cy([0,1.34,0],[0,1.62,0],.58,.04,.1),two(s=>Cp([s*.2,1.05,0],[s*.28,1.4,0],.035,.035))),IRON,{m:1,cl:.5}),
  ...two(s=>peeper(s*.12,.98,.26,.1,s)).flat(),
 ],300,{cell:.024}],

 // ---------- under the bus that lies on its side: axles, a shaft and a silencer. [0,0,0] below its middle, z out of the floor pan
 buswork:[()=>[
  P(U(.08,two(s=>Cp([s*2.9,.9,0],[s*2.9,2.9,0],.13,.13)),two(s=>Sp([s*2.9,1.9,0],.3))),IRON,{m:1,cl:.4}),
  P(U(.05,Cp([-2.9,1.9,.02],[2.9,1.9,.02],.1,.1),[-.9,1.2].map(x=>To([x,1.9,.02],[1,0,0],.13,.07))),STEEL_,{m:1,cl:.4}),
  P(Tu(.05,[[-2.7,2.6,0],[-1.6,2.45,.08],[.4,2.4,.08],[2.6,2.46,.1],[4.4,2.5,.12],[4.9,2.34,.16]],.11),RUSTY,{cl:.3}),
  P(U(.08,Cp([.2,2.4,.1],[1.5,2.43,.1],.28,.28),[.35,1.35].map(x=>To([x,2.42,.1],[1,0,0],.28,.045))),RUSTY,{cl:.4,cf:(x,y,z)=>hypot(x-1.1,y-2.55)<.2?'#6e4636':RUSTY}),
  P(El([4.93,2.3,.18],[.11,.15,.15]),NIGHT),
 ],500,{cell:.055}],
 // its headlamps: still surprised
 headlamp:[()=>[
  P(Su(.02,Cy([0,0,-.05],[0,0,.14],.32,.05,.28),Cy([0,0,.09],[0,0,.4],.23,.02)),STEEL_,{m:1,cl:.6}),
  P(El([0,0,.08],[.23,.23,.08]),'#fff0b0',{cl:1}),
  P(El([.04,-.02,.15],[.09,.09,.04]),NIGHT,{nl:1,cs:.6}),
  P(In(.02,Of(El([0,0,.08],[.23,.23,.08]),.03),Pl([.25,-1,0],-.08)),'#efb743',{cl:.4,cs:.6}),
 ],170,{cell:.018,ink:.022}],

 // ---------- the lift of the garage: two posts, their arms, and the beam over them. Along z
 lift:[()=>[
  P(U(.04,two(s=>Bx([0,1.36,s*1.9],[.15,1.34,.16],.07))),YEL_,{cl:.4,cf:(x,y,z)=>y<.5?hazard(.24)(z,y):YEL_}),
  P(U(0,two(s=>Bx([0,.05,s*1.9],[.36,.07,.34],.04))),IRON),
  P(Bx([0,2.78,0],[.12,.13,2.12],.07),IRON,{m:1,cl:.4}),
  P(U(.03,two(s=>[Bx([0,1.05,s*1.86],[.23,.2,.23],.08),Cp([0,1.05,s*1.8],[-.5,1.0,s*1.2],.09,.08)])),RED,{cl:.5}),
  P(U(0,two(s=>Cy([-.5,1.04,s*1.2],[-.5,1.16,s*1.2],.15,.03))),NIGHT,{cs:.7}),
  P(Tu(.04,[[.08,2.75,-1.5],[.1,2.2,-.5],[.1,2.25,.7],[.08,2.75,1.5]],.05),NIGHT,{cl:.6,cs:.8}),
  // eyes on the post, looking into the garage
  ...two(s=>P(Sp([-.15,2.2,1.9+s*.09],.085),WHITE,{cl:1,cs:.6})),
  P(U(0,two(s=>Sp([-.222,2.2,1.9+s*.075],.042))),NIGHT,{nl:1,cs:.45}),
 ],620,{cell:.032}],

 // ---------- the wall of tools, face +z: a spanner, a hammer, a saw, and the tool nobody put back
 toolwall:[()=>[
  P(Bx([0,2.9,-.01],[1.16,.07,.04],.03),IRON,{m:1}),
  P(U(0,[-.84,-.28,.28,.84].map(x=>Cp([x,2.88,0],[x,2.88,.1],.035,.035))),GOLD,{m:1,cs:.6}),
  P(Su(.02,U(.06,Cp([-.84,2.0,.06],[-.84,2.72,.06],.065,.065),Sp([-.84,2.8,.06],.17),Sp([-.84,1.92,.06],.13)),Bx([-.84,2.93,.06],[.07,.13,.2],.03),Sp([-.84,1.92,.06],.06)),STEEL_,{m:1,cl:.6,cs:.7}),
  P(Cp([-.28,1.9,.07],[-.28,2.7,.07],.06,.055),'#b57d52',{cl:.3,cs:.8}),P(U(.04,Bx([-.28,2.76,.08],[.24,.11,.08],.05),Cp([-.06,2.76,.08],[.04,2.64,.08],.06,.03)),RED,{cl:.6,cs:.8}),
  P(Poly([[.17,2.6],[.48,2.6],[.41,2.44],[.45,2.4],[.39,2.28],[.42,2.23],[.36,2.12],[.39,2.07],[.33,1.96],[.34,1.9],[.22,1.9]],.032,.012),STEEL_,{m:1,cl:.5,cs:.6}),
  P(Su(.03,Bx([.32,2.74,.01],[.18,.15,.05],.07),Bx([.32,2.72,.01],[.08,.06,.2],.03)),'#b57d52',{cs:.7}),
  P(Tu(.02,[[.75,2.74,.08],[.87,2.5,.08],[.9,2.24,.08],[.82,2.0,.08],[.7,1.9,.08]],[.045,.11,.13,.09,.04]),'#ffe23d',{cl:.6,cs:.8}),
  P(Cp([.76,2.74,.08],[.74,2.86,.06],.04,.03),'#7a4a2a',{cs:.6}),
 ],640,{cell:.022,ink:.025}],

 // ---------- the leaning mast of the LAST STOP sign, with the coffee it will not get and a nest. [0,0,0] between its feet
 signtower:[()=>{
  const lean=1.5,H=15,at=y=>lean*y/H;
  return[
   P(U(.06,two(s=>Cp([s*1.1,0,0],[s*.8+lean,H,0],.2,.18)),two(s=>Bx([s*1.1,.16,0],[.42,.18,.42],.1))),IRON,{m:1,cl:.4}),
   P(U(.03,[0,1,2,3,4].map(i=>{const y=1+i*2,w=1.1-.3*y/H,e=i%2?1:-1;return Cp([at(y)-e*w,y,0],[at(y+2)+e*w,y+2,0],.09,.09)}),Cp([.9,9.4,0],[3.8,9.4,-.2],.12,.1),Cp([2.9,9.4,-.15],[.95,8.2,0],.07,.07),Bx([lean,H,0],[1.05,.14,.24],.09)),DARK,{m:1,cl:.4}),
   // the mug: chipped, steaming, and awake
   P(Su(.05,U(.08,Cy([lean,15.12,0],[lean,16.5,0],.68,.18,.8),To([lean+.85,15.8,0],[0,0,1],.38,.13)),Cy([lean,15.5,0],[lean,17,0],.64,.03),Sp([lean-.6,16.55,-.45],.24)),CREAM_,{cl:.7}),
   P(El([lean,16.28,0],[.66,.1,.66]),'#6e3c24',{cl:.9}),
   P(U(.2,Sp([lean-.1,16.68,0],.2),Sp([lean+.14,16.98,0],.17),Sp([lean-.02,17.28,0],.12)),WHITE,{cl:.4}),
   ...two(s=>peeper(lean+s*.24,15.82,-.7,.16).map((p,i)=>P(Sp([lean+s*.24,15.82,-.7-i*.12],i?.075:.16),i?NIGHT:WHITE,i?{nl:1,cs:.4}:{cl:1,cs:.5}))).flat(),
   P(In(0,Of(Cy([lean,15.12,0],[lean,16.5,0],.68,.18,.8),.02),Bx([lean,15.38,0],[1.2,.09,1.2],0)),RED,{cl:.6}),
   // a nest on the arm, three eggs in it
   P(Su(.05,U(.08,To([3.35,9.66,-.17],[0,1,0],.33,.14),El([3.35,9.56,-.17],[.38,.12,.38])),Sp([3.35,9.9,-.17],.26)),'#a07a48',{cf:(x,y,z)=>sin(atan2(z+.17,x-3.35)*11+y*22)>.5?'#6e4a30':'#a07a48'}),
   P(U(0,[[3.22,-.1],[3.47,-.13],[3.34,-.31]].map(([x,z])=>El([x,9.74,z],[.11,.14,.11]))),'#d8f4ff',{cl:.9,cs:.8}),
  ]},1700,{cell:.055,ink:.055}],

 // ---------- a telegraph pole eight high: glass insulators, and a poster of somebody who owes money
 telepole:[()=>[
  P(Cp([0,-.2,0],[0,7.95,0],.2,.14),'#7a5645',{cl:.1}),
  P(U(.03,Bx([0,7.6,0],[1.08,.08,.09],.04),two(s=>Cp([s*.6,7.55,0],[0,7.1,0],.045,.045))),DARKWOOD),
  P(U(0,two(s=>El([s*.85,7.82,0],[.1,.14,.1]))),'#9fe8d0',{cl:1,cs:.8}),
  P(Bx([0,2.2,.17],[.21,.3,.028],.012),CREAM_,{cs:.7}),
  P(U(0,El([0,2.27,.2],[.11,.12,.02]),two(s=>Sp([s*.11,2.32,.2],.045))),WOODEN,{nl:1,cs:.4}),
  P(U(0,two(s=>Sp([s*.045,2.29,.22],.02)),Bx([0,2.02,.2],[.14,.022,.012],.008)),NIGHT,{nl:1,cs:.35}),
  P(Sp([0,2.48,.2],.03),RED,{nl:1,cs:.4}),
 ],280,{cell:.032,ink:.035}],

 // ---------- the churned earth a zombie climbs out of
 mound:[()=>[
  P(U(.14,ring(7,(a,i)=>El([cos(i*.9)*1.4,.04,sin(i*.9)*1.4],[.24+i%3*.09,.18+i%3*.05,.24+i%3*.09]))),EARTH,{cl:.05}),
  P(U(0,ring(6,(a,i)=>El([cos(i*1.05+.5)*1.05,.08,sin(i*1.05+.5)*1.05],[.12,.09,.1]))),'#5c4250'),
  // somebody's bone, and a very early worm
  P(U(.04,Cp([.9,.16,.75],[1.25,.42,1.0],.065,.065),Sp([1.22,.47,1.04],.09),Sp([1.31,.42,.98],.09)),CREAM_,{cs:.7}),
  P(Tu(.02,[[-1.2,.1,.6],[-1.1,.36,.66],[-.94,.4,.72],[-.86,.3,.76]],[.07,.065,.065,.08]),'#ff8ab0',{cl:.7,cs:.6}),
 ],180,{cell:.055,ink:.03}],

 // ---------- the lip of a hole in the road: tar curled up like a torn tin, and bent steel in it
 holelip:[()=>[
  P(U(0,ring(9,(a,i)=>{const x=cos(a),z=sin(a),h=.22+i%3*.09;return U(.06,Xf(Bx([0,0,0],[.5,.08,.22],.07),[x*1.82,.08,z*1.82],[0,-a+PI/2,0]),Cp([x*1.75,.08,z*1.75],[x*1.55,h,z*1.55],.2,.035))})),ROAD_,{cl:.4}),
  P(U(0,[.4,2.6,4.5].map(a=>Tu(.03,[[cos(a)*1.72,.1,sin(a)*1.72],[cos(a)*1.4,.44,sin(a)*1.4],[cos(a+.12)*1.14,.38,sin(a+.12)*1.14]],.05))),RUSTY,{m:1,cs:.7}),
 ],200,{cell:.06,ink:.03}],

 // ---------- a gap in the fence: two broken posts and what fell between them. The way through runs along z
 gapwreck:[()=>{
  const post=s=>U(.03,Cp([s*2.2,0,.8],[s*2.38,1.42,.8],.16,.12),Cp([s*2.38,1.42,.8],[s*2.34,1.8,.8],.07,.015),Cp([s*2.4,1.38,.76],[s*2.52,1.64,.74],.055,.012));
  const plank=s=>Xf(Su(.02,Bx([0,0,0],[.9,.055,.13],.035),Sp([s*.93,0,.1],.13)),[s*.99,.08,.4],[0,s*2.2,0]);
  return[P(U(0,two(post)),'#7a5645',{cl:.1}),P(U(0,two(plank)),'#b57d52',{cl:.1}),P(U(0,two(s=>[-.55,.55].map(x=>Sp([s*.99+x*cos(s*2.2),.13,.4-x*sin(s*2.2)],.05))).flat()),IRON,{nl:1,cs:.7})];
 },150,{cell:.045,ink:.03}],

 // ---------- what came off the bus: a hubcap, a bit of a door, a mirror and a lost shoe
 busjunk:[()=>[
  P(U(.03,Cy([-1.2,.02,.9],[-1.2,.09,.9],.27,.03,.2),Sp([-1.2,.09,.9],.09)),STEEL_,{m:1,cl:.7}),
  P(Xf(Su(.02,Bx([0,0,0],[.34,.045,.22],.03),Sp([.34,0,.22],.17)),[-.4,.07,.4],[0,.7,.06]),'#efb743',{cl:.5}),
  P(U(.03,El([.42,.09,.92],[.19,.07,.13]),Cp([.55,.07,.9],[.82,.05,.74],.035,.035)),IRON,{cl:.5,cs:.8}),
  P(El([.4,.14,.92],[.13,.04,.085]),'#bfe8ff',{cl:1,cs:.7}),
  P(U(.06,El([1.22,.11,.38],[.17,.11,.3]),Cp([1.22,.12,.22],[1.22,.25,.2],.11,.1)),'#ff4f9a',{cl:.4,cs:.8}),
  P(El([1.22,.05,.4],[.19,.06,.33]),CREAM_,{cs:.8}),
 ],260,{cell:.024,ink:.022}],
};
