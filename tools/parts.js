// Newer designs, same toolbox as forge.js. Guns point along +z, grip under the back half.
const GRIP=(z=-.3,y=-.15)=>P(U(.06,Cp([0,y,z],[0,y-.42,z-.12],.12,.1),Tu(.02,[[0,y-.05,z+.25],[0,y-.23,z+.28],[0,y-.27,z+.05]],.03)),INK,RUB);
const bolts=(pts,r=.035)=>P(U(0,pts.map(p=>Sp(p,r))),'#9aa2b8',STEEL);
const MINT='#2fd6b4',CREAM='#fff6e6',PLUM='#35294f',CHROME='#c3cbe0',PINK='#ee2f78';

// pink ice cream shaped like a brain: wandering folds and a deep middle crease
const brainFold=(x,y,z)=>{const s=11,w=Math.sin(x*s+2.1*Math.sin(y*s*.7+1))+Math.sin(y*s*1.1+2*Math.sin(z*s*.6))+Math.sin(z*s*.9+1.8*Math.sin(x*s*.8));return .03*Math.max(0,1-Math.abs(w)*1.5)};
const brain=(c,r)=>Di(Su(.05,U(.07,El([c[0]-r*.27,c[1],c[2]],[r*.78,r*.94,r]),El([c[0]+r*.27,c[1],c[2]],[r*.78,r*.94,r])),Bx([c[0],c[1]+r*.98,c[2]],[.022,r*.24,r*2],.01)),(x,y,z)=>brainFold(x-c[0],y-c[1],z-c[2]),.04);
// slice of bread in the x/y plane
const bread=(s=1,h=.062)=>Poly([[-.24,-.3],[.24,-.3],[.24,.1],[.3,.16],[.28,.28],[.16,.34],[0,.31],[-.16,.34],[-.28,.28],[-.3,.16],[-.24,.1]].map(p=>[p[0]*s,p[1]*s]),h,.035);

Object.assign(GP,{
 freeze(){
  const cone=Cy([0,.1,.1],[0,.1,.98],.17,.03,.47),waffle=(x,y,z)=>{const a=Math.atan2(y-.1,x)*1.91,u=Math.abs(((a+z*5)%1+1)%1-.5),v=Math.abs(((a-z*5)%1+1)%1-.5);return .024*Math.max(0,1-Math.min(u,v)*9)};
  return[
   P(Su(.03,U(.09,Bx([0,.08,-.34],[.29,.3,.42],.12),Cy([0,.1,-.05],[0,.1,.2],.27,.06)),Bx([.3,.12,-.36],[.03,.13,.22],.03),Bx([-.3,.12,-.36],[.03,.13,.22],.03),[0,1,2].map(i=>Bx([0,.1+.13*(i-1),-.78],[.17,.03,.05],.015))),MINT,PAINT),
   P(U(.02,To([0,.1,.13],[0,0,1],.26,.055),Bx([.3,.12,-.36],[.012,.09,.18],.01),Bx([-.3,.12,-.36],[.012,.09,.18],.01)),CREAM,PAINT),
   P(Di(cone,waffle,.03),'#e29a45',{r:.6}),
   P(U(.07,brain([0,.16,1.3],.53),ring(9,(a,i)=>El([Math.cos(a)*.42,.12+Math.sin(a)*.42,.96-.05*(i%3)],[.13,.13,.1+.05*(i%2)]))),'#ff7fb2',{r:.25,cl:.8,sk:1}),
   P(Su(.03,U(.05,Cy([0,.14,1.6],[0,.14,1.98],.25,.05,.2),To([0,.14,1.96],[0,0,1],.18,.06)),Cy([0,.14,1.75],[0,.14,2.2],.14,.01)),'#7a3f22',{r:.15,cl:1}),
   P(Cy([0,.14,1.74],[0,.14,1.8],.15,.01),'#bdf4ff',{e:1}),
   P(Sp([0,.79,1.16],.13),'#e3271c',{r:.1,cl:1}),
   P(Tu(.01,[[0,.88,1.16],[.03,1.02,1.12],[.1,1.1,1.06]],.02),'#3c7a2a',RUB),
   P(U(0,Xf(Bx([0,0,0],[.045,.3,.045],.015),[-.3,.72,1.02],[.5,0,.55]),Xf(Bx([0,0,0],[.045,.3,.045],.015),[-.2,.76,.97],[.5,0,.4])),'#c97a32',{r:.6}),
   P(Tu(.03,[[.2,.34,-.45],[.3,.55,-.2],[.27,.5,.1],[.17,.3,.16]],.04),'#4be1ff',{r:.1,cl:1}),
   bolts([[.27,.33,-.1],[-.27,.33,-.1],[.27,-.1,-.1],[-.27,-.1,-.1]],.03),
   GRIP(-.42)]},

 toaster(){
  const S=[-.17,.17].map((y,i)=>Xf(bread(),[0,.12+y,[1.0,1.16][i]],[1.5708,0,0]));
  return[
   P(Su(.04,U(.1,Bx([0,.12,.2],[.44,.42,.66],.2)),[-.17,.17].map(y=>Bx([0,.12+y,.95],[.34,.085,.4],.03)),[-1,1].flatMap(s=>[-.12,.1,.32].map(z=>Bx([s*.45,.12,z],[.025,.27,.04],.02)))),CHROME,{r:.12,m:.9,cl:1,sk:1}),
   P(U(.05,Bx([0,.12,-.5],[.4,.38,.12],.1),Bx([0,-.3,.15],[.3,.06,.5],.05)),INK,RUB),
   P(In(.02,Of(Bx([0,.12,.2],[.44,.42,.66],.2),.02),Bx([0,.12,.68],[.7,.7,.05],.02)),PINK,PAINT),
   P(U(0,S),'#a8602a',{r:.8}),
   P(U(0,[-.17,.17].map((y,i)=>Xf(bread(.8,.074),[0,.12+y,[1.0,1.16][i]],[1.5708,0,0]))),'#f3c37a',{r:.9}),
   P(Xf(Bx([0,0,0],[.09,.022,.08],.02),[.03,.38,1.25],[0,.4,0]),'#ffe45c',{r:.1,cl:1}),
   P(Tu(.05,[[0,.5,-.3],[0,.78,-.22],[0,.82,.1],[0,.78,.42],[0,.5,.5]],.065),INK,RUB),
   P(Cp([0,.82,-.1],[0,.82,.28],.092),YEL,PAINT),
   P(U(.02,Bx([.47,.12,-.28],[.03,.3,.03],.015),Bx([.56,.3,-.28],[.1,.06,.09],.04)),INK,RUB),
   P(U(.02,Cy([.43,-.1,.48],[.53,-.1,.48],.1,.03),Bx([.54,-.06,.48],[.02,.06,.02],.01)),PINK,PAINT),
   P(Tu(.02,[[-.1,-.05,-.58],[-.2,-.15,-.8],[-.1,-.38,-.86],[.08,-.42,-.95],[.1,-.25,-1.08]],.035),INK,RUB),
   P(U(.02,Bx([.1,-.2,-1.12],[.07,.06,.07],.03),Cp([.07,-.15,-1.12],[.07,-.07,-1.14],.014),Cp([.13,-.15,-1.12],[.13,-.07,-1.14],.014)),YEL,PAINT),
   GRIP(-.22,-.3)]},

 bubble(){
  return[
   P(Su(.03,U(.1,Bx([0,.05,-.2],[.22,.24,.5],.11),Cy([0,.08,.2],[0,.08,.72],.24,.06,.17),El([0,.1,-.7],[.2,.2,.16])),[-1,1].flatMap(s=>[0,1,2].map(i=>Bx([s*.23,.05,-.42+i*.14],[.03,.11,.03],.015)))),'#a35cff',PAINT),
   P(U(.03,Cy([0,.08,.66],[0,.08,1.18],.1,.03),To([0,.08,.78],[0,0,1],.12,.035),To([0,.08,.95],[0,0,1],.12,.035)),CREAM,PAINT),
   P(U(.05,To([0,.2,1.5],[0,0,1],.42,.085),Cp([0,.08,1.1],[0,-.2,1.48],.09,.07),ring(8,a=>Sp([Math.cos(a)*.44,.2+Math.sin(a)*.44,1.5],.1))),PINK,{r:.38,cl:.6}),
   P(Cy([0,.2,1.48],[0,.2,1.52],.38,.01),'#8fe9ff',{e:1,nl:1}),
   P(U(0,ring(4,(a,i)=>Cp([Math.cos(1.7+i*.25)*.27,.2+Math.sin(1.7+i*.25)*.27,1.52],[Math.cos(1.95+i*.25)*.27,.2+Math.sin(1.95+i*.25)*.27,1.52],.03))),'#ffffff',{e:1,nl:1}),
   P(El([0,.66,-.1],[.36,.33,.44]),'#4be1ff',{r:.05,cl:1}),
   P(U(0,[[.28,.72,.02,.085],[.3,.56,-.22,.06],[-.29,.7,-.05,.08],[-.3,.58,-.25,.055],[.12,.9,.1,.08],[-.1,.92,-.15,.06],[0,.66,.31,.08],[.16,.56,.25,.05]].map(q=>Sp(q.slice(0,3),q[3]))),'#d9fbff',{r:.05,cl:1}),
   P(U(.03,Cy([0,.27,-.1],[0,.44,-.1],.24,.04,.28),Cy([0,.93,-.1],[0,1.07,-.1],.17,.04),ring(8,a=>Cp([Math.cos(a)*.16,.95,-.1+Math.sin(a)*.16],[Math.cos(a)*.16,1.05,-.1+Math.sin(a)*.16],.03))),YEL,PAINT),
   P(Tu(.03,[[.2,.35,-.35],[.38,.3,-.1],[.36,.12,.3],[.15,.08,.5]],.045),YEL,PAINT),
   bolts([[.22,.05,.05],[-.22,.05,.05]],.045),
   GRIP(-.4,-.1)]},

 plunger(){
  return[
   P(Su(.03,U(.08,Bx([0,.12,-.15],[.2,.22,.55],.09),Cy([0,.14,.3],[0,.14,.95],.18,.04),Cy([0,.14,.85],[0,.14,1.0],.23,.04),Bx([0,.05,-.72],[.13,.16,.14],.06)),Cy([0,.14,.8],[0,.14,1.2],.12,.01),[0,1,2].map(i=>Bx([0,.33,.4+i*.14],[.07,.04,.04],.015))),'#23a99b',PAINT),
   P(Cy([0,.14,.6],[0,.14,1.62],.065,.02),'#d99a55',{r:.55}),
   P(Su(.035,U(.06,Cy([0,.14,1.55],[0,.14,1.72],.14,.04,.2),Cy([0,.14,1.68],[0,.14,2.12],.22,.06,.45),To([0,.14,2.1],[0,0,1],.42,.06)),Cy([0,.14,1.85],[0,.14,2.4],.2,.03,.47)),'#d8402a',{r:.25,cl:.5}),
   P(U(.02,To([0,.14,1.66],[0,0,1],.18,.04),To([0,.14,1.98],[0,0,1],.395,.032)),'#a82a1c',{r:.3}),
   P(U(.03,Cy([-.3,.1,-.1],[-.2,.1,-.1],.34,.03),Cy([-.52,.1,-.1],[-.44,.1,-.1],.34,.03)),YEL,PAINT),
   P(Di(Cy([-.46,.1,-.1],[-.28,.1,-.1],.28,.02),x=>.014*Math.sin(x*130),.02),'#e9d2a0',{r:.9}),
   P(U(.03,Cp([-.5,.1,-.1],[-.6,.1,-.1],.07),Cp([-.58,.1,-.1],[-.58,.3,-.02],.04),Cp([-.58,.3,-.02],[-.72,.3,-.02],.055)),PINK,PAINT),
   P(Tu(.01,[[-.34,.38,-.1],[-.2,.42,.25],[-.05,.37,.62],[0,.3,1.05],[0,.22,1.5]],.03),'#e9d2a0',{r:.9}),
   P(U(.03,To([0,.45,.1],[0,0,1],.09,.028),Bx([0,.36,.1],[.03,.05,.04],.02),To([0,.42,.8],[0,0,1],.06,.024)),INK,{r:.4}),
   bolts([[.19,.24,-.5],[.19,.24,.15],[.19,0,-.5],[.19,0,.15]]),
   P(Bx([.2,.12,-.18],[.015,.05,.25],.01),CREAM),
   GRIP(-.35)]},

 boombox(){
  const box=Bx([0,.1,.2],[.86,.5,.34],.14),spk=f=>[-1,1].map(s=>f(s*.5,.06));
  return[
   P(Su(.03,box,spk((x,y)=>Cy([x,y,.45],[x,y,.7],.32,.02)),In(0,Su(0,Bx([0,.1,.02],[2,2,.014],.004),Of(box,-.022)),Of(box,.1)),Bx([0,.16,-.15],[.5,.2,.03],.03),Bx([0,.62,.2],[.34,.03,.14],.01)),PINK,PAINT),
   P(U(0,spk((x,y)=>To([x,y,.53],[0,0,1],.33,.055))),YEL,PAINT),
   P(U(0,spk((x,y)=>Su(.02,Cy([x,y,.4],[x,y,.55],.3,.02),Cy([x,y,.42],[x,y,.62],.1,.01,.29)))),INK,{r:.5}),
   P(U(0,spk((x,y)=>U(.02,El([x,y,.47],[.12,.12,.08]),To([x,y,.53],[0,0,1],.21,.014)))),'#4be1ff',{r:.1,cl:1}),
   P(U(.02,Bx([0,.13,.54],[.13,.1,.025],.02),Bx([0,-.1,.54],[.13,.07,.025],.02)),CREAM,{r:.3}),
   P(U(0,[-.055,.055].map(x=>To([x,.14,.57],[0,0,1],.032,.013))),INK),
   P(U(0,[0,1,2,3].map(i=>Bx([-.09+i*.06,-.1,.57],[.016,.02+.012*((i*3)%4),.01],.006))),'#35c46a',{e:1}),
   P(U(0,[0,1,2,3,4].map(i=>Bx([-.24+i*.12,.62,.2],[.045,.035,.08],.02))),CREAM,{r:.2,cl:1}),
   P(Bx([.24,.63,.2],[.046,.045,.082],.02),'#e3271c',{r:.2,cl:1}),
   P(U(.05,Cp([-.72,.5,.2],[-.7,.86,.2],.07),Cp([.72,.5,.2],[.7,.86,.2],.07),Cp([-.7,.88,.2],[.7,.88,.2],.065)),PLUM,PAINT),
   P(Di(Cp([-.34,.88,.2],[.34,.88,.2],.095),x=>.01*Math.sin(x*60),.02),INK,RUB),
   P(U(.01,Cp([.8,.52,.02],[1.0,1.18,-.12],.022,.016),Sp([1.0,1.2,-.125],.045),Sp([.8,.55,.02],.05)),CHROME,STEEL),
   P(U(0,[-1,1].flatMap(s=>[Bx([s*.78,-.3,.2],[.12,.13,.36],.06),Bx([s*.78,.5,.2],[.12,.12,.36],.06)])),PLUM,PAINT),
   P(Bx([0,.16,-.13],[.44,.15,.025],.02),PLUM,PAINT),
   P(U(0,[0,1,2].map(i=>Bx([0,.07+i*.09,-.16],[.3,.018,.012],.01))),INK),
   GRIP(-.02,-.34)]},

 disco(){
  const c=[0,.1,.5],R_=.56,n=9;
  const cell=(x,y,z)=>{x-=c[0];y-=c[1];z-=c[2];const v=Math.asin(Math.max(-1,Math.min(1,y/(Math.hypot(x,y,z)||1))))/Math.PI*n+n/2,k=Math.floor(v),m=Math.max(3,Math.round(Math.cos((k+.5-n/2)/n*Math.PI)*n*2)),u=(Math.atan2(z,x)/6.2832+.5)*m;return{i:Math.floor(u)%m,k,e:Math.max(Math.abs(u-Math.floor(u)-.5),Math.abs(v-k-.5))}};
  const cols=['#e9eeff','#aeb9e2','#4be1ff','#ff7fc0','#d5dcf7','#ffd84a','#b59bff'];
 // the mirrors are laid as a mesh of their own, so every tile and seam has a straight edge. A ring of 36 points plus the
 // seams of both neighbours on each circle between two bands: no cracks
 const tiles=()=>{const pos=[],N=[],C=[],idx=[],TAU=6.2832,cols_=k=>Math.max(3,Math.round(Math.cos((k+.5-n/2)/n*Math.PI)*n*2)),seams=k=>k<0||k>=n?[]:Array.from({length:cols_(k)},(_,i)=>(i/cols_(k)-.5)*TAU);
  const norm=a=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI,sorted=l=>l.map(norm).sort((a,b)=>a-b).filter((a,i,q)=>!i||a-q[i-1]>.004),ring_=k=>sorted([...Array.from({length:36},(_,i)=>i*TAU/36),...seams(k),...seams(k-1)]);
  const vert=(a,v,r,col)=>{const t=(v-n/2)/n*Math.PI,d=[Math.cos(t)*Math.cos(a),Math.sin(t),Math.cos(t)*Math.sin(a)];pos.push(c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r);N.push(...d);C.push(col);return C.length-1};
  // a strip between two rows of angles, each at its own height
  const strip=(A,va,B,vb,col)=>{const a=A.concat(A[0]+TAU),b=B.concat(B[0]+TAU),ia=a.map(x=>vert(x,va,R_,col)),ib=b.map(x=>vert(x,vb,R_,col));for(let i=0,j=0;i<a.length-1||j<b.length-1;){
    if(j>=b.length-1||i<a.length-1&&a[i+1]<b[j+1]){idx.push(ia[i],ib[j],ia[i+1]);i++}else{idx.push(ia[i],ib[j],ib[j+1]);j++}}};
  for(let k=0;k<n;k++){const m=cols_(k),w=TAU/m,g=.06,low=k?k+g:k,high=k<n-1?k+1-g:k+1,mid=sorted([...Array.from({length:36},(_,i)=>i*TAU/36),...seams(k).flatMap(a=>[a-w*g,a+w*g])]);
   if(k)strip(ring_(k),k,mid,low,'#57608f');if(k<n-1)strip(mid,high,ring_(k+1),k+1,'#57608f');
   // the band itself: tile by tile, each with its own points
   for(let i=0;i<m;i++){const a0=(i/m-.5)*TAU,col=cols[Math.floor(rnd(i*7+k*31)*cols.length)];
    for(const[from,to,paint]of[[a0,a0+w*g,'#57608f'],[a0+w*g,a0+w*(1-g),col],[a0+w*(1-g),a0+w,'#57608f']]){
     const pts=r=>{const l=[from,to];for(const a of r)for(const q of[a,a+TAU,a-TAU])if(q>from+.004&&q<to-.004)l.push(q);return l.sort((x,y)=>x-y)};
     const A=pts(mid),ia=A.map(x=>vert(x,low,R_,paint)),ib=A.map(x=>vert(x,high,R_,paint));for(let j=0;j<A.length-1;j++)idx.push(ia[j],ib[j],ia[j+1],ia[j+1],ib[j],ib[j+1])}}}
  return{pos:new Float32Array(pos),N:new Float32Array(N),idx,C};
 };
  return[
   P(Di(Sp(c,R_),(x,y,z)=>.03*Math.max(0,Math.min(1,(cell(x,y,z).e-.39)/.07)),.03),'#d9def2',{r:.1,m:1,cl:1,sk:1,geo:tiles,cf:(x,y,z)=>{const q=cell(x,y,z);return q.e>.44?'#57608f':cols[Math.floor(rnd(q.i*7+q.k*31)*cols.length)]}}),
   P(U(.04,Cy([0,.58,.5],[0,.8,.5],.25,.05,.2),ring(8,a=>Cp([Math.cos(a)*.24,.62,.5+Math.sin(a)*.24],[Math.cos(a)*.21,.76,.5+Math.sin(a)*.21],.032))),YEL,PAINT),
   P(Cy([0,.78,.5],[0,.92,.5],.13,.04),PLUM,PAINT),
   P(U(.03,Tu(.03,[[0,.9,.5],[0,.98,.36],[0,.86,.06],[0,.55,-.14]],.05),Bx([0,.93,.42],[.09,.035,.12],.03)),PINK,PAINT),
   P(To([.25,.86,.5],[0,0,1],.12,.026),CHROME,STEEL),
   P(Tu(.02,[[0,.9,.52],[.02,1.08,.58],[.1,1.18,.68]],.03),'#8a6a4a',RUB),
   P(U(.02,Sp([.12,1.22,.71],.075),ring(6,a=>Cp([.12,1.22,.71],[.12+Math.cos(a)*.17,1.22+Math.sin(a)*.17,.71],.04,.008))),'#ffe27a',{e:1}),
   P(Cy([0,-.55,.5],[0,-.44,.5],.2,.04,.25),YEL,PAINT)]}
});
// trimmed versions for play: loose bees and the big flame are drawn by the weapon code
const GUNS={glove:GP.glove,boomerang:GP.boomerang,jam:GP.jam,bees:()=>GP.bees().slice(0,-9),
 flame:()=>[...GP.flame().slice(0,-2),P(Cp([0,-.02,1.62],[0,.05,1.86],.07,.012),'#ffb01f',{e:1})],
 blackhole:GP.blackhole,nuke:GP.nuke,freeze:GP.freeze,toaster:GP.toaster,bubble:GP.bubble,plunger:GP.plunger,boombox:GP.boombox,disco:GP.disco};
// where skin gear (fish, wings, lightning) may orbit: z range, centre height, radius
const ANCHOR={glove:[-.8,1.6,.02,.34],boomerang:[-.5,1.4,.25,.4],jam:[.05,.95,-.05,.56],bees:[-.2,1.2,.05,.52],flame:[-.75,1.2,0,.34],blackhole:[0,1,.1,.72],nuke:[-.7,1.4,.1,.56],piano:[-.4,1.4,.3,.8],
 freeze:[-.7,1.6,.14,.5],toaster:[-.5,1.1,.12,.48],bubble:[-.7,1.2,.25,.46],plunger:[-.7,1.5,.14,.36],boombox:[-.1,.6,.1,.75],disco:[0,1,.1,.6]};
// where hands go, in gun space: r = trigger hand, l = support hand
const GRIPS={minigun:{r:[0,-.35,-.36],l:[0,.7,-.1]},rpg:{r:[0,-.16,.07],l:[0,-.12,.68]},sniper:{r:[0,-.22,-.36],l:[0,-.02,.85]},shotgun:{r:[0,-.15,-.75],l:[0,-.14,.82]},
 glove:{r:[0,-.4,-.4],l:[0,-.2,.05]},boomerang:{r:[0,-.05,.5],l:[0,.3,1.2]},jam:{r:[-.5,-.1,.5],l:[.5,-.1,.5]},bees:{r:[0,-.64,.15],l:[0,-.45,.75]},flame:{r:[0,-.57,-.47],l:[0,-.25,.75]},
 freeze:{r:[0,-.36,-.48],l:[0,-.26,.55]},toaster:{r:[0,-.51,-.28],l:[0,.82,.1]},bubble:{r:[0,-.31,-.46],l:[0,-.06,.75]},plunger:{r:[0,-.36,-.41],l:[0,-.04,.65]},boombox:{r:[0,-.55,-.08],l:[0,.88,.2]},
 disco:{r:[0,-.45,.5],l:[-.5,.1,.5]},piano:{r:[-.47,-.4,.5],l:[.47,-.4,.5]},blackhole:{r:[0,-.62,.5],l:[-.6,-.3,.5]},nuke:{r:[0,-.35,-.3],l:[0,-.45,.7]}};
