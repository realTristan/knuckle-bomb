// Big Head: a park mascot in a giant foam rabbit head, on a small yellow suit. Under it, a small sweaty monke
(()=>{
const A=ZBASE.a,ball=(p,r)=>El(p,[r,r,r]),two=f=>[-1,1].map(f),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const YEL='#ffc81e',YEL2='#e59a12',CREAM='#fff2d4',PINK='#ff7aa2',DARK='#2a0f24',WHITE='#fbf8ee',INK='#241a38',TOOTH='#fffdf2',RED='#e0303c',BLUE='#9fe4ff',GREEN='#9dff2e',SKIN='#6fae9f';
const soft={r:.9},foam={r:.75};
// one surface cut into pieces of different colours, later ones win
const cut=(S,list,base,how=foam)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.012,o=foam],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const oval=(x0,y0,rx,ry,z0=0,z1=9)=>where((x,y,z)=>Math.max((Math.hypot((x-x0)/rx,(y-y0)/ry)-1)*Math.min(rx,ry),z0-z,z-z1));
const front=(f,x,y)=>{let z=1.5;while(z>-.3&&f.d(x,y,z)>0)z-=.006;return z};
const onto=(f,pts,lift=.01)=>pts.map(([x,y])=>[x,y,front(f,x,y)+lift]);

// ---------- the foam head. hurt: punched in, and seeing stars
function foamhead(hurt){
 const skull=U(.2,El([0,.66,-.04],[.76,.62,.64]),two(s=>ball([s*.43,.46,.14],.34)),El([0,.4,.4],[.46,.3,.34]));
 const mouth=where((x,y,z)=>Math.max(y-.3-x*x*.35,(Math.hypot(x/.43,(y-.3)/.27)-1)*.27,.25-z));
 const dents=hurt?[ball([-.62,1.22,.48],.44),ball([.86,.46,.46],.4),ball([.2,1.52,.1],.34)]:[];
 const solid=Su(.05,skull,dents),hole=Su(.03,solid,mouth);
 const seam=where((x,y,z)=>Math.max(Math.abs(x+Math.sin(y*38)*.014)-.03,.8-y));
 const L=cut(hole,[[oval(0,.4,.47,.27,.3),CREAM],[seam,YEL2,.014,soft],...dents.map(d=>[Of(d,.035),'#c87a0a',.006,soft])],YEL);
 // the inside of the mouth, and whoever is looking out of it
 L.push(P(In(0,Of(solid,-.15),oval(0,.22,.5,.34,.1)),DARK,{r:.9,nl:1}),
  P(U(0,ball([-.13,.17,front(solid,-.13,.17)-.1],.058),ball([.12,.19,front(solid,.12,.19)-.1],.045)),GREEN,{e:1,nl:1,cs:.4}));
 const lipz=onto(solid,[[-.42,.315],[-.36,.17],[-.2,.06],[0,.03],[.2,.06],[.36,.17],[.42,.315]],0);
 L.push(P(Tu(.02,lipz,.045),PINK,{r:.6,cs:.6}));
 // two buck teeth hanging over it
 const tz=front(solid,.09,.33);
 L.push(P(U(0,two(s=>Xf(Bx([0,0,0],[.078,.13,.04],.035),[s*.084,.22,tz-.02],[.08,0,s*.05]))),TOOTH,{r:.3,cs:.55}));
 // nose
 L.push(P(El([0,.54,front(solid,0,.54)+.015],[.15,.1,.09]),PINK,{r:.35,cl:.6,cs:.7}));
 // great big eyes, not quite a pair
 const ey=[[-.25,.86,.17,.22],[.26,.88,.19,.245]];
 for(const[i,[x,y,w,h]]of ey.entries()){const z=front(solid,x,y)-.035,E=El([x,y,z],[w,h,.1]);
  L.push(P(E,WHITE,{r:.15,cl:1,cs:.7}));
  if(hurt)L.push(P(U(.01,two(s=>Cp([x-.08,y-.09*s,z+.1],[x+.08,y+.09*s,z+.1],.034))),INK,{r:.4,nl:1,cs:.5}));
  else{const px=x+(i?-.05:.035),py=y+(i?.03:-.07);L.push(P(In(.008,Of(E,.012),oval(px,py,.082,.105)),INK,{r:.15,cl:1,nl:1,cs:.45}),P(ball([px+.03,py+.04,z+.108],.027),'#fff',{e:1,nl:1,cs:.4}))}}
 // a lid slipping on one of them
 L.push(P(In(0,El([-.25,.86,front(solid,-.25,.86)-.035],[.19,.24,.12]),where((x,y,z)=>.96+x*.22-y)),YEL2,{r:.8,cs:.6}));
 // ears: one up with a bite out of it, one folded over
 const up=Su(.015,Tu(.05,[[.3,1.08,-.1],[.42,1.48,-.12],[.5,1.88,-.12]],[.16,.2,.11]),ball([.76,1.62,-.1],.16));
 const inner=where((x,y,z)=>Math.max(Cp([.38,1.34,0],[.485,1.78,0],.08,.055).d(x,y,0),-.1-z));
 L.push(...cut(up,[[inner,PINK,.012,soft]],YEL));
 const flop=U(.06,Tu(.05,[[-.3,1.08,-.08],[-.55,1.45,-.06],[-.9,1.42,.02]],[.16,.18,.18]),Tu(.05,[[-.9,1.42,.02],[-1.08,1.12,.14],[-1.06,.82,.22]],[.18,.18,.12]));
 L.push(...cut(flop,[[where((x,y,z)=>Math.max(Cp([-1.08,1.18,0],[-1.07,.86,0],.085,.065).d(x,y,0),-z)),PINK,.012,soft]],YEL));
 // a toy dart stuck to the forehead
 const dz=front(solid,.43,1.12);
 L.push(P(Cp([.43,1.12,dz+.02],[.52,1.19,dz+.33],.036),WHITE,{r:.5,cs:.55}),P(Cy([.425,1.116,dz-.01],[.446,1.132,dz+.065],.105,.02,.05),RED,{r:.3,cl:.6,cs:.6}),
  P(U(.01,[[0,.1],[.09,-.05],[-.09,-.05]].map(([a,b])=>Cp([.51,1.185,dz+.29],[.53+a,1.2+b,dz+.4],.035,.045))),'#2f8fff',{r:.4,cs:.6}));
 return L;
}
// ---------- the sweaty little head under it
const drop=([x,y,z],s=1)=>U(.02,ball([x,y,z],.045*s),Cp([x,y,z],[x+.006,y+.085*s,z-.015],.028*s,.006));
const K=.86;
const head=()=>[...XP(A.bare(),[0,0,0],[0,0,0],K),
 P(U(0,drop([-.5,.62,.42],1.2),drop([.47,.34,.46]),drop([.1,.99,.46],.9),drop([-.34,.18,.52],.8)),BLUE,{r:.1,cl:1,cs:.6}),
 // hair pasted flat
 P(U(.02,[[[-.26,.96,.14],[-.02,1.07,.28],[.24,.96,.42],[.3,.82,.5]],[[-.3,.97,0],[.05,1.1,.08],[.36,.93,.24]]].map(q=>Tu(.02,q,[.05,.055,.04,.012].slice(0,q.length)))),'#3a2018',{r:.5,cs:.6})];
const jaw=()=>XP(A.jaw(),[0,-.024,-.02],[0,0,0],K);

// ---------- the suit: small on him, a zip up the back, a name tag, a rabbit's tail
function body(){
 const S=U(.2,El([0,.14,0],[.36,.26,.29]),El([0,.48,.05],[.4,.34,.33]),El([0,.82,0],[.43,.3,.3]),two(s=>ball([s*.4,.9,0],.17)),Cp([0,.9,.02],[0,1.1,.12],.19,.16));
 const zip=where((x,y,z)=>Math.max(Math.abs(x)-.035,z+.05,.1-y));
 const L=cut(S,[[oval(0,.45,.25,.32,.1),CREAM],[zip,'#7c8499',.02,{r:.3,m:.7}],[where((x,y,z)=>y-.16),YEL2,.012,soft]],YEL,soft);
 // pink frill round the neck
 L.push(P(U(.045,[0,1,2,3,4,5,6,7,8].map(i=>{const a=i/9*6.2832;return ball([Math.sin(a)*.26,1.06-Math.cos(a)*.04,.06+Math.cos(a)*.25],.1)})),PINK,{r:.8}));
 // the tag: HELLO without the letters, and crooked
 const z=front(S,.17,.72);
 const tag=(w,h,dz,dy=0)=>Xf(Bx([0,dy,0],[w,h,.018],.012),[.17,.72,z+dz],[-.12,.32,-.16]);
 L.push(P(tag(.15,.11,.012),WHITE,{r:.6,cs:.55}),P(tag(.152,.032,.018,.078),RED,{r:.6,nl:1,cs:.4}),
  P(Xf(U(.01,Cp([-.09,0,0],[-.03,.02,0],.018),Cp([-.03,.02,0],[.02,-.035,0],.018),Cp([.02,-.035,0],[.09,0,0],.018)),[.17,.7,z+.036],[-.12,.32,-.16]),INK,{r:.6,nl:1,cs:.4}));
 L.push(P(Di(ball([0,.24,-.36],.17),(x,y,z)=>.025*Math.sin(x*31)*Math.sin(y*29)*Math.sin(z*33),.04),CREAM,{r:.95}));
 return L;
}
// ---------- arms: sleeves ending in round paws with pink pads
function arm(){
 const limb=U(.08,Tu(.06,[[0,0,0],[0,-.5,-.07],[0,-.92,.08]],[.15,.12,.135]),ball([0,0,0],.16));
 const paw=U(.07,El([0,-1.12,.13],[.23,.22,.2]),[-1,0,1].map(i=>ball([i*.13,-1.29,.16],.085)),ball([0,-1.0,.33],.085));
 const cuff=U(.02,To([0,-.93,.085],[0,-1,.5],.14,.052));
 return[P(limb,YEL,soft),P(cuff,PINK,soft),
  ...cut(paw,[[where((x,y,z)=>Math.max(Math.hypot(x/.11,(y+1.14)/.1)-1,.2-z)*.1),PINK,.01],[where((x,y,z)=>Math.max(Math.min(...[-1,0,1].map(i=>Math.hypot(x-i*.13,y+1.29)-.042)),.18-z)),PINK,.01]],CREAM)];
}
// ---------- legs: one great big foot still on, the other down to a striped sock with a toe out
const SHIN=()=>Tu(.08,[[0,0,0],[0,-.4,.07],[0,-.7,0]],[.18,.135,.115]);
function leg(){
 const foot=In(.02,U(.1,El([0,-.8,.17],[.25,.17,.34]),[-1,0,1].map(i=>ball([i*.14,-.85,.45-Math.abs(i)*.04],.11)),Cp([0,-.78,0],[0,-.66,0],.15,.14)),Pl([0,-1,0],.945));
 return[P(SHIN(),YEL,soft),
  ...cut(foot,[[where((x,y,z)=>y+.89),PINK,.015,{r:.7}],[where((x,y,z)=>Math.max(.4-z,Math.abs(Math.abs(x)-.07)-.016)),YEL2,.012,soft]],CREAM)];
}
function leg2(){
 const sock=U(.06,Cp([0,-.6,.01],[0,-.84,0],.125,.12),El([0,-.84,.1],[.14,.105,.22]));
 const stripes=where((x,y,z)=>Math.abs(((y+.7)/.13%1+1)%1-.5)*.13-.032+Math.max(0,z-.16));
 return[P(SHIN(),YEL,soft),...cut(In(.01,sock,Pl([0,-1,0],.945)),[[stripes,RED,.01,soft]],WHITE,soft),
  P(U(0,ball([.02,-.85,.32],.075)),SKIN,{r:.6}),P(ball([.02,-.83,.39],.026),INK,{r:.4,nl:1,cs:.4})];
}
ZADD('mascot',{foamhead:[()=>foamhead(false),.027,1150,.03],foamhurt:[()=>foamhead(true),.027,1150,.03],head:[head,.026,900],jaw:[jaw,.022,220,.024],
 body:[body,.028,750],arm:[arm,.026,320],leg:[leg,.026,240],leg2:[leg2,.026,220]});
})();
