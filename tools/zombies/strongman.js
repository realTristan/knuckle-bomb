// The strongman: all chest and arms on tiny legs, a leopard leotard over one shoulder, a moustache wider than his head
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const FUR='#5c3626',SKIN='#9683bd',TEAL='#6fae9f',HIDE='#f7a81e',SPOT='#43200f',LEATHER='#4a2616',GOLD='#f4b62c',RED='#e0202e',WHITE='#f6f2e4',STEEL='#b9c2d4',HAIR='#2c1610',PINK='#ee2f78',BOOT='#b3202c';
const cut=(S,list,base,how)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const front=(f,x,y)=>{let z=1.6;while(z>-.4&&f.d(x,y,z)>0)z-=.006;return z};
const back=(f,x,y)=>{let z=-1.6;while(z<.4&&f.d(x,y,z)>0)z+=.006;return z};
const TORSO=U(.24,El([0,.12,0],[.38,.25,.3]),El([0,.46,.04],[.4,.34,.33]),El([0,.93,.02],[.86,.46,.46]),El([0,1.15,-.17],[.6,.36,.36]),two(s=>ball([s*.72,1.07,0],.29)),Cp([0,1.15,.04],[0,1.36,.16],.27,.24));
function body(){
 const S=TORSO;
 // the leotard leaves one shoulder and half the chest bare
 const top=where((x,y,z)=>y-(1.02+x*.62+.0*z)),belt=where((x,y,z)=>Math.abs(y-.34)-.085);
 const spot=(x,y,r,b)=>Di(ball([x,y,b?back(S,x,y):front(S,x,y)],r),(X,Y,Z)=>.022*Math.sin(X*29+Y*11)*Math.sin(Y*31-Z*13),.03);
 const spots=U(0,spot(-.42,.72,.12),spot(.06,.66,.1),spot(.44,.9,.13),spot(-.12,.12,.11),spot(.2,.18,.08),spot(.5,1.22,.11),spot(-.26,.52,.07),spot(.24,.5,.08),spot(-.35,.82,.12,1),spot(.3,.74,.13,1),spot(.04,.54,.09,1),spot(-.16,.14,.1,1),spot(.46,1.14,.12,1));
 const leo=Su(0,top,belt);
 const L=cut(S,[[leo,HIDE,.028,{r:.75}],[In(0,spots,leo),SPOT,.042,{r:.8,cs:.65}],[belt,LEATHER,.065,{r:.4,cl:.4,cs:.8}]],SKIN,{r:.7});
 // the buckle, big as a saucer
 const bz=front(S,0,.34)+.09;
 L.push(P(Su(.01,Xf(El([0,0,0],[.2,.16,.05]),[0,.34,bz]),Xf(El([0,0,0],[.115,.085,.08]),[0,.34,bz+.06])),GOLD,{r:.2,m:.85,cs:.55}),P(Xf(El([0,0,0],[.08,.06,.04]),[0,.34,bz+.015]),RED,{r:.15,cl:1,cs:.5}));
 // a heart tattooed on the bare side
 const hx=-.44,hy=.98,hz=front(S,hx,hy);
 const heart=U(.02,two(k=>ball([hx+k*.08,hy+.05,hz],.105)),Cp([hx,hy+.01,hz],[hx+.01,hy-.15,front(S,hx,hy-.14)],.11,.025));
 L.push(P(In(0,Of(S,.018),heart),PINK,{r:.6,nl:1,cs:.55}));
 // a thrown knife that never came out
 const at=f=>Xf(f,[-.38,1.3,-.48],[-.85,0,.35]);
 L.push(P(at(Bx([0,.1,0],[.085,.17,.025],.015)),STEEL,{m:.8,r:.25,cs:.6}),P(at(Bx([0,.29,0],[.15,.035,.055],.02)),GOLD,{m:.6,r:.3,cs:.55}),P(at(Cp([0,.33,0],[0,.6,0],.07,.082)),RED,{r:.4,cl:.5,cs:.65}));
 return L;
}
// ---------- the moustache and what is left of a centre parting: both ride on the bare head of look A
function tache(){
 const half=s=>Tu(.05,[[.02,.3,.76],[.24,.25,.76],[.48,.24,.64],[.72,.29,.52],[.9,.43,.44],[.93,.6,.42],[.82,.66,.42]].map(([x,y,z])=>[x*s,y,z]),[.09,.105,.085,.065,.055,.045,.022]);
 const lock=s=>Tu(.08,[[.04,1.14,.24],[.2,1.22,.2],[.42,1.14,.16],[.5,.98,.22],[.42,.94,.3]].map(([x,y,z])=>[x*s,y,z]),[.1,.13,.11,.07,.025]);
 return[P(U(.05,half(-1),half(1)),HAIR,{r:.85,cs:.75}),P(U(.02,lock(-1),lock(1)),HAIR,{r:.75,cs:.8})];
}
const head=()=>ZBASE.a.bare();
// ---------- arms like hams, the shoulder at the joint, the fist 1.45 below
function arm(){
 const S=U(.1,ball([0,-.02,0],.27),El([.02,-.38,.02],[.25,.31,.26]),Tu(.08,[[0,-.2,0],[0,-.7,-.04],[0,-1.2,.1]],[.18,.15,.15]),El([.01,-.98,.06],[.25,.27,.24]));
 const F=[-1.5,-.5,.5,1.5],fist=U(.025,U(.06,El([0,-1.42,.14],[.27,.2,.22])),F.map(i=>Tu(.02,[[i*.13,-1.47,.28],[i*.145,-1.64,.34],[i*.14,-1.71,.18]],[.078,.072,.058])),Tu(.03,[[-.22,-1.34,.22],[-.29,-1.49,.36],[-.2,-1.58,.45]],[.092,.077,.058]));
 return[...cut(S,[[where((x,y,z)=>Math.abs(y+1.2)-.09),LEATHER,.035,{r:.35,cl:.5,cs:.75}]],SKIN,{r:.7}),
  P(U(0,[0,1,2,3,4,5].map(i=>{const a=i*1.047;return ball([Math.sin(a)*.2,-1.2,.09+Math.cos(a)*.2],.042)})),STEEL,{m:.9,r:.2,cs:.6}),
  P(fist,TEAL,{r:.65,cs:.85})];
}
// ---------- legs: tiny. Tights, one sock, laced boots. The joint at the hip, the sole .95 below
const leg=(sock)=>()=>{
 const S=Tu(.08,[[0,0,0],[0,-.42,.06],[0,-.74,0]],[.17,.11,.1]);
 const boot=In(.012,U(.08,El([0,-.83,.1],[.17,.12,.25]),ball([0,-.84,.26],.12),Cp([0,-.57,0],[0,-.82,.02],.13,.15)),Pl([0,-1,0],.935));
 const list=sock?[[where((x,y,z)=>Math.max(y+.34,Math.abs(((y*6.5)%1+1)%1-.5)-.25)),WHITE,.016,{r:.9,cs:.7}]]:[[where((x,y,z)=>y+.46),HIDE,.018,{r:.8}]];
 return[...cut(S,[[where((x,y,z)=>-.24-y),LEATHER,.03,{r:.8,cs:.75}],...list],SKIN,{r:.75}),
  ...cut(boot,[[where((x,y,z)=>y+.885),HAIR,.024,{r:.8,cs:.7}],[where((x,y,z)=>Math.abs(y+.59)-.035),GOLD,.016,{r:.4,cs:.6}]],BOOT,{r:.3,cl:.5}),
  P(U(0,[-.68,-.76].map(y=>Cp([-.07,y,front(boot,0,y)+.01],[.07,y-.04,front(boot,0,y)+.01],.026))),WHITE,{r:.7,cs:.45})];
};
ZADD('strongman',{head:[head,.021,1100,.026],tache:[tache,.022,260,.024],body:[body,.024,1100,.028],arm:[arm,.028,420,.028],leg:[leg(0),.022,210,.022],legr:[leg(1),.022,240,.022]});
})();
