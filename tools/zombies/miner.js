// Driller, of the power plant and the tunnels: a barrel of a miner in a great hard hat and ear muffs, black with dust but
// for where his goggles were, behind a road drill as fat as he is
(()=>{
const{BARE,bare,ball,two,where,slab,cut,front,cross,TORSO,LIMB,SHIN,hand,shoe,foot,tag}=ZBASE.ward,A=ZBASE.a;
const HAT='#ffb618',RED='#e8323c',OVERALL='#2f5f9e',OVER2='#234a7d',SHIRT='#b5232f',DUST='#4a4456',DUST2='#635b70',LEATHER='#7a4a26',STEEL='#aab6cc',IRON='#5d6378',INK='#241a38',VEST='#d6f21c';
const metal={r:.3,m:.8},yellow={r:.3,cl:.6};

// ---------- head: look A's, sooty, clean rings where the goggles sat. Hat, lamp, muffs and a walrus moustache
function head(){
 const soot={'#6fae9f':'#5f6d70','#8e7cb4':'#57496e','#f1e2b8':'#c9b993'};
 const L=ZPAINT(bare(),soot);
 const dome=El([0,.96,-.05],[.66,.5,.63]),under=Pl([0,-1,0],-.93);
 const hat=U(.035,In(.01,dome,under),In(.01,El([0,.96,.05],[.76,.2,.8]),slab(.9,.99)),Tu(.04,[[0,1.02,.56],[0,1.38,.28],[0,1.47,-.1],[0,1.36,-.46],[0,1.04,-.66]],.065));
 L.push(P(hat,HAT,yellow));
 // the lamp: a fat drum on the front with a lit glass
 const at=f=>Xf(f,[0,1.2,.6],[-.22,0,0]);
 L.push(P(at(Cy([0,0,-.14],[0,0,.1],.2,.035)),IRON,metal),P(at(To([0,0,.1],[0,0,1],.17,.045)),STEEL,metal),P(at(El([0,0,.09],[.115,.115,.08])),'#fff6b0',{e:1,nl:1,cs:.6}));
 // ear muffs on a strap down from the hat
 L.push(P(U(0,two(s=>Xf(El([0,0,0],[.15,.27,.23]),[s*.74,.55,-.04],[0,s*.2,0]))),RED,{r:.25,cl:.7,cs:.85}),
  P(U(0,two(s=>Xf(El([0,0,0],[.07,.16,.13]),[s*.88,.55,-.01],[0,s*.2,0]))),INK,{r:.6,cs:.6}),
  P(U(0,two(s=>Tu(0,[[s*.74,.76,-.04],[s*.7,.98,-.04],[s*.6,1.06,-.04]],.045))),INK,{r:.6,cs:.6}));
 // the moustache
 L.push(P(U(.05,two(s=>Tu(.05,[[0,.33,.74],[s*.22,.3,.72],[s*.4,.18,.6],[s*.46,.02,.54]],[.08,.11,.08,.02]))),'#d9cfc2',{r:.85,cs:.75}));
 // a canary that did not make it, sat on the brim
 const bird=f=>Xf(f,[.56,1.24,.34],[0,.65,0],1.75);
 L.push(P(bird(U(.05,El([0,-.04,-.02],[.11,.1,.13]),ball([0,.08,.03],.085),Xf(El([0,0,0],[.035,.025,.14]),[-.01,-.03,-.16],[.5,0,0]))),'#ffe23d',{r:.6,cs:.7}),
  P(bird(Cp([0,.06,.1],[0,.035,.2],.038,.006)),'#ff7a1a',{r:.4,cs:.5}),P(bird(U(0,[-.042,.042].map(x=>ball([x,.095,.095],.027)))),INK,{r:.6,nl:1,cs:.5}));
 return L;
}
// ---------- body: bib and braces over a red shirt, a hi vis band, a wide belt with a stick of chalk and his lunch
function body(){
 const T=U(.14,TORSO(),El([0,.5,.06],[.46,.4,.4]),El([0,.14,0],[.42,.26,.33]));
 const bib=where((x,y,z)=>Math.max(Math.abs(x)-.27,y-.82,.05-z));
 const straps=where((x,y,z)=>Math.max(Math.abs(Math.abs(x)-.23-(y-.8)*.12)-.065,.74-y));
 const L=cut(T,[
  [slab(-.4,.44),OVERALL,.026,{r:.85}],[bib,OVERALL,.032,{r:.85}],[straps,OVER2,.046,{r:.8,cs:.7}],
  [Su(0,slab(.52,.64),where((x,y,z)=>.02-z),where((x,y,z)=>Math.abs(x)-9)),VEST,.05,{r:.5,cs:.7}],
  [slab(.2,.31),LEATHER,.06,{r:.55,cs:.7}]],SHIRT,{r:.85});
 L.push(P(U(0,two(s=>ball([s*.2,.8,front(T,s*.2,.8,.055)],.055))),HAT,{r:.25,m:.8,cs:.55}));
 L.push(P(Bx([0,.255,front(T,0,.255,.07)],[.1,.075,.03],.015),STEEL,{...metal,cs:.55}));
 // a lunch tin and a sandwich corner coming out of the bib pocket
 const z=front(T,.04,.58,.06);
 L.push(P(Xf(Poly([[-.12,0],[.12,0],[.0,.17]],.035,.012),[.02,.66,z],[.05,0,-.2]),'#ffe0a0',{r:.8,cs:.6}),
  P(Xf(Bx([0,0,0],[.14,.028,.04],.012),[.02,.665,z+.01],[0,0,-.2]),'#52c41a',{r:.6,cs:.55}),
  P(In(0,Of(T,.062),mk((x,y,z)=>Math.max(Math.abs(x)-.18,Math.abs(y-.54)-.1,.1-z),[-.3,.3,0,.3,.8,1])),OVER2,{r:.8,cs:.7}));
 L.push(...tag(T,-.25,.7,.075,'#ffe23d'));
 return L;
}
// ---------- arms: rolled sleeves, dust to the elbow, great leather gloves
function arm(){return[...cut(LIMB(),[[slab(-.52,.6),SHIRT,.032,{r:.85}],[slab(-.56,-.43),'#7a1624',.055,{r:.85,cs:.7}],[slab(-1.4,-.84),LEATHER,.028,{r:.5,cl:.25}]],'#635478'),hand(LEATHER,.92)]}
function leg(){return[...cut(SHIN(),[[slab(-.72,.6),OVERALL,.045,{r:.85}],[Su(0,ball([0,-.4,.24],.16)),OVER2,.062,{r:.8,cs:.7}]],DUST),...shoe(LEATHER,'#241a38',STEEL)]}
// one boot has its steel cap and nothing in front of it
function leg2(){return[...cut(BARE(),[[slab(-.7,.6),OVERALL,.045,{r:.85}]],'#635478'),...foot('#6fae9f')]}

// ---------- the drill. The grips are at the origin, the point straight down at y -1.35
function drill(){
 const grips=two(s=>Cp([s*.24,0,0],[s*.66,0,0],.085));
 const L=[P(U(0,grips),INK,{r:.7,cs:.7}),
  P(U(.035,Cp([-.26,0,0],[.26,0,0],.075),Cp([0,-.04,0],[0,-.2,0],.14)),IRON,metal),
  P(U(.03,Cy([0,-.74,0],[0,-.16,0],.235,.07),Cy([0,-.3,0],[0,-.2,0],.265,.025)),HAT,yellow),
  P(U(0,Cy([0,-.6,0],[0,-.5,0],.255,.02),Cy([0,-.76,0],[0,-.68,0],.255,.02)),INK,{r:.4,m:.4,cs:.8}),
  P(U(.02,Cy([0,-.94,0],[0,-.74,0],.15,.03),[0,1,2].map(i=>To([0,-.79-i*.05,0],[0,1,0],.15,.022))),STEEL,metal),
  P(Su(.01,Cp([0,-.9,0],[0,-1.35,0],.085,.012),Pl([0,1,0],-1.36)),'#dfe6f2',metal),
  // the hose, off behind
  P(Tu(.03,[[.1,-.3,-.22],[.34,-.34,-.42],[.4,-.62,-.5],[.24,-.88,-.46]],.065),INK,{r:.5,cl:.4}),
  // a worn black and white warning band
  P(In(.008,Of(Cy([0,-.74,0],[0,-.16,0],.235,.07),.012),slab(-.46,-.38),mk((x,y,z)=>Math.sin(Math.atan2(x,z)*7+y*30),[-1,-1,-1,1,1,1])),INK,{r:.5,cs:.6,nl:1})];
 // fatter than it has any right to be
 return L.map((q,i)=>i?{...q,f:Xf(q.f,[0,0,0],[0,0,0],1.12)}:q);
}
ZADD('miner',{head:[head,.028,1350],body:[body,.028,820],arm:[arm,.026,300],leg:[leg,.026,200],leg2:[leg2,.026,200],drill:[drill,.022,470,.024]});
})();
