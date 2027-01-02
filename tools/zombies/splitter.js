// Triple Threat: one fat body in a sailor shirt too small for it, and two more heads coming out of the shoulders, one
// fast asleep, one far too awake. Stitches where it is splitting, a name tag, one shoe
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),any=[-9,-9,-9,9,9,9],F=(d,b=any)=>mk(d,b);
const SHIRT='#f6f2e4',STRIPE='#e0303f',NAVY='#2b2a55',FLESH='#8e7cb4',TEAL='#6fae9f',FUR='#5c3626',GORE='#93152c',PINK='#f08aa6',WHITE='#f6f2e4',TOOTH='#fff3cc',DARK='#1c0f26',INKC='#241a38',YEL='#ffc814',BONE='#f1e2b8',SKIN2='#b39ad0';
const zig=(x,z,n=7,d=.09)=>(Math.abs(((Math.atan2(x,z)*n/6.2832)%1+1)%1-.5)*2-.5)*d;
const front=(f,x,y)=>{let z=1.6;while(z>-.4&&f.d(x,y,z)>0)z-=.005;return z};
const slab=(lo,hi)=>F((x,y,z)=>Math.max(lo-y,y-hi));
// a stitched seam along points on the front of a shape: the thread, and short cross stitches
const seam=(f,pts,out=.015)=>{const q=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<3;k++){const x=pts[i][0]+(pts[i+1][0]-pts[i][0])*k/3,y=pts[i][1]+(pts[i+1][1]-pts[i][1])*k/3;q.push([x,y])}q.push(pts[pts.length-1]);
 const at=([x,y])=>[x,y,front(f,x,y)+out],L=[Tu(0,q.map(at),.03)];
 for(let i=1;i<q.length-1;i+=3){const[x,y]=q[i],d=[q[i+1][0]-q[i-1][0],q[i+1][1]-q[i-1][1]],l=Math.hypot(...d),n=[-d[1]/l*.08,d[0]/l*.08];L.push(Cp(at([x+n[0],y+n[1]]),at([x-n[0],y-n[1]]),.032))}
 return U(0,L)};
// ---------- the body: a pear. Joint at the hips
const T0=()=>U(.22,El([0,.46,.07],[.7,.48,.58]),El([0,.12,0],[.52,.3,.4]),El([0,.86,0],[.6,.36,.42]),two(s=>ball([s*.46,1.0,0],.23)),Cp([0,1.0,0],[0,1.18,.08],.25,.2));
function body(){
 const T=T0(),hem=(x,z)=>.45+zig(x,z,9,.07)+Math.max(0,z)*.14;
 const shirt=F((x,y,z)=>hem(x,z)-y),trousers=F((x,y,z)=>y-.22+Math.max(0,z)*.08);
 const S=In(.01,Of(T,.035),shirt),stripes=[[.66,.8],[.94,1.08]];
 const L=[P(Su(.02,T,trousers),SKIN2,{r:.6}),
  P(In(.01,Of(T,.03),trousers),NAVY,{r:.9}),
  P(Su(0,S,stripes.map(([a,b])=>slab(a,b))),SHIRT,{r:.85}),
  ...stripes.map(([a,b])=>P(In(0,S,slab(a,b)),STRIPE,{r:.85,cs:.8})),
  // braces, one come undone
  P(In(.008,Of(T,.065),F((x,y,z)=>Math.max(Math.abs(x+.34-y*.02)-.055,.19-y))),YEL,{r:.6,cs:.7}),
  P(Tu(.02,[[.36,1.18,.2],[.46,.92,.52],[.62,.62,.52],[.72,.34,.42]],.05),YEL,{r:.6,cs:.7}),P(Bx([.73,.29,.42],[.07,.07,.05],.02),BONE,{r:.3,m:.7,cs:.6}),
  // belly button, and the seam down the belly
  P(ball([.02,.31,front(T,.02,.31)],.055),'#4d3b70',{r:.6,nl:1,cs:.6}),
  P(seam(Of(T,0),[[-.3,.44],[-.16,.34],[-.2,.24]],.008),INKC,{r:.6,nl:1,cs:.45}),
  P(seam(S,[[-.04,1.16],[.08,.96],[-.06,.74],[.04,.52]],.012),INKC,{r:.6,nl:1,cs:.45}),
  // a name tag
  P(Xf(Bx([0,0,0],[.17,.11,.03],.015),[-.3,.86,front(T,-.3,.86)+.045],[-.05,-.42,.1]),WHITE,{r:.6,cs:.6}),
  P(Xf(Bx([0,.075,.018],[.17,.035,.02],.008),[-.3,.86,front(T,-.3,.86)+.045],[-.05,-.42,.1]),'#1f6fe0',{r:.6,cs:.6,nl:1}),
  P(Xf(U(0,[-.07,.06].map(x=>Cp([x-.04,-.04,.035],[x+.04,-.02,.035],.028))),[-.3,.86,front(T,-.3,.86)+.045],[-.05,-.42,.1]),INKC,{nl:1,cs:.4}),
 ];
 return L;
}
// ---------- the two that are still growing. Joint deep inside the shoulder, they stick out up and to +x
const stump=(m=1)=>Cp([0,0,0],[m*.3,.28,.06],.2,.16);
const collar=(m=1)=>Xf(To([0,0,0],[0,1,0],.185,.065),[m*.11,.12,.033],[.06,0,-m*.74]);
// both have real faces, small. asleep: lids down, mouth shut, tongue hanging out, a lick of hair
const K=.56,small=(o,C,rot)=>ZBASE.rider.place(ZBASE.rider.face(o),[C[0],C[1]-.35,C[2]],rot,K);
function bud(){
 const C=[.46,.48,.1];
 const tongue=h=>{const z=ZBASE.rider.front(h,.05,.17);return[P(Tu(.04,[[.03,.18,z-.08],[.07,.13,z+.06],[.13,-.06,z+.04]],[.08,.11,.09]),PINK,{r:.25,cl:.9,cs:.7})]};
 // shut eyes: a lash line across each lid
 const lash=()=>[-1,1].map(e=>P(Tu(0,[-.11,-.055,0,.055,.11].map(d=>{const y=-.035+d*d*3.5;return[e*.23+d,.56+y,.48+Math.sqrt(.21*.21-d*d-y*y)+.006]}),.026),INKC,{r:.6,nl:1,cs:.4}));
 return[...small({mouth:'shut',brows:['worry','worry'],lids:[.9,.9],eyes:[.16,.16],extra:h=>[...tongue(h),...lash()]},C,[.04,.1,-.12]),
  P(stump(),TEAL,{r:.6}),P(collar(),FLESH,{r:.7,cs:.7}),
  P(U(.04,[[[C[0]-.02,C[1]+.22,C[2]],[C[0]+.02,C[1]+.42,C[2]+.02],[C[0]+.16,C[1]+.43,C[2]]]].map(p=>Tu(.03,p,[.07,.045,.014]))),FUR,{r:.85,cs:.8})];
}
// wide awake: one huge eye, one small, a grin, a bow
function bud2(){
 const C=[-.46,.5,.1];
 return[...small({skin:FLESH,iris:'#e8a81c',mouth:'grin',brows:['glee','sly'],eyes:[.2,.135],lids:[0,.1]},C,[0,-.14,.1]),
  P(stump(-1),FLESH,{r:.6}),P(collar(-1),TEAL,{r:.7,cs:.7}),
  P(U(.02,two(s=>Xf(El([0,0,0],[.16,.095,.07]),[C[0]+s*.14,C[1]+.3,C[2]+.06],[0,0,s*.45])),ball([C[0],C[1]+.28,C[2]+.08],.075)),YEL,{r:.5,cs:.65})];
}
const PAINT={'#1f6fe0':STRIPE,'#163f8c':SHIRT,'#3a3358':NAVY};
const arm=()=>ZPAINT(ZBASE.a.sleeve(),PAINT),leg=()=>ZPAINT(ZBASE.a.jeans(),PAINT);
// the main head: bare, a sailor's cap too small for it
function head(){
 const tilt=[-.12,0,.24],at=f=>Xf(f,[-.16,1.14,-.04],tilt);
 return[...ZBASE.a.bare(),
  P(at(U(.06,Cp([0,0,0],[0,.14,0],.34,.36),El([0,.19,0],[.43,.14,.43]))),WHITE,{r:.8}),
  P(at(To([0,.02,0],[0,1,0],.33,.06)),NAVY,{r:.8,cs:.8}),P(at(ball([0,.34,0],.09)),STRIPE,{r:.8,cs:.7})];
}
ZADD('splitter',{head:[head,.022,1500],body:[body,.024,1300],bud:[bud,.012,1100,.022],bud2:[bud2,.012,1350,.022],arm:[arm,.026,300],leg:[leg,.026,190]});
})();
