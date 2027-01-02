// The Mirror: a showman with a looking glass in a gilt frame for a head, the face it had still grinning in the glass.
// Broken glass has grown out of its shoulders and fingers. On its back, where it hurts, one pane glows through a crack
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,back,spikes,tube}=ZK;
const GOLD='#e8a81c',GOLD2='#9a6a14',GLASS='#a9ecff',GLASS2='#5bb8e8',SHINE='#ffffff',FACE='#1d3a6a',EYE='#ff3ea8',COAT='#2c1f4e',COAT2='#4b3380',SHIRT='#e9eef5',TIE='#d8204c',WOOD='#7a4a2a',DARK='#140c24',TOOTH='#fff3cc';
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// a splinter of glass from a to b: flat faces, a sharp point. w wide, t thick
const shard=(a,b,w,t=w*.4)=>{const d=b.map((v,i)=>v-a[i]),L=Math.hypot(...d),n=norm(d),u=norm(cross(n,Math.abs(n[2])>.9?[1,0,0]:[0,0,1])),v=cross(n,u),R=Math.max(w,t);
 return mk((x,y,z)=>{const p=[x-a[0],y-a[1],z-a[2]],s=dot(p,n),k=Math.max(0,1-Math.max(0,s/L-.25)/.75);return Math.max((Math.abs(dot(p,u))/w+Math.abs(dot(p,v))/t-k)*Math.min(w,t)*.8,-s,s-L)},[0,1,2].map(i=>Math.min(a[i],b[i])-R).concat([0,1,2].map(i=>Math.max(a[i],b[i])+R)))};
const streaks=(x,y,z)=>{const u=x*1.6+y;return Math.abs(u-1.0)<.08||Math.abs(u-1.24)<.03?SHINE:y<.62-.25*x?GLASS2:GLASS};
const glassy=(a,b,w,t)=>P(shard(a,b,w,t),GLASS,{m:.6,r:.12,cl:1,cs:.7,cf:(x,y,z)=>{const u=(x*.9+y*1.3+z)*2.6;return u-Math.floor(u)<.2?SHINE:(x+y*.6-z)*3%1>.45?GLASS2:GLASS}});

function head(){
 const C=[0,.82,.08],L=[];
 const disc=(rx,ry,z0,z1)=>mk((x,y,z)=>Math.max((Math.hypot(x/rx,(y-C[1])/ry)-1)*Math.min(rx,ry),z0-z,z-z1),[-rx,C[1]-ry,z0,rx,C[1]+ry,z1]);
 const rim=mk((x,y,z)=>{const q=(Math.hypot(x/.6,(y-C[1])/.74)-1)*.64;return Math.hypot(q,(z-C[2])*.95)-.125},[-.76,C[1]-.9,C[2]-.15,.76,C[1]+.9,C[2]+.15]);
 // the crest: two scrolls and a fan on top, a foot of a neck below
 const scroll=s=>tube([[s*.06,1.6,.06],[s*.24,1.76,.06],[s*.44,1.72,.06],[s*.46,1.58,.06],[s*.34,1.56,.06]],[.1,.09,.075,.065,.055],.03);
 const frame=U(.05,rim,scroll(1),scroll(-1),[-.7,0,.7].map(a=>Cp([0,1.62,.06],[Math.sin(a)*.34,1.62+Math.cos(a)*.36,.06],.085,.035)),ball([0,1.6,.1],.14),Cp([0,.14,.06],[0,-.08,.04],.14,.18),
  two(s=>ball([s*.65,.82,.08],.13)),two(s=>ball([s*.44,.3,.08],.1)),two(s=>ball([s*.44,1.34,.08],.1)));
 L.push(P(frame,GOLD,{m:.85,r:.28,cs:.8}),P(ball([0,1.61,.2],.085),EYE,{r:.12,cl:1,cs:.6}));
 // the glass, with the face in it
 const glass=disc(.56,.7,-.0,.13);
 const eyeAt=s=>Xf(In(0,El([0,0,0],[.15,.105,.06]),half([0,.035,0],[-s*.45,-1,0])),[s*.22,.98,.13]);
 const grin=where((x,y,z)=>{const q=y-(.52+x*x*1.5);return Math.max(Math.abs(q)-.105+x*x*.4,Math.abs(x)-.37,-z)});
 L.push(...cut(glass,[
   [where((x,y,z)=>{const u=x*1.4+y-1.62;return Math.max(Math.min(Math.abs(u)-.07,Math.abs(u+.19)-.028),-z)}),SHINE,.006,{r:.1,nl:1,e:0}],
   [where((x,y,z)=>Math.max(y-.72+.5*x,-z)),GLASS2,.004,{r:.12,cl:1,nl:1}],
   [grin,FACE,.012,{r:.3,nl:1,cs:.6}]],GLASS,{r:.1,cl:1,m:.4,cs:.7}));
 for(const s of[-1,1])L.push(P(eyeAt(s),FACE,{r:.3,nl:1,cs:.5}),P(ball([s*.21,.955,.17],.04),EYE,{e:1,nl:1,cs:.4}));
 L.push(P(U(0,[-.25,-.125,0,.125,.25].map((x,i)=>Cp([x,.615+x*x*1.4,.145],[x*1.02,.52+x*x*1.5+(i%2)*.02,.15],.038,.008))),TOOTH,{r:.2,cl:1,nl:1,cs:.45}),
  P(U(0,[-.19,-.06,.07,.2].map(x=>Cp([x,.43+x*x*1.4,.145],[x,.505+x*x*1.4,.15],.03,.006))),TOOTH,{r:.2,cl:1,nl:1,cs:.45}));
 // the crack, from where something hit it
 const ray=pts=>Tu(0,pts.map(([x,y])=>[x,y,.133]),pts.map((_,i)=>.022*(1-.7*i/(pts.length-1))));
 L.push(P(U(0,ray([[.26,1.22],[.14,1.08],[.18,.96],[.02,.8],[-.03,.7]]),ray([[.26,1.22],[.42,1.14],[.53,.98]]),ray([[.26,1.22],[.2,1.38],[.23,1.49]]),ray([[.26,1.22],[.04,1.3],[-.18,1.28],[-.34,1.38]]),ball([.26,1.22,.125],.045)),DARK,{r:.5,nl:1,cs:.5}));
 // the back is plain board, with a lot number tag on a string
 L.push(P(disc(.57,.71,-.04,.02),WOOD,{r:.8,cf:(x,y,z)=>Math.abs(((x*3.3)%1+1)%1-.5)>.42?'#54301a':WOOD}),
  P(tube([[.6,.5,.0],[.72,.28,-.02],[.74,.1,-.02]],[.022,.022,.022],0),'#d8cfb8',{r:.9,nl:1,cs:.6}),P(Xf(Bx([0,0,0],[.12,.17,.025],.02),[.74,-.06,-.02],[0,0,.2]),'#f4e6c0',{r:.8,cs:.7}),P(ball([.75,-.04,.005],.045),TIE,{r:.5,cs:.6}));
 return L;
}
function body(){
 const H=U(.2,El([0,.14,0],[.34,.28,.27]),El([0,.44,.02],[.3,.34,.24]),El([0,.86,.02],[.56,.4,.34]),two(s=>ball([s*.55,1.04,-.02],.22)),Cp([0,1.1,0],[0,1.3,.06],.2,.15));
 const vee=(x,y)=>Math.abs(x)-Math.max(0,y-.62)*.42;
 const L=cut(H,[
  [where((x,y,z)=>Math.max(y-.24,-1-y)),DARK,.012,{r:.8}],
  [where((x,y,z)=>Math.max(vee(x,y),-z,.6-y)),SHIRT,-.008,{r:.7,nl:1}],
  [where((x,y,z)=>Math.max(Math.abs(vee(x,y)-.06)-.055,-z+.05,.62-y)),COAT2,.03,{r:.5,cl:.5,cs:.7}],
  [where((x,y,z)=>Math.max(Math.abs(y-.24)-.055)),GOLD2,.04,{m:.8,r:.3,cs:.7}]],COAT,{r:.55,cl:.35});
 // tails
 const tails=In(.012,Su(0,El([0,.18,-.06],[.44,.75,.33]),El([0,.18,-.04],[.37,.9,.27])),where((x,y,z)=>Math.max(y-.22,-.5+Math.abs(Math.abs(x)-.2)*1.6-y,z+.04,.035-Math.abs(x))));
 L.push(P(tails,COAT,{r:.55,cl:.35,cs:.8}));
 // a bow tie, buttons
 const ty=1.07,tz=front(H,0,ty)+.045;
 L.push(P(U(.02,two(s=>Cp([0,ty,tz],[s*.17,ty,tz-.02],.025,.085)),ball([0,ty,tz+.02],.05)),TIE,{r:.35,cl:.5,cs:.55}),
  P(U(0,[.4,.54].map(y=>ball([0,y,front(H,0,y)+.015],.042))),GOLD,{m:.8,r:.3,cs:.5}));
 // glass growing out of the shoulders
 for(const s of[-1,1])L.push(glassy([s*.52,1.04,-.04],[s*1.06,1.98,-.14],.2),glassy([s*.6,1.0,.0],[s*1.34,1.36,.02],.15),glassy([s*.36,1.1,-.18],[s*.62,1.72,-.5],.13));
 // the pane on its back
 const bz=back(H,0,.84)-.015,rim=To([0,.84,bz],[0,.1,1],.25,.055);
 L.push(P(In(.01,ball([0,.84,bz+.1],.26),half([0,0,bz+.01],[0,0,1])),'#ff5ab8',{e:1,cf:(x,y,z)=>Math.hypot(x+.02,y-.86)<.09?'#ffd0ec':'#ff3ea8',cs:.7}),P(rim,GOLD,{m:.85,r:.3,cs:.7}),
  P(U(0,[[[-.2,.98],[-.04,.86],[.02,.72],[.14,.64]],[[-.04,.86],[.14,.9],[.22,.98]]].map(p=>Tu(0,p.map(([x,y])=>[x,y,bz-.166+Math.hypot(x,y-.84)**2*1.6]),.018))),DARK,{r:.5,nl:1,cs:.5}),
  glassy([.14,.98,bz+.05],[.42,1.34,bz-.22],.08),glassy([-.18,.7,bz+.05],[-.46,.46,bz-.16],.07));
 return L;
}
// a long thin sleeve, a white cuff, and splinters where the fingers were
function arm(){
 const l=U(.06,ball([0,0,0],.17),Tu(.06,[[0,0,0],[0,-.55,-.08],[0,-1.06,.1]],[.15,.11,.13]));
 const L=cut(l,[[slab(-1.04,-.9),SHIRT,.035,{r:.7,cs:.75}]],COAT,{r:.55,cl:.35});
 L.push(P(El([0,-1.14,.14],[.14,.13,.12]),COAT2,{r:.4,cl:.5}));
 const F=[[[-.07,-1.16,.15],[-.34,-1.58,.34],.075],[[-.02,-1.2,.17],[-.07,-1.82,.42],.085],[[.05,-1.2,.16],[.16,-1.74,.38],.08],[[.09,-1.14,.15],[.4,-1.42,.3],.07],[[0,-1.1,.2],[.02,-1.3,.62],.06]];
 return[...L,...F.map(([a,b,w])=>glassy(a,b,w,w*.55))];
}
function leg(){
 const l=Tu(.06,[[0,0,0],[0,-.44,.07],[0,-.82,0]],[.17,.11,.1]);
 const shoe=In(.012,U(.07,El([0,-.86,.1],[.125,.1,.22]),Cp([0,-.88,.2],[0,-.86,.48],.09,.022),ball([0,-.82,-.01],.11)),Pl([0,-1,0],.95));
 return[...cut(l,[[slab(-.8,-.68),SHIRT,.028,{r:.7,cs:.75}]],COAT,{r:.55,cl:.35}),...cut(shoe,[[slab(-.885,-.82),SHIRT,.01,{r:.6,nl:1,cs:.7}]],DARK,{r:.15,cl:1})];
}
ZADD('mirror',{head:[head,.022,2450,.026],body:[body,.024,2250,.026],arm:[arm,.022,520,.022],leg:[leg,.024,240,.022]});
})();
