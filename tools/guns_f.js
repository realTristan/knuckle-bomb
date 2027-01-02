// Weapon pack f: hammers, sticks and things that were not meant for this. Same toolbox as parts.js.
// Everything is held around z 0 and points along +z. What lands first is on the -y side, so a roll of a quarter turn strikes sideways.
// A mesh called sledge_fire moves on its own, axe.fly is the one in the air.
const PACK=(()=>{
 const H=1.5708,WHITE='#ffffff',RED='#e3271c',TEAL='#1fb89a',BLUE='#2f6df6',OAK='#d99a4e',GOLD={r:.22,m:.6,cl:.8},SOFT={r:.55,cl:.25},SHINY={r:.12,cl:1};
 const both=f=>U(0,[-1,1].map(f));
 // a flat outline seen from the side, and one lying down
 const side=(pts,h,r,p)=>Xf(Poly(pts,h,r),p,[0,-H,0]),flat=(pts,h,r,p)=>Xf(Poly(pts,h,r),p,[H,0,0]);
 const wrap=(z0,z1,n,R,r,lean=.12)=>U(.012,Array.from({length:n},(_,i)=>To([0,0,z0+(z1-z0)*i/(n-1)],[0,i%2?lean:-lean,1],R,r)));
 const grip=(z0,z1,R,R1=R,k=38)=>Di(Cp([0,0,z0],[0,0,z1],R,R1),(x,y,z)=>.011*Math.sin(z*k+Math.atan2(y,x)),.02);
 const grain=(a,b)=>(x,y,z)=>Math.sin(x*30+Math.sin(z*5+y*3)*3)>.55?b:a;
 const star=(R,r,n=5)=>Array.from({length:n*2},(_,i)=>{const q=i%2?r:R,a=i*Math.PI/n;return[Math.sin(a)*q,Math.cos(a)*q]});

 // a flame: a fat root, a licking tip and two side tongues, painted pale at the root and red at the tips
 const flame=([x,y,z],h,r,bend=1)=>{
  const lick=a=>Math.abs(Math.cos(a*2.5))**3;
  const f=U(r*.45,El([x,y+r*.7,z],[r,r*.9,r]),
   Tu(.04,[[x,y+r*.6,z],[x+r*.45*bend,y+h*.46,z],[x-r*.3*bend,y+h*.74,z],[x+r*.22*bend,y+h,z]],[r*.8,r*.5,r*.27,.012]),
   Tu(.03,[[x-r*.4,y+r*.6,z+r*.2],[x-r*1.05,y+h*.36,z+r*.45],[x-r*.85,y+h*.68,z+r*.25]],[r*.52,r*.27,.01]),
   Tu(.03,[[x+r*.4,y+r*.6,z-r*.2],[x+r*1.05,y+h*.3,z-r*.45],[x+r*1.15,y+h*.55,z-r*.3]],[r*.48,r*.24,.01]));
  return P(f,'#ff7a14',{e:.82,cs:.75,cf:(a,b,c)=>{const t=(b-y)/h,q=Math.atan2(c-z,a-x);return t<.14+.24*lick(q)?'#fff6c0':t<.36+.28*lick(q+.5)?'#ffc21f':t<.68+.16*lick(q+1)?'#ff7a14':'#ee2a1c'}});
 };

 // ---- a claw hammer that keeps count, with a nail that did not go in
 const HZ=1.52;
 const clawhammer=()=>[
  P(Su(.02,U(.06,Cp([0,0,.25],[0,0,1.42],.085,.07),Bx([0,0,1.0],[.05,.085,.42],.03)),both(s=>Bx([s*.1,0,.86],[.035,.028,.36],.02))),CHROME,STEEL),
  // face, neck and two claws in one piece
  P(U(.07,Cy([0,-.2,HZ],[0,-.44,HZ],.14,.03,.13),Bx([0,.02,HZ],[.135,.2,.16],.06),both(s=>Tu(.05,[[s*.07,.16,HZ+.04],[s*.085,.4,HZ+.05],[s*.1,.62,HZ-.05],[s*.115,.78,HZ-.24]],[.095,.085,.06,.025]))),CHROME,{r:.2,m:.85,cl:.6}),
  P(Su(.015,Cy([0,-.42,HZ],[0,-.62,HZ],.23,.045,.215),ring(3,a=>Bx([Math.cos(a)*.0,-.64,HZ+Math.sin(a)*.1],[.14,.025,.012],.005))),'#dfe6f7',{r:.15,m:.9,cl:1}),
  P(In(.01,Of(Bx([0,.02,HZ],[.135,.2,.16],.06),.022),Bx([0,-.02,HZ],[1,.13,1],.01)),'#ff8a1e',PAINT),
  // four down, one across
  P(both(s=>U(0,[-.075,-.025,.025,.075].map(z=>Bx([s*.155,-.02,HZ+z],[.02,.075,.012],.006)),Xf(Bx([0,0,0],[.024,.012,.13],.006),[s*.157,-.02,HZ],[s*.45,0,0]))),WHITE,{r:.5,cs:.5}),
  P(U(.06,grip(-.5,.28,.118,.1,42),El([0,-.03,-.52],[.13,.16,.09]),El([0,-.05,.2],[.09,.09,.1])),BLUE,{r:.7,sk:1}),
  P(U(.01,To([0,0,.33],[0,0,1],.085,.035),To([0,0,-.44],[0,0,1],.115,.03),To([0,0,-.6],[1,0,0],.055,.02)),YEL,GOLD),
  // somebody hit their thumb before
  P(Xf(Di(To([0,0,0],[0,0,1],.118,.02),()=>0,.01),[0,0,.08],[.15,.1,0],1.0),'#ffcfa0',{r:.8}),
  P(Xf(Bx([0,.125,.08],[.055,.02,.05],.01),[0,0,0],[0,0,.5]),'#fff0dd',{r:.8})];
 const clawhammer_nail=()=>[P(U(.01,Tu(.02,[[0,.3,HZ+.34],[0,.42,HZ+.12],[.02,.5,HZ-.12],[.1,.6,HZ-.3]],[.026,.03,.03,.008]),Cy([0,.285,HZ+.33],[0,.262,HZ+.37],.075,.012)),'#8b93ad',STEEL)];

 // ---- a sledgehammer that somebody at the space club got hold of. The nozzle looks away from the face
 const SZ=1.74;
 const hazard=(a,b,k=5)=>(x,y,z)=>((x*k*.7+y*k+z*k*.5)%1+1)%1<.5?a:b;
 const sledge=()=>[
  P(U(.04,Cp([0,0,-.7],[0,0,1.6],.088,.1),El([0,0,-.72],[.125,.125,.08])),OAK,{r:.35,cl:.6,cf:grain(OAK,'#b97a34')}),
  P(grip(-.6,-.16,.112,.108),INK,RUB),P(grip(-.02,.34,.108,.108),INK,RUB),
  P(U(.01,[-.66,-.11,.38,1.3].map((z,i)=>To([0,0,z],[0,0,1],i>2?.12:.1,i>2?.045:.034))),YEL,GOLD),
  // the block: eight sided, with a steel face that has seen walls
  P(Su(.025,U(.03,flat([[-.36,-.2],[-.2,-.36],[.2,-.36],[.36,-.2],[.36,.2],[.2,.36],[-.2,.36],[-.36,.2]],.44,.05,[0,-.06,SZ])),both(s=>Bx([s*.37,-.06,SZ],[.03,.2,.13],.02))),RED,{r:.25,cl:.9,sk:1}),
  P(Su(.02,flat([[-.4,-.23],[-.23,-.4],[.23,-.4],[.4,-.23],[.4,.23],[.23,.4],[-.23,.4],[-.4,.23]],.1,.045,[0,-.5,SZ]),[[.12,.2],[-.24,-.1],[.2,-.22]].map(([x,z])=>Sp([x,-.64,SZ+z],.075))),'#d5dcef',{r:.18,m:.9,cl:.8}),
  P(In(.008,Of(flat([[-.36,-.2],[-.2,-.36],[.2,-.36],[.36,-.2],[.36,.2],[.2,.36],[-.2,.36],[-.36,.2]],.44,.05,[0,-.06,SZ]),.02),Bx([0,.27,SZ],[1,.075,1],.01)),YEL,{r:.35,cl:.5,cf:hazard(YEL,INK,6)}),
  // rocket bell with its ribs
  P(Su(.02,U(.03,Cy([0,.34,SZ],[0,.52,SZ],.24,.04,.19),Cy([0,.48,SZ],[0,.88,SZ],.155,.02,.3)),Cy([0,.62,SZ],[0,.95,SZ],.1,.01,.275)),'#5b627d',{r:.25,m:.7,cl:.5}),
  P(U(.01,[[.56,.19],[.66,.225],[.76,.255],[.87,.288]].map(([y,r])=>To([0,y,SZ],[0,1,0],r,.022))),CHROME,STEEL),
  P(Cy([0,.6,SZ],[0,.64,SZ],.13,.01),'#ffb01f',{e:1}),
  // two tanks and their plumbing
  P(both(s=>U(.03,Cp([s*.45,-.24,SZ],[s*.45,.14,SZ],.125),Cy([s*.45,.24,SZ],[s*.45,.32,SZ],.05,.01))),'#4be1ff',{r:.15,cl:1}),
  P(both(s=>U(.01,To([s*.45,-.2,SZ],[0,1,0],.128,.018),To([s*.45,.1,SZ],[0,1,0],.128,.018),Tu(.02,[[s*.45,.31,SZ],[s*.43,.47,SZ],[s*.3,.52,SZ],[s*.17,.5,SZ]],.032))),YEL,GOLD),
  // a gauge that says plenty, and the button with its wire
  P(Xf(Cy([0,0,0],[0,0,.05],.13,.02),[0,-.06,SZ+.35]),CREAM,{r:.3,cf:(x,y)=>{const a=Math.atan2(y+.06,x);return Math.hypot(x,y+.06)>.07&&a>-.2&&a<1.1?RED:CREAM}}),
  P(U(.01,Xf(To([0,0,0],[0,0,1],.13,.025),[0,-.06,SZ+.4]),Cp([0,-.06,SZ+.41],[.07,-.02,SZ+.41],.014)),INK,{r:.3}),
  P(Tu(.02,[[.05,.12,.5],[.1,.08,.72],[.03,.125,.92],[-.07,.11,1.1],[.03,.125,1.28],[.08,.15,1.42]],.028),PINK,RUB),
  P(U(.02,Bx([0,.11,.47],[.07,.04,.1],.02)),INK,PAINT),P(Cy([0,.13,.47],[0,.18,.47],.042,.01),PINK,SHINY),
  P(both(s=>Xf(Poly(star(.12,.055),.02,.008),[s*.345,-.1,SZ],[0,H,0])),CREAM,PAINT)];
 const sledge_fire=()=>[flame([0,.86,SZ],.96,.21)];

 // ---- a crowbar with bits of two doors still on it
 const chip=(a,b)=>(x,y,z)=>Math.sin(x*41+z*9)*Math.sin(y*37+2)*Math.sin(z*13+1)>.42?b:a;
 const crowbar=()=>[
  P(Su(.012,U(.05,Cy([0,0,-.5],[0,0,1.5],.088,.03),Tu(.06,[[0,0,1.45],[0,.03,1.68],[0,-.05,1.88],[0,-.24,1.96],[0,-.42,1.9]],[.09,.094,.096,.094,.085])),ring(6,a=>Bx([Math.cos(a)*.1,Math.sin(a)*.1,.6],[.018,.018,.86],.01))),'#ff7a10',{r:.3,cl:.7,sk:1,cf:chip('#ff7a10','#aeb6cc')}),
  // forked claw and the flat end
  P(Su(.012,U(.05,Cp([0,-.38,1.92],[0,-.48,1.84],.085),both(s=>Tu(.04,[[s*.03,-.46,1.86],[s*.075,-.58,1.74],[s*.085,-.66,1.58]],[.07,.05,.022]))),Cp([0,-.56,1.8],[0,-.72,1.5],.028,.05)),CHROME,STEEL),
  P(Su(.01,U(.05,Cp([0,0,-.46],[0,.05,-.66],.088,.08),Xf(Bx([0,0,0],[.115,.035,.14],.03),[0,.11,-.76],[.45,0,0])),Cp([0,.0,-.86],[0,.3,-.84],.025)),CHROME,STEEL),
  P(grip(-.36,.3,.112,.112,44),PLUM,RUB),P(U(.01,[-.39,.33].map(z=>To([0,0,z],[0,0,1],.1,.032))),YEL,GOLD),
  // the plank that came along, held by its own nails
  P(Xf(Di(Su(.01,Bx([0,0,0],[.2,.05,.33],.015),[[-.21,.31],[.03,.36],[.2,.3]].map(([x,z],i)=>Xf(Bx([0,0,0],[.07,.2,.07],.01),[x,0,z],[0,.5+i,0])),Xf(Bx([0,0,-.36],[.2,.2,.07],.01),[0,0,0],[0,.35,0])),(x,y,z)=>.004*Math.sin(x*70+Math.sin(z*9)*2),.01),[.03,.17,1.42],[.06,.35,.1]),TEAL,{r:.6,cf:(x,y,z)=>y>.17&&y<.28?TEAL:'#d9a866'}),
  P(U(.01,[[.1,.27,1.3],[-.05,.27,1.52]].map(([x,y,z],i)=>U(.01,Cy([x,y-.05,z],[x+.02,y+.02,z],.045,.01),Cp([x,y-.3,z],[x,y,z],.018)))),'#8b93ad',STEEL)];
 // an open padlock swings on the bar
 const crowbar_lock=()=>[P(To([0,-.02,.72],[0,.1,1],.15,.035),CHROME,STEEL),
  P(U(.03,Bx([0,-.3,.72],[.15,.13,.07],.04)),YEL,{...GOLD,sk:1}),P(U(.005,Cy([0,-.28,.64],[0,-.28,.8],.035,.005),Bx([0,-.345,.72],[.014,.05,.078],.004)),INK,{r:.4})];

 // ---- a fire axe with an edge for the way out and one for the way back
 const AZ=1.55,half=s=>side([[-.13,0],[-.14,.24],[-.24,.4],[-.44,.54],[-.3,.68],[-.1,.74],[.1,.74],[.3,.68],[.44,.54],[.24,.4],[.14,.24],[.13,0]].map(([a,b])=>[a,b*s]),.075,.03,[0,0,AZ]);
 const wedge=f=>Di(f,(x,y)=>Math.max(0,Math.abs(y)-.3)*.085,.04);
 const axe=()=>[
  P(Di(Tu(.08,[[0,.03,-.62],[0,-.015,-.3],[0,.01,.2],[0,.01,1.0],[0,0,1.8]],[.1,.088,.088,.08,.085]),()=>0,.01),OAK,{r:.35,cl:.6,cf:grain(OAK,'#b97a34')}),
  P(U(.04,El([0,.02,-.66],[.13,.15,.1])),OAK,WOOD),
  P(Su(.015,U(.04,wedge(half(1)),wedge(half(-1)),Bx([0,0,AZ],[.13,.2,.2],.05)),both(s=>Cy([-.2,s*.34,AZ],[.2,s*.34,AZ],.06,.01))),RED,{r:.25,cl:.9,sk:1}),
  // both edges bare and bright
  P(U(0,In(.008,Of(wedge(half(1)),.012),Di(Bx([0,.94,AZ],[1,.39,1],.01),(x,y,z)=>.45*(z-AZ)**2,.1)),In(.008,Of(wedge(half(-1)),.012),Di(Bx([0,-.94,AZ],[1,.39,1],.01),(x,y,z)=>.45*(z-AZ)**2,.1))),'#e6ecfa',{r:.12,m:.9,cl:1}),
  // flame badge, steel cap and bolts
  P(both(s=>Xf(Poly([[-.09,-.1],[.09,-.1],[.12,.02],[.06,.0],[.05,.14],[-.02,.05],[-.08,.16],[-.12,.0]],.02,.008),[s*.132,0,AZ],[0,H,0])),YEL,PAINT),
  P(U(.02,Cy([0,0,1.74],[0,0,1.86],.13,.03,.1)),CHROME,STEEL),bolts([[.13,.14,AZ+.12],[-.13,.14,AZ+.12],[.13,-.14,AZ-.12],[-.13,-.14,AZ-.12]],.03),
  P(wrap(1.1,1.26,5,.088,.026),CREAM,{r:.9}),
  // glow tape so that you find it in the dark
  P(U(0,[.5,.68,.86].map(z=>Cy([0,.01,z],[0,.01,z+.07],.097,.01))),'#c6ff3d',{e:1}),
  P(Di(Cp([0,-.01,-.38],[0,.01,.26],.126,.114),(x,y,z)=>.012*Math.sin(z*40+2*Math.atan2(y,x)),.02),INK,RUB),
  P(U(.01,To([0,.0,-.42],[0,0,1],.1,.03),To([0,.01,.31],[0,0,1],.1,.03)),YEL,GOLD)];
 // in case of emergency: the little hammer from the glass box
 const axe_tag=()=>[P(U(.005,[0,1,2].map(i=>To([0,-.16-i*.07,-.66],i%2?[1,0,0]:[0,0,1],.04,.014))),CHROME,STEEL),
  P(U(.02,Cp([0,-.36,-.66],[0,-.62,-.66],.03)),YEL,PAINT),P(U(.02,Cy([-.1,-.62,-.66],[.1,-.62,-.66],.05,.015),Cy([.08,-.62,-.66],[.17,-.62,-.66],.035,.005,.005)),RED,SHINY)];
 const fly=()=>axe().map(q=>({...q,f:Xf(q.f,[0,0,-1.1]),o:q.o.cf?{...q.o,cf:(x,y,z)=>q.o.cf(x,y,z+1.1)}:q.o}));

 // ---- two legs of the same table, and the chain from the bath with the plug still on it
 const leg=(a,d,paint)=>{const z=q=>a+d*q,ball=(q,r,l=r)=>El([0,0,z(q)],[r,r,l]),cone=(q,w,r,s)=>Cy([0,0,z(q)],[0,0,z(w)],r,.02,s);return[
  P(U(.035,cone(.1,.42,.1,.135),ball(.47,.125,.06),cone(.5,.98,.105,.15),ball(1.02,.17,.07)),paint,{r:.25,cl:.9,sk:1,cf:(x,y,zz)=>{const q=(zz-a)/d;return q>.6&&q<.9&&((Math.atan2(y,x)/6.2832*6+q*3)%1+1)%1<.3?CREAM:paint}}),
  P(U(.01,To([0,0,z(.44)],[0,0,1],.112,.028),To([0,0,z(.52)],[0,0,1],.112,.028),To([0,0,z(.97)],[0,0,1],.145,.028)),YEL,GOLD),
  P(U(.03,cone(1.05,1.22,.12,.095),ball(1.23,.1,.045)),INK,RUB),
  P(U(.02,cone(-.02,.14,.085,.105),To([0,0,z(-.05)],[1,0,0],.05,.022)),CHROME,STEEL)]};
 const nunchucks=()=>[...leg(.84,-1,TEAL),
  P(Xf(Bx([0,0,0],[.1,.012,.07],.008),[0,.135,.14],[0,.3,0]),WHITE,{r:.8,cf:(x,y,z)=>Math.abs(z-.14)<.025?RED:WHITE})];
 const nunchucks_chain=()=>[P(U(0,[0,1,2,3,4].map(i=>Xf(Di(To([0,0,0],[0,1,0],.045,.018),()=>0,.01),[0,0,.92+i*.085],[0,0,i%2?H:0]))),CHROME,STEEL),
  P(U(.02,Cy([0,-.06,1.09],[0,-.16,1.09],.14,.03,.105),To([0,-.04,1.09],[1,0,0],.03,.014)),PINK,{r:.5,cl:.3})];
 const nunchucks_leg=()=>[...leg(1.37,1,TEAL),
  // glued before, taped after
  P(Di(Cy([0,0,2.03],[0,0,2.2],.155,.02),(x,y,z)=>.006*Math.sin(z*90),.01),'#aeb4c4',{r:.45,m:.3}),
  P(Xf(Cy([0,0,0],[0,.03,0],.07,.01),[0,.14,1.97],[0,0,0]),YEL,{r:.4,cf:(x,y,z)=>Math.hypot(x,z-1.97)<.035?RED:YEL})];

 // ---- a guitar with two horns, one crack and a lot of tape. Strings up
 const GB=[[-.1,1.0],[-.3,.8],[-.47,.84],[-.4,1.12],[-.42,1.38],[-.62,1.68],[-.76,2.16],[-.44,2.06],[-.16,2.16],[.02,2.4],[.2,2.14],[.46,2.0],[.72,2.02],[.56,1.62],[.4,1.38],[.42,1.14],[.6,.94],[.34,.92],[.1,1.06]];
 const guitar=()=>[
  P(Su(.01,U(.02,flat(GB,.105,.06,[0,0,0])),Tu(0,[[.52,.1,1.64],[.38,.12,1.72],[.44,.12,1.82],[.26,.12,1.9]],.016)),PINK,{r:.15,cl:1,sk:1,cf:(x,y,z)=>{const e=Math.sin(z*9+Math.abs(x)*7)*.09;return z>1.95+e+Math.abs(x)*.25?YEL:z>1.84+e+Math.abs(x)*.25?'#ff7a10':PINK}}),
  P(flat([[-.24,1.1],[-.36,1.42],[-.34,1.74],[-.1,1.92],[.16,1.88],[.3,1.62],[.3,1.34],[.2,1.12]],.025,.012,[0,.1,0]),CREAM,{r:.3,cl:.6}),
  // neck, frets and dots
  P(U(.04,Bx([0,.02,.42],[.088,.06,.8],.045),Bx([0,.0,1.12],[.1,.07,.16],.05)),OAK,{r:.35,cl:.6,cf:grain(OAK,'#b97a34')}),
  P(Bx([0,.085,.5],[.084,.022,.86],.012),'#4a2b22',{r:.5}),
  P(U(0,Array.from({length:11},(_,i)=>Bx([0,.106,-.24+i*.125+i*i*-.001],[.082,.008,.009],.004))),CHROME,STEEL),
  P(U(0,[.07,.32,.57,.82].map(z=>Cy([0,.1,z],[0,.114,z],.026,.004))),CREAM,{r:.3}),
  // the far end of the neck, a bolt of lightning with six pegs
  P(flat([[-.09,-.34],[-.15,-.52],[-.05,-.6],[-.2,-.98],[.16,-.68],[.06,-.58],[.16,-.44],[.09,-.34]],.05,.02,[0,.03,0]),PINK,{r:.15,cl:1,sk:1}),
  P(U(0,[[-.13,-.46],[-.12,-.66],[-.16,-.82],[.14,-.5],[.15,-.64],[.06,-.78]].map(([x,z])=>U(.01,Cp([x*.5,.03,z],[x*1.5,.03,z],.016),El([x*1.75,.03,z],[.045,.024,.036]),Cy([x*.5,.05,z],[x*.5,.12,z],.022,.005)))),YEL,GOLD),
  // pickups, bridge and knobs that go to eleven
  P(U(0,[1.26,1.48].map(z=>Bx([0,.13,z],[.15,.03,.05],.015))),INK,{r:.3}),P(U(0,[1.26,1.48].flatMap(z=>[-.1,-.033,.033,.1].map(x=>Cy([x,.15,z],[x,.17,z],.018,.004)))),CHROME,STEEL),
  P(Bx([0,.145,1.74],[.16,.035,.05],.015),CHROME,STEEL),
  P(U(0,[[.22,1.66],[.27,1.5]].map(([x,z])=>U(.01,Cy([x,.11,z],[x,.19,z],.05,.012,.042)))),YEL,{r:.3,cl:.7}),
  // tape across the crack, and a sticker from a bunch of fruit
  P(Xf(Di(Bx([0,0,0],[.09,.13,.28],.02),(x,y,z)=>.004*Math.sin(z*70),.01),[.5,0,1.78],[0,-.75,0]),'#aeb4c4',{r:.45,m:.3}),
  ...bananaParts().map(q=>P(Xf(q.f,[-.43,.12,1.9],[-H,0,.5],.15),q.c,{...q.o,cs:.5})),
  // the lead was still plugged in
  P(Tu(.02,[[.5,-.02,1.98],[.56,-.1,2.14],[.44,-.22,2.22],[.3,-.18,2.34],[.36,-.3,2.42]],.028),INK,RUB),P(U(.01,Cy([.36,-.3,2.42],[.39,-.35,2.49],.045,.01),Cp([.39,-.35,2.49],[.43,-.42,2.57],.018)),YEL,GOLD),
  P(flat(star(.13,.06),.02,.008,[0,-.105,1.6]),YEL,PAINT)];
 const guitar_strings=()=>[P(U(0,[-.06,-.02,.02,.06].map(x=>Cp([x*.9,.128,-.32],[x*1.5,.186,1.74],.0115))),'#fff3c0',{e:1,nl:1})];
 const guitar_whammy=()=>[P(U(.02,Tu(.03,[[.12,.16,1.76],[.15,.27,1.72],[.16,.29,1.5],[.15,.27,1.3]],[.03,.024,.024,.024])),CHROME,STEEL),P(Cp([.15,.27,1.34],[.148,.26,1.22],.038,.042),CREAM,SHINY)];

 // ---- a road sign and the piece of pavement it lived in. Palm forwards: no further
 const OZ=1.78,oct=(R,h,y,r=.02)=>flat(ring(8,a=>[Math.cos(a+.3927)*R,Math.sin(a+.3927)*R]),h,r,[0,y,OZ]);
 const stopsign=()=>[
  P(Su(.008,Bx([0,0,.62],[.085,.07,1.46],.025),Array.from({length:11},(_,i)=>Cy([0,-.2,.46+i*.15],[0,.2,.46+i*.15],.03,.004)),both(s=>Bx([s*.09,0,.62],[.022,.03,1.6],.01))),'#aeb6cc',{r:.35,m:.7,sk:1}),
  // concrete, a bit of kerb paint, grass that came along
  P(Di(U(.1,El([0,0,-.94],[.26,.25,.2]),El([.1,.06,-.84],[.18,.18,.15]),El([-.11,-.06,-.9],[.2,.19,.2]),El([.02,.1,-1.04],[.17,.14,.13])),(x,y,z)=>.022*Math.sin(x*19+z*6)*Math.sin(y*17+1)*Math.sin(z*18)+.012*Math.sin(x*41)*Math.sin(y*38)*Math.sin(z*43),.04),'#a9a4b3',{r:.95,cf:(x,y,z)=>x>.08&&z<-.86?YEL:Math.sin(x*37)*Math.sin(y*33)*Math.sin(z*35)>.5?'#837d90':'#a9a4b3'}),
  P(U(.01,ring(7,(a,i)=>Cp([Math.cos(a)*.13,.02+Math.sin(a)*.13,-.78],[Math.cos(a)*(.2+.04*(i%3)),.02+Math.sin(a)*.2,-.58+.07*(i%2)],.03,.006))),'#58b947',{r:.6}),
  P(U(.01,ring(5,a=>Sp([.17+Math.cos(a)*.045,.15+Math.sin(a)*.045,-.66],.028))),WHITE,SOFT),P(Sp([.17,.15,-.655],.03),YEL,SOFT),
  P(grip(-.5,.28,.118,.112,36),INK,RUB),P(U(.01,[-.53,.31].map(z=>To([0,0,z],[0,0,1],.108,.03))),YEL,GOLD)];
 // the plate is loose, so it can rattle
 const hand=(y,h)=>U(.035,Xf(Bx([0,0,0],[.15,h,.13],.03),[0,y,OZ-.09]),[-.115,-.04,.035,.11].map((x,i)=>Cp([x,y,OZ],[x*1.15,y,OZ+[.18,.25,.26,.2][i]],.034)),Cp([.13,y,OZ-.12],[.235,y,OZ+.03],.036));
 const stopsign_plate=()=>[
  P(Su(.008,U(0,oct(.56,.035,-.13)),Cy([.3,-.3,OZ-.28],[.3,.1,OZ-.28],.035,.004)),CREAM,{r:.3,cl:.6}),
  P(Su(.008,oct(.5,.03,-.15),Cy([.3,-.3,OZ-.28],[.3,.1,OZ-.28],.045,.004)),RED,{r:.2,cl:.9,sk:1}),
  P(In(.006,hand(-.18,.05),Bx([0,-.18,OZ],[1,.022,1],.005)),WHITE,{r:.3,cl:.6}),
  P(oct(.52,.02,-.098),'#8b93ad',{r:.5,m:.5}),
  // on the back two brackets, their bolts, and a sticker nobody was supposed to see
  P(U(.01,[-.22,.22].map(z=>U(.02,Bx([0,-.07,OZ+z],[.3,.025,.05],.015),Bx([0,.02,OZ+z],[.11,.1,.035],.03)))),CHROME,STEEL),
  P(U(0,[-.22,.22].flatMap(z=>[-.24,.24].map(x=>Cy([x,-.05,OZ+z],[x,-.02,OZ+z],.04,.008)))),YEL,GOLD),
  P(Xf(Cy([0,0,0],[0,.012,0],.13,.004),[-.28,-.078,OZ]),YEL,{r:.5,cf:(x,y,z)=>{const u=x+.28,v=z-OZ,d=Math.hypot(u,v);return d>.105||Math.hypot(Math.abs(u)-.045,v-.03)<.022||d>.05&&d<.072&&v<-.015?INK:YEL}})];

 // ---- a party stick that would not stop growing. The rod changes colour in src/guns/f.ts
 const GZ=.52;
 const glowstick=()=>[
  P(Su(.015,U(.03,Cy([0,0,-.42],[0,0,.4],.125,.04,.135),Cy([0,0,.3],[0,0,.5],.2,.05,.17),Cy([0,0,-.52],[0,0,-.4],.16,.04)),ring(8,a=>Cp([Math.cos(a)*.145,Math.sin(a)*.145,-.34],[Math.cos(a)*.15,Math.sin(a)*.15,.22],.02))),PLUM,{r:.3,cl:.7,sk:1}),
  P(U(.01,To([0,0,.49],[0,0,1],.15,.04),To([0,0,.28],[0,0,1],.165,.03),To([0,0,-.4],[0,0,1],.15,.03)),YEL,GOLD),
  // switch, and the hook it once hung on a neck by
  P(U(.02,Bx([0,.14,.1],[.05,.03,.11],.02)),CREAM,PAINT),P(Xf(Bx([0,0,0],[.034,.03,.05],.015),[0,.175,.13],[-.25,0,0]),PINK,SHINY),
  P(U(.02,To([0,0,-.64],[1,0,0],.1,.035)),YEL,GOLD),
  P(Di(Tu(.03,[[0,-.06,-.72],[.07,-.22,-.74],[.05,-.42,-.68],[-.04,-.56,-.62]],[.03,.036,.036,.034]),()=>0,.01),PINK,RUB),
  P(U(.03,Xf(Bx([0,0,0],[.075,.11,.02],.01),[-.05,-.66,-.58],[.2,.2,.15])),'#35c46a',{r:.7,cf:(x,y)=>((y*11)%1+1)%1<.3?CREAM:'#35c46a'}),
  // party stamp
  P(both(s=>Xf(Poly(star(.07,.032),.018,.006),[s*.137,0,-.1],[0,H,0])),'#4be1ff',PAINT)];
 const rod=k=>U(k,Cp([0,0,GZ-.04],[0,0,1.86],.115,.105),Cy([0,0,1.8],[0,0,1.9],.13,.03),El([0,0,2.14],[.25,.25,.27]));
 const glowstick_rod=()=>[P(rod(.06),'#5dffb0',{e:1})];
 // light that stays white, bubbles, and the thread of the bulb
 const glowstick_shine=()=>[P(U(.01,Cp([-.05,.106,GZ+.1],[-.045,.098,1.72],.024),Xf(El([0,0,0],[.045,.03,.075]),[-.11,.2,2.18],[.3,-.3,0])),WHITE,{e:1,nl:1}),
  P(U(0,[[.07,.085,.8,.022],[.09,.05,1.05,.03],[.06,.09,1.32,.018],[.085,.05,1.55,.025]].map(([x,y,z,r])=>Sp([x,y,z],r))),WHITE,{e:1,nl:1}),
  P(U(.01,[1.76,1.83,1.9].map((z,i)=>To([0,0,z],[0,0,1],.125+i*.012,.03))),YEL,GOLD),
  // bracelets from every party so far
  ...[[.66,'#ff4fa0',.28,0],[.8,'#ffd21f',-.22,.18],[.95,'#39d5ff',.12,-.25]].map(([z,c,a,b])=>P(To([b*.12,-a*.1,z],[a,b,1],.165,.034),c,{e:.6})),
  // the bulb is having a great night: shades and a grin, on both sides
  P(both(s=>U(.015,...[-.095,.095].map(y=>In(.012,El([s*.235,y,2.19],[.06,.092,.075]),Bx([s*.27,y,2.165],[.08,.1,.065],.02))),Cp([s*.255,-.1,2.23],[s*.255,.1,2.23],.017),Cp([s*.25,s*.16,2.23],[s*.12,s*.23,2.2],.016))),INK,{r:.15,cl:1,sk:1}),
  P(U(0,[-1,1].flatMap(s=>[-.095,.095].map(y=>Cp([s*.29,y-.03,2.17],[s*.29,y+.01,2.2],.009)))),WHITE,{e:1,nl:1}),
  P(both(s=>Tu(.01,[[s*.23,-.11,2.07],[s*.25,-.03,2.005],[s*.25,.06,2.01],[s*.22,.12,2.08]],[.018,.028,.028,.018])),INK,{r:.4}),
  P(both(s=>Cp([s*.262,-.035,2.035],[s*.262,.045,2.035],.016)),WHITE,{e:.7,nl:1})];

 // ---- a wind up frog. It keeps its tongue to itself until you ask. The long one is drawn by src/guns/f.ts
 const FROG='#52c43a',BELLY='#fff0a8',MAW='#7d0f36',TONGUE='#ff5c93';
 const head=U(.14,El([0,.14,.72],[.52,.34,.66]),El([0,.06,.22],[.42,.34,.46]),both(s=>Sp([s*.27,.4,.58],.22)));
 const tongue=()=>[
  P(Su(.03,head,Bx([0,-.5,.9],[.8,.5,.8],.04)),FROG,{...PAINT,cf:(x,y,z)=>Math.sin(x*11+z*3)*Math.sin(z*10+1)*Math.sin(y*9)>.38?'#338a2a':FROG}),
  // the roof of the mouth, two small teeth it should not have
  P(In(.01,Of(El([0,.14,.72],[.52,.34,.66]),.012),Bx([0,0,1.05],[.42,.03,.42],.02)),MAW,{r:.5}),
  P(U(.01,[-.14,.14].map(x=>Bx([x,-.035,1.29],[.06,.06,.035],.02))),CREAM,SHINY),
  // eyes that look two ways, heavy lids
  P(both(s=>Sp([s*.27,.44,.66],.18)),WHITE,{r:.15,cl:1}),
  P(U(0,Sp([-.29,.47,.825],.075),Sp([.25,.41,.832],.095)),INK,{r:.12,cl:1}),P(U(0,Sp([-.27,.5,.888],.024),Sp([.28,.44,.915],.028)),WHITE,{e:1,nl:1}),
  P(both(s=>In(.015,Of(Sp([s*.27,.44,.66],.18),.018),Pl([0,-1,-.15],s<0?-.5:-.56))),FROG,PAINT),
  P(U(0,[-.07,.07].map(x=>Sp([x,.3,1.31],.03))),'#1f5a1c',{r:.5}),
  P(U(0,both(s=>El([s*.46,.08,.9],[.04,.06,.1]))),'#ff8fb0',{r:.6}),
  // a brass collar with rivets holds the two halves of the workshop job together
  P(In(.01,Of(head,.018),Bx([0,.5,.2],[.9,.5,.05],.02)),YEL,GOLD),bolts([-.9,-.45,.45,.9].map(a=>[Math.sin(a)*.43,.06+Math.cos(a)*.35,.2])),
  P(Cy([0,.08,.05],[-.55,.08,.05],.045,.01),CHROME,STEEL),
  GRIP(-.05)];
 // the lower jaw, with the throat that puffs
 const tongue_jaw=()=>[
  P(Su(.02,U(.08,El([0,-.04,.74],[.48,.22,.62]),El([0,-.13,.52],[.34,.2,.34])),Bx([0,.44,.8],[.8,.46,.8],.03)),FROG,PAINT),
  P(In(.01,Of(El([0,-.04,.74],[.48,.22,.62]),.012),Bx([0,-.4,.9],[.6,.32,.6],.05)),BELLY,{r:.4,cl:.5,sk:1}),
  P(El([0,-.028,.82],[.38,.035,.48]),MAW,{r:.45}),
  P(U(0,both(s=>Sp([s*.43,-.02,.4],.065))),YEL,GOLD)];
 // the bit that peeks out, curled over the lip
 const tongue_lick=()=>[P(U(.07,Tu(.05,[[0,.0,.9],[0,.015,1.25],[0,-.04,1.44],[0,-.16,1.48]],[.1,.12,.12,.095]),El([0,-.17,1.48],[.14,.1,.09])),TONGUE,{r:.18,cl:1}),
  P(Tu(.01,[[0,.135,1.0],[0,.14,1.25],[0,.085,1.4]],.018),'#d82a6c',{r:.3,nl:1}),P(Cp([.06,.12,1.12],[.065,.11,1.34],.016),'#ffd3e4',{e:1,nl:1})];
 // the key that winds it
 const tongue_key=()=>[P(U(.02,Cp([-.52,.08,.05],[-.64,.08,.05],.04),both(s=>To([-.65,.08+s*.13,.05],[1,0,0],.085,.04))),YEL,GOLD)];

 return{
  meshes:{tongue,tongue_jaw,tongue_lick,tongue_key,clawhammer,clawhammer_nail,sledge,sledge_fire,crowbar,crowbar_lock,axe,axe_tag,'axe.fly':fly,nunchucks,nunchucks_chain,nunchucks_leg,
   guitar,guitar_strings,guitar_whammy,stopsign,stopsign_plate,glowstick,glowstick_rod,glowstick_shine},
  // triangles, where 4000 for a weapon and 900 for a part do not fit
  tris:{tongue:4000,tongue_jaw:1200,tongue_lick:500,tongue_key:300,clawhammer:3000,clawhammer_nail:200,sledge:4000,sledge_fire:1100,crowbar:3000,crowbar_lock:400,axe:3200,axe_tag:400,'axe.fly':1800,nunchucks:1500,nunchucks_chain:600,nunchucks_leg:1500,
   guitar:4200,guitar_strings:160,guitar_whammy:200,stopsign:2400,stopsign_plate:1300,glowstick:2200,glowstick_rod:500,glowstick_shine:2200},
  cell:{guitar_strings:.012,sledge_fire:.018,glowstick_shine:.012,nunchucks_chain:.014,axe_tag:.014},
  // where hands go, in gun space: r = trigger hand, l = the other
  grips:{tongue:{r:[0,-.38,-.14],l:[0,-.24,.6]},clawhammer:{r:[0,0,-.1],l:[0,0,.3]},sledge:{r:[0,0,.16],l:[0,0,-.4]},crowbar:{r:[0,0,.05],l:[0,0,-.24]},axe:{r:[0,0,.08],l:[0,0,-.28]},nunchucks:{r:[0,0,.1],l:[0,0,.4]},
   guitar:{r:[0,0,.12],l:[0,0,-.24]},stopsign:{r:[0,0,.1],l:[0,0,-.36]},glowstick:{r:[0,0,.02],l:[0,0,-.3]}},
  boxes:{tongue:[-.2,1.3,.1,.5],clawhammer:[.3,1.7,0,.3],sledge:[.4,2,0,.5],crowbar:[.35,1.8,0,.3],axe:[.35,1.8,0,.45],nunchucks:[-.3,.8,0,.24],guitar:[.2,2.1,0,.5],stopsign:[.35,2.1,0,.4],glowstick:[-.3,1.9,0,.28]}};
})();
