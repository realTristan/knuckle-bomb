// Dummy: a shop window monke that walked out. One smooth plastic skin in jointed pieces, no face, a crack with something
// looking out of it, one shoe, the stand still on its ankle and the price never taken off
(()=>{
const ball=(p,r)=>El(p,[r,r,r]),two=f=>[-1,1].map(f),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const SKIN='#eccfb4',SKIN2='#d8b196',JOINT='#4a3346',HAIR='#6b3a22',HAIR2='#8a5230',GREEN='#9dff2e',DARK='#1c0f26',WHITE='#fbf8ee',YEL='#ffd21f',RED='#e0303c',INK='#241a38',CHROME='#b8c2d8',HEEL='#e0245a';
const gloss={r:.34,cl:.5},joint={r:.45,m:.4};
const front=(f,x,y)=>{let z=1.5;while(z>-.3&&f.d(x,y,z)>0)z-=.006;return z};
const slab=(lo,hi)=>where((x,y,z)=>Math.max(lo-y,y-hi));
// a seam: a thin dark line let into the surface
const seamed=(S,g)=>[P(Su(0,S,g),SKIN,gloss),P(In(0,Of(S,-.012),g),JOINT,{r:.6,nl:1,cs:.7})];

// ---------- head: a smooth egg with the shape of a nose and nothing else, a moulded hairdo that has slipped
function head(){
 const egg=U(.22,El([0,.72,-.02],[.49,.53,.49]),El([0,.46,.1],[.34,.36,.37]));
 const solid=U(.1,egg,Tu(.05,[[0,.72,.44],[0,.53,.53]],[.045,.062]));
 // a break in the shell over one eye
 const hole=mk((x,y,z)=>{const dx=x-.22,dy=y-.66,a=Math.atan2(dy,dx),R=.17+.045*Math.sin(a*5+1)+.03*Math.sin(a*8);return Math.max((Math.hypot(dx,dy*1.05)-R)*.7,.15-z)},[-1,.3,.15,1,1.1,1.2]);
 const crack=(pts,r)=>{const q=pts.map(([x,y])=>[x,y,front(solid,x,y)+.004]);return Tu(0,q,q.map((_,i)=>r*(1-.6*i/(q.length-1))))};
 const cracks=U(0,crack([[.3,.8],[.38,.94],[.31,1.02],[.37,1.1]],.024),crack([[.12,.54],[.04,.44],[.11,.36],[.06,.24]],.022));
 // the wig: a parted wave down to the collar at the back, sitting crooked
 const hat=f=>Xf(f,[-.04,.05,0],[.03,0,.13]);
 const cap=In(.02,Of(egg,.07),hat(where((x,y,z)=>1.03-.8*Math.min(.75,Math.max(0,.22-z))-.18*Math.max(0,Math.abs(x)-.3)*(z>0?1:0)-y)));
 const wave=hat(U(.06,Tu(.06,[[.3,1.17,.14],[.06,1.22,.46],[-.28,1.17,.44],[-.55,1.04,.3],[-.62,.9,.22]],[.1,.16,.13,.075,.012]),Tu(.05,[[.34,1.16,.1],[.48,1.02,.26],[.47,.86,.3]],[.09,.065,.01])));
 const wig=U(.06,cap,wave);
 // the moulded strands and the parting
 const strand=(q,r=.03)=>hat(Tu(0,q,q.map((_,i)=>r*(1-.5*i/q.length))));
 const grooves=U(0,strand([[.3,1.36,.28],[.34,1.4,0],[.3,1.3,-.3],[.22,1.12,-.5]],.034),strand([[.06,1.4,.44],[-.22,1.36,.46],[-.46,1.16,.4]]),strand([[-.06,1.36,-.2],[-.36,1.16,-.34],[-.46,.9,-.36]]),strand([[.02,1.24,-.48],[-.1,.96,-.6],[-.08,.72,-.52]]));
 return[P(Su(.008,solid,hole),SKIN,gloss),
  P(In(0,Of(solid,-.13),Of(hole,.05)),DARK,{r:.9,nl:1}),
  P(ball([.21,.66,front(solid,.21,.66)-.085],.075),GREEN,{e:1,nl:1,cs:.6}),P(ball([.2,.655,front(solid,.2,.66)-.016],.024),DARK,{e:1,nl:1,cs:.4}),
  P(cracks,JOINT,{r:.8,nl:1,cs:.6}),
  P(Su(.012,wig,grooves),HAIR,{r:.22,cl:1}),
  // a red sale dot somebody stuck on its cheek
  P(In(.006,Of(solid,.014),where((x,y,z)=>Math.max(Math.hypot(x+.24,y-.44)-.11,.1-z))),RED,{r:.5,cs:.6}),
  P(In(.004,Of(solid,.022),where((x,y,z)=>Math.max(Math.abs((y-.44)-(x+.24)*.25)-.022,Math.abs(x+.24)-.065,.1-z))),WHITE,{r:.5,nl:1,cs:.45}),
  // the neck: a peg with a collar
  P(Cp([0,-.06,0],[0,.24,.04],.13,.13),SKIN2,gloss),P(To([0,.03,.005],[0,1,.14],.14,.04),JOINT,joint)];
}
// ---------- body: a broad chest, nothing at the waist but the joint, then the hips
function body(){
 const chest=U(.16,El([0,.86,.02],[.48,.31,.31]),El([0,.62,.02],[.33,.27,.24]),two(s=>ball([s*.4,.94,0],.16)),two(s=>El([s*.19,.86,.17],[.19,.16,.17])),Cp([0,.96,0],[0,1.06,.08],.17,.13));
 const upper=In(.02,chest,Pl([0,-1,0],-.49));
 const hips=In(.025,U(.14,El([0,.1,0],[.36,.25,.27]),El([0,.24,0],[.26,.17,.2])),Pl([0,1,0],.31));
 const side=where((x,y,z)=>Math.max(Math.abs(Math.abs(x)-.31-(y-.5)*.18)-.012,.55-y,y-1.02));
 return[...seamed(upper,side),
  ...seamed(hips,where((x,y,z)=>Math.max(Math.abs(x)-.012,-z))),
  P(El([0,.4,0],[.17,.15,.16]),JOINT,joint),P(To([0,.4,0],[0,1,0],.165,.028),CHROME,{r:.3,m:.9,cs:.7})];
}
// the price, on a string round its neck. Hinged at the throat
function tag(){
 const card=Xf(Su(.01,Poly([[-.2,-.04],[-.08,.08],[.08,.08],[.2,-.04],[.2,-.36],[-.2,-.36]],.028,.018),ball([0,.015,0],.035)),[0,-.28,0],[0,0,.1]);
 const at=(g,c,o)=>P(Xf(g,[0,-.28,0],[0,0,.1]),c,o);
 return[P(card,YEL,{r:.6,cs:.75}),
  at(Bx([0,-.11,.028],[.17,.045,.012],.008),RED,{r:.6,nl:1,cs:.5}),
  at(U(0,[[-.12,.022],[-.065,.01],[-.025,.018],[.04,.01],[.09,.024],[.14,.01]].map(([x,w])=>Bx([x,-.27,.028],[w,.06,.012],.006))),INK,{r:.6,nl:1,cs:.5}),
  P(U(0,two(s=>Tu(0,[[s*.02,-.26,.02],[s*.14,.02,-.02]],.016))),INK,{r:.6,nl:1,cs:.5})];
}
// ---------- arms. Upper arm, elbow joint, forearm, wrist, a flat mitten of a hand. [shoulder, elbow, wrist], palm: which way the fingers go
const limbArm=(E,W,dir)=>{
 const d=V(...dir).normalize(),at=k=>V(...W).addScaledVector(d,k).toArray();
 const E0=V(...E),ue=E0.clone().multiplyScalar(.85).toArray(),fa=E0.clone().lerp(V(...W),.16).toArray(),fb=E0.clone().lerp(V(...W),.93).toArray();
 const q=new T.Quaternion().setFromUnitVectors(V(0,-1,0),d),H=f=>Xf(f,W,q);
 const hand=U(.05,H(El([0,-.17,0],[.085,.16,.12])),H(Tu(.04,[[0,-.25,-.01],[0,-.42,.03]],[.07,.04])),H(Tu(.03,[[0,-.1,.07],[0,-.22,.17],[0,-.28,.19]],[.055,.045,.032])));
 return[P(U(.06,ball([0,0,0],.17),Tu(.03,[[0,-.05,0],ue],[.13,.105])),SKIN,gloss),
  P(ball(E,.092),JOINT,joint),P(Tu(.03,[fa,fb],[.11,.075]),SKIN,gloss),
  P(ball(W,.058),JOINT,joint),P(hand,SKIN,gloss)];
};
const arm=()=>limbArm([0,-.53,-.04],[0,-1.0,.06],[0,-1,.2]);
// posing: the right hand on the hip (it is on the -x side), the left held out, palm up
const hiparm=()=>limbArm([-.42,-.42,-.06],[-.02,-.73,.05],[.6,-.75,.2]);
const outarm=()=>limbArm([.2,-.5,-.02],[.5,-.38,.38],[.65,.25,.6]);
// ---------- legs. One shop shoe left, a red one with a heel; the other foot bare on the stand it tore out of the floor
const limbLeg=()=>[P(U(.04,Tu(.04,[[0,0,0],[0,-.36,.05]],[.17,.11])),SKIN,gloss),P(ball([0,-.43,.06],.1),JOINT,joint),
 P(Tu(.04,[[0,-.5,.06],[0,-.64,.05],[0,-.82,0]],[.095,.105,.06]),SKIN,gloss)];
function leg(){
 const foot=In(.012,U(.07,El([0,-.865,.12],[.115,.085,.2]),ball([0,-.83,0],.085)),Pl([0,-1,0],.915));
 return[...limbLeg(),P(foot,SKIN,gloss),
  P(Cy([0,-.915,.02],[0,-.955,.02],.34,.012),CHROME,{r:.25,m:.9,cs:.8}),
  P(Tu(0,[[-.13,-.93,-.1],[-.2,-.72,-.12],[-.18,-.5,-.13]],.035),CHROME,{r:.25,m:.9,cs:.7})];
}
function leg2(){
 const shoe=U(.05,El([0,-.89,.19],[.11,.06,.18]),Cp([0,-.89,.2],[0,-.79,-.02],.055,.095));
 return[...limbLeg(),P(ball([0,-.82,.01],.075),SKIN,gloss),
  P(In(.008,U(.04,shoe,ball([0,-.8,-.03],.1)),Pl([0,-1,0],.95)),HEEL,{r:.18,cl:1}),
  P(Cp([0,-.83,-.08],[0,-.94,-.11],.036,.022),HEEL,{r:.18,cl:1,cs:.7}),
  P(To([0,-.7,.015],[0,1,.15],.085,.022),HEEL,{r:.18,cl:1,cs:.6})];
}
ZADD('mannequin',{head:[head,.022,950],body:[body,.024,800],tag:[tag,.018,180,.022],arm:[arm,.022,380,.024],hiparm:[hiparm,.022,380,.024],outarm:[outarm,.022,380,.024],leg:[leg,.022,320,.024],leg2:[leg2,.022,300,.024]});
})();
