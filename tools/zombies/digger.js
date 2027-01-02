// The Digger: the old gravedigger, who has not stopped. A great floppy hat, a beard full of earth, his own headstone on
// his hunched back, a lantern, and spades where his hands were
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const SKIN='#9a8f70',SKIN2='#766a54',FUR='#4a3424',BEARD='#b9b2a4',HAT='#3f4a38',HAT2='#2a3228',COAT='#6d5a3c',COAT2='#4c3e2a',TROUSER='#4c4636',STEEL='#8e98ac',RUST='#a8582a',WOOD='#c08a4a',STONE='#8d93a8',STONE2='#626880',MUD='#7a5232',MUD2='#5b3a22',GOLD='#ffc93c',FLAME='#ffe27a',ROPE='#c9a26a',WORM='#f08a9b',DARK='#1c0f26',TOOTH='#e8d9a0';

function head(){
 const skull=U(.18,El([0,.62,-.04],[.52,.48,.48]),El([0,.38,.1],[.48,.34,.4]));
 const solid=Su(.04,U(.07,skull,Cp([0,.6,.46],[0,.44,.7],.09,.15),two(s=>Tu(.05,[[s*.48,.7,.3],[s*.25,.72,.48],[s*.07,.66,.52]],.085))),two(s=>ball([s*.22,.55,.58],.13)));
 const L=[P(solid,SKIN,{r:.7})];
 L.push(hole(L.slice(),solid,U(0,two(s=>oval(s*0.22,0.55,0.12,0.12,0.3))),DARK));
 // one good eye, one screwed shut
 L.push(...eye(-.22,.55,.47,.11,{lid:.25,skin:SKIN2,iris:'#d8a01c',pupil:.45}),P(In(0,ball([.22,.55,.47],.13),Bx([.22,.55,.62],[.2,.2,.14],0)),SKIN2,{r:.7,cs:.6}),
  P(tube([[.12,.54,.6],[.22,.52,.62],[.32,.55,.58]],[.022,.022,.022],0),DARK,{r:.7,nl:1,cs:.5}));
 for(const s of[-1,1]){const c=[s*.58,.52,-.06];L.push(P(Su(.02,Xf(El([0,0,0],[.17,.2,.08]),c,[0,s*.4,0]),ball([s*.6,.52,.02],.1)),SKIN2,{r:.7,cs:.8}))}
 // a beard down to his middle, moustache over it, earth in it
 const beard=U(.1,tube([[-.46,.46,.16],[-.4,.2,.36],[-.14,.06,.52],[.14,.06,.52],[.4,.2,.36],[.46,.46,.16]],[.1,.15,.18,.18,.15,.1],.08),
  tube([[0,.08,.46],[.02,-.22,.54],[-.04,-.46,.56],[.06,-.66,.52]],[.26,.2,.12,.012],.08),tube([[-.2,.02,.46],[-.3,-.2,.5],[-.32,-.36,.48]],[.17,.1,.012],.08),tube([[.2,.02,.46],[.3,-.16,.5],[.3,-.3,.48]],[.17,.1,.012],.08));
 L.push(...cut(Su(.02,beard,El([0,.22,.72],[.24,.085,.2])),[[U(0,ball([-.24,-.02,.62],.13),ball([.07,-.4,.66],.12)),MUD,.012,{r:.95}]],BEARD,{r:.95,cs:.9}),
  P(U(.04,two(s=>tube([[s*.02,.34,.69],[s*.22,.31,.66],[s*.4,.2,.56]],[.09,.085,.02],.03))),BEARD,{r:.95,cs:.7}),
  P(El([0,.21,.54],[.22,.085,.07]),DARK,{r:.8,nl:1,cs:.6}),teeth([[-.07,.235,.625,.042,.055,.06]],TOOTH,{cs:.5}));
 // the hat: a high dented crown and a brim that has given up
 const at=f=>Xf(f,[0,.93,-.05],[-.06,0,.08]);
 const brim=mk((x,y,z)=>{const r=Math.hypot(x,z*1.04),a=Math.atan2(x,z),d=-Math.pow(Math.max(0,r-.45),1.6)*.55+(r>.5?Math.sin(a*3+1)*.07*(r-.5)*2:0);return Math.max((r-1.06)*.9,Math.abs(y-d)-.052)*.9},[-1.1,-.5,-1.1,1.1,.2,1.1]);
 const crown=Su(.03,Cy([0,0,0],[.06,.52,-.04],.5,.14,.36),ball([.12,.64,.1],.2));
 L.push(P(at(Su(.01,brim,ball([.86,-.28,.6],.2))),HAT,{r:.9}),...cut(at(crown),[[at(Bx([0,.11,0],[.8,.07,.8],0)),COAT2,.022,{r:.6,cs:.7}]],HAT,{r:.9}));
 // a worm on the brim
 L.push(P(tube([[-.5,.9,.62],[-.62,1.02,.68],[-.72,.93,.74],[-.76,.76,.78]].map(p=>p),[.038,.048,.04,.03],.02),WORM,{r:.3,cl:.6,cs:.6}));
 return L;
}
function body(){
 const T=U(.22,El([0,.16,0],[.4,.28,.32]),El([0,.5,.04],[.42,.34,.34]),El([0,.86,-.08],[.56,.38,.4]),El([0,1.02,-.24],[.42,.34,.34]),two(s=>ball([s*.44,.9,0],.22)),Cp([0,.98,0],[0,1.08,.14],.2,.17));
 const L=cut(T,[[where((x,y,z)=>Math.max(y-.26,-1-y)),TROUSER,.012,{r:.9}],[where((x,y,z)=>Math.max(.24-y,Math.max(0,y-.6)*.5+.07-Math.abs(x),0)),COAT,.03,{r:.9}],[slab(.2,.3),ROPE,.048,{r:.9,cs:.7}]],SKIN2,{r:.8});
 // coat tails, torn
 const coat=In(.015,Su(0,El([0,.24,-.02],[.54,.82,.44]),El([0,.24,-.02],[.47,.95,.37])),where((x,y,z)=>Math.max(y-.26,-.34-.12*Math.abs(((Math.atan2(x,z)*1.9)%1+1)%1-.5)*2-y,Math.min(Math.abs(x)-.18,z))));
 L.push(P(coat,COAT,{r:.9,cs:.85}),P(U(0,[.46,.66].map(y=>ball([.14,y,front(T,.14,y)+.04],.05))),COAT2,{r:.6,cs:.6}));
 // his headstone, roped to his back
 const stone=Xf(Su(.01,U(0,Bx([0,-.13,0],[.46,.4,.12],.04),Cy([0,.2,-.12],[0,.2,.12],.46,.03)),[Bx([-.33,.5,0],[.16,.14,.3],.02)]),[.04,1.16,-.74],[.14,0,-.12]);
 const carve=(pts)=>Xf(Tu(0,pts.map(([x,y])=>[x,y,-.12]),.032),[.04,1.16,-.74],[.14,0,-.12]);
 L.push(...cut(stone,[[U(.06,ball([.46,1.5,-.76],.2),ball([.28,1.62,-.78],.15)),'#5d8a4a',.012,{r:.9}]],STONE,{r:.9}),
  P(U(0,carve([[0,.42],[0,-.06]]),carve([[-.15,.27],[.15,.27]]),carve([[-.24,-.2],[.24,-.2]]),carve([[-.18,-.34],[.14,-.34]])),STONE2,{r:.9,nl:1,cs:.55}),
  P(U(.02,two(s=>tube([[s*.26,1.02,-.62],[s*.36,1.18,-.22],[s*.3,.92,.24],[s*.12,.34,.38]],[.045,.045,.045,.045],0))),ROPE,{r:.9,cs:.7}));
 // a lantern swinging at his belt
 const lx=-.6,ly=-.02,lz=.24;
 L.push(P(Cp([lx,.28,.18],[lx,ly+.16,lz],.028),STEEL,{m:.8,r:.4,cs:.6}),P(Bx([lx,ly-.04,lz],[.1,.13,.1],.04),FLAME,{e:1,cs:.6}),
  P(U(.01,Cy([lx,ly+.07,lz],[lx,ly+.18,lz],.15,.02,.06),Cy([lx,ly-.22,lz],[lx,ly-.16,lz],.14,.02),[0,1,2,3].map(i=>Cp([lx+Math.sin(i*1.57+.78)*.13,ly-.18,lz+Math.cos(i*1.57+.78)*.13],[lx+Math.sin(i*1.57+.78)*.13,ly+.08,lz+Math.cos(i*1.57+.78)*.13],.024))),'#5d6378',{m:.7,r:.4,cs:.6}));
 return L;
}
// a ragged sleeve, and a whole spade out of the end of it
function arm(){
 const l=U(.08,ball([0,0,0],.19),Tu(.07,[[0,0,0],[0,-.5,-.08],[0,-.9,.08]],[.17,.14,.17]));
 const L=cut(l,[[where((x,y,z)=>Math.max(-.94-.1*Math.abs(((Math.atan2(x,z)*1.4)%1+1)%1-.5)*2-y,-1)),COAT,.02,{r:.9}],[slab(-.72,-.62),COAT2,.04,{r:.9,cs:.7}]],SKIN,{r:.8});
 const scoop=mk((x,y,z)=>{const p=y+1.52,q=z-.34,c=Math.cos(.28),s=Math.sin(.28),Y=p*c-q*s,Z=p*s+q*c,w=.31*(Y<-.08?Math.sqrt(Math.max(0,1-((Y+.08)/.38)**2)):1);return Math.max(Math.abs(x)-w,Y-.24,-.46-Y,Math.abs(Z-x*x*.7)-.045)},[-.34,-2.1,.0,.34,-1.2,.75]);
 return[...L,P(Cp([0,-.9,.1],[0,-1.32,.27],.075),WOOD,{r:.6,cs:.75}),...cut(U(.03,Cp([0,-1.22,.24],[0,-1.42,.31],.1,.075),scoop),[[where((x,y,z)=>y+1.78-.06*Math.sin(x*14)),MUD2,.012,{r:.9,cs:.8}]],STEEL,{m:.35,r:.55,cs:.8})];
}
const shin=()=>Tu(.08,[[0,0,0],[0,-.42,.07],[0,-.8,-.01]],[.2,.14,.13]);
function leg(){
 const boot=In(.015,U(.09,El([0,-.84,.11],[.19,.12,.28]),ball([0,-.83,.28],.14),Cp([0,-.66,0],[0,-.82,0],.17,.17)),Pl([0,-1,0],.95));
 return[...cut(shin(),[[where((x,y,z)=>Math.hypot(x,y+.42,(z-.2)*.7)-.13),COAT2,.02,{r:.9,cs:.7}]],TROUSER,{r:.9}),
  ...cut(boot,[[slab(-9,-.9),DARK,.025,{r:.8,cs:.75}]],MUD2,{r:.7}),P(U(0,[-.74,-.8].map((y,i)=>Cp([-.09,y,.17+i*.07],[.09,y,.17+i*.07],.024))),ROPE,{r:.9,nl:1,cs:.55})];
}
const mound=()=>[P(U(.12,El([0,0,0],[.85,.34,.85]),ball([.3,.2,.2],.22),ball([-.34,.16,-.1],.26),ball([0,.24,-.3],.2)),MUD,{r:.9}),
 P(U(0,ball([.72,.12,.42],.13),ball([-.66,.1,.56],.1),ball([-.2,.12,-.84],.12)),MUD2,{r:.9})];
ZADD('digger',{head:[head,.022,1200,.026],body:[body,.026,1200,.026],arm:[arm,.022,380,.022],leg:[leg,.024,220],mound:[mound,.06,260]});
})();
