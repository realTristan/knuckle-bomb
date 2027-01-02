// Big Mouth: an opera singer who never stopped. A head that is nearly all mouth on a thin neck, and two lungs that pleat like
// a bellows bursting out of a tail coat
(()=>{
const{two,ball,where,slab,cut,OVAL,front,torn,through}=ZK1,A=ZBASE.a;
const FUR='#5c3626',FLESH='#8e7cb4',TEAL='#6fae9f',COAT='#33284a',LAPEL='#5a4480',SHIRT='#f6f2e4',RED='#e0202e',PINK='#ff7398',PINK2='#c8386a',BRASS='#e8b030',TOOTH='#fff3cc',
 DARK='#2c0616',MAW='#7a1030',TONGUE='#f0608a',INKY='#241a38',WHITE='#f6f2e4';
// ---------- head: a wide flat skull, a great round upper lip over the dark of the mouth, eyes up on top
const SKULL=()=>U(.15,El([0,.74,-.1],[.47,.38,.42]),El([0,.4,.2],[.68,.27,.55]),two(s=>ball([s*.18,.82,.22],.2)));
function head(){
 const roof=El([0,.13,.34],[.6,.24,.5]),S=Su(.03,SKULL(),roof,two(s=>ball([s*.06,.52,.74],.045)));
 const mask=U(.08,El([0,.38,.5],[.66,.3,.42]),two(s=>ball([s*.19,.82,.32],.22))),L=cut(S,[[mask,TEAL,.012,{r:.6}],[Of(roof,.045),MAW,-.016,{r:.6,nl:1,cs:.7}]],FUR,{r:.85});
 // the lip, painted
 const rim=[];for(let i=0;i<=24;i++){const a=-1.75+i/24*3.5,x=Math.sin(a)*.62,z=.2+Math.cos(a)*.52;rim.push([x,.28-.05*Math.cos(a),z])}
 L.push(P(Tu(.02,rim,.06),'#b02850',{r:.4,cl:.6,cs:.7}));
 // upper teeth: a row of square pegs round the front, one gold
 const peg=(a,h)=>Xf(Bx([0,0,0],[.07,h,.052],.038),[Math.sin(a)*.54,.22-.04*Math.cos(a),.2+Math.cos(a)*.45],[0,a,0]);
 L.push(P(U(0,[[-.9,.08],[-.54,.1],[-.18,.12],[.54,.1],[.9,.07]].map(([a,h])=>peg(a,h))),TOOTH,{r:.2,cl:.9,cs:.75,lk:1}),
  P(peg(.18,.115),BRASS,{m:.8,r:.25,cs:.75,lk:1}));
 // the thing at the back
 L.push(P(U(.06,Tu(.02,[[0,.33,.02],[0,.16,.06]],[.06,.04]),ball([0,.11,.07],.085)),RED,{r:.3,cl:.8,cs:.7}));
 // eyes bulging on top, one wider than the other
 for(const[s,r]of[[-1,.185],[1,.155]]){const c=[s*.22,.9,.31];
  L.push(P(ball(c,r),WHITE,{r:.15,cl:1,cell:.05,lk:1}),P(ball([c[0]-s*.02,c[1]+.01,c[2]+r*.9],r*.34),INKY,{r:.2,cl:1,cell:.03,lk:1,nl:1}),
   P(In(0,ball(c,r+.025),where((x,y,z)=>c[1]+r*(s<0?.55:.35)-y+(x-c[0])*s*.25)),FLESH,{r:.6,cs:.65}))}
 for(const s of[-1,1]){const c=[s*.66,.68,-.14],f=Xf(El([0,0,0],[.22,.24,.09]),c,[0,s*.35,0]);
  L.push(...cut(f,[[Xf(El([0,0,0],[.13,.15,.08]),[s*.67,.68,-.05],[0,s*.35,0]),'#c47a98',-.018,{r:.6,nl:1,cs:.7}]],FUR,{r:.85,cs:.8}))}
 // a singer's curl, oiled
 L.push(P(Tu(.04,[[0,1.08,-.05],[-.02,1.3,.08],[.12,1.4,.22],[.24,1.32,.28],[.18,1.22,.28],[.1,1.27,.28]],[.15,.1,.08,.065,.05,.035]),INKY,{r:.25,cl:.8,cs:.75}));
 return L;
}
// ---------- the jaw: a scoop as wide as its shoulders. Joint at the back of the mouth
const JAW=()=>U(.08,El([0,-.08,.3],[.6,.25,.48]),two(s=>ball([s*.4,0,.06],.14)));
function jaw(){
 const J=JAW(),hollow=El([0,.07,.33],[.49,.24,.4]),S=Su(.035,J,Pl([0,-1,0],-.035),hollow);
 const L=cut(S,[[where((x,y,z)=>y+.17-.12*Math.max(0,z-.2)),FUR,.012,{r:.85}],[In(0,Of(hollow,.04),Pl([0,1,0],.0)),MAW,-.016,{r:.6,nl:1,cs:.7}]],TEAL,{r:.6});
 L.push(P(El([0,-.13,.4],[.17,.07,.31]),TONGUE,{r:.25,cl:1,cs:.75}));
 const peg=(a,h)=>Xf(Bx([0,0,0],[.064,h,.05],.036),[Math.sin(a)*.525,.035+h*.5,.3+Math.cos(a)*.41],[0,a,(a<0?1:-1)*.06]);
 L.push(P(U(0,[[-1.05,.07],[-.6,.085],[-.17,.065],[.28,.09],[.98,.075]].map(([a,h])=>peg(a,h))),TOOTH,{r:.2,cl:.9,cs:.75,lk:1}));
 return L;
}
// ---------- the chest: a tail coat burst open down the front, a pipe of a neck with a bow tie. The lungs are their own part
const TRUNK=()=>U(.18,El([0,.06,0],[.3,.22,.24]),El([0,.32,0],[.25,.26,.21]),El([0,.58,-.02],[.46,.28,.28]),two(s=>ball([s*.38,.66,-.02],.18)));
function body(){
 const T=TRUNK(),open=mk((x,y,z)=>Math.max(Math.abs(x)-(.07+Math.max(0,y-.16)*.46),.02-z,y-.84),[-9,-9,-9,9,9,9]);
 const L=cut(T,[
  [slab(-.3,2),COAT,.035,{r:.8}],
  [Su(0,open,slab(-9,.14)),SHIRT,.046,{r:.9,cs:.8}],
  [Su(0,mk((x,y,z)=>Math.max(Math.abs(Math.abs(x)-(.15+Math.max(0,y-.16)*.46))-.075,.02-z,y-.82,.18-y),[-9,-9,-9,9,9,9])),LAPEL,.06,{r:.6,cs:.75}],
  [slab(-.3,.15),INKY,.052,{r:.8}],
  [slab(.15,.23),RED,.06,{r:.6,cs:.7}]],FLESH,{r:.75});
 // the tails, two long points behind
 L.push(P(U(0,two(s=>Xf(Poly([[s*.03,.12],[s*.34,.1],[s*.42,-.3],[s*.3,-.74],[s*.2,-.44],[s*.08,-.3]],.05,.022),[0,0,-.27],[.16,0,0]))),COAT,{r:.8,cs:.75}));
 // the windpipe: rings of gristle up to the head
 const pipe=U(.015,Cp([0,.76,.02],[0,1.3,.1],.125,.115),[.93,1.04,1.15,1.26].map((y,i)=>To([0,y,.04+i*.022],[0,1,.17],.12,.044)));
 L.push(P(pipe,TEAL,{r:.55,cs:.75}));
 // a collar and a big red bow
 L.push(P(Su(.015,To([0,.81,.03],[0,1,.25],.17,.05),ball([0,.81,.22],.07)),SHIRT,{r:.9,cs:.7}),
  P(U(.015,ball([0,.79,.25],.07),two(s=>Tu(0,[[s*.05,.79,.25],[s*.28,.8,.23]],[.045,.12]))),RED,{r:.5,cl:.4,cs:.7}));
 // three brass buttons
 L.push(P(U(0,[.27,.41].map(y=>ball([.11+y*.18,y,front(T,.11+y*.18,y)+.06],.045))),BRASS,{m:.8,r:.25,cs:.6}));
 // lost property: a thrown rose, still stuck in its shoulder
 L.push(P(Tu(.01,[[.42,.76,-.04],[.62,1.0,-.1],[.78,1.14,-.08]],.032),'#2f8f4a',{r:.7,cs:.7}),
  P(U(.02,ball([.81,1.18,-.08],.1),ball([.76,1.22,-.02],.07),ball([.88,1.21,-.1],.065)),RED,{r:.6,cs:.6}));
 return L;
}
// ---------- the lungs: two pleated bags, drawn about their own middle so they can pump
function lungs(){
 const L=[],folds=s=>[[.25,.14],[.12,.22],[-.02,.25],[-.16,.23],[-.29,.16]].map(([y,r])=>El([s*(.16+r*.75),y,.02],[r*1.05,.083,r*.95]));
 for(const s of[-1,1]){const core=Cp([s*.3,.2,.0],[s*.32,-.24,0],.1,.09),b=U(.028,core,folds(s));
  L.push(...cut(b,[[where((x,y,z)=>Math.min(Math.abs(y-.055),Math.abs(y+.09))-.022),PINK2,.004,{r:.6,nl:1,cs:.7}]],PINK,{r:.35,cl:.7,cs:.8}));
  // wooden boards and brass corners, as on a real bellows
  L.push(P(Xf(Bx([0,0,0],[.15,.045,.16],.04),[s*.29,.335,.02],[0,0,-s*.25]),'#a8642f',{r:.5,cl:.3,cs:.7}),
   P(Xf(Bx([0,0,0],[.15,.045,.16],.04),[s*.3,-.375,.02],[0,0,s*.25]),'#a8642f',{r:.5,cl:.3,cs:.7}))}
 return L;
}
// ---------- both hands at its own throat, drawn with the chest
function choke(){
 const L=[];
 for(const s of[-1,1]){const a=U(.07,ball([s*.48,.68,0],.16),Tu(.06,[[s*.48,.68,0],[s*.82,.46,.2],[s*.4,.82,.6]],[.145,.11,.09]));
  L.push(...cut(a,[[where((x,y,z)=>.5-x*s-z*.25),COAT,.028,{r:.8}]],FLESH,{r:.75}));
  L.push(P(U(.05,El([s*.27,.9,.6],[.15,.15,.12]),[0,1,2].map(i=>Tu(.02,[[s*.28,.8+i*.105,.63],[s*.13,.81+i*.11,.69],[s*.06,.82+i*.11,.62]],[.078,.062,.05]))),TEAL,{r:.65,cs:.8}))}
 return L;
}
const paint={'#1f6fe0':COAT,'#163f8c':SHIRT};
const legs={'#3a3358':COAT,'#d8202e':'#241a38'};
ZADD('screamer',{head:[head,.026,950],jaw:[jaw,.022,600,.026],body:[body,.028,800],lungs:[lungs,.022,560,.024],choke:[choke,.024,500],
 arm:[()=>ZPAINT(A.arm(),paint),.028,320],leg:[()=>ZPAINT(A.leg(),legs),.028,280]});
})();
