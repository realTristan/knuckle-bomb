// The Magnet: a horseshoe magnet taller than its head stands out of its back. A colander to keep its brains in, braces,
// and everything made of metal within a street has stuck to it
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const SKIN='#9fae8a',SKIN2='#7c8a70',FUR='#5c3626',RED='#e8323c',TIP='#dfe6f2',STEEL='#aab4c8',STEEL2='#77829a',BRASS='#c9a24a',COPPER='#e0782a',BLUE='#4f8fbf',OVERALL='#6b5d52',SHIRT='#c9b458',DARK='#1c0f26',TOOTH='#fff1c9',PAN='#3a3358';
const metal={r:.3,m:.85};

function head(){
 const skull=U(.18,El([0,.6,-.04],[.54,.52,.48]),El([0,.34,.1],[.48,.32,.4]));
 const solid=Su(.04,U(.08,skull,El([0,.28,.4],[.33,.2,.25]),ball([0,.44,.6],.09),two(s=>Tu(.05,[[s*.44,.72,.3],[s*.22,.76,.47],[s*.07,.7,.53]],.07))),two(s=>ball([s*.22,.56,.57],.15)),El([0,.18,.64],[.26,.1,.18]));
 const L=cut(solid,[[where((x,y,z)=>Math.max(.14-z,Math.min(Math.hypot(Math.abs(x)-.22,y-.56)-.25,(Math.hypot(x/.42,(y-.27)/.25)-1)*.25))),SKIN,.01,{r:.7,nl:1}]],FUR,{r:.85});
 L.push(hole(L.slice(),solid,U(0,two(s=>oval(s*0.22,0.56,0.14,0.14,0.3))),DARK));
 L.push(...eye(-.22,.56,.45,.135,{lid:.42,low:.3,slant:-.2,skin:SKIN2,px:.4,pupil:.28}),...eye(.22,.56,.45,.135,{lid:.25,low:.3,slant:.2,skin:SKIN2,px:-.4,pupil:.28}));
 // braces across a broad grin
 L.push(hole(L.slice(),solid,oval(0,.18,.235,.085,.3),'#3a1020'),teeth([-.17,-.085,0,.085,.17].map(x=>[x,.205,.585-x*x*1.4,.042,.055]),TOOTH,{cs:.5}),
  P(tube([-.22,-.11,0,.11,.22].map(x=>[x,.205,.635-x*x*1.4]),[.027,.027,.027,.027,.027],0),STEEL,{...metal,cs:.5}),P(U(0,[-.17,-.085,0,.085,.17].map(x=>Bx([x,.205,.635-x*x*1.4],[.03,.032,.032],.008))),STEEL2,{...metal,cs:.5}));
 for(const s of[-1,1]){const c=[s*.62,.52,-.06];L.push(P(Su(.02,Xf(El([0,0,0],[.18,.21,.085]),c,[0,s*.4,0]),ball([s*.64,.52,.04],.1)),SKIN2,{r:.7,cs:.8}))}
 // the colander, jammed on, full of holes, on three little feet that are now on top
 const at=f=>Xf(f,[.02,.86,-.06],[-.12,0,-.09]);
 const bowl=at(In(.01,El([0,0,0],[.62,.52,.58]),Pl([0,-1,0],0)));
 const holes=[[0,.46,0],[.28,.36,.26],[-.3,.36,.24],[.46,.22,.08],[-.46,.2,.1],[0,.3,.44],[.18,.18,.53],[-.24,.17,.52],[.1,.4,-.34],[-.34,.28,-.34],[.42,.24,-.28]];
 L.push(P(bowl,BLUE,{r:.35,cl:.5,cs:.85}),P(at(To([0,.015,0],[0,1,0],.6,.05)),TIP,{...metal,cs:.7}),
  P(U(0,holes.map(([x,y,z])=>{const k=1/Math.hypot(x/.62,y/.52,z/.58);return at(ball([x*k*.985,y*k*.985,z*k*.985],.046))})),DARK,{r:.9,nl:1,cs:.5}),
  P(at(U(0,[0,2.09,4.19].map(a=>Cp([Math.sin(a)*.18,.48,Math.cos(a)*.18],[Math.sin(a)*.24,.66,Math.cos(a)*.24],.06,.075)))),BLUE,{r:.35,cl:.5,cs:.7}));
 // a fork, a spoon and a key that came to it
 L.push(P(U(.015,Cp([-.5,1.08,.08],[-.98,1.38,.12],.055),Cp([-1.02,1.3,.12],[-1.0,1.52,.13],.035),[[-1.0,1.52],[-1.11,1.45],[-.9,1.59]].map(([x,y])=>Cp([x,y,.13],[x-.17,y+.12,.14],.042,.032)),Cp([-.9,1.59,.13],[-1.11,1.45,.13],.035)),STEEL,{...metal,cs:.6}),
  P(U(.03,Cp([.5,.98,.14],[.94,1.08,.22],.038),Xf(El([0,0,0],[.17,.11,.05]),[1.05,1.11,.24],[0,0,.25])),STEEL,{...metal,cs:.65}));
 return L;
}
function jaw(){
 const chin=Su(.02,U(.07,El([0,-.07,.28],[.29,.11,.24]),El([0,.07,.13],[.33,.12,.17])),El([0,.12,.34],[.22,.09,.21]));
 const J=[P(chin,SKIN,{r:.7}),teeth([-.13,-.045,.045,.13].map(x=>[x,.025,.47-x*x*1.6,.04,.045]),TOOTH),
  P(tube([-.18,-.09,0,.09,.18].map(x=>[x,.025,.52-x*x*1.6]),[.018,.018,.018,.018,.018],0),STEEL,{...metal,cs:.5})];
 J.push(hole(J.filter(q=>q.c==J[0].c).slice(0,1),chin,topOval(0.33,0.19,0.17,0),'#3a1020'));
 return J;
}
function body(){
 const T=U(.18,El([0,.13,0],[.38,.26,.29]),El([0,.48,.02],[.38,.32,.3]),El([0,.82,0],[.52,.34,.33]),two(s=>ball([s*.43,.92,0],.2)),Cp([0,.96,0],[0,1.1,.08],.22,.18));
 const pants=where((x,y,z)=>Math.min(y-.34,Math.max(Math.abs(x)-.27,y-.74,-z),Math.max(Math.abs(Math.abs(x)-.2)-.055,y-1.3)));
 const L=cut(T,[[pants,OVERALL,.022,{r:.9}],[slab(.3,.38),'#3a3048',.038,{r:.7,cs:.7}]],SHIRT,{r:.8});
 L.push(P(U(0,two(s=>ball([s*.22,.72,front(T,s*.22,.72)+.035],.055))),BRASS,{...metal,cs:.55}));
 // a clock stuck to its chest, and a padlock
 const cz=front(T,-.08,.54)+.05;
 L.push(P(Cy([-.08,.54,cz-.03],[-.08,.54,cz+.07],.19,.03),BRASS,{...metal,cs:.65}),P(Cy([-.08,.54,cz+.05],[-.08,.54,cz+.085],.145,.01),'#f6f2e4',{r:.4,cs:.6}),
  P(U(0,Cp([-.08,.54,cz+.095],[-.08,.65,cz+.095],.018),Cp([-.08,.54,cz+.095],[0,.5,cz+.095],.018)),DARK,{r:.6,nl:1,cs:.45}),P(U(.02,two(s=>ball([-.08+s*.14,.74,cz],.065))),BRASS,{...metal,cs:.6}));
 const pz=front(T,.24,.26)+.07;
 L.push(P(Bx([.28,.18,pz],[.11,.11,.055],.03),BRASS,{...metal,cs:.6}),P(To([.28,.31,pz],[0,0,1],.07,.026),STEEL,{...metal,cs:.5}),P(ball([.28,.17,pz+.055],.028),DARK,{r:.8,nl:1,cs:.45}));
 // the magnet, strapped to its back: red, with bright poles, standing well over its head
 const pts=[[-.86,2.2,-.56],[-.88,1.5,-.58],[-.72,.86,-.6],[-.4,.52,-.6],[0,.42,-.6],[.4,.52,-.6],[.72,.86,-.6],[.88,1.5,-.58],[.86,2.2,-.56]];
 const u=U(.02,Tu(.03,pts,.2));
 L.push(...cut(u,[[where((x,y,z)=>1.86-y),TIP,.014,{...metal,cs:.8}]],RED,{r:.3,cl:.6,cs:.85}));
 L.push(P(U(.02,two(s=>tube([[s*.34,.6,-.52],[s*.38,1.1,-.2],[s*.3,.98,.24],[s*.06,.74,.36]],[.05,.05,.05,.05],0))),'#3a3048',{r:.7,cs:.7}));
 // scrap on the poles: a horse shoe's worth of nails and a tin can
 L.push(P(Cy([-1.06,2.06,-.5],[-1.3,2.38,-.44],.16,.03),STEEL2,{...metal,cs:.7}),P(U(0,[-1.12,-1.22].map((x,i)=>To([x,2.14+i*.13,-.49+i*.03],[-.6,.8,.15],.16,.022))),RED,{r:.5,cs:.6}),
  P(U(0,[[[.9,2.18],[1.06,2.52]],[[.8,2.18],[.74,2.5]],[[1.0,2.0],[1.32,2.16]]].map(([a,b])=>U(0,Cp([...a,-.54],[...b,-.52],.035),Cy([b[0]-(b[0]-a[0])*.08,b[1]-(b[1]-a[1])*.08,-.52],[b[0],b[1],-.52],.09,.02)))),STEEL,{...metal,cs:.55}));
 return L;
}
// rolled sleeves; one fist grips nothing, a frying pan grips it
const limbs=()=>{const l=U(.07,ball([0,0,0],.18),Tu(.07,[[0,0,0],[0,-.52,-.08],[0,-.98,.1]],[.16,.12,.14]));return cut(l,[[slab(-.46,.4),SHIRT,.028,{r:.8}],[slab(-.5,-.4),SHIRT,.05,{r:.8,cs:.75}]],FUR,{r:.85})};
const hand=()=>P(U(.07,El([0,-1.15,.15],[.2,.19,.17]),[-1,0,1].map(i=>tube([[i*.12,-1.22,.18],[i*.15,-1.38,.28],[i*.14,-1.36,.42]],[.085,.078,.065],.03)),tube([[-.15,-1.08,.2],[-.25,-1.17,.3],[-.2,-1.27,.4]],[.085,.075,.062],.03)),SKIN,{r:.7,cs:.85});
function arm(){return[...limbs(),hand(),P(U(0,[[.17,-.66,.02,.3,-.52,.12],[.15,-.8,.06,.32,-.86,.16]].map(([a,b,c,d,e,f])=>U(0,Cp([a,b,c],[d,e,f],.03),ball([d,e,f],.07)))),BRASS,{...metal,cs:.55})]}
function arm2(){
 const pan=Su(.01,Cy([0,-1.42,.62],[0,-1.42,.86],.36,.05,.42),Cy([0,-1.42,.76],[0,-1.42,1],.33,.04));
 return[...limbs(),hand(),P(U(.03,pan,Cp([0,-1.3,.2],[0,-1.4,.64],.065)),PAN,{r:.35,m:.7,cs:.7}),P(U(.02,El([0,-1.44,.768],[.17,.15,.022]),ball([.14,-1.34,.77],.06)),'#f6f2e4',{r:.4,cs:.55,nl:1}),P(ball([-.02,-1.43,.79],.075),'#ffb21c',{r:.2,cl:1,nl:1,cs:.5})];
}
const shin=()=>Tu(.08,[[0,0,0],[0,-.42,.07],[0,-.8,-.01]],[.18,.125,.115]);
function leg(){
 const shoe=In(.012,U(.08,El([0,-.84,.11],[.17,.12,.27]),ball([0,-.82,0],.14)),Pl([0,-1,0],.95));
 return[P(shin(),OVERALL,{r:.9}),...cut(shoe,[[slab(-9,-.89),STEEL2,.025,{...metal,cs:.75}]],'#6b4023',{r:.5,cl:.3})];
}
ZADD('magnet',{head:[head,.029,2250,.026],jaw:[jaw,.022,260,.022],body:[body,.026,1150,.026],arm:[arm,.022,300],arm2:[arm2,.024,380],leg:[leg,.024,190]});
})();
