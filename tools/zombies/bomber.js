// Short Fuse: a squat monke hung with dynamite, who has been blown up once already. Goggles, hair blown back, sooty face,
// a bundle as long as he is on his back with an alarm clock wired to it
(()=>{
const{two,ball,where,slab,cut,OVAL,front,torn,through}=ZK1,A=ZBASE.a;
const FUR='#5c3626',FLESH='#8e7cb4',TEAL='#6fae9f',SUIT='#8a8a3c',SUIT2='#6a6a2c',LEATHER='#7a4a26',LEATHER2='#4e2c1c',TNT='#e8232f',CAP='#f2d9a0',ROPE='#f1e2b8',SOOT='#2e2230',
 BRASS='#f0b428',LENS='#8fe4ff',INKY='#241a38',WHITE='#f6f2e4',SPARK='#ffe23d',SPARK2='#ff8a1c',BOOT='#3a2a3a';
// a stick of dynamite from a to b: red paper, two pale ends
const stick=(a,b,r)=>{const d=b.map((v,i)=>v-a[i]),at=t=>a.map((v,i)=>v+d[i]*t),L=Math.hypot(...d),cap=.075/L;
 return[[Cy(at(cap*.5),at(1-cap*.5),r,.015),TNT],[U(0,Cy(at(0),at(cap),r*1.08,.018),Cy(at(1-cap),b,r*1.08,.018)),CAP]]};
const sticks=(list,o={r:.5,cl:.3})=>[P(U(0,list.map(q=>q[0][0])),TNT,{...o,cs:.8}),P(U(0,list.map(q=>q[1][0])),CAP,{r:.7,cs:.7})];
// a spark: four points crossed, drawn as light
const spark=(c,r)=>[P(U(.01,[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1]].map(([x,y,z],i)=>Cp(c,[c[0]+x*r*(i>4?.7:1),c[1]+y*r*(i>4?.7:1),c[2]+z*r],r*.36,r*.1))),SPARK,{e:1,nl:1,cs:.45}),P(ball(c,r*.34),SPARK2,{e:1,nl:1,cs:.5})];
// ---------- head: look A's, sooted, hair blown straight back by the last one, an airman's cap and goggles
function head(){
 const L=ZK1.head();
 // the cap: a leather skull cap with a seam
 const dome=El([0,.66,-.07],[.65,.57,.6]),over=where((x,y,z)=>.9+.16*z+.12*Math.abs(x)-y-Math.max(0,-z)*.9);
 L.push(P(In(.012,dome,over),LEATHER,{r:.5,cl:.3,cs:.85}),P(In(0,Of(dome,.016),over,where((x,y,z)=>Math.abs(x)-.04)),LEATHER2,{r:.6,cs:.65}));
 // the strap of the goggles
 L.push(P(In(0,Of(dome,.028),over,where((x,y,z)=>Math.abs(y-1.03+.1*z)-.055)),INKY,{r:.6,cs:.7}));
 // hair out behind the ears, all blown one way
 L.push(P(U(.04,[[[.52,.9,-.2],[.8,1.06,-.38],[1.02,1.02,-.6]],[[.5,.66,-.34],[.74,.68,-.58],[.98,.6,-.72]],[[-.52,.9,-.2],[-.78,1.1,-.36],[-1.0,1.14,-.58]],[[-.48,.66,-.34],[-.72,.66,-.6],[-.94,.54,-.76]],[[0,.6,-.52],[0,.66,-.86],[.04,.56,-1.06]]].map(([a,b,c])=>Tu(.04,[a,b,c],[.14,.09,.01]))),SOOT,{r:.9,cs:.85}));
 return L;
}
// the goggles, pushed up: a part of their own, so their rounds stay round
function goggles(){
 const L=[];
 for(const s of[-1,1]){const c=[s*.23,1.1,.46],n=[s*.22,.38,.9],l=Math.hypot(...n),at=d=>c.map((v,i)=>v+n[i]/l*d);
  L.push(P(Su(.01,Cy(at(-.1),at(.1),.19,.035),Cy(at(.05),at(.3),.135,.01)),BRASS,{m:.7,r:.3,cs:.7}),P(Cy(at(.0),at(.075),.14,.02),LENS,{r:.05,cl:1,cs:.7}))}
 return L;
}
// ---------- the chest: a squat boiler suit, a bandolier across it, and the big bundle on his back
const TRUNK=()=>U(.2,El([0,.1,0],[.44,.28,.34]),El([0,.42,.05],[.48,.34,.37]),El([0,.76,0],[.53,.34,.33]),two(s=>ball([s*.42,.86,0],.2)),Cp([0,.92,.02],[0,1.08,.12],.22,.19));
const AXIS=[[.52,1.14],[-.5,.26]];
function body(){
 const T=TRUNK(),[a,b]=AXIS,d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d),n=[-d[1]/l,d[0]/l];
 const strap=(w)=>where((x,y,z)=>Math.abs((x-a[0])*n[0]+(y-a[1])*n[1])-w),braces=where((x,y,z)=>Math.max(Math.abs(Math.abs(x)-.3)-.055,.55-y,z-.0));
 const neck=El([0,1.14,.24],[.22,.2,.28]);
 const L=cut(T,[
  [Su(0,slab(-.3,2),neck),SUIT,.035,{r:.85}],
  [strap(.13),LEATHER,.062,{r:.5,cl:.3,cs:.75}],[braces,LEATHER,.056,{r:.5,cs:.75}],
  [slab(.12,.24),INKY,.056,{r:.5,cs:.75}]],FLESH,{r:.75});
 // five sticks in their loops, each across the strap
 const list=[.16,.335,.51,.685,.86].map(t=>{const x=a[0]+d[0]*t,y=a[1]+d[1]*t,at=k=>{const X=x+n[0]*k,Y=y+n[1]*k;return[X,Y,front(T,X,Y)+.12]};return stick(at(.23),at(-.23),.082)});
 L.push(...sticks(list));
 L.push(P(U(0,list.map((q,i)=>{const t=[.16,.335,.51,.685,.86][i],x=a[0]+d[0]*t,y=a[1]+d[1]*t,z=front(T,x,y)+.12;return Cy([x-d[0]/l*.009,y-d[1]/l*.009,z],[x+d[0]/l*.009,y+d[1]/l*.009,z],.1,.004)})),LEATHER2,{r:.6,nl:1,cs:.5}));
 // the buckle, a pocket, a patch
 L.push(P(Bx([.2,.18,front(T,.2,.18)+.07],[.08,.07,.03],.015),BRASS,{m:.8,r:.3,cs:.65}),
  P(In(0,Of(T,.052),through(Bx([.22,.42,0],[.12,.09,1],.03),.1,1)),SUIT2,{r:.9,cs:.75}));
 return L;
}
// the bundle: three sticks as long as he is, strapped together, slung across his back so that it shows past his head
function bundle(){
 const along=(t,dx=0,dz=0)=>[-.52+1.52*t+dx*.8,-.05+1.9*t-dx*.62,-.02+dz];
 const list=[[-.2,0],[.2,0],[0,-.22]].map(([x,z])=>stick(along(0,x,z),along(x||z>-.1?1:1.06,x,z),.165));
 const band=t=>In(.01,U(.16,list.map(q=>Of(q[0][0],.035))),mk((x,y,z)=>Math.abs((x-along(t)[0])*.62+(y-along(t)[1])*.78)-.07,[-9,-9,-9,9,9,9]));
 const L=[...sticks(list),P(U(0,band(.22),band(.74)),INKY,{r:.6,cs:.75})];
 // the fuses, knotted into one, already burning
 const tip=[1.34,2.4,-.06];
 L.push(P(U(.02,[[-.2,0],[.2,0],[0,-.22]].map(([x,z])=>Tu(.02,[along(1,x,z),along(1.1,x*.5,z*.7),[1.27,2.22,-.08]],.052)),Tu(.02,[[1.27,2.22,-.08],[1.36,2.3,-.06],tip],.055)),ROPE,{r:.9,cs:.7}),...spark(tip,.19));
 // an alarm clock wired on, facing front so all can see the time
 const c=[.74,1.45,.26];
 L.push(P(Su(.006,Cy([c[0],c[1],c[2]-.24],[c[0],c[1],c[2]+.06],.22,.04),Cy([c[0],c[1],c[2]+.02],[c[0],c[1],c[2]+.2],.17,.005)),'#36b8c8',{r:.3,cl:.7,cs:.75}),
  P(Cy([c[0],c[1],c[2]-.02],[c[0],c[1],c[2]+.03],.175,.008),WHITE,{r:.2,cl:1,cs:.75}),
  P(U(0,Cp([c[0],c[1],c[2]+.045],[c[0],c[1]+.11,c[2]+.045],.034),Cp([c[0],c[1],c[2]+.045],[c[0]+.085,c[1]-.01,c[2]+.045],.036)),INKY,{r:.6,nl:1,cs:.4}),
  P(U(0,two(s=>U(.02,El([c[0]+s*.16,c[1]+.22,c[2]-.06],[.095,.085,.08]),Cp([c[0]+s*.1,c[1]+.14,c[2]-.06],[c[0]+s*.16,c[1]+.22,c[2]-.06],.025)))),BRASS,{m:.8,r:.25,cs:.65}));
 return L;
}
// the one in his hand, drawn on the arm: held upright in the fist, fizzing
function held(){
 const a=[-.02,-1.36,.34],b=[-.08,-.72,.56];
 return[...sticks([stick(a,b,.095)]),P(Tu(.01,[b,[-.1,-.6,.62],[-.04,-.52,.68]],.05),ROPE,{r:.9,cs:.6}),...spark([-.04,-.5,.69],.15)];
}
const paint={'#1f6fe0':SUIT,'#163f8c':SUIT2},legs={'#3a3358':SUIT,'#d8202e':BOOT};
ZADD('bomber',{head:[head,.026,1200],goggles:[goggles,.022,420,.024],body:[body,.028,900],bundle:[bundle,.026,700],stick:[held,.02,260,.022],
 arm:[()=>ZPAINT(A.arm(),paint),.028,300],leg:[()=>ZPAINT(A.leg(),legs),.028,200]});
})();
