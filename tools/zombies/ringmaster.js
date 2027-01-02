// The Ringmaster: red tailcoat, top hat, a waxed moustache, a whip, and a circus cannon strapped to his back
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const FUR='#5c3626',TEAL='#6fae9f',RED='#d8182c',DRED='#8f0f22',GOLD='#f6b21e',WHITE='#f4efe2',INKY='#241a38',HAT='#2a2046',HAIR='#1c0f14',IRON='#453d68',WOOD='#b5652f',HIDE='#8a4a26',LEATHER='#4a2616';
const G={r:.22,m:.8,cs:.65};
const cut=(S,list,base,how)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const front=(f,x,y)=>{let z=1.6;while(z>-.4&&f.d(x,y,z)>0)z-=.005;return z};
const TORSO=U(.24,El([0,.16,0],[.44,.28,.35]),El([0,.4,.09],[.48,.36,.42]),El([0,.86,.02],[.6,.36,.37]),El([0,.96,-.1],[.46,.32,.32]),two(s=>ball([s*.48,.96,0],.22)),Cp([0,1,.02],[0,1.18,.12],.22,.19));
function body(){
 const S=TORSO;
 const vee=(x,y)=>Math.abs(x)-(.04+Math.max(0,y-.6)*.36),shirt=where((x,y,z)=>Math.max(vee(x,y),.62-y,.05-z));
 const breeches=where((x,y,z)=>y-.14),belt=where((x,y,z)=>Math.abs(y-.2)-.075);
 const L=cut(S,[[shirt,WHITE,.018,{r:.7,cs:.8}],[breeches,WHITE,.012,{r:.8}],[belt,INKY,.055,{r:.3,cl:.6,cs:.8}]],RED,{r:.65});
 const on=(x,y,o=.04)=>[x,y,front(S,x,y)+o];
 // lapels, gold froggings across the belly, the buckle, a bow tie
 L.push(P(U(.015,two(s=>Tu(.02,[on(s*.22,1.14),on(s*.34,.98,.05),on(s*.19,.78),on(s*.08,.6,.04)],[.035,.085,.06,.025]))),INKY,{r:.4,cl:.5,cs:.75}));
 L.push(P(U(0,[.5,.36].map(y=>U(.02,Tu(0,[on(-.24,y,.025),on(0,y,.03),on(.24,y,.025)],.032),two(s=>ball(on(s*.25,y,.035),.058))))),GOLD,G));
 const bz=front(S,0,.2)+.07;
 L.push(P(Su(.01,Xf(El([0,0,0],[.16,.12,.05]),[0,.2,bz]),Xf(El([0,0,0],[.085,.06,.08]),[0,.2,bz+.06])),GOLD,G));
 const tz=front(S,0,1.08)+.07;
 L.push(P(U(.02,two(s=>Cp([s*.04,1.08,tz],[s*.2,1.08,tz-.04],.035,.085)),ball([0,1.08,tz+.015],.058)),INKY,{r:.4,cl:.5,cs:.7}));
 // epaulettes with a fat fringe
 L.push(P(U(.025,two(s=>U(.025,Xf(El([0,0,0],[.3,.085,.25]),[s*.62,1.17,0],[0,0,-s*.28]),[-.17,-.06,.05,.16].map(k=>Cp([s*.84,1.08,k],[s*.93,.9,k*1.15],.056,.048))))),GOLD,{r:.25,m:.8,cs:.75}));
 // the tails
 const tail=s=>U(.1,[-.08,.08].map(k=>Tu(.04,[[s*(.2+k),.24,-.26],[s*(.33+k*1.3),-.12,-.42],[s*(.48+k*1.2),-.4,-.52],[s*(.66+k*.4),-.6,-.5]],[.14,.12,.09,.02])));
 for(const s of[-1,1])L.push(...cut(tail(s),[[where((x,y,z)=>y+.4),GOLD,.016,{r:.3,m:.7,cs:.75}]],RED,{r:.65,cs:.85}));
 return L;
}
// ---------- head: the bare monke of look A; a monocle, a waxed moustache with its ends curled right up
const head=()=>ZBASE.a.bare();
function face(){
 const half=s=>Tu(.04,[[.02,.31,.77],[.22,.28,.77],[.46,.27,.66],[.7,.3,.54],[.9,.44,.47],[.98,.62,.45],[.91,.75,.45],[.79,.72,.45],[.8,.62,.45]].map(([x,y,z])=>[x*s,y,z]),[.07,.082,.07,.058,.048,.042,.036,.03,.022]);
 return[P(U(.04,half(-1),half(1)),HAIR,{r:.45,cl:.4,cs:.8}),
  P(To([-.23,.55,.74],[-.08,0,1],.2,.032),GOLD,G),P(Tu(.01,[[-.42,.52,.72],[-.52,.34,.66],[-.5,.12,.56],[-.4,-.02,.46]],.022),GOLD,G),
  P(U(.02,two(s=>Tu(.03,[[s*.06,.74,.64],[s*.26,.86,.6],[s*.5,.9,.42]],[.05,.062,.018]))),HAIR,{r:.8,cs:.75})];
}
const jaw=()=>[...ZBASE.a.jaw(),P(Tu(.04,[[0,-.16,.45],[0,-.26,.5],[.01,-.36,.56]],[.095,.062,.012]),HAIR,{r:.6,cs:.7})];
// ---------- the hat. Its origin at the middle of the brim
function hat(){
 const crown=U(.04,Cy([0,-.02,0],[0,.62,0],.34,.04,.38)),band=where((x,y,z)=>Math.abs(y-.11)-.085);
 const brim=U(.02,Cy([0,-.045,0],[0,.045,0],.56,.04));
 const star=U(.015,[0,1,2,3,4].map(i=>Cp([0,.11,.4],[Math.sin(i*1.2566)*.13,.11+Math.cos(i*1.2566)*.13,.38],.058,.012)));
 return[P(Su(0,crown,band),HAT,{r:.8,cs:.9}),P(In(0,Of(crown,.02),band),RED,{r:.7,cs:.75}),P(brim,HAT,{r:.85,cs:.8}),P(star,GOLD,{...G,cs:.55})];
}
// ---------- arms: red sleeves, deep gold cuffs, white gloves. Joint at the shoulder
function arm(){
 const S=U(.08,ball([0,0,0],.2),Tu(.07,[[0,0,0],[0,-.5,-.07],[0,-.94,.07]],[.17,.135,.15]));
 const cuff=Cy([0,-.8,.02],[0,-1.03,.11],.18,.035,.23);
 const palm=U(.08,El([0,-1.14,.16],[.2,.19,.16]),[-1,0,1].map(i=>Tu(.04,[[i*.125,-1.2,.21],[i*.16,-1.38,.27],[i*.15,-1.41,.41]],[.085,.082,.072])),Tu(.04,[[-.14,-1.06,.2],[-.26,-1.17,.29],[-.21,-1.26,.4]],[.088,.076,.065]));
 return[P(Su(.01,S,where((x,y,z)=>y+.92)),RED,{r:.65}),P(cuff,GOLD,{r:.3,m:.65,cs:.75}),P(palm,WHITE,{r:.5,cs:.8}),
  P(U(0,[-.86,-.96].map(y=>ball([.2,y,.06+(-.86-y)*.4],.045))),INKY,{r:.3,cs:.5})];
}
// ---------- legs: breeches and tall black boots. The sole .95 below
function leg(){
 const S=Tu(.08,[[0,0,0],[0,-.38,.07],[0,-.72,0]],[.2,.14,.12]);
 const boot=In(.012,U(.08,El([0,-.83,.11],[.17,.12,.26]),ball([0,-.84,.27],.12),Tu(.05,[[0,-.82,.01],[0,-.6,.03],[0,-.36,.08]],[.14,.14,.17])),Pl([0,-1,0],.935));
 return[P(Su(.012,S,where((x,y,z)=>y+.46)),WHITE,{r:.8}),
  ...cut(boot,[[where((x,y,z)=>-.46-y),HIDE,.035,{r:.5,cs:.75}],[where((x,y,z)=>y+.885),LEATHER,.022,{r:.8,cs:.75}]],INKY,{r:.25,cl:.8}),
  P(Su(.005,In(.01,Of(Tu(.02,[[0,-.82,.01],[0,-.6,.03]],.14),.02),where((x,y,z)=>Math.abs(y+.72)-.04)),where((x,y,z)=>.02-z+Math.abs(x)*0)),GOLD,{...G,cs:.55})];
}
// ---------- the circus cannon: its barrel up y from the breech, a wheel on each side
function cannon(){
 const tube=Su(.02,U(.1,ball([0,0,0],.34),Cy([0,0,0],[0,1.3,0],.31,.03,.24),Cy([0,1.24,0],[0,1.52,0],.25,.04,.35)),Cy([0,.9,0],[0,1.8,0],.19,.02));
 const bands=where((x,y,z)=>Math.min(Math.abs(y-.34)-.07,Math.abs(y-.92)-.06,1.38-y));
 const L=cut(tube,[[bands,GOLD,.03,{r:.25,m:.8,cs:.75}]],IRON,{r:.3,m:.6,cs:.9});
 L.push(P(Cy([0,1.2,0],[0,1.34,0],.2,.01),'#120a1e',{r:.9,nl:1,cs:.7}),P(ball([0,-.4,0],.13),GOLD,G));
 for(const s of[-1,1]){const x=s*.38;
  L.push(P(To([x,.18,0],[1,0,0],.34,.075),RED,{r:.35,cl:.5,cs:.8}),P(U(.02,[0,1,2].map(i=>{const a=i*1.047;return Cp([x,.18-Math.cos(a)*.32,-Math.sin(a)*.32],[x,.18+Math.cos(a)*.32,Math.sin(a)*.32],.045)}),ball([x+s*.03,.18,0],.1)),WOOD,{r:.55,cs:.8}))}
 // the fuse, fizzing
 L.push(P(Tu(.01,[[0,-.2,-.26],[.05,-.22,-.44],[-.03,-.08,-.52]],.032),HIDE,{r:.8,cs:.6}),P(U(.02,[0,1,2,3,4].map(i=>Cp([-.03,-.06,-.53],[-.03+Math.sin(i*1.257)*.12,-.06+Math.cos(i*1.257)*.12,-.54],.04,.008))),'#ffd62e',{e:1,nl:1,cs:.5}));
 return L;
}
// ---------- the whip, coiled in the fist (the handle through it, its end at the origin)
const grip=()=>[P(Cp([0,0,-.2],[0,0,.34],.062,.07),LEATHER,{r:.5,cs:.65}),P(U(0,ball([0,0,-.24],.09),To([0,0,.33],[0,0,1],.06,.032)),GOLD,G)];
function coil(){
 const loop=(r,dx,tilt)=>Tu(.01,Array.from({length:15},(_,i)=>{const a=i/14*6.2832;return[dx+Math.sin(a)*tilt,-r+Math.cos(a)*r,.4+Math.sin(a)*r*.8]}),.04);
 return[...grip(),P(U(.01,loop(.36,-.02,.02),loop(.42,.07,-.03),Tu(.01,[[.07,-.78,.44],[.08,-1.02,.5],[.02,-1.16,.48]],[.04,.032,.018])),HIDE,{r:.6,cs:.65})];
}
// ---------- and let out: a long lash ahead of the handle, in one wave
function lash(){
 const n=18,q=Array.from({length:n+1},(_,i)=>{const k=i/n;return[Math.sin(k*5)*.08*k,Math.sin(k*6.6)*.34*(1-k*.4)*Math.min(1,k*3),.3+k*3.5]});
 return[...grip(),P(Tu(.01,q,q.map((_,i)=>.066-.034*i/n)),HIDE,{r:.6,cs:.75}),P(U(.02,[-1,0,1].map(s=>Cp(q[n],[q[n][0]+s*.16,q[n][1]+.06*s,q[n][2]+.22],.035,.008))),GOLD,{r:.3,m:.6,cs:.55})];
}
ZADD('ringmaster',{head:[head,.021,1100,.026],face:[face,.018,300,.022],jaw:[jaw,.022,250,.024],hat:[hat,.022,320,.028],body:[body,.024,1150,.028],arm:[arm,.022,300,.024],leg:[leg,.022,250,.024],
 cannon:[cannon,.022,480,.028],coil:[coil,.018,170,.022],lash:[lash,.018,240,.022]});
})();
