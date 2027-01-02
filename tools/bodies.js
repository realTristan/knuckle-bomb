// Rigged monkes. One rest pose per character and outfit; weights come from the distance to each limb's own shape.
// Model faces +z, so its left side is +x. Every bone has zero rotation in the rest pose.
const REST={hands:[[-.98,.84,.16],[.98,.84,.16]],feet:[[-.36,.12,.06],[.36,.12,.06]],tail:[[0,.8,-.28],[.1,.52,-.75],[.34,.52,-1.2],[.6,.84,-1.44],[.82,1.23,-1.34],[.8,1.46,-1.12]]};
// joints follow the same maths monkeParts uses to place limbs
const JOINTS=(()=>{const B_={hips:['',[0,.84,0]],chest:['hips',[0,1.12,0]],head:['chest',[0,1.6,.02]],tail:['hips',[0,.8,-.28]],tail2:['tail',[.34,.52,-1.2]]};
 [['R',-1,0],['L',1,1]].forEach(([n,s,i])=>{
  const a=V(s*.4,1.36,-.02),b=V(...REST.hands[i]),len=a.distanceTo(b),mid=a.clone().lerp(b,.5).add(V(s*.2,-.12,-.14).multiplyScalar(Math.max(.15,1.35-len*.7))),d=b.clone().sub(mid).normalize();
  const h=V(s*.2,.74,0),f=V(...REST.feet[i]),kn=h.clone().lerp(f,.5).add(V(s*.08,.02,.1));
  B_['arm'+n]=['chest',a.toArray()];B_['fore'+n]=['arm'+n,mid.toArray()];B_['hand'+n]=['fore'+n,b.addScaledVector(d,-.26).toArray()];
  B_['leg'+n]=['hips',h.toArray()];B_['shin'+n]=['leg'+n,kn.toArray()];B_['foot'+n]=['shin'+n,[f.x,f.y+.14,f.z-.03]]});
 return B_})();
const BN=['hips','chest','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','tail','tail2'];
const boneList=(names,J)=>names.map(n=>{const[q,p]=J[n],b=q?J[q][1]:[0,0,0];return{n,parent:q||null,p:p.map((v,i)=>+(v-b[i]).toFixed(4))}});
const sstep=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// 0 above a joint, 1 below it, measured across the plane that halves the bend
const bend=(J,a,j,b,w)=>{const A_=V(...J[a][1]),Q_=V(...J[j][1]),C_=V(...b),n=Q_.clone().sub(A_).normalize().add(C_.clone().sub(Q_).normalize()).normalize();return(x,y,z)=>sstep(-w,w,(x-Q_.x)*n.x+(y-Q_.y)*n.y+(z-Q_.z)*n.z)};
// keep the four strongest, as bytes that add up to 255
function packWeights(names,rows,groups){const n=rows.length,si=new Uint8Array(n*4),sw=new Uint8Array(n*4);
 rows.forEach((w,i)=>{const L=Object.entries(w).filter(q=>q[1]>.01).sort((a,b)=>b[1]-a[1]).slice(0,4),t=L.reduce((a,q)=>a+q[1],0);let left=255;
  L.forEach(([k,v],j)=>{const b=Math.round(v/t*255);si[i*4+j]=names.indexOf(k);sw[i*4+j]=b;left-=b});sw[i*4]+=left});
 return{si,sw,groups:groups.map(g=>Float32Array.from(rows,w=>g.reduce((a,k)=>a+(w[k]||0),0)))}}

// the bones of an outfit: everybody's, in the order of BN, and then what moves on it and on who wears it
const rigOf=(fit,who)=>{const J={};for(const n of BN)J[n]=JOINTS[n];return Object.assign(J,CLOTHES[fit]?.bones,WHO[who]?.bones)};
// a chain of bones, each takes over from the one before it at its joint
const soft=(J,L,x,y,z,put)=>{let left=1;for(let i=1;i<L.length;i++){const p=J[L[i-1]][1],q=J[L[i]][1],d=q.map((v,j)=>v-p[j]),k=sstep(-.16,.16,((x-q[0])*d[0]+(y-q[1])*d[1]+(z-q[2])*d[2])/Math.hypot(...d));put(L[i-1],left*(1-k));left*=k}put(L[L.length-1],left)};
function weighBody(limbs,fit,who){return r=>{
 const J=rigOf(fit,who),names=Object.keys(J),beast=fit=='dino'||fit=='shark',n=r.P0.length/3,rows=[];
 const elbow=['R','L'].map(s=>bend(J,'arm'+s,'fore'+s,J['hand'+s][1],.13)),wrist=['R','L'].map((s,i)=>bend(J,'fore'+s,'hand'+s,REST.hands[i],.05));
 const knee=['R','L'].map(s=>bend(J,'leg'+s,'shin'+s,J['foot'+s][1],.1)),tl=bend(J,'tail','tail2',[.58,.84,-1.44],.3);
 for(let i=0;i<n;i++){
  const x=r.P0[i*3],y=r.P0[i*3+1],z=r.P0[i*3+2],tag=r.T0[i],s=x>0?1:0,S_=s?'L':'R',w={},put=(k,v)=>{if(v>0)w[k]=(w[k]||0)+v};
  rows.push(w);
  if(tag=='face'||tag=='hat'){w.head=1;continue}
  if(tag=='glove'){const k=wrist[s](x,y,z);put('hand'+S_,Math.max(.35,k));put('fore'+S_,1-Math.max(.35,k));if(k>.98)delete w['fore'+S_];continue}
  if(tag=='shoe'){w['foot'+S_]=1;continue}
  if(tag[0]=='@'){soft(J,tag.slice(1).split('>'),x,y,z,put);continue}
  if(tag=='pad'){w['arm'+S_]=1;continue}
  if(tag=='shin'){w['shin'+S_]=1;continue}
  const torso=(v)=>{const c=sstep(.86,1.16,y);put('chest',v*c);put('hips',v*(1-c))};
  if(tag=='cape'){torso(1);continue}
  // hangs from the belt and is pushed about by the legs, the left half by the left one
  if(tag=='robe'){const l=.62*sstep(.92,.4,y),q=sstep(-.3,.3,x);torso(1-l);put('legL',l*q);put('legR',l*(1-q));continue}
  if(tag=='suit'){const h=sstep(1.35,1.95,y);put('head',h);torso(1-h);continue}
  if(tag=='spike'&&y>1.72){w.head=1;continue}
  if(beast&&z<-.34&&y<1.45&&(tag=='vest'||tag=='spike')){const t=sstep(-.34,-.75,z),q=sstep(-.8,-1.3,z);torso(1-t);put('tail',t*(1-q));put('tail2',t*q);continue}
  const d={arm:limbs.arms[s].d(x,y,z),leg:limbs.legs[s].d(x,y,z),torso:limbs.torso.d(x,y,z),head:limbs.head.d(x,y,z),tail:limbs.tail.d(x,y,z)};
  if(beast)d.tail=9;if(tag=='hood'||tag=='fur'&&y>1.75&&Math.abs(x)<1.2&&d.arm>.05){w.head=1;continue}
  if(tag=='vest'||tag=='spike'){d.tail=9;if(fit!='dino')d.head=9}
  const lo=Math.min(...Object.values(d)),g={};let t=0;for(const k in d)t+=g[k]=Math.exp(-(d[k]-lo)/.045);
  for(const k in g)g[k]/=t;
  // the shoulder and hip roots hand over to the trunk so sleeves and trousers stretch instead of tearing
  const sh=1-sstep(.34,.56,Math.abs(x)),hp=sstep(.6,.84,y),a=g.arm*(1-sh*.85),l=g.leg*(1-hp*.85);
  torso(g.torso+g.arm-a+g.leg-l);put('head',g.head);
  const e=elbow[s](x,y,z),k=wrist[s](x,y,z);put('arm'+S_,a*(1-e));put('fore'+S_,a*e*(1-k));put('hand'+S_,a*e*k);
  const q=knee[s](x,y,z),f=sstep(.34,.2,y);put('leg'+S_,l*(1-q));put('shin'+S_,l*q*(1-f));put('foot'+S_,l*q*f);
  const u=tl(x,y,z);put('tail',g.tail*(1-u));put('tail2',g.tail*u);
 }
 return packWeights(names,rows,[['armL','armR'],['foreL','foreR'],['handL','handR'],['legL','legR'],['shinL','shinR'],['head'],['chest']]);
}}

// core CHARS: Tank Top, Fuse, Shades, Boom Boom, Loudmouth, Handlebar, Mellow, Old Grump, Slobber. who is somebody in wear.js
const CAST=[{c:TEAM.blue,hat:'helmet',angry:1,mouth:.6},{c:TEAM.pink,hat:'goggles',mouth:.9},{c:'#7c3df0',fur:'#a7a3bd',hat:'shades',eyes:1,mouth:.25},{c:TEAM.lime,fur:'#4a3a6e',hat:'cone',mouth:1.15},
 {c:'#e8352e',fur:'#7d7136',skin:'#4d3f73',who:'loud',angry:1,mouth:.55},{c:'#12b5a6',fur:'#e59a35',skin:'#ffd9ac',who:'tash',mouth:.35},
 {c:'#1fa35a',fur:'#d9571c',skin:'#f0c9a4',who:'dude',lid:.14,brow:-.13,mouth:.2},{c:'#d9a11f',fur:'#34313f',skin:'#6a6183',who:'boss',angry:1,sm:-.5,mouth:.2},
 {c:'#86d11f',fur:'#3f7fd0',skin:'#ffd7ad',who:'slob',mouth:.1,peep:[[.9,-.02,.035],[1.27,.03,-.03]]}];
// place = number of the outfit in FITS of src/core.ts. 5 and the furs have no mesh of their own
const WEAR=[{},{fit:'banana'},{fit:'dino'},{fit:'space',hat:'dome'},{fit:'king',hat:'crown'},null,...['chef','pirate','shark','ninja','rock','wizard','knight','diver','bones','sweep','racer','robot','mech'].map(fit=>({fit,hat:null}))];
function outfit(c,f,limbs){const C=CAST[c],o={...C,...WEAR[f],...REST,hs:['fist','fist'],limbs};if(f==1||f==2)o.hat=c==2?'shades':null;return monkeParts(o).filter(p=>!p.o.op)}
// A fur pattern (src/skins/furs.ts) goes on the fur only, which keeps sk 1. Everything else it may recolour says with sk what
// it is: .1 main (jacket, gloves, shoes, hat), .2 dark (trousers, collar), .3 white (cuffs, soles, grey beards), .4 accent
const roles=(L,c)=>{const C=CAST[c],hex=v=>new T.Color(v).getHexString(),furC=hex(C.fur||'#8a4a22'),own=hex(C.c),
  shades=[.3,.35,.45,.5].map(k=>hex(new T.Color(C.c).lerp(new T.Color('#1c1230'),k).getStyle()));
 return L.map(p=>{const{sk,tag,e,op}=p.o,h=hex(p.c),q=new T.Color(p.c).convertLinearToSRGB(),light=.3*q.r+.6*q.g+.1*q.b;
  if(e||op||sk&&(tag=='fur'||h==furC)||tag=='fur'||h=='1c1230')return p;
  let v=0;if(tag=='face'){if(sk)v=light>.75?.3:.4}
  else if(light>.88)v=.3;else if(h==hex(YEL))v=.4;else if(light<.3||shades.includes(h))v=.2;else if(sk||h==own)v=.1;
  return v?{...p,o:{...p.o,sk:v}}:p})};
const bare=(c,f,limbs)=>{let L=outfit(c,f,limbs).filter(p=>p.o.tag!='hat');if(!f)L=roles(L,c);
 if(f==1)L.forEach(p=>{if(p.o.tag=='vest')p.o.tag='suit'});
 if(f==2){const v=L.filter(p=>p.o.tag=='vest');v.forEach((p,i)=>{if(i>1)p.o.tag=i==3?'spike':'hood'});}
 if(f==4){const v=L.filter(p=>p.o.tag=='vest');v.slice(-4).forEach(p=>p.o.tag='cape')}
 return L};
const hatOf=(c,f)=>{let L=outfit(c,f).filter(p=>p.o.tag=='hat');if(!f)L=roles(L,c);return c==2&&(f==1||f==2)?L.slice(-3):L};

// first person forearm: the wrist bends, and grip + tip curl the fingers from open to fist
const ARMJ={fore:['',[0,0,-.9]],hand:['fore',[0,0,-.18]],grip:['hand',[0,.02,.2]],tip:['grip',[0,.02,.42]],thumb:['hand',[0,-.02,.02]]};
const ARMN=['fore','hand','grip','tip','thumb'];
function armParts(s,C,Fc,o={}){
 const palm=U(.12,Bx([0,0,.03],[.31,.145,.25],.14),Cy([0,0,-.25],[0,0,-.05],.17,.06));
 const fing=[-.215,0,.215].map((x,i)=>{const k=[.93,1,.95][i];return U(.03,Tu(.02,[[x,.02,.17],[x*1.04,.035,.17+.2*k],[x*1.05,.02,.17+.37*k],[x*1.05,-.03,.17+.5*k]],[.104,.108,.105,.096]),Sp([x*1.03,.07,.2],.095))});
 const thumb=Tu(.03,[[-s*.2,-.03,-.06],[-s*.38,-.06,.08],[-s*.43,-.1,.25]],[.11,.112,.1]);
 const glove=(f,t)=>P(f,C,{sk:1,tag:t});
 const L=[glove(U(.04,palm,[-.215,0,.215].map(x=>Sp([x,.02,.17],.1))),'hand'),...fing.map(f=>glove(f,'finger')),glove(thumb,'thumb'),
  P(U(.03,Cy([0,0,-.38],[0,0,-.2],.235,.07)),'#fff6e6',{tag:'hand'}),
  P(U(0,[-.11,.11].map(x=>Tu(0,[[x,.125,-.14],[x,.14,-.03],[x,.135,.09]],.022))),new T.Color(C).lerp(new T.Color('#1c1230'),.35).getStyle(),{tag:'hand',nl:1,cs:.6}),
  P(Tu(.05,[[0,0,-.3],[0,0,-.85],[0,0,-2]],[.175,.235,.26]),Fc,{sk:1,tag:'fore'})];
 if(o.ring)L.push(P(U(0,To([0,0,-.62],[0,0,1],.215,.05),To([0,0,-1.25],[0,0,1],.255,.05)),o.ring,{tag:'fore'}));
 return L}
const weighArm=r=>{const rows=[];for(let i=0;i<r.P0.length/3;i++){const z=r.P0[i*3+2],tag=r.T0[i],w={};rows.push(w);
  if(tag=='fore'){const k=sstep(-.42,-.28,z);w.fore=1-k;w.hand=k}else if(tag=='hand')w.hand=1;
  else if(tag=='thumb'){const k=sstep(-.06,.1,z);w.hand=1-k;w.thumb=k}
  else{const a=sstep(.13,.29,z),b=sstep(.33,.5,z);w.hand=1-a;w.grip=a*(1-b);w.tip=a*b}}
 return packWeights(ARMN,rows,[['fore'],['grip'],['tip'],['thumb']])};

// the jetpack on everybody's back. Nozzles sit over the flames that src/anim.ts draws at x=+-.28, y=.66, z=-.62
function jetParts(){const NAVY='#3d3178',dk='#1c1230',W='#fff6e6',T2=f=>[-1,1].map(f);
 return[P(U(.04,T2(s=>U(.07,Cy([s*.285,.92,-.63],[s*.285,1.5,-.63],.215,.08),El([s*.285,1.48,-.63],[.215,.23,.215]))),Bx([0,1.2,-.5],[.2,.25,.1],.07)),NAVY,{sk:1,r:.5}),
  P(U(0,T2(s=>U(0,To([s*.285,1.405,-.63],[0,1,0],.205,.038),To([s*.285,1.02,-.63],[0,1,0],.205,.03)))),W),
  P(U(0,T2(s=>Cy([s*.285,.82,-.63],[s*.285,.94,-.63],.175,.035))),'#aab4d2',{r:.4,m:.6}),
  P(U(0,T2(s=>Su(.02,Cy([s*.285,.63,-.63],[s*.285,.84,-.63],.225,.03,.14),Cy([s*.285,.5,-.63],[s*.285,.72,-.63],.15,.02)))),dk,{r:.5}),
  P(U(0,T2(s=>Cy([s*.285,.69,-.63],[s*.285,.75,-.63],.15,.01))),'#ff8a1e',{e:1}),
  P(U(0,T2(s=>Xf(Poly([[-.05,-.24],[.17,-.27],[.18,-.07],[-.05,.22]],.04,.035),[s*.5,1.07,-.64],[0,s<0?Math.PI:0,0]))),YEL,{cl:1}),
  P(Cy([0,1.19,-.72],[0,1.19,-.56],.085,.03),YEL,{cl:1}),P(Cy([0,1.19,-.77],[0,1.19,-.7],.04,.012),W)]}
function BODIES(job){
 job('jet',jetParts,.024,.06,5200,{cull:.03});
 CAST.forEach((C,c)=>{
  WEAR.forEach((w,f)=>{
   if(!w)return;
   const limbs={};
   job(`m${c}_${f}`,()=>bare(c,f,limbs),.042,.07,f>5?8700:9000,{cull:.06,bones:boneList(Object.keys(rigOf(w.fit,C.who)),rigOf(w.fit,C.who)),weigh:r=>weighBody(limbs,w.fit,C.who)(r)});
   if(hatOf(c,f).length)job(`t${c}_${f}`,()=>hatOf(c,f),.042,.07,f>5?2400:2000);
  });
  for(const[n,s]of[['L',1],['R',-1]])job(`arm${n}r${c||''}`,()=>roles(armParts(s,C.c,C.fur||'#8a4a22'),c),.028,.06,2600,{cull:.04,bones:boneList(ARMN,ARMJ),weigh:weighArm});
 });
 // the clothes of the road cover the arms, so one pair does for everybody. Colours: glove, sleeve, then what sits on it
 WEAR.forEach((w,f)=>{const a=CLOTHES[w?.fit]?.arm;if(a)for(const[n,s]of[['L',1],['R',-1]])job(`arm${n}r_${f}`,()=>armParts(s,a[0]||'#ffc83d',a[1]||'#f4f1ff').concat(a[2](s)),.028,.06,2600,{cull:.04,bones:boneList(ARMN,ARMJ),weigh:weighArm})});
 // the jetpack on everybody's back
 job('jet',()=>monkeParts({c:'#3a2f66',jet:1}).filter(p=>p.o.tag=='jet'),.026,.07,4600,{cull:.04});
 // sleeves for the dino and space outfits
 for(const[n,s]of[['L',1],['R',-1]]){
  job(`arm${n}r_2`,()=>armParts(s,'#35c46a','#35c46a'),.028,.06,2600,{cull:.04,bones:boneList(ARMN,ARMJ),weigh:weighArm});
  job(`arm${n}r_3`,()=>armParts(s,'#ff6a1e','#f4f1ff',{ring:'#ff6a1e'}),.028,.06,2600,{cull:.04,bones:boneList(ARMN,ARMJ),weigh:weighArm});
 }}
