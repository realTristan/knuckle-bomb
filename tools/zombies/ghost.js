// The Ghost: somebody in a sheet who turned out to be the real thing. Two round ears poke it up, long sleeves hang,
// the hem trails into a wisp and drags a ball and chain. It is drawn see-through (look.js)
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const SHEET='#b4ccff',FOLD='#7f95e8',DARK='#2a2f5e',GLOW='#bff8ff',IRON='#4d5478',BONE='#f4fbff',PATCH='#b9a4f0';
const fold=(x,y,z)=>y<.3&&Math.sin(Math.atan2(x,z)*9)>.55?FOLD:SHEET;

const skin=()=>{
 const dome=U(.07,El([0,.74,-.02],[.57,.62,.54]),two(s=>Xf(El([0,0,0],[.27,.29,.13]),[s*.66,.8,-.06],[0,s*.3,0])),
  two(s=>tube([[s*.46,.76,.38],[s*.25,.9,.52],[s*.07,.93,.54]],[.05,.085,.07],.04)));
 const drape=mk((x,y,z)=>{const k=Math.max(0,Math.min(1,(.7-y)/.6)),a=Math.atan2(x,z),r=.5+.1*k*k+Math.cos(a*9)*.06*k*k;return Math.max((Math.hypot(x,(z+.02)*1.08)-r)*.85,y-.72,.14-.12*Math.abs((((a*9/6.2832)%1)+1)%1-.5)*2-y)},[-.85,-.05,-.85,.85,.75,.85]);
 return U(.14,dome,drape);
};
function head(){
 const S=skin();
 // mournful eyes, slanting down, and a long moan of a mouth, all cut into the sheet
 const eyes=two(s=>Xf(El([0,0,0],[.155,.13,.2]),[s*.23,.7,.54],[0,0,-s*.4]));
 const mouth=U(.1,El([0,.33,.6],[.13,.17,.22]),El([.03,.2,.58],[.16,.1,.22]));
 const L=[P(Su(.045,S,eyes,mouth),SHEET,{r:.8,cf:fold})];
 L.push(P(In(.01,Of(S,-.1),U(0,eyes,mouth)),DARK,{r:.9,nl:1}));
 for(const s of[-1,1])L.push(P(ball([s*.2,.68,.51],s<0?.06:.048),GLOW,{e:1,nl:1,cell:.028,lk:1}),P(In(0,ball([s*.23,.7,.44],.17),half([s*.23,.735,.44],[-s*.45,-1,-.2])),FOLD,{r:.8,cs:.65}));
 for(const s of[-1,1])L.push(P(Xf(El([0,0,0],[.14,.16,.035]),[s*.68,.8,.06],[0,s*.3,0]),FOLD,{r:.8,nl:1,cs:.7}));
 // a patch sewn on
 L.push(P(In(.008,Of(S,.018),Xf(Bx([0,0,0],[.15,.14,.5],.02),[.33,1.16,.3],[0,0,.5])),PATCH,{r:.8,cs:.7}));
 return L;
}
function body(){
 const top=U(.2,El([0,.8,0],[.46,.3,.32]),two(s=>ball([s*.42,.86,0],.18)),El([0,.46,.02],[.44,.46,.36]));
 // a long hem in points, drawn away behind into a curl
 const tail=tube([[0,.34,0],[0,-.04,-.1],[.1,-.36,-.36],[-.06,-.56,-.72],[.08,-.5,-1.08],[.24,-.3,-1.22]],[.44,.34,.23,.15,.08,.012],.14);
 const points=spikes([[-2.6,0],[-1.7,1],[-.8,0],[0,1],[.8,0],[1.7,1],[2.6,0]].map(([a,k])=>[[Math.sin(a)*.3,.32,Math.cos(a)*.24],[Math.sin(a)*(.5+k*.08),-.14-k*.16,Math.cos(a)*.42-.06],.19,.012]),.04);
 const S=U(.1,top,tail,points);
 const L=[P(S,SHEET,{r:.8,cf:fold})];
 // ball and chain
 const link=(c,n)=>To(c,n,.085,.032);
 L.push(P(U(0,link([.1,-.44,-.4],[1,0,0]),link([.2,-.54,-.48],[0,1,.3]),link([.3,-.63,-.55],[1,0,0]),link([.4,-.7,-.62],[0,1,.3])),IRON,{m:.8,r:.35,cs:.55}),
  P(U(.02,ball([.54,-.72,-.7],.2),Cp([.46,-.7,-.65],[.43,-.69,-.63],.08)),IRON,{m:.7,r:.35,cs:.8}));
 return L;
}
// a wide sleeve that hangs in a point under the wrist, and long thin fingers out of it
function arm(){
 const sleeve=U(.12,ball([0,0,0],.19),tube([[0,0,0],[0,-.5,-.08],[0,-.96,.08]],[.17,.17,.24],.08),tube([[0,-.72,-.03],[0,-1.12,-.16],[0,-1.4,-.2]],[.19,.1,.012],.1));
 return[P(Su(.03,sleeve,ball([0,-1.12,.16],.17)),SHEET,{r:.8}),P(In(.01,Of(sleeve,-.07),ball([0,-1.1,.15],.17)),DARK,{r:.9,nl:1}),
  P(U(.04,ball([0,-1.1,.12],.1),[-1,0,1].map(i=>tube([[i*.04,-1.14,.18],[i*.11,-1.3,.34],[i*.13,-1.46,.36]],[.062,.048,.022],.03)),tube([[-.05,-1.08,.18],[-.18,-1.14,.32],[-.17,-1.26,.4]],[.055,.042,.022],.03)),BONE,{r:.5,cs:.65})];
}
ZADD('ghost',{head:[head,.026,1450],body:[body,.03,1300],arm:[arm,.024,380]});
})();
