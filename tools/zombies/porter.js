// The Porter: a bellhop still on duty. A walrus moustache under a tall pillbox cap, everybody's luggage stacked on his
// back, white gloves, and a case in his hand that he throws at you
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const SKIN='#7fa88a',SKIN2='#5f8a78',FUR='#5c3626',RED='#d62f45',RED2='#8f1f30',GOLD='#ffc93c',NAVY='#2b2a55',WHITE='#f1f6ff',STACHE='#c9c2d8',TAN='#a8642f',TAN2='#5a3418',TEAL='#2f9f98',TEAL2='#1d6a6a',CREAM='#f4e6c0',PINK='#e06a9a',INKC='#241a38',DARK='#1c0f26',TOOTH='#fff1c9',STEEL='#aab4c8';

function head(){
 // a long face, all nose and chin
 const skull=U(.18,El([0,.68,-.06],[.5,.5,.46]),El([0,.38,.08],[.42,.36,.36]),El([0,.14,.3],[.3,.17,.27]));
 const solid=Su(.04,U(.06,skull,Cp([0,.6,.42],[0,.42,.68],.085,.13),two(s=>Tu(.05,[[s*.42,.74,.22],[s*.23,.76,.42],[s*.06,.72,.46]],.07))),two(s=>ball([s*.2,.6,.52],.14)));
 const L=cut(solid,[[where((x,y,z)=>Math.max(y-.72-.03*Math.sin(x*14),.12-z)),SKIN,.008,{r:.65,nl:1}]],FUR,{r:.85});
 L.push(hole(L.slice(),solid,U(0,two(s=>oval(s*0.2,0.6,0.13,0.13,0.3))),DARK));
 L.push(...eye(-.2,.6,.41,.11,{lid:.45,slant:.15,skin:SKIN2}),...eye(.2,.6,.41,.11,{lid:.7,slant:-.15,skin:SKIN2,py:-.2}));
 // the moustache
 L.push(P(U(.06,two(s=>tube([[s*.04,.33,.62],[s*.25,.29,.6],[s*.44,.2,.48],[s*.57,.27,.36],[s*.6,.4,.32]],[.13,.125,.085,.055,.012],.05))),STACHE,{r:.7,cs:.8}));
 // ears that stick out under the cap
 for(const s of[-1,1]){const c=[s*.56,.58,-.08];L.push(...cut(Xf(El([0,0,0],[.17,.2,.08]),c,[0,s*.4,0]),[[Xf(El([0,0,0],[.09,.115,.07]),[s*.58,.58,-.01],[0,s*.4,0]),'#c47a98',-.014,{r:.6,nl:1,cs:.6}]],FUR,{r:.85,cs:.8}))}
 // the cap: a tall pillbox, cocked
 const at=f=>Xf(f,[.03,1.08,-.05],[-.08,0,-.14]),cap=at(Cy([0,0,0],[0,.46,0],.38,.05,.43));
 L.push(...cut(cap,[[at(Bx([0,.1,0],[.6,.07,.6],0)),GOLD,.014,{m:.8,r:.3,cs:.7}],[at(Bx([0,.4,0],[.6,.055,.6],0)),GOLD,.014,{m:.8,r:.3,cs:.7}]],RED,{r:.55,cs:.8}),
  P(at(ball([0,.5,0],.085)),GOLD,{m:.8,r:.3,cs:.6}));
 return L;
}
function jaw(){
 const chin=Su(.02,U(.07,El([0,-.08,.3],[.26,.13,.25]),El([0,.07,.14],[.3,.14,.18]),ball([0,-.1,.46],.12)),El([0,.11,.36],[.2,.08,.2]));
 const J=[P(chin,SKIN,{r:.65}),teeth([[-.08,.04,.47,.04,.05,.1],[.06,.035,.48,.035,.04,-.1]],TOOTH)];
 J.push(hole(J.filter(q=>q.c==J[0].c).slice(0,1),chin,topOval(0.34,0.17,0.16,0),'#3a1020'));
 return J;
}
// a narrow waist, a chest full of buttons, and the luggage
const TORSO=()=>U(.18,El([0,.14,0],[.34,.26,.27]),El([0,.5,.03],[.34,.32,.28]),El([0,.82,.03],[.5,.34,.32]),two(s=>ball([s*.4,.9,0],.19)),Cp([0,.96,.02],[0,1.1,.1],.2,.17));
function body(){
 const T=TORSO();
 const L=cut(T,[[where((x,y,z)=>Math.max(y-.2,-1-y)),NAVY,.012,{r:.8}],[slab(.18,.28),INKC,.035,{r:.5,cs:.7}],[where((x,y,z)=>Math.max(y-1.18,1.0-y)),GOLD,.022,{m:.8,r:.3,cs:.7}],
  [where((x,y,z)=>Math.max(Math.abs(Math.abs(x)-.06-Math.max(0,y-.3)*.26)-.028,-z,.3-y,y-.98)),GOLD,.02,{m:.8,r:.3,cs:.55}]],RED,{r:.7});
 L.push(P(U(0,[.42,.6,.78].flatMap(y=>two(s=>ball([s*(.1+(y-.3)*.26),y,front(T,s*(.1+(y-.3)*.26),y)+.04],.052)))),GOLD,{m:.8,r:.3,cs:.55}));
 // epaulettes with a fringe
 L.push(P(U(.02,two(s=>El([s*.52,1.1,0],[.2,.075,.21])),[-1,1].flatMap(s=>[-.12,0,.12].map(z=>Cp([s*.68,1.08,z],[s*.74,.94,z*1.1],.04,.03)))),GOLD,{m:.8,r:.35,cs:.65}));
 // a tip card stuck in his pocket
 L.push(P(Xf(Bx([0,0,0],[.09,.12,.02],.01),[-.26,.72,front(T,-.26,.72)+.035],[0,-.4,.25]),CREAM,{r:.7,cs:.6}));
 // the stack: a trunk, a case across it, a hat box on top, strapped on
 const trunk=Xf(Bx([0,0,0],[.6,.38,.24],.08),[0,.56,-.56],[0,0,.04]),mid=Xf(Bx([0,0,0],[.47,.27,.22],.07),[.08,1.23,-.57],[0,0,-.13]),hat=Xf(Cy([0,-.22,0],[0,.22,0],.34,.05),[-.08,1.74,-.55],[0,0,.14]);

 L.push(...cut(trunk,[[where((x,y,z)=>Math.abs(Math.abs(x)-.36)-.055),TAN2,.018,{r:.6,cs:.7}]],TAN,{r:.5,cl:.4}),
  ...cut(mid,[[where((x,y,z)=>Math.abs(Math.abs(x-.08)-.25)-.045),TEAL2,.018,{r:.6,cs:.7}]],TEAL,{r:.45,cl:.5}),
  ...cut(hat,[[Xf(Bx([0,.17,0],[.5,.075,.5],0),[-.08,1.74,-.55],[0,0,.14]),PINK,.028,{r:.5,cl:.5,cs:.7}]],CREAM,{r:.6}),
  P(U(0,[[.18,.6],[-.2,.44]].map(([x,y])=>El([x,y,-.805],[.13,.1,.03]))),'#7fd8ff',{r:.4,cs:.6}),P(Xf(El([0,0,0],[.11,.11,.03]),[.2,1.2,-.795],[0,0,0]),'#ffd21f',{r:.4,cs:.6}),
  // a sock that did not make it in
  P(tube([[.55,.74,-.52],[.72,.66,-.54],[.76,.46,-.54],[.84,.38,-.52]],[.055,.065,.075,.065],.04),WHITE,{r:.9,cs:.7}),
  P(U(.02,two(s=>tube([[s*.3,.98,-.34],[s*.34,1.2,-.02],[s*.3,.98,.24],[s*.22,.56,.27]],[.045,.045,.045,.045],0))),INKC,{r:.6,nl:1,cs:.7}));
 return L;
}
// red sleeve, gold cuff, a big white glove
function arm(){
 const l=U(.06,ball([0,0,0],.17),Tu(.06,[[0,0,0],[0,-.52,-.08],[0,-.98,.1]],[.155,.12,.13]));
 const F=[-1,0,1];
 const glove=U(.07,El([0,-1.16,.15],[.2,.19,.16]),F.map(i=>tube([[i*.12,-1.24,.18],[i*.15,-1.39,.26],[i*.14,-1.4,.4]],[.09,.082,.07],.03)),tube([[-.15,-1.08,.2],[-.26,-1.17,.3],[-.2,-1.27,.4]],[.09,.08,.065],.03));
 return[...cut(l,[[slab(-.86,-.74),GOLD,.035,{m:.8,r:.3,cs:.7}],[slab(-9,-.93),WHITE,.02,{r:.6,cs:.75}]],RED,{r:.7}),P(glove,WHITE,{r:.55,cs:.85})];
}
const shin=()=>Tu(.08,[[0,0,0],[0,-.42,.07],[0,-.8,-.01]],[.18,.125,.115]);
const trousers=S=>cut(S,[[where((x,y,z)=>Math.max(Math.abs(z-.03)-.035,.06-Math.abs(x))),GOLD,.012,{r:.5,cs:.6,nl:1}]],NAVY,{r:.8});
function leg(){
 const shoe=In(.012,U(.08,El([0,-.85,.11],[.16,.11,.26]),ball([0,-.83,0],.135)),Pl([0,-1,0],.95));
 return[...trousers(shin()),...cut(shoe,[[slab(-9,-.9),TAN2,.02,{r:.8,cs:.75}],[where((x,y,z)=>.22-z),WHITE,.01,{r:.4,nl:1,cs:.7}]],INKC,{r:.2,cl:1})];
}
// one shoe short: a striped sock with a toe out of it
function leg2(){
 const foot=In(.012,U(.07,El([0,-.86,.09],[.14,.09,.23]),ball([0,-.83,0],.12)),Pl([0,-1,0],.95));
 return[...trousers(Su(0,shin(),slab(-9,-.66))),...cut(U(.04,Tu(.04,[[0,-.68,.02],[0,-.82,.0]],[.1,.11]),foot),[[where((x,y,z)=>Math.abs((((y+z*.8)/1.28/.24)%1+1)%1-.5)*.24-.06),RED,.012,{r:.9,cs:.7}]],WHITE,{r:.9,cs:.8}),P(ball([.04,-.87,.31],.062),SKIN,{r:.6,cs:.6})];
}
function thrown(){return[...cut(Bx([0,-.42,0],[.18,.33,.5],.1),[[where((x,y,z)=>Math.abs(Math.abs(z)-.27)-.055),TAN2,.015,{r:.6,cs:.7}]],TAN,{r:.35,cl:.6}),
 P(tube([[0,-.1,-.16],[0,.02,-.1],[0,.02,.1],[0,-.1,.16]],[.045,.045,.045,.045],.02),INKC,{r:.6}),
 P(El([-.19,-.34,.02],[.03,.13,.13]),'#7fd8ff',{r:.4,cs:.6}),P(El([.19,-.52,-.1],[.03,.1,.13]),GOLD,{r:.4,cs:.6}),
 P(tube([[0,-.7,.46],[0,-.84,.58],[0,-.8,.72]],[.05,.07,.05],.04),WHITE,{r:.9,cs:.7})]}
ZADD('porter',{head:[head,.027,1700,.026],jaw:[jaw,.022,260,.022],body:[body,.026,1400,.026],arm:[arm,.024,300],leg:[leg,.024,200],leg2:[leg2,.024,260],case:[thrown,.028,260]});
})();
