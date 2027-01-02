// What the crawler, screamer, shield, bomber, torch and mite share when sculpted
const ZK1=(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),all=[-9,-9,-9,9,9,9],where=g=>mk(g,all);
const slab=(lo,hi)=>where((x,y,z)=>Math.max(lo-y,y-hi));
// one surface cut into pieces of different stuff: list of [region, colour, lift, how], a later one wins over an earlier one
// what is under a prouder piece runs on a little way beneath its edge, or slits open there when it is slimmed
const tuck=(q,over)=>(q[2]??.02)>over+.008?Of(q[0],-.05):q[0];
const cut=(S,list,base,how={r:.8})=>[P(Su(0,S,list.map(q=>tuck(q,0))),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>tuck(q,lift)))),c,o))];
const OVAL=(cx,cy,rx,ry,z0=.08)=>where((x,y,z)=>Math.max((Math.hypot((x-cx)/rx,(y-cy)/ry)-1)*Math.min(rx,ry),z0-z));
// where the front (d 1) or the back (d -1) of a shape is
const front=(f,x,y,d=1)=>{let z=1.6*d;while(z*d>-.4&&f.d(x,y,z)>0)z-=.005*d;return z};
// a hem torn into a few clean points
const points=(x,z,a)=>a*(Math.abs((Math.atan2(x,z)*2.2+9)%1-.5)*2-.5);
const torn=(lo,hi,a=.08)=>where((x,y,z)=>Math.max(y-hi,lo+points(x,z,a)-y));
// a flat drawing in x and y pushed through z
const through=(f,z0=-9,z1=9)=>mk((x,y,z)=>Math.max(f.d(x,y,0),z0-z,z-z1),[f.b[0],f.b[1],z0,f.b[3],f.b[4],z1]);
// ---------- a monke's head and chin for the later kinds: look A's shape and face, in fewer and bigger pieces, every colour a
// piece cut out of the one surface, so nothing frays when slimmed. The same places as A's: eyes about [+-.24,.55,.5]
const COL={fur:'#5c3626',mask:'#6fae9f',bone:'#f1e2b8',pink:'#c47a98',lid:'#8e7cb4',eye:'#f6f2e4',pupil:'#6c769a',dark:'#1c0f26',deep:'#3d2450',maw:'#2c0616',tooth:'#fff3cc',ember:'#ff3b2e',tongue:'#c2456a'};
const SKULL=()=>U(.16,El([0,.6,-.04],[.61,.55,.54]),El([0,.37,.08],[.52,.33,.44]),two(s=>ball([s*.33,.3,.24],.2)),U(.1,El([0,.3,.4],[.5,.22,.3]),El([0,.38,.5],[.24,.15,.22])),
 U(.07,two(s=>Tu(.06,[[s*.5,.74,.3],[s*.3,.81,.5],[s*.06,.73,.58]],[.085,.12,.085]))));
const cone=(a,b,r)=>Cp(a,b,r,r*.55);
const head=(over={},eye=.17)=>{const C={...COL,...over},sock=[[-.23,.55,.62],[.25,.55,.62]],
  S=Su(.035,SKULL(),ball(sock[0],eye),ball(sock[1],.17),El([0,.085,.52],[.38,.15,.34]));
 const L=cut(S,[
  [In(0,U(.07,ball([-.24,.57,.55],.28),ball([.24,.57,.55],.28),El([0,.28,.52],[.47,.27,.36])),where((x,y,z)=>.1-z)),C.mask,.018,{r:.6}],
  [OVAL(.31,.5,.28,.34,.1),C.bone,.03,{r:.35,cl:.3}],
  [OVAL(0,.14,.36,.085,.2),C.maw,-.016,{r:.4,nl:1,cs:.7}],
  [OVAL(-.23,.55,eye+.015,eye+.015,.2),C.deep,-.014,{r:.6,nl:1,cs:.7}],[OVAL(.25,.55,.165,.175,.2),C.dark,-.016,{r:.7,nl:1,cs:.6}]],C.fur,{r:.85});
 const E=[-.23,.55,.5],r=eye-.005;
 L.push(P(ball(E,r),C.eye,{r:.15,cl:1,cell:.05,lk:1}),P(ball([E[0]+.02,E[1]-.02,E[2]+r-.015],.062),C.pupil,{r:.2,cl:1,cell:.026,lk:1,nl:1}),
  P(In(0,ball(E,r+.03),where((x,y,z)=>E[1]+r*.5-y-(x-E[0])*.25)),C.lid,{r:.6,cs:.65}),
  P(ball([.25,.54,.5],.06),C.ember,{e:1,nl:1,cell:.026,lk:1}),
  P(U(0,[[-.22,.1],[-.075,.075],[.075,.075],[.22,.09]].map(([x,l])=>{const z=.72-x*x*1.1;return cone([x,.23,z],[x*1.03,.23-l-.03,z+.015],.068)})),C.tooth,{r:.2,cl:.9,cell:.024,lk:1}));
 for(const s of[-1,1]){const c=[s*.68,.57,-.04];
  L.push(...cut(Xf(El([0,0,0],[.23,.25,.1]),c,[0,s*.38,0]),[[Xf(El([0,0,0],[.14,.16,.11]),[s*.69,.57,.04],[0,s*.38,0]),C.pink,-.018,{r:.6,nl:1,cs:.7}]],C.fur,{r:.85,cs:.8}))}
 return L};
const jaw=(over={})=>{const C={...COL,...over},chin=Su(.02,U(.09,El([0,-.075,.24],[.33,.125,.27]),two(s=>Tu(.06,[[s*.33,.13,0],[s*.29,0,.08],[s*.19,-.07,.28]],[.085,.105,.105])),El([0,.07,.33],[.24,.11,.24])),El([0,.17,.32],[.25,.11,.24]));
 return[...cut(chin,[[where((x,y,z)=>(x+.1)*-.86+y*.5),C.bone,.012,{r:.35,cl:.3}],[where((x,y,z)=>Math.max((Math.hypot(x/.21,(z-.31)/.18)-1)*.18,-.02-y)),C.maw,-.016,{r:.6,nl:1,cs:.7}]],C.mask,{r:.6}),
  P(El([.02,.03,.32],[.13,.055,.17]),C.tongue,{r:.2,cl:1,nl:1,cs:.7}),
  P(U(0,[[-.17,.11],[.0,.085],[.17,.1]].map(([x,l])=>{const z=.49-x*x*2.2;return cone([x,.015,z-.035],[x*1.04,.06+l,z-.02],.056)})),C.tooth,{r:.2,cl:.9,cell:.024,lk:1})]};
return{two,ball,where,slab,cut,OVAL,front,torn,through,head,jaw};
})();
