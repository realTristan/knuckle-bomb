// The Sleeper: walked off from bed and took it along. A night cap down to his shoulder, a blanket trailing behind, sleeves
// too long for him, one rabbit slipper. Awake, he runs
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const SKIN='#a7b8d0',SKIN2='#7f8fb4',FUR='#5c3626',CAP='#5a4fd6',CAP2='#f1f6ff',PJ='#8cc6ff',PJ2='#4f7fd0',QUILT='#d8455e',QUILT2='#ffb04a',QUILT3='#8f2f55',PINK='#ff9ac0',INKC='#241a38',DARK='#1c0f26',TOOTH='#fff1c9',DROOL='#dff6ff';

function head(){
 const skull=U(.18,El([0,.64,-.05],[.56,.52,.5]),El([0,.38,.1],[.55,.34,.42]),two(s=>ball([s*.3,.3,.28],.2)));
 const muzzle=U(.1,El([0,.3,.42],[.36,.21,.27]),ball([0,.43,.64],.11));
 const solid=Su(.04,U(.09,skull,muzzle),two(s=>ball([s*.23,.55,.62],.165)),El([0,.09,.5],[.26,.12,.28]));
 const mask=where((x,y,z)=>Math.max(.14-z,Math.min(Math.hypot(Math.abs(x)-.23,y-.55)-.27,(Math.hypot(x/.47,(y-.28)/.27)-1)*.27)));
 const L=cut(solid,[[mask,SKIN,.01,{r:.65,nl:1}]],FUR,{r:.85});
 L.push(hole(L.slice(),solid,U(0,two(s=>oval(s*0.23,0.55,0.155,0.155,0.3))),'#4d4a7a'));
 L.push(...eye(-.23,.55,.5,.15,{lid:.92,skin:SKIN2,py:-.35}),...eye(.23,.55,.5,.15,{lid:.75,skin:SKIN2,py:-.3}));
 // bags under them
 L.push(P(U(0,two(s=>tube([[s*.36,.43,.575],[s*.23,.36,.66],[s*.1,.43,.64]],[.018,.03,.018],0))),'#6c5f9a',{r:.7,nl:1,cs:.5}));
 // a long drool and two teeth
 L.push(teeth([[-.06,.2,.665,.045,.05,.08],[.06,.2,.665,.045,.045,-.05]],TOOTH),P(U(.04,tube([[.2,.21,.63],[.23,.12,.66],[.23,.07,.66]],[.035,.02,.03],.02),ball([.23,.05,.66],.055)),DROOL,{r:.08,cl:1,cs:.6}));
 for(const s of[-1,1]){const c=[s*.66,.54,-.06];L.push(...cut(Xf(El([0,0,0],[.2,.22,.085]),c,[0,s*.4,0]),[[Xf(El([0,0,0],[.11,.13,.08]),[s*.68,.54,.02],[0,s*.4,0]),'#c47a98',-.016,{r:.6,nl:1,cs:.6}]],FUR,{r:.85,cs:.8}))}
 // the night cap: a band, a long tail that falls to one side, a bobble
 const dome=El([0,.98,-.08],[.57,.4,.52]),tail=tube([[0,1.12,-.08],[.22,1.52,-.16],[.66,1.62,-.18],[1.02,1.34,-.12],[1.08,.9,-.04],[1.04,.52,0]],[.4,.27,.18,.13,.09,.06],.1);
 const cap=Su(.02,U(.16,dome,tail),where((x,y,z)=>y-.9+z*.2-x*.04));
 L.push(...cut(cap,[[where((x,y,z)=>Math.abs((((y*1.5+x*1.9)/2.42/.48)%1+1)%1-.5)*.48-.11),PJ,.014,{r:.9}]],CAP,{r:.9}),P(In(.01,Of(U(.16,dome,tail),.05),where((x,y,z)=>Math.abs(y-.96+z*.2-x*.04)-.085)),CAP2,{r:.95,cs:.8}),
  P(U(.06,ball([1.04,.4,0],.17),Array.from({length:7},(_,i)=>ball([1.04+Math.sin(i*.9)*.12,.4+Math.cos(i*.9)*.12,0],.085))),CAP2,{r:.95,cs:.7}));
 return L;
}
function jaw(){
 const chin=Su(.02,U(.07,El([0,-.07,.28],[.31,.12,.26]),El([0,.07,.14],[.36,.13,.18])),El([0,.12,.34],[.23,.09,.22]));
 const J=[P(chin,SKIN,{r:.65}),P(El([.02,.02,.33],[.13,.04,.16]),'#c2456a',{r:.3,cl:1,nl:1,cs:.6})];
 J.push(hole(J.filter(q=>q.c==J[0].c).slice(0,1),chin,topOval(0.33,0.2,0.17,0),'#3a1020'));
 return J;
}
function body(){
 const T=U(.18,El([0,.13,0],[.36,.25,.29]),El([0,.45,.06],[.4,.32,.34]),El([0,.79,.02],[.48,.32,.31]),two(s=>ball([s*.4,.88,0],.18)),Cp([0,.94,.02],[0,1.1,.12],.19,.16));
 // a top that no longer meets the bottoms
 const L=cut(T,[[where((x,y,z)=>Math.max(y-.2,-1-y)),PJ,.012,{r:.9}],
   [where((x,y,z)=>Math.max(.38+.06*Math.sin(Math.atan2(x,z)*3)-y,y-1.3)),PJ,.035,{r:.9}],[where((x,y,z)=>Math.max(Math.abs(x+.0)-.06,-z,.4-y)),PJ2,.048,{r:.9,cs:.6}]],SKIN,{r:.7});
 L.push(P(U(0,[.5,.68,.86].map(y=>ball([0,y,front(T,0,y)+.07],.05))),CAP2,{r:.5,cs:.55}),
  P(U(.03,two(s=>Cp([0,.96,front(T,0,.96)+.04],[s*.23,1.1,front(T,s*.23,1.1)+.02],.05,.09))),CAP2,{r:.9,cs:.7}),
  hole(L.slice(),T,oval(.05,.27,.05,.05,.1),DARK),
  P(tube([[-.3,.18,.24],[-.08,.14,.34],[-.04,-.12,.4]],[.035,.035,.03],0),CAP2,{r:.9,cs:.6}));
 // the quilt: round his shoulders, trailing down behind to the floor
 const cape=mk((x,y,z)=>{const k=Math.max(0,Math.min(1,(1.18-y)/2)),w=.52+.42*k+.05*Math.sin(y*6+x*3),zz=-.3-.5*k*k-.06*Math.sin(x*8.5)*k;return Math.max(Math.abs(z-zz-x*x*-.32)-.06,Math.abs(x)-w,y-1.16+x*x*.14,-.86-.1*Math.abs(((x*2.2)%1+1)%1-.5)-y)},[-1.1,-1,-1.2,1.1,1.25,.15]);
 // big square patches sewn on it
 const sq=pick=>where((x,y,z)=>{const u=(x+2.25)/.5,v=(y+2)/.5;return pick(Math.floor(u),Math.floor(v))?(Math.max(Math.abs(u%1-.5),Math.abs(v%1-.5))-.37)*.5:.065});
 L.push(...cut(cape,[[sq((a,b)=>(a+b)%2==0),QUILT2,.016,{r:.9,cs:.9}],[sq((a,b)=>(a+b)%2&&(a*3+b)%4==0),'#5a6fe0',.016,{r:.9,cs:.9}]],QUILT,{r:.9,cs:.9}),
  P(U(.08,tube([[-.54,.98,-.1],[-.46,1.16,-.2],[0,1.16,-.34],[.46,1.16,-.2],[.54,.98,-.1]],[.1,.14,.16,.14,.1],.08),two(s=>tube([[s*.54,.98,-.1],[s*.36,.94,.24],[s*.06,.92,.35]],[.1,.085,.07],.06))),QUILT3,{r:.9,cs:.8}));
 return L;
}
// the sleeve hangs far past his hand, which only just shows
function arm(){
 const l=U(.08,ball([0,0,0],.17),Tu(.08,[[0,0,0],[0,-.52,-.08],[0,-.96,.08]],[.15,.12,.14]),Tu(.06,[[0,-.96,.08],[.02,-1.24,.16],[.06,-1.5,.18]],[.14,.17,.11]));
 const hollow=Su(.02,l,ball([-.02,-1.2,.33],.12));
 return[...cut(hollow,[[slab(-1.04,-.92),PJ2,.03,{r:.9,cs:.75}]],PJ,{r:.9}),
  P(U(.04,ball([-.02,-1.18,.2],.12),[-1,0,1].map(i=>tube([[-.02+i*.06,-1.2,.24],[-.03+i*.1,-1.3,.38],[-.03+i*.11,-1.4,.4]],[.05,.045,.035],.02))),SKIN2,{r:.65,cs:.7})];
}
const shin=()=>Tu(.08,[[0,0,0],[0,-.42,.08],[0,-.8,-.01]],[.18,.13,.125]);
const pjleg=lo=>cut(Su(0,shin(),where((x,y,z)=>y-lo)),[[slab(lo,lo+.1),PJ2,.03,{r:.9,cs:.75}]],PJ,{r:.9});
// a slipper shaped like a rabbit
function leg(){
 const s=In(.015,U(.09,El([0,-.83,.12],[.2,.13,.3]),ball([0,-.83,0],.16)),Pl([0,-1,0],.95));
 return[...pjleg(-.74),P(s,PINK,{r:.95}),P(U(0,two(k=>tube([[k*.07,-.75,.28],[k*.15,-.62,.33],[k*.19,-.52,.28]],[.06,.07,.035],.02))),PINK,{r:.95,cs:.65}),
  P(U(0,two(k=>ball([k*.08,-.79,.405],.032))),DARK,{r:.3,nl:1,cs:.5}),P(ball([0,-.85,.43],.04),'#c2456a',{r:.5,nl:1,cs:.5})];
}
// the other one is still under the bed
function leg2(){
 const foot=In(.012,U(.07,El([0,-.87,.09],[.15,.085,.24]),[-1,0,1].map(i=>ball([i*.1,-.9,.31-Math.abs(i)*.03],.065))),Pl([0,-1,0],.95));
 return[...pjleg(-.56),P(Su(0,shin(),slab(-.56,.6)),SKIN,{r:.7}),P(foot,SKIN,{r:.7})];
}
// closed eyes, for a doze: lids over both, with their lashes
const lids=()=>[P(U(0,two(s=>In(0,ball([s*.23,.55,.5],.182),Bx([s*.23,.55,.72],[.22,.22,.2],0)))),SKIN2,{r:.7,cs:.7}),
 P(U(0,two(s=>tube([[s*.36,.53,.64],[s*.23,.48,.685],[s*.1,.53,.655]],[.026,.026,.026],0))),INKC,{r:.7,nl:1,cs:.55})];
const zees=()=>[P(U(0,Cp([-.17,.17,0],[.17,.17,0],.055),Cp([.17,.17,0],[-.17,-.17,0],.055),Cp([-.17,-.17,0],[.17,-.17,0],.055)),'#dff1ff',{e:1,cs:.7})];
ZADD('sleeper',{head:[head,.027,1700,.026],jaw:[jaw,.027,340,.022],body:[body,.026,1200,.026],arm:[arm,.024,320],leg:[leg,.022,250,.022],leg2:[leg2,.022,190],lids:[lids,.022,160],zees:[zees,.025,80]});
})();
