// The pie clown: a dead monke in greasepaint and a two colour suit, with shoes far too big for him
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const FUR='#5c3626',WHITE='#f6f2e4',YEL='#ffc814',PURPLE='#6a2bc4',RED='#e0202e',TEAL='#12b5a5',ORANGE='#ff6a10',INKY='#241a38',TIN='#b9c2d4',CRUST='#d89a48',CREAM='#fff6da';
const cut=(S,list,base,how)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const front=(f,x,y)=>{let z=1.4;while(z>-.4&&f.d(x,y,z)>0)z-=.005;return z};
const back=(f,x,y)=>{let z=-1.4;while(z<.4&&f.d(x,y,z)>0)z+=.005;return z};

// the ruff: a wavy collar of cloth, with a red hem
const ruff=(y,rx,rz,h,n,wave)=>{const e=El([0,0,0],[rx,h,rz]);return mk((x,Y,z)=>e.d(x,Y-y-Math.sin(Math.atan2(x,z)*n)*wave*Math.min(1,Math.hypot(x/rx,z/rz)),z),[-rx,y-h-wave,-rz,rx,y+h+wave,rz])};
const hem=(rx,rz,k)=>where((x,y,z)=>(k-Math.hypot(x/rx,z/rz))*rx);
// how the chest and the seat are shaped
const TORSO=U(.22,El([0,.2,0],[.56,.38,.45]),El([0,.55,.03],[.47,.4,.39]),El([0,.88,0],[.4,.32,.31]),two(s=>ball([s*.4,.9,0],.17)),Cp([0,.95,.02],[0,1.15,.12],.2,.16));
function body(){
 const half=where((x,y,z)=>x+.015);
 const S=TORSO,dot=(x,y,r=.105,b)=>ball([x,y,b?back(S,x,y):front(S,x,y)],r);
 const dL=U(0,dot(.27,.72),dot(.34,.3),dot(.14,.17,.085),dot(.22,.62,.11,1),dot(.32,.2,.11,1)),dR=U(0,dot(-.3,.55),dot(-.24,.18),dot(-.27,.86,.08),dot(-.24,.76,.11,1),dot(-.28,.32,.12,1));
 const L=cut(S,[[half,PURPLE,.002,{r:.75}],[dL,RED,.022,{r:.6,cs:.6}],[dR,TEAL,.022,{r:.6,cs:.6}]],YEL,{r:.75});
 const rf=ruff(1.08,.6,.52,.075,9,.055);
 L.push(P(Su(0,rf,hem(.6,.52,.88)),WHITE,{r:.7,cs:.7}),P(In(0,Of(rf,.006),hem(.6,.52,.88)),RED,{r:.7,cs:.6}));
 // three fat pompons down the middle
 L.push(P(U(0,[.8,.54,.29].map(y=>ball([0,y,front(S,0,y)+.035],.097))),RED,{r:.9,cs:.7}));
 // the squirting flower
 const fx=.27,fy=.93,fz=front(S,fx,fy)+.035;
 L.push(P(U(.02,[0,1,2,3,4].map(i=>ball([fx+Math.sin(i*1.257)*.08,fy+Math.cos(i*1.257)*.08,fz],.058))),WHITE,{r:.5,cs:.55}),P(ball([fx,fy,fz+.05],.055),TEAL,{r:.2,cl:1,cs:.5}));
 return L;
}
// ---------- head: the bare monke of look A in greasepaint, a big red mouth painted round the teeth
const head=()=>{
 const m=U(.1,El([0,.3,.4],[.5,.22,.3]),El([0,.38,.5],[.24,.15,.22]),El([0,.6,-.04],[.61,.55,.54]),El([0,.37,.08],[.52,.33,.44]));
 const path=[[-.46,.43],[-.4,.28],[-.24,.235],[0,.27],[.24,.235],[.4,.28],[.46,.43]].map(([x,y])=>[x,y,front(m,x,y)+.012]);
 const pts=[];for(let i=0;i<path.length-1;i++)for(let k=0;k<3;k++){const p=path[i].map((v,j)=>v+(path[i+1][j]-v)*k/3);pts.push([p[0],p[1],front(m,p[0],p[1])+.012])}pts.push(path[path.length-1]);
 const smile=Tu(.02,pts,pts.map((_,i)=>.022+.04*Math.sin(i/(pts.length-1)*3.14)));
 return[...ZPAINT(ZBASE.a.bare(),{'#6fae9f':WHITE,'#8e7cb4':'#d9d2ea'}),P(smile,RED,{r:.4,cl:.6,cs:.55}),
  // a blue tear drop under the good eye
  P(U(.02,ball([-.4,.34,front(m,-.4,.34)],.05),Cp([-.4,.35,front(m,-.4,.35)],[-.39,.45,front(m,-.39,.45)-.005],.03,.004)),'#1f6fe0',{r:.4,cs:.45,nl:1})];
};
const jaw=()=>ZPAINT(ZBASE.a.jaw(),{'#6fae9f':WHITE});
// two shocks of orange hair over the ears, and a hat several sizes too small
const hair=()=>{
 const tuft=s=>U(.07,[[[.4,.78,-.1],[.74,1.06,-.08],[.86,1.38,-.06]],[[.44,.74,-.1],[.86,.88,-.08],[1.22,1.0,-.1]],[[.44,.7,-.12],[.9,.66,-.12],[1.18,.56,-.08]],[[.4,.76,-.2],[.66,.94,-.46],[.9,1.08,-.6]]].map(q=>Tu(.04,q.map(([x,y,z])=>[x*s,y,z]),[.17,.14,.015])),El([s*.54,.79,-.12],[.17,.2,.2]));
 const at=f=>Xf(f,[.12,1.09,.02],[.05,0,-.28]),cone=at(Cy([0,0,0],[0,.46,0],.23,.02,.025));
 return[P(U(0,two(tuft)),ORANGE,{r:.7,cs:.9}),
  P(Su(0,cone,at(where((x,y,z)=>Math.abs(y-.17)-.05))),TEAL,{r:.4,cl:.4,cs:.6}),P(In(0,Of(cone,.008),at(where((x,y,z)=>Math.abs(y-.17)-.05))),YEL,{r:.4,cs:.55}),
  P(at(ball([0,.5,0],.09)),RED,{r:.9,cs:.6}),P(at(To([0,.015,0],[0,1,0],.23,.035)),WHITE,{r:.7,cs:.6})];
};
const nose=()=>[P(El([0,0,0],[.15,.14,.14]),RED,{r:.12,cl:1}),P(ball([-.05,.055,.112],.035),WHITE,{e:1,nl:1,cs:.4})];
// ---------- arms: a baggy sleeve, a ruffle at the wrist and a white glove. s: which side's colours
const glove=()=>{const palm=U(.09,El([0,-1.16,.15],[.21,.2,.17]),[-1,0,1].map(i=>Tu(.04,[[i*.13,-1.22,.2],[i*.17,-1.4,.27],[i*.16,-1.43,.42]],[.09,.088,.08])),Tu(.05,[[-.14,-1.08,.2],[-.26,-1.18,.3],[-.21,-1.27,.41]],[.092,.08,.07]));return P(palm,WHITE,{r:.5,cs:.8})};
const arm=(col,dc)=>()=>{
 const S=U(.1,ball([0,0,0],.18),Tu(.08,[[0,0,0],[0,-.5,-.07],[0,-.9,.06]],[.14,.15,.21]));
 const cuff=Xf(ruff(0,.27,.27,.07,8,.045),[0,-.96,.09],[-.38,0,0]);
 return[...cut(S,[[U(0,ball([.17,-.36,.06],.1),ball([-.14,-.66,.06],.09),ball([.05,-.6,-.22],.1)),dc,.02,{r:.6,cs:.6}]],col,{r:.75}),
  P(cuff,WHITE,{r:.7,cs:.65}),glove()];
};
// ---------- legs: balloon trousers over shoes like canoes. s: which foot, toes turned out
const leg=(s,col,dc)=>()=>{
 const S=Tu(.09,[[0,.02,0],[0,-.34,.05],[0,-.56,.04],[0,-.7,0]],[.19,.25,.2,.1]);
 const at=f=>Xf(f,[0,0,0],[0,s*.3,0]);
 const shoe=In(.012,at(U(.13,El([0,-.85,.16],[.17,.11,.28]),El([0,-.8,.55],[.23,.17,.25]),Cp([0,-.84,0],[0,-.7,-.01],.12,.1))),Pl([0,-1,0],.935));
 return[...cut(S,[[U(0,ball([s*.23,-.34,.1],.12),ball([-s*.05,-.25,.28],.1)),dc,.02,{r:.6,cs:.6}]],col,{r:.75}),
  P(In(0,Of(S,.035),where((x,y,z)=>Math.abs(y+.66)-.035)),WHITE,{r:.7,cs:.6}),
  ...cut(shoe,[[where((x,y,z)=>y+.882),INKY,.022,{r:.8,cs:.7}],[where((x,y,z)=>Math.max(-.885-y,-at(Pl([0,0,-1],-.5)).d(x,y,z))),WHITE,.012,{r:.35,cl:.4,cs:.7}]],RED,{r:.2,cl:.8}),
  // the laces, tied in a great big bow
  P(at(U(.015,two(k=>Tu(.01,[[0,-.72,.24],[k*.13,-.66,.3],[k*.17,-.73,.33],[0,-.73,.25]],.028)),ball([0,-.72,.25],.045))),YEL,{r:.6,cs:.5})];
};
// ---------- the pie, its tin flat, the middle of its bottom at the origin
const pie=()=>{
 const tin=Su(.01,Cy([0,0,0],[0,.17,0],.28,.02,.38),Cy([0,.09,0],[0,.4,0],.3,.01,.38));
 return[P(tin,TIN,{r:.25,m:.8,cs:.7}),P(To([0,.18,0],[0,1,0],.34,.085),CRUST,{r:.8,cs:.7}),
  P(U(.06,El([0,.17,0],[.3,.1,.3]),Tu(.04,Array.from({length:13},(_,i)=>{const a=i*.75,r=.21*(1-i/14);return[Math.cos(a)*r,.22+i*.016,Math.sin(a)*r]}),Array.from({length:13},(_,i)=>.085*(1-i/17))),Cp([0,.42,0],[.09,.5,0],.03,.008)),CREAM,{r:.6,cs:.7}),
  P(ball([-.13,.33,.08],.075),RED,{r:.15,cl:1,cs:.6})];
};
ZADD('clown',{head:[head,.02,1100,.024],jaw:[jaw,.022,220,.024],hair:[hair,.024,300,.024],nose:[nose,.018,80,.022],body:[body,.024,1100,.026],
 arm:[arm(YEL,RED),.024,320,.024],armp:[arm(PURPLE,TEAL),.024,320,.024],leg:[leg(1,PURPLE,TEAL),.024,300,.024],legr:[leg(-1,YEL,RED),.024,300,.024],pie:[pie,.018,240,.022]});
})();
