// Big Foam: the park's own hippo, in three stages. The whole suit and the giant head; then a very angry bare head and a
// suit in rags; then a skinny one in his pants who has kept the gloves
(()=>{
const A=ZBASE.a,ball=(p,r)=>El(p,[r,r,r]),two=f=>[-1,1].map(f),where=g=>mk(g,[-9,-9,-9,9,9,9]);
const PINK='#ee3d84',PINK2='#b81e62',LIGHT='#ff9cc0',CREAM='#fff2d4',YEL='#ffc814',YEL2='#d99410',WHITE='#fbf8ee',DARK='#2a0f24',INK='#241a38',TOOTH='#fffdf2',RED='#d8202e',BLUE='#2f8fff',
 SWEAT='#9fe4ff',FUR='#5c3626',FLUSH='#c9607e',FACE='#dd7078',VEIN='#7a1030',FLESH='#a86c96',GREEN='#9dff2e',STEEL='#aab4c8';
const soft={r:.85},foam={r:.75};
const cut=(S,list,base,how=foam)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.014,o=foam],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
const oval=(x0,y0,rx,ry,z0=0,z1=9)=>where((x,y,z)=>Math.max((Math.hypot((x-x0)/rx,(y-y0)/ry)-1)*Math.min(rx,ry),z0-z,z-z1));
const front=(f,x,y)=>{let z=1.5;while(z>-.4&&f.d(x,y,z)>0)z-=.006;return z};
const slab=(lo,hi)=>where((x,y,z)=>Math.max(lo-y,y-hi));
const jag=(x,z,n,d)=>(Math.abs(((Math.atan2(x,z)*n/6.2832)%1+1)%1-.5)*2-.5)*d;

// ---------- the foam head
function foamhead(){
 const top=U(.2,El([0,.42,-.08],[.57,.45,.48]),two(s=>ball([s*.25,.68,.14],.2)));
 const snout=U(.12,El([0,.17,.33],[.78,.34,.44]),two(s=>ball([s*.43,.14,.4],.34)));
 const solid=U(.13,top,snout);
 // a wide open grin, turned up at the ends
 const mouth=where((x,y,z)=>{const u=x/.6;return Math.max(y-.1-u*u*.16,-.14+u*u*.25-y,.3-z)});
 const hole=Su(.025,solid,mouth);
 const L=cut(hole,[[where((x,y,z)=>(Math.hypot(x/.9,(y-.14)/.33,(z-.52)/.42)-1)*.33),LIGHT],
  [oval(-.2,.8,.17,.13,-.5,.1),CREAM,.014]],PINK);
 L.push(P(In(0,Of(solid,-.15),oval(0,0,.66,.22,.15)),DARK,{r:.9,nl:1}),
  // the one inside, looking out
  P(U(0,two(s=>ball([s*.12,.02,front(solid,s*.12,.02)-.1],.052))),GREEN,{e:1,nl:1,cs:.4}),
  P(U(.02,El([.14,-.07,front(solid,.14,-.07)-.05],[.14,.05,.1])),'#ff5a8a',{r:.3,cl:.8,cs:.6}));
 const tooth=(x,y,up,w,h)=>{const z=front(solid,x,y+up*.07)-.04;return Xf(Bx([0,0,0],[w,h,.045],.03),[x,y,z],[0,x*.7,0])};
 L.push(P(U(0,two(s=>tooth(s*.29,.04,1,.075,.085)),two(s=>tooth(s*.43,-.01,-1,.06,.075))),TOOTH,{r:.4,cs:.55}));
 // nostrils on two bumps
 for(const s of[-1,1]){const x=s*.22,y=.41,z=front(solid,x,y);
  L.push(P(ball([x,y,z-.01],.105),LIGHT,{r:.7,cs:.7}),P(El([x,y+.015,z+.092],[.04,.05,.022]),PINK2,{r:.6,nl:1,cs:.4}))}
 // eyes on top, looking two ways
 for(const[i,[x,y,w,h]]of[[-.25,.7,.14,.16],[.26,.72,.16,.18]].entries()){const z=front(solid,x,y)-.035,E=El([x,y,z],[w,h,.09]),px=x+(i?.03:-.035),py=y+(i?-.05:.02);
  L.push(P(E,WHITE,{r:.2,cl:1,cs:.7}),P(In(.008,Of(E,.012),oval(px,py,.062,.08)),INK,{r:.15,cl:1,nl:1,cs:.45}),P(ball([px+.022,py+.03,z+.097],.022),'#fff',{e:1,nl:1,cs:.4}))}
 // small round ears, yellow inside
 for(const s of[-1,1]){
  L.push(...cut(Xf(El([0,0,0],[.15,.17,.09]),[s*.52,.74,-.12],[0,0,-s*.5]),[[where((x,y,z)=>Math.max((Math.hypot(x-s*.535,y-.76)-.085),-.08-z)),YEL,.012,soft]],PINK))}
 // stitches over the patch, and a sink plunger stuck to the side of it
 L.push(P(U(0,[[-.34,.76],[-.23,.9],[-.08,.87]].map(([x,y])=>Cp([x-.035,y-.035,front(solid,x,y)+.03],[x+.035,y+.035,front(solid,x,y)+.03],.022))),INK,{r:.7,nl:1,cs:.4}),
  P(Su(.01,Cy([.6,.56,.02],[.76,.64,.04],.09,.03,.17),ball([.82,.67,.045],.085)),RED,{r:.25,cl:.7,cs:.7}),
  P(Cp([.62,.57,.02],[1.04,.82,.08],.042),'#c98a48',{r:.6,cs:.6}));
 return L;
}
// ---------- the head under it: flushed, furious, dripping
const head=()=>{
 const brow=two(s=>Tu(.02,[[s*.06,.69,.66],[s*.26,.8,.63],[s*.46,.83,.45]],[.075,.07,.035]));
 const z=(x,y)=>Math.sqrt(Math.max(0,1-(x/.61)**2-((y-.6)/.55)**2))*.54-.02;
 const vein=q=>Tu(0,q.map(([x,y])=>[x,y,z(x,y)]),.026);
 return[...ZPAINT(A.bare(),{'#6fae9f':FACE,'#8e7cb4':FLUSH}),
  P(U(.015,brow),'#2a1408',{r:.7,cs:.7}),
  P(U(0,vein([[.12,1.02],[.22,.96],[.2,.9],[.3,.88]]),vein([[.22,.96],[.34,1.0]])),VEIN,{r:.5,cs:.5}),
  P(U(.05,[[[-.12,1.04,.16],[-.26,1.34,.2],[-.44,1.4,.12]],[[.06,1.08,.06],[.06,1.42,.04],[-.06,1.54,-.08]],[[.22,1.03,-.08],[.38,1.28,-.14],[.56,1.28,-.2]]].map(q=>Tu(.04,q,[.12,.08,.012]))),FUR,{r:.85,cs:.85}),
  P(U(0,[[-.54,.76,.34,1.3],[.56,.4,.34,1],[-.4,.2,.5,.8]].map(([x,y,z,s])=>U(.02,ball([x,y,z],.05*s),Cp([x,y,z],[x,y+.1*s,z-.02],.03*s,.006)))),SWEAT,{r:.1,cl:1,cs:.6})];
};
const jaw=()=>ZPAINT(A.jaw(),{'#6fae9f':FACE});

// ---------- the suit
const HULK=()=>U(.22,El([0,.14,0],[.52,.3,.42]),El([0,.48,.07],[.68,.48,.56]),El([0,.9,-.04],[.72,.42,.44]),two(s=>ball([s*.7,1.1,0],.3)),Cp([0,1,.02],[0,1.3,.18],.34,.28));
const BOW=(S,s,lose)=>{const z=front(S,0,.98)+.07,wing=Xf(Poly([[0,-.06],[s*.36,-.17],[s*.4,0],[s*.36,.17],[0,.06]].sort((a,b)=>Math.atan2(a[1],a[0]-s*.2)-Math.atan2(b[1],b[0]-s*.2)),.06,.045),[0,.98,z],[0,s*.25,lose?-1.25:0]);return wing};
const zipback=where((x,y,z)=>Math.max(Math.abs(x)-.045,z+.1,.2-y));
function body(){
 const S=HULK();
 const L=cut(S,[[oval(0,.5,.44,.48,.15),CREAM],[zipback,'#7c8499',.024,{r:.3,m:.7}],[where((x,y,z)=>y-.2+0),PINK2,.014,soft]],PINK,soft);
 const z=front(S,0,.98)+.08;
 L.push(P(U(0,two(s=>BOW(S,s))),YEL,{r:.6,cs:.8}),P(El([0,.98,z+.01],[.09,.11,.08]),YEL2,{r:.6,cs:.7}),
  P(U(0,[.68,.4].map(y=>ball([0,y,front(S,0,y)+.035],.09))),YEL,{r:.9}),
  P(ball([0,.24,-.5],.17),CREAM,{r:.95}));
 return L;
}
// what is left of it after the head came off: split open, the stuffing out, the bow hanging by one end
function torn(){
 const S=HULK();
 // long slashes with ragged lips, each tipped its own way
 const rip=(x0,y0,len,wide,turn,side=1)=>where((x,y,z)=>{const c=Math.cos(turn),q=Math.sin(turn),u=(x-x0)*c+(y-y0)*q,v=(y-y0)*c-(x-x0)*q,t=u/len,w=wide*Math.max(0,1-t*t)+.04*Math.sin(u*31)*Math.max(0,1-t*t);return Math.max(Math.abs(v)-w,Math.abs(u)-len,-side*z)});
 const holes=[rip(.34,.76,.36,.17,1.1),rip(-.34,.4,.3,.15,-.5),rip(-.24,.82,.4,.18,.9,-1),rip(.34,.36,.28,.13,-.7,-1)];
 const L=cut(S,[[oval(0,.5,.44,.48,.15),CREAM],[where((x,y,z)=>y-.2),PINK2,.014,soft],
  ...holes.map(h=>[h,CREAM,.032,soft])],PINK,soft);
 // skin in the holes
 for(const h of holes)L.push(P(In(0,Of(S,.046),Of(h,-.05)),FLESH,{r:.7,nl:1}));
 const tuft=(p,r)=>Di(ball(p,r),(x,y,z)=>.035*Math.sin(x*29)*Math.sin(y*27)*Math.sin(z*31),.05);
 L.push(P(U(.03,[[-.5,1.28,.24],[-.27,1.16,.47],[0,1.1,.55],[.27,1.16,.47],[.5,1.28,.24],[.34,1.38,-.16],[-.34,1.38,-.16]].map(p=>tuft(p,.17))),CREAM,{r:.95}),
  P(BOW(S,1,true),YEL,{r:.6,cs:.8}),P(ball([0,.24,-.5],.17),CREAM,{r:.95}));
 return L;
}
// ---------- the man himself: all ribs, in white pants with hearts on
function skinny(){
 const S=U(.16,El([0,.1,0],[.33,.24,.26]),El([0,.45,0],[.25,.3,.2]),El([0,.86,0],[.43,.31,.28]),two(s=>ball([s*.4,.94,0],.16)),Cp([0,1,.02],[0,1.34,.24],.16,.14));
 const rib=where((x,y,z)=>Math.max(Math.min(...[.54,.68,.82].map(h=>Math.abs(y-h+Math.abs(x)*.28)-.022)),.07-Math.abs(x),Math.abs(x)-.34,-z));
 const pants=where((x,y,z)=>y-.31);
 const L=cut(S,[[rib,VEIN,-.008,{r:.8,nl:1}],[pants,WHITE,.03,soft],[slab(.27,.34),RED,.044,soft]],FLUSH,{r:.7});
 const heart=(x,y,side)=>{let z=side*1.2;while(Math.abs(z)>.01&&S.d(x,y,z)>.03)z-=side*.005;return U(.015,ball([x-.03,y+.018,z],.04),ball([x+.03,y+.018,z],.04),Cp([x,y-.005,z],[x,y-.05,z],.032,.008))};
 L.push(P(U(0,heart(-.17,.18,1),heart(.15,.09,1),heart(.02,.23,1),heart(-.13,.08,-1),heart(.17,.18,-1)),PINK,{r:.8,nl:1,cs:.5}),
  P(ball([0,.43,front(S,0,.43)],.04),DARK,{r:.8,nl:1,cs:.4}),
  P(U(0,[[-.1,.94],[0,.9],[.1,.95]].map(([x,y])=>Tu(0,[[x,y,front(S,x,y)],[x*1.5,y+.1,front(S,x,y)+.08]],[.04,.008]))),FUR,{r:.9,cs:.6}));
 return L;
}
// ---------- the gloves, which go everywhere with him
const glove=()=>{
 const hand=U(.06,El([0,-1.2,.16],[.31,.25,.27]),[-1,0,1].map(i=>Tu(.04,[[i*.19,-1.28,.24],[i*.23,-1.52,.31],[i*.22,-1.54,.44]],[.125,.115,.11])),Tu(.05,[[-.2,-1.12,.24],[-.4,-1.24,.34],[-.4,-1.38,.46]],[.13,.115,.1]));
 const stitch=U(0,[-1,0,1].map(i=>Tu(0,[[i*.09,-1.06,front(hand,i*.09,-1.06)],[i*.1,-1.22,front(hand,i*.1,-1.22)]],.022)));
 return[P(hand,WHITE,{r:.5,cs:.85}),P(stitch,INK,{r:.6,nl:1,cs:.45}),P(Su(.01,Cy([0,-.9,.07],[0,-1.07,.12],.22,.05,.27),ball([0,-1.2,.16],.2)),YEL,{r:.5,cs:.8})];
};
const FAT=()=>U(.1,Tu(.08,[[0,0,0],[0,-.48,-.08],[0,-.96,.09]],[.24,.2,.17]),ball([0,0,0],.26));
const arm=()=>[...cut(FAT(),[[slab(-.62,-.52),PINK2,.012,soft]],PINK,soft),...glove()];
const THIN=()=>U(.05,Tu(.04,[[0,0,0],[0,-.5,-.08],[0,-.96,.09]],[.1,.075,.09]),ball([0,0,0],.14),ball([0,-.5,-.08],.1));
// the sleeve burst: a thick bare arm, a rag of it left at the shoulder and above the glove
function tarm(){
 const l=U(.1,Tu(.08,[[0,0,0],[0,-.5,-.08],[0,-.96,.09]],[.19,.15,.14]),ball([0,0,0],.2),ball([0,-.27,-.02],.2));
 const rag=(g,o)=>P(In(.008,Of(l,o),g),PINK,soft);
 return[P(l,FLUSH,{r:.7}),rag(where((x,y,z)=>-.18+jag(x,z,6,.16)-y),.07),rag(where((x,y,z)=>Math.max(y+.74-jag(x,z,5,.14),-.95-y)),.05),...glove()];
}
const sarm=()=>[P(THIN(),FLUSH,{r:.7}),...glove()];
// ---------- legs
const shoe=()=>{const u=In(.02,U(.1,El([0,-.83,.16],[.27,.16,.38]),ball([0,-.83,.38],.19),Cp([0,-.8,0],[0,-.66,0],.18,.18)),Pl([0,-1,0],.945));
 return cut(u,[[where((x,y,z)=>y+.88),WHITE,.022,{r:.6}],[where((x,y,z)=>Math.max(.36-z,-.86-y)),RED,.012,{r:.5}]],YEL,{r:.35,cl:.5})};
function leg(){return[...cut(Su(0,Tu(.08,[[0,0,0],[0,-.4,.06],[0,-.72,0]],[.23,.19,.17]),slab(-9,-.74)),[[slab(-.66,-.56),PINK2,.012,soft]],PINK,soft),...shoe()]}
const SHIN=()=>U(.05,Tu(.04,[[0,0,0],[0,-.42,.08],[0,-.8,0]],[.12,.075,.08]),ball([0,-.42,.085],.1));
// one shoe went with the suit
function sleg(){return[P(SHIN(),FLUSH,{r:.7}),...shoe()]}
function sleg2(){
 const sock=In(.01,U(.06,Cp([0,-.56,.04],[0,-.84,0],.1,.105),El([0,-.855,.11],[.13,.095,.22])),Pl([0,-1,0],.945));
 return[P(SHIN(),FLUSH,{r:.7}),...cut(sock,[[where((x,y,z)=>Math.max(Math.abs(((y+.7)/.12%1+1)%1-.5)*.12-.028,.1*z-y-.8)),BLUE,.012,soft]],WHITE,soft),P(ball([.02,-.87,.33],.07),FACE,{r:.6})];
}
ZADD('bigfoam',{foamhead:[foamhead,.027,1150,.032],head:[head,.026,950],jaw:[jaw,.022,220,.024],
 body:[body,.03,950,.032],torn:[torn,.028,950,.032],skinny:[skinny,.026,800],arm:[arm,.028,420,.03],tarm:[tarm,.028,420,.03],sarm:[sarm,.026,400,.028],
 leg:[leg,.028,270,.03],sleg:[sleg,.026,270],sleg2:[sleg2,.026,270]});
})();
