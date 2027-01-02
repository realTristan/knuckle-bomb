// Sparky: the electrician who did not switch it off first. Hair blown out into a great star, welding goggles, a car
// battery strapped to his back, jumper clamps for hands
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const SKIN='#8f9ab0',SOOT='#75668a',HAIR='#f4f0ff',HAIR2='#8fe6ff',LENS='#eaffff',STRAP='#6b4023',VEST='#ff8a1f',STRIPE='#e9eef5',SUIT='#33406a',BATT='#3a3358',RED='#e8323c',BLK='#241a38',COPPER='#e0782a',STEEL='#aab4c8',YEL='#ffd21f',DARK='#1c0f26',TOOTH='#fff1c9',PINK='#c2456a';

function head(){
 const skull=U(.17,El([0,.6,-.04],[.5,.5,.46]),El([0,.36,.1],[.46,.32,.38]));
 const solid=Su(.04,U(.08,skull,El([0,.3,.38],[.3,.19,.24]),ball([0,.45,.56],.1)),El([0,.1,.5],[.28,.13,.28]));
 // the soot stops where the goggles sat
 const L=cut(solid,[[El([-.24,.6,.5],[.27,.24,.4]),SKIN,.006,{r:.7,nl:1}],[El([.24,.6,.5],[.27,.24,.4]),SKIN,.006,{r:.7,nl:1}]],SOOT,{r:.9});
 // goggles pushed out in front of wild eyes, heavy lids over and under
 for(const s of[-1,1]){const c=[s*.23,.6,.5];
  L.push(...eye(c[0],c[1],.46,.155,{white:'#f6f2e4',iris:'#2a8fc4',lid:s<0?.28:.62,low:.35,slant:s*.35,pupil:.3,px:s<0?.3:-.25,skin:'#6d6a86'}),P(To([c[0],c[1],.57],[s*.18,0,1],.19,.062),COPPER,{m:.8,r:.3,cs:.6}))}
 // singed brows, one up and one down
 L.push(P(U(.02,tube([[-.46,.92,.44],[-.26,.98,.55],[-.06,.9,.56]],[.03,.085,.035],.02),tube([[.06,.8,.6],[.25,.86,.57],[.47,.84,.44]],[.035,.085,.025],.02)),HAIR,{r:.9,cs:.65}));
 L.push(P(U(.02,Cp([-.06,.6,.58],[.06,.6,.58],.035),two(s=>tube([[s*.43,.6,.48],[s*.52,.62,.2],[s*.52,.66,-.1]],[.06,.06,.06],0))),STRAP,{r:.8,cs:.65}));
 L.push(teeth([-.15,-.05,.05,.15].map((x,i)=>[x,.215-(i%3==0?.01:0),.575-x*x*1.4,.045,.05,[.1,-.06,.08,-.12][i]]),TOOTH));
 // one scorched ear, one with a pencil behind it
 for(const s of[-1,1]){const c=[s*.57,.52,-.05];L.push(P(Su(.02,Xf(El([0,0,0],[.17,.2,.08]),c,[0,s*.4,0]),ball([s*.58,.52,.04],.1)),SKIN,{r:.7,cs:.8}))}
 L.push(P(Cp([.6,.5,-.16],[.72,.78,.28],.045),YEL,{r:.5,cs:.6}),P(Cp([.72,.78,.28],[.76,.87,.4],.045,.008),'#c08a4a',{r:.6,cs:.5}));
 // the hair: every strand standing, blue at the tips
 const rays=[[-1.5,.9,.0],[-1.08,1.28,-.06],[-.6,1.06,.08],[-.22,1.44,-.04],[.18,1.12,.1],[.55,1.38,-.06],[.95,1.0,.04],[1.4,.88,0],[-1.2,.5,-.2],[1.15,.52,-.2]];
 const hair=U(.14,El([0,.94,-.14],[.48,.34,.42]),rays.map(([a,len,z])=>Cp([Math.sin(a)*.3,.68+Math.cos(a)*.3,-.14+z*.5],[Math.sin(a)*(len*.72+.24),.68+Math.cos(a)*(len*.8+.16),-.14+z*2.2],.19,.014)),
  [[0,1.4,-.86],[-.5,1.0,-.8],[.5,1.06,-.76],[0,.66,-.82]].map(b=>Cp([b[0]*.4,.75,-.25],b,.18,.014)));
 L.push(...cut(Su(.02,hair,El([0,.42,.4],[.54,.56,.5])),[[where((x,y,z)=>.98-Math.hypot(x,y-.68,z+.14)),HAIR2,.008,{r:.8}]],HAIR,{r:.8}));
 return L;
}
function jaw(){
 const chin=Su(.02,U(.07,El([0,-.07,.28],[.28,.11,.25]),El([0,.07,.13],[.33,.12,.17])),El([0,.11,.34],[.2,.09,.21]));
 const J=[P(chin,SOOT,{r:.9}),P(tube([[.02,.0,.2],[.04,.02,.44],[.1,-.1,.52]],[.07,.075,.05],.03),PINK,{r:.3,cl:1,cs:.6}),teeth([[-.1,.02,.47,.035,.045,.1],[.08,.015,.47,.04,.035,-.1]],TOOTH)];
 J.push(hole(J.filter(q=>q.c==J[0].c).slice(0,1),chin,topOval(0.33,0.17,0.16,-0.01),'#3a1020'));
 return J;
}
function body(){
 const T=U(.18,El([0,.13,0],[.33,.25,.26]),El([0,.48,.02],[.33,.32,.27]),El([0,.8,.02],[.48,.33,.3]),two(s=>ball([s*.4,.9,0],.18)),Cp([0,.94,.02],[0,1.08,.1],.19,.16));
 const open=(x,y)=>Math.abs(x)-(.1+Math.max(0,y-.5)*.2);
 const L=cut(T,[[where((x,y,z)=>Math.max(Math.min(-open(x,y),z),.24-y,y-1.04)),VEST,.035,{r:.7}],
   [where((x,y,z)=>Math.max(Math.abs(y-.44)-.055,Math.min(-open(x,y),-z))),STRIPE,.05,{r:.3,m:.4,cs:.65}],
   [slab(.18,.28),BLK,.046,{r:.5,cs:.7}]],SUIT,{r:.8});
 L.push(P(Bx([0,.23,front(T,0,.23)+.055],[.09,.065,.03],.02),YEL,{m:.8,r:.3,cs:.55}));
 // tools in the belt
 L.push(P(Cp([.36,.24,.2],[.48,-.06,.28],.055),RED,{r:.4,cs:.65}),P(Cp([.48,-.06,.28],[.53,-.2,.31],.032),STEEL,{m:.8,r:.3,cs:.55}));
 // the battery
 const b=Bx([0,.74,-.5],[.46,.34,.23],.06);
 L.push(...cut(b,[[slab(.94,1.2),RED,.02,{r:.4,cl:.5,cs:.8}]],BATT,{r:.5,cl:.4}),
  P(U(0,two(s=>Cy([s*.3,1.06,-.5],[s*.3,1.26,-.5],.085,.02))),STEEL,{m:.9,r:.25,cs:.65}),
  P(U(0,[Bx([.22,.66,-.74],[.11,.028,.02],.01),Bx([.22,.66,-.74],[.028,.11,.02],.01),Bx([-.22,.66,-.74],[.11,.028,.02],.01)]),YEL,{r:.5,cs:.55}),
  P(U(.02,two(s=>tube([[s*.3,1.02,-.34],[s*.32,1.18,-.04],[s*.28,.96,.24],[s*.22,.5,.25]],[.05,.05,.05,.05],0))),BLK,{r:.7,cs:.7}));
 // thick leads from the posts, over his shoulders and down
 for(const[s,c]of[[-1,BLK],[1,RED]])L.push(P(tube([[s*.3,1.24,-.5],[s*.52,1.44,-.38],[s*.66,1.34,-.06],[s*.56,1.08,.02]],[.055,.055,.055,.055],.02),c,{r:.5,cl:.4,cs:.75}));
 return L;
}
// a bare sooty forearm in coiled flex, and a great clamp with teeth
const clampArm=c=>()=>{
 const l=U(.07,ball([0,0,0],.17),Tu(.07,[[0,0,0],[0,-.5,-.08],[0,-.9,.07]],[.15,.115,.12]));
 const L=cut(l,[[slab(-.32,.4),SUIT,.03,{r:.8}],[where((x,y,z)=>Math.max(Math.abs((((y-Math.atan2(x,z)*.045)/.14)%1+1)%1-.5)-.24,y+.48,-.82-y)),c,.028,{r:.4,cl:.5,cs:.65}]],SOOT,{r:.9});
 const jawHalf=s=>tube([[s*.04,-1.06,.14],[s*.24,-1.26,.22],[s*.23,-1.5,.31],[s*.05,-1.66,.37]],[.105,.1,.08,.042],.03);
 return[...L,P(Cp([0,-.86,.06],[0,-1.08,.14],.14,.13),c,{r:.4,cl:.5,cs:.7}),P(U(0,jawHalf(-1),jawHalf(1)),c,{r:.4,cl:.5,cs:.7}),
  P(spikes([-1,1].flatMap(s=>[[-1.32,.24],[-1.46,.3],[-1.57,.35]].map(([y,z],i)=>[[s*(i==2?.14:.19),y,z],[s*.015,y-.03,z+.005],.036]))),STEEL,{m:.9,r:.25,cs:.5}),
  P(ball([0,-1.08,.25],.07),STEEL,{m:.9,r:.25,cs:.55})];
};
const shin=()=>Tu(.08,[[0,0,0],[0,-.42,.07],[0,-.8,-.01]],[.18,.125,.115]);
function leg(){
 const boot=In(.012,U(.08,El([0,-.84,.1],[.17,.12,.26]),ball([0,-.82,0],.15),Cp([0,-.6,0],[0,-.8,0],.15,.15)),Pl([0,-1,0],.95));
 return[...cut(shin(),[[slab(-.38,-.3),STRIPE,.02,{r:.3,m:.4,cs:.65}]],SUIT,{r:.8}),...cut(boot,[[slab(-9,-.89),BLK,.028,{r:.8,cs:.75}]],YEL,{r:.35,cl:.6})];
}
// one leg burnt off at the knee of the trousers, still smouldering at the edge
function leg2(){
 const boot=In(.012,U(.08,El([0,-.85,.1],[.15,.1,.24]),ball([0,-.84,0],.125)),Pl([0,-1,0],.95));
 return[...cut(shin(),[[where((x,y,z)=>-.36-.07*Math.abs(((Math.atan2(x,z)*1.4)%1+1)%1-.5)*3-y),SUIT,.03,{r:.8}]],SOOT,{r:.9}),P(boot,SOOT,{r:.9})];
}
const zap=()=>[P(U(0,[0,1,2,3,4].map(i=>{const a=i*1.257+.3,c=Math.cos(a),s=Math.sin(a),at=(r,side)=>[c*r-s*side,s*r+c*side,Math.sin(i*2.4)*r*.5];
 return Tu(0,[at(.55,0),at(.75,.14),at(.9,-.08),at(1.15,.05)],[.05,.045,.035,.012])})),'#fff9a8',{e:1,cs:.7})];
ZADD('sparky',{head:[head,.027,1750,.026],jaw:[jaw,.022,260,.022],body:[body,.026,1050,.026],arm:[clampArm(RED),.022,360,.022],arm2:[clampArm(BLK),.022,360,.022],leg:[leg,.022,180,.022],leg2:[leg2,.022,160,.022],zap:[zap,.03,160]});
})();
