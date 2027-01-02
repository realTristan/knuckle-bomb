// Ironhead: a boiler end for a helmet, brim and all, a car door hung on his front, welder's gauntlets and a
// tyre round its middle
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const IRON='#6d7488',IRON2='#474c60',STEEL='#aab4c8',RUST='#a8582a',PAINT='#2fa38f',PAINT2='#1f6f66',GLASS='#cdefff',RUBBER='#2a2438',LEATHER='#8a5a30',LEATHER2='#5a3418',SKIN='#8e9f7c',TROUSER='#4a4456',COPPER='#e0782a',YEL='#ffd21f',RED='#e8323c',DARK='#140c24',TOOTH='#fff1c9';

function head(){
 // the face under the iron: a brow like a shelf, a broken nose, a jaw like a brick
 const form=U(.07,U(.16,El([0,.62,-.04],[.52,.5,.46]),El([0,.3,.1],[.54,.34,.4]),El([0,.14,.28],[.4,.2,.3])),
  two(s=>tube([[s*.48,.72,.34],[s*.27,.75,.52],[s*.07,.66,.55]],[.07,.11,.085],.04)),tube([[0,.62,.5],[.035,.5,.62],[-.01,.4,.6]],[.07,.105,.09],.04));
 const socket=two(s=>El([s*.23,.56,.56],[.15,.11,.16]));
 const mouth=mk((x,y,z)=>{const q=y-(.23-x*x*.5+x*.12);return Math.max((Math.hypot(x/.3,q/.085)-1)*.085,.25-z)},[-.34,.0,.25,.34,.4,.9]);
 const solid=Su(.03,form,socket,mouth);
 const L=cut(solid,[[where((x,y,z)=>Math.max(y-.34-.03*Math.sin(x*21),-z,Math.abs(x)-.6)),'#6f7c66',.006,{r:.9,nl:1}]],SKIN,{r:.7});
 L.push(P(In(.01,Of(form,-.06),mouth),'#3a1020',{r:.7,nl:1}),teeth([[-.15,.255,.5,.05,.05,.12],[-.02,.275,.54,.055,.045,-.03],[.16,.16,.5,.04,.065,.1]],TOOTH,{cs:.5}));
 const lips=Array.from({length:17},(_,i)=>{const a=i/16*6.2832,x=Math.cos(a)*.3,y=.23-x*x*.5+x*.12+Math.sin(a)*.085;return[x,y,front(form,x,y)-.004]});
 L.push(P(Tu(0,lips,.024),'#5f6e58',{r:.7,cs:.55}),hole(L.slice(),solid,U(0,two(s=>oval(s*0.23,0.56,0.145,0.105,0.3))),'#4a5444'));
 L.push(...eye(-.23,.565,.47,.12,{lid:.55,low:.4,slant:-.4,iris:'#c8861c',pupil:.42,skin:'#74846a',px:.1}),...eye(.23,.565,.47,.12,{lid:.75,low:.4,slant:.4,iris:'#c8861c',pupil:.42,skin:'#74846a',px:-.1}));
 L.push(P(U(0,two(s=>tube([[s*.47,.75,0],[s*.28,.76,0],[s*.08,.66,0]].map(([x,y])=>[x,y,front(form,x,y)+.012]),[.024,.038,.026],0))),'#3a2a20',{r:.9,nl:1,cs:.55}));
 // the helmet: a boiler end with a brim as wide as a dustbin, riveted, dented
 const at=f=>Xf(f,[0,.86,-.06],[-.1,0,-.07]);
 const dome=at(In(.02,El([0,0,0],[.66,.72,.64]),Pl([0,-1,0],0)));
 const brim=mk((x,y,z)=>{const r=Math.hypot(x,z),d=-Math.max(0,r-.55)*.36;return Math.max((r-1.04)*.9,Math.abs(y-d)-.065)*.92},[-1.06,-.3,-1.06,1.06,.1,1.06]);
 const helm=Su(.03,U(.05,dome,at(brim)),ball([.5,1.44,.24],.2),ball([-.98,.74,.4],.14));
 L.push(...cut(helm,[[U(0,at(ball([.82,-.1,.5],.17)),at(ball([-.5,.52,.4],.15))),RUST,.008,{r:.7}]],IRON,{r:.55,m:.35}),
  P(In(.01,Of(dome,.03),at(Bx([0,.15,0],[.9,.07,.9],0))),IRON2,{r:.4,m:.6,cs:.75}),
  P(U(0,[-2.4,-1.4,-.5,.5,1.4,2.4].map(a=>at(ball([Math.sin(a)*.68,.16,Math.cos(a)*.66],.055)))),STEEL,{m:.9,r:.25,cs:.55}),
  P(at(U(.02,Cp([0,.66,-.02],[0,.92,-.02],.1,.06),ball([0,.96,-.02],.11))),STEEL,{m:.8,r:.3,cs:.7}));
 // the cheek plates that keep it on, and its strap
 for(const s of[-1,1])L.push(P(Xf(Su(.01,Bx([0,0,0],[.05,.26,.17],.04),ball([0,-.3,.18],.14)),[s*.6,.48,-.02],[0,s*.12,s*.1]),IRON2,{r:.4,m:.6,cs:.75}),P(ball([s*.665,.5,.04],.055),STEEL,{m:.9,r:.25,cs:.55}));
 return L;
}
function jaw(){
 const chin=Su(.02,U(.07,El([0,-.08,.32],[.38,.13,.26]),El([0,.06,.14],[.42,.14,.2])),El([0,.12,.36],[.28,.1,.24]));
 const J=[P(chin,SKIN,{r:.7}),
  // an iron plate bolted on where the chin was
  P(In(.01,Of(chin,.03),where((x,y,z)=>Math.max(y+.09,.2-z,Math.abs(x)-.26))),IRON,{r:.4,m:.6,cs:.7}),P(U(0,[-.17,.17].map(x=>ball([x,-.14,.54],.035))),STEEL,{m:.9,r:.25,cs:.45}),
  teeth([[-.14,.05,.53,.045,.07,.12],[.14,.045,.53,.045,.055,-.1]],TOOTH)];
 J.push(hole(J.filter(q=>q.c==J[0].c).slice(0,1),chin,topOval(0.36,0.23,0.19,0.01),'#3a1020'));
 return J;
}
// a barrel of a man, a tyre round him, and the door he holds in front
function body(){
 const T=U(.2,El([0,.18,0],[.46,.3,.34]),El([0,.54,0],[.46,.36,.36]),El([0,.88,0],[.58,.34,.34]),two(s=>ball([s*.46,.94,0],.22)),Cp([0,1,0],[0,1.14,.08],.28,.24));
 const L=cut(T,[[where((x,y,z)=>Math.max(y-.22,-1-y)),TROUSER,.012,{r:.9}],[slab(.2,.3),LEATHER2,.04,{r:.6,cs:.7}]],SKIN,{r:.8});
 L.push(P(Xf(To([0,0,0],[0,1,0],.53,.17),[0,1.0,-.04],[-.08,0,0]),RUBBER,{r:.75}));
 // the door: hung on chains from his shoulders, a grab bar welded on each side for his fists
 const Z=1.0,bow=.14,bend=f=>mk((x,y,z)=>f.d(x,y,z+x*x*bow),[f.b[0],f.b[1],f.b[2]-.2,f.b[3],f.b[4],f.b[5]]);
 const lower=Bx([0,.16,Z],[.62,.44,.07],.07),frame=Su(.02,mk((x,y,z)=>Math.max(y-1.2+Math.max(0,x-.08)*.8,.55-y,Math.abs(x)-.59,Math.abs(z-Z)-.058),[-.6,.5,Z-.08,.6,1.24,Z+.08]),mk((x,y,z)=>Math.max(y-1.07+Math.max(0,x-.08)*.8,.69-y,Math.abs(x)-.47),[-.5,.66,.6,.5,1.1,1.3]));
 const low=f=>Xf(f,[0,-.16,0]);
 const door=low(bend(U(.03,lower,frame)));
 L.push(...cut(door,[[where((x,y,z)=>Math.abs(y-.18)-.035),STEEL,.014,{m:.8,r:.25,cs:.65}],[oval(.28,-.2,.23,.15,.6),RUST,.006,{r:.9,nl:1}],[oval(-.42,.3,.1,.13,.6),RUST,.006,{r:.9,nl:1}]],PAINT,{r:.35,cl:.6,cs:.85}));
 const zf=x=>Z+.07-x*x*bow,from=L.length;
 const onDoor=(...p)=>L.push(...p.map(q=>({...q,f:low(q.f)})));
 onDoor(P(Bx([.38,.18,zf(.38)+.02],[.13,.038,.035],.025),STEEL,{m:.9,r:.25,cs:.55}),
  P(In(.01,mk((x,y,z)=>Math.max(Math.abs(z+x*x*bow-Z)-.022,-.53-x,.66-y,y-.96+x*1.1+.09*Math.abs(((x*5)%1+1)%1-.5)*2),[-.55,.64,Z-.16,.1,1.14,Z+.05]),Bx([-.22,.86,Z],[.28,.24,.3],0)),GLASS,{r:.08,cl:1,cs:.6}),
  P(Xf(Bx([0,0,0],[.2,.08,.02],.015),[-.24,.0,zf(.24)+.012],[0,.12,-.08]),YEL,{r:.6,cs:.6}),P(U(0,[-.36,-.24,-.12].map((x,i)=>ball([x,.0+(x+.24)*-.08,zf(x)+.034],.033-i%2*.008))),RED,{r:.6,nl:1,cs:.5}),
  P(U(0,[[.1,.08],[.22,.15],[-.02,.2]].map(([x,y])=>ball([x,y,zf(x)],.036))),DARK,{r:.6,nl:1,cs:.5}));
 L.push(P(U(0,two(s=>tube([[s*.56,.72,Z-.08],[s*.86,.68,1.09],[s*.86,.4,1.09],[s*.56,.36,Z-.08]],[.05,.055,.055,.05],0))),IRON2,{r:.4,m:.6,cs:.7}),
  P(U(0,two(s=>U(0,Array.from({length:7},(_,i)=>{const a=[s*.53,.98,Z-.08],b=[s*.66,1.22,.14],k=i/6;return To([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k+Math.sin(k*3.14)*.06,a[2]+(b[2]-a[2])*k],i%2?[1,0,0]:[0,1,0],.07,.026)})))),STEEL,{m:.8,r:.35,cs:.5}));
 return L;
}
// welder's gauntlets with long flared cuffs, over bare arms with an iron band
function arm(){
 const l=U(.08,ball([0,0,0],.2),Tu(.07,[[0,0,0],[0,-.5,-.08],[0,-.98,.1]],[.18,.15,.15]));
 const cuff=Cp([0,-.72,-.01],[0,-1.06,.11],.23,.14);
 const hand=U(.07,El([0,-1.17,.16],[.2,.18,.17]),[-1,0,1].map(i=>tube([[i*.12,-1.23,.2],[i*.14,-1.36,.3],[i*.12,-1.3,.43]],[.09,.082,.07],.03)),tube([[-.15,-1.08,.2],[-.24,-1.15,.33],[-.14,-1.2,.44]],[.09,.08,.065],.03));
 return[...cut(l,[[slab(-.4,-.28),IRON,.04,{r:.4,m:.6,cs:.75}]],SKIN,{r:.8}),...cut(U(.05,cuff,hand),[[slab(-.86,-.76),LEATHER2,.025,{r:.8,cs:.7}]],LEATHER,{r:.75,cs:.85})];
}
const shin=()=>Tu(.08,[[0,0,0],[0,-.42,.05],[0,-.8,-.01]],[.19,.15,.14]);
function leg(){
 const boot=In(.015,U(.08,El([0,-.83,.11],[.19,.14,.27]),ball([0,-.83,.26],.155),Cp([0,-.6,0],[0,-.8,0],.19,.18)),Pl([0,-1,0],.95));
 return[P(shin(),TROUSER,{r:.9}),...cut(boot,[[slab(-9,-.88),DARK,.028,{r:.8,cs:.75}],[where((x,y,z)=>Math.max(.24-z,-.88-y)),STEEL,.015,{m:.8,r:.3,cs:.65,nl:1}],[slab(-.66,-.58),IRON2,.03,{m:.6,r:.4,cs:.7}]],IRON,{r:.45,m:.55})];
}
ZADD('tin',{head:[head,.022,1450,.026],jaw:[jaw,.022,260,.022],body:[body,.026,1300,.026],arm:[arm,.022,340],leg:[leg,.022,200]});
})();
