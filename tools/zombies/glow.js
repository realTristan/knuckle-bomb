// Glow: a hazard suit blown up like a balloon with what got into it. A boxy hood with one wide window and something
// grinning behind it, a leaking drum on its back, great rubber mitts
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const HAZ='#ffd21f',HAZ2='#c79a10',BLK='#33304a',GLASS='#1f5a4a',SKIN='#8dff3c',SKIN2='#4fae4a',OOZE='#8dff3c',OOZE2='#c9ff5a',DRUM='#5d6378',STEEL='#aab4c8',GLOVE='#3a3358',TOOTH='#f4ffd0',DARK='#10261a',GLINT='#eafff4';

function head(){
 const hood=U(.2,Bx([0,.74,-.04],[.62,.58,.52],.34),El([0,.9,-.06],[.58,.52,.5]),Cp([0,.2,0],[0,.04,0],.4,.42));
 const win=Bx([0,.68,.62],[.48,.33,.32],.2),solid=Su(.025,hood,Bx([0,.68,.66],[.48,.33,.22],.18));
 const L=cut(solid,[[where((x,y,z)=>y-.06),BLK,.028,{r:.6,cs:.75}],[where((x,y,z)=>Math.max(Math.abs(x)-.06,.9-y)),HAZ2,.018,{r:.5,cl:.4,cs:.7}]],HAZ,{r:.45,cl:.5});
 // the dark inside, and the face in it
 L.push(hole(L.slice(),solid,Bx([0,.68,.5],[.5,.35,.24],.2),DARK));
 const form=U(.06,El([0,.66,.34],[.5,.4,.2]),two(s=>tube([[s*.42,.82,.44],[s*.23,.87,.53],[s*.06,.77,.54]],[.05,.085,.065],.03)),ball([0,.64,.55],.07),El([0,.46,.44],[.34,.16,.13]));
 const socket=two(s=>El([s*.2,.72,.54],[.13,.095,.11]));
 const mouth=mk((x,y,z)=>{const q=y-(.45+x*x*.9-x*.1);return Math.max(Math.abs(q)-.085+x*x*.5,Math.abs(x)-.33,.3-z)},[-.35,.33,.3,.35,.68,.8]);
 const face=Su(.025,form,socket,mouth),skin=P(face,SKIN2,{r:.4,cl:.6});
 L.push(skin,hole([skin],face,U(0,two(s=>oval(s*0.2,0.72,0.125,0.095,0.3))),'#24602c'),
 P(In(.01,Of(form,-.045),mouth),'#0c2a14',{r:.8,nl:1}),
  teeth([-.2,-.07,.06,.19].map((x,i)=>[x,.5+x*x*.9-x*.1-(i%2)*.012,front(form,x,.56)-.012,.04,.035,[.14,-.08,.1,-.14][i]]),TOOTH,{cs:.5}),
  ...eye(-.2,.72,.47,.105,{white:'#f4ffb0',iris:DARK,lid:.5,low:.3,slant:-.45,pupil:.36,skin:SKIN,px:.2}),...eye(.2,.72,.47,.105,{white:'#f4ffb0',iris:DARK,lid:.7,low:.3,slant:.45,pupil:.36,skin:SKIN,px:-.2}));
 // the rim of the window, and one crack in the glass
 const rim=mk((x,y,z)=>{const qx=Math.abs(x)-.3,qy=Math.abs(y-.68)-.15,d=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-.18;return Math.hypot(d,z-.47)-.075},[-.6,.25,.38,.6,1.12,.56]);
 L.push(P(rim,BLK,{r:.4,cl:.5,cs:.7}),P(U(0,Tu(0,[[-.44,.92,.5],[-.24,.86,.54],[-.2,.72,.55],[-.06,.62,.54]],[.018,.016,.014,.008]),Cp([-.24,.86,.54],[-.1,.98,.52],.014,.008),Cp([.24,.93,.54],[.38,.8,.54],.03,.012)),GLINT,{e:1,nl:1,cs:.5}));
 // two filters, like cheeks
 L.push(P(U(0,two(s=>Cy([s*.4,.28,.34],[s*.62,.2,.54],.16,.04))),STEEL,{m:.8,r:.3,cs:.75}),P(U(0,two(s=>Cy([s*.6,.207,.522],[s*.655,.187,.57],.105,.02))),BLK,{r:.6,cs:.65}));
 // a tear in the hood where it is getting out
 L.push(P(U(.07,ball([.4,1.18,.14],.14),ball([.5,1.26,.06],.08),tube([[.44,1.2,.22],[.62,1.04,.36],[.66,.84,.4]],[.08,.045,.07],.03)),OOZE,{e:1,cs:.7,cf:(x,y,z)=>y>1.2?OOZE2:OOZE}));
 return L;
}
function body(){
 const T=U(.24,El([0,.24,.02],[.6,.44,.52]),El([0,.66,0],[.62,.46,.5]),El([0,.96,-.03],[.54,.34,.4]),two(s=>ball([s*.46,.94,-.02],.25)),Cp([0,1,0],[0,1.1,.04],.34,.3));
 const L=cut(T,[[where((x,y,z)=>Math.abs(y-.24)-.07),BLK,.035,{r:.6,cs:.75}],[where((x,y,z)=>Math.max(Math.abs(x)-.035,-z,.3-y)),STEEL,.018,{m:.7,r:.3,cs:.55}],
   [where((x,y,z)=>Math.max(y-.02,-9)),HAZ2,.006,{r:.5,cl:.4,nl:1}]],HAZ,{r:.45,cl:.5});
 // the warning sign on its belly
 const sx=.3,sy=.58,disc=oval(sx,sy,.21,.21,.1);
 const blades=where((x,y,z)=>{const a=Math.atan2(x-sx,y-sy),r=Math.hypot(x-sx,y-sy),k=((a/2.0944)%1+1)%1;return Math.max(Math.min(Math.max(r-.17,.06-r,(Math.abs(k-.5)-.26)*r*1.6),r-.038),.1-z)});
 L.push(P(In(.008,Of(T,.022),Su(0,disc,blades)),'#f6f2e4',{r:.5,cs:.55}),P(In(.008,Of(T,.028),blades),BLK,{r:.5,cs:.5,nl:1}));
 // pulled apart at the side
 L.push(P(U(.07,[[-.34,.5,.15],[-.26,.4,.08],[-.38,.36,.07]].map(([x,y,r])=>ball([x,y,front(T,x,y)-r*.35],r)),tube([[-.28,.4,front(T,-.28,.4)-.02],[-.3,.18,front(T,-.3,.18)+.03],[-.3,.06,front(T,-.3,.06)+.02]],[.06,.035,.06],.03)),OOZE,{e:1,cs:.7,cf:(x,y,z)=>y>.52?OOZE2:OOZE}));
 // the drum on its back
 const at=f=>Xf(f,[0,.72,-.66],[-.1,0,.14]);
 const drum=at(Cy([0,-.52,0],[0,.52,0],.36,.05));
 L.push(...cut(drum,[[at(Bx([0,.3,0],[.6,.05,.6],0)),STEEL,.028,{m:.8,r:.3,cs:.7}],[at(Bx([0,-.3,0],[.6,.05,.6],0)),STEEL,.028,{m:.8,r:.3,cs:.7}],[at(Bx([0,0,0],[.6,.16,.6],0)),HAZ,.012,{r:.5,cs:.8}]],DRUM,{m:.6,r:.4}),
  P(at(U(.08,El([.06,.55,-.04],[.27,.09,.24]),tube([[.2,.53,-.14],[.34,.34,-.26],[.35,.06,-.27]],[.09,.055,.08],.04),ball([-.12,.62,0],.1))),OOZE,{e:1,cs:.75,cf:(x,y,z)=>y>1.34?OOZE2:OOZE}),
  P(U(.02,two(s=>tube([[s*.3,1.0,-.44],[s*.4,1.2,-.12],[s*.36,1.02,.24],[s*.3,.58,.42]],[.055,.055,.055,.055],0))),BLK,{r:.6,cs:.7}));
 return L;
}
// a fat sleeve, a black cuff, and a rubber mitt as big as its head
function arm(){
 const l=U(.1,ball([0,0,0],.23),Cp([0,0,0],[0,-.5,-.08],.22,.2),Cp([0,-.5,-.08],[0,-.9,.08],.21,.18));
 const mitt=U(.1,El([0,-1.2,.16],[.25,.25,.22]),Cp([-.2,-1.1,.22],[-.28,-1.32,.42],.11,.095),ball([0,-1.34,.22],.2));
 return[...cut(l,[[slab(-.56,-.46),HAZ2,.02,{r:.5,cs:.7}]],HAZ,{r:.45,cl:.5}),P(To([0,-.9,.08],[0,1,-.35],.17,.085),BLK,{r:.6,cs:.75}),P(mitt,GLOVE,{r:.35,cl:.7}),
  P(U(.04,ball([.17,-.34,.08],.09),tube([[.19,-.36,.08],[.22,-.52,.04],[.22,-.66,.05]],[.05,.028,.045],.02)),OOZE,{e:1,cs:.65})];
}
function leg(){
 const l=Tu(.1,[[0,0,0],[0,-.4,.05],[0,-.72,0]],[.25,.22,.2]);
 const boot=In(.015,U(.09,El([0,-.84,.11],[.21,.13,.3]),Cp([0,-.62,0],[0,-.82,0],.22,.2)),Pl([0,-1,0],.95));
 return[P(l,HAZ,{r:.45,cl:.5}),...cut(boot,[[slab(-9,-.9),HAZ2,.026,{r:.8,cs:.75}],[slab(-.6,-.5),HAZ,.035,{r:.5,cs:.7}]],GLOVE,{r:.35,cl:.7})];
}
const puddle=()=>[P(U(.25,El([0,0,0],[1,.055,.9]),El([.8,0,.5],[.4,.05,.36]),El([-.76,0,-.42],[.46,.05,.4]),El([-.5,0,.74],[.3,.045,.3]),ball([1.3,0,-.4],.11)),OOZE,{e:1,cs:1.4}),
 P(U(0,ball([.3,.04,.18],.09),ball([-.36,.04,-.06],.065),ball([.02,.04,-.44],.05)),'#e4ff9a',{e:1,cs:.8})];
ZADD('glow',{head:[head,.024,1350,.026],body:[body,.028,1300,.028],arm:[arm,.024,280,.024],leg:[leg,.026,190],puddle:[puddle,.05,300]});
})();
