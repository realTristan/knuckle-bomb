// Grinder: a skater monke in a dented lid, a shirt far too big, knee pads, and the board he will not let go of
(()=>{
const A=ZBASE.a,ball=(p,r)=>El(p,[r,r,r]),two=f=>[-1,1].map(f),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const TEE='#12a8a0',TEE2='#0c6f70',SHORTS='#54407c',FUR='#5c3626',FLESH='#8e7cb4',SKIN='#6fae9f',HELM='#e8323c',HELM2='#8f1830',WHITE='#f6f2e4',INK='#241a38',YEL='#ffc814',PINK='#ff6ea8',
 DECK='#2b2238',WOODC='#c98a48',STEEL='#aab4c8',SHOE='#ff7a1a',GUM='#b9793a';
const soft={r:.85},hard={r:.35,cl:.5};
const cut=(S,list,base,how=soft)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.012,o=soft],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const slab=(lo,hi)=>where((x,y,z)=>Math.max(lo-y,y-hi));

// ---------- head: A's bare one, in a skate lid that has been through a lot
function head(){
 const C=[0,.93,-.06],tilt=[-.17,0,.05],at=f=>Xf(f,C,tilt);
 const outer=at(El([0,0,0],[.69,.55,.65])),cutoff=at(Pl([0,-1,0],.02));
 const dome=In(.015,outer,cutoff),vents=[[-.2,.5,.08],[.2,.5,.08],[-.23,.47,-.26],[.23,.47,-.26]].map(p=>at(Xf(El([0,0,0],[.07,.1,.15]),p,[0,0,-p[0]])));
 const stripe=at(where((x,y,z)=>Math.abs(x)-.085)),rim=at(where((x,y,z)=>y-.09));
 const shell=Su(.012,dome,vents);
 return[...A.bare(),
  ...cut(shell,[[stripe,WHITE,.008,hard],[rim,HELM2,.014,hard]],HELM,hard),
  P(In(.01,Of(outer,-.06),cutoff),INK,{r:.9,nl:1}),
  // stickers on the side
  P(U(0,[-1,1].map(s=>at(Xf(Cy([0,0,0],[s*.045,0,0],.11,.01),[s*.665,.2,.08])))),YEL,{r:.4,cs:.6})];
}
const jaw=()=>[...A.jaw(),P(U(.03,Tu(.02,[[-.04,-.02,.42],[-.1,-.06,.6],[-.17,-.19,.64]],[.06,.075,.05])),'#ff5a8a',{r:.25,cl:1,cs:.6})];

// ---------- a shirt two sizes too big, and baggy shorts
const TORSO=()=>U(.18,El([0,.5,.03],[.4,.38,.31]),El([0,.84,0],[.5,.31,.32]),two(s=>ball([s*.4,.9,0],.18)),Cp([0,.92,.03],[0,1.1,.12],.2,.17));
const front=(f,x,y)=>{let z=1.4;while(z>-.2&&f.d(x,y,z)>0)z-=.006;return z};
function body(){
 // the shirt: one bell that flares to a loose wavy hem
 const bell=U(.14,TORSO(),Cy([0,.22,-.01],[0,.7,.02],.45,.05,.36));
 const hem=where((x,y,z)=>.24+Math.sin(Math.atan2(x,z)*5)*.05-y);
 const shirt=In(.015,bell,hem);
 const neck=El([0,1.15,.2],[.2,.17,.22]);
 // a big print: a banana with a skull's grin, a ring round it
 const print=(x,y)=>Math.hypot(x/.235,(y-.62)/.235)-1;
 const ring=where((x,y,z)=>Math.max(print(x,y)*.235,.05-z));
 const ban=where((x,y,z)=>Math.max(Math.hypot(x+.07,y-.7)-.2,-(Math.hypot(x+.14,y-.77)-.2),.05-z));
 const L=cut(Su(.02,shirt,neck),[[ring,INK,.012],[ban,YEL,.026],[where((x,y,z)=>y-.34),TEE2,.012]],TEE);
 L.push(P(In(.02,El([0,.98,.06],[.26,.18,.2]),neck),FLESH,{r:.7,nl:1}));
 // shorts under it and a belt chain
 L.push(P(In(.02,El([0,.12,0],[.37,.25,.29]),Pl([0,1,0],.31)),SHORTS,soft),
  P(Tu(.01,[[.33,.22,.14],[.42,-.02,.16],[.38,-.06,-.04],[.34,.1,-.18]],.028),STEEL,{r:.3,m:.8,cs:.6}));
 return L;
}
// the tail of the shirt, flying. Hinged at the small of the back
function flap(){
 const sheet=Xf(Poly([[-.36,.04],[.36,.04],[.46,-.36],[.24,-.28],[.06,-.46],[-.18,-.3],[-.44,-.4]],.055,.04),[0,0,0],[0,0,0]);
 return[...cut(sheet,[[where((x,y,z)=>y+.34-Math.abs(x)*.05),TEE2,.006]],TEE)];
}
// ---------- arms: a wide short sleeve, an elbow pad, a wrist guard, a hand
const LIMB=()=>U(.08,Tu(.06,[[0,0,0],[0,-.5,-.08],[0,-.98,.1]],[.135,.105,.12]),ball([0,0,0],.16));
const hand=()=>U(.08,El([0,-1.13,.15],[.18,.17,.15]),[-1,0,1].map(i=>Tu(.035,[[i*.11,-1.18,.19],[i*.14,-1.33,.25],[i*.13,-1.33,.39]],[.078,.072,.062])),Tu(.04,[[-.12,-1.05,.19],[-.22,-1.16,.28],[-.17,-1.24,.36]],[.08,.068,.056]));
function arm(){
 const sl=In(.015,U(.08,Tu(.05,[[0,0,0],[0,-.4,-.065]],[.19,.18]),ball([0,0,0],.2)),where((x,y,z)=>-.36-y));
 const pad=In(.015,Of(LIMB(),.06),where((x,y,z)=>Math.max(Math.abs(y+.55)-.12,z+.02)));
 const guard=In(.01,Of(LIMB(),.035),slab(-.98,-.77));
 return[...cut(sl,[[where((x,y,z)=>y+.29),TEE2,.01]],TEE),P(Su(0,LIMB(),slab(-.34,.6)),FLESH,{r:.75}),
  P(pad,INK,hard),P(guard,INK,{r:.5,cs:.8}),P(In(.01,Of(LIMB(),.047),slab(-.9,-.85)),PINK,{r:.5,nl:1,cs:.6}),P(hand(),SKIN,{r:.65,cs:.85})];
}
// ---------- legs. A leg is hip, knee, ankle: straight for walking, bent for riding
const pegleg=(knee,ankle,sock)=>{
 const thigh=Tu(.06,[[0,0,0],knee],[.17,.13]),shin=Tu(.05,[knee,ankle],[.115,.095]),l=U(.05,thigh,shin);
 const short=In(.015,Of(thigh,.045),Pl(knee.map(v=>-v),-Math.hypot(...knee)*.8));
 const[kx,ky,kz]=knee;
 const cap=El([kx,ky-.005,kz+.105],[.12,.14,.09]);
 const pad=U(.02,In(.01,Of(l,.05),where((x,y,z)=>Math.max(Math.abs(y-ky)-.095,-(z-kz+.03)))),cap);
 const[ax,ay,az]=ankle,y=ay-.07;
 const shoe=In(.015,U(.08,El([ax,y,az+.09],[.15,.11,.23]),ball([ax,y-.01,az+.24],.11),ball([ax,y+.04,az],.125)),Pl([0,-1,0],-(y-.095)));
 const stripes=where((X,Y,Z)=>Math.abs(((Y-ay)/.11%1+1)%1-.5)*.11-.028);
 return[P(Su(.01,l,short),SKIN,{r:.7}),P(In(.01,Of(shin,.018),where((x,Y,z)=>Math.max(Y-ay-.24,ay-.02-Y))),WHITE,soft),
  P(In(.005,Of(shin,.032),stripes,slab(ay+.08,ay+.23)),HELM,{r:.8,nl:1,cs:.7}),
  P(short,SHORTS,soft),P(pad,INK,hard),P(In(.008,Of(cap,.016),where((x,Y,z)=>Math.max(Math.abs(Y-ky)-.06,kz+.1-z))),YEL,hard),
  ...cut(shoe,[[where((x,Y,z)=>Y-(y-.045)),WHITE,.022],[where((x,Y,z)=>Math.max(az+.23-z,y-.045-Y)),WHITE,.012]],SHOE,{r:.45,cl:.4}),
  P(U(0,[.1,.17].map((d,i)=>Cp([ax-.075,y+.105-i*.02,az+d],[ax+.075,y+.105-i*.02,az+d],.022))),INK,{r:.7,cs:.5})];
};
const leg=()=>pegleg([0,-.42,.07],[0,-.785,0]);
const bleg=()=>pegleg([0,-.24,.33],[0,-.485,0]);
// ---------- the board: length along z, the wheels stand on y = 0
function board(){
 const deck=U(.04,Bx([0,.185,0],[.24,.035,.6],.03),two(s=>Xf(El([0,0,0],[.24,.035,.2]),[0,.23,s*.72],[-s*.38,0,0])),two(s=>Xf(Bx([0,0,0],[.23,.035,.1],.03),[0,.205,s*.62],[-s*.3,0,0])));
 const bolt=(x,y,z)=>Math.max(Math.abs(x)-.055-.0,Math.abs(z)-.5);
 return[P(In(.008,deck,where((x,y,z)=>Math.max(-(y-.19-Math.max(0,Math.abs(z)-.55)*.38),-9))),DECK,{r:.9}),
  // underneath: paint, a lightning stripe
  ...cut(In(.008,deck,where((x,y,z)=>y-.19-Math.max(0,Math.abs(z)-.55)*.38)),[[where((x,y,z)=>Math.abs(x-Math.abs(((z*2.6)%1+1)%1-.5)*.24+.06)-.06),YEL,.006,hard]],PINK,hard),
  P(U(.02,two(s=>U(.02,Bx([0,.13,s*.44],[.07,.035,.07],.02),Cp([-.22,.1,s*.44],[.22,.1,s*.44],.032)))),STEEL,{r:.3,m:.85}),
  P(U(0,[-1,1].flatMap(s=>two(t=>Cy([s*.17,.1,t*.44],[s*.3,.1,t*.44],.1,.035)))),WHITE,{r:.4,cl:.4}),
  P(U(0,[-1,1].flatMap(s=>two(t=>Cy([s*.29,.1,t*.44],[s*.322,.1,t*.44],.045,.008)))),HELM,{r:.4,cs:.6,nl:1})];
}
ZADD('skater',{head:[head,.024,950],jaw:[jaw,.022,220,.024],body:[body,.026,700],flap:[flap,.022,110,.022],arm:[arm,.024,330,.024],leg:[leg,.024,270,.024],bleg:[bleg,.024,270,.024],board:[board,.022,320,.024]});
})();
