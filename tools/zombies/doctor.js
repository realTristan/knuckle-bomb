// Head Doctor, the hospital's boss, and what the other four of the ward share (ZBASE.ward: miner, nurse, patient and surgeon
// are read after this file)
(()=>{
const A=ZBASE.a,ball=(p,r)=>El(p,[r,r,r]),two=f=>[-1,1].map(f),all=[-9,-9,-9,9,9,9];
const where=g=>mk(g,all),slab=(lo,hi)=>where((x,y,z)=>Math.max(lo-y,y-hi));
// one surface cut into pieces of different stuff, as in a.js. list: [region, colour, lift, how], a later one wins
const cut=(S,list,base,how={r:.8})=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const front=(f,x,y,lift=0)=>{let z=1.5;while(z>-.4&&f.d(x,y,z)>lift)z-=.005;return z};
const back=(f,x,y)=>{let z=-1.5;while(z<.4&&f.d(x,y,z)>0)z+=.005;return z};
// a flat drawing in x and y pushed through z
const through=(f,z0=-9,z1=9)=>mk((x,y,z)=>Math.max(f.d(x,y,0),z0-z,z-z1),[f.b[0],f.b[1],z0,f.b[3],f.b[4],z1]);
const cross=(c,s,d=.03)=>U(0,Bx(c,[s*.34,s,d],Math.min(.012,d)),Bx(c,[s,s*.34,d],Math.min(.012,d)));
const oval=(cx,cy,rx,ry,z0=.05)=>where((x,y,z)=>Math.max((Math.hypot((x-cx)/rx,(y-cy)/ry)-1)*Math.min(rx,ry),z0-z));
const TORSO=()=>U(.18,El([0,.12,0],[.36,.24,.28]),El([0,.42,.05],[.37,.3,.3]),El([0,.76,.03],[.5,.34,.33]),El([0,.86,-.13],[.4,.3,.3]),two(s=>ball([s*.4,.88,0],.19)),Cp([0,.92,.04],[0,1.1,.14],.2,.17));
const LIMB=()=>U(.08,Tu(.06,[[0,0,0],[0,-.5,-.08],[0,-.98,.1]],[.16,.125,.15]),ball([0,0,0],.17));
const SHIN=()=>Tu(.08,[[0,0,0],[0,-.42,.09],[0,-.8,-.01]],[.19,.135,.12]);
const hand=(c,s=1)=>P(U(.09,El([0,-1.13,.17],[.22*s,.2*s,.18*s]),[-1,0,1].map(i=>Tu(.04,[[i*.14*s,-1.2,.22],[i*.18*s,-1.2-.19*s,.28],[i*.17*s,-1.2-.22*s,.44]],[.097*s,.092*s,.08*s])),Tu(.05,[[-.16,-1.06,.22],[-.28*s,-1.18,.32],[-.22,-1.28,.43]],[.1*s,.085*s,.07*s])),c,{r:.6,cs:.85});
// a shoe: upper, sole, and a cap over the toe
const shoe=(up,sole,cap=up)=>{const S=In(.012,U(.08,El([0,-.83,.1],[.17,.12,.24]),ball([0,-.84,.27],.125),ball([0,-.8,0],.135)),Pl([0,-1,0],.94));
 return cut(S,[[slab(-9,-.885),sole,.024,{r:.6,cs:.7}],[where((x,y,z)=>Math.max(.27-z,-.885-y,y+.8)),cap,.012,{r:.35,cs:.7,nl:1}]],up,{r:.4,cl:.5})};
// a foot without its shoe: three fat toes with black nails
const foot=c=>[P(U(.06,El([0,-.86,.09],[.165,.09,.23]),Cp([0,-.72,0],[0,-.85,.04],.14,.135),[-1,0,1].map(i=>ball([i*.11,-.885,.32-Math.abs(i)*.03],.07))),c,{r:.65}),
 P(U(0,[-1,1].map(i=>El([i*.085,-.855,.372],[.062,.05,.056]))),'#1c0f26',{r:.5,nl:1,cs:.45})];
// a name tag with two lines of scrawl, on the front of T
const tag=(T,x,y,lift,c='#f6f2e4')=>{const z=front(T,x,y)+lift,line=(dy,w)=>Cp([x-w,y+dy+.006,z+.022],[x+w*.8,y+dy-.006,z+.022],.009);
 return[P(Xf(Bx([0,0,0],[.15,.1,.022],.018),[x,y,z]),c,{r:.5,cs:.6}),P(U(0,line(.035,.09),line(-.035,.06)),'#241a38',{r:.7,nl:1,cs:.4})]};
// look A's head as it is
const bare=()=>A.bare();
// the shin of a bare foot stops inside its ankle
const BARE=()=>Su(0,SHIN(),where((x,y,z)=>y+.76));
ZBASE.ward={BARE,bare,ball,two,where,slab,cut,front,back,through,cross,oval,TORSO,LIMB,SHIN,hand,shoe,foot,tag};

const FUR='#5c3626',TEAL='#6fae9f',FLESH='#8e7cb4',BONE='#f1e2b8',TOOTH='#fff3cc',DARK='#1c0f26',WHITE='#f6f2e4',STEEL='#aab6cc',
 COAT='#eef0f6',COAT2='#c3c9da',SHIRT='#5b2f8c',TIE='#d8202e',HAIR='#f4f1ff',GLOW='#8dff3c',GLOVE='#1a9a8a',PANTS='#2b2a47',RUBBER='#30233c',BRASS='#e0a72c';
const glass={r:.08,cl:1};

// ---------- head: a great domed skull with white tufts over the ears, round glasses and a head mirror. The jaw is look A's
function head(){
 const skull=U(.17,El([0,.62,-.05],[.63,.54,.55]),El([0,.93,-.03],[.71,.43,.6]),El([0,.37,.08],[.52,.33,.44]),two(s=>ball([s*.33,.3,.24],.2)));
 const muzzle=U(.1,El([0,.3,.4],[.43,.22,.3]),El([0,.38,.5],[.24,.15,.22]));
 const live=[-.24,.55,.52],other=[.24,.55,.52];
 const sockets=[ball([-.24,.55,.62],.17),ball([.24,.55,.62],.17)];
 const face=Su(.035,U(.07,skull,muzzle),sockets,El([-.06,.4,.73],[.035,.045,.08]),El([0,.085,.52],[.38,.15,.34]));
 const mask=In(0,U(.07,ball([-.24,.57,.55],.27),ball([.24,.57,.55],.27),El([0,.28,.52],[.46,.27,.36])),where((x,y,z)=>.02-z));
 // the band of the mirror, round the head
 const band=where((x,y,z)=>Math.abs(y-.98+z*.14)-.058);
 // a crack in the dome where the ideas get out
 const crack=U(0,[[[.4,1.34,.22],[.3,1.22,.5]],[[.3,1.22,.5],[.42,1.14,.5]],[[.3,1.22,.5],[.16,1.2,.55]]].map(([a,b])=>Cp(a,b,.035,.028)));
 const L=cut(face,[[mask,TEAL,.012,{r:.6,nl:1}],[band,'#4a2f45',.034,{r:.5,cs:.75}],
  // the holes: the two sockets and the dark of the mouth
  ...[-1,1].map(s=>[oval(s*.24,.55,.178,.178,.2),'#3d2450',-.016,{r:.6,nl:1,cs:.7}]),[oval(0,.15,.35,.1,.2),'#2c0616',-.016,{r:.5,nl:1,cs:.7}]],'#a3cdb4',{r:.5,cl:.25});
 L.push(P(In(0,Of(face,.012),crack),'#7a1020',{r:.6,nl:1,cs:.5}));
 // eyes, not of one size, looking two ways
 L.push(P(U(0,ball([-.24,.55,.52],.16),ball([.24,.56,.51],.135)),WHITE,{r:.15,cl:1,cs:.62,lk:1}),
  P(U(0,ball([-.22,.545,.665],.055),ball([.22,.575,.64],.032)),DARK,{r:.2,cl:1,nl:1,cs:.38,lk:1}));
 // round glasses
 L.push(P(U(.012,two(s=>To([s*.255,.55,.745],[s*.12,0,1],.185,.05)),Tu(0,[[-.085,.6,.775],[0,.625,.79],[.085,.6,.775]],.04)),BRASS,{r:.25,m:.8,cs:.55}));
 // bushy brows that stick up and out
 L.push(P(U(.05,two(s=>Tu(.04,[[s*.08,.74,.6],[s*.34,.86,.55],[s*.62,.9,.34]],[.075,.09,.015]))),HAIR,{r:.8,cs:.7}));
 // upper teeth
 L.push(P(U(0,[[-.19,.1,.082],[0,.12,.088],[.19,.1,.082]].map(([x,l,w])=>{const z=.74-x*x*1.1;return Cp([x,.215,z],[x,.215-l,z+.012],w,w*.8)})),TOOTH,{r:.2,cl:.9,cs:.7,lk:1}));
 // the mirror: a dish of steel with a hole to look through, on a short arm
 const at=f=>Xf(f,[-.2,1.1,front(skull,-.2,1.1)+.09],[-.32,-.14,0]);
 L.push(P(at(Su(.015,Cy([0,0,-.035],[0,0,.05],.27,.025,.29),Cy([0,0,-.2],[0,0,.2],.075,.01))),'#e4ecff',{r:.16,m:.75,cs:.75}),
  P(at(To([0,0,.03],[0,0,1],.285,.04)),STEEL,{r:.3,m:.8,cs:.7}),P(at(Cy([0,0,-.06],[0,0,-.01],.085,.005)),DARK,{r:.8,nl:1,cs:.7}),
  P(at(Cp([0,-.2,-.03],[0,-.06,-.14],.05)),STEEL,{r:.3,m:.8,cs:.7}));
 // what hair is left: two great white shocks
 L.push(P(U(.055,two(s=>[[[s*.6,.82,-.14],[s*.86,.94,-.18],[s*1.06,1.18,-.22]],[[s*.62,.72,-.22],[s*.94,.68,-.3],[s*1.12,.8,-.38]],[[s*.52,.72,-.38],[s*.7,.5,-.52],[s*.88,.48,-.62]]].map((p,i)=>Tu(.05,p,[.17,.13,.015]))).flat()),HAIR,{r:.8,cs:.9}));
 for(const s of[-1,1]){const c=[s*.7,.5,-.02],f=Xf(El([0,0,0],[.2,.22,.085]),c,[0,s*.38,0]);
  L.push(...cut(f,[[Xf(El([0,0,0],[.115,.13,.085]),[s*.71,.5,.07],[0,s*.38,0]),'#c47a98',-.016,{r:.6,nl:1,cs:.7}]],FUR,{r:.85,cs:.8}))}
 return L;
}
// ---------- body: a long white coat, open over a purple shirt and a loud tie, pens in the pocket
function body(){
 const T=TORSO(),skirt=Cy([0,.34,0],[0,-.46,-.02],.35,.09,.56),S=Su(.02,U(.12,T,skirt),where((x,y,z)=>y+.44));
 const gap=y=>y>.42?.06+(y-.42)*.36:.06+(.42-y)*.17,open=where((x,y,z)=>Math.max(Math.abs(x)-gap(y),.02-z));
 const L=cut(S,[
  [open,SHIRT,-.022,{r:.8}],
  [In(0,open,slab(-.9,.17)),PANTS,-.022,{r:.9}],
  [In(0,open,slab(.17,.28)),RUBBER,-.008,{r:.5,cs:.7}],
  [slab(-.9,-.385),COAT2,.012,{r:.8,cs:.7}],
  [where((x,y,z)=>Math.max(Math.abs(x)-.014,z+.1,y-.32)),COAT2,-.012,{r:.8,nl:1,cs:.6}]],COAT,{r:.75});
 // lapels, standing off the coat
 L.push(P(U(.015,two(s=>Tu(.03,[[s*.2,1.1,.16],[s*.28,.96],[s*.2,.9],[s*.24,.74],[s*.12,.48]].map(([x,y,z])=>[x,y,z??front(S,x,y)+.012]),[.05,.085,.04,.062,.022]))),COAT,{r:.7,cs:.75}));
 L.push(P(U(.025,Xf(El([0,0,0],[.085,.065,.06]),[0,.965,front(S,0,.965)+.025]),Xf(Poly([[-.04,0],[.04,0],[.1,-.32],[0,-.46],[-.1,-.32]],.028,.012),[0,.93,front(S,0,.75)+.035],[-.04,0,.06])),TIE,{r:.45,cs:.7}));
 // pockets, three pens, and a name tag
 L.push(P(U(0,two(s=>In(.006,Of(S,.018),through(Bx([s*.33,.16,0],[.12,.1,1],.03),0,1)))),COAT2,{r:.8,cs:.7}));
 for(const[i,c]of[[0,'#e8323c'],[1,'#2f7de8'],[2,'#ffc93c']]){const x=-.4+i*.075,z=front(S,x,.27)+.035;L.push(P(Cp([x,.24,z],[x-.012,.4-i*.015,z+.015],.028),c,{r:.4,cs:.5}))}
 L.push(...tag(S,.31,.68,.015));
 return L;
}
// ---------- arms: coat sleeves rolled at the wrist, long rubber gloves. Joint at the shoulder
function arm(){return[...cut(LIMB(),[[slab(-.82,.6),COAT,.032,{r:.75}],[slab(-.86,-.72),COAT2,.05,{r:.8,cs:.7}],[slab(-1.4,-.9),GLOVE,.014,{r:.3,cl:.6}]],FLESH),hand(GLOVE)]}
// ---------- legs: short, dark trousers, long shiny shoes
function leg(){return[...cut(SHIN(),[[slab(-.76,.6),PANTS,.03,{r:.9}]],'#c9b4d8'),...shoe('#241a38','#5c4a6a','#f6f2e4')]}

// ---------- the tank on its back: glowing drip in a fat glass, brass ends, two hoses into the neck. Drawn on the torso
const hoses=()=>two(s=>Tu(.04,[[s*.22,1.52,-.72],[s*.52,1.6,-.55],[s*.56,1.28,-.34],[s*.36,1.0,-.2]],.07));
const LIQ=(x,y,z)=>y>1.2+.035*Math.sin(x*11+z*9)?'#e6ffd0':Math.sin(x*9+y*13)*Math.sin(z*11-y*7)>.55?'#c9ff5a':GLOW;
function tank(){
 const jar=Cy([0,.38,-.74],[0,1.34,-.74],.37,.09);
 const cap=(y,h)=>Cy([0,y,-.74],[0,y+h,-.74],.41,.04);
 return[P(jar,GLOW,{e:1,cf:LIQ}),
  P(U(.04,cap(.28,.17),cap(1.28,.15),Cp([0,1.42,-.74],[0,1.54,-.72],.14),two(s=>Cp([s*.14,1.5,-.72],[s*.24,1.52,-.72],.08))),BRASS,{r:.28,m:.8}),
  P(U(0,two(s=>Cp([s*.32,.42,-.99],[s*.32,1.32,-.99],.045)),To([0,.86,-.74],[0,1,0],.385,.03)),STEEL,{r:.3,m:.8,cs:.8}),
  P(U(0,[[-.14,.62,-1.08,.07],[.1,.86,-1.1,.045],[-.06,1.06,-1.09,.035],[.18,.56,-1.06,.04]].map(([x,y,z,r])=>ball([x,y,z],r))),'#eaffd0',{e:1,cs:.6,nl:1}),
  P(U(0,hoses()),'#c2456a',{r:.25,cl:.9}),
  P(U(0,two(s=>To([s*.47,1.15,-.27],[s*-.5,-.75,.4],.075,.035))),STEEL,{r:.3,m:.8,cs:.6}),
  // a pressure dial, well into the red
  P(Cy([.4,.5,-.9],[.53,.5,-.96],.15,.02),STEEL,{r:.3,m:.8,cs:.6}),P(Cy([.5,.5,-.945],[.555,.5,-.97],.11,.005),WHITE,{r:.4,nl:1,cs:.6}),
  P(Cp([.56,.5,-.975],[.565,.57,-.92],.02),TIE,{r:.4,nl:1,cs:.5})];
}
// burst: the glass gone, jagged stumps in the brass, the hoses limp
function burst(){
 const zig=(y,up,n)=>where((x,Y,z)=>{const a=Math.atan2(x,z+.74)*n/6.2832,t=Math.abs((a%1+1)%1-.5)*2;return (Y-(y+up*t))*(up>0?1:1)});
 const shell=(a,b)=>Su(0,Cy([0,a,-.74],[0,b,-.74],.37,.02),Cy([0,a-.1,-.74],[0,b+.1,-.74],.3,.01));
 const cap=(y,h)=>Cy([0,y,-.74],[0,y+h,-.74],.41,.04);
 const limp=two(s=>Tu(.04,[[s*.22,1.52,-.72],[s*.52,1.54,-.6],[s*.68,1.15,-.5],[s*.72,.7,-.46],[s*.7,.44,-.42]],.07));
 return[P(U(.04,cap(.28,.17),cap(1.28,.15),Cp([0,1.42,-.74],[.06,1.54,-.72],.14)),BRASS,{r:.28,m:.8}),
  P(Su(.006,shell(.42,.86),zig(.52,.32,5)),'#b9e6c8',{r:.08,cl:1,cs:.7}),
  P(Su(.006,shell(.95,1.32),where((x,y,z)=>-(y-1.22+.24*Math.abs(((Math.atan2(x,z+.74)*4/6.2832)%1+1)%1-.5)*2))),'#b9e6c8',{r:.08,cl:1,cs:.7}),
  P(U(0,Cp([0,.4,-.74],[0,1.34,-.74],.06)),STEEL,{r:.3,m:.8,cs:.7}),
  P(Cy([0,.44,-.74],[0,.52,-.74],.31,.03),GLOW,{e:1,cs:.8}),
  P(U(.03,[[.3,.4,-.94],[-.2,.38,-1.02],[-.34,.4,-.66]].map(([x,y,z],i)=>Tu(.02,[[x,y,z],[x*1.12,y-.16-i*.06,z-.02],[x*1.13,y-.28-i*.08,z-.02]],[.06,.035,.055]))),GLOW,{e:1,cs:.6}),
  P(U(0,limp),'#c2456a',{r:.25,cl:.9}),P(U(0,two(s=>ball([s*.7,.42,-.42],.085))),GLOW,{e:1,cs:.7})];
}
// ---------- the syringes it jabs and throws: grip at the origin, needle up
const syr=(at,rz=0,s=1)=>{const p=f=>Xf(f,at,[0,0,rz],s);
 return{glass:p(Cy([0,.04,0],[0,.52,0],.11,.03)),metal:p(U(.015,Cy([0,.52,0],[0,.6,0],.13,.015),Cy([0,0,0],[0,.06,0],.15,.01),Cy([0,-.26,0],[0,.02,0],.04,.008),Cy([0,-.3,0],[0,-.23,0],.12,.02))),needle:p(Tu(0,[[0,.58,0],[0,.94,0]],[.042,.03]))}};
const syringes=list=>[P(U(0,list.map(q=>q.glass)),GLOW,{e:1}),P(U(0,list.map(q=>q.metal)),STEEL,{r:.3,m:.8,cs:.7}),P(U(0,list.map(q=>q.needle)),'#e4ecff',{r:.2,m:.7,cs:.5})];
const syringe=()=>syringes([syr([0,0,0],0,1.15)]);
const fan=()=>syringes([syr([-.16,0,0],.55,.9),syr([0,.04,0],0,.9),syr([.16,0,0],-.55,.9)]);

ZADD('doctor',{head:[head,.026,1850],body:[body,.028,800,.03],arm:[arm,.025,300],leg:[leg,.025,180],
 tank:[tank,.028,450],burst:[burst,.026,590],syringe:[syringe,.022,160,.02],fan:[fan,.022,300,.02]});
})();
