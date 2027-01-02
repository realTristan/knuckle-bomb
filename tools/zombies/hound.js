// The two that go on four legs: the junkyard mutt (dog) and the big wolf. Put together and moved by src/zombies/bodies/hound.ts.
// Both face +z. body: origin in the middle of the trunk at the height of the hips. head: origin at the end of the neck.
// jaw: at its hinge. legf/legh: upper leg, origin at shoulder or hip. legf2/legh2: lower leg and paw, origin at the knee.
// The joints there must match the rig in hound.ts (J).
(()=>{
const{two,ball,where,cut,torn}=ZK1;
const cone=(a,b,r0,r1=.008)=>Cp(a,b,r0,r1);
// the side of a shape at y,z: how far out it reaches
const side=(f,y,z,s)=>{let x=1.4;while(x>0&&f.d(x*s,y,z)>0)x-=.004;return x*s};
// the top of a shape at x,z
const topOf=(f,x,z)=>{let y=1.6;while(y>-1&&f.d(x,y,z)>0)y-=.004;return y};
const flatOf=(f)=>mk((x,y,z)=>f.d(x,y,z),f.b);
// a patch of rot or saddle: round, but with a chewed edge, never a dot
const blot=(x0,y0,z0,r)=>where((x,y,z)=>Math.hypot(x-x0,y-y0,z-z0)-r-r*.3*Math.sin(x*29+z*11)*Math.sin(y*23+z*19));
// ribs lying in a raw patch on one flank: dark inside, bone bars over it that follow the side
const ribs=(S,s,cy,cz,ry,rz,n,r,RAW,BONE)=>{
 const oval=where((x,y,z)=>Math.max((Math.hypot((y-cy)/ry,(z-cz)/rz)-1)*Math.min(ry,rz),-x*s));
 const bars=[];
 for(let i=0;i<n;i++){const z=cz+rz*.72*(i/(n-1)*2-1),h=ry*Math.sqrt(1-((z-cz)/rz)**2)+.03,
  pts=[-1,-.5,0,.5,1].map(k=>{const y=cy+h*k,zz=z-.05*(1-k*k)+.03*k;return[side(S,y,zz,s)+s*r*.25,y,zz]});
  bars.push(Tu(0,pts,[r*.7,r,r*1.15,r,r*.7]))}
 return{cut:[oval,RAW,-.022,{r:.9,nl:1,cs:.6}],bones:P(U(0,bars),BONE,{r:.45,cs:.55})};
};

// ---------- the junkyard mutt
const TAN='#c08a4c',SADDLE='#6b3f28',CREAM='#ecd9a6',ROT='#6fae9f',RAW='#4a0f22',BONE='#fbf0cf',COLLAR='#e0303f',SPIKE='#eef0f6',PINK='#ef5f86',EYE='#ffd21a',INKY='#241a38',GUM='#7c2142';
const dTrunk=()=>U(.17,El([0,.06,.3],[.33,.37,.4]),El([0,.07,-.13],[.23,.25,.4]),El([0,.07,-.5],[.27,.28,.3]),two(s=>ball([s*.2,.1,.4],.17)),two(s=>ball([s*.17,.07,-.52],.17)),
 Cp([0,.17,.48],[0,.37,.78],.23,.16),Tu(.08,[[0,.36,-.62],[0,.35,-.2],[0,.43,.25]],[.06,.05,.08]));
function dBody(){
 const T=dTrunk(),a=ribs(T,1,.02,-.05,.2,.27,4,.031,RAW,BONE),b=ribs(T,-1,0,.02,.15,.19,3,.028,RAW,BONE);
 const L=cut(T,[
  [where((x,y,z)=>.27-.05*Math.abs((z*5+9)%1-.5)*2+.05*Math.abs(x)-y),SADDLE,.016,{r:.9}],
  [where((x,y,z)=>Math.max(y+.14-.07*Math.abs((z*6+9)%1-.5),-z-.1)),CREAM,.018,{r:.9}],
  [blot(-.24,.2,-.5,.18),ROT,.022,{r:.6}],
  [blot(.27,.24,.36,.12),ROT,.022,{r:.6}],
  a.cut,b.cut],TAN,{r:.85});
 L.push(a.bones,b.bones);
 // knuckles of the back bone
 L.push(P(U(0,[-.34,-.2,-.06,.08].map((z,i)=>ball([0,topOf(T,0,z)+.004,z],.044-i*.002))),BONE,{r:.5,cs:.55}));
 // a stitched-on patch on the haunch
 const patch=Xf(Bx([0,0,0],[.5,.11,.1],.04),[.3,.16,-.52],[.35,0,0]);
 L.push(P(In(0,Of(T,.028),patch,where((x,y,z)=>.08-x)),'#5b6fb8',{r:.9,cs:.6}));
 const st=[[.28,-.46],[.06,-.42],[.06,-.62],[.27,-.6]].map(([y,z])=>[side(T,y,z,1)+.018,y,z]);
 L.push(P(U(0,st.map(p=>Cp([p[0],p[1]-.035,p[2]-.035],[p[0],p[1]+.035,p[2]+.035],.018))),INKY,{r:.8,nl:1,cs:.4}));
 // the spiked collar round the neck, with its tag
 const N=[0,.6,.8],at=[0,.285,.66],R=.232;
 L.push(P(Xf(To([0,0,0],[0,0,1],R,.047),at,[-.6,0,0]),COLLAR,{r:.4,cl:.4,cs:.7}));
 const u=[1,0,0],w=[0,.8,-.6];
 L.push(P(U(0,[0,1,2,3,4,5,6].map(i=>{const t=-.5+i*Math.PI*2/8.4+.2,d=[0,1,2].map(j=>u[j]*Math.cos(t)+w[j]*Math.sin(t));
  return cone(at.map((v,j)=>v+d[j]*(R+.02)),at.map((v,j)=>v+d[j]*(R+.17)),.05)})),SPIKE,{r:.25,m:.6,cs:.5}));
 L.push(P(Xf(Cy([0,0,-.015],[0,0,.015],.075,.01),[0,.02,.76],[-.25,0,.15]),'#ffc814',{m:.8,r:.3,cs:.55}));
 return L;
}
const dSkull=()=>U(.1,El([0,.08,.06],[.27,.25,.25]),El([0,.04,.3],[.17,.13,.24]),Cp([0,.06,.34],[0,.07,.52],.115,.1),two(s=>ball([s*.16,-.02,.14],.12)),
 U(.06,two(s=>Tu(.04,[[s*.22,.19,.18],[s*.13,.27,.27],[s*.04,.21,.31]],[.045,.07,.045]))));
function dHead(){
 const S=Su(.03,dSkull(),ball([-.14,.15,.32],.095),ball([.14,.14,.31],.075),El([0,-.14,.34],[.2,.12,.28]));
 const L=cut(S,[
  [where((x,y,z)=>Math.max(.3-z,y-.14)),CREAM,.018,{r:.85}],
  [where((x,y,z)=>Math.hypot((x+.15)*.9,y-.15,z-.24)-.15),SADDLE,.024,{r:.9}],
  [where((x,y,z)=>Math.hypot(x-.2,y-.24,z-.02)-.14),ROT,.022,{r:.6}],
  [where((x,y,z)=>Math.max(y+.035,.2-z)),GUM,-.014,{r:.6,nl:1,cs:.6}]],TAN,{r:.85});
 // eyes: one wide and one small and mean
 const eye=(c,r,pr,col,glow)=>{L.push(P(ball(c,r),col,{r:.15,cl:1,cs:.45,lk:1,e:glow}),P(ball([c[0]*1.02,c[1]-.008,c[2]+r-.012],pr),INKY,{r:.2,cl:1,cs:.35,lk:1,nl:1}))};
 eye([-.135,.14,.275],.088,.036,'#fff8e0',0);eye([.135,.135,.27],.066,.03,EYE,1);
 L.push(P(Tu(0,[[.06,.2,.335],[.14,.215,.345],[.23,.235,.29]],.028),SADDLE,{r:.9,cs:.5}));
 // nose and fangs over the lip
 L.push(P(U(.04,El([0,.11,.61],[.085,.062,.06]),El([0,.07,.61],[.04,.045,.045])),INKY,{r:.25,cl:.8,cs:.55}));
 L.push(P(U(0,two(s=>cone([s*.085,.0,.52],[s*.095,-.13,.55],.042)),two(s=>cone([s*.135,-.02,.36],[s*.145,-.1,.37],.03)),[-.035,.035].map(x=>cone([x,-.01,.545],[x,-.075,.56],.026))),'#fff3cc',{r:.2,cl:.9,cs:.4,lk:1}));
 // one ear up, one torn and flopped
 const ear=flatOf(Xf(Poly([[-.11,0],[.1,0],[.12,.14],[.02,.34],[-.08,.18]],.035,.025),[-.19,.24,-.02],[-.2,-.25,.35]));
 const earIn=flatOf(Xf(Poly([[-.05,.03],[.05,.03],[.06,.13],[.01,.24],[-.04,.15]],.06,.015),[-.19,.24,.0],[-.2,-.25,.35]));
 L.push(...cut(ear,[[earIn,PINK,.006,{r:.7,nl:1,cs:.6}]],SADDLE,{r:.9,cs:.6}));
 const flop=flatOf(Xf(Poly([[-.08,0],[.09,.01],[.17,-.07],[.22,-.22],[.14,-.16],[.12,-.24],[.07,-.13],[.02,-.17]],.032,.022),[.2,.27,-.02],[.1,-.35,.1]));
 L.push(P(flop,SADDLE,{r:.9,cs:.6}));
 return L;
}
function dJaw(){
 const J=U(.07,El([0,-.04,.2],[.14,.065,.22]),Cp([0,-.04,.24],[0,-.045,.42],.09,.068),two(s=>ball([s*.12,0,.04],.07)));
 const L=cut(J,[[where((x,y,z)=>Math.max(-.015-y,Math.abs(x)-.085,.08-z)),GUM,-.014,{r:.6,nl:1,cs:.6}]],CREAM,{r:.8});
 L.push(P(U(0,two(s=>cone([s*.07,.0,.4],[s*.08,.09,.41],.03)),[-.03,.035].map(x=>cone([x,.0,.46],[x,.05,.465],.022))),'#fff3cc',{r:.2,cl:.9,cs:.4,lk:1}));
 // the tongue, out over the side and swinging
 L.push(P(flatOf(Tu(.06,[[.02,.0,.2],[.09,.02,.37],[.16,-.03,.42],[.19,-.16,.42],[.18,-.25,.43]],[.045,.055,.055,.065,.06])),PINK,{r:.25,cl:1,cs:.6}));
 return L;
}
function dTail(){
 const t=Tu(.04,[[0,0,0],[0,.14,-.2],[0,.34,-.27],[0,.5,-.18],[0,.52,-.07]],[.085,.06,.048,.042,.03]);
 const L=cut(t,[[where((x,y,z)=>Math.abs(y-.24)-.06),ROT,.02,{r:.6}],[where((x,y,z)=>.4-y),SADDLE,.018,{r:.9}]],TAN,{r:.85,cs:.75});
 L.push(P(U(.02,[[[0,.5,-.1],[0,.62,.02]],[[0,.5,-.17],[-.07,.62,-.16]]].map(([a,b])=>cone(a,b,.055,.01))),SADDLE,{r:.9,cs:.6}));
 return L;
}
// legs. front: elbow at [0,-.34,-.07] from the shoulder, paw .46 under it. hind: knee at [0,-.32,.16] from the hip, paw .48 under it
const paw=(p,s,FUR,CLAW)=>{const[x,y,z]=p;return[U(.03*s,El([x,y+.055*s,z+.03*s],[.1*s,.062*s,.13*s]),[-1,0,1].map(i=>ball([x+i*.062*s,y+.043*s,z+.13*s-Math.abs(i)*.02*s],.046*s))),
 P(U(0,[-1,0,1].map(i=>cone([x+i*.062*s,y+.04*s,z+.16*s],[x+i*.07*s,y+.008*s,z+.225*s],.022*s,.005*s))),CLAW,{r:.35,cs:.35,nl:1})]};
function dLegf(){
 const l=U(.07,El([0,-.03,0],[.115,.16,.14]),Tu(.05,[[0,-.05,0],[0,-.34,-.07]],[.105,.066]));
 return cut(l,[[where((x,y,z)=>y+.29),CREAM,.016,{r:.9}]],TAN,{r:.85,cs:.8});
}
function dLegf2(){
 const[toes,claws]=paw([0,-.46,.05],1,CREAM,INKY);
 const l=U(.045,ball([0,0,0],.07),Tu(.03,[[0,0,0],[0,-.37,.05]],[.066,.052]),toes);
 return[...cut(l,[[where((x,y,z)=>Math.abs(y+.2)-.055),'#fbf6ea',.022,{r:.9,cs:.6}]],CREAM,{r:.85,cs:.7}),claws];
}
function dLegh(){
 const l=U(.08,El([0,-.07,.01],[.125,.2,.19]),Tu(.05,[[0,-.1,.02],[0,-.32,.16]],[.11,.07]));
 return cut(l,[[where((x,y,z)=>Math.hypot(y+.08,z+.02)-.085),ROT,.018,{r:.6,cs:.7}]],TAN,{r:.85,cs:.8});
}
function dLegh2(){
 const[toes,claws]=paw([0,-.48,-.15],1,CREAM,INKY);
 const l=U(.045,ball([0,0,0],.073),Tu(.035,[[0,0,0],[0,-.2,-.24],[0,-.4,-.17]],[.07,.052,.048]),toes);
 return[...cut(l,[[where((x,y,z)=>y+.34),CREAM,.016,{r:.9}]],TAN,{r:.85,cs:.7}),claws];
}
ZADD('dog',{head:[dHead,.016,1050,.022],jaw:[dJaw,.014,300,.02],body:[dBody,.019,1600,.024],tail:[dTail,.017,200,.022],legf:[dLegf,.018,160,.022],legf2:[dLegf2,.014,280,.02],legh:[dLegh,.019,180,.022],legh2:[dLegh2,.014,300,.02]});

// ---------- the wolf: twice the dog, a hunched mountain of a front, a mane in blades, red eyes
const COAT='#5d6a9c',DARK='#322a55',PALE='#cfd0e8',HOT='#ff3b2e',PINKW='#b83464';
const wTrunk=()=>U(.25,El([0,.22,.42],[.55,.62,.6]),El([0,.04,-.2],[.35,.36,.55]),El([0,.06,-.72],[.41,.42,.44]),two(s=>ball([s*.34,.38,.52],.3)),two(s=>ball([s*.25,.1,-.76],.26)),
 Cp([0,.38,.66],[0,.58,1.1],.4,.27),El([0,.58,.3],[.34,.36,.42]));
// a blade of fur from a along to b
const blade=(a,b,r)=>Tu(.02,[a,a.map((v,i)=>(v+b[i])/2+(i==1?.04:0)),b],[r,r*.6,.012]);
function wBody(){
 const T=wTrunk(),a=ribs(T,-1,.06,-.13,.26,.33,4,.045,RAW,BONE);
 // the mane: blades swept back from the neck over the hump and down the chest
 const mane=[];
 for(const[z,y,n,sp,len,r]of[[.86,.5,7,2.3,.4,.15],[.6,.5,8,2.5,.46,.17],[.32,.45,7,2,.44,.16],[.04,.36,3,.8,.36,.13]])
  for(let i=0;i<n;i++){const t=-sp+2*sp*i/(n-1),d=[Math.sin(t),Math.cos(t),0];let q=1.4;while(q>0&&T.d(d[0]*q,y+d[1]*q,z)>0)q-=.005;
   const from=[d[0]*(q-.08),y+d[1]*(q-.08),z],k=len*(i%2?.8:1);
   mane.push(blade(from,[d[0]*(q+k*.42),y+d[1]*(q+k*.42),z-k*.8],r*.8))}
 const chest=[-.24,0,.24].map(x=>blade([x,.05,.86],[x*1.25,-.44+Math.abs(x)*.3,.8],.14));
 const L=cut(T,[
  [where((x,y,z)=>.42-.08*Math.abs((z*4+9)%1-.5)*2+.12*Math.abs(x)-y),DARK,.016,{r:.9}],
  [where((x,y,z)=>Math.max(y+.06-.1*Math.abs((z*4+9)%1-.5),-.2-z)),PALE,.018,{r:.9}],
  [blot(.4,.12,-.72,.2),ROT,.024,{r:.6}],
  a.cut],COAT,{r:.85});
 L.push(a.bones);
 L.push(P(U(.07,mane),DARK,{r:.9,cs:.75}),P(U(.08,chest),PALE,{r:.9,cs:.75}));
 // the back bone has come through
 L.push(P(U(0,[-.22,-.42,-.62,-.82].map((z,i)=>{const y=topOf(T,0,z);return cone([0,y-.06,z],[0,y+.16-i*.015,z-.1],.07)})),BONE,{r:.45,cs:.5}));
 // three claw marks on the haunch
 L.push(P(In(0,Of(T,.03),U(0,[-.08,.04,.16].map(d=>Tu(0,[[.2,.34+d,-.5+d],[.52,.22+d,-.64+d],[.5,.04+d,-.78+d],[.2,-.08+d,-.9+d]],.032))),where((x,y,z)=>.1-x)),INKY,{r:.8,nl:1,cs:.4}));
 // an old trap chain still round the neck
 const at=[0,.52,.99];
 L.push(P(U(0,Array.from({length:13},(_,i)=>{const t=i*Math.PI*2/13,u=[1,0,0],w=[0,.83,-.55],d=[0,1,2].map(j=>u[j]*Math.cos(t)+w[j]*Math.sin(t));
  return To(at.map((v,j)=>v+d[j]*.335),i%2?d:[0,.55,.83],.07,.026)})),'#aab0c4',{r:.3,m:.8,cs:.5}));
 return L;
}
const wSkull=()=>U(.13,El([0,.1,.05],[.33,.3,.3]),El([0,.04,.36],[.2,.16,.34]),Cp([0,.07,.44],[0,.06,.78],.15,.115),two(s=>ball([s*.22,-.03,.14],.15)),
 U(.08,two(s=>Tu(.05,[[s*.31,.24,.2],[s*.17,.3,.34],[s*.04,.2,.43]],[.055,.095,.055]))));
function wHead(){
 const S=Su(.04,wSkull(),two(s=>ball([s*.17,.15,.42],.1)),El([0,-.18,.48],[.23,.15,.42]));
 const L=cut(S,[
  [where((x,y,z)=>Math.max(.34-z,y-.12-.02*Math.sin(x*30))),PALE,.018,{r:.85}],
  [where((x,y,z)=>.24+.5*Math.abs(x)-y),DARK,.022,{r:.9}],
  [where((x,y,z)=>Math.max(y+.045,.22-z)),GUM,-.014,{r:.6,nl:1,cs:.6}]],COAT,{r:.85});
 for(const s of[-1,1]){L.push(P(ball([s*.165,.14,.37],.088),INKY,{r:.4,cs:.5,lk:1}),P(ball([s*.17,.132,.41],.062),HOT,{e:1,cs:.4,lk:1,nl:1}),P(ball([s*.172,.132,.468],.02),'#fff3a0',{e:1,cs:.25,lk:1,nl:1}))}
 L.push(P(U(.05,El([0,.14,.9],[.11,.085,.08]),El([0,.08,.9],[.05,.06,.06])),INKY,{r:.25,cl:.8,cs:.55}));
 L.push(P(U(0,two(s=>cone([s*.11,.0,.76],[s*.125,-.22,.8],.058)),two(s=>cone([s*.165,-.02,.52],[s*.18,-.15,.53],.042)),two(s=>cone([s*.15,-.02,.38],[s*.17,-.11,.38],.034)),[-.045,.045].map(x=>cone([x,-.01,.81],[x,-.095,.83],.032))),'#fff3cc',{r:.2,cl:.9,cs:.35,lk:1}));
 // a scar across the snout and one eye
 L.push(P(Tu(0,[[-.24,.27,.38],[-.13,.235,.52],[0,.215,.6],[.1,.14,.7]].map(([x,y,z])=>{let q=y+.2;while(q>-.2&&S.d(x,q,z)>0)q-=.004;return[x,q+.012,z]}),.022),PINKW,{r:.6,nl:1,cs:.4}));
 // ears: tall, one with a bite out of it
 const ear=(s,torn_)=>{const o=torn_?[[-.13,0],[.12,0],[.14,.17],[.04,.22],[.12,.28],[.05,.46],[-.06,.34],[-.11,.18]]:[[-.13,0],[.12,0],[.14,.2],[.04,.5],[-.1,.2]];
  const at=[s*.23,.31,-.04],rot=[-.35,s*.3,-s*.3];
  return cut(flatOf(Xf(Poly(o,.045,.03),at,rot)),[[flatOf(Xf(Poly([[-.06,.04],[.06,.04],[.06,.15],[.02,.3],[-.05,.16]],.075,.015),[at[0],at[1],at[2]+.02],rot)),PINKW,.006,{r:.7,nl:1,cs:.6}]],DARK,{r:.9,cs:.65})};
 L.push(...ear(-1,false),...ear(1,true));
 // cheek tufts
 L.push(P(U(.05,two(s=>[[[s*.27,.0,.08],[s*.54,-.1,-.08]],[[s*.28,.08,.02],[s*.55,.08,-.2]],[[s*.23,-.08,.1],[s*.38,-.27,-.01]]].map(([a,b])=>blade(a,b,.095)))),COAT,{r:.9,cs:.7}));
 return L;
}
function wJaw(){
 const J=U(.09,El([0,-.05,.26],[.18,.085,.3]),Cp([0,-.05,.3],[0,-.055,.62],.12,.09),two(s=>ball([s*.17,0,.04],.095)));
 const L=cut(J,[[where((x,y,z)=>Math.max(-.02-y,Math.abs(x)-.11,.1-z)),GUM,-.014,{r:.6,nl:1,cs:.6}]],PALE,{r:.8});
 L.push(P(U(0,two(s=>cone([s*.09,.0,.59],[s*.105,.14,.6],.042)),two(s=>cone([s*.13,.0,.4],[s*.14,.08,.4],.03)),[-.04,.04].map(x=>cone([x,.0,.68],[x,.065,.69],.027))),'#fff3cc',{r:.2,cl:.9,cs:.35,lk:1}));
 L.push(P(flatOf(Tu(.05,[[0,-.01,.14],[-.02,.02,.44],[-.07,.015,.62],[-.15,-.05,.66],[-.16,-.14,.65]],[.06,.07,.065,.055,.04])),'#ef5f86',{r:.25,cl:1,cs:.6}));
 return L;
}
function wTail(){
 const t=Tu(.1,[[0,0,0],[0,.02,-.25],[0,-.06,-.56],[0,-.08,-.82]],[.12,.19,.2,.11]);
 const tufts=U(.05,[[[0,.08,-.44],[0,.15,-.86]],[[0,-.06,-.64],[0,-.12,-1.14]],[[.1,-.05,-.48],[.25,-.14,-.86]],[[-.1,-.05,-.48],[-.25,-.14,-.86]],[[0,-.14,-.46],[0,-.35,-.8]]].map(([a,b])=>blade(a,b,.12)));
 return cut(U(.08,t,tufts),[[where((x,y,z)=>z+.76-.07*Math.sin(x*22+y*17)),PALE,.018,{r:.9}],[where((x,y,z)=>Math.abs(z+.24)-.05),ROT,.016,{r:.6}]],DARK,{r:.9,cs:.85});
}
// front: elbow at [0,-.55,-.11], paw .75 under it. hind: knee at [0,-.52,.26], paw .78 under it
function wLegf(){
 const l=U(.1,El([0,-.05,0],[.21,.28,.24]),Tu(.07,[[0,-.12,0],[0,-.55,-.11]],[.18,.12]),blade([0,-.34,-.1],[0,-.54,-.37],.1));
 return cut(l,[[where((x,y,z)=>y+.46),DARK,.018,{r:.9}]],COAT,{r:.85,cs:.8});
}
function wLegf2(){
 const[toes,claws]=paw([0,-.75,.08],1.75,DARK,'#fbf0cf');
 const l=U(.07,ball([0,0,0],.125),Tu(.05,[[0,0,0],[0,-.6,.08]],[.12,.1]),toes);
 return[...cut(l,[[where((x,y,z)=>y+.5+.06*Math.sin(x*28+z*20)),PALE,.018,{r:.9}]],DARK,{r:.9,cs:.75}),claws];
}
function wLegh(){
 const l=U(.12,El([0,-.1,.01],[.21,.32,.32]),Tu(.08,[[0,-.16,.02],[0,-.52,.26]],[.19,.12]));
 return cut(l,[[where((x,y,z)=>y+.42),DARK,.018,{r:.9}]],COAT,{r:.85,cs:.8});
}
function wLegh2(){
 const[toes,claws]=paw([0,-.78,-.22],1.7,DARK,'#fbf0cf');
 const l=U(.07,ball([0,0,0],.13),Tu(.06,[[0,0,0],[0,-.33,-.38],[0,-.65,-.27]],[.125,.095,.09]),blade([0,-.28,-.38],[0,-.38,-.56],.08),toes);
 return[...cut(l,[[where((x,y,z)=>y+.55),PALE,.018,{r:.9}]],DARK,{r:.9,cs:.75}),claws];
}
ZADD('wolf',{head:[wHead,.022,2000,.028],jaw:[wJaw,.019,480,.024],body:[wBody,.027,3000,.03],tail:[wTail,.026,480,.028],legf:[wLegf,.028,320,.028],legf2:[wLegf2,.022,460,.026],legh:[wLegh,.03,320,.028],legh2:[wLegh2,.022,480,.026]});
})();
