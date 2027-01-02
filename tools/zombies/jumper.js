// Roof Rat: a hunched thief in a violet hood with rat ears, long sprung legs, claws, a bare tail, and a TV aerial it took
// off a roof with its back. bent: the same legs folded, for squatting and crouching
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),any=[-9,-9,-9,9,9,9],F=(d,b=any)=>mk(d,b);
const HOOD='#6a34b0',HOOD2='#44207a',PINK='#f08aa6',PINK2='#c9607e',SKIN='#6fae9f',FUR='#5c3626',WHITE='#f6f2e4',TOOTH='#fff3cc',DARK='#1c0f26',INKC='#241a38',
 CLAW='#fff0c0',JEAN='#3f5f8a',STEEL='#b7c0d4',RED='#e0303f',SHOE='#ffc814';
const zig=(x,z,n=7,d=.09)=>(Math.abs(((Math.atan2(x,z)*n/6.2832)%1+1)%1-.5)*2-.5)*d;
const front=(f,x,y)=>{let z=1.5;while(z>-.4&&f.d(x,y,z)>0)z-=.005;return z};
// ---------- head: a face deep in a hood with two rat ears
const earAt=(f,s)=>Xf(f,[s*.62,1.24,-.06],[-.06,s*.18,-s*.6]);
function head(){
 const shell=U(.16,El([0,.64,-.08],[.69,.66,.62]),El([0,.34,.06],[.6,.34,.46]),Cp([0,.9,-.3],[0,.9,-.68],.28,.07));
 const hole=U(.1,El([0,.52,.62],[.47,.46,.44]),El([0,.2,.56],[.45,.36,.44]));
 const hood=Su(.03,shell,hole);
 const leaf=(w,h,d,z)=>U(.14,El([0,-.05,z],[w,h*.72,d]),Cp([0,0,z],[0,h,z],w*.55,.045)),nick=ball([.25,.16,0],.11);
 const ears=two(s=>{const f=Su(.02,leaf(.26,.46,.1,0),leaf(.16,.33,.07,.11),s>0?nick:[]);return P(earAt(f,s),HOOD,{r:.8})}),
  insides=two(s=>P(earAt(Su(.01,leaf(.17,.34,.045,.035),s>0?Of(nick,.02):[]),s),PINK,{r:.6,nl:1}));
 const lip=U(0,Tu(0,Array.from({length:25},(_,i)=>{const a=i/24*6.2832,x=Math.cos(a)*.475,y=.44+Math.sin(a)*(Math.sin(a)>0?.52:.44);return[x,y,front(shell,x,y)-.01]}),.05));
 return[P(hood,HOOD,{r:.85}),P(lip,HOOD2,{r:.8,cs:.6}),...ears,...insides,
  // the face: sockets, lids, brows and a sly mouth, with a pink nose and two buck teeth
  ...ZBASE.rider.place(ZBASE.rider.face({bw:1.7,ears:false,snout:true,teeth:false,fur:SKIN,mouth:'smirk',brows:['heavy','angry'],iris:'#e8a81c',eyes:[.17,.135],lids:[.1,.22],
   extra:h=>{const F0=ZBASE.rider.front,z=F0(h,0,.15);return[P(El([0,.4,F0(h,0,.4)+.03],[.12,.095,.1]),PINK,{r:.3,cl:.7,cs:.6}),
    P(U(0,two(s=>Bx([s*.07,.09,z-.01],[.062,.085,.035],.026))),TOOTH,{r:.2,cl:.9,cs:.5,lk:1})]}}),[0,.04,.11],[0,0,0],.72)];
}
// ---------- body: a thin hunched hoodie, torn at the hem
const T0=()=>U(.17,El([0,.14,0],[.33,.23,.26]),El([0,.48,0],[.31,.3,.27]),El([0,.78,-.08],[.46,.34,.38]),two(s=>ball([s*.34,.86,0],.18)),Cp([0,.9,0],[0,1.06,.08],.2,.17));
function body(){
 const T=T0(),hoodie=Su(.01,Of(T,.03),F((x,y,z)=>y-.22-zig(x,z,8,.1))),pocket=In(.01,Of(T,.065),Xf(Poly([[-.24,.28],[.24,.28],[.15,.54],[-.15,.54]],.6,.04),[0,0,.5]),F((x,y,z)=>.05-z));
 const rod=Tu(.01,[[.14,.7,-.34],[.58,1.18,-.78],[1.0,1.86,-.92]],.048),bar=(y,w)=>{const k=(y-1.18)/.68,x=.58+.42*k,z=-.78-.14*k;return Cp([x-w,y+w*.28,z],[x+w,y-w*.28,z],.038)};
 return[P(Su(.02,T,F((x,y,z)=>y-.3)),JEAN,{r:.9}),P(In(.01,Of(T,.028),F((x,y,z)=>Math.abs(y-.22)-.045)),'#3b2414',{r:.6,cs:.7}),
  P(hoodie,HOOD,{r:.85}),P(pocket,HOOD2,{r:.85,cs:.8}),
  // the hood's collar
  P(Xf(To([0,0,0],[0,1,0],.25,.09),[0,1.03,.04],[.24,0,0]),HOOD2,{r:.9,cs:.8}),
  // patches: a red square on the ribs with stitches
  P(In(.008,Of(hoodie,.022),Xf(Bx([0,0,0],[.11,.11,.6],.02),[-.18,.72,.3],[0,0,.3])),RED,{r:.8,cs:.6}),
  P(U(.012,rod,bar(1.4,.27),bar(1.6,.22),bar(1.8,.17)),STEEL,{r:.25,m:.8,cs:.6}),P(ball([1.02,1.9,-.925],.078),RED,{r:.3,cl:.6,cs:.6}),
  P(Tu(.02,[[-.08,.24,-.24],[-.2,.1,-.38],[-.3,.2,-.34]],.03),INKC,{r:.6,cs:.6})];
}
// ---------- the tail: bare and pink, up in a curl. Joint at its root
function tail(){
 const p=[[0,0,0],[0,-.22,-.42],[.05,-.22,-.82],[.14,.06,-1.14],[.2,.48,-1.2],[.14,.8,-1.0],[.04,.76,-.78],[.08,.56,-.76]],r=[.12,.105,.092,.08,.07,.06,.05,.04];
 return[P(Tu(.04,p,r),PINK2,{r:.5})];
}
// ---------- arms: a sleeve to the elbow, a thin furry forearm, a paw with three long hooks
function arm(){
 const up=U(.07,ball([0,0,0],.17),Tu(.05,[[0,0,0],[0,-.48,-.12]],[.15,.12])),sleeve=Su(.012,up,F((x,y,z)=>y+.46-zig(x,z+.1,5,.1)));
 const fore=Tu(.05,[[0,-.38,-.09],[0,-.7,-.05],[0,-.96,.1]],[.08,.075,.095]);
 const paw=U(.07,El([0,-1.05,.15],[.17,.14,.15]),[-1,0,1].map(i=>ball([i*.115,-1.13,.22],.08)),ball([-.16,-1.01,.19],.075));
 const claws=[-1,0,1].map(i=>Tu(.01,[[i*.115,-1.14,.24],[i*.15,-1.33,.33],[i*.16,-1.45,.47],[i*.155,-1.45,.6]],[.062,.048,.03,.008]));
 return[P(sleeve,HOOD,{r:.85}),P(fore,FUR,{r:.85}),P(paw,PINK2,{r:.6}),P(U(0,claws,Tu(0,[[-.18,-1.02,.22],[-.27,-1.12,.34],[-.24,-1.14,.46]],[.05,.032,.008])),CLAW,{r:.25,cl:.7,cs:.6,lk:1})];
}
// ---------- legs like a rat's: knee forward, heel back and high, a long foot. pts: hip, knee, heel, toe
const limbs=(k,h,t,shoe)=>{const a=[0,0,0],thigh=Su(.012,Tu(.08,[a,k],[.19,.14]),F((x,y,z)=>0)),leg=U(.07,Tu(.05,[a,k,h],[.17,.115,.075]),Tu(.03,[h,t],[.075,.085]));
 const shorts=In(.012,Of(U(.08,ball(a,.17),Tu(.05,[a,k],[.17,.115])),.04),F((x,y,z)=>{const u=(x*k[0]+y*k[1]+z*k[2])/(k[0]**2+k[1]**2+k[2]**2);return u-.72-zig(x,y+z,5,.18)}));
 const L=[P(leg,FUR,{r:.85}),P(shorts,JEAN,{r:.9})];
 if(shoe){const s=U(.08,El([t[0],t[1]+.06,t[2]+.06],[.17,.12,.28]),ball([t[0],t[1]+.06,t[2]+.24],.13),Cp(t,h.map((v,i)=>t[i]+(v-t[i])*.35),.12,.115));
  L.push(P(In(.01,s,F((x,y,z)=>t[1]-.02-y)),SHOE,{r:.4,cl:.5}),P(In(.01,Of(s,.022),F((x,y,z)=>y-t[1]+.02)),WHITE,{r:.6,cs:.7}),
   P(Tu(.01,[[t[0]-.04,t[1]+.17,t[2]+.06],[t[0]-.24,t[1]+.08,t[2]+.12],[t[0]-.3,t[1]-.08,t[2]+.24]],.028),WHITE,{r:.7,cs:.5}))}
 else{const foot=U(.05,ball([t[0],t[1]+.02,t[2]],.13),[-1,0,1].map(i=>Tu(.02,[[t[0],t[1],t[2]],[t[0]+i*.13,t[1]-.025,t[2]+.23-Math.abs(i)*.04]],[.08,.062])));
  L.push(P(foot,PINK2,{r:.6}),P(U(0,[-1,0,1].map(i=>Cp([t[0]+i*.135,t[1]-.02,t[2]+.25-Math.abs(i)*.04],[t[0]+i*.15,t[1]-.055,t[2]+.38-Math.abs(i)*.04],.038,.006))),CLAW,{r:.25,cl:.7,cs:.5,lk:1}))}
 return L;
};
const leg=()=>limbs([0,-.3,.3],[0,-.6,-.2],[0,-.87,.1],true),leg2=()=>limbs([0,-.3,.3],[0,-.6,-.2],[0,-.87,.1],false);
const bent=()=>limbs([0,.1,.52],[0,-.26,-.06],[0,-.4,.28],true),bent2=()=>limbs([0,.1,.52],[0,-.26,-.06],[0,-.4,.28],false);
ZADD('jumper',{head:[head,.017,2000],body:[body,.024,800,.024],tail:[tail,.022,180,.024],arm:[arm,.02,340,.022],leg:[leg,.022,260,.022],leg2:[leg2,.021,240,.022],
 bent:[bent,.022,260,.022],bent2:[bent2,.021,240,.022]});
})();
