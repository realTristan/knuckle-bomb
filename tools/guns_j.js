// Weapon pack j: the back scratcher (claws) and the big streak items. What you hold, the banana satellite, the ghost train, the twister and the mech. Same toolbox as parts.js.
const PACK=(()=>{
 const{cos,sin,PI}=Math;
 const RED='#e3271c',BAN='#ffd21f',BROWN='#6a4420',ORA='#ffb01f',TEAL='#2fd6b0',GHOST='#c9fff0',DARK='#2c5a62',GLOSS={r:.15,cl:1,sk:1},GLOW={e:1};
 const sides=f=>[-1,1].map(f);
 // the sculpted banana, put somewhere
 const banana=(p,r=[0,0,0],s=1,o={})=>bananaParts().map(q=>({f:Xf(q.f,p,r,s),c:q.c,o:{...q.o,...o}}));
 // a small copy of something big, stripes and all
 const tiny=(parts,to,s)=>parts.map(p=>({...p,f:Xf(p.f,to,[0,0,0],s),o:p.o.cf?{...p.o,cf:(x,y,z)=>p.o.cf((x-to[0])/s,(y-to[1])/s,(z-to[2])/s)}:p.o}));
 const mirror=f=>mk((x,y,z)=>f.d(-x,y,z),[-f.b[3],f.b[1],f.b[2],-f.b[0],f.b[4],f.b[5]]);
 // ---- a remote with a little dish and a banana on top
 const orbital=()=>[
  P(U(.08,Bx([0,-.08,.45],[.26,.17,.5],.12),Bx([0,-.2,.05],[.16,.16,.16],.08)),'#4a2f7a',PAINT),
  P(U(0,Bx([0,.11,.62],[.17,.03,.22],.02)),'#39d5ff',GLOW),
  P(Cy([0,.08,.16],[0,.18,.16],.12,.03),RED,PAINT),
  P(U(.02,ring(4,(a,i)=>Cp([-.14+i*.09,.1,.34],[-.14+i*.09,.15,.34],.03))),YEL,PAINT),
  P(Tu(.02,[[0,.1,.86],[0,.46,.92]],.035),CHROME,STEEL),
  ...banana([0,.68,.92],[0,-.8,0],.53,{cs:.7}),
  P(U(.02,To([.24,-.02,.9],[1,.3,1],.13,.03),Cp([.2,-.06,.8],[.28,0,.94],.03)),CHROME,STEEL),
  GRIP(-.08,-.22)];
 // ---- the satellite: a banana with sails, a dish and a lens that looks down
 const panel=s=>[
  P(Bx([s*3.6,.15,0],[1.35,.06,.8],.05),'#2f6df6',{r:.15,cl:1,cf:(x,y,z)=>Math.abs((x*1.8+9)%1-.5)<.06||Math.abs((z*1.8+9)%1-.5)<.06?'#bfe6ff':'#2f6df6'}),
  P(U(.04,Bx([s*3.6,.15,.84],[1.42,.1,.07],.04),Bx([s*3.6,.15,-.84],[1.42,.1,.07],.04),Bx([s*4.98,.15,0],[.08,.1,.86],.04),Cp([s*.6,.1,0],[s*2.3,.15,0],.12)),CHROME,STEEL)];
 const sat=()=>[
  ...banana([0,.45,0],[0,-PI/2,0],2.4),
  ...sides(panel).flat(),
  P(U(.05,Cy([0,-1.15,0],[0,-.5,0],.55,.08,.4),To([0,-1.15,0],[0,1,0],.55,.12)),'#4a2f7a',{r:.3,m:.5}),
  P(U(0,El([0,-1.22,0],[.42,.18,.42])),'#fff6a0',GLOW),
  P(U(0,To([0,-1.55,0],[0,1,0],.68,.06)),'#ffd21f',GLOW),
  P(U(.03,ring(3,a=>Cp([cos(a)*.5,-1,sin(a)*.5],[cos(a)*.72,-1.55,sin(a)*.72],.07))),CHROME,STEEL),
  P(Su(.03,El([0,1.15,-.5],[.75,.42,.75]),El([0,1.5,-.5],[.78,.48,.78])),'#f4f1ff',PAINT),
  P(U(.03,Cp([0,.5,-.5],[0,1.45,-.5],.07),Sp([0,1.55,-.5],.14)),RED,PAINT),
  // eyes on what is below, and they mean it
  P(U(0,sides(x=>Sp([x*.31,.8,1.1],.23))),'#fff',{cl:1}),P(U(0,sides(x=>Sp([x*.34,.74,1.29],.1))),INK,{r:.3}),
  P(U(.02,sides(x=>Cp([x*.58,1.12,1.16],[x*.1,.96,1.3],.075))),INK,{r:.4})];
 // ---- a jar of banana shake with a flexing monke for a lid
 const giant=()=>[
  P(Cy([0,-.45,.5],[0,.28,.5],.32,.14),'#ffe27a',GLOSS),
  P(In(.01,Of(Cy([0,-.45,.5],[0,.28,.5],.32,.14),.015),Bx([0,-.1,.5],[.5,.2,.5],.02)),'#7c3df0',PAINT),
  ...banana([0,-.08,.84],[0,0,.3],.24,{cs:.6}),
  P(Cy([0,.26,.5],[0,.44,.5],.24,.04),'#9aa2b8',STEEL),
  // the lid: a monke showing you both arms
  ...bust(),
  P(U(.03,sides(x=>Tu(.02,[[x*.5,-.3,.5],[x*.5,.16,.5]],.05)),sides(x=>Cp([x*.5,.22,.5],[x*.39,.07,.5],.05)),sides(x=>Cp([x*.5,.22,.5],[x*.61,.07,.5],.05))),'#35d85a',PAINT)];
 const bust=()=>{
  const at=[0,.005,.5],s=.34,FUR='#8a4a22',SHIRT='#7c3df0';
  const body=monkeParts({c:SHIRT,mouth:1.15,look:[0,-.4,0]}).filter(p=>p.f.b[4]>1.5&&!['glove','shoe'].includes(p.o.tag))
   .map(p=>({...p,o:{...p.o,lk:0},f:In(.03,p.f,Pl([0,-1,0],-1.22))}));
  const arms=[P(U(.07,sides(x=>U(.07,Cp([x*.4,1.36,0],[x*1.18,1.5,0],.2,.18),El([x*.86,1.63,.02],[.3,.27,.24]),Cp([x*1.18,1.5,0],[x*1.22,2.16,.1],.2,.16)))),FUR,{sk:1}),
   P(U(0,sides(x=>Cp([x*.38,1.36,0],[x*.7,1.43,0],.25,.235))),SHIRT,PAINT),
   P(U(0,sides(x=>Xf(hand(x,'fist'),[x*1.22,2.42,.1],[-PI/2,0,0]))),SHIRT,PAINT),
   P(U(0,sides(x=>To([x*1.21,2.15,.09],[x*.06,1,.15],.2,.07))),'#fff6e6',PAINT)];
  return tiny([...body,...arms],at,s);
 };
 // ---- a conductor's lantern with somebody in it
 const ghosttrain=()=>[
  ...tiny(loco(),[0,-.34,.45],.19),
  // a piece of its own track to carry it by
  P(U(0,[0,1,2,3,4].map(i=>Bx([0,-.41,-.02+i*.27],[.38,.035,.065],.025))),'#8a5a2a',WOOD),
  P(U(0,sides(x=>Bx([x*.255,-.36,.52],[.03,.03,.64],.018))),CHROME,STEEL),
  // and one passenger leaving through the chimney
  P(U(.09,Sp([0,.68,.7],.09),Sp([.02,.88,.64],.17),Tu(.03,[[0,.95,.56],[-.02,1.08,.4],[.04,1.06,.22]],[.12,.07,.012]),sides(x=>Tu(.03,[[x*.1,.86,.66],[x*.25,.92,.72],[x*.28,1.03,.74]],[.065,.045,.028]))),'#b4f7e2',{r:.4,cl:.6,sk:1}),
  P(U(0,sides(x=>El([x*.07,.93,.79],[.04,.06,.035])),El([0,.82,.805],[.045,.055,.03])),INK,{r:.3}),
  GRIP(.35,-.4)];
 const wheel=(x,y,z,r)=>[P(Cy([x-.14,y,z],[x+.14,y,z],r,.05),INK,{r:.5}),P(U(.02,To([x+Math.sign(x)*.14,y,z],[1,0,0],r*.62,.06),Cy([x-.2,y,z],[x+.2,y,z],.13,.04)),TEAL,GLOW)];
 const bogie=zs=>sides(s=>zs.map(([z,r])=>wheel(s*1.2,r+.05,z,r))).flat(2);
 // ---- the locomotive, face forward
 const loco=()=>[
  P(U(.1,Bx([0,1.15,-.1],[1.15,.28,2.6],.14),Bx([0,2.35,-1.75],[1.25,1.15,.95],.2)),DARK,{r:.35,cl:.5}),
  P(Cy([0,2.25,-1],[0,2.25,2.15],1.02,.16),'#7de8cf',{r:.3,cl:.8}),
  P(U(.02,[-.3,.75,1.75].map(z=>To([0,2.25,z],[0,0,1],1.03,.09))),GHOST,GLOW),
  P(Su(.04,U(.05,Cy([0,3.1,1.3],[0,4.2,1.3],.3,.05),Cy([0,4.05,1.3],[0,4.75,1.3],.36,.08,.62)),Cy([0,4.5,1.3],[0,5,1.3],.4,.05)),DARK,{r:.4,m:.4}),
  P(El([0,3.35,.2],[.42,.36,.42]),'#d9a441',{r:.25,m:.85}),
  P(Bx([0,3.62,-1.75],[1.5,.16,1.2],.12),TEAL,PAINT),
  P(U(0,sides(s=>Bx([s*1.26,2.75,-1.75],[.04,.45,.5],.04))),'#ffe27a',GLOW),
  // the face on the front of the boiler
  P(Cy([0,2.25,2.1],[0,2.25,2.34],.86,.1),GHOST,{r:.4}),
  P(U(0,sides(x=>El([x*.34,2.5,2.4],[.2,.26,.1]))),INK,{r:.3}),P(U(0,sides(x=>Sp([x*.34,2.46,2.49],.09))),'#8dffd8',GLOW),
  P(El([0,1.82,2.34],[.46,.3,.12]),INK,{r:.4}),
  P(U(0,[-.28,-.09,.1,.29].map(x=>Bx([x,2.02,2.45],[.075,.09,.04],.03))),'#fff',{cl:1}),
  P(U(.05,Cy([0,3.15,2.05],[0,3.15,2.4],.28,.08)),'#d9a441',{r:.25,m:.85}),P(Sp([0,3.15,2.42],.19),'#fffbe0',GLOW),
  P(U(.04,[-2,-1,0,1,2].map(i=>Cp([i*.45,1.05,2.55],[i*.62,.15,3.25],.11)),Cp([-1.25,.15,3.25],[1.25,.15,3.25],.12),Cp([-.9,1.05,2.55],[.9,1.05,2.55],.14)),RED,PAINT),
  ...bogie([[1.6,.55],[.3,.55],[-1.75,.82]]),
  P(U(0,sides(x=>Bx([x*1.42,.75,-.7],[.07,.1,2.2],.05))),CHROME,STEEL)];
 // ---- a wagon full of passengers who do not mind
 const car=()=>{const body=Bx([0,2.2,0],[1.2,1.15,2.45],.28);return[
  P(Su(.04,body,[-1.5,-.5,.5,1.5].map(z=>Bx([0,2.55,z],[1.5,.45,.34],.16))),'#7de8cf',{r:.3,cl:.8}),
  P(Bx([0,2.5,0],[1.02,.6,2.2],.2),'#163b44',{r:.6}),
  P(U(.04,[-1.5,-.5,.5,1.5].map((z,i)=>sides(x=>U(.12,Sp([x*.98,2.5+(i%2)*.1,z],.26),Cp([x*.98,2.45,z],[x*.98,2.05,z],.22,.3)))).flat()),GHOST,GLOW),
  P(U(0,[-1.5,-.5,.5,1.5].map((z,i)=>sides(x=>sides(e=>Sp([x*1.22,2.56+(i%2)*.1,z+e*.09],.055)))).flat(2)),INK,{r:.3}),
  P(Bx([0,3.45,0],[1.32,.18,2.62],.14),TEAL,PAINT),P(Bx([0,3.7,0],[.7,.14,2.1],.1),DARK,PAINT),
  P(Bx([0,1.12,0],[1.15,.2,2.55],.1),DARK,{r:.4,m:.4}),
  P(U(0,sides(x=>Bx([x*1.22,1.65,0],[.04,.1,2.3],.03))),'#d9a441',{r:.25,m:.85}),
  P(Cp([0,1.1,-2.5],[0,1.1,-3.1],.16),INK,{r:.4,m:.4}),
  ...bogie([[1.5,.52],[-1.5,.52]])]};
 // ---- a twister in a jar
 const tornado=()=>[
  P(Cy([0,-.5,.5],[0,-.36,.5],.4,.05),'#6a3de0',PAINT),P(Cy([0,.5,.5],[0,.68,.5],.36,.05),'#6a3de0',PAINT),
  P(U(.07,[0,1,2,3,4].map(i=>To([sin(i*2)*.04,-.27+i*.16,.5+cos(i*2)*.04],[sin(i)*.15,1,cos(i)*.15],.06+i*.056,.05+i*.009)),El([0,.3,.52],[.25,.19,.24])),'#d9cdea',{r:.5,sk:1,cf:(x,y,z)=>sin(Math.atan2(z-.5,x)*4+y*17)>.55?'#f4eefc':sin(Math.atan2(z-.5,x)*3-y*13)<-.75?'#a592c4':'#d9cdea'}),
  P(U(.02,ring(4,a=>Cp([cos(a+PI/4)*.38,-.4,.5+sin(a+PI/4)*.38],[cos(a+PI/4)*.35,.55,.5+sin(a+PI/4)*.35],.033))),CHROME,STEEL),
  // it is furious about the jar
  P(U(0,sides(x=>El([x*.105,.33,.74],[.085,.095,.06]))),'#fff',{cl:1,cs:.6}),
  P(U(0,sides(x=>Sp([x*.09,.32,.81],.038))),INK,{r:.2,cs:.5}),
  P(U(.015,sides(x=>Cp([x*.21,.47,.76],[x*.03,.4,.82],.034))),'#4a2f7a',{r:.5,cs:.6}),
  P(El([0,.16,.75],[.11,.08,.055]),'#3a1a4a',{r:.5,cs:.6}),
  P(U(0,[-.045,.045].map(x=>Bx([x,.205,.805],[.03,.028,.016],.01))),'#fff',{cl:1,cs:.4}),
  // what it has picked up so far
  ...banana([.27,-.02,.72],[0,-.4,.9],.3,{cs:.6}),
  ...tiny(PROPS.crate[0](),[-.18,-.26,.68],.14),
  P(U(0,[To([0,.72,.5],[0,1,0],.18,.04)]),YEL,PAINT),GRIP(.35,-.45)];
 // one lumpy band of the funnel, radius 1
 const band=()=>{const rim=To([0,0,0],[0,1,0],.93,.15),w=(x,y,z)=>.06*sin(x*7+z*3)*sin(z*8)*sin(y*9+x*4);return[
  P(Di(rim,w,.08),'#c7b8dc',{r:.7,sk:1,cf:(x,y,z)=>sin(Math.atan2(z,x)*5+y*11)>.35?'#efe6fa':sin(Math.atan2(z,x)*3-y*7)<-.6?'#8f7db0':'#c7b8dc'}),
  P(U(.08,ring(3,a=>Tu(.03,[[cos(a)*.95,0,sin(a)*.95],[cos(a+.5)*1.14,.08,sin(a+.5)*1.14],[cos(a+1)*1.22,.16,sin(a+1)*1.22]],[.1,.07,.02]))),'#efe6fa',{r:.7})]};
 // a snapped plank, still holding somebody's lunch
 const bit=()=>[P(In(.02,Bx([0,0,0],[.75,.09,.2],.05),Pl([1,0,.9],.6),Pl([-1,0,-.5],.66),Pl([1,0,-1.4],.66)),'#b5652f',{...WOOD,cf:(x,y,z)=>sin(z*55+sin(x*4)*2)>.6?'#8a4620':'#c57436'}),
  P(U(0,sides(x=>Sp([x*.45,.1,0],.06))),CHROME,STEEL),...banana([.05,.2,.04],[-1.2,.35,0],.5,{cs:.8})];
 // ---- the beacon that calls the mech
 const mechdrop=()=>[
  P(Cy([0,-.47,.5],[0,-.17,.5],.34,.07),ORA,{r:.35,cl:.6,cf:(x,y,z)=>y>-.38&&y<-.23&&((Math.atan2(z-.5,x)*1.9+y*9+99)%1)<.5?'#35294f':ORA}),
  P(U(.02,Cy([0,-.52,.5],[0,-.43,.5],.38,.03),Cy([0,-.19,.5],[0,-.1,.5],.36,.03)),'#4a2f7a',PAINT),
  P(U(0,ring(4,a=>Sp([cos(a+PI/4)*.33,-.1,.5+sin(a+PI/4)*.33],.052))),'#ff5a4a',{e:.8}),
  // the thing itself, pocket size
  ...tiny([...mbody(),
   ...sides(s=>leg().map(p=>({...p,f:Xf(p.f,[s*.95,2.7,0])}))).flat(),
   ...arm().map(p=>({...p,f:Xf(p.f,[2.05,4.75,0])})),...arm().map(p=>({...p,f:Xf(mirror(p.f),[-2.05,4.75,0])}))],[0,-.08,.5],.135),
  GRIP(.35,-.5)];
 // ---- the mech, in metres, looking along +z. The body stands on hips at 2.7
 const mbody=()=>[
  P(U(.25,Bx([0,4.25,-.1],[1.5,1.05,1.05],.45),Bx([0,3.35,0],[1,.35,.75],.2)),ORA,{r:.35,cl:.6,sk:1}),
  P(U(.08,Cy([0,2.75,0],[0,3.2,0],.62,.1),Cy([-1,2.7,0],[1,2.7,0],.3,.08),Bx([0,2.85,.1],[.45,.3,.55],.12)),'#4a2f7a',{r:.4,m:.4}),
  // cockpit
  P(El([0,4.55,.75],[.82,.72,.6]),'#39d5ff',{r:.05,cl:1,sk:1}),
  P(U(.05,To([0,4.55,.92],[0,0,1],.8,.14),Tu(.02,Array.from({length:11},(_,i)=>{const a=-1.25+i*.25;return[0,4.55+sin(a)*.74,.75+cos(a)*.62]}),.065)),'#4a2f7a',{...PAINT,cs:.55}),
  {...P(Tu(.01,[[-.55,4.66],[-.48,4.83],[-.37,4.97],[-.24,5.06]].map(([x,y])=>[x,y,.755+.6*Math.sqrt(Math.max(0,1-(x/.82)**2-((y-4.55)/.72)**2))]),[.04,.065,.065,.04]),'#fff',GLOW),o:{...GLOW,cs:.4}},
  // a jaw of warning stripes under it
  P(Bx([0,3.62,.95],[1.05,.24,.28],.14),YEL,{r:.35,cl:.6,cs:.7}),
  // the stripes are a second skin: straight edges at any size
  P(In(.008,Of(Bx([0,3.62,.95],[1.05,.24,.28],.14),.014),U(0,[-3,-2,-1,0,1,2,3].map(i=>Xf(Bx([0,0,0],[.075,.6,.6],.005),[i*.3,3.62,.95],[0,0,-.6])))),PLUM,{r:.35,cl:.6,cs:.32,nl:1}),
  // shoulders
  ...sides(s=>[P(U(.1,Sp([s*1.75,4.8,0],.55),Cy([s*1.3,4.75,0],[s*2,4.75,0],.38,.08)),'#4a2f7a',{r:.3,cl:.7}),
   P(Su(.03,El([s*1.9,5.15,0],[.7,.45,.75]),Bx([s*1.9,4.45,0],[1,.6,1],.1)),ORA,{r:.35,cl:.6})]).flat(),
  // pipes, lamp and aerial
  P(U(.05,sides(x=>Cy([x*.7,4.6,-1.1],[x*.7,5.9,-1.35],.24,.06)),sides(x=>To([x*.7,5.9,-1.35],[0,1,-.2],.25,.08))),'#9aa2b8',STEEL),
  P(Bx([0,3.9,-1.2],[.75,.6,.25],.15),'#4a2f7a',PAINT),
  P(U(.03,Cp([.9,5.2,-.4],[1.05,6.35,-.55],.06)),CHROME,STEEL),P(Sp([1.05,6.45,-.56],.17),'#ff5a4a',GLOW),
  P(El([0,5.38,.2],[.5,.2,.5]),RED,PAINT),
  ...banana([0,3.6,1.33],[0,0,0],.4)];
 // a leg from the hip pivot down to the floor
 const leg=()=>[
  P(U(.06,Sp([0,0,0],.43),Sp([0,-1.16,.36],.43)),'#4a2f7a',{r:.35,m:.4,cs:.7}),
  P(U(0,Cy([0,-.36,.12],[0,-.82,.276],.34,.02,.32),Cy([0,-1.5,.21],[0,-2.08,-.07],.32,.02,.35)),ORA,{r:.35,cl:.6,sk:1,cs:.7}),
  P(U(0,To([0,-.36,.12],[0,-.95,.32],.35,.075),To([0,-.8,.27],[0,-.95,.32],.33,.07),To([0,-1.52,.2],[0,-.9,-.44],.33,.07),To([0,-1.93,.01],[0,-.9,-.44],.35,.07)),YEL,{...PAINT,cs:.6}),
  P(U(.04,Cp([0,-.2,-.36],[0,-1.85,-.34],.09),Cp([0,-1.22,.74],[0,-.18,.44],.08)),CHROME,{...STEEL,cs:.6}),
  P(Bx([0,-1.16,.78],[.28,.34,.12],.1),RED,{...PAINT,cs:.7}),
  P(U(.14,Bx([0,-2.45,.18],[.62,.24,.82],.18),sides(x=>Cp([x*.34,-2.5,.7],[x*.44,-2.55,1.18],.22,.15)),Cp([0,-2.45,-.5],[0,-2.55,-.85],.24,.16),Sp([0,-2.2,-.05],.4)),'#4a2f7a',{r:.3,cl:.6})];
 // an arm from the shoulder pivot, with a very big fist. This one is the right one (+x), the other is mirrored
 const arm=()=>[
  P(U(.08,Cp([.05,0,0],[.22,-.9,-.1],.27,.24),Sp([.22,-.95,-.08],.33)),'#4a2f7a',{r:.35,m:.4,cs:.7}),
  P(U(.1,Cy([.225,-1.08,-.02],[.245,-1.8,.25],.4,.06,.54),Sp([.25,-1.9,.28],.5)),ORA,{r:.35,cl:.6,sk:1}),
  P(To([.225,-1.1,-.015],[.03,-.92,.39],.34,.12),YEL,{...PAINT,cs:.6}),
  P(U(.03,To([.24,-1.72,.2],[.02,-.9,.4],.54,.09)),YEL,PAINT),
  P(U(.1,Bx([.25,-2.45,.45],[.55,.5,.55],.24),[-1,0,1].map(i=>Cp([.25+i*.36,-2.78,.55],[.25+i*.36,-2.5,1.05],.2)),Cp([-.22,-2.35,.6],[.05,-2.7,.95],.2)),RED,{r:.3,cl:.8}),
  P(U(0,[-1,0,1].map(i=>Sp([.25+i*.36,-2.35,1.02],.11))),CHROME,STEEL)];
 // ---- the back scratcher: three hooked blades strapped over the knuckles, and a little bell so people hear you coming.
 // One on each hand, the fist is round the origin at z -.18. claws.night is what the Stalker of Horror has grown: black, longer, barbed
 const side=(pts,h,r,p,rx)=>Xf(Poly(pts,h,r),p,[0,-PI/2,0]);
 // a blade seen from the side, [z, y]: root, over the top to the tip, and back along the edge. The edge is ground bright
 const blade=(top,under,x,yaw,h,c,edge,o,line)=>{const pts=[...top,...under.slice(0,-1).reverse()];
  const near=(z,y)=>{let m=9;for(let i=1;i<under.length;i++){const[a,b]=under[i-1],[d,e]=under[i],u=d-a,v=e-b,t=Math.max(0,Math.min(1,((z-a)*u+(y-b)*v)/(u*u+v*v)));m=Math.min(m,Math.hypot(z-a-u*t,y-b-v*t))}return m};
  return P(Xf(side(pts,h,.012,[0,0,0]),[x,0,0],[0,yaw,0]),c,{...o,cf:(px,y,z)=>{const d=near(z,y);return d<.035?edge:d<.055?line:c}})};
 const TOP=[[.02,.25],[.35,.37],[.75,.39],[1.12,.28],[1.4,.06],[1.52,-.2]],UNDER=[[.02,.1],[.35,.2],[.72,.23],[1.03,.15],[1.28,-.01],[1.52,-.2]];
 const short=(l,k)=>l.map(([z,y])=>[z*k,y]);
 const cuff=(c,dark,trim,o)=>[
  // the plate over the knuckles and the bar the blades sit in
  P(U(.05,Bx([0,.2,-.16],[.22,.055,.2],.05),Cp([-.19,.18,.06],[.19,.18,.06],.078),Bx([0,.19,-.46],[.17,.045,.14],.04)),c,o),
  P(U(0,[-.15,0,.15].map(x=>Cy([x,.18,.05],[x,.18,.17],.055,.012))),dark,STEEL),
  // two straps all the way round, and one along the wrist
  P(U(.02,To([0,.01,-.05],[0,0,1],.215,.042),To([0,.01,-.44],[0,0,1],.2,.048)),dark,{r:.75}),
  P(U(0,[-.15,.15].flatMap(x=>[-.04,-.28].map(z=>Sp([x,.265,z],.032)))),trim,{r:.22,m:.7,cl:.8}),
  // the buckles
  P(U(0,[-.05,-.44].map(z=>U(.01,Bx([.235,.01,z],[.02,.06,.055],.012),Cp([.25,.01,z-.04],[.25,.01,z+.04],.012)))),trim,{r:.22,m:.7,cl:.8})];
 const claws=()=>[...cuff('#ee2f78','#35294f','#ffcb1f',PAINT),
  // a stripe like a racing car's
  P(Bx([0,.256,-.17],[.045,.012,.19],.01),'#fff6e6',PAINT),
  ...[[-.16,-.1,.86],[0,0,1],[.16,.1,.86]].map(([x,yaw,k])=>blade(short(TOP,k),short(UNDER,k),x,yaw,.032,'#c3cbe0','#ffffff',{r:.14,m:.9,cl:1,sk:1},'#8b97bd'))];
 const flipped=L=>L.map(q=>({...q,f:mirror(q.f),o:q.o.cf?{...q.o,cf:(x,y,z)=>q.o.cf(-x,y,z)}:q.o}));
 const claws_left=()=>flipped(claws());
 const claws_bell=()=>[P(U(0,To([0,-.25,-.44],[1,0,0],.05,.014),To([0,-.32,-.44],[0,0,1],.045,.014)),'#c3cbe0',STEEL),
  P(Su(.012,U(.04,Sp([0,-.45,-.44],.095),To([0,-.47,-.44],[0,1,0],.082,.022)),Bx([0,-.545,-.44],[.018,.06,.11],.008)),'#ffcb1f',{r:.2,m:.7,cl:1,sk:1}),
  P(Sp([0,-.5,-.44],.035),'#35294f',{r:.4,m:.5})];
 const NTOP=[[.02,.25],[.45,.4],[1,.44],[1.55,.32],[1.95,.04],[2.14,-.34]],NUNDER=[[.02,.1],[.3,.22],[.5,.16],[.6,.27],[.95,.28],[1.1,.18],[1.22,.25],[1.52,.17],[1.86,-.04],[2.14,-.34]];
 const night=()=>[...cuff('#1c1622','#0a0710','#8d8794',{r:.45,m:.3,cl:.4}),
  // knotted sinew, and a bone spur on the back of it
  P(U(.02,[-.3,-.2].map((z,i)=>Tu(.01,[[-.2,.16,z],[0,.27,z+(i?-.08:.08)],[.2,.16,z]],.018))),'#6d2a3a',{r:.6}),
  P(Tu(.02,[[0,.24,-.4],[0,.42,-.55],[0,.5,-.76]],[.06,.035,.006]),'#cfc8bd',{r:.5}),
  ...[[-.2,-.13,.84],[-.067,-.045,1],[.067,.045,.96],[.2,.13,.76]].map(([x,yaw,k])=>blade(short(NTOP,k),short(NUNDER,k),x,yaw,.027,'#15101c','#8a7f9c',{r:.22,m:.75,cl:.9,sk:1},'#3a0a18'))];
 return{meshes:{orbital,'orbital.sat':sat,giant,ghosttrain,'ghosttrain.loco':loco,'ghosttrain.car':car,tornado,'tornado.ring':band,'tornado.bit':bit,mechdrop,'mechdrop.body':mbody,'mechdrop.leg':leg,'mechdrop.arm':arm,claws,claws_left,claws_bell,'claws.night':night},
  tris:{orbital:3400,'orbital.sat':4200,giant:5000,ghosttrain:5200,'ghosttrain.loco':5200,'ghosttrain.car':3600,tornado:4000,'tornado.ring':700,'tornado.bit':800,mechdrop:5200,'mechdrop.body':6600,'mechdrop.leg':2400,'mechdrop.arm':2400,claws:3000,claws_left:3000,claws_bell:600,'claws.night':3600},
  cell:{claws:.019,claws_left:.019,claws_bell:.016,'claws.night':.019,giant:.011,ghosttrain:.014,mechdrop:.012,tornado:.018,'orbital.sat':.05,'ghosttrain.loco':.06,'ghosttrain.car':.06,'tornado.ring':.035,'tornado.bit':.03,'mechdrop.body':.055,'mechdrop.leg':.05,'mechdrop.arm':.05},
  grips:{orbital:{r:[0,-.42,.05],l:[-.5,-.2,.6]},giant:{r:[0,-.3,.5],l:[-.5,-.15,.6]},ghosttrain:{r:[0,-.52,.35],l:[-.55,-.2,.6]},tornado:{r:[0,-.57,.35],l:[-.55,-.2,.6]},mechdrop:{r:[0,-.62,.35],l:[-.55,-.2,.6]},claws:{r:[0,0,-.18],l:[0,0,-.18]}}};
})();
