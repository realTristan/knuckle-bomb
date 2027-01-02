// The Bride: left at the altar a long time ago. A tower of hair with a tiara and a veil, a dress short in front and
// trailing behind, long gloves, a dead bouquet and one shoe
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const SKIN='#a9c4b0',SKIN2='#7f9f92',HAIR='#6a3f7a',STREAK='#f1ecff',DRESS='#f4f0ff',DRESS2='#cfc4e6',LIP='#d8204c',GOLD='#ffc93c',VEIL='#dfe9ff',DARK='#1c0f26',GLOVE='#e8e2f8',SASH='#b84aa8',ROSE='#8f1f30',ROSE2='#b5485c',STEM='#5d6b34',TOOTH='#fff1c9';

function head(){
 const skull=U(.18,El([0,.64,-.02],[.5,.52,.46]),El([0,.36,.12],[.34,.34,.34]),two(s=>ball([s*.24,.4,.28],.17)));
 const solid=Su(.04,U(.08,skull,Cp([0,.52,.44],[0,.38,.56],.06,.075),two(s=>Tu(.05,[[s*.4,.72,.3],[s*.22,.78,.44],[s*.06,.7,.48]],.05))),two(s=>ball([s*.2,.56,.55],.16)),El([0,.1,.46],[.24,.14,.3]));
 const L=cut(solid,[[two(s=>ball([s*.33,.36,.42],.085))[0],'#d87c98',.006,{r:.7,nl:1}],[two(s=>ball([s*.33,.36,.42],.085))[1],'#d87c98',.006,{r:.7,nl:1}],
   [oval(0,.255,.2,.075,.25),LIP,.014,{r:.35,cl:.6,cs:.6}]],SKIN,{r:.6});
 L.push(hole(L.slice(),solid,U(0,two(s=>oval(s*0.2,0.56,0.15,0.15,0.3))),'#4d3a68'));
 L.push(...eye(-.2,.55,.43,.13,{lid:.6,slant:-.2,iris:'#3a2448',skin:'#9c6aa8'}),...eye(.2,.55,.43,.13,{lid:.38,slant:.25,iris:'#3a2448',skin:'#9c6aa8',py:.15}));
 // long lashes
 L.push(P(spikes([-1,1].flatMap(s=>[-.4,.15,.7].map(a=>[[s*(.2+Math.sin(a)*.14),.57+Math.cos(a)*.12,.54],[s*(.2+Math.sin(a)*.27),.58+Math.cos(a)*.23,.57],.026,.008]))),DARK,{r:.6,nl:1,cs:.5}));
 L.push(teeth([[-.07,.19,.47,.036,.045,.1],[.03,.185,.48,.036,.05,-.06],[.11,.2,.45,.03,.035,.1]],TOOTH));
 // the tower of hair, leaning a little, with a white streak wound round it
 const tower=U(.14,El([0,.94,-.08],[.57,.35,.52]),El([.03,1.36,-.14],[.46,.38,.42]),El([.09,1.68,-.16],[.38,.3,.35]),El([.17,1.9,-.16],[.27,.22,.26]),two(s=>Tu(.06,[[s*.42,.92,.02],[s*.5,.62,-.02],[s*.52,.34,.06],[s*.44,.18,.16]],[.17,.13,.1,.012])),El([0,.6,-.3],[.52,.46,.34]));
 const hair=Su(.03,tower,El([0,.46,.44],[.46,.56,.42]));
 const swirl=where((x,y,z)=>{const u=(y-Math.atan2(x,z+.14)*.13)/.46;return(Math.abs(u-Math.floor(u)-.5)-.4)*-.46+ (y<1.1?9:0)});
 L.push(...cut(hair,[[swirl,STREAK,.008,{r:.8,nl:1}]],HAIR,{r:.85}));
 // a tiara
 L.push(P(In(.008,Of(hair,.05),where((x,y,z)=>Math.max(Math.abs(y-1.04+z*.18)-.055,-z-.05))),GOLD,{r:.25,m:.8,cs:.65}),
  P(spikes([-.3,-.15,0,.15,.3].map((x,i)=>{const y=1.0,z=front(Of(hair,.05),x,y);return[[x,y,z],[x*1.15,y+.16+(2-Math.abs(i-2))*.07,z-.02],.05]})),GOLD,{r:.25,m:.8,cs:.55}),
  P(ball([0,1.12,front(Of(hair,.08),0,1.12)],.062),'#4be1ff',{r:.1,cl:1,cs:.5}));
 // the veil: a cape of net from under the tiara, flaring, its hem in points
 const flare=g=>mk((x,y,z)=>{const k=Math.max(0,Math.min(1,(1.12-y)/1.62)),r=.52+g+.52*k**1.5+Math.cos(Math.atan2(x,z)*13)*.045*k;return Math.max((Math.hypot(x,(z+.16)*1.05)-r)*.85,y-1.12,-.6-y)},[-1.3,-.7,-1.5,1.3,1.2,1]);
 const veil=In(.008,Su(0,flare(0),flare(-.06)),where((x,y,z)=>Math.max(z+.24+Math.max(0,y-.2)*.14,-.46+.3*Math.abs(((Math.atan2(x,-z)*2.4+.5)%1+1)%1-.5)*2-y)));
 L.push(...cut(veil,[[where((x,y,z)=>y+.05),'#a9bdf2',.01,{r:.8}]],VEIL,{r:.8}));
 // a dead rose and a bird's skull lost in there
 L.push(P(U(.02,ball([-.4,1.38,.14],.15),Array.from({length:5},(_,i)=>ball([-.4+Math.sin(i*1.26)*.12,1.38+Math.cos(i*1.26)*.12,.14],.09))),ROSE,{r:.5,cs:.6}),
  P(Xf(El([0,0,0],[.16,.06,.09]),[-.56,1.22,.06],[0,0,.7]),STEM,{r:.7,cs:.6}));
 return L;
}
function jaw(){
 const chin=Su(.02,U(.07,El([0,-.04,.26],[.2,.1,.22]),El([0,.07,.14],[.28,.13,.18])),El([0,.1,.34],[.17,.08,.2]));
 const J=[...cut(chin,[[oval(0,.035,.18,.055,.28),LIP,.014,{r:.35,cl:.6,cs:.6}]],SKIN,{r:.6}),
  teeth([[-.06,.05,.4,.03,.032,.08],[.05,.052,.41,.03,.036,-.1]],TOOTH)];
 J.push(hole(J.filter(q=>q.c==J[0].c).slice(0,1),chin,topOval(0.32,0.14,0.15,0.01),'#3a1020'));
 return J;
}
// a tight bodice, puffed shoulders, and the skirt: up to the knees in front, down to the floor behind
function body(){
 const T=U(.16,El([0,.18,0],[.3,.24,.24]),El([0,.48,.02],[.28,.3,.22]),El([0,.78,.04],[.4,.28,.27]),two(s=>ball([s*.34,.86,0],.17)),Cp([0,.9,.02],[0,1.12,.1],.15,.12));
 const L=cut(T,[[where((x,y,z)=>y-.86+.16*Math.max(0,1-Math.abs(x)/.24)*Math.max(0,Math.sin(Math.abs(x)*13))),DRESS,.022,{r:.8}],[slab(.16,.32),SASH,.045,{r:.6,cs:.7}]],SKIN,{r:.7});
 // lacing on the back
 L.push(P(U(0,[.4,.54,.68].flatMap(y=>[-1,1].map(s=>{const a=[-.08*s,y-.06],b=[.08*s,y+.06],z=([x,Y])=>{let z=-.8;while(z<0&&T.d(x,Y,z)>.028)z+=.005;return z};return Cp([...a,z(a)],[...b,z(b)],.022)}))),SASH,{r:.7,nl:1,cs:.6}));
 L.push(P(U(.02,two(s=>ball([s*.47,.96,-.02],.23))),DRESS,{r:.8}),P(U(0,two(s=>To([s*.55,.84,-.01],[s*.6,-1,0],.14,.04))),SASH,{r:.6,cs:.7}));
 // the skirt in two tiers. Each is a bell with a wavy hem, cut high in front, hollow from below
 const tier=(top,bot,rt,rb,frill,front_)=>{const cone=mk((x,y,z)=>{const k=Math.max(0,Math.min(1,(top-y)/(top-bot))),a=Math.atan2(x,z),r=rt+(rb-rt)*Math.sin(k*1.5708)**1.2+Math.cos(a*11)*.055*k,zz=z<-.1?(z+.1)/(1+.3*k):z+.1;return Math.max((Math.hypot(x,zz)-r)*.8,y-top,bot-y)},[-1.5,bot-.1,-1.9,1.5,top+.1,1.3]);
  const cutAt=(x,y,z)=>{const a=Math.atan2(x,z),k=(Math.cos(a)+1)/2;return bot+(front_-bot)*k**1.4+Math.abs(Math.sin(a*8))*frill};
  return Su(.02,In(.02,cone,where((x,y,z)=>cutAt(x,y,z)-y)),Xf(El([0,0,0],[rb*.7,.55,rb*.7]),[0,bot-.05,-.12]))};
 L.push(P(tier(.26,-.94,.28,1.08,.1,-.46),DRESS2,{r:.85}),P(tier(.28,-.62,.31,.9,.12,-.14),DRESS,{r:.85}));
 // a "just married" tin can still tied to the train
 L.push(P(tube([[.5,-.86,-1.14],[.72,-.9,-1.36],[.86,-.86,-1.52]],[.03,.03,.03],0),'#8a6a44',{r:.9,nl:1,cs:.6}),P(Cy([.84,-.85,-1.5],[1.02,-.85,-1.68],.1,.02),'#aab4c8',{m:.8,r:.3,cs:.6}));
 return L;
}
// a thin arm in a long glove, red nails. The other hand has the bouquet
const ARM=()=>Tu(.04,[[0,0,0],[0,-.52,-.07],[0,-1.06,.1]],[.11,.085,.085]);
const glove=()=>cut(U(.03,ARM(),ball([0,0,0],.13)),[[slab(-9,-.44),GLOVE,.022,{r:.6,cl:.2}],[slab(-.47,-.41),SASH,.04,{r:.6,cs:.7}]],SKIN,{r:.7});
function arm(){
 const F=[-1,0,1];
 const hand=U(.05,El([0,-1.17,.14],[.13,.13,.1]),F.map(i=>tube([[i*.075,-1.22,.16],[i*.125,-1.36,.24],[i*.14,-1.44,.34]],[.056,.046,.038],.02)),tube([[-.08,-1.12,.16],[-.18,-1.2,.24],[-.19,-1.3,.32]],[.056,.046,.038],.02));
 return[...glove(),P(hand,GLOVE,{r:.6,cl:.2}),P(spikes([...F.map(i=>[[i*.14,-1.44,.33],[i*.165,-1.53,.48],.038]),[[-.19,-1.29,.31],[-.2,-1.35,.46],.038]]),LIP,{r:.25,cl:.8,cs:.55})];
}
function arm2(){
 const fist=U(.06,El([0,-1.16,.15],[.15,.14,.13]),[-1.13,-1.22].map(y=>Cp([-.1,y,.23],[.1,y,.23],.055)));
 const heads=[[0,-.86,.5,.17],[-.22,-.98,.46,.14],[.22,-.96,.48,.14],[.06,-1.06,.62,.13],[-.1,-.82,.34,.12]];
 return[...glove(),P(fist,GLOVE,{r:.6,cl:.2}),
  P(U(0,heads.map(([x,y,z])=>Cp([0,-1.28,.14],[x,y,z],.035))),STEM,{r:.8,cs:.65}),
  P(U(.03,heads.map(([x,y,z,r])=>U(.02,ball([x,y,z],r*.75),Array.from({length:5},(_,i)=>ball([x+Math.sin(i*1.26)*r*.6,y+Math.cos(i*1.26)*r*.6,z],r*.48))))),ROSE,{r:.6,cs:.65}),
  P(tube([[.12,-1.24,.2],[.26,-1.4,.2],[.22,-1.62,.24]],[.035,.045,.012],0),SASH,{r:.6,cs:.6})];
}
const shin=()=>Tu(.05,[[0,0,0],[.01,-.42,.06],[0,-.82,-.01]],[.13,.09,.075]);
const knee=()=>[...cut(shin(),[[slab(-.58,-.48),SASH,.03,{r:.6,cs:.7}],[slab(-9,-.58),'#dcd3f0',.012,{r:.7}]],SKIN,{r:.7})];
// a high heeled shoe, and a foot that lost its own
function leg(){
 const pump=In(.01,U(.05,Xf(El([0,0,0],[.11,.075,.2]),[0,-.87,.13],[.18,0,0]),ball([0,-.835,-.02],.09),Cp([0,-.84,-.05],[0,-.94,-.08],.05,.032)),Pl([0,-1,0],.95));
 return[...knee(),P(pump,LIP,{r:.25,cl:.8,cs:.7})];
}
function leg2(){
 const foot=In(.01,U(.05,El([0,-.88,.08],[.11,.075,.2]),[-1,0,1].map(i=>ball([i*.07,-.905,.26-Math.abs(i)*.02],.052))),Pl([0,-1,0],.95));
 return[...knee(),P(foot,SKIN2,{r:.7})];
}
ZADD('bride',{head:[head,.032,3100,.024],jaw:[jaw,.02,220,.022],body:[body,.028,2050,.026],arm:[arm,.022,480,.022],arm2:[arm2,.024,700,.022],leg:[leg,.022,200,.022],leg2:[leg2,.022,200,.022]});
})();
