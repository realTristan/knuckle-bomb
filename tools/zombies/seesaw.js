// Seesaw Squad: a big one with a seesaw across its back, holding it up, and a small one riding each end: one with a bat
// (yelling), one having the time of its death. Without them it rubs where the plank sat (the rub parts)
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),any=[-9,-9,-9,9,9,9],F=(d,b=any)=>mk(d,b);
const FUR='#5c3626',TEAL='#6fae9f',FLESH='#8e7cb4',TEE='#ffc814',TEE2='#e8791a',DENIM='#2f6fb8',DENIM2='#1d4a86',BRASS='#ffd76a',WHITE='#f6f2e4',RED='#e0303f',PLANK='#e84a2a',PLANK2='#ffd21f',IRON='#5d6378',INKC='#241a38';
const front=(f,x,y)=>{let z=1.6;while(z>-.4&&f.d(x,y,z)>0)z-=.005;return z};
const slab=(lo,hi)=>F((x,y,z)=>Math.max(lo-y,y-hi));
// ---------- the big one's body. Joint at the hips
const T0=()=>U(.22,El([0,.14,0],[.5,.3,.39]),El([0,.55,.08],[.6,.44,.47]),El([0,.98,.02],[.78,.46,.44]),two(s=>ball([s*.68,1.14,0],.31)),Cp([0,1.2,.08],[0,1.38,.22],.26,.22));
function body(){
 const T=T0(),bib=F((x,y,z)=>Math.max(Math.abs(x)-.34-(1.0-y)*.06,y-1.02,.05-z)),waist=F((x,y,z)=>y-.52),straps=F((x,y,z)=>Math.max(Math.abs(Math.abs(x)-.4-(y-1)*.08)-.075,.9-y));
 const denim=U(0,waist,bib);
 const L=[P(Su(0,T,denim,straps),TEE,{r:.85}),P(In(.01,Of(T,.032),U(0,denim,straps)),DENIM,{r:.85}),
  P(In(.008,Of(T,.055),slab(.45,.54)),DENIM2,{r:.8,cs:.7}),
  P(U(0,two(s=>ball([s*.31,.95,front(T,s*.31,.95)+.045],.07))),BRASS,{r:.25,m:.8,cs:.55}),
  // the bib pocket
  P(In(.008,Of(T,.055),F((x,y,z)=>Math.max(Math.abs(x)-.19,Math.abs(y-.7)-.11,.1-z))),DENIM2,{r:.85,cs:.7})];
 return L;
}
// ---------- its head: one lid heavy, brow down, tongue in the corner from the weight of it, a sweatband
function head(){
 const{face}=ZBASE.rider;
 return face({mouth:'grit',brows:['heavy','sly'],eyes:[.15,.18],lids:[.3,.08],iris:'#c8702a',extra:h=>{
  const band=In(0,Of(h,.045),Xf(Bx([0,0,0],[2,.085,2],.005),[0,.99,0],[-.14,0,.06]));
  return[P(band,'#1f6fe0',{r:.8}),P(In(0,Of(h,.062),Xf(Bx([0,0,0],[2,.022,2],.003),[0,.99,0],[-.14,0,.06])),WHITE,{r:.8,cs:.55}),
   P(Tu(.04,[[.18,.18,.6],[.27,.17,.74],[.34,.12,.76]],[.045,.06,.05]),'#e0607e',{r:.25,cl:.9,cs:.55}),
   P(U(.05,[[[-.1,1.12,-.06],[-.16,1.36,-.08],[-.34,1.44,-.06]],[[.04,1.14,-.14],[.08,1.34,-.2],[-.02,1.46,-.3]]].map(p=>Tu(.03,p,[.1,.065,.012]))),FUR,{r:.85,cs:.8})]}});
}
const PAINT={'#1f6fe0':TEE,'#163f8c':TEE2,'#3a3358':DENIM};
const leg=()=>ZPAINT(ZBASE.a.jeans(),PAINT);
// ---------- its arms, up to the plank. In the body's own frame, m: which side
const hold=m=>{const s=[m*.74,1.12,-.02],e=[m*1.28,.66,-.02],h=[m*1.08,.94,-.2];
 return[P(U(.09,ball(s,.24),Tu(.06,[s,e],[.22,.17])),TEE,{r:.9}),
  P(Tu(.08,[e,h],[.15,.135]),FLESH,{r:.75}),P(In(.02,Tu(.06,[s,e],[.24,.19]),ball(e,.13)),TEE2,{r:.9,cs:.7}),
  P(U(.07,ball([h[0],h[1]+.05,h[2]],.17),[-1,0,1].map(i=>Tu(.03,[[h[0]+i*.125,h[1]+.08,h[2]+.03],[h[0]+i*.135,h[1]+.28,h[2]+.1],[h[0]+i*.135,h[1]+.42,h[2]+.02]],[.085,.075,.06])),Tu(.03,[[h[0]-m*.1,h[1],h[2]+.04],[h[0]-m*.24,h[1]+.1,h[2]+.06]],[.08,.062])),TEAL,{r:.65})]};
// ---------- the seesaw. Origin: the top of the plank, in its middle
function plank(){
 const board=Bx([0,-.19,0],[1.56,.19,.23],.08),bands=F((x,y,z)=>Math.abs(((x/.76)%1+1)%1-.5)*.76-.19);
 const L=[P(Su(.004,board,bands),PLANK,{r:.4,cl:.4}),P(In(.004,Of(board,.03),bands),PLANK2,{r:.4,cl:.4}),
  P(U(.02,Bx([0,-.4,0],[.18,.06,.25],.02),Cy([0,-.42,-.29],[0,-.42,.29],.08,.02)),IRON,{r:.3,m:.8,cs:.8}),
  // a rubber stop on each end
  P(U(0,two(s=>El([s*1.58,-.19,0],[.18,.28,.29]))),'#1f6fe0',{r:.4,cl:.5,cs:.9})];
 // a handle in front of each rider
 for(const s of[-1,1]){const x=s*1.22;L.push(P(U(.03,Tu(.02,[[x,-.04,.18],[x,.14,.27],[x,.27,.3]],.038),Cp([x-.2,.27,.3],[x+.2,.27,.3],.042)),IRON,{r:.3,m:.8,cs:.7}),
   P(U(0,two(k=>ball([x+k*.21,.27,.3],.062))),RED,{r:.3,cl:.5,cs:.6}))}
 return L;
}
// the bat, from the batter's fist, pointing forward
const batting=()=>ZBASE.rider.bat([0,0,0],[0,0,1.25],.17);
// ---------- rubbing its sore shoulders: an arm bent back up to where they sat. m: which side. Joint at the shoulder
const rub=m=>{const e=[m*.46,-.52,.3],h=[m*.04,-.02,.46],up=U(.07,ball([0,0,0],.18),Tu(.05,[[0,0,0],e],[.17,.14]));
 return[P(up,TEE,{r:.9}),P(Tu(.06,[e,[m*.05,-.14,.6],h],[.13,.115,.13]),FLESH,{r:.75}),
  P(U(.08,ball(h,.17),[-1,0,1].map(i=>Tu(.03,[[h[0]-m*.02+i*.1,h[1]+.06,h[2]],[h[0]-m*.06+i*.11,h[1]+.17,h[2]-.16],[h[0]-m*.08+i*.11,h[1]+.1,h[2]-.27]],[.085,.078,.068]))),TEAL,{r:.65})]};
ZADD('seesaw',{head:[head,.018,2000],body:[body,.028,640],leg:[leg,.026,160],
 arml:[()=>hold(1),.024,320],armr:[()=>hold(-1),.024,320],plank:[plank,.02,500,.024],
 kida:[()=>ZBASE.rider.kida(),.014,2200,.022],kidb:[()=>ZBASE.rider.kidb(),.014,2200,.022],bat:[batting,.021,100,.022],
 rubr:[()=>rub(-1),.024,300],rubl:[()=>rub(1),.024,300]});
})();
