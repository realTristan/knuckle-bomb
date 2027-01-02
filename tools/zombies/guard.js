// Mall Cop: peaked cap, mirror shades, a moustache he is proud of, a belly the shirt gave up on, a tazer, a donut, one shoe
(()=>{
const A=ZBASE.a,ball=(p,r)=>El(p,[r,r,r]),two=f=>[-1,1].map(f),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const SHIRT='#a9d4ff',SHIRT2='#6f9fd8',NAVY='#2a3470',NAVY2='#1a2048',GOLD='#ffc93c',INK='#241a38',TACHE='#c8641e',FLESH='#8e7cb4',SKIN='#6fae9f',FUR='#5c3626',RED='#d8202e',WHITE='#f6f2e4',BELT='#1e1526',
 STEEL='#aab4c8',YEL='#ffd21f',DOUGH='#d9944a',ICING='#ff6ea8',ZAP='#8feaff';
const soft={r:.85},hard={r:.3,cl:.6},gold={r:.25,m:.85};
const cut=(S,list,base,how=soft)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.012,o=soft],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const slab=(lo,hi)=>where((x,y,z)=>Math.max(lo-y,y-hi));
const front=(f,x,y)=>{let z=1.5;while(z>-.3&&f.d(x,y,z)>0)z-=.006;return z};
const poly=(pts,d,r)=>Poly(pts,d,r);

// ---------- head: A's bare one dressed for work
function head(){
 const C=[0,.98,-.04],tilt=[-.08,0,-.07],at=f=>Xf(f,C,tilt);
 const band=at(Su(.01,Cy([0,-.03,0],[0,.18,0],.53,.03,.56),El([0,-.22,0],[.62,.25,.6])));
 const crown=at(In(.03,El([0,.2,0],[.68,.22,.66]),Pl([0,-1,0],-.14)));
 const peak=at(In(.012,Xf(El([0,0,0],[.46,.042,.33]),[0,.03,.52],[.22,0,0]),Pl([0,0,-1],-.44)));
 const shield=(s,cx,cy)=>[[cx-.09*s,cy+.08*s],[cx,cy+.11*s],[cx+.09*s,cy+.08*s],[cx+.07*s,cy-.06*s],[cx,cy-.12*s],[cx-.07*s,cy-.06*s]];
 // shades: two mirrors in a gold frame
 const lens=s=>poly([[s*.06,.66],[s*.43,.665],[s*.42,.5],[s*.32,.41],[s*.16,.43],[s*.07,.55]].sort((a,b)=>Math.atan2(a[1]-.54,a[0]-s*.25)-Math.atan2(b[1]-.54,b[0]-s*.25)),.035,.02);
 const shades=two(s=>Xf(lens(s),[0,0,.745],[0,0,0]));
 const rims=U(.01,two(s=>Tu(0,[[s*.06,.66,.775],[s*.25,.682,.775],[s*.44,.665,.755]],.027)),Tu(0,[[-.07,.61,.78],[0,.635,.79],[.07,.61,.78]],.022),two(s=>Tu(0,[[s*.42,.65,.75],[s*.52,.66,.56]],.026)));
 // the moustache
 const tache=U(.07,two(s=>Tu(.05,[[s*.03,.3,.79],[s*.2,.27,.77],[s*.37,.17,.65],[s*.44,.06,.55]],[.095,.115,.08,.015])));
 return[...A.bare(),
  P(band,NAVY2,soft),P(crown,NAVY,soft),P(peak,INK,hard),
  P(at(Xf(poly(shield(1.6,0,0),.045,.022),[0,.11,.57],[-.1,0,0])),GOLD,{r:.25,m:.85,cs:.65}),
  P(at(U(0,ball([-.47,.05,.28],.045),ball([.47,.05,.28],.045),Tu(0,[[-.46,.05,.29],[-.24,.045,.5],[0,.045,.555],[.24,.045,.5],[.46,.05,.29]],.024))),GOLD,{r:.25,m:.85,cs:.55}),
  P(U(0,shades),INK,{r:.04,cl:1,m:.6,cs:.6}),P(U(0,two(s=>Tu(0,[[s*.14,.62,.784],[s*.25,.5,.784]],.017))),'#d6f0ff',{e:1,nl:1,cs:.45}),
  P(rims,GOLD,{r:.25,m:.85,cs:.65}),P(tache,TACHE,{r:.75,cs:.8})];
}
// ---------- body: a short-sleeved shirt stretched over it, popped open at the bottom
const BELLY=()=>U(.2,El([0,.1,.03],[.47,.28,.38]),El([0,.42,.25],[.66,.45,.58]),El([0,.74,.03],[.5,.36,.35]),El([0,.9,-.06],[.42,.27,.29]),two(s=>ball([s*.41,.9,0],.19)),Cp([0,.92,.03],[0,1.1,.12],.21,.18));
function body(){
 const B=BELLY();
 // where the last button went: a gap with belly in it
 const gape=where((x,y,z)=>Math.max(Math.abs(x)-.38*Math.max(0,1-Math.abs(y-.42)/.2)-.015*Math.max(0,.56-y)*0,.1-z,y-.62,.22-y));
 const collar=where((x,y,z)=>Math.max(y-1.14,.98+Math.abs(x)*.55-y,.05-z,Math.abs(x)-.3));
 const pocket=where((x,y,z)=>Math.max(Math.abs(x+.27)-.13,Math.abs(y-.76)-.02,.1-z));
 const tie=where((x,y,z)=>Math.max(Math.abs(x-(1-y)*.1)-.04-(1-y)*.1,y-1.06,.68+Math.abs(x-.04)*.8-y,.1-z));
 const L=cut(Su(.02,B,In(0,Of(B,.1),where((x,y,z)=>y-.26))),[
  [collar,WHITE,.026],[pocket,SHIRT2,.022],[tie,NAVY2,.04],[gape,FLESH,-.018,{r:.7,nl:1}],[where((x,y,z)=>y-.27),BELT,.028,{r:.4,cl:.4}],[where((x,y,z)=>y-.15),NAVY,.022]],SHIRT);
 // belly button, buttons, the edge of the gap
 const dot=(x,y,r,c,o,lift=.012)=>P(ball([x,y,front(B,x,y)+lift],r),c,o);
 L.push(dot(.01,.36,.045,'#3a2250',{r:.8,nl:1,cs:.5},-.012),
  P(U(0,[.62,.72].map(y=>ball([-.02,y,front(B,0,y)+.05],.034))),WHITE,{r:.3,cs:.5}),
  P(U(0,[[-.31,.42],[.31,.42]].map(([x,y])=>ball([x,y,front(B,x,y)+.014],.04))),WHITE,{r:.3,cs:.5}),
  P(Bx([0,.21,front(B,0,.21)+.035],[.105,.07,.035],.02),GOLD,{r:.25,m:.85,cs:.6}));
 // the badge on his chest and a name plate with no name
 const bz=front(B,.27,.83)+.02;
 L.push(P(Xf(poly([[-.11,.08],[0,.14],[.11,.08],[.085,-.06],[0,-.14],[-.085,-.06]],.04,.022),[.27,.82,bz],[-.15,.3,0]),GOLD,{r:.2,m:.85,cs:.6}),
  P(Xf(Bx([0,0,0],[.11,.04,.03],.01),[-.27,.83,front(B,-.27,.83)+.01],[-.15,-.3,0]),WHITE,{r:.3,cs:.55}),
  // the radio on the shoulder, its lead
  P(Bx([-.4,1.06,.23],[.085,.13,.07],.035),INK,{r:.4,cl:.5}),P(Cp([-.45,1.15,.22],[-.47,1.36,.2],.028),INK,{r:.5,cs:.6}),P(ball([-.4,1.09,.305],.032),RED,{e:1,nl:1,cs:.4}),
  // keys
  P(To([.47,.08,.17],[1,0,.3],.085,.022),STEEL,{r:.3,m:.85,cs:.6}),P(U(0,[-.05,.04].map((d,i)=>Tu(0,[[.49,0,.17],[.52,-.17,.17+d*2]],.028))),STEEL,{r:.3,m:.85,cs:.6}));
 return L;
}
// ---------- arms: short sleeve with a patch, a thick forearm. The right one holds the tazer, pointing where the arm does
const LIMB=()=>U(.08,Tu(.06,[[0,0,0],[0,-.5,-.07],[0,-.95,.09]],[.165,.125,.13]),ball([0,0,0],.18));
const sleeve=()=>{const s=In(.015,Of(LIMB(),.03),where((x,y,z)=>-.4-y));
 return[...cut(s,[[where((x,y,z)=>y+.33),SHIRT2,.014],[where((x,y,z)=>Math.hypot(y+.16,z-.02)-.095),GOLD,.022,{r:.6}]],SHIRT),P(Su(0,LIMB(),slab(-.37,.6)),FLESH,{r:.75}),
  P(In(.01,Of(LIMB(),.03),slab(-.92,-.84)),INK,{r:.4,nl:1,cs:.7})]};
function arm(){
 // a fist with one finger out, a donut on it
 const fist=U(.07,El([0,-1.08,.13],[.17,.17,.15]),Tu(.04,[[-.1,-1.02,.18],[-.17,-1.14,.24]],[.075,.06]));
 const finger=Tu(.02,[[.02,-1.15,.18],[.03,-1.34,.29],[.03,-1.46,.36]],[.07,.062,.055]);
 const ring=To([.03,-1.28,.255],[0,.85,-.55],.13,.082);
 const ice=In(.01,Of(ring,.018),where((x,y,z)=>-((y+1.28)*.85-(z-.255)*.55)-.012+Math.sin(Math.atan2(x-.03,z-.255)*6)*.022));
 const sprinkle=U(0,[[.15,0],[1.2,1],[2.4,0],[3.4,1],[4.5,0],[5.5,1]].map(([a])=>{const x=.03+Math.sin(a)*.13,v=Math.cos(a)*.13,p=[x,-1.28+v*.55+.083,.255+v*.85-.054];return Cp(p,[p[0]+.03,p[1]+.01,p[2]+.02],.02)}));
 return[...sleeve(),P(U(.04,fist,finger),SKIN,{r:.65}),P(Su(.008,ring,Of(ice,.004)),DOUGH,{r:.6,cs:.7}),P(ice,ICING,{r:.25,cl:.8,cs:.7}),P(sprinkle,WHITE,{r:.4,nl:1,cs:.4})];
}
function tazearm(){
 const grip=U(.07,El([0,-1.08,.13],[.17,.16,.16]),[-1,0,1].map(i=>ball([i*.085,-1.15,.27-Math.abs(i)*.02],.066)),Tu(.04,[[.13,-1.02,.18],[.16,-1.16,.22]],[.07,.06]));
 const gun=U(.03,Xf(Bx([0,0,0],[.11,.25,.13],.05),[0,-1.3,.18],[0,0,0]),Bx([0,-1.03,.25],[.08,.08,.09],.03));
 const nose=Bx([0,-1.575,.18],[.13,.06,.15],.025);
 return[...sleeve(),P(grip,SKIN,{r:.65}),P(gun,YEL,{r:.35,cl:.5,cs:.8}),P(nose,INK,{r:.35,cl:.5,cs:.7}),
  P(U(0,two(s=>Cp([s*.075,-1.62,.18],[s*.075,-1.75,.18],.035,.022))),STEEL,{r:.2,m:.9,cs:.6}),
  P(U(0,two(s=>In(.005,Bx([0,-1.33-s*.08,.18],[.119,.022,.139],.01)))),INK,{r:.5,nl:1,cs:.5})];
}
// what comes out of it: a forked bolt along -y from the prongs
function zap(){
 const bolt=(q,r)=>Tu(0,q,q.map((_,i)=>r*(1-.7*i/(q.length-1))));
 return[P(U(0,bolt([[-.05,0,0],[.11,-.14,.02],[-.09,-.26,0],[.08,-.42,-.01],[-.02,-.6,0]],.055),bolt([[.05,0,0],[.2,-.08,-.06],[.17,-.2,.02],[.3,-.3,0]],.045),bolt([[-.05,0,0],[-.2,-.1,.07],[-.15,-.22,0],[-.28,-.36,-.04]],.045)),ZAP,{e:1,cs:.7}),
  P(ball([0,-.02,0],.085),'#ffffff',{e:1,nl:1,cs:.7})];
}
// ---------- legs: uniform trousers with a stripe, a shiny boot; the other one is a sock with a hole
const SHIN=()=>Tu(.08,[[0,0,0],[0,-.4,.07],[0,-.74,0]],[.2,.14,.12]);
const trousers=lo=>cut(Su(0,SHIN(),slab(-9,lo)),[[where((x,y,z)=>Math.max(Math.abs(z-.05+y*.05)-.032,0)),YEL,.008,{r:.6}]],NAVY);
function leg(){
 const boot=In(.015,U(.08,El([0,-.855,.11],[.17,.11,.25]),ball([0,-.86,.25],.125),Cp([0,-.85,0],[0,-.68,0],.135,.135)),Pl([0,-1,0],.945));
 return[...trousers(-.72),...cut(boot,[[where((x,y,z)=>y+.9),INK,.018,{r:.7}]],BELT,{r:.12,cl:1})];
}
function leg2(){
 const sock=U(.06,Cp([0,-.62,.01],[0,-.84,0],.12,.115),El([0,-.855,.1],[.135,.1,.21]));
 return[...trousers(-.64),...cut(In(.01,sock,Pl([0,-1,0],.945)),[[where((x,y,z)=>Math.max(y+.68,-.74-y)),RED,.012]],WHITE),
  P(ball([.03,-.86,.3],.065),SKIN,{r:.6}),P(ball([.03,-.85,.365],.022),INK,{r:.4,nl:1,cs:.4})];
}
ZADD('guard',{head:[head,.022,950],jaw:[()=>A.jaw(),.022,220,.024],body:[body,.025,820],arm:[arm,.022,400,.024],tazearm:[tazearm,.022,400,.024],zap:[zap,.018,120,.02],leg:[leg,.023,240,.024],leg2:[leg2,.023,240,.024]});
})();
