// Ankle Biter: the top half of a monke, belly on the ground, rowing itself along on its elbows with a stolen sneaker in its teeth
(()=>{
const{two,ball,where,slab,cut,front,torn}=ZK1,A=ZBASE.a;
const FLESH='#8e7cb4',TEAL='#6fae9f',FUR='#5c3626',BONE='#f1e2b8',SHIRT='#ff8a1c',TRIM='#b8481a',JEANS='#3a4a86',BOXER='#f6f2e4',RED='#e0202e',PRINT='#5a2a14',DARK='#1c0f26',BELT='#3b2414';
// lying: the rump at the back and low, the chest up on the elbows
const TRUNK=()=>U(.2,El([0,-.1,-.32],[.33,.24,.34]),El([0,.02,0],[.35,.28,.34]),El([0,.2,.16],[.47,.36,.36]),two(s=>ball([s*.34,.34,.06],.21)),Cp([0,.3,.14],[0,.46,.34],.2,.17));
function body(){
 const T=TRUNK(),back=where((x,y,z)=>-z-.25);
 // the jeans end just below the belt: after that only what trails
 const L=cut(T,[
  [where((x,y,z)=>-.24+.09*Math.abs((x*5+9)%1-.5)-z),SHIRT,.035,{r:.9}],
  [where((x,y,z)=>Math.max(z+.24,-.33-z)),BOXER,.022,{r:.9,cs:.7}],
  [where((x,y,z)=>z+.33),JEANS,.04,{r:.9}],
  [where((x,y,z)=>Math.max(z+.33,-.41-z)),BELT,.058,{r:.6,cs:.7}]],FLESH,{r:.75});
 // somebody stepped on it: a boot print across the back
 const sole=U(.03,El([.24,0,.12],[.14,1,.17]),El([.2,0,-.17],[.1,1,.085]));
 const bars=U(0,[.2,.11,.02,-.18].map(z=>Bx([.22,0,z],[.3,1,.018],0)));
 L.push(P(In(0,Of(T,.052),Su(0,sole,bars),where((x,y,z)=>.1-y)),PRINT,{r:.9,nl:1,cs:.6}));
 // the hearts on its shorts
 L.push(P(In(0,Of(T,.034),U(0,[[-.17,.15],[.08,.24],[.22,.02]].map(([x,y])=>ball([x,y,-.29],.04)))),RED,{r:.8,nl:1,cs:.55}));
 // what is left of the legs: two long flat rags of denim dragging behind, one with a patch on its knee
 const flat=(pts,y,tilt)=>Xf(Poly(pts,.05,.022),[0,y,0],[Math.PI/2+tilt,0,0]);
 const l=flat([[-.34,-.3],[-.06,-.34],[-.1,-.8],[-.06,-1.24],[-.2,-1.08],[-.3,-1.56],[-.38,-1.14],[-.6,-1.34],[-.5,-.82]],-.25,-.1),r=flat([[.05,-.34],[.33,-.3],[.44,-.62],[.6,-1.02],[.45,-.96],[.42,-1.26],[.3,-1.0],[.12,-1.18],[.15,-.72]],-.25,-.09);
 L.push(...cut(U(0,l,r),[[Xf(Bx([0,0,0],[.11,.3,.12],.02),[-.31,-.3,-.82],[0,.35,0]),'#ffc814',.018,{r:.9,cs:.7}]],'#6a96d8',{r:.9,cs:.75}));
 // the belt end, loose
 L.push(P(Tu(.02,[[.28,-.08,-.42],[.46,-.2,-.6],[.52,-.3,-.88]],[.055,.05,.045]),BELT,{r:.6,cs:.8}),P(Bx([.52,-.3,-.93],[.09,.04,.065],.02),'#ffc814',{m:.8,r:.3,cs:.6}));
 return L;
}
// the tail: still there, and pleased with itself. A bandage where somebody trod on it
function tail(){
 const t=Tu(.03,[[0,0,0],[0,.22,-.26],[0,.52,-.34],[0,.82,-.22],[0,.88,.02],[0,.72,.14],[0,.62,.02]],[.11,.095,.085,.08,.075,.07,.062]);
 const wrap=where((x,y,z)=>Math.abs(y-.4+.25*z)-.09);
 return cut(t,[[wrap,'#f6f2e4',.022,{r:.9,cs:.7}]],FUR,{r:.85,cs:.8});
}
// one arm, bent out like a lizard's: shoulder at the origin, the hand flat on the ground .72 below. s: +1 its left
function arm(s){
 const l=U(.07,ball([0,0,0],.18),Tu(.06,[[0,0,0],[s*.36,-.26,-.14],[s*.27,-.55,.3]],[.165,.14,.125]));
 const hx=s*.25,hand=U(.07,El([hx,-.6,.43],[.19,.13,.19]),[-1,0,1].map(i=>Tu(.03,[[hx+i*.09,-.6,.5],[hx+i*.18,-.6,.67],[hx+i*.22,-.67,.77]],[.08,.066,.05])),Tu(.04,[[hx-s*.08,-.6,.42],[hx-s*.26,-.65,.52]],[.08,.052]));
 const up=where((x,y,z)=>(x*s*.75-y*.55-z*.2)-.31);
 const L=cut(l,[[up,SHIRT,.03,{r:.9}],[Su(0,up,where((x,y,z)=>(x*s*.75-y*.55-z*.2)-.22)),TRIM,.048,{r:.9,cs:.7}]],FLESH,{r:.75});
 L.push(P(Su(.02,hand,l),TEAL,{r:.65,cs:.85}),
  P(U(0,[-1,0,1].map(i=>Cp([hx+i*.22,-.665,.78],[hx+i*.24,-.71,.86],.036,.012))),BONE,{r:.4,cs:.55}));
 // a plaster on one, a wrist band on the other
 if(s>0)L.push(P(In(0,Of(l,.03),Xf(Bx([0,0,0],[.075,.2,.2],.02),[s*.34,-.36,-.02],[.6,0,.3])),'#f2c9a0',{r:.9,cs:.6}));
 return L;
}
function head(){
 const tuft=U(.05,[[[-.04,1.06,.1],[-.1,1.3,-.02],[-.2,1.34,-.3]],[[.12,1.08,-.06],[.14,1.28,-.24],[.1,1.28,-.5]],[[-.2,1.0,-.2],[-.38,1.14,-.4],[-.5,1.1,-.62]]].map(([a,b,c])=>Tu(.04,[a,b,c],[.13,.085,.012])));
 return[...ZK1.head(),P(tuft,FUR,{r:.85,cs:.85})];
}
// the sneaker it has just taken off somebody, crossways in its teeth
function shoe(){
 const at=f=>Xf(f,[.05,.1,.83],[.1,.12,-.16]);
 const u=U(.08,El([-.14,0,0],[.2,.12,.13]),El([.16,-.03,0],[.24,.085,.13]),Cp([-.2,0,0],[-.22,.13,0],.105,.1));
 const S=at(In(.01,u,Pl([0,-1,0],.085),Su(.01,u,El([-.22,.22,0],[.075,.09,.07]))));
 return[...cut(S,[[at(where((x,y,z)=>y+.035)),'#f6f2e4',.028,{r:.6,cs:.7}],[at(where((x,y,z)=>Math.max(.24-x,-y-.035))),'#f6f2e4',.014,{r:.5,cs:.7,nl:1}],[at(El([-.22,.15,0],[.09,.09,.085])),DARK,-.016,{r:.9,nl:1,cs:.6}]],RED,{r:.45,cl:.4}),
  P(at(Cp([.05,.075,-.08],[.07,.08,.08],.04)),'#f6f2e4',{r:.7,cs:.6}),
  P(at(Tu(.02,[[.04,.06,.11],[.08,-.1,.19],[.08,-.3,.15]],.038)),'#f6f2e4',{r:.7,cs:.65})];
}
ZADD('crawler',{head:[head,.026,950],body:[body,.028,950],arml:[()=>arm(1),.025,420],armr:[()=>arm(-1),.025,420],tail:[tail,.024,180],shoe:[shoe,.02,360,.022]});
})();
