// The stilt walker: a lanky dead monke in a tailcoat and a crumpled top hat, up on two striped stilts
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const FUR='#5c3626',TEAL='#6fae9f',COAT='#7a2bb0',LINING='#ffc814',VEST='#16a59a',RED='#e0202e',WHITE='#f6f2e4',WOOD='#cf8a45',PINK='#ee2f78',INKY='#241a38',HAT='#2b2150',GOLD='#f4b62c',SHIRT='#f3ead2',LEATHER='#43252a';
const cut=(S,list,base,how)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const front=(f,x,y)=>{let z=1.4;while(z>-.4&&f.d(x,y,z)>0)z-=.005;return z};
// upright stripes round a leg, n of them
const stripes=(n,cz=0)=>where((x,y,z)=>(Math.abs(((Math.atan2(x,z-cz)*n/6.2832)%1+1)%1-.5)-.25)*6.2832*.17/n);
const TORSO=U(.2,El([0,.14,0],[.33,.24,.26]),El([0,.48,.02],[.3,.34,.26]),El([0,.82,0],[.47,.3,.3]),two(s=>ball([s*.38,.9,0],.17)),Cp([0,.9,.02],[0,1.12,.1],.17,.14));
function body(){
 const S=TORSO;
 const open=where((x,y,z)=>Math.max(Math.abs(x)-(.05+Math.max(0,y-.28)*.32),.02-z)),coat=Su(0,where((x,y,z)=>.08-y),open);
 const vest=Su(0,where((x,y,z)=>Math.max(.08-y,y-.75)),where((x,y,z)=>-Math.max(Math.abs(x)-(.05+Math.max(0,y-.28)*.32),.02-z)));
 const L=cut(S,[[vest,VEST,.018,{r:.6}],[Su(0,open,where((x,y,z)=>y-.75)),SHIRT,.012,{r:.7}],[coat,COAT,.045,{r:.7}],[where((x,y,z)=>y-.09),RED,.03,{r:.8}]],VEST,{r:.7});
 // two tails, split, with the yellow lining showing at the edge
 const tail=s=>U(.09,[-.07,.07].map(k=>Tu(.04,[[s*(.15+k),.28,-.2],[s*(.22+k*1.3),-.14,-.32],[s*(.3+k*1.2),-.5,-.38],[s*(.36+k*.4),-.76,-.34]],[.12,.105,.085,.02])));
 L.push(...[-1,1].map(s=>P(tail(s),COAT,{r:.7,cs:.8})));
 // lapels, bow tie, buttons, a watch chain
 const on=(x,y,o=.05)=>[x,y,front(S,x,y)+o];
 L.push(P(U(.015,two(s=>Tu(.02,[on(s*.15,1.07),on(s*.27,.9,.055),on(s*.15,.62),on(s*.09,.4,.05)],[.035,.075,.045,.022]))),LINING,{r:.6,cs:.75}));
 const bz=front(S,0,1.0)+.08;
 L.push(P(U(.02,two(s=>Cp([s*.04,1.0,bz],[s*.2,1.0,bz-.035],.035,.09)),ball([0,1.0,bz+.015],.06)),RED,{r:.4,cl:.4,cs:.65}));
 L.push(P(U(0,[.62,.45,.28].map(y=>ball(on(0,y,.03),.042))),GOLD,{r:.2,m:.8,cs:.55}),P(Tu(.01,[on(0,.4,.045),on(.1,.26,.06),on(.24,.28,.065)],.024),GOLD,{r:.2,m:.8,cs:.5}));
 return L;
}
// ---------- a top hat that has been sat on, its lid hanging open with a flower out of it
function hat(){
 const at=f=>Xf(f,[-.04,1.05,-.04],[-.06,0,.14]);
 const crown=U(.04,Cy([0,0,0],[0,.34,0],.35,.03,.31),Cy([0,.3,0],[.09,.68,0],.31,.03,.36));
 const band=where((x,y,z)=>Math.abs(y-.13)-.075),brim=U(.02,Cy([0,-.045,0],[0,.045,0],.54,.04));
 const lid=Xf(Cy([0,0,0],[0,.05,0],.35,.02),[.12,.83,0],[0,0,-.45]);
 return[P(at(Su(0,crown,band,ball([.09,.69,0],.29))),HAT,{r:.6,cs:.9}),P(at(In(0,Of(crown,.018),band)),RED,{r:.5,cs:.7}),P(at(brim),HAT,{r:.6,cs:.8}),
  P(at(In(0,Of(crown,-.016),ball([.09,.69,0],.29))),INKY,{r:.9,nl:1,cs:.6}),P(at(lid),HAT,{r:.6,cs:.7}),
  // the daisy that came up out of it
  P(at(Tu(.01,[[.04,.66,0],[-.06,.86,.03],[-.2,.93,.08]],.032)),'#2f9a3c',{r:.6,cs:.6}),P(at(U(.015,[0,1,2,3,4].map(i=>ball([-.23+Math.sin(i*1.257)*.085,.94+Math.cos(i*1.257)*.085,.1],.062)))),WHITE,{r:.5,cs:.55}),P(at(ball([-.23,.94,.15],.062)),GOLD,{r:.5,cs:.5})];
}
const head=()=>ZBASE.a.bare();
// ---------- arms: long thin sleeves, big cuffs, the hands of look A
function arm(){
 const S=U(.08,ball([0,0,0],.165),Tu(.06,[[0,0,0],[0,-.5,-.07],[0,-.93,.07]],[.115,.095,.12]));
 const palm=U(.08,El([0,-1.12,.15],[.18,.17,.15]),[-1,0,1].map(i=>Tu(.04,[[i*.11,-1.18,.2],[i*.15,-1.37,.26],[i*.14,-1.4,.4]],[.076,.072,.065])),Tu(.04,[[-.12,-1.05,.19],[-.24,-1.15,.28],[-.19,-1.24,.38]],[.08,.068,.058]));
 const cuff=Cy([0,-.84,.035],[0,-1.03,.11],.16,.03,.19);
 return[P(Su(.01,S,where((x,y,z)=>y+.9)),COAT,{r:.7}),...cut(cuff,[[where((x,y,z)=>y+.965),SHIRT,.012,{r:.7,cs:.7}]],LINING,{r:.6,cs:.75}),P(palm,TEAL,{r:.65,cs:.85}),
  P(ball([.15,-.9,.08],.036),GOLD,{r:.2,m:.8,cs:.45})];
}
// ---------- the long trousers. Joint at the hip, the shoe's sole .95 below. s: 0 shod, 1 a sock with his toes out
const leg=s=>()=>{
 const S=Tu(.07,[[0,0,0],[0,-.4,.06],[0,-.74,0]],[.17,.13,.17]);
 const trouser=Su(.012,S,where((x,y,z)=>y+.8));
 // red stripes and a yellow hem laid on the white trouser: each one step proud of it
 const hem=where((x,y,z)=>y+.69),L=[P(trouser,WHITE,{r:.8,cs:.8}),P(In(0,Of(trouser,.03),Su(0,stripes(5),hem)),RED,{r:.8,cs:.8}),P(In(0,Of(trouser,.05),hem),LINING,{r:.7,cs:.7})];
 const u=In(.012,U(.08,El([0,-.83,.1],[.15,.11,.23]),ball([0,-.84,.25],.115),Cp([0,-.7,0],[0,-.83,.01],.11,.125)),Pl([0,-1,0],.935));
 if(!s)L.push(...cut(u,[[where((x,y,z)=>y+.885),INKY,.022,{r:.8,cs:.7}],[where((x,y,z)=>Math.max(.24-z,-.885-y)),WHITE,.012,{r:.4,cs:.7}]],LEATHER,{r:.3,cl:.5}));
 else L.push(...cut(u,[[where((x,y,z)=>.25-z),TEAL,.006,{r:.65,cs:.7}],[where((x,y,z)=>Math.max(z-.25,Math.abs(((y*9)%1+1)%1-.5)-.25)),PINK,.012,{r:.9,cs:.65}]],VEST,{r:.9}),
  P(U(0,[-1,0,1].map(i=>ball([i*.075,-.88,.345-Math.abs(i)*.03],.055))),TEAL,{r:.65,cs:.6}));
 return L;
};
// ---------- one stilt, in the leg's own space: a block under the shoe, the pole down to 2.45 under the hip
function stilt(){
 const pole=Cy([0,-1.0,0],[0,-2.38,0],.095,.02,.082),bands=where((x,y,z)=>Math.abs(((y*2.5)%1+1)%1-.5)-.25),plain=where((x,y,z)=>-bands.d(x,y,z));
 return[...cut(pole,[[bands,PINK,.022,{r:.45,cl:.4,cs:.75}],[plain,WOOD,.012,{r:.55,cs:.75}]],WOOD,{r:.55}),
  ...cut(U(.03,Bx([0,-1.0,.1],[.16,.065,.27],.035),Tu(.03,[[0,-1.3,.02],[0,-1.08,.17]],[.05,.07])),[],WOOD,{r:.55,cs:.7}),
  P(Cy([0,-2.33,0],[0,-2.45,0],.12,.035,.135),INKY,{r:.8,cs:.7}),
  // a leather strap holding the foot down
  P(In(.005,Of(Cp([0,-.78,.18],[0,-.92,.18],.12),.02),where((x,y,z)=>Math.max(Math.abs(z-.18)-.05,-.96-y))),LEATHER,{r:.5,cs:.6})];
}
ZADD('stilts',{head:[head,.021,1100,.026],hat:[hat,.022,330,.026],body:[body,.024,950,.026],arm:[arm,.022,320,.022],leg:[leg(0),.018,330,.022],legr:[leg(1),.018,330,.022],stilt:[stilt,.018,240,.024]});
})();
