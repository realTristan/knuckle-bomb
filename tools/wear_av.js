// Twelve more outfits, places 35 to 46 in FITS of src/core.ts, and the ten of the prestiges, places 59 to 68. Read by avatars.js, after bodies.js and wear.js.
// Same toolbox and tags as wear.js. Their bones are moved by src/wear_av.ts
const AVJOB=(()=>{
const GOLD={m:1,cl:1},OWN={keep:1};
const hex=(c,k)=>new T.Color(c).lerp(new T.Color(k<0?'#1c1230':'#ffffff'),Math.abs(k)).getStyle();
const HEAD=(x,y,z)=>[x,y+2.16,z+.1],inHead=f=>(x,y,z)=>f(x,y-2.16,z-.1);
const near=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),dir=(a,b)=>b.map((v,i)=>v-a[i]);
const band=(a,b,t,R,r)=>To(near(a,b,t),dir(a,b),R,r);
const LIMB=s=>{const n=s>0?'L':'R',j=k=>JOINTS[k+n][1];return{arm:[j('arm'),j('fore'),j('hand')],leg:[j('leg'),j('shin'),j('foot')]}};
const both=f=>[-1,1].flatMap(s=>f(s,LIMB(s)));
const strip=(a,b,w,h)=>{const d=V(...dir(a,b)),L=d.length(),x=V(0,1,0).cross(d.normalize());if(x.lengthSq()<.01)x.set(1,0,0);x.normalize();const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,V(0,0,0).crossVectors(d,x),d));return Xf(Bx([0,0,0],[w,h,L/2+h],Math.min(h,.03)),near(a,b,.5),q)};
const ribbon=(pts,w,h=.03)=>U(.05,pts.slice(1).map((p,i)=>strip(pts[i],p,w,h)));
const starD=(x,y,R,k=.5)=>{const a=((Math.atan2(x,y)/(Math.PI*2)*5+5.5)%1-.5)*1.2566,r=Math.hypot(x,y);return(r*Math.cos(a)*(1-k)+Math.abs(Math.sin(a))*r*(k+.28)-R*(1-k))*.8};
const bananaD=(x,y,s=1)=>Math.max(Math.hypot(x,y)-.1*s,.085*s-Math.hypot(x-.025*s,y-.06*s));
const DB=f=>mk((x,y,z)=>z>0?9:f(x,y),[-9,-9,-9,9,9,0]);
const long=(X,r=.05)=>Of(U(.03,X.arms),r),legs_=(X,r=.045)=>In(.03,Of(U(.08,El([0,.84,.02],[.4,.28,.34]),X.legs),r),Bx([0,.6,0],[.9,.4,.9],.03));
const coat=(X,r,y0,y1)=>In(.03,Of(U(.05,X.torso),r),Bx([0,(y0+y1)/2,0],[1,(y1-y0)/2,1],.03));
const suitOf=(X,r=.06)=>U(.05,Of(X.torso,r),long(X,r-.01),Of(U(0,X.legs),r));
const belt=(X,r=.1,y=.86,h=.06)=>In(.02,Of(X.torso,r),Bx([0,y,0],[.9,h,.9],.02));
const front=(X,r,f)=>In(.01,Of(X.torso,r),D2(f)),behind=(X,r,f)=>In(.01,Of(X.torso,r),DB(f));
const bell=(y0,R,top=1.02)=>Cy([0,y0,-.05],[0,top,-.02],R,.05,.43);
const TL=REST.tail,tailOf=(r,n=6)=>Tu(.08,TL.slice(0,n),r);
// a flat slice of space. A band of another colour is its own thin piece cut out with it, so the edge stays clean
const cut=(n,off,w)=>{const L=Math.hypot(...n),[a,b,c]=n.map(v=>v/L);return mk((x,y,z)=>Math.abs(x*a+y*b+z*c-off)-w,[-9,-9,-9,9,9,9])};
const bands=(f,r,list)=>In(.008,Of(f,r),U(0,list.map(q=>cut(...q))));
// rings round a tail, k steps along each piece of it
const rings=(r,t,k=2,n=6)=>U(0,Array.from({length:n-1},(_,i)=>Array.from({length:k},(_,j)=>To(near(TL[i],TL[i+1],(j+.5)/k),dir(TL[i],TL[i+1]),r,t))).flat());
const noise=(x,y,z,k)=>Math.sin(x*k+y*3)*Math.sin(y*k*1.13+z*5)*Math.sin(z*k*.9+x*7);
// eyelids on one bone, shut for a blink. src/wear_av.ts keeps them away the rest of the time
const LID={lid:['head',HEAD(0,.18,.5)]};
const lids=X=>{const{p_,hd,Sk,o}=X;for(const[s,i]of[[-1,0],[1,1]]){if(s>0&&o.who=='boss')continue;const k=o.peep?.[i]?.[0]||1,ey=El([s*.225,.18,.5],[.205*k,.255*k,.17*k]);
 p_(hd(In(.01,Of(ey,.058),Pl([0,0,-1],-.5))),hex(Sk,-.1),{tag:'@lid',e:1,nl:1,cs:.5});
 p_(hd(In(.008,Of(ey,.07),D2((x,y)=>Math.max(Math.abs(y-.13+.9*(x-s*.225)**2)-.022,Math.abs(x-s*.225)-.17*k)))),'#1c1230',{tag:'@lid',e:1,nl:1,cs:.45})}};
// rings of wool, fur or straw that stick out
const tufts=(c,R,n,len,r,down=.6)=>ring(n,(a,i)=>{const l=len*(.75+rnd(i*7+n)*.5),x=Math.sin(a),z=Math.cos(a);return Cp([c[0]+x*R[0],c[1],c[2]+z*R[1]],[c[0]+x*(R[0]+l*(1-down*.6)),c[1]-l*down,c[2]+z*(R[1]+l*(1-down*.6))],r,.012)});

const NEW={};
// a crash test target: a black disc with two yellow quarters, facing +z before it is turned
const dummy=(R,at,rot,o)=>[P(Xf(Cy([0,0,-.022],[0,0,.012],R,.007),at,rot),'#2b2740',{cs:.5,...o}),
 P(Xf(In(0,Cy([0,0,-.005],[0,0,.024],R-.022,.004),U(0,Bx([R/2,R/2,.01],[R/2,R/2,.08],0),Bx([-R/2,-R/2,.01],[R/2,R/2,.08],0))),at,rot),'#ffc414',{cs:.4,nl:1,...o})];
// ---------- Yeti ----------
NEW.yeti={suit:1,glove:'#7fb6e6',shoe:'#7fb6e6',sole:'#eef4ff',cuff:'#eef4ff',plain:1,
 bones:{...LID,ice:['head',HEAD(0,-.62,.55)]},
 arm:['#7fb6e6','#eef4ff',s=>[P(U(.05,[0,1,2].flatMap(j=>ring(9,a=>Cp([Math.cos(a)*.21,Math.sin(a)*.21,-.45-j*.36],[Math.cos(a)*(.36+j*.01),Math.sin(a)*(.36+j*.01),-.68-j*.36],.09,.012)))),'#eef4ff',{sk:1,tag:'fore'}),P(U(.01,[-.17,0,.17].map(x=>Cp([x,.1,.42],[x*1.05,.02,.62],.05,.006))),'#ffffff',{tag:'hand'})]],
 make(X){const{p_,hd,cran,fh}=X,w='#eef4ff',F={sk:1};
  p_(suitOf(X,.09),w,{...F,tag:'vest'});
  p_(U(.04,tufts([0,1.47,-.02],[.4,.34],13,.3,.11,.75),tufts([0,1.24,-.02],[.44,.36],11,.22,.09,.85)),w,{...F,tag:'vest'});
  p_(U(.04,tufts([0,.82,0],[.42,.36],13,.24,.09,.9)),w,{...F,tag:'robe'});
  both((s,l)=>[p_(U(.05,Sp([s*.54,1.4,-.03],.24),[0,1,2,3,4].map(i=>Cp([s*(.52+i*.04),1.5-i*.04,-.2+i*.1],[s*(.78+i*.03),1.52-i*.1,-.3+i*.13],.1,.012))),w,{...F,tag:'pad'}),
   p_(U(.04,tufts(near(l.leg[1],l.leg[2],.62),[.17,.17],9,.2,.085,.9)),w,{...F,tag:'vest'}),
   p_(U(.01,[-1,0,1].map(i=>Cp([s*.36+i*.1+s*.04,.14,.42],[s*.36+i*.12+s*.05,.05,.58],.05,.008))),'#ffffff',{tag:'shoe',cs:.6})]);
  p_(In(.02,Of(X.torso,.135),D2((x,y)=>Math.hypot(x/.25,(y-1.02)/.34)*.25-.25+.02*Math.sin(Math.atan2(x,y-1)*11))),'#9cc4ee',{tag:'vest',cs:.7});
  const hood=Su(.05,hd(U(.12,Of(cran,.17),Sp([0,.62,-.1],.4))),fh(.66,.98));
  p_(hood,w,{...F,tag:'hood'});p_(hd(U(.05,[-1,0,1].map(i=>Cp([i*.16,.82,.2],[i*.34,1.16-Math.abs(i)*.1,.12],.16,.012)),[-1,1].flatMap(s=>[0,1,2].map(i=>Cp([s*.72,.1-i*.22,.15],[s*1.02,-.04-i*.27,.08],.15,.012))))),w,{...F,tag:'hood'});
  p_(hd(In(.03,Of(To([0,-.02,.54],[0,0,1],.62,.085),0),Pl([0,-1,0],.6))),'#8fa9c9',{tag:'hood',cl:.4});
  p_(hd(U(0,[-.34,-.15,.15,.34].map((x,i)=>Cp([x,.74-x*x*.5,.6-x*x*.4],[x,.62-x*x*.5-(i%3?0:.05),.72-x*x*.4],.055,.008)))),'#ffffff',{tag:'hood',cs:.6});
  p_(hd(U(.04,[-1,1].map(s=>Tu(.03,[[s*.54,.56,.06],[s*.86,.74,.05],[s*1.02,1.04,.1],[s*.9,1.26,.22]],[.17,.13,.08,.02])))),'#b7a98c',{tag:'hood',sk:1});
  p_(hd(U(.02,[-.26,-.09,.08,.25].map((x,i)=>Cp([x,-.7,.52-x*x*.4],[x,-.9-(i%2)*.1,.5-x*x*.4],.065,.008)))),'#bfeaff',{tag:'@ice',cl:1});
  p_(tailOf(.125),w,{...F,tag:'fur'});p_(U(.03,Sp(TL[5],.2),[0,1,2,3,4,5].map(i=>Cp(TL[5],[TL[5][0]+Math.cos(i*1.05)*.28,TL[5][1]+Math.sin(i*1.05)*.28,TL[5][2]],.09,.012))),w,{...F,tag:'fur'});
  lids(X)}};
// ---------- Vampire ----------
NEW.vampire={flat:1,neat:1,glove:'#f4f1ff',shoe:'#1f1a2e',sole:'#c1143c',cuff:'#c1143c',plain:1,
 bones:{...LID,cp1:['chest',[0,1.5,-.4]],cp2:['cp1',[0,.95,-.62]]},
 arm:['#f4f1ff','#241c38',s=>[P(U(.03,Cy([0,0,-.72],[0,0,-.46],.31,.04,.25)),'#c1143c',{sk:1,tag:'fore'}),P(U(.01,ring(9,a=>Sp([Math.cos(a)*.22,Math.sin(a)*.22,-.4],.06))),'#fff6e6',{tag:'fore'}),P(U(0,Sp([0,.28,-.6],.045)),'#ffc83d',{...GOLD,tag:'fore'})]],
 make(X){const{p_,hd,cran,skin}=X,k='#241c38',r='#c1143c';
  p_(legs_(X,.045),'#1f1a2e',{sk:1,tag:'vest'});
  p_(coat(X,.045,.8,1.62),'#fff6e6',{sk:1,tag:'vest'});
  p_(Su(.02,coat(X,.075,.78,1.4),D2((x,y)=>Math.abs(x)-.55*Math.max(0,y-1.02))),r,{sk:1,tag:'vest'});
  p_(U(0,[0,1,2].map(i=>Sp([0,.84+i*.1,.45-.004*i],.034))),'#ffc83d',{...GOLD,tag:'vest',cs:.6});
  p_(U(.05,Su(.03,coat(X,.1,.86,1.62),D2((x,y)=>Math.abs(x)-.2-.12*Math.max(0,y-1.1))),long(X,.06)),k,{sk:1,tag:'vest'});
  p_(U(.03,both((s)=>[strip([s*.22,1.5,.4],[s*.2,.96,.47],.07,.022)])),r,{sk:1,tag:'vest'});
  p_(U(.04,[0,1,2].map(i=>El([0,1.36-i*.1,.44-.004*i],[.17-.035*i,.07,.07]))),'#fff6e6',{tag:'cape'});p_(Sp([0,1.4,.52],.07),'#ff2f55',{cl:1,tag:'cape',cs:.6});
  p_(strip([-.22,1.38,.41],[0,1.06,.49],.016,.012),'#ffc83d',{m:1,tag:'vest',cs:.4,nl:1});p_(strip([.22,1.38,.41],[0,1.06,.49],.016,.012),'#ffc83d',{m:1,tag:'vest',cs:.4,nl:1});p_(Su(.01,Cy([0,1.04,.47],[0,1.04,.53],.085,.02),Sp([0,1.04,.57],.05)),'#ffc83d',{...GOLD,tag:'vest',cs:.6});
  // the cape: black with a red lining, wide enough to show past both arms, cut into bat wing points
  const shell=(R0,R1,t)=>Su(.02,In(.02,Cy([0,.22,-.2],[0,1.55,-.08],R0,.05,R1),Pl([0,0,1],-.2)),Cy([0,.04,-.2],[0,1.7,-.08],R0-t,.02,R1-t),Bx([0,.35,-1.1],[.13,.55,.7],.08),
   [-1.05,-.62,-.24,.24,.62,1.05].map(x=>Cy([x,.22,-1.9],[x,.22,.3],.2,.02)));
  const T_={sk:1,tag:'@cp1>cp2',cs:.7};p_(shell(1.26,.48,.1),k,T_);p_(shell(1.175,.41,.065),r,{...T_,nl:1});
  // a collar taller than manners allow, red side to the front
  const fan=(s,pts,d,z)=>Xf(Poly(pts.map(([x,y])=>[s*x,y]),d,.03),[0,0,z],[-.06,0,0]);
  p_(U(.03,[-1,1].map(s=>fan(s,[[.06,1.46],[.7,2.02],[1.42,2.74],[1.24,2.2],[1.28,2.04],[1.04,1.74],[1.0,1.46]],.045,-.47))),k,{sk:1,tag:'cape'});
  p_(U(.02,[-1,1].map(s=>fan(s,[[.14,1.54],[.72,2.07],[1.28,2.6],[1.14,2.14],[1.16,2.02],[.94,1.76],[.9,1.54]],.025,-.41))),r,{tag:'cape',cl:.4});
  p_(U(.04,To([0,1.52,-.05],[0,1,.14],.37,.08),[-1,1].map(s=>Sp([s*.3,1.52,.22],.09))),k,{sk:1,tag:'cape'});
  // hair combed back hard: a point on the forehead, comb marks, three locks that flick up behind, grey at the temples, sideburns
  const peak=D2((x,y)=>Math.min(Math.hypot((Math.abs(x)-.31)/.36,(y-.27)/.4)*.34-.34,y+.05+0*x));
  const H_=Su(.03,In(.03,Of(cran,.085),Pl([0,-1,.5],-.36)),peak);
  const locks=[-1,0,1].map(i=>Tu(.05,[[i*.2,.72,.42],[i*.34,.9-Math.abs(i)*.08,.02],[i*.46,.82-Math.abs(i)*.14,-.42],[i*.62,.74-Math.abs(i)*.2,-.86]],[.07,.13,.09,.012]));
  p_(hd(U(.07,H_,locks)),'#1b1430',{sk:1,r:.6,tag:'hood'});
  // three comb marks and grey temples, each a piece of its own
  p_(hd(bands(U(.07,H_,locks),.016,[[[1,0,0],0,.028],[[1,0,0],.3,.028],[[1,0,0],-.3,.028]])),'#4a3a72',{sk:1,r:.6,tag:'hood',nl:1,cs:.7});
  p_(hd(In(.008,Of(H_,.022),U(0,[-1,1].map(s=>Bx([s*.8,.3,.08],[.24,.14,.4],.05))))),'#d9d6ea',{sk:1,r:.6,tag:'hood',nl:1,cs:.7});
  p_(hd(U(.02,[-1,1].map(s=>Tu(.02,[[s*.64,.4,.38],[s*.66,.08,.46],[s*.56,-.18,.56]],[.09,.06,.006])))),'#1b1430',{sk:1,r:.4,tag:'hood'});
  p_(hd(U(0,[-1,1].map(s=>Cp([s*.1,-.31,.75],[s*.105,-.48,.75],.042,.004)))),'#ffffff',{tag:'face',cs:.45});
  p_(tailOf(.12),k,{sk:1,tag:'fur'});p_(Xf(Poly([[0,0],[.2,.16],[.16,.04],[.28,-.02],[.08,-.06],[0,-.2],[-.08,-.06],[-.28,-.02],[-.16,.04],[-.2,.16]],.03,.02),TL[5],[0,.6,0]),r,{tag:'fur',cs:.6});
  lids(X)}};
// ---------- Mummy ----------
// strips wound round, [way, how far, half width]: some lighter than what is under them, some older
const LIGHT=[[[.25,1,0],.52,.05],[[-.2,1,.1],.86,.055],[[.3,1,-.1],1.14,.045],[[-.35,1,0],1.5,.05]],OLD=[[[-.25,1,0],.34,.04],[[.2,1,.15],.68,.035],[[-.3,1,0],1.02,.035],[[.35,1,0],1.34,.04]];
NEW.mummy={suit:1,glove:'#e0d3ac',shoe:'#d3c39a',sole:'#a8946e',cuff:'#efe6c9',plain:1,
 bones:{...LID,e1:['head',HEAD(.34,.4,-.7)],e2:['e1',HEAD(.52,.06,-.98)],f1:['foreL',[.9,.94,.02]],g1:['foreR',[-.9,.94,.02]],h1:['hips',[-.34,.84,.3]]},
 arm:['#e0d3ac','#e0d3ac',s=>[P(U(.01,[0,1,2,3,4,5].map(i=>To([0,0,-.42-i*.19],[(i&1?.22:-.16),(i%3-1)*.12,1],.23+i*.006,.04))),'#efe6c9',{sk:1,tag:'fore'}),P(ribbon([[s*.2,-.06,-.6],[s*.36,-.3,-.72],[s*.34,-.52,-.92]],.07,.02),'#efe6c9',{sk:1,tag:'fore'})]],
 make(X){const{p_,hd,cran,skin,C}=X,W_={sk:1};
  p_(suitOf(X,.06),'#dccda4',{...W_,tag:'vest'});
  p_(bands(suitOf(X,.06),.022,LIGHT),'#f4ecd2',{...W_,tag:'vest',cs:.7,nl:1});p_(bands(suitOf(X,.06),.02,OLD),'#b7a077',{...W_,tag:'vest',cs:.7,nl:1});
  const all=U(.1,Of(cran,.085),Of(skin,.06)),slit=U(.08,Xf(El([0,0,0],[.52,.25,.6]),[0,.18,.78],[0,0,.1]));
  p_(hd(Su(.035,all,slit)),'#dccda4',{...W_,tag:'hood'});
  p_(hd(Su(.02,bands(all,.018,[[[.1,1,0],.76,.06],[[-.15,1,.1],-.26,.055],[[.4,1,.2],-.75,.06]]),slit)),'#f4ecd2',{sk:1,tag:'hood',cs:.7,nl:1});p_(hd(Su(.02,bands(all,.016,[[[-.35,1,0],.64,.035],[[.3,1,0],-.36,.04],[[-.5,1,-.3],0,.04]]),slit,Pl([0,0,-1],-.35))),'#b7a077',{sk:1,tag:'hood',cs:.7,nl:1});
  p_(hd(In(.02,Of(all,.035),Xf(Bx([0,0,0],[1.3,.075,1.3],.03),[0,.55,0],[.1,0,-.3]))),'#efe6c9',{sk:1,tag:'hood'});
  p_(hd(In(.02,Of(all,.03),Xf(Bx([0,0,0],[1.3,.065,1.3],.03),[0,-.5,0],[-.15,0,.2]))),'#d3c39a',{sk:1,tag:'hood'});
  p_(ribbon([HEAD(.3,.42,-.68),HEAD(.46,.3,-.9),HEAD(.54,.04,-1)],.1,.025),'#efe6c9',{sk:1,tag:'@e1>e2'});p_(ribbon([HEAD(.54,.04,-1),HEAD(.6,-.3,-1.04),HEAD(.54,-.6,-.98)],.08,.022),'#e0d3ac',{sk:1,tag:'@e2'});
  for(const[s,n]of[[1,'f1'],[-1,'g1']])p_(ribbon([[s*.9,.94,.04],[s*.98,.62,0],[s*.92,.34,-.06]],.07,.022),'#efe6c9',{sk:1,tag:'@'+n});
  p_(ribbon([[-.34,.86,.36],[-.46,.52,.46],[-.4,.22,.44]],.085,.024),'#efe6c9',{sk:1,tag:'@h1'});
  p_(belt(X,.115,.86,.06),'#a8946e',{tag:'cape'});p_(front(X,.12,(x,y)=>Math.hypot(x/.14,(y-1.3)/.17)*.14-.14),'#ffc83d',{...GOLD,tag:'vest',cs:.6});p_(front(X,.14,(x,y)=>Math.hypot(x/.06,(y-1.3)/.09)*.06-.06),'#2fd6b4',{cl:1,tag:'vest',cs:.45});
  p_(front(X,.125,(x,y)=>Math.max(Math.abs(Math.abs(x)-.22)-.07,Math.abs(y-1.34+.35*Math.abs(x))-.028)),'#ffc83d',{...GOLD,tag:'vest',cs:.5,nl:1});
  p_(tailOf(.125),'#dccda4',{...W_,tag:'fur'});p_(rings(.132,.022),'#f4ecd2',{sk:1,tag:'fur',cs:.6,nl:1});p_(ribbon([TL[5],near(TL[5],[.2,1.2,-1.2],.8),[.06,.92,-1.24]],.06,.022),'#efe6c9',{sk:1,tag:'fur'});
  lids(X)}};
// ---------- Samurai ----------
NEW.samurai={suit:1,glove:'#2a2544',shoe:'#2a2544',sole:'#ffc83d',cuff:'#ffc83d',plain:1,
 bones:{...LID,flag:['chest',[0,3.18,-.66]],sword:['hips',[.48,.92,.1]]},
 arm:['#2a2544','#3d3760',s=>[P(U(.02,[0,1,2].map(i=>Xf(Bx([0,0,0],[.17,.05,.15],.04),[0,.25+i*.012,-.5-i*.34],[.03,0,0]))),'#c2262e',{cl:1,sk:1,tag:'fore'}),P(U(0,[0,1,2,3].map(i=>To([0,0,-.34-i*.34],[0,0,1],.215+i*.014,.028))),'#ffc83d',{...GOLD,tag:'fore'})]],
 make(X){const{p_,hd,K,C,cran,skin}=X,red='#c2262e',g='#ffc83d',dk='#2a2544',L={sk:1,cl:.35};
  p_(suitOf(X,.05),dk,{sk:1,tag:'vest'});
  const cu=In(.04,Of(U(.05,X.torso,El([0,1.22,.1],[.34,.3,.32])),.095),Bx([0,1.18,0],[1,.34,1],.05));p_(cu,red,{...L,tag:'vest'});p_(bands(cu,.012,[[[0,1,0],1.02,.018],[[0,1,0],1.16,.018]]),dk,{sk:1,tag:'vest',cs:.6,nl:1});
  p_(U(0,In(.01,Of(cu,.022),Bx([0,1.5,0],[1,.035,1],.01)),In(.01,Of(cu,.022),Bx([0,.87,0],[1,.035,1],.01))),g,{...GOLD,tag:'vest'});
  p_(In(.01,Of(cu,.035),D2((x,y)=>bananaD(x,y-1.3,1.2))),g,{...GOLD,tag:'vest',cs:.5});
  p_(belt(X,.13,.84,.06),'#f4f1ff',{sk:1,tag:'cape'});p_(U(.03,Sp([.04,.84,.5],.085),[-1,1].map(s=>strip([.04,.82,.5],[.04+s*.13,.6,.54],.045,.025))),'#f4f1ff',{tag:'robe',cs:.8});
  // plates round the hips
  p_(U(0,ring(6,a=>Xf(Bx([0,0,.5],[.19,.2,.045],.05),[0,.62,-.02],[-.16,a+.52,0]))),red,{...L,tag:'robe'});p_(U(0,ring(6,a=>Xf(Bx([0,.02,.545],[.18,.022,.02],.012),[0,.62,-.02],[-.16,a+.52,0]))),dk,{tag:'robe',cs:.7,nl:1});p_(U(0,ring(6,a=>Xf(Bx([0,-.19,.5],[.2,.035,.06],.025),[0,.62,-.02],[-.16,a+.52,0]))),g,{...GOLD,tag:'robe'});
  both((s,l)=>{const e=l.arm[1],k=l.leg[1],pl=(i,f)=>Xf(f,[s*(.66+.075*i),1.56-.17*i,-.02],[0,0,-s*(.5+.16*i)]);
   p_(U(0,[0,1,2].map(i=>pl(i,Bx([0,0,0],[.14,.065,.34],.045)))),red,{...L,tag:'pad'});p_(U(0,[0,1,2].map(i=>pl(i,Bx([.13,-.02,0],[.03,.06,.36],.025)))),g,{...GOLD,tag:'pad'});
   p_(U(.03,Cy(near(e,l.arm[2],.3),near(e,l.arm[2],.86),.23,.04,.27)),red,{...L,tag:'vest'});p_(band(e,l.arm[2],.84,.27,.035),g,{...GOLD,tag:'vest'});
   p_(U(.04,Cy(near(k,l.leg[2],.15),near(k,l.leg[2],.82),.215,.04,.19),Sp([k[0],k[1],k[2]+.12],.12)),red,{...L,tag:'vest',cf:(x,y,z)=>Math.abs(Math.abs(x)-.34)<.045&&z>.1?g:red})});
  // the helmet: a ribbed bowl, neck guard in three steps, and horns
  const bowl=In(.04,Of(cran,.14),Pl([0,-1,0],-.43));K(bowl,'#a51d28',{sk:1,cl:.5});
  const step=(i)=>Su(.02,Cy([0,.38-i*.19,-.06],[0,.52-i*.19,-.04],.99+i*.1,.03,.86+i*.08),Cy([0,.2-i*.19,-.06],[0,.75,-.04],.8+i*.09,.02,.74+i*.08),Bx([0,.3,.86],[1.5,1,.72],.05));
  [0,1,2].forEach(i=>{K(step(i),red,{sk:1,cl:.35});K(In(.01,Of(step(i),.012),Bx([0,.39-i*.19,0],[1.6,.028,1.6],.008)),g,GOLD)});
  K(U(.02,[-1,1].map(s=>Xf(Bx([0,0,0],[.06,.2,.15],.05),[s*.89,.42,.34],[0,s*.7,-s*.3]))),red,{sk:1,cl:.7});K(U(0,[-1,1].map(s=>Sp([s*.93,.42,.44],.055))),g,GOLD);
  K(In(.02,Of(cran,.22),Bx([0,.49,.7],[.62,.05,.42],.03)),dk,{cl:1});
  K(U(.04,[-1,1].map(s=>Tu(.03,[[s*.08,.68,.76],[s*.36,.8,.74],[s*.58,1.06,.64],[s*.62,1.4,.52],[s*.5,1.58,.46]],[.085,.105,.085,.055,.012]))),g,{...GOLD,sk:1});
  K(Cy([0,.68,.72],[0,.7,.86],.16,.04),g,GOLD);K(Sp([0,.7,.87],.075),'#ff3b3b',{cl:1,cs:.6});K(Sp([0,.98,-.04],.1),g,GOLD);
  p_(hd(In(.02,Of(skin,.045),Pl([0,1,0],-.5),Pl([0,0,-1],-.3))),'#a51d28',{sk:1,cl:.8,tag:'face',cs:.7});
  // swords and a banner
  p_(U(0,Cp([.54,1.02,.34],[.72,.44,-.62],.062,.05),Cp([.62,.96,.34],[.76,.5,-.4],.045,.038)),'#3a2450',{cl:1,tag:'@sword',cs:.7});p_(U(0,To([.552,1.06,.41],[-.16,.55,.78],.07,.04),Sp([.52,1.24,.66],.055),Sp([.62,1.12,.54],.045)),g,{...GOLD,tag:'@sword',cs:.6});p_(U(0,Cp([.55,1.08,.43],[.52,1.22,.63],.043),Cp([.62,1.0,.4],[.62,1.11,.53],.035)),'#f4f1ff',{tag:'@sword',cs:.5});
  p_(U(.02,Cp([0,1.2,-.46],[0,1.9,-.64],.045),Cp([0,1.9,-.64],[0,3.44,-.66],.04),Cp([0,3.34,-.66],[.6,3.34,-.66],.028)),'#8a5a2c',{tag:'cape',cs:.8});p_(Sp([0,3.5,-.66],.075),g,{...GOLD,tag:'cape',cs:.7});
  const fl=Bx([.33,2.86,-.66],[.27,.47,.03],.02);p_(fl,C,{sk:1,tag:'@flag'});p_(U(0,[-1,1].map(q=>In(.005,Of(fl,.012),mk((x,y,z)=>Math.max(bananaD(x-.33,y-2.92,2.1),-q*(z+.66)),[-9,-9,-9,9,9,9])))),'#ffe14a',{tag:'@flag',cs:.6});
  p_(tailOf(.125),dk,{sk:1,tag:'fur'});p_(U(0,[1,2,3,4].map(i=>To(TL[i],dir(TL[i-1],TL[i+1]),.13,.04))),red,{sk:1,cl:.35,tag:'fur',cs:.7});p_(Sp(TL[5],.15),g,{...GOLD,tag:'fur'});
  lids(X)}};
// ---------- Astronaut chef ----------
NEW.astrochef={suit:1,glove:'#ff6a1e',shoe:'#c3cbe0',sole:'#6a7088',cuff:'#c3cbe0',plain:1,
 bones:{...LID,orb:['chest',[0,1.9,0]],pan:['hips',[-.52,.9,.12]]},
 arm:['#ff6a1e','#fffaf0',s=>[P(U(.01,To([0,0,-.44],[0,0,1],.22,.07),To([0,0,-1.1],[0,0,1],.255,.05)),'#c3cbe0',{m:1,tag:'fore'}),P(U(.02,Cy([0,0,-1.02],[0,0,-.76],.29,.05)),'#fffaf0',{sk:1,tag:'fore'}),P(U(0,[0,1].map(i=>Sp([s*(-.07+i*.14),.28,-.9],.04))),'#ff6a1e',{cl:1,tag:'fore'})]],
 make(X){const{p_,hd,K,C,cran}=X,w='#fffaf0',o='#ff6a1e';
  p_(suitOf(X,.095),w,{sk:1,tag:'vest'});
  p_(front(X,.115,(x,y)=>Math.max(Math.abs(x-.2+.14*(y-1.15))-.013,Math.abs(y-1.2)-.28)),'#b9b2d6',{tag:'vest',cs:.6,nl:1});
  p_(U(0,[0,1,2].flatMap(i=>[-.12,.12].map(x=>Sp([x,1.04+i*.15,.46-.014*i],.046)))),o,{cl:1,tag:'vest',cs:.6});
  p_(In(.03,Of(U(.12,X.torso,El([0,.66,.06],[.44,.4,.36])),.125),D2((x,y)=>Math.hypot(Math.max(0,Math.abs(x)-.2),Math.max(0,Math.abs(y-.65)-.16))-.1)),C,{sk:1,tag:'robe'});
  p_(In(.01,Of(U(.12,X.torso,El([0,.66,.06],[.44,.4,.36])),.145),D2((x,y)=>Math.max(Math.hypot(x,y-.62)-.11,.075-Math.hypot(x,y-.62)))),w,{tag:'robe',cs:.6});
  p_(belt(X,.14,.88,.045),'#c3cbe0',{m:1,tag:'cape'});p_(U(.02,To([0,1.53,0],[0,1,.08],.47,.1)),'#c3cbe0',{m:1,sk:1,tag:'cape'});
  p_(U(.04,Sp([0,1.4,.46],.09),[-1,1].map(s=>strip([s*.02,1.38,.5],[s*.17,1.17,.54],.065,.025))),'#e3264a',{sk:1,tag:'cape'});
  both((s,l)=>[p_(U(0,[.4,.6].map(t=>band(l.arm[0],l.arm[1],t,.235,.035)),[.55,.75].map(t=>band(l.leg[1],l.leg[2],t,.215,.04))),o,{tag:'vest'}),p_(El([s*.6,1.42,.02],[.14,.14,.14]),'#3558c8',{cl:1,tag:'pad'})]);
  // the helmet stays open so he can taste, and wears the tall hat on top
  const shell=Su(.02,Sp([0,.08,-.02],1.0),Sp([0,.08,-.02],.92)),hole=El([0,.02,.95],[.72,.68,.8]);
  K(Su(.04,shell,hole,Bx([0,-1.06,0],[1.3,.34,1.3],.05)),w,{sk:1,cl:1});
  K(In(.02,Of(shell,.04),Su(.02,El([0,.02,.95],[.82,.78,.9]),El([0,.02,.95],[.69,.65,.9]))),o,{cl:1});
  K(U(.02,[-1,1].map(s=>Cy([s*.92,.04,-.04],[s*1.1,.04,-.04],.22,.06))),'#c3cbe0',{m:1});
  K(Cy([0,.94,-.06],[0,1.24,-.07],.44,.04,.46),w,{sk:1});K(In(.01,Of(Cy([0,.94,-.06],[0,1.24,-.07],.44,.04,.46),.015),Bx([0,1.04,0],[1,.05,1],.01)),C);
  K(U(.1,El([0,1.38,-.08],[.52,.24,.5]),ring(6,a=>Sp([Math.cos(a)*.36,1.4,-.08+Math.sin(a)*.34],.22)),Sp([.06,1.52,-.08],.24)),w,{sk:1});
  // lunch is still in orbit
  const egg=[1.34,2.5,0];p_(Di(El(egg,[.21,.055,.18]),(x,y,z)=>.018*Math.sin(x*31)*Math.sin(z*27),.03),'#ffffff',{cl:1,tag:'@orb',cs:.6});p_(Sp([egg[0],egg[1]+.05,egg[2]],.085),'#ffb31f',{cl:1,tag:'@orb',cs:.6});
  p_(Sp([-1.32,1.85,.1],.15),'#e3353a',{cl:1,tag:'@orb',cs:.7});p_(U(0,ring(4,a=>Cp([-1.32,2.0,.1],[-1.32+Math.cos(a)*.09,1.98,.1+Math.sin(a)*.09],.025,.008))),'#35a84a',{tag:'@orb',cs:.4});
  p_(Su(.015,Cp([.1,1.75,-1.32],[-.12,1.66,-1.34],.07,.1),Sp([-2,0,0],.01)),'#f08a2e',{cl:1,tag:'@orb',cs:.6});p_(Cp([.1,1.75,-1.32],[.24,1.82,-1.31],.035,.015),'#35a84a',{tag:'@orb',cs:.5});
  p_(strip([-.6,.9,.12],[-.66,.62,.12],.035,.03),'#3a2450',{tag:'@pan',cs:.6});p_(Su(.02,Xf(Cy([0,-.04,0],[0,.04,0],.22,.03),[-.7,.4,.12],[0,0,1.5]),Xf(Cy([0,.0,0],[0,.1,0],.17,.02),[-.7,.4,.12],[0,0,1.5])),'#4b4668',{m:1,tag:'@pan',cs:.6});
  p_(tailOf(.125),w,{sk:1,tag:'fur'});p_(U(0,[1,2,3].map(i=>To(TL[i],dir(TL[i-1],TL[i+1]),.138,.042))),o,{tag:'fur'});p_(Sp(TL[5],.16),'#c3cbe0',{m:1,tag:'fur'});
  lids(X)}};
// ---------- Beekeeper ----------
const BEES=[[.98,2.75],[1.2,2.0],[1.05,1.5],[.85,3.15]];
NEW.beekeeper={suit:1,glove:'#c98f46',shoe:'#6b4a2a',sole:'#3f2c1c',cuff:'#a5713a',plain:1,
 bones:{...LID,...Object.fromEntries(BEES.map(([r,y],i)=>['bee'+(i+1),['chest',[r,y,0]]])),can:['hips',[.5,.88,.16]],s1:['can',[.66,.86,.3]],s2:['can',[.66,.86,.3]]},
 arm:['#c98f46','#f3ead0',s=>[P(U(.03,Cy([0,0,-.78],[0,0,-.3],.24,.04,.34)),'#c98f46',{sk:1,tag:'fore'}),P(To([0,0,-.78],[0,0,1],.335,.035),'#a5713a',{tag:'fore'}),P(Xf(Bx([0,0,0],[.12,.02,.14],.02),[0,.27,-1.15],[.03,.2,0]),'#d9952f',{tag:'fore'})]],
 make(X){const{p_,hd,K,cran}=X,c='#f3ead0',br='#a5713a',straw='#e8c46a';
  p_(suitOf(X,.085),c,{sk:1,tag:'vest'});
  p_(front(X,.1,(x,y)=>Math.abs(x)-.022),'#8a7a5c',{tag:'vest',cs:.5,nl:1});
  p_(belt(X,.13,.87,.06),br,{sk:1,tag:'cape'});p_(Bx([0,.87,.49],[.09,.075,.04],.025),'#ffc83d',{...GOLD,tag:'cape',cs:.6});
  p_(front(X,.115,(x,y)=>{const h=(cx,cy)=>{const a=Math.abs(x-cx),b=Math.abs(y-cy);return Math.max(a*.866+b*.5,b)-.072};return Math.min(h(.2,1.28),h(.2,1.135),h(.075,1.208))}),'#ffb01f',{cl:1,tag:'vest',cs:.45});
  both((s,l)=>[p_(Sp([l.arm[1][0]+s*.08,l.arm[1][1],l.arm[1][2]-.1],.16),br,{tag:'vest'}),p_(In(.01,Of(U(0,X.legs),.11),D2((x,y)=>Math.hypot((x-s*.31)/.11,(y-.46)/.1)*.1-.1)),br,{tag:'vest',cs:.6}),p_(band(l.leg[1],l.leg[2],.72,.21,.05),br,{tag:'vest'})]);
  // a hat with a veil all round
  K(U(.06,Cy([0,.6,-.02],[0,.68,-.02],1.1,.04),El([0,.8,-.02],[.64,.4,.62])),straw,{sk:1});
  K(U(0,[.78,.95].map(q=>To([0,.685,-.02],[0,1,0],q,.018))),'#cda24d',{sk:1,nl:1,cs:.6});
  K(Cy([0,.68,-.02],[0,.84,-.02],.65,.03,.63),br);
  // the net itself is drawn by src/wear_av.ts. Here only four seams hold its hem
  K(U(0,[.95,2.2,4.1,5.33].map(a=>Cp([Math.sin(a)*1.02,.62,Math.cos(a)*.99-.02],[Math.sin(a)*.8,-.6,Math.cos(a)*.76-.02],.018))),'#5b5374',{nl:1,cs:.7});
  K(To([0,-.6,-.02],[0,1,0],.8,.022),'#5b5374',{nl:1,cs:.7});K(To([0,.6,-.02],[0,1,0],1.06,.04),br);
  p_(U(.04,To([0,1.52,0],[0,1,.1],.42,.1)),c,{sk:1,tag:'cape'});
  // the smoker, and who it is for
  p_(Cy([.6,.62,.18],[.62,.9,.18],.14,.04),'#c3cbe0',{m:1,tag:'@can',cs:.7});p_(U(.02,Cy([.62,.9,.18],[.66,1.0,.3],.1,.02,.035),strip([.58,.68,.04],[.56,.86,.02],.05,.03)),'#8a5a2c',{tag:'@can',cs:.6});
  [1,2].forEach(i=>p_(U(.04,Sp([.68,1.04,.33],.075),Sp([.73,1.07,.33],.05)),'#d9d2e6',{tag:'@s'+i,cs:.8}));
  BEES.forEach(([r,y],i)=>{const t='@bee'+(i+1),o=[r,y,0],q=(a,b,c_)=>[o[0]+a,o[1]+b,o[2]+c_];
   p_(El(o,[.09,.085,.13]),'#ffcb1f',{cl:1,tag:t,cs:.45,cf:(x,yy,z)=>Math.floor((z+5)/.055)&1?'#1c1230':'#ffcb1f'});p_(Sp(q(0,.02,.13),.062),'#1c1230',{cl:1,tag:t,cs:.45});p_(U(0,[-1,1].map(s=>Xf(El([0,0,0],[.085,.016,.055]),q(s*.09,.09,-.01),[0,s*.4,s*.5]))),'#eafaff',{e:1,tag:t,cs:.45})});
  p_(tailOf(.125),c,{sk:1,tag:'fur'});p_(Sp(TL[5],.16),br,{tag:'fur'});
  lids(X)}};
// ---------- Disco ball head ----------
const BALL=[0,.12,-.02],facet=inHead((x,y,z)=>{const X_=x-BALL[0],Y=y-BALL[1],Z=z-BALL[2],la=Math.asin(Math.max(-1,Math.min(1,Y/Math.hypot(X_,Y,Z))))/.23+20,row=Math.floor(la),n=Math.max(5,Math.round(27*Math.cos((row-19.5)*.23))),lo=(Math.atan2(X_,Z)/6.2832+1)*n,col=Math.floor(lo);
 if(la-row<.1||lo-col<.1)return'#4a4a6e';const q=rnd(row*31+col%n*7);return q>.93?'#ff8ad4':q>.86?'#7cf2ff':q>.6?'#ffffff':q>.3?'#c9d2ee':'#939dc4'});
NEW.disco={suit:1,glove:'#fffaf0',shoe:'#ffc83d',sole:'#b0367f',cuff:'#ffc83d',plain:1,
 bones:{ball:['head',HEAD(...BALL)],...Object.fromEntries([[1.08,.55,.35],[-1.12,.2,.25],[.6,1.12,.3],[-.72,.92,.4],[.95,-.38,.5]].map((p,i)=>['spk'+(i+1),['head',HEAD(...p)]]))},
 arm:['#fffaf0','#7c3df0',s=>[P(U(.04,Cy([0,0,-.7],[0,0,-.42],.33,.04,.22)),'#fffaf0',{sk:1,tag:'fore'}),P(U(0,[0,1,2,3,4,5].map(i=>Sp([(i%2?.07:-.07),.25+i*.004,-.85-i*.14],.04))),'#ffc83d',{...GOLD,tag:'fore'})]],
 make(X){const{p_,hd,C}=X,v='#7c3df0',w='#fffaf0',g='#ffc83d';
  p_(suitOf(X,.06),v,{sk:1,cl:.4,tag:'vest'});
  p_(front(X,.08,(x,y)=>Math.abs(x)-.3*(y-1.02)),'#8a4a22',{tag:'vest',cs:.7,nl:1});
  p_(U(.03,both((s)=>[strip([s*.02,1.02,.44],[s*.27,1.5,.37],.045,.03),Xf(Poly([[s*.1,1.56],[s*.52,1.44],[s*.24,1.26]],.03,.02),[0,0,.38],[0,s*.28,0])])),w,{sk:1,tag:'cape'});
  p_(strip([-.22,1.42,.4],[0,1.14,.47],.018,.016),g,{...GOLD,tag:'vest',cs:.4,nl:1});p_(strip([.22,1.42,.4],[0,1.14,.47],.018,.016),g,{...GOLD,tag:'vest',cs:.4,nl:1});p_(Xf(In(.01,El([0,0,0],[.11,.11,.05]),mk((x,y)=>starD(x,y,.1),[-9,-9,-9,9,9,9])),[0,1.1,.49]),g,{...GOLD,tag:'vest',cs:.5});
  p_(belt(X,.12,.87,.07),w,{tag:'cape'});p_(Cy([0,.87,.44],[0,.87,.51],.11,.02),g,{...GOLD,tag:'cape',cs:.6});
  both((s,l)=>[p_(Cy(near(l.leg[1],l.leg[2],.25),near(l.leg[1],l.leg[2],1),.17,.05,.35),v,{sk:1,cl:.4,tag:'shin'}),p_(band(l.leg[1],l.leg[2],.98,.31,.045),g,{...GOLD,tag:'shin'})]);
  p_(hd(Sp(BALL,.98)),'#c9d2ee',{m:1,tag:'@ball',cs:.5,cf:facet});
  p_(hd(U(.02,Cy([0,1.06,-.02],[0,1.2,-.02],.17,.03),To([0,1.3,-.02],[0,0,1],.1,.035))),'#ffc83d',{...GOLD,tag:'hood'});
  const ball=Sp(BALL,.98),two=k=>(x,y)=>Math.min(starD(x-.34,y-.22,k),starD(x+.34,y-.22,k));
  p_(hd(In(.008,Of(ball,.045),D2((x,y)=>Math.min(two(.37)(x,y),Math.max(Math.abs(x)-.15,Math.abs(y-.25)-.03))))),g,{cl:1,tag:'face',cs:.5});
  p_(hd(In(.006,Of(ball,.065),D2(two(.27)))),'#2a1c48',{cl:1,tag:'face',cs:.45,nl:1});p_(hd(In(.005,Of(ball,.08),D2((x,y)=>Math.max(two(.2)(x,y),Math.abs((Math.abs(x)-.34)+.6*(y-.24)+.05)-.022)))),'#ffffff',{e:1,tag:'face',cs:.4,nl:1});
  const grin=(x,y)=>Math.max((Math.hypot(x/.34,(y+.25)/.22)-1)*.2,y+.27-.3*x*x);
  p_(hd(In(.008,Of(ball,.04),D2((x,y)=>grin(x,y)-.032))),'#1c1230',{tag:'face',cs:.5});p_(hd(In(.006,Of(ball,.058),D2(grin))),'#ffffff',{tag:'face',cs:.45,nl:1});
  [[1.08,.55,.35],[-1.12,.2,.25],[.6,1.12,.3],[-.72,.92,.4],[.95,-.38,.5]].forEach((q,i)=>p_(hd(Xf(U(.006,[0,1,2,3].map(j=>Xf(Cp([0,0,0],[0,.17,0],.028,.004),[0,0,0],[0,0,j*1.5708]))),q)),'#ffffff',{e:1,tag:'@spk'+(i+1),cs:.4,nl:1}));
  p_(tailOf(.125),v,{sk:1,tag:'fur'});p_(rings(.135,.026,1),g,{sk:1,m:1,tag:'fur',cs:.6,nl:1});p_(Sp(TL[5],.18),'#c9d2ee',{m:1,tag:'fur',cs:.6})}};
// ---------- Cardboard robot ----------
const CB='#c99a5b';
NEW.cardboard={suit:1,glove:'#b88546',shoe:'#c99a5b',sole:'#8a6236',cuff:'#c3cbe0',plain:1,
 bones:{...LID,key:['chest',[0,1.2,-.52]],needle:['chest',[-.2,1.2,.5]],flap:['chest',[0,.84,-.44]]},
 arm:['#b88546','#c3cbe0',s=>[P(U(0,Array.from({length:8},(_,i)=>To([0,0,-.4-i*.17],[0,0,1],.225,.065))),'#c3cbe0',{m:1,tag:'fore'}),P(Bx([0,0,-.58],[.3,.28,.2],.04),CB,{sk:1,tag:'fore'}),P(Bx([0,.285,-.58],[.31,.012,.07],.006),'#e8d39a',{cl:1,tag:'fore'})]],
 make(X){const{p_,hd,K,C}=X,B_={sk:1},tp='#ecd9a0',ink='#3a2a24';
  p_(U(.05,long(X,.035),Of(U(0,X.legs),.035),X.torso),'#9aa6c6',{cl:.4,sk:1,tag:'vest'});
  both((s,l)=>p_(U(0,[.3,.55,.8].map(t=>band(l.leg[1],l.leg[2],t,.19,.022))),'#6f7899',{tag:'vest',nl:1,cs:.7}));
  p_(Bx([0,1.17,0],[.54,.4,.44],.045),CB,{...B_,tag:'cape'});p_(Bx([0,.74,.0],[.47,.13,.39],.035),CB,{...B_,tag:'cape'});p_(Bx([0,.89,0],[.42,.03,.35],.02),ink,{tag:'cape'});
  p_(U(0,Bx([0,1.57,0],[.12,.014,.45],.008),Bx([0,1.4,.445],[.12,.18,.012],.008),Bx([0,1.4,-.445],[.12,.18,.012],.008)),tp,{cl:1,tag:'cape',cs:.7});
  p_(Cy([-.2,1.2,.43],[-.2,1.2,.47],.17,.015),'#fff6e6',{tag:'cape',cs:.6});p_(To([-.2,1.2,.47],[0,0,1],.17,.028),ink,{tag:'cape',cs:.5});p_(strip([-.2,1.19,.5],[-.2,1.33,.5],.018,.012),'#e3264a',{tag:'@needle',cs:.35,nl:1});
  [[.13,1.28,'#e3264a'],[.33,1.28,'#2f6df6'],[.13,1.09,'#35c46a'],[.33,1.09,'#ffcb1f']].forEach(([x,y,c])=>p_(Su(.01,Cy([x,y,.43],[x,y,.51],.078,.02),To([x,y,.52],[0,0,1],.04,.012)),c,{cl:1,tag:'cape',cs:.5}));
  p_(U(0,[.955,.99,1.025].map(y=>Bx([.05,y,.443],[.24,.01,.008],.004))),ink,{tag:'cape',cs:.45,nl:1});
  p_(Bx([0,.72,-.45],[.3,.16,.022],.01),CB,{...B_,tag:'@flap'});
  p_(U(.02,Cy([0,1.2,-.42],[0,1.2,-.62],.05,.02),[-1,1].map(s=>To([s*.15,1.2,-.64],[0,0,1],.12,.045))),'#c3cbe0',{m:1,tag:'@key',cs:.7});
  both((s,l)=>{const k=l.leg[1],e=l.arm[1];p_(Xf(Bx([0,0,0],[.25,.22,.3],.035),[s*.6,1.43,-.02],[0,0,-s*.28]),CB,{...B_,tag:'pad'});p_(Xf(Bx([0,.225,0],[.08,.012,.31],.006),[s*.6,1.43,-.02],[0,0,-s*.28]),tp,{cl:1,tag:'pad',cs:.7});
   const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),V(...dir(e,l.arm[2])).normalize());p_(Xf(Bx([0,0,0],[.23,.23,.18],.035),near(e,l.arm[2],.6),q),CB,{...B_,tag:'vest'});
   p_(Bx([k[0]+s*.03,.34,.06],[.21,.17,.2],.035),CB,{...B_,tag:'shin'});p_(Cy([k[0]+s*.03,.38,.25],[k[0]+s*.03,.38,.29],.075,.015),s>0?'#2f6df6':'#e3264a',{cl:1,tag:'shin',cs:.6})});
  // the head is a box with a window cut out. It flies off
  const b=Bx([0,.1,-.04],[.88,.8,.8],.06),hole=Bx([0,.0,.9],[.64,.6,.75],.06);K(Su(.02,b,Bx([0,.08,-.04],[.8,.72,.72],.04),hole,Bx([0,-1.12,0],[1.4,.46,1.4],.02)),CB,B_);
  K(Su(.01,Bx([0,0,.76],[.73,.69,.022],.012),Bx([0,0,.76],[.64,.6,.2],.06)),ink,{nl:1});
  K(U(0,Bx([0,.905,-.04],[.14,.012,.82],.006),Bx([0,.66,.765],[.14,.24,.012],.006),Bx([0,.55,-.845],[.14,.35,.012],.006)),tp,{cl:1,cs:.7});
  K(U(0,[-1,1].map(s=>Cy([s*.86,.12,-.04],[s*1.02,.12,-.04],.2,.04))),'#c3cbe0',{m:1});K(U(0,[-1,1].map(s=>Cy([s*1.0,.12,-.04],[s*1.08,.12,-.04],.1,.025))),'#e3264a',{cl:1});
  K(Xf(Poly([[0,.2],[.14,.02],[.055,.02],[.055,-.18],[-.055,-.18],[-.055,.02],[-.14,.02]],.016,.008),[.885,.5,-.25],[0,1.5708,0]),ink,{nl:1,cs:.5});
  K(Xf(Bx([0,0,0],[.24,.012,.28],.006),[-.52,.93,.1],[0,.3,.16]),CB,B_);
  K(U(.01,Tu(.01,[[.34,.88,-.1],[.4,1.2,-.1],[.58,1.3,-.08]],.04),Tu(.01,[[-.3,.88,-.2],[-.3,1.34,-.2]],.035)),'#f4f1ff',{cf:(x,y)=>Math.floor(y*11)&1?'#e3264a':'#ffffff'});K(Cy([.56,1.3,-.08],[.66,1.33,-.08],.11,.02),'#2f6df6',{cl:1,cs:.6});K(Cy([-.3,1.34,-.2],[-.3,1.44,-.2],.13,.02),'#e3264a',{cl:1,cs:.6});
  p_(U(.01,TL.slice(1).map((p,i)=>strip(TL[i],near(TL[i],p,.86),.11,.11))),CB,{...B_,tag:'fur'});p_(Sp(TL[5],.14),C,{cl:1,tag:'fur'});
  lids(X)}};
// ---------- Scarecrow ----------
const STRAW='#f0cd5e';
NEW.scarecrow={flat:1,glove:'#c9a066',shoe:'#6b4a2a',sole:'#3f2c1c',cuff:'#c9a066',plain:1,
 bones:{...LID,crow:['chest',[1.26,1.53,-.16]],wingL:['crow',[1.36,1.71,-.18]],wingR:['crow',[1.16,1.71,-.18]]},
 arm:['#c9a066','#c2392f',s=>[P(U(.02,ring(13,(a,i)=>Cp([Math.cos(a)*.2,Math.sin(a)*.2,-.5],[Math.cos(a)*(.28+rnd(i)*.08),Math.sin(a)*(.28+rnd(i)*.08),-.22-rnd(i+3)*.1],.04,.008))),STRAW,{tag:'fore'}),P(To([0,0,-.52],[0,0,1],.22,.05),'#8a6236',{tag:'fore'}),P(Xf(Bx([0,0,0],[.12,.02,.14],.02),[0,.25,-1.05],[.03,.2,0]),'#2f6df6',{tag:'fore'})]],
 make(X){const{p_,hd,K,C,cran,skin}=X,den='#3f62a8',rope='#d9b470';
  const shirt=U(.04,coat(X,.055,.8,1.62),long(X,.055));p_(shirt,'#c2392f',{sk:1,tag:'vest'});
  p_(bands(shirt,.014,[[[0,1,0],1.12,.022],[[0,1,0],1.38,.022],[[1,0,0],-.52,.022],[[1,0,0],-.34,.022],[[1,0,0],.34,.022],[[1,0,0],.52,.022]]),'#7c1f2c',{sk:1,tag:'vest',cs:.6,nl:1});
  p_(U(0,Cp([-1.24,1.5,-.18],[1.42,1.5,-.18],.05,.05)),'#7a5230',{tag:'cape',cs:.7});p_(U(0,To([1.1,1.5,-.18],[1,0,0],.055,.025),To([-1.1,1.5,-.18],[1,0,0],.055,.025)),rope,{tag:'cape',cs:.6});
  p_(U(.04,legs_(X,.065),In(.02,Of(X.torso,.085),D2((x,y)=>Math.max(Math.abs(x)-.25,y-1.24,.7-y)))),den,{sk:1,tag:'vest'});
  p_(U(0,[-1,1].map(s=>In(.01,Of(X.torso,.095),D2((x,y)=>Math.max(Math.abs(x-s*(.22+.12*(y-1.24)))-.045,1.18-y))))),den,{tag:'vest'});p_(U(0,[-1,1].map(s=>Sp([s*.21,1.22,.47],.045))),'#ffc83d',{...GOLD,tag:'vest',cs:.6});
  p_(front(X,.105,(x,y)=>Math.max(Math.abs(x+.09)-.085,Math.abs(y-1.04+.3*x)-.085)),'#e8a03a',{tag:'vest',cs:.6});
  p_(belt(X,.115,.87,.04),rope,{tag:'cape',cf:(x,y,z)=>Math.sin(x*40+y*60)>0?rope:'#b08c4a'});p_(U(.02,Sp([.12,.87,.48],.07),[-1,1].map(s=>Tu(.01,[[.12,.86,.5],[.12+s*.09,.68,.52],[.12+s*.07,.52,.5]],.028))),rope,{tag:'robe',cs:.7});
  const st=(c,R,n,l,d,t)=>p_(U(.02,tufts(c,R,n,l,.045,d)),STRAW,{sk:1,tag:t,cs:.8});
  st([0,1.55,-.02],[.34,.3],17,.28,.55,'cape');st([0,.72,0],[.4,.34],13,.17,.9,'robe');
  both((s,l)=>{st(near(l.leg[1],l.leg[2],.84),[.14,.14],11,.2,.75,'shin');st(near(l.arm[1],l.arm[2],.6),[.17,.17],9,.2,.7,'vest');p_(band(l.leg[1],l.leg[2],.8,.19,.035),rope,{tag:'shin'});p_(In(.01,Of(U(0,X.legs),.09),Bx([s*.3,.46+s*.06,.25],[.1,.09,.2],.02)),s>0?'#e8a03a':'#c2392f',{tag:'vest'})});
  // sewn on nose and grin
  p_(hd(Cp([0,-.1,.72],[0,-.13,.96],.085,.012)),'#f08a2e',{cl:.5,tag:'face',cs:.5});
  p_(hd(In(.005,Of(skin,.04),D2((x,y)=>Math.min(...[-.3,-.22,.22,.3].map(u=>Math.max(Math.abs(x-u)-.012,Math.abs(y+.36-.9*(Math.abs(u)-.18)**1)-.06)))))),'#3a2a24',{tag:'face',cs:.4,nl:1});
  // the hat has been out in all weathers
  const A=f=>Xf(f,[0,.02,-.04],[-.08,0,.08]),felt='#8a6236';
  K(A(U(.1,Cy([0,.5,0],[0,.6,0],1.06,.045),Tu(.1,[[0,.6,0],[.02,.98,-.04],[.14,1.3,-.14],[.46,1.38,-.24]],[.6,.38,.2,.06]))),felt,{sk:1});
  K(A(In(.02,Of(El([0,.72,0],[.57,.25,.57]),.02),Bx([0,.72,0],[1,.065,1],.02))),C,{sk:1});K(A(Xf(Bx([0,0,0],[.13,.12,.03],.01),[-.22,.96,.38],[-.35,-.5,.15])),'#e8a03a',{cs:.6});
  K(A(U(.02,ring(19,(a,i)=>Cp([Math.sin(a)*.66,.54,Math.cos(a)*.66],[Math.sin(a)*(1.08+rnd(i)*.16),.34-rnd(i+4)*.1,Math.cos(a)*(1.08+rnd(i)*.16)],.045,.008)).filter((q,i)=>i>2&&i<17))),STRAW,{sk:1,cs:.8});
  // a crow who is not scared at all
  const q=[1.26,1.53,-.16],at=(x,y,z)=>[q[0]+x,q[1]+y,q[2]+z],k='#231c3a';
  p_(U(.05,El(at(0,.16,0),[.14,.16,.2]),Sp(at(0,.34,.1),.115),Cp(at(0,.14,-.14),at(0,.06,-.38),.07,.02)),k,{sk:1,cl:.7,tag:'@crow',cs:.6});
  p_(Cp(at(0,.33,.18),at(0,.3,.34),.05,.008),'#ffb01f',{cl:1,tag:'@crow',cs:.45});p_(U(0,[-1,1].map(s=>Sp(at(s*.075,.37,.17),.038))),'#ffffff',{tag:'@crow',cs:.35,nl:1});p_(U(0,[-1,1].map(s=>Sp(at(s*.092,.372,.19),.02))),'#1c1230',{tag:'@crow',cs:.3,nl:1});
  for(const[s,n]of[[1,'L'],[-1,'R']])p_(U(.02,El(at(s*.14,.16,-.04),[.045,.12,.17]),Cp(at(s*.15,.12,-.12),at(s*.16,.04,-.3),.04,.01)),'#3a3060',{cl:.7,tag:'@wing'+n,cs:.5});
  p_(U(0,[-1,1].map(s=>Cp(at(s*.05,.03,0),at(s*.06,-.06,.05),.02))),'#ffb01f',{tag:'@crow',cs:.4,nl:1});
  p_(tailOf(.122),den,{sk:1,tag:'fur'});p_(Sp(TL[5],.13),den,{sk:1,tag:'fur'});p_(U(.02,[0,1,2,3,4,5,6].map(i=>Cp(TL[5],[TL[5][0]+(rnd(i)-.5)*.5,TL[5][1]+(rnd(i+7)-.4)*.4,TL[5][2]+(rnd(i+3)-.3)*.4],.05,.008))),STRAW,{sk:1,tag:'fur',cs:.8});
  lids(X)}};
// ---------- Snow globe ----------
const GC=[0,.14,.02],flakeAt=i=>{const a=i*2.4;return[Math.sin(a)*(.6+rnd(i)*.25),GC[1]-.5+rnd(i+2)*1.1,GC[2]+Math.cos(a)*(.6+rnd(i)*.25)]};
NEW.snowglobe={suit:1,glove:'#e3264a',shoe:'#6b4a2a',sole:'#f4f8ff',cuff:'#fffaf0',plain:1,
 bones:{...LID,...Object.fromEntries(Array.from({length:8},(_,i)=>['fk'+(i+1),['head',HEAD(...flakeAt(i))]]))},
 arm:['#e3264a','#2f8a58',s=>[P(U(.03,Array.from({length:12},(_,i)=>Sp([Math.cos(i*.524)*.22,Math.sin(i*.524)*.22,-.46],.085))),'#fffaf0',{sk:1,tag:'fore'}),P(U(0,[0,1,2].map(i=>To([0,0,-.85-i*.18],[0,0,1],.238+i*.006,.028))),'#fffaf0',{tag:'fore',nl:1})]],
 make(X){const{p_,hd,C}=X,gr='#2f8a58',w='#fffaf0',red='#e3264a',wood='#8a3f2c';
  const knit=U(.04,coat(X,.06,.8,1.62),long(X,.06));p_(knit,gr,{sk:1,tag:'vest'});
  p_(bands(knit,.014,[[[0,1,0],.94,.028],[[0,1,0],1.3,.028]]),w,{sk:1,tag:'vest',cs:.6,nl:1});p_(bands(knit,.012,[[[0,1,0],1.01,.018],[[0,1,0],1.23,.018]]),red,{sk:1,tag:'vest',cs:.6,nl:1});
  p_(front(X,.082,(x,y)=>{const a=Math.atan2(x,y-1.12),r=Math.hypot(x,y-1.12),k=((a/1.0472)%1+1.5)%1-.5;return Math.max(r-.11,Math.abs(Math.sin(k*1.0472))*r-.018)}),w,{tag:'vest',cs:.45,nl:1});
  p_(legs_(X,.055),'#3a3f6e',{sk:1,tag:'vest'});p_(belt(X,.08,.8,.05),w,{sk:1,tag:'cape'});
  both((s,l)=>p_(U(.03,tufts(near(l.leg[1],l.leg[2],.9),[.17,.17],12,.07,.08,.3)),w,{sk:1,tag:'shin'}));
  // the stand the globe sits on, with its brass plate
  p_(U(.03,Cy([0,1.34,0],[0,1.47,.01],.76,.05,.68),Cy([0,1.47,.01],[0,1.62,.02],.62,.04,.58),To([0,1.62,.02],[0,1,0],.58,.05)),wood,{sk:1,cl:.5,tag:'cape'});
  p_(In(.01,Of(Cy([0,1.34,0],[0,1.47,.01],.76,.05,.68),.02),D2((x,y)=>Math.max(Math.abs(x)-.23,Math.abs(y-1.4)-.048))),'#ffc83d',{...GOLD,tag:'cape',cs:.6});
  p_(U(.06,ring(13,(a,i)=>Sp([Math.cos(a)*.54,1.65+rnd(i)*.02,.02+Math.sin(a)*.54],.085+rnd(i+3)*.03))),'#f4faff',{cl:.4,tag:'cape'});
  for(const[x,z,h]of[[.62,-.3,.36],[-.56,-.42,.46],[-.74,-.12,.28]])p_(U(.02,[0,1,2].map(i=>Cy([x,1.66+i*h*.24,z],[x,1.66+h*.4+i*h*.26,z],h*(.34-i*.07),.012,.01))),'#1f7a48',{tag:'cape',cs:.5});
  // glints. The glass itself is added in the game
  const on=(a,b,r=1.09)=>[GC[0]+Math.sin(a)*Math.cos(b)*r,GC[1]+Math.sin(b)*r,GC[2]+Math.cos(a)*Math.cos(b)*r];
  p_(hd(U(.005,Tu(.005,[on(-.95,.35),on(-.85,.62),on(-.55,.84)],[.012,.032,.012]),Sp(on(-1.0,.14),.026),Tu(.005,[on(.85,-.28),on(.72,-.46),on(.55,-.56)],[.008,.02,.008]))),'#ffffff',{e:1,nl:1,tag:'hood',cs:.45});
  p_(hd(Cy([0,GC[1]+1.04,GC[2]],[0,GC[1]+1.13,GC[2]],.15,.03,.08)),'#c3cbe0',{m:1,tag:'hood'});
  Array.from({length:8},(_,i)=>p_(hd(Sp(flakeAt(i),.032+rnd(i+11)*.022)),'#ffffff',{e:1,nl:1,tag:'@fk'+(i+1),cs:.4}));
  p_(tailOf(.12),w,{sk:1,tag:'fur'});p_(rings(.132,.03,2),red,{sk:1,tag:'fur',cs:.6,nl:1});p_(Sp(TL[5],.17),w,{sk:1,tag:'fur'});
  lids(X)}};
// ---------- Plush toy ----------
// dashes of thread along a line on the surface of f, seen from the front or the back
const stitch=(f,r,pts)=>In(.004,Of(f,r),mk((x,y,z)=>{if(z<0)return 9;let d=9;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,along=(x-a[0])*ux+(y-a[1])*uy,perp=Math.abs((y-a[1])*ux-(x-a[0])*uy),end=Math.max(-along,along-L),m=((along/.13)%1+1)%1-.5;
  d=Math.min(d,Math.max(perp-.012,end),Math.max(perp-.055,end,Math.abs(m)*.13-.018))}return d},[-9,-9,-9,9,9,9]));
NEW.plush={suit:1,glove:'#d9925a',shoe:'#d9925a',sole:'#f29ab4',cuff:'#f7e0bd',plain:1,
 bones:{...tailBones('chest')},
 arm:['#d9925a','#d9925a',s=>[P(U(.01,[0,1,2,3,4,5,6,7].map(i=>Bx([0,.265,-.42-i*.17],[.018,.018,.045],.01))),'#5a2f22',{tag:'fore',nl:1}),P(Xf(Bx([0,0,0],[.14,.025,.15],.02),[-s*.06,.255,-1.0],[.03,.4,0]),'#6fb7d9',{tag:'fore'}),P(Cy([0,0,-.52],[0,0,-.36],.25,.06),'#f7e0bd',{sk:1,tag:'fore'})]],
 make(X){const{p_,hd,C,cran,fh,skin}=X,f='#d9925a',cr='#f7e0bd',th='#5a2f22';
  const body=suitOf(X,.1);p_(body,f,{sk:1,tag:'vest'});
  p_(In(.02,Of(X.torso,.125),D2((x,y)=>Math.hypot(x/.29,(y-1.02)/.4)*.29-.29)),cr,{tag:'vest'});
  p_(stitch(X.torso,.145,[[0,1.4],[0,.66]]),th,{tag:'vest',cs:.4,nl:1});
  p_(In(.01,Of(X.torso,.14),D2((x,y)=>Math.max(Math.abs(x-.2)-.12,Math.abs(y-.9-.2*x)-.11))),'#6fb7d9',{tag:'vest',cs:.6});p_(stitch(X.torso,.16,[[.07,.99],[.31,1.04],[.34,.83],[.1,.78],[.07,.99]]),th,{tag:'vest',cs:.4,nl:1});
  p_(U(.06,[[-.47,1.02,.14,.085],[-.52,.95,.16,.07],[-.5,1.09,.18,.06],[-.55,1.04,.1,.06]].map(q=>Sp(q.slice(0,3),q[3]))),'#ffffff',{sk:1,tag:'cape',cs:.6});
  const hood=Su(.05,hd(U(.1,Of(cran,.13),Sp([0,.3,-.1],.64))),fh(.68,.98));p_(hood,f,{sk:1,tag:'hood'});
  p_(stitch(hd(U(.1,Of(cran,.13),Sp([0,.3,-.1],.64))),.022,[[0,3.2],[0,2.72]]),th,{tag:'hood',cs:.4,nl:1});
  p_(hd(U(.02,[-1,1].map(s=>Xf(El([0,0,0],[.34,.36,.14]),[s*.86,.62,-.06],[0,0,-s*.4])))),f,{sk:1,tag:'hood'});p_(hd(U(.02,[-1,1].map(s=>Xf(El([0,0,0],[.22,.24,.06]),[s*.87,.63,.07],[0,0,-s*.4])))),'#f29ab4',{tag:'hood'});
  // two odd buttons for eyes
  for(const[s,r,c]of[[-1,.19,'#3a2450'],[1,.215,'#2f6df6']]){const x=s*.235,y=.16;p_(hd(Su(.012,Cy([x,y,.56],[x,y,.71],r,.04),Cy([x,y,.69],[x,y,.8],r*.66,.02),[-1,1].flatMap(a=>[-1,1].map(b=>Sp([x+a*r*.24,y+b*r*.24,.7],.03))))),c,{cl:1,tag:'face',cs:.45});
   p_(hd(U(.004,Cp([x-r*.24,y-r*.24,.705],[x+r*.24,y+r*.24,.705],.018),Cp([x-r*.24,y+r*.24,.705],[x+r*.24,y-r*.24,.705],.018))),cr,{tag:'face',cs:.35,nl:1});p_(hd(Sp([x-r*.45,y+r*.45,.715],.035)),'#ffffff',{e:1,tag:'face',cs:.35,nl:1})}
  p_(hd(In(.005,Of(skin,.05),D2((x,y)=>Math.min(...[-.24,.24].map(u=>Math.max(Math.abs(x-u*1.2)-.014,Math.abs(y+.33)-.065)),Math.max(Math.abs(y+.33)-.012,Math.abs(x)-.31))))),th,{tag:'face',cs:.4,nl:1});
  // a bow that trails when he runs
  p_(U(.03,[-1,1].map(s=>Xf(El([0,0,0],[.21,.13,.08]),[s*.2,1.5,.42],[0,s*.3,s*.35])),Sp([0,1.46,.48],.09)),C,{sk:1,cl:.5,tag:'cape'});
  for(const[s,n]of[[-1,'a'],[1,'b']])p_(ribbon([[s*.05,1.42,.5],[s*.17,1.2,.56],[s*.24,.96,.56]],.07,.022),C,{sk:1,tag:`@${n}1>${n}2`});
  p_(tailOf(.13),f,{sk:1,tag:'fur'});p_(U(0,[1,2,3,4].map(i=>To(TL[i],dir(TL[i-1],TL[i+1]),.135,.018))),th,{tag:'fur',cs:.5,nl:1});p_(Xf(Bx([0,0,0],[.022,.14,.11],.01),[TL[3][0]+.16,TL[3][1]-.04,TL[3][2]]),'#fffaf0',{tag:'fur',cs:.6});
 }};
function tailBones(p){return{a1:[p,[-.05,1.42,.5]],a2:['a1',[-.17,1.2,.56]],b1:[p,[.05,1.42,.5]],b2:['b1',[.17,1.2,.56]]}}
// ---------- Statue ----------
const leaf=(a,b,r)=>{const m=near(a,b,.5),d=V(...dir(a,b)),L=d.length();return Xf(El([0,0,0],[r,L/2,r*.45]),m,new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))};
NEW.statue={flat:1,glove:'#b9bdca',shoe:'#a4a9b8',sole:'#8a8fa0',cuff:'#c9ccd8',plain:1,
 bones:{dove:['head',[-.16,3.06,.04]],beak:['dove',[-.16,3.3,.14]]},
 arm:['#b9bdca','#a4a9b8',s=>[P(U(.03,Cy([0,0,-.76],[0,0,-.5],.265,.04,.29)),'#d7dae3',{sk:1,tag:'fore'}),P(ribbon([[s*.02,.24,-.4],[-s*.1,.275,-.66],[s*.06,.27,-.84],[-s*.04,.29,-1.2]],.012,.02),'#3f4254',{tag:'fore',nl:1,keep:1}),P(Su(.03,Xf(El([0,0,0],[.13,.06,.24]),[s*.14,.22,-1.5],[0,.3,0]),Sp([0,-2,0],.1)),'#5f9a54',{tag:'fore',keep:1})]],
 make(X){const{p_,hd,K,cran}=X,st='#c9ccd8',dk='#3f4254';
  p_(coat(X,.04,.8,1.6),'#a4a9b8',{sk:1,tag:'vest'});
  const sash=Su(.02,Di(coat(X,.085,.8,1.62),(x,y,z)=>.018*Math.sin((x*1.6+y)*26),.03),D2((x,y)=>x*.75+y-1.42),DB((x,y)=>-x*.75+y-1.42));p_(sash,st,{sk:1,tag:'vest'});
  p_(Di(Su(.03,bell(.3,.58),Cy([0,.1,-.05],[0,.9,-.02],.5,.03,.37),Bx([0,.4,-.75],[.16,.5,.4],.06)),(x,y,z)=>.025*Math.sin(Math.atan2(x,z)*17),.04),st,{sk:1,tag:'robe'});
  p_(belt(X,.115,.9,.045),'#8a8fa0',{tag:'cape'});p_(Sp([.36,1.44,.24],.11),'#e8eaf2',{tag:'cape',cs:.6});
  p_(ribbon([[.16,1.24,.47],[.08,1.16,.49],[.14,1.08,.48],[.04,.98,.48]],.011,.016),dk,{tag:'vest',keep:1,nl:1,cs:.4});p_(hd(ribbon([[-.34,.62,.52],[-.24,.52,.59],[-.3,.42,.66],[-.2,.34,.66]],.012,.018)),dk,{tag:'face',keep:1,nl:1,cs:.4});
  p_(Sp([.5,1.5,-.16],.13),'#5f9a54',{tag:'pad',keep:1,cs:.7});p_(In(.02,Of(X.torso,.1),D2((x,y)=>Math.hypot((x+.3)/.13,(y-.94)/.08)*.08-.08)),'#5f9a54',{tag:'vest',keep:1,cs:.6});
  // a carved face: rims round both eyes, heavy upper lids, a nose and a lower lip with a real edge to catch the light
  p_(hd(U(0,[-1,1].map(s=>In(.012,Of(El([s*.225,.18,.5],[.205,.255,.17]),.05),D2((x,y)=>.3-y+.35*s*(x-s*.225)))))),'#b9bdca',{tag:'face',cs:.5});
  p_(hd(U(.05,El([0,-.08,.68],[.075,.1,.085]),[-1,1].map(s=>Sp([s*.07,-.13,.69],.055)))),'#c9ccd8',{tag:'face',cs:.5});
  p_(hd(Tu(.02,[[-.24,-.47,.62],[-.1,-.54,.69],[.1,-.54,.69],[.24,-.47,.62]],[.018,.042,.042,.018])),'#c9ccd8',{tag:'face',cs:.5});
  // a wreath of stone leaves
  K(To([0,.5,-.05],[0,1,.14],.68,.06),'#a4a9b8',{sk:1});K(U(0,ring(14,(a,i)=>{const x=Math.sin(a),z=Math.cos(a),y=.52-z*.08;return Math.abs(a-Math.PI*2)<.2||a<.2?[]:[leaf([x*.7,y,z*.68-.05],[Math.sin(a+(a<Math.PI?-.34:.34))*.8,y+(i&1?.24:.03),Math.cos(a+(a<Math.PI?-.34:.34))*.8-.05],.08)]}).flat()),'#d7dae3',{cs:.6});
  // and somebody who likes to sit on him
  const q=[-.16,3.06,.04],at=(x,y,z)=>[q[0]+x,q[1]+y,q[2]+z],b='#8d9bc4';
  p_(U(.06,El(at(0,.13,-.02),[.13,.13,.19]),Cp(at(0,.14,-.16),at(0,.18,-.36),.07,.03)),b,{sk:1,tag:'@dove',keep:1,cs:.6});p_(U(.01,[-1,1].map(s=>El(at(s*.12,.14,-.08),[.04,.09,.15]))),'#5f6c96',{tag:'@dove',keep:1,cs:.5});
  p_(U(.04,Sp(at(0,.31,.11),.095),Cp(at(0,.16,.08),at(0,.3,.11),.075,.06)),'#6fc2b0',{cl:.6,tag:'@beak',keep:1,cs:.5});p_(Cp(at(0,.3,.19),at(0,.28,.3),.032,.008),'#ffb01f',{tag:'@beak',keep:1,cs:.4});p_(U(0,[-1,1].map(s=>Sp(at(s*.075,.33,.15),.028))),'#ff7a2f',{e:1,tag:'@beak',keep:1,cs:.3,nl:1});
  p_(U(0,[-1,1].map(s=>Cp(at(s*.055,.02,0),at(s*.065,-.07,.03),.022))),'#ff7a6a',{tag:'@dove',keep:1,cs:.4,nl:1});
 }};

// ========== prestige 1 to 5 ==========
// (hazmat cobra hitman demon kraken go here)
// what the five share
const any=f=>mk((x,y,z)=>f(x,y),[-9,-9,-9,9,9,9]);
const path=(k,pts,rs,n=4)=>{const q=spline(pts,n),m=rs.length-1;return Tu(k,q,q.map((_,i)=>{const t=i/(q.length-1)*m,j=Math.min(m-1,t|0);return rs[j]+(rs[j+1]-rs[j])*(t-j)}))};
// a glowing iris over each eye that shows. Boss wears a patch over his left one
const glare=(X,col,rx,ry,slit)=>{const{p_,hd,o}=X;for(const[s,i]of[[-1,0],[1,1]]){if(s>0&&o.who=='boss')continue;const k=o.peep?.[i]?.[0]||1,wy=o.peep?.[i]?.[2]||0,ex=o.peep?.[i]?.[1]||0,ey=El([s*.225,.18,.5],[.205*k,.255*k,.17*k]),px=s*.18+ex,py=(o.angry?.15:.17)+wy;
 p_(hd(In(.008,Of(ey,.027),D2((x,y)=>(Math.hypot((x-px)/rx,(y-py)/ry)-1)*Math.min(rx,ry)*k))),col,{e:1,nl:1,tag:'face',cs:.4});
 if(slit)p_(hd(In(.006,Of(ey,.038),D2((x,y)=>(Math.hypot((x-px)/.026,(y-py)/(ry*.85))-1)*.026))),'#1c1230',{e:1,nl:1,tag:'face',cs:.35})}};
// flames: teardrops, yellow inside orange
const flame=(p_,at,h,r,tag)=>{const[x,y,z]=at;p_(U(.06,Sp(at,r),Cp(at,[x+r*.5,y+h,z],r*.8,.012),Cp(at,[x-r*.9,y+h*.6,z],r*.6,.012),Cp(at,[x+r*.2,y+h*.5,z-r],r*.5,.012)),'#ff5a14',{e:1,tag,cs:.6});p_(U(.05,Sp([x,y,z+r*.55],r*.62),Cp([x,y,z+r*.6],[x,y+h*.52,z+r*.4],r*.48,.012)),'#ffd23a',{e:1,tag,cs:.55})};

// ---------- Hazmat ----------
NEW.hazmat={suit:1,glove:'#2b2540',shoe:'#2b2540',sole:'#a8ff3d',cuff:'#a8ff3d',plain:1,
 bones:{...LID,eye3:['head',HEAD(-.34,.86,.62)],bub1:['chest',[0,2.45,-1.12]],bub2:['chest',[-.9,2.45,-.8]],bub3:['chest',[.9,2.45,-.8]],dr1:['handL',[.98,.66,.28]],dr2:['foreL',[1.0,.92,-.08]],dr3:['chest',[0,.82,-1.1]],tape:['hips',[-.3,.86,.42]]},
 arm:['#2b2540','#ffc81f',s=>[P(U(0,To([0,0,-.46],[0,0,1],.235,.06),To([0,0,-1.25],[0,0,1],.265,.04)),'#2b2540',{tag:'fore'}),s>0?P(U(.08,Sp([.14,.12,-.66],.2),Sp([-.1,.16,-.92],.17),Sp([.18,-.04,-1.12],.18),Sp([-.18,-.02,-.6],.15)),'#6fc23a',{cl:1,tag:'fore'}):P(Bx([0,.27,-.85],[.13,.04,.22],.03),'#3a3354',{tag:'fore'}),P(U(0,s>0?[Sp([.22,.3,-.64],.07),Sp([-.12,.33,-.94],.055),Sp([.3,.08,-1.13],.06)]:[Sp([0,.3,-.95],.045),Sp([0,.3,-.78],.045)]),'#b6ff2e',{e:1,tag:'fore'})]],
 make(X){const{p_,hd,cran}=X,y='#ffc81f',rub='#2b2540',gr='#a8ff3d',mu='#6fc23a',st='#9aa2b8';
  const body=suitOf(X,.075);p_(body,y,{sk:1,cl:.5,tag:'vest'});
  p_(belt(X,.115,.86,.06),rub,{tag:'cape'});p_(Bx([0,.86,.47],[.1,.08,.05],.025),gr,{e:1,tag:'cape',cs:.6});
  // torn open over the chest, green glow under it
  p_(front(X,.09,(x,y)=>Math.max(Math.abs(x+.14-.35*(y-1.16)+.05*Math.sin(y*30))-.07*(1-Math.abs(y-1.18)/.3),Math.abs(y-1.18)-.26)),rub,{tag:'vest',cs:.5});
  p_(front(X,.102,(x,y)=>Math.max(Math.abs(x+.14-.35*(y-1.16)+.03*Math.sin(y*30))-.032*(1-Math.abs(y-1.18)/.2),Math.abs(y-1.18)-.18)),gr,{e:1,nl:1,tag:'vest',cs:.4});
  // the warning sign: three blades round a dot
  p_(front(X,.095,(x,y)=>Math.hypot(x-.21,y-1.27)-.13),rub,{tag:'vest',cs:.5});
  p_(front(X,.108,(x,y)=>{const a=x-.21,b=y-1.27,r=Math.hypot(a,b),q=((Math.atan2(a,b)/2.0944)%1+1.5)%1-.5;return Math.min(r-.028,Math.max(r-.105,.048-r,(Math.abs(q)-.24)*r*2))}),'#ffe21f',{e:1,nl:1,tag:'vest',cs:.4});
  // hood with its visor broken out
  const shell=Su(.02,U(.1,Sp([0,.06,-.06],1.0),Cp([0,.5,-.1],[0,.78,-.2],.6,.45)),Sp([0,.06,-.04],.9)),hole=El([0,-.04,.94],[.74,.72,.76]);
  p_(hd(Su(.04,shell,hole,Bx([0,-1.12,0],[1.4,.36,1.4],.04))),y,{sk:1,cl:.5,tag:'hood'});
  p_(hd(In(.015,Of(shell,.045),Su(.015,El([0,-.04,.94],[.85,.83,.87]),El([0,-.04,.94],[.72,.7,.9])))),rub,{tag:'hood'});
  p_(U(.03,To([0,1.52,0],[0,1,.08],.5,.1)),rub,{tag:'cape'});
  // what is left of the glass: jagged teeth round the rim
  for(const[a,l,w]of[[.75,.3,.11],[1.15,.17,.08],[-.9,.24,.1],[-1.9,.2,.09],[2.3,.26,.1]]){const px=Math.sin(a)*.72,py=-.04+Math.cos(a)*.7,qx=px*(1-l*1.3),qy=py-(py+.04)*l*1.3,ux=Math.cos(a)*w,uy=-Math.sin(a)*w;
   p_(hd(Xf(Poly([[px+ux,py+uy],[qx+ux*.15,qy+uy*.15],[px*.9-ux*.1+qx*.1,py*.9+qy*.1],[px-ux,py-uy]],.022,.008),[0,0,.86-Math.abs(px)*.08])),'#bff4ff',{e:1,tag:'hood',cs:.45})}
  // and a third eye that has grown out through the hood
  const E=[-.34,.86,.62];p_(hd(To([E[0],E[1],E[2]],[-.3,.62,.72],.2,.08)),mu,{cl:1,tag:'hood',cs:.7});
  p_(hd(Sp(E,.19)),'#eaff7a',{e:1,nl:1,tag:'@eye3',cs:.6});p_(hd(In(.006,Of(Sp(E,.19),.012),Cp(E,[E[0]-.15,E[1]+.22,E[2]+.44],.11))),'#2fb517',{e:1,nl:1,tag:'@eye3',cs:.4});p_(hd(In(.005,Of(Sp(E,.19),.022),Cp(E,[E[0]-.15,E[1]+.22,E[2]+.44],.058))),'#120a1c',{e:1,nl:1,tag:'@eye3',cs:.35});
  // the tank: glass of green poison between two steel caps, and a bottle over each shoulder
  const T0=[0,1.08,-.78],T1=[0,2.0,-.94];
  p_(Cy(T0,T1,.38,.04),gr,{e:1,tag:'cape',cs:.9,cf:(x,yy,z)=>noise(x,yy,z,7)>.22?'#e4ff8a':noise(x,yy,z,4)<-.2?'#4fc21f':gr});
  p_(U(.02,Cy(near(T0,T1,-.16),near(T0,T1,.05),.45,.06),Cy(near(T0,T1,.95),near(T0,T1,1.18),.45,.08),Cy(near(T0,T1,1.1),near(T0,T1,1.45),.13,.03)),st,{m:1,tag:'cape'});
  p_(U(0,[.28,.72].map(t=>band(T0,T1,t,.39,.035)),[-1,0,1].map(i=>Cp([i*.22,1.08,-1.12-(i?0:.05)],[i*.22,2.0,-1.28-(i?0:.05)],.03))),rub,{tag:'cape',cs:.7});
  for(const s of[-1,1]){p_(Su(.02,Cy([s*.28,.68,-.64],[s*.28,1.04,-.7],.2,.03,.13),Sp([s*.28,.6,-.63],.14)),rub,{tag:'cape'});p_(To([s*.28,.76,-.65],[0,1,-.1],.19,.035),gr,{e:1,tag:'cape',cs:.6})}
  for(const s of[-1,1]){const a=[s*.72,1.5,-.62],b=[s*.9,2.3,-.78];p_(Cy(a,b,.17,.04),gr,{e:1,tag:'cape'});p_(U(.02,Cy(near(a,b,-.12),near(a,b,.08),.21,.04),Cy(near(a,b,.92),near(a,b,1.14),.21,.06),Cp(a,[0,1.4,-.9],.06)),st,{m:1,tag:'cape',cs:.8});
   p_(path(.03,[[s*.92,2.38,-.8],[s*1.22,2.42,-.5],[s*1.24,1.95,-.1],[s*.86,1.72,.16]],[.085,.085,.085,.085]),rub,{tag:'hood',cs:.8});p_(U(0,[[s*1.2,2.42,-.55],[s*1.25,1.98,-.12]].map((c,i)=>To(c,i?[0,1,-.2]:[s,-.3,.6],.09,.035))),gr,{e:1,tag:'hood',cs:.6});p_(Sp([s*.86,1.72,.17],.12),st,{m:1,tag:'hood'})}
  [[0,2.5,-1.12,.13],[-.9,2.5,-.8,.1],[.9,2.5,-.8,.1]].forEach(([a,b,c,r],i)=>p_(U(.04,Sp([a,b,c],r),Sp([a+r*.9,b+r*.9,c],r*.5)),'#caff4a',{e:1,tag:'@bub'+(i+1),cs:.6}));
  // the left arm has gone its own way
  const[sh,el,ha]=LIMB(1).arm,fa=near(el,ha,.5);
  p_(Di(U(.14,El(near(sh,el,.75),[.33,.31,.31]),El([fa[0]+.06,fa[1],fa[2]],[.48,.43,.42]),Sp([fa[0]+.22,fa[1]+.26,fa[2]-.06],.25),Sp([fa[0]+.08,fa[1]-.22,fa[2]+.18],.23)),(x,yy,z)=>.022*noise(x,yy,z,13),.04),mu,{cl:1,sk:1,tag:'vest'});
  p_(U(.03,[[ha[0]+.14,ha[1]+.14,ha[2]+.02,.23],[ha[0]+.22,ha[1]-.1,ha[2]+.14,.2],[ha[0]-.02,ha[1]-.2,ha[2]+.24,.16]].map(q=>Sp(q.slice(0,3),q[3]))),mu,{cl:1,tag:'@handL'});
  p_(U(0,[[fa[0]+.54,fa[1]+.06,fa[2],.13],[fa[0]+.28,fa[1]+.48,fa[2]-.04,.11],[fa[0]+.16,fa[1]+.04,fa[2]+.42,.1],[fa[0]+.38,fa[1]-.3,fa[2]+.14,.09],[fa[0]+.3,fa[1]+.2,fa[2]+.3,.07]].map(q=>Sp(q.slice(0,3),q[3]))),'#c9ff2e',{e:1,tag:'vest',cs:.6});
  p_(band(sh,el,.55,.25,.055),y,{sk:1,tag:'vest'});p_(U(.01,ring(7,a=>{const m=near(sh,el,.62);return Cp([m[0]+Math.cos(a)*.17,m[1]+Math.sin(a)*.17,m[2]],[m[0]+Math.cos(a)*.24+.14,m[1]+Math.sin(a)*.26-.07,m[2]],.07,.012)})),y,{sk:1,tag:'vest',cs:.7});
  const drop=(q,r,t)=>p_(U(.03,Sp(q,r),Cp(q,[q[0],q[1]+r*2.4,q[2]],r*.65,.008)),'#b6ff2e',{e:1,tag:t,cs:.45});
  drop([.98,.6,.3],.07,'@dr1');drop([1.06,.84,-.1],.055,'@dr2');drop([0,.76,-1.12],.075,'@dr3');
  p_(U(.02,ribbon([[-.3,.88,.42],[-.4,.62,.5],[-.36,.36,.5]],.085,.022)),'#ffe21f',{tag:'@tape',cs:.7});
  p_(U(0,[.76,.52].map(q=>Xf(Bx([0,0,0],[.11,.035,.02],.01),[-.38,q,.515],[0,0,.6]))),rub,{tag:'@tape',cs:.5});
  p_(tailOf(.125),y,{sk:1,tag:'fur'});p_(rings(.132,.02,1),rub,{tag:'fur',cs:.6,nl:1});p_(Sp(TL[5],.17),gr,{e:1,tag:'fur'});
  lids(X)}};
// ---------- Cobra king ----------
NEW.cobra={suit:1,glove:'#0b6b50',shoe:'#d9a02a',sole:'#0b5a44',cuff:'#ffc83d',plain:1,
 bones:{...LID,fan:['chest',[0,1.5,-.9]],snL:['armL',[.62,1.6,0]],snR:['armR',[-.62,1.6,0]],tgL:['snL',[1.06,2.3,.62]],tgR:['snR',[-1.06,2.3,.62]],flap:['hips',[0,.86,.42]]},
 arm:['#0b6b50','#129a72',s=>[P(U(.02,Cy([0,0,-1.0],[0,0,-.44],.26,.05,.29)),'#ffc83d',{...GOLD,tag:'fore'}),P(U(0,[-.86,-.6].map(z=>To([0,0,z],[0,0,1],.29,.035))),'#0b6b50',{tag:'fore'}),P(Sp([0,.29,-.72],.075),'#ff2f55',{cl:1,tag:'fore'}),P(U(0,[0,1,2].map(i=>To([0,0,-1.2-i*.22],[0,0,1],.25,.04))),'#ffc83d',{...GOLD,tag:'fore'})]],
 make(X){const{p_,hd,K,cran}=X,gn='#129a72',dg='#0b6b50',g='#ffc83d',be='#f3e2a0';
  const body=suitOf(X,.055);p_(body,gn,{sk:1,cl:.6,tag:'vest'});
  p_(bands(body,.012,[.3,.46,1.0,1.16].map(h=>[[0,1,0],h,.022])),dg,{sk:1,tag:'vest',cs:.6,nl:1});
  // belly plates and the golden breastplate
  p_(front(X,.075,(x,y)=>Math.max(Math.abs(x)-.2-.1*(y-1),y-1.12,.62-y)),be,{cl:.4,sk:1,tag:'vest'});
  p_(front(X,.09,(x,y)=>Math.max(Math.abs((((y-.66)/.12)%1+1)%1-.5)*.12-.012,Math.abs(x)-.18,y-1.1,.66-y)),'#b9953f',{tag:'vest',nl:1,cs:.5});
  const cu=In(.03,Of(U(.05,X.torso),.105),Bx([0,1.36,0],[1,.25,1],.08));p_(Su(.02,cu,D2((x,y)=>Math.abs(x)*1.3-(y-1.3))),g,{...GOLD,tag:'vest'});
  p_(U(.02,To([0,1.53,.0],[0,1,.14],.46,.085)),g,{...GOLD,tag:'cape'});p_(U(0,ring(11,a=>Sp([Math.sin(a)*.5,1.535-Math.cos(a)*.07,.0+Math.cos(a)*.5],.045))),'#ff2f55',{cl:1,tag:'cape',cs:.6});
  p_(Xf(El([0,0,0],[.1,.15,.075]),[0,1.24,.5]),'#ff2f55',{e:1,tag:'vest',cs:.6});p_(To([0,1.24,.49],[0,0,1],.14,.035),g,{...GOLD,tag:'vest',cs:.6});
  p_(belt(X,.12,.86,.07),g,{...GOLD,tag:'cape'});
  p_(Su(.02,Xf(Poly([[-.24,.86],[.24,.86],[.17,.34],[0,.2],[-.17,.34]],.035,.02),[0,0,.5]),Sp([0,-3,0],.1)),dg,{tag:'@flap'});
  p_(U(0,[[-.19,.82,-.13,.38],[.19,.82,.13,.38],[-.13,.38,0,.25],[.13,.38,0,.25]].map(([a,b,c,d])=>Cp([a,b,.54],[c,d,.54],.028))),g,{...GOLD,tag:'@flap',cs:.6});p_(Sp([0,.6,.54],.07),'#ff2f55',{e:1,tag:'@flap',cs:.5});
  both((s,l)=>[p_(U(.02,Cy(near(l.arm[1],l.arm[2],.25),near(l.arm[1],l.arm[2],.85),.22,.05,.26)),g,{...GOLD,tag:'vest'}),p_(U(.04,Cy(near(l.leg[1],l.leg[2],.12),near(l.leg[1],l.leg[2],.8),.21,.04,.19),Sp([l.leg[1][0],l.leg[1][1],l.leg[1][2]+.13],.12)),g,{...GOLD,tag:'vest'}),p_(Sp([l.leg[1][0],l.leg[1][1],l.leg[1][2]+.25],.055),'#ff2f55',{cl:1,tag:'shin',cs:.5})]);
  // the great hood rising from his back
  const out=[[.34,.95],[.62,1.45],[1.2,2.0],[1.72,2.6],[1.7,3.25],[1.25,3.7],[.6,3.86],[0,3.9]],half=out.concat(out.slice(0,-1).reverse().map(([x,y])=>[-x,y]));
  const Z=-1.0,hood=Xf(Poly(half,.07,.06),[0,0,Z]);p_(hood,dg,{sk:1,cl:.5,tag:'@fan',cs:.85});
  const on=(f,off,c,q={})=>p_(In(.008,Of(hood,off),any(f)),c,{tag:'@fan',nl:1,cs:.6,...q});
  const inner=(x,y)=>{const w=y<2.55?.3+(y-1.1)*.6:1.17-(y-2.55)*.55;return Math.max(Math.abs(x)-w,1.2-y,y-3.5)};
  on(inner,.014,be,{sk:1});
  on((x,y)=>Math.max(inner(x,y)+.05,Math.abs((((y-Math.abs(x)*.35)/.2)%1+1)%1-.5)*.2-.016),.026,'#c9a445');
  for(const[r,off,c,e]of[[.25,.04,'#17102a',0],[.17,.052,'#ffb01f',1],[.08,.064,'#17102a',0]])on((x,y)=>(Math.hypot((Math.abs(x)-1.14)/.8,y-2.92)-r),off,c,e?{e:1}:{});
  p_(path(.02,out.concat(out.slice(0,-1).reverse().map(([x,y])=>[-x,y])).map(([x,y])=>[x,y,Z]),[.075,.075],2),g,{...GOLD,tag:'@fan',cs:.8});
  p_(U(0,[-1,1].flatMap(s=>[[1.6,3.3],[1.62,2.6],[1.14,2.0]].map(([x,y])=>Cp([s*.2,1.4,Z-.07],[s*x,y,Z-.08],.05,.03)))),g,{...GOLD,tag:'@fan',cs:.8});
  // a snake on each shoulder
  for(const[s,n]of[[1,'L'],[-1,'R']]){const t='@sn'+n,col='#7fd12a';
   p_(U(.04,[0,1].map(i=>To([s*(.6-i*.01),1.5+i*.12,-.04],[-s*.35,1,0],.22-i*.05,.09))),col,{sk:1,cl:.6,tag:'pad'});
   p_(path(.04,[[s*.62,1.62,-.06],[s*.96,1.76,-.16],[s*1.14,2.04,-.06],[s*1.02,2.26,.14],[s*1.05,2.34,.34]],[.13,.115,.1,.095,.1]),col,{sk:1,cl:.6,tag:t});
   p_(U(.07,El([s*1.05,2.34,.44],[.16,.12,.21]),El([s*1.05,2.28,.34],[.2,.08,.14])),col,{cl:.6,tag:t,cs:.75});
   p_(U(0,[-1,1].map(q=>Sp([s*1.05+q*.105,2.39,.55],.048))),'#ffe21f',{e:1,tag:t,cs:.4});p_(U(0,[-1,1].map(q=>Cp([s*1.05+q*.115,2.42,.596],[s*1.05+q*.115,2.36,.598],.013))),'#17102a',{e:1,tag:t,cs:.3,nl:1});
   p_(U(0,[-1,1].map(q=>Cp([s*1.05+q*.065,2.27,.58],[s*1.05+q*.06,2.17,.6],.027,.006))),'#ffffff',{tag:t,cs:.35});
   p_(U(.01,Cp([s*1.06,2.3,.62],[s*1.06,2.27,.76],.028,.024),[-1,1].map(q=>Cp([s*1.06,2.27,.76],[s*1.06+q*.07,2.24,.86],.022,.007))),'#ff2f7a',{e:1,tag:'@tg'+n,cs:.35})}
  // golden crown with a cobra rearing from it
  const bowl=In(.035,Of(cran,.085),Pl([0,-1,0],-.52));K(bowl,g,{...GOLD,sk:1});K(In(.01,Of(bowl,.018),Bx([0,.56,0],[1.4,.035,1.4],.01)),dg,{cs:.5});
  K(U(0,[-1,1].map(s=>path(.02,[[s*.72,.55,.1],[s*.93,.15,-.02],[s*.9,-.35,.02],[s*.78,-.65,.12]],[.1,.14,.12,.07]))),g,{...GOLD,cs:.8});K(U(0,[-1,1].flatMap(s=>[.18,-.08,-.34].map(y=>To([s*.91,y,0],[0,1,0],.12,.028)))),dg,{cs:.55});
  K(path(.04,[[0,.62,.66],[0,.82,.8],[0,1.06,.76],[0,1.16,.84]],[.07,.075,.085,.08]),g,{...GOLD,cs:.6});
  K(Xf(El([0,0,0],[.2,.22,.06]),[0,.95,.72],[-.1,0,0]),g,{...GOLD,cs:.6});K(El([0,1.17,.9],[.09,.075,.13]),g,{...GOLD,cs:.55});
  K(U(0,[-1,1].map(s=>Sp([s*.06,1.2,.98],.032))),'#ff2f55',{e:1,cs:.35});K(Sp([0,.6,.8],.08),'#ff2f55',{cl:1,cs:.5});
  glare(X,'#ffd21f',.125,.16,1);
  // a long scaled tail with a rattle
  p_(tailOf(.13),gn,{sk:1,cl:.5,tag:'fur'});p_(rings(.14,.022,2),g,{...GOLD,sk:1,tag:'fur',cs:.6,nl:1});p_(U(.02,[0,1,2,3].map(i=>El([TL[5][0]+i*.02,TL[5][1]+i*.13,TL[5][2]+i*.05],[.15-.025*i,.085,.15-.025*i]))),be,{tag:'fur',cs:.7});
  lids(X)}};
// ---------- Hitman ----------
const BLADES=[-1.5,-1.0,-.5,0,.5,1.0,1.5],PIV=[0,1.5,-.98];
NEW.hitman={suit:1,glove:'#191522',shoe:'#191522',sole:'#5a566e',cuff:'#ffffff',plain:1,
 bones:{...LID,tie:['chest',[0,1.44,.5]],tie2:['tie',[0,1.08,.56]],mono:['head',HEAD(-.225,.18,.72)],laser:['mono',HEAD(-.225,.18,.84)],t1:['hips',[-.24,.92,-.36]],t2:['hips',[.24,.92,-.36]],...Object.fromEntries(BLADES.map((a,i)=>['bl'+i,['chest',PIV]]))},
 arm:['#191522','#23202e',s=>[P(Cy([0,0,-.6],[0,0,-.4],.255,.03),'#ffffff',{tag:'fore'}),P(Sp([s*.22,.14,-.5],.055),'#ffc83d',{...GOLD,tag:'fore'}),P(U(0,[-.1,.1].map(x=>Sp([x,.17,.08],.05))),'#5a566e',{m:1,tag:'hand'}),s<0?P(Su(.01,Cy([0,.22,-.9],[0,.3,-.9],.13,.02),Sp([0,-2,0],.1)),'#c9ccd8',{m:1,tag:'fore'}):P(Xf(Poly([[0,-.04],[.62,-.02],[.74,.03],[0,.07]],.014,.006),[0,.24,-1.35],[0,-1.5708,0]),'#dfe6f4',{m:1,tag:'fore'})]],
 make(X){const{p_,hd,K,cran,o}=X,k='#23202e',lp='#3b3550',red='#e3152f',wh='#ffffff';
  p_(suitOf(X,.055),k,{sk:1,cl:.25,tag:'vest'});
  p_(front(X,.07,(x,y)=>Math.max(Math.abs(x)-.4*(y-.98),.98-y)),wh,{tag:'vest',cs:.55,nl:1});
  p_(U(0,[-1,1].map(s=>front(X,.085,(x,y)=>{const u=s*x-.4*(y-.98);return Math.max(-u,u-.12-.06*(y-1)+(Math.abs(y-1.34)<.025?.07:0),.94-y)}))),lp,{sk:1,cl:.5,tag:'vest',cs:.6});
  p_(U(.02,[-1,1].map(s=>Xf(Poly([[s*.04,1.54],[s*.3,1.5],[s*.15,1.37]],.028,.014),[0,0,.4],[0,0,0]))),wh,{tag:'cape',cs:.6});
  p_(U(0,[.92,.8].map(y=>Sp([.04,y,.45],.036))),'#ffc83d',{...GOLD,tag:'vest',cs:.5});
  p_(front(X,.09,(x,y)=>Math.max(Math.abs(x-.26)-.075,Math.abs(y-1.29)-.022)),red,{tag:'vest',cs:.4,nl:1});
  p_(Su(.02,Sp([0,1.43,.49],.075),Sp([0,1.52,.62],.02)),red,{cl:.5,tag:'cape',cs:.5});
  p_(U(.02,strip([0,1.4,.52],[0,1.08,.57],.07,.024)),red,{cl:.4,tag:'@tie',cs:.6});p_(Xf(Poly([[-.075,1.1],[.075,1.1],[.14,.82],[0,.66],[-.14,.82]],.026,.014),[0,0,.57]),red,{cl:.4,tag:'@tie2',cs:.6});
  p_(strip([-.07,.96,.6],[.07,.96,.6],.022,.018),'#ffc83d',{...GOLD,tag:'@tie2',cs:.4});
  // coat tails
  for(const[s,n]of[[-1,1],[1,2]])p_(Xf(Poly([[s*.05,.94],[s*.42,.94],[s*.6,.3],[s*.3,.2],[s*.08,.42]],.03,.02),[0,0,-.4],[.08,0,0]),k,{sk:1,tag:'@t'+n,cs:.75});
  both((s,l)=>[p_(band(l.arm[1],l.arm[2],.88,.215,.032),wh,{tag:'vest',cs:.7}),p_(El([s*.54,1.42,-.02],[.23,.17,.24]),k,{sk:1,tag:'pad'})]);
  // black hat with a red band, brim dipped over the brow
  const A=f=>Xf(f,[0,.66,-.04],[-.12,0,.1]);K(A(U(.03,El([0,-.01,.03],[1.02,.055,1.04]),Su(.05,Cy([0,0,0],[0,.52,-.04],.62,.1,.5),Cp([0,.64,-.5],[0,.64,.5],.1,.18)))),k,{sk:1,cl:.35});
  K(A(Cy([0,.04,0],[0,.18,-.01],.628,.03,.597)),red,{cl:.4});
  // earpiece and its curly wire
  const ear=[-.9,.06,.06];K(U(.03,Sp(ear,.12),Cp(ear,[-.86,-.06,.2],.07,.04)),'#17131f',{cl:1,cs:.6});K(To([-1.015,.06,.06],[1,0,0],.055,.022),'#4be1ff',{e:1,cs:.4});
  K(path(0,Array.from({length:17},(_,i)=>{const t=i/16,a=i*1.57;return[-.9+Math.sin(a)*.045-.02*t,-.02-t*.72,.02+Math.cos(a)*.045-t*.3]}),[.022,.022],2),'#dfe6f4',{cs:.4,nl:1});
  // a red glass in a black ring, and the beam that goes with it
  const C=[-.225,.18,.75];p_(hd(U(.02,To(C,[0,0,1],.22,.055),Cp([-.44,.2,.72],[-.74,.22,.5],.04),Cp([-.74,.22,.5],[-.84,.2,.2],.04),Bx([-.47,.2,.72],[.07,.07,.07],.025))),'#17131f',{cl:1,tag:'@mono',cs:.6});
  p_(hd(To([C[0],C[1],C[2]+.025],[0,0,1],.165,.022)),'#ff2030',{e:1,tag:'@mono',cs:.45});p_(hd(El([C[0],C[1],C[2]+.005],[.15,.15,.035])),'#ff6a70',{op:.35,tag:'@mono',cs:.5});
  p_(hd(Sp([-.47,.2,.8],.035)),'#ff2030',{e:1,tag:'@mono',cs:.35});
  p_(hd(Cp([C[0],C[1],.8],[C[0],C[1],2.5],.018,.012)),'#ff1830',{e:1,tag:'@laser',cs:.45});p_(hd(Sp([C[0],C[1],.8],.045)),'#ffd0d4',{e:1,tag:'@mono',cs:.4});
  // seven blades fanned out behind
  BLADES.forEach((a,i)=>{const R=q=>Xf(q,[PIV[0],PIV[1],PIV[2]-i*.012-(i%2)*.05],[0,0,a]);
   p_(R(Su(.01,Poly([[-.07,.45],[-.13,1.55],[-.08,2.0],[.12,2.32],[.13,1.5],[.07,.45]],.034,.016),Sp([0,-3,0],.1))),'#dfe6f4',{m:1,tag:'@bl'+i,cs:.5});
   p_(R(Poly([[.025,.7],[.04,1.75],[.085,1.9],[.085,.7]],.04,.008)),red,{e:1,tag:'@bl'+i,cs:.45,nl:1});
   p_(R(U(.02,Bx([0,.44,0],[.14,.04,.05],.02),Cp([0,.1,0],[0,.42,0],.055))),'#17131f',{tag:'@bl'+i,cs:.6})});
  p_(Cy([0,1.5,-1.12],[0,1.5,-.8],.22,.05),'#17131f',{cl:1,tag:'cape'});p_(Sp([0,1.5,-1.14],.09),red,{e:1,tag:'cape'});
  p_(tailOf(.12),k,{sk:1,tag:'fur'});p_(Sp(TL[5],.13),red,{cl:1,tag:'fur'});
  lids(X)}};
// ---------- Demon ----------
const CRACK=pts=>(x,y)=>{let d=9;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));d=Math.min(d,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)-.026+.012*Math.abs(t-.5))}return d};
const CRACKS=[[[0,1.28],[-.08,1.4],[-.2,1.42],[-.3,1.52]],[[0,1.28],[.12,1.38],[.14,1.5]],[[0,1.28],[-.14,1.16],[-.13,1.04],[-.25,.96],[-.28,.84]],[[0,1.28],[.1,1.14],[.24,1.12],[.34,1.0]],[[0,1.28],[.02,1.1],[-.03,.98],[.07,.88],[.04,.74]],[[.1,1.14],[.14,.98],[.24,.9]],[[.12,1.38],[.28,1.36],[.38,1.42]]];
const chain=(p_,pts,tag,n)=>{const q=spline(pts,8),L=[0];for(let i=1;i<q.length;i++)L.push(L[i-1]+Math.hypot(...dir(q[i-1],q[i])));const at=d=>{let i=1;while(i<q.length-1&&L[i]<d)i++;return[near(q[i-1],q[i],(d-L[i-1])/(L[i]-L[i-1]||1)),dir(q[i-1],q[i])]};
 const links=Array.from({length:n},(_,i)=>{const[c,d]=at((i+.5)/n*L[L.length-1]),l=L[L.length-1]/n,v=V(...d).normalize(),u=V(0,0,1).cross(v).normalize();if(!u.lengthSq())u.set(1,0,0);const w=i&1?u:V(0,0,0).crossVectors(v,u);const m=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v,V(0,0,0).crossVectors(w,v),w));return Xf(To([0,0,0],[0,0,1],1,.34),c,m,l*.56)});
 p_(U(0,links),'#7d7892',{m:1,tag,cs:.5})};
NEW.demon={suit:1,glove:'#2a1420',shoe:'#2a1420',sole:'#ff6a14',cuff:'#5a566e',plain:1,
 bones:{...LID,wl:['chest',[.3,1.5,-.6]],wr:['chest',[-.3,1.5,-.6]],f1:['head',HEAD(1.22,1.62,.1)],f2:['head',HEAD(-1.22,1.62,.1)],chL:['foreL',[.98,.98,.06]],chR:['foreR',[-.98,.98,.06]],ft:['tail2',TL[5]]},
 arm:['#2a1420','#8c1220',s=>[P(U(0,[To([0,0,-.46],[0,0,1],.25,.07),To([0,0,-1.2],[0,0,1],.27,.06)]),'#5a566e',{m:1,tag:'fore'}),P(U(.01,[[.05,-.6],[-.07,-.76],[.06,-.9],[-.03,-1.06]].map(([x,z],i,A)=>Cp([x,.24,z],[(A[i+1]||[.05,0])[0],.24,(A[i+1]||[0,-1.15])[1]],.022))),'#ff8a14',{e:1,tag:'fore'}),P(U(.01,[-.17,0,.17].map(x=>Cp([x,.12,.24],[x*1.1,.24,.5],.05,.007))),'#f4e6c8',{tag:'hand'})]],
 make(X){const{p_,hd,K,cran}=X,sk_='#8c1220',dk='#2a1420',fire='#ff7a14',hot='#ffd23a',bone='#3a2430';
  p_(Di(suitOf(X,.07),(x,y,z)=>.008*noise(x,y,z,16),.02),sk_,{sk:1,tag:'vest'});
  p_(front(X,.083,(x,y)=>Math.min(...CRACKS.map(c=>CRACK(c)(x,y)))),fire,{e:1,nl:1,tag:'vest',cs:.4});p_(front(X,.093,(x,y)=>Math.hypot(x/.075,(y-1.28)/.1)*.075-.075),hot,{e:1,nl:1,tag:'vest',cs:.45});
  p_(behind(X,.08,(x,y)=>Math.min(...CRACKS.slice(2,5).map(c=>CRACK(c)(x,y)))),fire,{e:1,nl:1,tag:'vest',cs:.45});
  p_(belt(X,.115,.84,.07),dk,{tag:'cape'});p_(U(.06,El([0,.86,.47],[.14,.13,.08]),Bx([0,.76,.47],[.08,.05,.05],.03)),'#f4e6c8',{tag:'cape',cs:.6});p_(U(0,[-1,1].map(s=>Sp([s*.055,.87,.54],.038))),fire,{e:1,tag:'cape',cs:.4});
  p_(U(.02,[-.34,-.17,.17,.34].map(x=>Xf(Poly([[x-.1,.82],[x+.1,.82],[x+.04,.52],[x,.38],[x-.05,.5]],.028,.012),[0,0,.44-x*x*.3]))),dk,{tag:'robe',cs:.7});
  both((s,l)=>{p_(U(.05,Sp([s*.57,1.48,-.02],.21),[0,1,2].map(i=>Cp([s*(.55+i*.09),1.58-i*.03,-.06],[s*(.62+i*.2),1.98-i*.15,-.14],.085,.008))),bone,{cl:.6,tag:'pad'});
   p_(U(.03,Cy(near(l.arm[1],l.arm[2],.35),near(l.arm[1],l.arm[2],.85),.23,.05,.25)),'#5a566e',{m:1,tag:'vest'});p_(U(.02,Cy(near(l.leg[1],l.leg[2],.5),l.leg[2],.18,.05,.25)),dk,{tag:'shin'});p_(band(l.leg[1],l.leg[2],.5,.2,.035),fire,{e:1,tag:'shin',cs:.6})});
  // chains crossed over the chest and hanging from the wrists
  for(const s of[-1,1])chain(p_,[[s*.46,1.52,.22],[s*.18,1.24,.53+(s>0?.04:0)],[-s*.16,1.0,.51+(s>0?.04:0)],[-s*.42,.88,.3]],'vest',9);
  for(const[s,n]of[[1,'L'],[-1,'R']]){chain(p_,[[s*.98,.98,.22],[s*1.14,.66,.2],[s*1.1,.3,.14]],'@ch'+n,6);p_(Su(.01,Sp([s*1.1,.22,.14],.11),Sp([s*1.1,.1,.14],.04)),'#5a566e',{m:1,tag:'@ch'+n,cs:.7})}
  // horns curling out and up, banded in ember, their tips on fire
  for(const s of[-1,1]){const pts=[[s*.42,.6,.06],[s*.9,.92,-.1],[s*1.36,.86,-.02],[s*1.58,1.14,.14],[s*1.46,1.5,.2],[s*1.22,1.66,.12]],H=path(.04,pts,[.27,.24,.19,.14,.09,.05],5);
   K(H,dk,{sk:1,cl:.6,cs:.8,cf:(x,y,z)=>y>3.5||Math.abs(x)>1.3&&y>3.3?'#c0391a':dk});
   const sp=spline(pts,5);K(U(0,[6,10,14,18].map(i=>To(sp[i],dir(sp[i-1],sp[i+1]),.245-i*.0085,.028))),fire,{e:1,cs:.6,nl:1})}
  flame(p_,HEAD(1.22,1.72,.12),.75,.18,'@f1');flame(p_,HEAD(-1.22,1.72,.12),.75,.18,'@f2');
  // burnt wings
  for(const[s,n]of[[1,'wl'],[-1,'wr']]){const t='@'+n,Z=-.98,P2=[[.25,1.5],[.85,2.5],[1.5,3.15],[2.55,2.8],[2.12,2.38],[2.55,1.75],[1.9,1.88],[2.0,1.05],[1.4,1.5],[1.15,.78],[.75,1.35],[.3,1.15]];
   const tears=[[[1.72,2.52],[1.86,2.3],[2.08,2.24],[1.84,2.17],[1.8,1.98],[1.68,2.22]],[[1.22,1.98],[1.42,1.82],[1.36,1.55],[1.24,1.76],[1.06,1.72],[1.2,1.86]]];
   const hole=(pts,h)=>Xf(Poly(pts.map(([x,y])=>[s*x,y]),h,.006),[0,0,Z]);
   const M=Su(.01,Xf(Poly(P2.map(([x,y])=>[s*x,y]),.032,.02),[0,0,Z]),tears.map(q=>hole(q,.3)));
   p_(M,'#5a0f20',{sk:1,tag:t,cs:.75,cf:(x,y,z)=>noise(x,y,z,5)>.2?'#3a0a18':'#6e1226'});
   const rim=tears.map(q=>{const F=Poly(q.map(([x,y])=>[s*x,y]),.3,.006);return(x,y)=>F.d(x,y,0)-.035});
   p_(In(.005,Of(M,.012),any((x,y)=>Math.min(...rim.map(f=>f(x,y))))),fire,{e:1,nl:1,tag:t,cs:.45});
   p_(U(.04,path(.03,[[s*.25,1.5,Z],[s*.85,2.52,Z],[s*1.5,3.16,Z],[s*2.55,2.8,Z]],[.14,.12,.1,.025]),[[[2.55,1.75],[2.0,2.6]],[[2.0,1.05],[1.75,2.2]],[[1.15,.78],[1.2,2.05]]].map(([e,m])=>path(.02,[[s*1.5,3.14,Z],[s*m[0],m[1],Z],[s*e[0],e[1],Z]],[.085,.05,.018]))),bone,{cl:.6,tag:t,cs:.75});
   p_(Cp([s*1.5,3.16,Z],[s*1.42,3.55,Z+.05],.08,.007),'#f4e6c8',{tag:t,cs:.6})}
  glare(X,'#ffb01f',.085,.11,1);
  K(Xf(Poly([[-.13,.72],[0,.5],[.13,.72],[0,.64]],.04,.012),[0,0,.72]),fire,{e:1,cs:.4});
  // tail with a burning blade
  p_(tailOf(.125),sk_,{sk:1,tag:'fur'});const q=TL[5];
  p_(Xf(Poly([[-.07,0],[-.24,.2],[-.08,.22],[0,.72],[.1,.4],[.26,.2],[.07,0]],.04,.018),q,[-.25,1.2,-.1]),'#dfe6f4',{m:1,tag:'@tail2',cs:.6});
  flame(p_,[q[0],q[1]+.42,q[2]+.12],.62,.14,'@ft');
  lids(X)}};
// ---------- Kraken ----------
const BEARD=[[-.46,.1],[-.23,.0],[0,-.08],[.23,.0],[.46,.1]],CAPE=[[-1,[[.3,1.4,-.6],[.9,1.9,-1.0],[1.55,2.7,-.9],[1.65,3.3,-.6],[1.35,3.45,-.45],[1.2,3.2,-.45]]],[1,[[.3,1.4,-.6],[.9,1.9,-1.0],[1.55,2.7,-.9],[1.65,3.3,-.6],[1.35,3.45,-.45],[1.2,3.2,-.45]]],
 [-1,[[.35,1.4,-.5],[1.0,1.35,-.75],[1.6,1.6,-.6],[1.9,2.1,-.4],[1.65,2.3,-.35]]],[1,[[.35,1.4,-.5],[1.0,1.35,-.75],[1.6,1.6,-.6],[1.9,2.1,-.4],[1.65,2.3,-.35]]],
 [-1,[[.25,1.45,-.5],[.7,1.0,-.75],[1.05,.45,-.75],[1.45,.25,-.6],[1.65,.5,-.5]]],[1,[[.25,1.45,-.5],[.7,1.0,-.75],[1.05,.45,-.75],[1.45,.25,-.6],[1.65,.5,-.5]]],
 [-1,[[.1,1.5,-.8],[.24,1.0,-1.1],[.2,.45,-1.2],[.45,.16,-1.25]]],[1,[[.1,1.5,-.8],[.24,1.0,-1.1],[.2,.45,-1.2],[.45,.16,-1.25]]]];
const beardP=(x,y)=>[[x,-.52,.52-Math.abs(x)*.25],[x*1.2,-.72,.7-Math.abs(x)*.25],[x*1.45,-.92+y*.5,.72],[x*1.85,-1.08+y*.7,.76],[x*2.25,-.99+y*.7,.9]];
NEW.kraken={suit:1,glove:'#6a46e8',shoe:'#2a2350',sole:'#ffc83d',cuff:'#ffc83d',plain:1,
 bones:{...LID,eye:['hips',[0,.87,.55]],...Object.fromEntries(BEARD.flatMap(([x,y],i)=>{const p=beardP(x,y);return[['bd'+i,['head',HEAD(...p[0])]],['be'+i,['bd'+i,HEAD(...p[2])]]]})),
  ...Object.fromEntries(CAPE.flatMap(([s,p],i)=>{const m=v=>[s*v[0],v[1],v[2]];return[['ta'+i,['chest',m(p[0])]],['tb'+i,['ta'+i,m(p[2])]]]}))},
 arm:['#6a46e8','#22315e',s=>[P(U(.02,Cy([0,0,-.7],[0,0,-.44],.27,.05,.3)),'#ffc83d',{...GOLD,tag:'fore'}),P(U(.02,path(.02,Array.from({length:15},(_,i)=>{const a=i*.75*s;return[Math.cos(a)*.27,Math.sin(a)*.27,-.62-i*.07]}),[.085,.05],2)),'#8a5cff',{cl:.7,tag:'fore'}),P(U(0,[0,1,2,3].map(i=>Sp([s*.04*i-.05,.3,-.75-i*.2],.045))),'#4bf5ff',{e:1,tag:'fore'}),P(U(.03,Sp([-s*.18,.2,-1.15],.09),Sp([-s*.1,.25,-1.28],.06)),'#d9d2c0',{tag:'fore'})]],
 make(X){const{p_,hd,K,cran}=X,navy='#22315e',g='#ffc83d',pu='#6a46e8',li='#8a5cff',pink='#ff9ad0',gl='#4bf5ff';
  p_(suitOf(X,.07),navy,{sk:1,tag:'vest'});
  p_(front(X,.084,(x,y)=>Math.max(Math.abs(x)-.16-.12*(y-1),.9-y)),pu,{tag:'vest',nl:1,cs:.6});
  p_(U(0,[-1,1].map(s=>front(X,.097,(x,y)=>Math.max(Math.abs(s*x-.18-.12*(y-1))-.04,.9-y)))),g,{...GOLD,tag:'vest',cs:.55,nl:1});
  p_(U(0,[-1,1].flatMap(s=>[1.0,1.2,1.4].map(y=>Sp([s*(.28+.1*(y-1)),y,.47-.08*(y-1)],.04)))),g,{...GOLD,tag:'vest',cs:.5});
  p_(belt(X,.125,.9,.1),'#3a2450',{tag:'cape'});
  // the buckle is an eye, and it is looking
  const E=[0,.87,.55];p_(U(.02,To(E,[0,0,1],.2,.06),[-1,1].map(s=>Cp([s*.2,.87,.52],[s*.33,.87,.44],.06,.025))),g,{...GOLD,tag:'cape',cs:.65});
  p_(Sp(E,.18),'#ffe86a',{e:1,nl:1,tag:'@eye',cs:.55});p_(In(.006,Of(Sp(E,.18),.012),Cp(E,[0,.87,1.23],.1)),'#ff4a2a',{e:1,nl:1,tag:'@eye',cs:.4});p_(In(.005,Of(Sp(E,.18),.022),Bx([0,.87,.83],[.028,.11,.3],.027)),'#120a1c',{e:1,nl:1,tag:'@eye',cs:.35});
  // shoulders crusted with barnacles
  both((s,l)=>{p_(U(.04,El([s*.62,1.54,-.02],[.3,.17,.3])),g,{...GOLD,tag:'pad'});p_(U(.01,[0,1,2,3,4,5,6].map(i=>Cp([s*(.6+rnd(i)*.24),1.44-rnd(i+2)*.16,.16+rnd(i+4)*.1],[s*(.62+rnd(i)*.3),1.42-rnd(i+2)*.14,.3+rnd(i+4)*.1],.022,.015))),g,{...GOLD,tag:'pad',cs:.6});
   for(const[a,b,c,r]of[[.5,1.7,.06,.1],[.72,1.69,-.08,.12],[.86,1.59,.14,.085],[.62,1.7,-.2,.08]])p_(Su(.01,Cp([s*a,b-.1,c],[s*(a*1.04),b+.02,c],r,r*.55),Sp([s*a*1.045,b+.08,c],r*.5)),'#d9d2c0',{tag:'pad',cs:.55});
   p_(U(.03,Cy(near(l.arm[1],l.arm[2],.5),near(l.arm[1],l.arm[2],.86),.22,.05,.28)),g,{...GOLD,tag:'vest'});p_(U(.03,Cy(near(l.leg[1],l.leg[2],.35),near(l.leg[1],l.leg[2],1),.19,.05,.27)),'#1a1230',{cl:.6,tag:'shin'});p_(band(l.leg[1],l.leg[2],.38,.22,.045),g,{...GOLD,tag:'shin'})});
  const tent=(pts,rs,a,b,side)=>{const T_={sk:1,cl:.7,tag:`@${a}>${b}`},f=path(.04,pts,rs);p_(f,pu,T_);const q=spline(pts,4),n=q.length;
   p_(U(0,Array.from({length:7},(_,i)=>{const t=(i+1.3)/8.6,j=Math.round(t*(n-1)),u=t*(rs.length-1),k=Math.min(rs.length-2,u|0),r=rs[k]+(rs[k+1]-rs[k])*(u-k),c=q[j];return Sp([c[0]+side[0]*r*.86,c[1]+side[1]*r*.86,c[2]+side[2]*r*.86],Math.max(.032,r*.38))})),pink,{...T_,nl:1,cs:.55})};
  BEARD.forEach(([x,y],i)=>tent(beardP(x,y).map(p=>HEAD(...p)),[.13,.125,.1,.07,.025],'bd'+i,'be'+i,[0,0,1]));
  p_(hd(U(.08,BEARD.map(([x])=>Sp([x*.95,-.54,.48-Math.abs(x)*.25],.13)),[-1,1].map(s=>Cp([s*.56,-.4,.34],[s*.7,-.08,.14],.12,.06)))),pu,{sk:1,cl:.7,tag:'face'});
  CAPE.forEach(([s,pts],i)=>{const P3=pts.map(v=>[s*v[0],v[1],v[2]]),R=i<2?[.25,.24,.2,.14,.085,.03]:i<4?[.22,.19,.15,.1,.03]:i<6?[.23,.2,.15,.1,.035]:[.24,.2,.13,.03];
   tent(P3,R,'ta'+i,'tb'+i,[-s*.35,i<2?-.1:.35,.93]);
   const q=spline(P3,4);p_(U(0,[.3,.52,.72].map(t=>{const j=Math.round(t*(q.length-1)),u=t*(R.length-1),k=u|0,r=R[k]+(R[k+1]-R[k])*(u-k),c=q[j];return Sp([c[0]+s*r*.3,c[1]+r*.35,c[2]+r*.82],Math.max(.045,r*.34))})),gl,{e:1,nl:1,tag:`@ta${i}>tb${i}`,cs:.5})});
  // crown of coral
  K(U(.05,To([0,.6,-.04],[0,1,.06],.6,.09)),g,{...GOLD,sk:1});K(U(0,ring(7,a=>Sp([Math.sin(a)*.68,.6,-.04+Math.cos(a)*.68],.06))),gl,{e:1,cs:.5});
  const coral=(a,h,lean)=>{const b=[Math.sin(a)*.56,.62,-.04+Math.cos(a)*.56],o=[Math.sin(a)*lean,h,Math.cos(a)*lean],at=(t,dx=0,dy=0)=>[b[0]+o[0]*t+Math.cos(a)*dx,b[1]+o[1]*t+dy,b[2]+o[2]*t-Math.sin(a)*dx];return[path(.03,[b,at(.5,.04),at(1)],[.105,.08,.055]),path(.02,[at(.38,.03),at(.55,.2),at(.86,.24)],[.07,.055,.045]),path(.02,[at(.6,.03),at(.74,-.13),at(.94,-.17)],[.06,.048,.04])]};
  K(U(.03,coral(0,.72,.14),coral(1.2,.82,.34),coral(-1.2,.82,.34),coral(2.5,.6,.3),coral(-2.5,.6,.3),coral(3.14,.5,.25)),'#ff4a5a',{sk:1,cl:.6,cs:.8});
  glare(X,'#4bf5ff',.07,.09,0);
  p_(tailOf(.15),pu,{sk:1,cl:.7,tag:'fur'});p_(U(0,[1,2,3,4,5].map(i=>Sp([TL[i][0],TL[i][1]+.15,TL[i][2]],.05))),gl,{e:1,tag:'fur',cs:.5});
  lids(X)}};

// ========== prestige 6 to 10 ==========
// shapes the last five share
const ANY=[-9,-9,-9,9,9,9],clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(stops,t)=>{t=clamp(t)*(stops.length-1);const i=Math.min(stops.length-2,t|0);return new T.Color(stops[i]).lerp(new T.Color(stops[i+1]),t-i).getStyle()};
// a cloth that is never flat: waves along z
const wavy=(f,k=.06,m=7)=>mk((x,y,z)=>f.d(x,y,z-k*Math.sin(x*m+y*2.5))*.85,f.b.map((v,i)=>i==2?v-k:i==5?v+k:v));
// a cog wheel facing z, with spokes
const cog=(c,R,n,h=.028)=>mk((x,y,z)=>{x-=c[0];y-=c[1];z-=c[2];const r=Math.hypot(x,y),a=Math.atan2(y,x),q=Math.max(r-R*(1+.13*clamp(Math.sin(a*n)*2.4,-1,1)),Math.min(r-R*.34,R*.7-r,Math.abs(Math.sin(a*2))*r-R*.11),R*.13-r),w=Math.abs(z)-h+.01;return Math.min(Math.max(q,w),0)+Math.hypot(Math.max(q,0),Math.max(w,0))-.01},[c[0]-R*1.2,c[1]-R*1.2,c[2]-h,c[0]+R*1.2,c[1]+R*1.2,c[2]+h]);
const blaze=(a,m,b,w)=>Tu(.07,[a,near(a,m,.55).map((v,i)=>v+(i==0?w*.18:0)),m,near(m,b,.55),b],[w*.8,w,w*.66,w*.36,.022]);
const skull=(p_,c,s,o)=>{const at=(x,y,z)=>[c[0]+x*s,c[1]+y*s,c[2]+z*s];
 p_(U(.05*s,El(at(0,.02,0),[.13*s,.12*s,.11*s]),Bx(at(0,-.09,.02),[.07*s,.05*s,.07*s],.03*s)),'#eadfc2',{cs:.5,...o});
 p_(U(0,[-1,1].map(q=>Sp(at(q*.055,0,.092),.036*s)),Sp(at(0,-.055,.108),.018*s)),'#1c1230',{cs:.35,nl:1,...o})};
// points on a surface, found by walking in from far away
const hit=(f,a,b)=>{const d=dir(a,b),L=Math.hypot(...d);let t=0;for(let i=0;i<200&&t<L;i++){const p=a.map((v,j)=>v+d[j]*t/L),q=f.d(...p);if(q<.004)return p;t+=Math.max(.006,q*.6)}return null};
const segD=(pts)=>(x,y)=>{let m=9;for(let i=1;i<pts.length;i++){const[ax,ay]=pts[i-1],ex=pts[i][0]-ax,ey=pts[i][1]-ay,t=clamp(((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey));m=Math.min(m,Math.hypot(x-ax-ex*t,y-ay-ey*t))}return m};

// ---------- Clockmaker ----------
const WINE='#6a2440',BRASS='#e0a040',DUSK='#33213a',CRM='#fff1d0',BR_={m:1,cl:1};
NEW.clock={suit:1,glove:'#8a5a34',shoe:'#3a2438',sole:'#e0a040',cuff:'#e0a040',plain:1,
 bones:{...LID,g1:['chest',[-.09,1.23,.47]],g2:['chest',[.13,1.09,.47]],g3:['chest',[.12,1.34,.47]],pend:['hips',[0,.93,.55]],orr:['chest',[0,1.95,-.98]],hh:['chest',[0,1.95,-1.05]],mh:['chest',[0,1.95,-1.11]],
  ct1:['hips',[0,1.05,-.42]],ct2:['ct1',[0,.66,-.56]],lens:['head',HEAD(-.225,.18,.76)],watch:['hips',[.42,.88,.34]],hg:['head',HEAD(.17,.98,.44)]},
 arm:['#8a5a34',WINE,s=>[P(U(.02,Cy([0,0,-.86],[0,0,-.48],.3,.05,.25)),DUSK,{sk:1,tag:'fore'}),P(U(0,To([0,0,-.5],[0,0,1],.255,.04),To([0,0,-.86],[0,0,1],.3,.045)),BRASS,{...BR_,tag:'fore'}),P(Xf(cog([0,0,0],.15,9,.03),[0,.31,-.68],[-1.5708,0,0]),BRASS,{...BR_,tag:'fore',cs:.5}),P(Sp([0,.34,-.68],.05),'#5ff4ff',{e:1,tag:'fore',cs:.5})]],
 make(X){const{p_,hd,cran,skin}=X;
  p_(suitOf(X,.04),DUSK,{sk:1,tag:'vest'});
  const body=Su(.03,U(.05,coat(X,.1,.8,1.6),long(X,.07)),D2((x,y)=>Math.abs(x)-.17-.5*Math.max(0,y-1.25)-.12*Math.max(0,1-y)));
  p_(body,WINE,{sk:1,tag:'vest'});
  p_(U(0,[-1,1].map(s=>strip([s*.5,1.53,.34],[s*.25,1.28,.47],.04,.02))),BRASS,{...BR_,tag:'cape',cs:.6});
  p_(U(0,[-1,1].flatMap(s=>[0,1,2].map(i=>Sp([s*.36,1.22-i*.14,.455-.004*i],.04)))),BRASS,{...BR_,tag:'vest',cs:.5});
  // the window in the chest, with the works going round in it
  p_(Cy([0,1.2,.28],[0,1.2,.425],.31,.04),'#1a0f22',{tag:'cape'});p_(To([0,1.2,.44],[0,0,1],.31,.045),BRASS,{...BR_,tag:'cape',cs:.6});
  p_(cog([-.09,1.23,.47],.14,10),BRASS,{...BR_,tag:'@g1',cs:.42});p_(cog([.13,1.09,.475],.11,8),'#c8ced8',{m:1,tag:'@g2',cs:.42});p_(cog([.12,1.34,.472],.072,7),'#e8663a',{...BR_,tag:'@g3',cs:.4});
  p_(U(0,[[-.09,1.23],[.13,1.09],[.12,1.34]].map(([x,y])=>Sp([x,y,.51],.03))),'#5ff4ff',{e:1,tag:'cape',cs:.4});
  p_(belt(X,.115,.9,.055),'#8a5a34',{tag:'cape'});p_(cog([0,.91,.52],.075,8,.03),BRASS,{...BR_,tag:'cape',cs:.4});
  p_(U(.02,Cp([0,.9,.57],[0,.6,.6],.022),To([0,.93,.55],[0,0,1],.035,.018)),BRASS,{...BR_,tag:'@pend',cs:.5});
  p_(Su(.015,Cy([0,.52,.56],[0,.52,.64],.14,.035),To([0,.52,.65],[0,0,1],.075,.016)),BRASS,{...BR_,tag:'@pend',cs:.5});p_(Sp([0,.52,.65],.04),'#ff4d5e',{e:1,tag:'@pend',cs:.4});
  // watch on a chain
  p_(Tu(0,[[.42,.89,.36],[.52,.72,.44],[.54,.56,.46]],.022),BRASS,{...BR_,tag:'@watch',cs:.4});p_(U(.01,Cy([.54,.45,.43],[.54,.45,.5],.12,.025),To([.54,.57,.465],[0,0,1],.03,.015)),BRASS,{...BR_,tag:'@watch',cs:.4});
  p_(Cy([.54,.45,.47],[.54,.45,.52],.088,.012),CRM,{tag:'@watch',cs:.4});p_(U(0,strip([.54,.45,.53],[.54,.515,.53],.01,.008),strip([.54,.45,.53],[.585,.43,.53],.01,.008)),'#1c1230',{tag:'@watch',cs:.3,nl:1});
  // high collar and long split tails
  p_(U(.04,To([0,1.53,-.06],[0,1,.2],.37,.085)),WINE,{sk:1,tag:'cape'});p_(To([0,1.6,-.08],[0,1,.2],.38,.035),BRASS,{...BR_,tag:'cape',cs:.6});
  const shell=(a,b,t)=>Su(.02,In(.02,Cy([0,.2,-.1],[0,1.12,-.06],a,.05,b),Pl([0,0,1],-.16)),Cy([0,0,-.1],[0,1.3,-.06],a-t,.02,b-t),Poly([[-.03,-.2],[.03,-.2],[.15,.2],[.04,.86],[-.04,.86],[-.15,.2]],2,.02),[-.62,-.33,.33,.62].map(x=>Cy([x,.18,-1.6],[x,.18,0],.11,.02)));
  const t_={sk:1,tag:'@ct1>ct2',cs:.7};p_(wavy(shell(.82,.47,.07),.04),WINE,t_);p_(wavy(shell(.76,.425,.05),.04),BRASS,{...t_,nl:1});
  // the ring of the hours behind him
  const c=[0,1.95,-.98],polar=(r,a,z=c[2])=>[Math.sin(a)*r,c[1]+Math.cos(a)*r,z];
  p_(U(.02,To(c,[0,0,1],1.17,.05),To(c,[0,0,1],.93,.028),ring(12,(a,i)=>Cp(polar(.93,a),polar(i%3?1.08:1.17,a),i%3?.028:.045))),BRASS,{...BR_,tag:'@orr',cs:.65});
  p_(U(0,[.5,2.6,4.6].map((a,i)=>cog(polar(1.22,a),[.26,.18,.21][i],[11,8,9][i],.045))),'#c98432',{...BR_,tag:'@orr',cs:.55});
  p_(U(0,[.5,2.6,4.6].map(a=>Sp(polar(1.22,a,-.98),.065))),'#5ff4ff',{e:1,tag:'@orr',cs:.5});
  const hand=(L,w,z)=>Xf(Poly([[-w*.5,-.22],[w*.5,-.22],[w*.4,L*.68],[w*1.5,L*.66],[0,L],[-w*1.5,L*.66],[-w*.4,L*.68]],.022,.015),[c[0],c[1],z]);
  p_(hand(1.02,.085,-1.05),CRM,{sk:1,tag:'@hh',cs:.5});p_(hand(1.42,.06,-1.11),'#e8663a',{cl:1,tag:'@mh',cs:.45});p_(Cy([0,1.95,-1.17],[0,1.95,-.94],.11,.03),BRASS,{...BR_,tag:'cape',cs:.6});
  p_(Cp([0,1.4,-.4],[0,1.95,-.96],.07),DUSK,{tag:'cape'});
  // hat, wild hair, loupe
  const H=f=>Xf(f,[.04,.66,-.08],[-.1,0,-.14]);
  p_(hd(H(U(.05,Su(.02,Cy([0,-.02,0],[0,.07,0],.74,.035),Sp([0,.6,0],.3)),Cy([0,0,0],[0,.72,0],.43,.07,.53)))),DUSK,{sk:1,tag:'hood'});
  p_(hd(H(Cy([0,.08,0],[0,.23,0],.48,.025,.49))),WINE,{sk:1,tag:'hood',cs:.7});
  p_(hd(H(cog([.28,.24,.46],.17,10,.035))),BRASS,{...BR_,tag:'hood',cs:.45});
  p_(hd(H(Cy([-.12,.45,.4],[-.12,.45,.52],.2,.025))),CRM,{tag:'hood',cs:.5});p_(hd(H(To([-.12,.45,.52],[0,0,1],.2,.035))),BRASS,{...BR_,tag:'hood',cs:.45});p_(hd(H(U(0,strip([-.12,.45,.54],[-.12,.59,.54],.018,.012),strip([-.12,.45,.54],[-.03,.4,.54],.018,.012)))),'#1c1230',{tag:'hood',cs:.35,nl:1});
  p_(hd(U(.06,[-1,1].flatMap(s=>[[.5,.86,.52],[.28,1.12,.42],[.02,1.1,.24],[-.22,.98,.32]].map(([y,x,l],i)=>Tu(.04,[[s*.56,y-.1,-.14],[s*.86,y-.06,-.16],[s*(x+.06),y+.1-i*.08,-.18-i*.05]],[.17,.12,.02]))))),'#efeaff',{sk:1,tag:'hood'});
  p_(hd(U(.012,To([-.225,.18,.74],[0,0,1],.24,.045),To([-.25,.2,.85],[0,0,1],.19,.036),To([-.28,.22,.95],[0,0,1],.14,.03),[0,2.1,4.2].map(a=>Tu(0,[[-.225+Math.cos(a)*.24,.18+Math.sin(a)*.24,.74],[-.25+Math.cos(a)*.19,.2+Math.sin(a)*.19,.85],[-.28+Math.cos(a)*.14,.22+Math.sin(a)*.14,.95]],.028)),[1.2,3.4].map(a=>Sp([-.225+Math.cos(a)*.3,.18+Math.sin(a)*.3,.74],.05)))),BRASS,{...BR_,tag:'@lens',cs:.45});
  p_(hd(Tu(0,[[-.46,.18,.72],[-.68,.22,.46],[-.74,.3,.1]],.035)),'#8a5a34',{tag:'hood',cs:.5});
  p_(tailOf(.12),DUSK,{sk:1,tag:'fur'});p_(rings(.128,.028,1),BRASS,{...BR_,tag:'fur',cs:.5,nl:1});p_(Xf(cog([0,0,0],.2,9,.04),TL[5],[0,1.2,0]),BRASS,{...BR_,tag:'fur',cs:.5});
  lids(X)}};
// ---------- Warlord ----------
const IRON='#33303f',BONE='#eadfc2',BLOOD='#c2222e';
NEW.warlord={suit:1,glove:'#3a2c34',shoe:'#33303f',sole:'#eadfc2',cuff:'#eadfc2',plain:1,
 bones:{...LID,pl1:['head',HEAD(0,.98,-.14)],pl2:['pl1',HEAD(0,1.22,-.72)],bnL:['chest',[.96,3.66,-.76]],bnR:['chest',[-.96,3.66,-.76]],tr1:['hips',[-.34,.88,.44]],tr2:['hips',[.34,.88,.44]],cp1:['chest',[0,1.46,-.44]],cp2:['cp1',[0,.92,-.64]]},
 arm:['#3a2c34','#4a3440',s=>[P(U(.03,Cy([0,0,-1.04],[0,0,-.4],.29,.06,.24)),IRON,{m:1,sk:1,tag:'fore'}),P(U(0,[-.52,-.93].map(z=>To([0,0,z],[0,0,1],z<-.7?.292:.25,.035))),BONE,{tag:'fore'}),P(U(0,[0,1,2].map(i=>Cy([s*(-.02),.24,-.58-i*.17],[s*.03,.47,-.52-i*.17],.07,.015,.012))),BONE,{tag:'fore'})]],
 make(X){const{p_,hd,cran,skin}=X;
  p_(suitOf(X,.045),'#4a3440',{sk:1,tag:'vest'});
  const cu=In(.04,Of(U(.05,X.torso,El([0,1.24,.08],[.34,.3,.32])),.095),Bx([0,1.22,0],[1,.33,1],.06));p_(cu,IRON,{m:.6,sk:1,tag:'vest'});
  // ribs of bone over the iron
  p_(In(.008,Of(cu,.022),D2((x,y)=>{const a=Math.abs(x);return Math.min(Math.max(segD([[.07,1.26],[.25,1.33],[.46,1.28]])(a,y)-.032,0-a+.06),segD([[.07,1.13],[.23,1.18],[.42,1.12]])(a,y)-.032,segD([[.07,1.0],[.2,1.03],[.34,.97]])(a,y)-.03,Math.max(a-.035,Math.abs(y-1.17)-.24))})),BONE,{tag:'vest',cs:.4});
  skull(p_,[0,1.44,.48],1.15,{tag:'cape'});
  p_(belt(X,.125,.87,.065),'#6a3a28',{tag:'cape'});
  p_(U(0,ring(6,a=>Xf(Bx([0,0,.5],[.2,.19,.045],.05),[0,.64,-.02],[-.17,a+.52,0]))),IRON,{sk:1,m:.6,tag:'robe'});p_(U(0,ring(6,a=>Xf(Bx([0,-.19,.5],[.2,.03,.058],.025),[0,.64,-.02],[-.17,a+.52,0]))),BONE,{tag:'robe',cs:.7});
  p_(U(.01,Sp([0,.9,.55],.075)),BLOOD,{cl:1,tag:'cape',cs:.5});
  for(const[s,n]of[[-1,'tr1'],[1,'tr2']]){p_(Tu(0,[[s*.34,.9,.47],[s*.37,.76,.6],[s*.38,.66,.62]],.022),'#6a3a28',{tag:'@'+n,cs:.4});skull(p_,[s*.38,.53,.61],1.2,{tag:'@'+n})}
  // shoulders: two iron plates each and horns of bone
  both((s,l)=>{const pl=(x,y,w,f)=>Xf(f,[s*x,y,-.03],[0,0,-s*w]);
   p_(U(.02,pl(.66,1.53,.45,El([0,0,0],[.35,.2,.34])),pl(.84,1.37,.8,El([0,0,0],[.25,.14,.3]))),IRON,{sk:1,m:.6,tag:'pad'});
   p_(pl(.66,1.53,.45,In(.015,Of(El([0,0,0],[.35,.2,.34]),.02),Bx([0,-.04,0],[.6,.035,.6],.01))),BONE,{tag:'pad',cs:.6});
   p_(U(.02,[[.62,1.66,.1,.58,2.12,.13],[.82,1.62,-.05,1.1,2.0,-.08],[.94,1.44,.04,1.34,1.56,.05]].map(([a,b,c,d,e,f])=>Tu(.02,[[s*a,b,c],[s*(a+(d-a)*.6),b+(e-b)*.5,c],[s*d,e,f]],[.11,.07,.015]))),BONE,{tag:'pad',cs:.65});
   const e=l.arm[1],k=l.leg[1];p_(U(.03,Cy(near(e,l.arm[2],.28),near(e,l.arm[2],.86),.235,.04,.275)),IRON,{sk:1,m:.6,tag:'vest'});p_(U(0,band(e,l.arm[2],.33,.24,.032),band(e,l.arm[2],.82,.272,.035)),BONE,{tag:'vest'});
   p_(U(.04,Cy(near(k,l.leg[2],.2),near(k,l.leg[2],.85),.215,.04,.19)),IRON,{sk:1,m:.6,tag:'vest'});p_(Cp([k[0],k[1]+.02,k[2]+.2],[k[0]+s*.04,k[1]+.1,k[2]+.4],.085,.012),BONE,{tag:'shin',cs:.6})});
  // the skull he wears for a helmet
  const bowl=Su(.03,In(.04,Of(cran,.14),Pl([0,-1,0],-.4)),[-1,1].map(s=>El([s*.25,.38,.8],[.17,.1,.2])));
  p_(hd(bowl),BONE,{sk:1,tag:'hood'});
  p_(hd(In(.008,Of(cran,.155),D2((x,y)=>{const a=Math.abs(x);return Math.min((Math.hypot((a-.22)/.15,(y-.62+(a-.22)*.45)/.095)-1)*.1,Math.max(a-.06+(y-.48)*.45,Math.abs(y-.5)-.07))}))),'#1c1230',{tag:'hood',cs:.45});
  p_(hd(U(0,[-1,1].map(s=>Sp([s*.23,.61,.75],.045)))),'#ff3b2a',{e:1,tag:'hood',cs:.5});
  p_(hd(U(.02,[-1,1].map(s=>[[.52,.43,.56,.15],[.66,.42,.4,.12]].map(([x,y,z,l])=>Cp([s*x,y,z],[s*(x+.015),y-l,z+.06],.07,.014))))),BONE,{tag:'hood',cs:.5});
  p_(hd(In(.04,Su(.03,Of(cran,.115),Of(cran,.03)),Pl([0,0,1],-.06),Pl([0,1,0],.5),Pl([0,-1,0],.45))),IRON,{sk:1,m:.6,tag:'hood'});
  p_(hd(U(.02,[-1,1].map(s=>Tu(.05,[[s*.66,.6,.02],[s*1.06,.62,-.02],[s*1.38,.9,.02],[s*1.46,1.28,.12],[s*1.3,1.66,.28]],[.24,.21,.155,.09,.016])))),'#d8c49a',{sk:1,tag:'hood'});
  p_(hd(U(0,[-1,1].flatMap(s=>[[.96,.62,-.01,1,.15,0,.225],[1.3,.83,0,.75,.65,.05,.18],[1.44,1.13,.08,.2,1,.25,.125]].map(([x,y,z,a,b,c,R])=>To([s*x,y,z],[s*a,b,c],R,.04))))),'#5a3a34',{tag:'hood',cs:.55});
  p_(hd(U(.02,[.46,.18,-.1,-.38].map((y,i)=>[Cp([0,y,-.76],[0,y-.05,-.98+i*.02],.085,.018),[-1,1].map(q=>Tu(.02,[[0,y,-.76],[q*.28,y-.04,-.72],[q*.5,y-.14,-.56]],[.055,.045,.022]))]),Tu(.02,[[0,.5,-.75],[0,-.4,-.74]],.06))),BONE,{sk:1,tag:'hood',cs:.55});
  // a red crest that falls down the back
  p_(hd(U(.04,Bx([0,.86,-.08],[.07,.09,.3],.04))),IRON,{sk:1,m:.6,tag:'hood'});
  p_(hd(U(.07,[-.17,0,.17].map((x,i)=>Tu(.04,[[x*.4,.88,.14],[x*1.2,1.32+(i==1?.22:0),-.2],[x*2,1.24+(i==1?.08:0),-.74],[x*2.8,.8-(i==1?.2:0),-1.08],[x*3.5,.3-(i==1?.24:0),-1.08]],[.08,.13,.14,.08,.018])))),BLOOD,{sk:1,tag:'@pl1>pl2',cs:.7});
  // war paint
  p_(hd(In(.008,Of(skin,.03),D2((x,y)=>{const a=Math.abs(x);return Math.max(Math.min(segD([[.28,-.07],[.46,-.14]])(a,y),segD([[.27,-.17],[.44,-.24]])(a,y))-.024)}))),BLOOD,{tag:'face',cs:.4,nl:1});
  // two torn banners
  for(const[s,n]of[[1,'bnL'],[-1,'bnR']]){
   p_(U(.02,Cp([s*.24,1.05,-.5],[s*.96,3.84,-.76],.05),Cp([s*.94,3.68,-.76],[s*1.66,3.68,-.76],.035)),'#4a2c22',{tag:'cape',cs:.7});p_(U(.02,Cp([s*.955,3.86,-.76],[s*.99,4.06,-.76],.085,.012),Sp([s*1.68,3.68,-.76],.055)),BONE,{tag:'cape',cs:.6});
   const cl_=Xf(Poly([[-.3,.62],[.3,.62],[.31,-.34],[.24,-.66],[.13,-.36],[.03,-.5],[-.06,-.3],[-.18,-.7],[-.24,-.38],[-.31,-.46]].map(([x,y])=>[s*x,y]),.032,.018),[s*1.33,3.02,-.76]);
   const flag=wavy(cl_,.07,6);p_(flag,BLOOD,{sk:1,tag:'@'+n,cs:.6});
   const on=(d,off)=>In(.008,Of(flag,off),mk((x,y,z)=>d(x-s*1.33,y-3.06),ANY));
   p_(on((x,y)=>Math.min((Math.hypot(x/.18,(y-.08)/.16)-1)*.15,Math.max(Math.abs(x)-.09,Math.abs(y+.1)-.07)),.012),BONE,{tag:'@'+n,cs:.45});
   p_(on((x,y)=>Math.min(Math.hypot(Math.abs(x)-.072,y-.06)-.048,Math.hypot(x,y+.035)-.028,Math.max(Math.abs(Math.abs(x)-.03)-.009,Math.abs(y+.14)-.035)),.024),'#1c1230',{tag:'@'+n,cs:.4,nl:1});
   p_(on((x,y)=>Math.abs(y-.4)-.035,.012),IRON,{tag:'@'+n,cs:.5})}
  const shell=(a,b,t)=>Su(.02,In(.02,Cy([0,.34,-.16],[0,1.5,-.08],a,.05,b),Pl([0,0,1],-.28)),Cy([0,.1,-.16],[0,1.7,-.08],a-t,.02,b-t),[-.7,-.36,0,.36,.7].map((x,i)=>Poly([[x-.13,0],[x+.13,0],[x+.04,.52+(i&1)*.22],[x-.02,.55+(i&1)*.22]],2,.015)));
  p_(wavy(shell(.94,.46,.07),.035,9),'#5a1420',{sk:1,tag:'@cp1>cp2',cs:.7});
  p_(tailOf(.12),'#4a3440',{sk:1,tag:'fur'});p_(rings(.128,.03,1),IRON,{m:1,tag:'fur',cs:.5,nl:1});p_(U(.02,Sp(TL[5],.17),ring(6,a=>Cp(TL[5],[TL[5][0]+Math.cos(a)*.34,TL[5][1]+Math.sin(a)*.34,TL[5][2]],.08,.012))),IRON,{m:1,sk:1,tag:'fur',cs:.6});
  lids(X)}};
// ---------- Star eater ----------
const sky=(x,y,z)=>{const a=Math.sin(x*3.1+y*2.3+Math.sin(z*3))*.5+.5,b=Math.sin(y*3.7-x*1.9+z*2.2)*.5+.5;return mix(['#120c34','#3c1a78','#b0309a'],a*a*b)};
const flameCol=c=>(x,y,z)=>mix(['#fff6b0','#ffb01f','#ff5a1e','#e0207a'],Math.hypot(x-c[0],y-c[1])*1.55-1.05);
const night=p=>{if(p.o.own)return p;const t=p.o.tag||'';if(!/^(face|fur|@lid|@tng|@drip|glove|shoe)/.test(t))return p;
 const c=new T.Color(p.c);if(p.c=='#ffffff'&&!p.o.e)return{...p,c:'#ffe79a',o:{...p.o,e:1,sk:0}};
 const l=.3*c.r+.6*c.g+.1*c.b;return{...p,c:mix(['#0b0722','#251260','#5b34b4'],Math.sqrt(l)),o:{...p.o,sk:p.o.sk||0,cl:0,m:0,cf:undefined}}};
NEW.stareater={suit:1,glove:'#251260',shoe:'#1a1048',sole:'#ffb01f',cuff:'#ffd75a',plain:1,redo:night,
 bones:{...LID,ray:['chest',[0,1.2,.47]],co1:['head',HEAD(0,.14,-.4)],co2:['head',HEAD(0,.14,-.52)],p1:['chest',[0,1.75,0]],p2:['chest',[0,2.3,0]],p3:['chest',[0,1.05,0]],
  ...Object.fromEntries([[1.55,3.2,.1],[-1.62,2.5,.2],[1.35,1.25,.5],[-1.2,3.45,-.1],[-1.45,1.0,.35]].map((q,i)=>['tw'+(i+1),['chest',q]]))},
 arm:['#251260','#1a1048',s=>[P(U(0,[0,1,2,3,4].map(i=>Sp([(i%2?.09:-.09),.23+i*.006,-.4-i*.2],.028+(i%3)*.01))),'#ffffff',{e:1,tag:'fore'}),P(U(0,To([0,0,-.42],[0,0,1],.215,.04),To([0,0,-1.0],[0,0,1],.255,.045)),'#ffd75a',{e:1,tag:'fore'}),P(Tu(0,[[0,.2,-.5],[s*.08,.23,-.66],[-s*.05,.25,-.82],[s*.04,.27,-.98]],.028),'#ffb01f',{e:1,tag:'fore'})]],
 make(X){const{p_,hd,cran,skin}=X,own={own:1};
  const body=suitOf(X,.055);p_(body,'#1a1048',{sk:1,tag:'vest',cf:sky,...own});
  // stars scattered over him, and a few bigger ones with points
  const pts=[];for(let i=0;i<130;i++){const a=rnd(i)*Math.PI*2,y=.35+rnd(i+200)*1.15,q=hit(body,[Math.sin(a)*2,y,Math.cos(a)*2],[0,y,0]);if(q&&Math.hypot(q[0],q[1]-1.2)>.34)pts.push(q)}
  p_(In(.006,Of(body,.012),U(0,pts.map((q,i)=>Sp(q,.027+(i%5==0)*.022)))),'#f4f8ff',{e:1,tag:'vest',cs:.32,...own});
  const big=pts.filter((q,i)=>i%9==4);p_(In(.006,Of(body,.018),U(0,big.map(q=>[Bx(q,[.075,.014,.075],.01),Bx(q,[.014,.075,.075],.01)]))),'#9fe8ff',{e:1,tag:'vest',cs:.3,...own});
  // cracks of light running out from the sun
  const crack=segD,lines=[[[0,1.2],[.14,1.34],[.22,1.33],[.3,1.47]],[[0,1.2],[-.16,1.33],[-.3,1.36],[-.4,1.47]],[[0,1.2],[.18,1.1],[.24,.98],[.38,.92]],[[0,1.2],[-.12,1.02],[-.24,.96],[-.24,.82]],[[.14,1.34],[.34,1.2],[.46,1.22]],[[-.16,1.33],[-.34,1.17],[-.47,1.16]],[[-.12,1.02],[0,.92],[.04,.8]]].map(crack);
  const dmin=(x,y)=>Math.min(...lines.map(f=>f(x,y)));
  p_(In(.006,Of(body,.016),D2((x,y)=>dmin(x,y)-.042+.022*Math.hypot(x,y-1.2))),'#ffd75a',{e:1,tag:'vest',cs:.33,...own});
  p_(In(.006,Of(body,.016),DB((x,y)=>Math.min(segD([[0,1.52],[.05,1.36],[-.07,1.22],[.04,1.06],[-.03,.9]])(x,y),segD([[-.07,1.22],[-.22,1.26],[-.3,1.14]])(x,y),segD([[.04,1.06],[.2,1.12],[.32,1.0]])(x,y))-.022)),'#ffc84a',{e:1,tag:'vest',cs:.33,...own});
  // the sun where the heart is
  const sun=[0,1.2,.4];p_(To([0,1.2,.44],[0,0,1],.215,.05),'#ff7a1e',{e:1,tag:'cape',cs:.5,...own});
  p_(Sp(sun,.19),'#ffd75a',{e:1,tag:'cape',cs:.5,cf:(x,y,z)=>mix(['#ffffff','#ffe14a','#ff9a1e'],Math.hypot(x,y-1.2)*6),...own});
  p_(U(.02,ring(10,(a,i)=>{const r=i&1?.31:.4,p=(q,d)=>[Math.sin(a+d)*q,1.2+Math.cos(a+d)*q,.47];return Tu(.02,[p(.2,0),p(.26,.1),p(r,.22)],[.045,.032,.012])})),'#ffb01f',{e:1,tag:'@ray',cs:.4,...own});
  // corona round the head, two rings of it that sway against each other
  const cr=(n,R0,R1,off,z,w)=>U(.07,ring(n,(a,i)=>{const q=a+off;if(Math.cos(q)<-.52)return[];const L=R1*(i&1?.86:1.06),p=(r,d,dz=0)=>[Math.sin(q+d)*r,.14+Math.cos(q+d)*r,z+dz];return blaze(p(R0,0),p((R0+L)/2,.16),p(L,.06,-.04),w)}),To([0,.14,z],[0,0,1],R0,.09));
  const C_=HEAD(0,.14,0);
  p_(hd(cr(13,.86,1.62,0,-.56,.17)),'#ff7a1e',{e:1,tag:'@co2',cs:.65,cf:flameCol(C_),...own});
  p_(hd(cr(13,.8,1.24,.24,-.36,.125)),'#ffe14a',{e:1,tag:'@co1',cs:.65,cf:(x,y,z)=>mix(['#ffffff','#ffe14a','#ffa01e'],Math.hypot(x-C_[0],y-C_[1])*2-1.6),...own});
  // a third star on the brow
  p_(hd(In(.006,Of(cran,.085),D2((x,y)=>starD(x,y-.56,.17,.66)))),'#fff6b0',{e:1,tag:'face',cs:.35,...own});
  // worlds that go round him
  const orb=(R,a,y)=>[Math.sin(a)*R,y,Math.cos(a)*R];
  const a1=orb(1.62,1.35,1.75),w1=Sp(a1,.3);p_(w1,'#ff8a3c',{tag:'@p1',cs:.55,cf:(x,y,z)=>mix(['#ff5a2a','#ffb03c','#ffe0a0','#ff7a2a'],Math.sin((y+x*.3)*26)*.5+.5),...own});p_(Xf(mk((x,y,z)=>Math.max(Math.abs(Math.hypot(x,z)-.48)-.085,Math.abs(y)-.02),[-.6,-.04,-.6,.6,.04,.6]),a1,[.35,0,.3]),'#ffe6a8',{cl:1,tag:'@p1',cs:.45,...own});
  const a2=orb(1.72,-1.5,2.3),w2=Sp(a2,.26);p_(w2,'#2f9df6',{tag:'@p2',cs:.55,...own});p_(In(.008,Of(w2,.012),mk((x,y,z)=>.35-Math.sin((x-a2[0])*17+1)*Math.sin((y-a2[1])*15)-Math.sin((z-a2[2])*16+2),ANY)),'#54e08a',{tag:'@p2',cs:.4,nl:1,...own});
  const a3=orb(1.55,2.6,1.05),w3=Su(.02,Sp(a3,.19),[[.12,.1,.1],[-.1,-.02,.15],[.02,-.13,-.15],[-.13,.1,-.09]].map(([x,y,z])=>Sp([a3[0]+x,a3[1]+y,a3[2]+z],.07)));p_(w3,'#d9d2f2',{tag:'@p3',cs:.5,...own});
  [[1.55,3.2,.1],[-1.62,2.5,.2],[1.35,1.25,.5],[-1.2,3.45,-.1],[-1.45,1.0,.35]].forEach((q,i)=>p_(Xf(U(.01,[0,1,2,3].map(j=>Xf(Cp([0,0,0],[0,.18,0],.034,.005),[0,0,0],[0,0,j*1.5708]))),q),'#fff6d0',{e:1,tag:'@tw'+(i+1),cs:.4,...own}));
  p_(tailOf(.12),'#1a1048',{sk:1,tag:'fur',cf:sky,...own});p_(blaze(TL[5],near(TL[5],[.86,1.9,-1.1],.8),[.62,2.16,-1.12],.17),'#ff7a1e',{e:1,tag:'fur',cs:.6,cf:(x,y)=>mix(['#fff6b0','#ffb01f','#ff5a1e'],(y-1.45)*1.5),...own});
  lids(X)}};
// ---------- Reaper ----------
const PALL='#262038',PALL2='#4a3a72',GHOST='#8ff6ee';
const faceless=p=>/^(face|@tng|@drip|@lid)/.test(p.o.tag||'')&&!p.o.own?null:p;
NEW.reaper={suit:1,glove:'#e6e2cf',shoe:'#1d182c',sole:'#4a3a72',cuff:'#e6e2cf',plain:1,redo:faceless,
 bones:{cp1:['chest',[0,1.5,-.42]],cp2:['cp1',[0,.9,-.64]],eyes:['head',HEAD(0,.14,.7)],jaw:['head',HEAD(0,-.2,.46)],s1:['chest',[0,2.35,0]],s2:['chest',[0,1.55,0]],s3:['chest',[0,.85,0]],r1:['foreL',[.88,1.0,.0]],r2:['foreR',[-.88,1.0,.0]],r3:['hips',[-.3,.8,.44]],r4:['hips',[.3,.8,.44]]},
 arm:['#e6e2cf',PALL,s=>[P(Su(.02,Cy([0,0,-1.5],[0,0,-.62],.28,.05,.38),Cy([0,0,-.9],[0,0,-.4],.26,.02,.34),[0,1,2,3,4].map(i=>Sp([Math.cos(i*1.26+.3)*.4,Math.sin(i*1.26+.3)*.4,-.6],.17))),PALL,{sk:1,tag:'fore'}),P(U(0,[-.1,0,.1].map(x=>Tu(0,[[x*1.4,.135,-.16],[x,.15,.02],[x*1.8,.14,.14]],.028))),'#e6e2cf',{tag:'hand'}),P(U(0,To([0,0,-.44],[0,0,1],.215,.03)),GHOST,{e:1,tag:'fore'})]],
 make(X){const{p_,hd,cran}=X,own={own:1};
  p_(suitOf(X,.055),'#1d182c',{sk:1,tag:'vest'});
  // nothing under the hood
  p_(hd(Of(U(.2,cran,El([0,-.25,.25],[.5,.4,.4])),.06)),'#05030a',{e:1,tag:'hood',...own});
  p_(hd(U(0,[-1,1].map(s=>Xf(El([0,0,0],[.15,.085,.06]),[s*.24,.14,.715],[0,s*.18,s*.3])))),GHOST,{e:1,tag:'@eyes',cs:.45,...own});
  p_(hd(U(0,[-1,1].map(s=>Sp([s*.22,.14,.775],.04)))),'#ffffff',{e:1,tag:'@eyes',cs:.4,...own});
  // the jaw bone
  p_(hd(U(.035,Tu(.04,[[-.43,-.14,.55],[-.36,-.42,.68],[-.16,-.55,.76],[0,-.57,.78],[.16,-.55,.76],[.36,-.42,.68],[.43,-.14,.55]],[.05,.065,.075,.095,.075,.065,.05]))),BONE,{tag:'@jaw',cs:.55,...own});
  p_(hd(U(0,[-.24,-.14,-.047,.047,.14,.24].map(x=>Cp([x,-.52+x*x*1.2,.79-x*x*.9],[x*1.02,-.4+x*x*1.4,.8-x*x*.9],.04,.018)))),'#fff8e4',{tag:'@jaw',cs:.38,...own});
  // deep hood with a point that hangs back
  const open=El([0,-.1,.86],[.66,.72,.62]),hood=Su(.05,hd(U(.14,Of(cran,.2),El([0,.62,.18],[.56,.36,.5]),Tu(.1,[[0,.6,-.3],[0,.86,-.72],[0,.62,-1.12],[0,.22,-1.22]],[.42,.28,.13,.02]))),hd(open),hd(Of(cran,.1)),Bx([0,1.2,.6],[1.4,.24,1],.05));
  p_(hood,PALL,{sk:1,tag:'hood',...own});p_(Su(.02,In(.02,Of(hood,.018),hd(Of(open,.14))),hd(open)),PALL2,{sk:1,tag:'hood',cs:.7,...own});
  p_(U(.08,To([0,1.52,-.02],[0,1,.1],.4,.13),[-1,1].map(s=>El([s*.46,1.46,0],[.3,.17,.33]))),PALL,{sk:1,tag:'cape'});
  p_(U(.02,Sp([0,1.4,.52],.09)),BONE,{tag:'cape',cs:.6});p_(U(0,Sp([0,1.4,.615],.038)),GHOST,{e:1,tag:'cape',cs:.4});
  // the cloak: back and skirt, both in rags
  const rags=(n,R,y,h)=>ring(n,(a,i)=>{const x=Math.sin(a+.2),z=Math.cos(a+.2),l=h*(.55+rnd(i+n)*.7);return Xf(Poly([[-.14,-1],[.14,-1],[.02,l],[-.02,l]],.4,.012),[x*R,y,z*R-.1],[0,a+.2,0])});
  const shell=(a,b,t,y0)=>Su(.02,In(.02,Cy([0,y0,-.14],[0,1.52,-.08],a,.05,b),Pl([0,0,1],-.2)),Cy([0,y0-.2,-.14],[0,1.7,-.08],a-t,.02,b-t),rags(15,a*.96,y0+.04,.5));
  const t_={sk:1,tag:'@cp1>cp2',cs:.7};p_(wavy(shell(1.22,.46,.08,.06),.07),PALL,t_);p_(wavy(shell(1.14,.4,.05,.22),.07),PALL2,{...t_,nl:1});
  p_(Su(.02,In(.02,Cy([0,.22,0],[0,.98,0],.6,.05,.42),Bx([0,.6,0],[.8,.4,.8],.04)),Cy([0,0,0],[0,1.1,0],.52,.02,.34),rags(13,.57,.26,.36)),PALL,{sk:1,tag:'robe',cs:.7});
  p_(belt(X,.14,.9,.06),'#6a5a3a',{tag:'cape'});p_(To([.04,.9,.52],[0,0,1],.08,.03),BONE,{tag:'cape',cs:.5});
  for(const[s,n]of[[-1,'r3'],[1,'r4']])p_(ribbon([[s*.3,.86,.54],[s*.38,.56,.62],[s*.34,.26,.62]],.08,.022),PALL2,{sk:1,tag:'@'+n,cs:.7});
  both((s,l)=>{const e=l.arm[1],h=l.arm[2];p_(Su(.02,Cy(near(e,h,.05),near(e,h,.84),.24,.05,.32),Sp(near(e,h,1.08),.28)),PALL,{sk:1,tag:'vest'});
   p_(ribbon([near(e,h,.6).map((v,i)=>v-(i==1?.24:0)),[s*.98,.66,-.04],[s*.92,.38,-.1]],.08,.022),PALL,{sk:1,tag:'@'+(s>0?'r1':'r2'),cs:.7})});
  // the scythe
  p_(Tu(.02,[[-.82,.3,-.9],[-.3,1.28,-.95],[.24,2.4,-.92],[.86,3.62,-.76]],.062),'#6a4430',{cl:.4,tag:'cape',cs:.8});p_(U(0,[[-.3,1.28,-.95],[.02,1.94,-.93],[.72,3.34,-.78]].map(q=>To(q,[.46,.9,0],.068,.03))),BONE,{tag:'cape',cs:.55});
  const arc=(cx,cy,R,a0,a1,n=9)=>Array.from({length:n},(_,i)=>{const a=a0+(a1-a0)*i/(n-1);return[cx+Math.cos(a)*R,cy+Math.sin(a)*R]});
  const outer=arc(-.22,2.36,1.62,.9,2.9),inner=arc(-.14,1.86,1.76,2.62,1.14);const blade=Poly([[1.0,3.56],...outer,...inner,[.86,3.38]],.04,.026),B_=Xf(blade,[0,0,-.76]);
  p_(B_,'#aeb8d4',{m:1,tag:'cape',cs:.6});p_(In(.008,Of(B_,.012),mk((x,y,z)=>Math.hypot(x+.14,y-1.86)-1.9,ANY)),GHOST,{e:1,tag:'cape',cs:.45});
  skull(p_,[.86,3.54,-.66],1.6,{tag:'cape'});
  // three souls that circle him, each with a face of its own
  [['s1',2.35,1.5,1.25],['s2',1.55,1.72,-2.2],['s3',.85,1.5,2.75]].forEach(([n,y,R,a],i)=>{const W_=(x,y2,z)=>[x*Math.cos(a)+(R+z)*Math.sin(a),y+y2,-x*Math.sin(a)+(R+z)*Math.cos(a)];
   const h=U(.09,Sp(W_(0,0,0),.23),Tu(.08,[W_(-.05,0,0),W_(-.31,.02,-.02),W_(-.54,-.12,-.14),W_(-.75,.02,-.28)],[.2,.13,.07,.019]));
   p_(h,'#c8fffa',{e:1,tag:'@'+n,cs:.55,cf:(x,y2,z)=>mix(['#eafffd','#8ff6ee','#3aa8d8'],Math.hypot(x-W_(0,0,0)[0],z-W_(0,0,0)[2])*2.2-.25),...own});
   const face=(pts,c)=>p_(U(0,pts.map(([x,y2,rx,ry])=>Xf(El([0,0,0],[rx,ry,.035]),W_(x*1.2,y2*1.2,.217),[0,a,0]))),c,{e:1,tag:'@'+n,cs:.3,...own});
   face([[[-.07,.04,.04,.055],[.07,.04,.04,.055],[0,-.08,.035,.055]],[[-.07,.04,.052,.028],[.07,.04,.052,.028],[0,-.07,.07,.03]],[[-.07,.045,.035,.035],[.07,.03,.055,.055],[.01,-.085,.05,.025]]][i],'#123248')});
  p_(tailOf(.11),'#1d182c',{sk:1,tag:'fur'});p_(U(0,[1,2,3,4].map(i=>To(TL[i],dir(TL[i-1],TL[i+1]),.115,.035))),BONE,{tag:'fur',cs:.6});p_(blaze(TL[5],near(TL[5],[.84,1.8,-1.1],.9),[.7,2.02,-1.08],.13),GHOST,{e:1,tag:'fur',cs:.6})}};
// ---------- Ape god ----------
const AU='#ffc83d',PEARL='#fffaf0',AU_={m:1,cl:1},PINKF=(y0,h)=>(x,y,z)=>mix(['#ffc4ec','#ff4fbc','#e8188c','#8a1ce0'],(y-y0)/h);
NEW.apegod={suit:1,glove:'#ffc83d',shoe:'#ffc83d',sole:'#fffaf0',cuff:'#fffaf0',plain:1,tris:13500,
 bones:{...LID,halo:['head',HEAD(0,.3,-.96)],f1:['head',HEAD(0,.72,.06)],f2:['head',HEAD(-.4,.66,-.04)],f3:['head',HEAD(.4,.66,-.04)],wL:['chest',[.3,1.62,-1.08]],wR:['chest',[-.3,1.62,-1.08]],
  ...Object.fromEntries([1,-1].flatMap((s,j)=>[[1.5,3.18],[2.02,2.12],[1.68,1.04]].map(([x,y],i)=>['h'+(j*3+i+1),['chest',[s*x,y,-.24]]]))),sh1:['hips',[0,.86,.46]],sh2:['sh1',[0,.52,.54]],bk1:['chest',[0,1.4,-.44]],bk2:['bk1',[0,.86,-.62]]},
 arm:['#ffc83d','#fffaf0',s=>[P(U(.03,Cy([0,0,-1.06],[0,0,-.42],.29,.06,.235)),PEARL,{sk:1,cl:1,tag:'fore'}),P(U(0,[-.44,-.74,-1.04].map((z,i)=>To([0,0,z],[0,0,1],.238+i*.027,.04))),AU,{...AU_,tag:'fore'}),P(El([0,.27,-.72],[.1,.07,.14]),'#ff2fa8',{e:1,tag:'fore'}),P(El([0,.15,-.02],[.08,.05,.1]),'#4be1ff',{e:1,tag:'hand'})]],
 make(X){const{p_,hd,cran}=X;
  p_(suitOf(X,.05),PEARL,{sk:1,cl:.6,tag:'vest'});
  const cu=In(.04,Of(U(.05,X.torso,El([0,1.25,.08],[.35,.29,.32])),.095),Bx([0,1.22,0],[1,.31,1],.07));p_(cu,PEARL,{sk:1,cl:1,tag:'vest'});
  p_(U(0,In(.01,Of(cu,.022),Bx([0,1.52,0],[1,.035,1],.01)),In(.01,Of(cu,.022),Bx([0,.92,0],[1,.035,1],.01))),AU,{...AU_,tag:'vest'});
  p_(In(.008,Of(cu,.02),D2((x,y)=>{const a=Math.abs(x);return Math.min(segD([[0,1.0],[.06,1.14],[.24,1.2],[.46,1.38]])(a,y),segD([[.1,1.17],[.3,1.08],[.46,1.14]])(a,y),segD([[.06,1.38],[.2,1.46],[.34,1.46]])(a,y))-.028})),AU,{...AU_,tag:'vest',cs:.4});
  p_(U(.02,Su(.01,Cy([0,1.27,.42],[0,1.27,.52],.15,.03),Sp([0,1.27,.57],.085)),ring(8,(a,i)=>Cp([Math.sin(a)*.14,1.27+Math.cos(a)*.14,.48],[Math.sin(a)*(i&1?.2:.25),1.27+Math.cos(a)*(i&1?.2:.25),.47],.035,.012))),AU,{...AU_,tag:'cape',cs:.5});
  p_(El([0,1.27,.52],[.095,.095,.075]),'#ff2fa8',{e:1,tag:'cape',cs:.4,cf:(x,y)=>mix(['#ffd0ee','#ff2fa8','#b01080'],Math.hypot(x+.03,y-1.3)*9)});
  p_(belt(X,.13,.86,.07),AU,{...AU_,tag:'cape'});p_(U(0,[-.28,.28].map(x=>Sp([x,.86,.45],.062))),'#4be1ff',{e:1,tag:'cape',cs:.4});p_(El([0,.86,.51],[.11,.09,.06]),'#ff2fa8',{e:1,tag:'cape',cs:.4});
  // a long white cloth before and behind, gold edged
  const cloth=Xf(Poly([[-.2,.86],[.2,.86],[.24,.3],[0,.14],[-.24,.3]],.035,.02),[0,0,.54]);p_(wavy(cloth,.02),PEARL,{sk:1,tag:'@sh1>sh2',cs:.6});p_(In(.008,Of(wavy(cloth,.02),.012),D2((x,y)=>Math.min(Math.abs(Math.abs(x)-.15)-.022,starD(x,y-.5,.1,.55)))),AU,{...AU_,tag:'@sh1>sh2',cs:.35});
  const shell=(a,b,t)=>Su(.02,In(.02,Cy([0,.24,-.14],[0,1.46,-.08],a,.05,b),Pl([0,0,1],-.28)),Cy([0,0,-.14],[0,1.66,-.08],a-t,.02,b-t),[-.5,0,.5].map(x=>Cy([x,.22,-1.5],[x,.22,0],.17,.02)));
  p_(wavy(shell(.84,.45,.07),.04),PEARL,{sk:1,tag:'@bk1>bk2',cs:.7});p_(wavy(shell(.8,.42,.05),.04),'#ff4fb8',{tag:'@bk1>bk2',cs:.7,nl:1});
  p_(U(0,ring(6,a=>Math.cos(a+.52)>.8?[]:Xf(Bx([0,0,.5],[.17,.17,.045],.06),[0,.66,-.02],[-.2,a+.52,0]))),PEARL,{sk:1,cl:1,tag:'robe'});p_(U(0,ring(6,a=>Math.cos(a+.52)>.8?[]:Xf(Bx([0,-.17,.5],[.18,.035,.06],.025),[0,.66,-.02],[-.2,a+.52,0]))),AU,{...AU_,tag:'robe'});
  both((s,l)=>{const e=l.arm[1],k=l.leg[1],pl=(i,f)=>Xf(f,[s*(.65+.09*i),1.56-.16*i,-.02],[0,0,-s*(.4+.22*i)]);
   p_(U(0,[0,1,2].map(i=>pl(i,El([0,0,0],[.23-.02*i,.09,.31-.02*i])))),PEARL,{sk:1,cl:1,tag:'pad'});p_(U(0,[0,1,2].map(i=>pl(i,In(.012,Of(El([0,0,0],[.23-.02*i,.09,.31-.02*i]),.016),Bx([0,-.035,0],[.5,.026,.5],.01))))),AU,{...AU_,tag:'pad',cs:.6});
   p_(pl(0,U(.02,Tu(.03,[[0,.05,0],[.06,.28,-.02],[.2,.46,-.04]],[.1,.065,.014]))),AU,{...AU_,tag:'pad',cs:.55});p_(pl(0,Sp([-.04,.1,.12],.065)),'#4be1ff',{e:1,tag:'pad',cs:.4});
   p_(U(.03,Cy(near(e,l.arm[2],.28),near(e,l.arm[2],.86),.23,.04,.27)),PEARL,{sk:1,cl:1,tag:'vest'});p_(U(0,band(e,l.arm[2],.32,.235,.035),band(e,l.arm[2],.83,.268,.038)),AU,{...AU_,tag:'vest'});
   p_(U(.04,Cy(near(k,l.leg[2],.15),near(k,l.leg[2],.84),.215,.04,.19),Sp([k[0],k[1],k[2]+.13],.11)),PEARL,{sk:1,cl:1,tag:'vest'});p_(U(0,band(k,l.leg[2],.25,.215,.032),band(k,l.leg[2],.82,.19,.035)),AU,{...AU_,tag:'vest'});p_(Sp([k[0],k[1],k[2]+.25],.05),'#ff2fa8',{e:1,tag:'shin',cs:.4})});
  // the crown band, the third eye and the fire
  p_(hd(In(.015,Of(cran,.085),Xf(Bx([0,0,0],[1.2,.075,1.2],.03),[0,.54,0],[-.08,0,0]))),AU,{...AU_,tag:'hood'});
  const eye=(a,b)=>(x,y)=>(Math.hypot(x/a,(y-.57)/b)-1)*b;
  p_(hd(In(.008,Of(cran,.105),D2(eye(.17,.12)))),AU,{...AU_,tag:'face',cs:.4});p_(hd(In(.006,Of(cran,.125),D2(eye(.135,.085)))),'#ffffff',{e:1,tag:'face',cs:.35});p_(hd(In(.005,Of(cran,.14),D2((x,y)=>Math.hypot(x,y-.57)-.062))),'#ff2fa8',{e:1,tag:'face',cs:.3});p_(hd(In(.004,Of(cran,.152),D2((x,y)=>Math.hypot(x/.018,(y-.57)/.052)*.018-.018))),'#1c1230',{e:1,tag:'face',cs:.25});
  p_(hd(U(0,[-1,1].flatMap(s=>[Sp([s*.72,.5,.2],.08),Sp([s*.78,.18,.12],.06)]))),'#4be1ff',{e:1,tag:'hood',cs:.45});
  p_(hd(U(.04,[-1,1].map(s=>Tu(.03,[[s*.7,.5,.16],[s*.92,.78,.04],[s*.96,1.14,-.04]],[.11,.08,.016])))),AU,{...AU_,tag:'hood'});
  const fl=(n,list)=>p_(hd(U(.1,list.map(([a,m,b,w])=>blaze(a,m,b,w)))),'#ff4fb8',{e:1,tag:'@'+n,cs:.6,cf:PINKF(HEAD(0,.7,0)[1],1.0)});
  fl('f1',[[[0,.62,.24],[.06,1.12,.18],[-.02,1.68,-.06],.25],[[.14,.66,-.1],[.24,1.06,-.28],[.16,1.46,-.52],.2],[[-.14,.66,-.1],[-.24,1.0,-.3],[-.24,1.3,-.56],.18]]);
  fl('f2',[[[-.34,.62,.14],[-.56,.98,.1],[-.5,1.38,-.08],.19],[[-.52,.5,-.14],[-.82,.74,-.24],[-.86,1.1,-.46],.16]]);
  fl('f3',[[[.34,.62,.14],[.56,.98,.1],[.5,1.38,-.08],.19],[[.52,.5,-.14],[.82,.74,-.24],[.86,1.1,-.46],.16]]);
  // the halo turns behind the head
  const c=HEAD(0,.3,-.96),at=(r,a,z=c[2])=>[Math.sin(a)*r,c[1]+Math.cos(a)*r,z];
  p_(U(.02,To(c,[0,0,1],1.24,.06),To(c,[0,0,1],1.0,.03),ring(8,a=>Tu(.03,[at(1.24,a),at(1.44,a),at(1.64,a)],[.09,.055,.014])),ring(8,a=>Sp(at(1.4,a+.39),.065))),AU,{...AU_,tag:'@halo',cs:.6});
  p_(U(0,ring(16,(a,i)=>{const q=(r,d)=>at(r,a+d),g=[[[1.06,-.04],[1.18,0],[1.06,.04]],[[1.18,-.04],[1.06,.02],[1.18,.05]],[[1.06,0],[1.19,0]],[[1.07,-.05],[1.17,.05]]][i%4];return Tu(0,g.map(([r,d])=>q(r,d)),.022)})),'#fff6b0',{e:1,tag:'@halo',cs:.35});
  p_(U(0,ring(8,a=>Sp(at(1.24,a+.39,c[2]+.06),.045))),'#ff2fa8',{e:1,tag:'@halo',cs:.4});
  // wings of light
  for(const[s,n]of[[1,'wL'],[-1,'wR']]){const root=[s*.3,1.62,-1.12],fe=[[1.3,4.02,.16],[2.35,3.86,.17],[3.08,3.28,.18],[3.4,2.48,.18],[3.2,1.64,.17],[2.62,.94,.15],[1.8,.5,.12]];
   const feath=([x,y,w],i)=>{const a=[s*.34,1.6,-1.12-i*.012],b=[s*x,y,-1.16-i*.012],m=near(a,b,.55);m[1]+=.16;const q=near(a,b,.82);q[1]+=.1;return Tu(.04,[a,m,q,b],[w*.45,w,w*.8,.022])};
   p_(U(.015,fe.map(feath)),AU,{e:1,tag:'@'+n,cs:.75,cf:(x,y,z)=>mix(['#ffe27a','#ffc030','#ff8a3c','#ff3fae','#8a3cf0'],(Math.hypot(x-root[0],y-root[1])-.6)/2.4)});
   p_(Tu(.08,[root,[s*.9,2.6,-1.12],[s*1.5,3.16,-1.15],[s*1.36,3.96,-1.16]],[.14,.12,.08,.02]),AU,{...AU_,tag:'@'+n,cs:.6})}
  // six golden hands
  [1,-1].forEach((s,j)=>[[1.5,3.18,.5],[2.02,2.12,1.35],[1.68,1.04,2.15]].forEach(([x,y,w],i)=>{const n='h'+(j*3+i+1),H=f=>Xf(f,[s*x,y,-.24],[0,-s*.2,-s*w],1.45);
   const hf=U(.05,Bx([0,0,0],[.13,.14,.06],.06),[-.087,-.029,.029,.087].map((q,k)=>Tu(.01,[[q,.1,0],[q*1.25,.22+(k==1||k==2?.03:0),.01],[q*1.4,.31+(k==1||k==2?.05:0),.05]],[.036,.033,.026])),Tu(.03,[[-s*.1,-.05,0],[-s*.2,.04,.04],[-s*.22,.14,.08]],[.05,.042,.028]));
   p_(H(hf),'#ffb01f',{...AU_,sk:1,tag:'@'+n,cs:.5});p_(H(Cy([0,-.24,0],[0,-.13,0],.11,.03,.125)),PEARL,{cl:1,tag:'@'+n,cs:.5});p_(H(To([0,-.25,0],[0,1,0],.095,.032)),'#ff4fb8',{e:1,tag:'@'+n,cs:.4});p_(H(El([0,0,.062],[.055,.07,.03])),'#4be1ff',{e:1,tag:'@'+n,cs:.35})}));
  p_(tailOf(.12),PEARL,{sk:1,cl:1,tag:'fur'});p_(U(0,[1,2,3,4].map(i=>To(TL[i],dir(TL[i-1],TL[i+1]),.128,.038))),AU,{...AU_,tag:'fur',cs:.6});p_(blaze(TL[5],near(TL[5],[.86,1.9,-1.14],.8),[.64,2.16,-1.16],.17),'#ff4fb8',{e:1,tag:'fur',cs:.6,cf:PINKF(TL[5][1],.7)});
  lids(X)}};

// ========== Zombies and Horror, 69 and 70 ==========
// ---------- Patient zero ----------
// one surface cut into pieces of different stuff, a later region wins over an earlier one
const cuts=(p_,S,list,base,how)=>{p_(Su(0,S,list.map(q=>q[0])),base,how);list.forEach(([g,c,lift=0,o=how],i)=>p_(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))};
// a seam with its crossing stitches, flat, along points in x and y
const seam=(pts,gap=.085,len=.045)=>{const L=[segD(pts)];for(let i=1;i<pts.length;i++){const[a,b]=pts[i-1],[c,d]=pts[i],l=Math.hypot(c-a,d-b),nx=(b-d)/l*len,ny=(c-a)/l*len,n=Math.max(1,Math.round(l/gap));for(let j=0;j<n;j++){const t=(j+.5)/n,x=a+(c-a)*t,y=b+(d-b)*t;L.push(segD([[x-nx,y-ny],[x+nx,y+ny]]))}}return(x,y)=>Math.min(...L.map(f=>f(x,y)))-.013};
// the sign for something catching: three broken rings round a dot
const bio=(x,y,s)=>{x/=s;y/=s;let d=Math.hypot(x,y)-.17;for(let i=0;i<3;i++){const a=i*2.0944,cx=Math.sin(a)*.5,cy=Math.cos(a)*.5;d=Math.min(d,Math.max(Math.abs(Math.hypot(x-cx,y-cy)-.42)-.12,.25-Math.hypot(x-cx*1.55,y-cy*1.55)))}return d*s};
const FL='#9a6cc4',FG='#8fc24a',STITCH='#241030',HAZ='#ffd21a',GOWN='#c4e4e8',GOO='#8dff3a';
const noEye=p=>!p.o.own&&/^(face|@lid)/.test(p.o.tag||'')&&p.f.b[3]<.1&&p.f.b[4]>2.4&&p.f.b[1]>1.85?null:p;
NEW.patient0={suit:1,glove:FL,shoe:'#e4eef2',sole:'#8fa4b8',cuff:HAZ,plain:1,tris:13500,redo:noEye,
 bones:{...LID,brn:['head',HEAD(0,.76,-.04)],bb1:['head',HEAD(-.38,.72,.1)],bb2:['head',HEAD(.37,.72,.14)],bb3:['head',HEAD(.08,.72,.36)],eye:['head',HEAD(-.23,.12,.66)],
  bag:['chest',[-.86,3.34,-.68]],tube:['bag',[-.86,2.68,-.68]],hose:['chest',[-.36,3.36,-.68]],w1:['chest',[-.36,.36,-.5]],w2:['chest',[-.57,.36,-.82]],w3:['chest',[-.15,.36,-.82]],pus:['armL',[.6,1.72,-.02]],tg:['foreR',[-.86,.9,.4]]},
 arm:[FL,FL,s=>s<0?[P(U(0,To([0,0,-.46],[0,0,1],.225,.05)),HAZ,{tag:'fore'}),P(ribbon([[-.12,.235,-1.2],[.1,.255,-.98],[-.08,.25,-.76]],.022,.018),STITCH,{tag:'fore'}),P(U(0,[-1.15,-1.0,-.86].map(z=>Cp([-.08,.25,z],[.08,.25,z+.05],.018))),STITCH,{tag:'fore'}),P(El([.06,.2,-1.2],[.14,.08,.17]),FG,{cl:.5,tag:'fore'})]
   :[P(U(.14,Tu(.05,[[0,0,-1.6],[.04,.02,-.95],[0,0,-.42]],[.25,.36,.27]),El([.1,.12,-.9],[.24,.22,.3]),El([-.16,.06,-.55],[.18,.17,.22])),FL,{sk:1,cl:.5,tag:'fore'}),P(U(.02,El([-.1,.31,-.98],[.13,.07,.17]),El([.24,.18,-.62],[.09,.09,.13])),FG,{cl:.7,tag:'fore'}),P(U(0,[[.08,-.78,.16],[.2,-1.04,.18],[-.12,-1.2,-.1],[.14,-1.34,.05]].map(([x,z,k])=>Tu(.02,[[x,.24,z],[x+k*.5,.46,z-.05],[x+k,.6,z-.16]],[.075,.048,.012]))),BONE,{cl:.4,tag:'fore'}),P(El([.12,.32,-.6],[.085,.07,.085]),GOO,{e:1,tag:'fore'}),P(U(.01,[-.18,0,.18].map(x=>Tu(.02,[[x,.14,.3],[x*1.15,.16,.46],[x*1.25,.04,.6]],[.07,.045,.01]))),BONE,{cl:.4,tag:'hand'})]],
 make(X){const{p_,hd}=X,own={own:1},M={sk:1,cl:.25,...own},body=suitOf(X,.04);
  // flesh all over, patched in two colours and sewn
  p_(body,FL,{...M,tag:'vest'});
  p_(In(.008,Of(body,.012),U(0,[[-.18,.98,.3,.2],[.3,.5,.2,.17],[-.38,.34,.1,.14],[.2,1.34,-.3,.24],[-.5,1.1,0,.2]].map(([x,y,z,r])=>Sp([x,y,z],r)))),FG,{...M,tag:'vest'});
  p_(In(.008,Of(body,.026),D2((x,y)=>Math.min(seam([[-.36,.96],[-.16,1.06],[.02,.98],[.2,1.04]])(x,y),seam([[.16,.6],[.24,.42],[.2,.24]])(x,y),seam([[-.28,.56],[-.2,.36],[-.3,.22]])(x,y)))),STITCH,{tag:'vest',cs:.4,nl:1,...own});
  // the gown: torn open, one shoulder gone
  const torn=pts=>In(0,Poly(pts,2,.012),Pl([0,0,-1],-.05));
  const top=Su(.015,In(.02,Of(U(.05,X.torso),.092),Bx([0,1.2,0],[1,.37,1],.03)),Sp([.56,1.46,.02],.34),
   torn([[-.06,1.06],[.08,1.14],[.14,1.02],[.3,1.0],[.17,.94],[.2,.84],[.06,.92],[-.08,.86],[-.02,.97],[-.18,1.0]]),
   torn([[-.34,1.44],[-.2,1.38],[-.22,1.48],[-.1,1.7],[-.3,1.7]]));
  p_(top,GOWN,{sk:1,...own,tag:'vest'});
  p_(In(.005,Of(top,.01),D2((x,y)=>{const q=Math.round(x/.15),r=Math.round((y-.03*(q&1))/.14);return Math.hypot(x-q*.15,y-r*.14-.03*(q&1))-.022})),'#4d9aa8',{tag:'vest',cs:.45,nl:1,...own});
  const rag=(n,R,y)=>ring(n,(a,i)=>{const x=Math.sin(a+.16),z=Math.cos(a+.16),l=.1+rnd(i*3+n)*.22;return Xf(Poly([[-.09,-.3],[.09,-.3],[.012,l],[-.012,l]],.25,.01),[x*R,y,z*R-.03],[0,a+.16,0])});
  const skirt=Su(.015,In(.015,Cy([0,.4,-.04],[0,.94,-.02],.62,.03,.46),Bx([0,.68,0],[.8,.25,.8],.02)),Cy([0,.2,-.04],[0,1.1,-.02],.53,.02,.35),rag(13,.57,.47),Xf(Poly([[-.14,-1],[.14,-1],[.01,.3],[-.01,.3]],.4,.01),[.16,.6,.55]));
  p_(skirt,GOWN,{sk:1,...own,tag:'robe'});p_(belt(X,.115,.89,.04),'#7fb8c4',{tag:'cape',cs:.7,...own});
  const R_=LIMB(-1).arm;p_(Cy(near(R_[0],R_[1],-.06),near(R_[0],R_[1],.68),.235,.04,.25),GOWN,{sk:1,...own,tag:'vest'});
  // strap of the drip stand
  p_(front(X,.112,(x,y)=>Math.abs(y-1.16+x*.95)*.72-.045),'#5a4632',{tag:'vest',cs:.6,...own});
  // tag on the chest
  p_(front(X,.128,(x,y)=>(Math.abs(x+.2)+Math.abs(y-1.29)-.18)*.7),HAZ,{tag:'vest',cs:.5,...own});p_(front(X,.142,(x,y)=>bio(x+.2,y-1.285,.11)),'#1c1230',{tag:'vest',cs:.32,nl:1,...own});
  // wrist tag that swings
  const tg=Bx([-.92,.45,.5],[.095,.13,.024],.018);p_(tg,HAZ,{tag:'@tg',cs:.6,...own});p_(In(.005,Of(tg,.012),D2((x,y)=>bio(x+.92,y-.44,.08))),'#1c1230',{tag:'@tg',cs:.3,nl:1,...own});p_(Tu(0,[[-.9,.78,.44],[-.92,.56,.5]],.016),'#1c1230',{tag:'@tg',cs:.4,...own});
  // the big arm
  const[a,e,h]=LIMB(1).arm,big=U(.12,Sp(near(a,e,.05),.25),Cp(a,e,.23,.27),Sp([.63,1.62,-.04],.18),Cp(e,near(e,h,.75),.27,.38),El(h,[.41,.39,.43]),[-.2,0,.2].map(d=>Sp([h[0]+d,h[1]+.16-Math.abs(d)*.2,h[2]+.32],.14)),Sp([e[0]+.1,e[1]+.12,e[2]-.08],.2));
  const spots=U(0,[[.62,1.74,.06,.15],[.9,1.2,.18,.2],[1.04,.86,.12,.18],[.74,.62,.6,.2],[1.15,.75,.5,.15],[.7,1.22,-.24,.18]].map(([x,y,z,r])=>Sp([x,y,z],r)));
  p_(Su(0,big,spots),FL,{...M,tag:'vest'});p_(In(0,Of(big,.012),spots),FG,{...M,tag:'vest',cl:.7});
  const band_=(x,y,z)=>Math.abs((x-e[0])*.6+(y-e[1])*.8+.13);
  p_(In(.008,Of(big,.026),mk((x,y,z)=>Math.min(band_(x,y,z)-.018,Math.max(band_(x,y,z)-.065,Math.abs(Math.sin(Math.atan2(z-e[2],x-e[0])*11))*.1-.025)),ANY)),STITCH,{tag:'vest',cs:.45,nl:1,...own});
  p_(U(0,[[.62,1.74,-.05,.55,.85,-.2],[.84,1.54,-.1,.9,.35,-.25],[1.04,1.2,-.06,1,.2,-.2],[1.2,.98,.1,1,.25,0]].map(([x,y,z,i,j,k],n)=>{const l=.36-n*.03;return Tu(.02,[[x,y,z],[x+i*l*.6,y+j*l*.6+.04,z+k*l],[x+i*l*.8,y+j*l+.14,z+k*l*1.6]],[.105,.065,.012])})),BONE,{cl:.4,tag:'pad',cs:.65,...own});
  p_(U(0,[-.2,0,.2].map(d=>Tu(.02,[[h[0]+d,h[1]+.04,h[2]+.38],[h[0]+d*1.15,h[1]-.02,h[2]+.58],[h[0]+d*1.2,h[1]-.2,h[2]+.66]],[.08,.05,.01]))),BONE,{cl:.4,tag:'vest',cs:.6,...own});
  p_(U(.02,Sp([.6,1.76,.06],.11),Sp([.5,1.72,.17],.065),Sp([.7,1.72,.14],.055)),GOO,{e:1,tag:'@pus',cs:.6,...own});
  // half the face has turned
  const S=hd(U(.06,Of(X.cran,.064),Of(El([0,-.22,.4],[.42,.3,.28]),.02))),half=hd(D2((x,y)=>Math.max(x+.035+.028*Math.sin(y*26),-.1+.03*Math.sin(x*22)-y,-.72-x))),hole=hd(D2((x,y)=>(Math.hypot((x+.235)/.19,(y-.165)/.215)-1)*.19));
  p_(Su(.005,In(.008,S,half),hole),FG,{...M,tag:'face',cs:.6});p_(In(.008,Of(S,-.012),hole),'#1c0a28',{tag:'face',cs:.5,nl:1,...own});
  p_(In(.006,Of(S,.014),hd(D2((x,y)=>Math.min(seam([[-.02,.5],[-.06,.34],[-.02,.2],[-.06,.02],[-.04,-.08]],.1,.05)(x,y),seam([[-.44,.44],[-.56,.22],[-.54,0]],.1,.04)(x,y))))),STITCH,{tag:'face',cs:.35,nl:1,...own});
  p_(hd(Tu(.02,[[-.44,.43,.52],[-.24,.46,.65],[-.08,.36,.69]],[.04,.065,.04])),'#5a7a2c',{tag:'face',cs:.5,...own});
  // one eye out on its string
  p_(hd(Tu(.02,[[-.23,.15,.56],[-.25,.12,.8],[-.33,.05,.9],[-.34,-.08,.93]],[.05,.036,.03,.036])),'#e0708c',{tag:'@eye',cs:.5,...own});
  const ball=hd(Sp([-.34,-.18,.94],.135));p_(ball,'#fffaf0',{tag:'@eye',cs:.55,cl:1,...own});
  const on=(r,o)=>In(.006,Of(ball,o),D2((x,y)=>Math.hypot(x+.33,y-1.97)-r));p_(on(.072,.01),'#5ad81c',{e:1,tag:'@eye',cs:.35,...own});p_(on(.036,.019),'#1c1230',{e:1,tag:'@eye',cs:.3,...own});
  // ears: one his own, one green with a bite out of it
  const ear=(s,f)=>hd(Xf(f,[s*.84,.1,-.07],[0,s*.38,0]));
  p_(Su(.02,ear(1,El([0,0,0],[.27,.3,.13])),ear(1,El([.025,0,.16],[.17,.2,.1]))),X.Fc,{sk:1,tag:'fur',...own});p_(ear(1,El([.025,0,.03],[.17,.2,.05])),X.Sk,{tag:'face',cs:.6,...own});
  p_(Su(.02,ear(-1,El([0,0,0],[.27,.3,.12])),ear(-1,El([-.025,0,.16],[.17,.2,.1])),ear(-1,Sp([-.22,.2,0],.15)),ear(-1,Sp([-.26,-.08,0],.08))),FG,{...M,tag:'hood'});
  // the skull is open: a hazard collar, the brain, bubbles. The glass is in src/wear_av.ts
  const collar=hd(To([0,.66,-.04],[0,1,0],.465,.062)),wedge=mk((x,y,z)=>Math.sin(Math.atan2(x,z)*10)*-.05,ANY);
  p_(Su(0,collar,wedge),HAZ,{cl:.6,tag:'hood',...own});p_(In(0,collar,wedge),'#26222f',{cl:.6,tag:'hood',...own});
  p_(hd(Cy([0,.52,-.04],[0,.66,-.04],.4,.03,.45)),'#3b2a52',{tag:'hood',...own});
  const folds=Di(U(.06,El([-.16,.78,-.04],[.24,.26,.35]),El([.16,.78,-.04],[.24,.26,.35])),(x,y,z)=>.04*Math.max(0,1-2.6*Math.abs(Math.sin(x*21+2*Math.sin(y*17+z*9))+.6*Math.sin(z*19+y*8))),.05);
  p_(hd(Su(.03,folds,Bx([0,.92,0],[.018,.22,.5],.01),Bx([0,.4,0],[1,.22,1],.02))),'#ff8ab8',{cl:.8,tag:'@brn',cs:.55,...own});
  [[-.38,.72,.1,.052],[.37,.74,.14,.042],[.08,.72,.37,.046]].forEach(([x,y,z,r],i)=>p_(hd(Sp([x,y,z],r)),'#b8ff5a',{e:1,whole:1,tag:'@bb'+(i+1),cs:.35,...own}));
  // the drip stand on his back
  const C_={m:1,tag:'cape',...own},legs=[[-.36,-.5],[-.57,-.82],[-.15,-.82]];
  p_(U(.02,Cp([-.36,.46,-.68],[-.36,3.42,-.68],.042),Tu(.02,[[-.96,3.34,-.68],[-.92,3.42,-.68],[-.36,3.42,-.68],[-.02,3.42,-.68],[.02,3.34,-.68]],.03)),'#aab4cc',{...C_,cs:.75});
  p_(U(.02,legs.map(([x,z])=>Cp([-.36,.54,-.68],[x,.45,z],.04,.032))),'#8a92ac',{...C_,cs:.7});
  legs.forEach(([x,z],i)=>{const t='@w'+(i+1);p_(To([x,.36,z],[1,0,0],.075,.04),'#26222f',{tag:t,cs:.55,...own});p_(U(0,Sp([x,.36,z],.038),Cp([x,.36,z-.07],[x,.36,z+.07],.017),Cp([x,.29,z],[x,.43,z],.017)),HAZ,{tag:t,cs:.4,...own})});
  p_(U(0,[1.05,1.55].map(y=>Bx([-.36,y,-.58],[.09,.05,.12],.03))),'#5a4632',{tag:'cape',cs:.7,...own});
  const bagF=U(.08,Bx([-.86,2.99,-.68],[.2,.27,.1],.09),Cp([-.86,2.7,-.68],[-.86,2.8,-.68],.06,.09)),label=Bx([-.86,2.93,-.68],[.4,.115,.4],.005);
  p_(Su(.005,bagF,label),GOO,{e:1,tag:'@bag',cs:.7,...own});p_(In(.005,Of(bagF,.008),label),HAZ,{tag:'@bag',cs:.7,...own});
  p_(In(.005,Of(bagF,.02),DB((x,y)=>bio(x+.86,y-2.93,.105))),'#1c1230',{tag:'@bag',cs:.32,nl:1,...own});
  p_(Tu(0,[[-.86,3.4,-.68],[-.86,3.24,-.68]],.022),'#aab4cc',{m:1,tag:'@bag',cs:.5,...own});
  p_(Tu(.02,spline([[-.86,2.68,-.68],[-1.1,2.3,-.54],[-.98,1.74,-.24],[-.62,1.5,.14],[-.4,1.47,.28]],5),.034),'#7ee84a',{cl:1,tag:'@tube',cs:.55,...own});p_(Cp([-.42,1.47,.26],[-.33,1.42,.31],.062),HAZ,{tag:'cape',cs:.5,...own});
  p_(Tu(.02,spline([[-.36,3.36,-.68],[-.1,2.9,-.8],[.06,2.4,-.86],[-.06,1.9,-.86]],5),.03),'#b35ad8',{cl:1,tag:'@hose',cs:.55,...own});p_(Cp([-.06,1.9,-.86],[-.08,1.76,-.86],.05,.026),HAZ,{tag:'@hose',cs:.5,...own});
  // tail
  p_(tailOf(.122),FL,{...M,tag:'fur'});p_(rings(.132,.03,1),FG,{cl:.5,tag:'fur',cs:.6,nl:1,...own});p_(U(0,[2,3,4].map(i=>Cp(TL[i],[TL[i][0],TL[i][1]+.3,TL[i][2]-.06],.07,.01))),BONE,{tag:'fur',cs:.55,...own});
  lids(X)}};
// ---------- Slasher ----------
const COAT='#262130',COAT2='#453c58',PORC='#f4efe6',LEA='#6a4030',STEEL_='#b4bed4',IRON_='#5a566e',STAIN='#8e0f1e',EMBER='#ff2a2a';
const masked=p=>/^(face|@tng|@drip|@lid)/.test(p.o.tag||'')&&!p.o.own?null:p;
const hook=(p_,at,s,tag,own)=>{const[x,y,z]=at,q=spline([[x,y,z],[x,y-.16,z],[x+s*.02,y-.28,z],[x+s*.11,y-.31,z],[x+s*.17,y-.24,z],[x+s*.15,y-.14,z]],4);p_(Tu(.015,q,q.map((_,i)=>i<q.length-5?.036:.036*(q.length-1-i)/5+.008)),STEEL_,{m:1,tag,cs:.45,...own})};
// blobs of a stain with the runs under them
const splat=list=>(x,y)=>Math.min(...list.map(([a,b,r,l])=>Math.min(Math.hypot(x-a,y-b)-r*(1+.35*Math.sin(Math.atan2(y-b,x-a)*7+a*9)),segD([[a,b],[a+.005,b-l]])(x,y)-r*.28,Math.hypot(x-a,y-b+l)-r*.36)));
NEW.slasher={suit:1,glove:'#5a3428',shoe:'#221d2a',sole:'#6a5a6a',cuff:'#453c58',plain:1,tris:13500,redo:masked,
 bones:{gore:['chest',[0,1.15,0]],gorh:['hips',[0,.6,0]],gorc:['chest',[-.5,2.4,-.9]],hk1:['hips',[.53,.86,.24]],hk2:['hips',[.6,.86,-.14]],hk3:['hips',[-.54,.86,.22]],cp1:['chest',[0,1.45,-.42]],cp2:['cp1',[0,.85,-.66]],fl:['hips',[-.39,.94,.36]],fr:['hips',[.39,.94,.36]],lan:['chest',[.93,2.06,0]],flm:['lan',[.93,1.62,0]]},
 arm:['#5a3428',COAT,s=>[P(U(.03,Cy([0,0,-.8],[0,0,-.46],.3,.05,.27)),COAT2,{sk:1,tag:'fore'}),P(U(0,[0,1,2,3,4,5].map(i=>To([0,0,-.92-i*.075],[i&1?.9:-.15,i&1?.05:.9,.55],.275,.032))),STEEL_,{m:1,tag:'fore'}),P(U(0,[-.1,.04].map(x=>ribbon([[x,.17,-.06],[x+.06,.175,.04]],.016,.016))),'#d8c8a8',{tag:'hand'}),P(U(0,[-.17,0,.17].map(x=>Sp([x,.15,.16],.05))),IRON_,{m:1,tag:'hand'})]],
 make(X){const{p_,hd,cran}=X,own={own:1},K={sk:1,...own};
  p_(suitOf(X,.04),'#302a3c',{sk:1,tag:'vest',...own});
  p_(U(.04,In(.03,Of(U(.05,X.torso),.085),Bx([0,1.23,0],[1,.4,1],.03)),long(X,.075)),COAT,{...K,tag:'vest'});
  // apron of hide, sewn
  const apron=In(.02,Of(U(.12,X.torso,El([0,.66,.08],[.42,.38,.36])),.118),D2((x,y)=>Math.max(Math.abs(x)-(y>1.08?.19:.3),y-1.4,.44-y+.05*Math.sin(x*23))));
  p_(apron,LEA,{cl:.3,tag:'robe',...own});
  p_(In(.006,Of(apron,.012),D2((x,y)=>Math.min(seam([[-.14,1.02],[.16,1.1]],.08,.04)(x,y),seam([[.1,.74],[.18,.52]],.08,.04)(x,y)))),'#e0d0ac',{tag:'robe',cs:.4,nl:1,...own});
  p_(In(.006,Of(apron,.024),D2(splat([[-.13,1.27,.07,.16],[.11,1.18,.04,.09],[-.04,1.33,.03,.05]]))),STAIN,{cl:1,tag:'@gore',cs:.4,nl:1,...own});
  p_(In(.006,Of(apron,.024),D2(splat([[.14,.84,.085,.2],[-.17,.7,.06,.14],[0,.62,.035,.08],[-.22,.94,.035,.06]]))),STAIN,{cl:1,tag:'@gorh',cs:.4,nl:1,...own});
  p_(U(.02,[-1,1].map(s=>Tu(.02,[[s*.17,1.38,.5],[s*.25,1.55,.3],[s*.16,1.58,-.05]],.035))),'#3a231c',{tag:'cape',cs:.6,...own});p_(U(0,[-.17,.17].map(x=>Sp([x,1.38,.535],.04))),STEEL_,{m:1,tag:'cape',cs:.4,...own});
  // collar turned up
  p_(U(.03,[-1,1].map(s=>Xf(Poly([[s*.1,1.46],[s*.42,1.66],[s*.72,1.86],[s*.68,1.52],[s*.5,1.38]],.045,.022),[0,0,.16],[-.1,s*.45,0])),To([0,1.53,-.05],[0,1,.14],.38,.1)),COAT2,{...K,tag:'cape'});
  // tails of the coat: a long back that flaps and two front flaps, all ragged
  const rag=(n,R,y)=>ring(n,(a,i)=>{const x=Math.sin(a+.1),z=Math.cos(a+.1),l=.1+rnd(i*5+2)*.28;return Xf(Poly([[-.1,-.4],[.1,-.4],[.012,l],[-.012,l]],.3,.01),[x*R,y,z*R-.12],[0,a+.1,0])});
  const back=Su(.015,In(.015,Cy([0,.14,-.14],[0,1.06,-.06],.82,.04,.5),Pl([0,0,1],-.08),Bx([0,.6,0],[1,.46,1],.02)),Cy([0,-.1,-.14],[0,1.3,-.06],.72,.02,.39),rag(17,.76,.2),Xf(Poly([[-.07,-1],[.07,-1],[.008,.55],[-.008,.55]],.5,.008),[0,.2,-.85]));
  p_(wavy(back,.035,9),COAT,{...K,tag:'@cp1>cp2',cs:.75});
  for(const[s,n]of[[-1,'fl'],[1,'fr']]){const f=Xf(Poly([[-.13,.36],[.1,.36],[.17,-.42],[.08,-.34],[.03,-.56],[-.06,-.4],[-.15,-.52]].map(([x,y])=>[s*x,y]),.04,.022),[s*.39,.6,.36],[-.04,s*.55,0]);
   p_(f,COAT,{...K,tag:'@'+n,cs:.65});p_(In(.005,Of(f,.012),D2(splat([[s*.42,s>0?.5:.38,.05,.1]]))),STAIN,{cl:1,tag:'@'+n,cs:.4,nl:1,...own})}
  // belt, chains, hooks
  p_(belt(X,.15,.9,.06),'#3a231c',{tag:'cape',...own});p_(front(X,.168,(x,y)=>Math.max(Math.max(Math.abs(x)-.09,Math.abs(y-.9)-.075),-Math.max(Math.abs(x)-.04,Math.abs(y-.9)-.03))),STEEL_,{m:1,tag:'cape',cs:.45,...own});
  chain(p_,[[-.5,.86,.24],[-.36,.64,.52],[-.04,.6,.58],[.3,.66,.54],[.48,.86,.28]],'robe',13);
  for(const[n,x,z,s,d]of[['hk1',.53,.24,1,0],['hk2',.6,-.14,1,.1],['hk3',-.54,.22,-1,0]]){chain(p_,[[x,.86,z],[x+s*.03,.66,z+.02],[x+s*.04,.5-d,z+.02]],'@'+n,d?7:5);hook(p_,[x+s*.04,.53-d,z+.02],s,'@'+n,own)}
  // boots and coat sleeves
  both((s,l)=>{const[a,e,h]=l.arm,k=l.leg[1];p_(U(.03,Cy(near(e,h,.45),near(e,h,.86),.23,.04,.27)),COAT2,{...K,tag:'vest'});p_(band(e,h,.6,.258,.032),LEA,{tag:'vest',cs:.6,...own});
   p_(U(.03,Cy(near(k,l.leg[2],.35),near(k,l.leg[2],.84),.21,.04,.22)),'#221d2a',{...K,tag:'vest'});p_(band(k,l.leg[2],.42,.217,.028),STEEL_,{m:1,tag:'vest',cs:.5,...own})});
  // the cage of ribs on his left shoulder, and its lantern
  const cx=.93;
  p_(U(.06,El([.64,1.5,0],[.28,.13,.31]),El([.86,1.44,0],[.2,.1,.24])),LEA,{cl:.5,tag:'pad',...own});p_(U(0,[-.17,0,.17].map(z=>Sp([.86,1.53,z],.045))),STEEL_,{m:1,tag:'pad',cs:.4,...own});
  p_(U(.02,[-2.5,-1.3,1.3,2.5,3.14].map(a=>{const q=(r,y)=>[cx+Math.sin(a)*r,y,Math.cos(a)*r];return Tu(.02,spline([q(.16,1.48),q(.32,1.68),q(.31,1.94),q(.18,2.12),q(.04,2.16)],4),.036)}),To([cx,1.5,0],[0,1,0],.17,.05),Sp([cx,2.17,0],.085)),BONE,{cl:.3,tag:'pad',cs:.6,...own});
  p_(U(0,Tu(0,[[cx,2.12,0],[cx,1.88,0]],.02),Cy([cx,1.82,0],[cx,1.9,0],.14,.02,.04),Cy([cx,1.53,0],[cx,1.59,0],.11,.02,.11)),IRON_,{m:1,tag:'@lan',cs:.45,...own});
  p_(U(.03,Sp([cx,1.68,0],.105),Cp([cx,1.7,0],[cx+.015,1.83,0],.075,.012)),'#ffb01f',{e:1,tag:'@flm',cs:.45,cf:(x,y,z)=>mix(['#fff6b0','#ffd23a','#ff6a14'],(y-1.62)*6),...own});
  // the cleaver: notched, hung across his back
  const P2=(pts,h,r,z=-.9)=>Xf(Poly(pts,h,r),[0,0,z]);
  const blade=Su(.008,P2([[-.28,1.86],[-1.2,2.72],[-1.16,2.92],[-.74,3.34],[-.58,3.3],[.14,2.28],[.04,2.14]],.052,.025),P2([[-1.28,2.3],[-.9,2.44],[-1.2,2.62]],.3,.006),P2([[-.9,1.9],[-.62,2.18],[-.9,2.26]],.3,.006),Cy([-.74,3.06,-1.1],[-.74,3.06,-.7],.07,.01));
  p_(blade,STEEL_,{m:.8,tag:'cape',cs:.7,...own});
  p_(In(.005,Of(blade,.008),mk((x,y,z)=>(x+y-1.62)*.707,ANY)),'#eef4ff',{m:1,tag:'cape',cs:.55,...own});
  p_(In(.005,Of(blade,.016),mk((x,y,z)=>splat([[-.8,2.44,.11,.2],[-.56,2.12,.075,.14],[-.98,2.7,.06,.1],[-.42,2.28,.05,.08]])(x,y),ANY)),STAIN,{cl:1,tag:'@gorc',cs:.4,nl:1,...own});
  p_(Cp([-.14,2.04,-.9],[.48,1.14,-.74],.07),'#5a3428',{cl:.4,tag:'cape',cs:.7,...own});p_(U(0,[.2,.45,.7].map(t=>To(near([-.14,2.04,-.9],[.48,1.14,-.74],t),[.62,-.9,.16],.075,.03)),Sp([.5,1.11,-.74],.11)),IRON_,{m:1,tag:'cape',cs:.5,...own});
  p_(U(.02,Cp([.14,1.62,-.4],[.14,1.63,-.84],.06),Bx([.14,1.63,-.83],[.11,.07,.1],.03)),LEA,{cl:.4,tag:'cape',cs:.7,...own});
  // leather hood behind the mask
  p_(hd(In(.02,Of(cran,.085),Pl([0,0,1],.2))),'#3a231c',{tag:'hood',...own});
  p_(hd(In(.006,Of(cran,.098),Pl([0,0,1],.12),U(0,Bx([0,.5,-.4],[.018,.6,.6],.008),Bx([0,.1,-.3],[1,.018,.6],.008)))),'#8a6a4a',{tag:'hood',cs:.5,nl:1,...own});
  // the mask: white porcelain ape, cracked, sewn into a grin, red in the slits
  const shape=U(.09,Of(cran,.078),El([0,-.27,.46],[.47,.31,.35]),Tu(.06,[[-.52,.34,.46],[-.26,.44,.63],[0,.35,.67],[.26,.44,.63],[.52,.34,.46]],[.08,.12,.09,.12,.08]));
  const S=hd(In(.03,shape,D2((x,y)=>(Math.hypot(x/.69,(y+.01)/(y>0?.7:.63))-1)*.6),Pl([0,0,-1],-.1)));
  const slit=(x,y,rx,ry)=>{const a=Math.abs(x)-.235,b=y-.17,u=a*.94+b*.34,v=b*.94-a*.34;return(Math.hypot(u/rx,v/ry)-1)*ry};
  const on=f=>hd(D2(f)),dk={tag:'face',cs:.4,nl:1,...own};
  const cr=[[[.12,.75],[.16,.58],[.09,.5],[.2,.4],[.36,.38],[.42,.28]],[[.2,.4],[.18,.31]],[[-.68,0],[-.46,-.04],[-.42,-.16],[-.24,-.16]],[[-.46,-.04],[-.4,.02]]].map(segD);
  const grin=x=>-.32+.75*x*x;
  const heart=(x,y)=>smin(Math.min(Math.hypot((x-.24)/.34,(y-.17)/.39)-1,Math.hypot((x+.24)/.34,(y-.17)/.39)-1),Math.hypot(x/.52,(y+.3)/.34)-1,.25)*.32;
  cuts(p_,S,[[on((x,y)=>-heart(x,y)),'#8d84a6',.009,{tag:'face',cl:1,...own}],[on((x,y)=>Math.min(...cr.map(f=>f(x,y)))-.017),'#3a2c44',-.008,{...dk,cs:.35}],
   [on((x,y)=>slit(x,y,.2,.1)),'#170a1c',-.022,dk],[on((x,y)=>slit(x,y,.155,.042)),EMBER,-.008,{...dk,e:1}],
   [on((x,y)=>(Math.hypot((Math.abs(x)-.07)/.04,(y+.075+(Math.abs(x)-.07)*.5)/.062)-1)*.04),'#170a1c',-.02,dk],
   [on((x,y)=>Math.max(Math.abs(y-grin(x))-.034,Math.abs(x)-.4)),'#3a0a18',-.014,dk],
   [on((x,y)=>Math.min(...[-.3,-.18,-.06,.06,.18,.3].map(a=>segD([[a-a*.08,grin(a)+.085],[a+a*.08,grin(a)-.085]])(x,y)))-.019),'#241030',.012,{...dk,cs:.35}]],PORC,{tag:'face',cl:1,...own});
  for(const s of[-1,1]){const ear=f=>hd(Xf(f,[s*.82,.14,0],[0,s*.3,0]));p_(Su(.02,ear(El([0,0,0],[.22,.26,.095])),ear(El([s*.02,0,.11],[.13,.17,.07]))),PORC,{cl:1,tag:'hood',...own});p_(ear(El([s*.02,0,.035],[.12,.155,.03])),'#c8b8c4',{cl:.6,tag:'hood',cs:.6,...own})}
  p_(tailOf(.12),'#302a3c',{sk:1,tag:'fur',...own});const q=TL[5];chain(p_,[q,[q[0],q[1]-.14,q[2]+.1],[q[0]+.02,q[1]-.3,q[2]+.12]],'fur',5);hook(p_,[q[0]+.02,q[1]-.3,q[2]+.12],1,'fur',own)}};

// ========== 71, for ten knockouts ==========
// ---------- Blue Monk ----------
// royal blue all over, a grey fuzzy face with the eyes of the other monkes, two white cheek spots, a pale belly patch and big silver headphones
const BLU='#1f35e0',BLU2='#1726a8',GREY_='#b3b3b8',PALE='#eceef4',SILV='#c9ccd6';
const fuzz=(a,b,k=15)=>(x,y,z)=>mix([a,b],.5+.5*noise(x,y,z,k));
NEW.bluemonk={suit:1,glove:BLU,shoe:BLU,sole:BLU2,cuff:BLU,plain:1,tris:12000,redo:masked,
 bones:{lid:['head',HEAD(0,.18,.6)]},
 arm:[BLU,BLU,s=>[P(U(0,[-.17,0,.17].map(x=>Sp([x,.15,.16],.05))),BLU2,{tag:'hand'})]],
 make(X){const{p_,hd,cran}=X,own={own:1},F={sk:1,...own};
  p_(suitOf(X,.075),BLU,{...F,tag:'vest',cf:fuzz('#1a2cc8','#2a46f2',9)});
  // the pale patch, a soft square that wraps over the belly
  const patch=(x,y)=>{const a=Math.abs(x)-.2,b=Math.abs(y-1.08)-.3;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-.07};
  p_(In(.02,Of(X.torso,.105),D2(patch)),PALE,{tag:'vest',cs:.7,...own,cf:fuzz('#d3d6e0','#fbfcff',13)});
  // head: one round ball of fur with a small tuft
  const skull=U(.1,Of(cran,.085),El([0,-.2,.2],[.6,.5,.5]));
  const face=(x,y)=>smin(Math.min(Math.hypot((x-.25)/.335,(y-.17)/.36)-1,Math.hypot((x+.25)/.335,(y-.17)/.36)-1),Math.hypot(x/.44,(y+.3)/.3)-1,.28)*.32;
  const shape=U(.12,Of(skull,.022),El([0,-.3,.5],[.4,.25,.3]),Tu(.06,[[-.46,.43,.48],[-.24,.49,.6],[0,.42,.64],[.24,.49,.6],[.46,.43,.48]],[.05,.075,.06,.075,.05]));
  const S=hd(In(.03,shape,D2(face),Pl([0,0,-1],-.15)));
  p_(hd(skull),BLU,{...F,tag:'hood',cf:fuzz('#1a2cc8','#2a46f2',9)});
  const on=f=>hd(D2(f)),eye=(rx,ry,dx=0,dy=0)=>(x,y)=>(Math.hypot((Math.abs(x)-.245-dx)/rx,(y-.14-dy)/ry)-1)*Math.min(rx,ry);
  const dk={tag:'face',cs:.4,nl:1,...own};
  // all of it is laid on the face, not cut into it, or what is under it shows round the edges
  const wet=(f,o,c,k)=>p_(In(.005,Of(S,o),on(f)),c,{...dk,...k});
  p_(S,GREY_,{tag:'face',...own,cf:fuzz('#98989f','#cfcfd4',17)});
  // two nostrils and a plain broad smile
  wet((x,y)=>(Math.hypot((Math.abs(x)-.07)/.04,(y+.15+(Math.abs(x)-.07)*.5)/.03)-1)*.03,.014,'#26222f');
  wet((x,y)=>{const u=Math.min(Math.abs(x),.25);return Math.hypot(Math.abs(x)-u,y+.43-1.5*u*u)-.02},.014,'#26222f');
  // the eyes of every other monke (monkeParts in forge.js: same size, place, pupil, lid and brow), moved out to this rounder
  // face, and without the white glints
  both(s=>{const ey=El([s*.225,.18,.6],[.205,.255,.17]),px=s*.18,py=.17,E=(f,off,c,q={})=>p_(hd(In(.008,Of(ey,off),D2(f))),c,{...dk,cs:.45,...q});
   p_(hd(ey),'#ffffff',{tag:'face',cs:.5,...own});
   E((x,y)=>(Math.hypot((x-px)/.1,(y-py)/.13)-1)*.1,.01,'#1c1230');
   E((x,y)=>-(y-.33+(x*s-.225)*.1),.036,GREY_);
   p_(hd(Tu(.02,[[s*.09,.45,.785],[s*.24,.49,.775],[s*.41,.445,.665]],[.05,.056,.036])),'#101c78',{tag:'face',cs:.5,...own});
   // the blink: the whole eye in the colour of the face
   p_(hd(Of(ey,.045)),GREY_,{tag:'@lid',nl:1,cs:.5,...own})});
  // white spots on the cheeks
  p_(hd(U(0,[-1,1].map(s=>El([s*.475,-.2,.56],[.088,.088,.06])))),'#ffffff',{tag:'face',cs:.5,...own});
  // eyelids, out of sight but for a blink
  p_(hd(In(.01,Of(shape,.06),D2(eye(.215,.24)),Pl([0,0,-1],-.15))),'#8f8f97',{tag:'@lid',e:1,nl:1,cs:.5,...own});
  // headphones: a flat silver band, black cushions, silver cups
  const arc=(R,z)=>Array.from({length:13},(_,i)=>{const a=-1.5+i*.25;return[Math.sin(a)*R,.06+Math.cos(a)*R*1.02,z]});
  const bandOf=(R,t,w)=>In(.02,Su(0,Xf(Cy([0,0,-w],[0,0,w],R+t,.02),[0,.08,-.02]),Xf(Cy([0,0,-w*2],[0,0,w*2],R-t,0),[0,.08,-.02])),Pl([0,-1,0],-.1));
  p_(hd(bandOf(.995,.045,.13)),SILV,{m:.6,cl:1,tag:'hood',...own});
  p_(hd(In(.02,bandOf(.93,.03,.1),Pl([0,-1,0],-.5))),'#26222f',{tag:'hood',cs:.7,...own});
  both(s=>{const cup=(x0,x1,r,q=.05)=>Cy([s*x0,.08,-.02],[s*x1,.08,-.02],r,q,r);
   p_(hd(cup(.72,.9,.3,.07)),'#26222f',{tag:'hood',...own});
   p_(hd(cup(.89,1.04,.265,.05)),SILV,{m:.6,cl:1,tag:'hood',...own});
   p_(hd(cup(1.035,1.06,.15,.02)),'#3a3a48',{tag:'hood',cs:.5,...own})});
  p_(tailOf(.122),BLU,{...F,tag:'fur',cf:fuzz('#1a2cc8','#2a46f2',9)})}};

// ========== 72, for the biggest creators ==========
// ---------- Director ----------
// a midnight dinner jacket with gold lapels, a red scarf, a black beret, round shades, a ring light behind the head and
// a clapperboard on the back whose stick claps
NEW.director={suit:1,glove:'#f4f1ff',shoe:'#17131f',sole:'#ffc83d',cuff:'#ffc83d',plain:1,tris:13500,
 bones:{...LID,clap:['chest',[-.4,1.72,-1.0]]},
 arm:['#221d3a','#221d3a',s=>[P(Cy([0,0,-.62],[0,0,-.42],.258,.03),'#ffc83d',{...GOLD,tag:'fore'})]],
 make(X){const{p_,hd,K,cran}=X,k='#221d3a',red='#e3152f',wh='#ffffff',ink='#17131f',gold='#ffc83d';
  p_(suitOf(X,.06),k,{sk:1,cl:.25,tag:'vest'});
  p_(front(X,.075,(x,y)=>Math.max(Math.abs(x)-.36*(y-.98),.98-y)),wh,{tag:'vest',cs:.55,nl:1});
  p_(U(0,[-1,1].map(s=>front(X,.09,(x,y)=>{const u=s*x-.36*(y-.98);return Math.max(-u,u-.1-.05*(y-1),.94-y)}))),gold,{...GOLD,sk:1,tag:'vest',cs:.6});
  p_(belt(X,.1,.86,.055),ink,{tag:'cape'});p_(Bx([0,.86,.47],[.09,.06,.04],.02),gold,{...GOLD,tag:'cape',cs:.6});
  // scarf: a knot and two ends
  p_(U(.04,To([0,1.6,.02],[0,1,.2],.34,.085),Sp([.12,1.52,.43],.11)),red,{cl:.4,tag:'cape',cs:.7});
  p_(U(.02,strip([.12,1.5,.5],[.2,1.12,.58],.13,.028),strip([.08,1.5,.47],[-.02,1.22,.56],.11,.028)),red,{cl:.4,tag:'cape',cs:.6});
  both((s,l)=>[p_(El([s*.54,1.43,-.02],[.22,.16,.23]),k,{sk:1,tag:'pad'}),p_(band(l.arm[1],l.arm[2],.86,.22,.032),gold,{...GOLD,tag:'vest',cs:.6})]);
  // beret, slumped to one side, with a stalk and a gold star
  const A=f=>Xf(f,[.1,.76,-.08],[-.14,0,-.2]);
  K(A(U(.06,El([.08,.06,0],[.86,.22,.82]),Cy([-.02,-.1,.02],[-.02,.02,.02],.66,.03))),'#b3121f',{cl:.35});
  K(A(Cp([.1,.24,0],[.16,.4,-.02],.045,.03)),ink,{cs:.5});
  p_(hd(Xf(Poly(ring(10,(a,i)=>{const r=i&1?.055:.13;return[Math.sin(a)*r,Math.cos(a)*r]}),.04,.01),[-.3,.86,.61],[-.5,-.3,0])),gold,{...GOLD,tag:'hood',cs:.5});
  // round shades, gold rims
  for(const s of[-1,1]){const c=[s*.235,.18,.74];
   p_(hd(El(c,[.19,.19,.04])),ink,{cl:1,tag:'face',cs:.5});p_(hd(To([c[0],c[1],c[2]+.015],[0,0,1],.195,.027)),gold,{...GOLD,tag:'face',cs:.45});
   p_(hd(Tu(.008,[[s*.41,.2,.73],[s*.74,.22,.5],[s*.86,.16,.1]],[.026,.024,.02])),gold,{...GOLD,tag:'hood',cs:.5});
   p_(hd(Cp([s*.235-.08,.23,.79],[s*.235-.02,.28,.79],.016,.01)),wh,{e:1,nl:1,tag:'face',cs:.35})}
  p_(hd(Tu(.005,[[-.06,.22,.76],[0,.27,.78],[.06,.22,.76]],[.02,.02,.02])),gold,{...GOLD,tag:'face',cs:.45});
  // ring light behind the head, on a stand from the back
  const C=[0,2.42,-.82];
  p_(To(C,[0,0,1],1.28,.1),ink,{cl:1,tag:'cape',cs:.8});p_(To([C[0],C[1],C[2]+.07],[0,0,1],1.28,.062),'#fff6c8',{e:1,nl:1,tag:'cape',cs:.6});
  p_(U(.03,Cp([0,1.18,-.5],[0,1.2,-.82],.06,.05),Cp([0,1.18,-.82],[0,1.15,-.82],.08,.08)),ink,{cl:1,tag:'cape'});
  // clapperboard across the back, with its striped stick held open
  const B=f=>Xf(f,[0,1.24,-1.02],[0,0,.1]); // behind the jetpack, on a short mount
  p_(Cy([0,1.24,-1.0],[0,1.24,-.7],.13,.03),ink,{cl:1,tag:'cape'});
  p_(B(Bx([0,0,0],[.52,.36,.05],.025)),'#efe9da',{cl:.4,tag:'cape'});
  p_(B(U(0,[[.1,.4],[-.05,.28],[-.2,.4]].map(([y,w])=>Bx([w-.46,y,-.052],[w,.018,.008],.006)))),ink,{nl:1,tag:'cape',cs:.5});
  const stick=(y,tag,o)=>{p_(B(Bx([0,y,0],[.53,.075,.058],.018)),wh,{cl:.5,tag,cs:.7,...o});p_(B(U(0,[-.38,-.13,.12,.37].map(x=>Xf(Bx([0,0,0],[.055,.074,.064],.006),[x,y,0],[0,0,-.6])))),ink,{tag,cs:.6,nl:1,...o})};
  stick(.43,'cape',{});stick(.6,'@clap',{});
  p_(Sp([-.5,1.68,-1.02],.06),gold,{...GOLD,tag:'cape',cs:.5});
  p_(tailOf(.12),k,{sk:1,tag:'fur'});p_(Sp(TL[5],.13),gold,{...GOLD,tag:'fur'});
  lids(X)}};

// ========== 73, for beta testers (src/beta.ts) ==========
// ---------- Crash test ----------
// the monke who tested everything: a slate test suit with tan dummy pads and yellow and black target marks, a battered
// white helmet with its cracked visor flipped up, grey tape, a singed tuft that came out through the top, and the orange
// flight recorder on the back where a jetpack would be
NEW.crashtest={suit:1,glove:'#d99a57',shoe:'#2b2740',sole:'#ffc414',cuff:'#ffc414',plain:1,tris:15000,
 bones:{...LID,tag:['hips',[.37,.86,.42]],strap:['head',HEAD(.76,-.52,.3)],tuft:['head',HEAD(-.31,.94,-.2)],ember:['tuft',HEAD(-.52,1.4,-.3)],blink:['chest',[.2,1.84,-.74]]},
 arm:['#49536f','#49536f',s=>{const L=[P(To([0,0,-.9],[0,0,1],.215,.055),'#2b2740',{tag:'fore'}),P(U(0,To([0,0,-1.25],[0,0,1],.255,.035)),'#d99a57',{tag:'fore'})];
   // tape wound round one forearm, a target mark on the other
   if(s>0)L.push(P(Cy([0,0,-.74],[0,0,-.5],.228,.02),'#c3c8d4',{m:1,tag:'fore'}),P(Xf(To([0,0,0],[0,0,1],.224,.022),[0,0,-.62],[.09,.14,0]),'#9aa0ae',{tag:'fore'}));
   else L.push(...dummy(.12,[0,.222,-.66],[-Math.PI/2,0,0],{tag:'fore'}));
   return L}],
 make(X){const{p_,hd,K,cran}=X,k='#49536f',dk='#2b2740',ye='#ffc414',tan='#d99a57',wh='#f3ecdc',tp='#c3c8d4',soot='#2a2230';
  p_(suitOf(X,.065),k,{sk:1,cl:.2,tag:'vest'});
  p_(U(.03,To([0,1.55,0],[0,1,.1],.38,.09)),dk,{sk:1,tag:'cape'});
  // the big mark on the chest and a zip beside it
  const disc=(cx,cy,R)=>(x,y)=>Math.hypot(x-cx,y-cy)-R,quad=(cx,cy,R)=>(x,y)=>{const a=x-cx,b=y-cy;return Math.max(Math.hypot(a,b)-R,Math.min(Math.max(-a,-b),Math.max(a,b)))};
  p_(front(X,.088,disc(-.15,1.23,.19)),dk,{tag:'vest',cs:.5});p_(front(X,.102,quad(-.15,1.23,.16)),ye,{tag:'vest',cs:.4,nl:1});
  // tape slapped over the other side, crosswise
  const tape=(cx,cy,hl,hw,a)=>(x,y)=>{const c=Math.cos(a),s=Math.sin(a),u=(x-cx)*c+(y-cy)*s,v=(y-cy)*c-(x-cx)*s;return Math.max(Math.abs(u)-hl+.03*Math.abs(((v/.045)%1+1)%1-.5),Math.abs(v)-hw)};
  p_(front(X,.096,tape(.2,1.2,.17,.05,.8)),tp,{m:1,tag:'vest',cs:.45});p_(front(X,.108,tape(.2,1.2,.16,.045,-.75)),'#b4bac8',{m:1,tag:'vest',cs:.45});
  p_(front(X,.08,splat([[.27,1.0,.075,.01],[.2,.96,.05,.01],[-.3,1.45,.06,.01]])),soot,{tag:'vest',cs:.5,nl:1});
  // a hazard belt
  const haz=(px,w)=>mk((x,y,z)=>(Math.abs((((x+y*1.4+z*.35)/w)%1+1)%1-.5)-px)*w*.55,[-9,-9,-9,9,9,9]);
  p_(belt(X,.1,.87,.065),ye,{tag:'cape',cs:.6});p_(In(0,belt(X,.108,.87,.055),haz(.25,.19)),dk,{tag:'cape',cs:.45,nl:1});
  both((s,l)=>{const kn=l.leg[1];p_(El([s*.55,1.43,-.01],[.19,.16,.21]),tan,{sk:1,tag:'pad'});for(const q of dummy(.125,[s*.74,1.45,0],[0,s*Math.PI/2,0],{tag:'pad'}))p_(q.f,q.c,q.o);
   p_(El([kn[0],kn[1],kn[2]+.1],[.17,.17,.15]),tan,{sk:1,tag:'vest'});for(const q of dummy(.125,[kn[0],kn[1],kn[2]+.255],[0,0,0],{tag:'vest'}))p_(q.f,q.c,q.o);
   p_(band(l.leg[1],l.leg[2],.72,.2,.03),ye,{tag:'vest',cs:.6})});
  const ml=LIMB(1).leg;p_(band(ml[0],ml[1],.45,.2,.055),tp,{m:1,tag:'vest',cs:.6});
  // the helmet: open, white and much used
  const C0=[0,.08,-.02],shell=Su(.02,Sp(C0,1.01),Sp(C0,.92)),hole=El([0,.0,.95],[.73,.66,.8]),
   N=V(-.33,1,-.2).normalize().toArray(),at=r=>C0.map((v,i)=>v+N[i]*r),
   gap=U(0,Sp(at(1),.25),ring(7,a=>{const t=V(1,0,0).cross(V(...N)).normalize(),b=V(...N).cross(t),d=t.multiplyScalar(Math.cos(a)).addScaledVector(b,Math.sin(a)).toArray();return Cp(at(.98).map((v,i)=>v+d[i]*.17),at(.98).map((v,i)=>v+d[i]*.37),.08,.005)})),
   body=Su(.015,shell,hole,Bx([0,-1.05,0],[1.4,.36,1.4],.05),gap),skin=r=>In(.006,Of(body,r),Sp(C0,1.01+r));
  K(body,wh,{sk:1,cl:.6});
  // hazard stripe from the brow over the top, beside the hole
  const mid=Bx([.14,.6,0],[.13,.75,1.3],.005),above=Pl([0,-1,0],-.5);
  K(In(0,skin(.03),mid,above),ye,{cl:.4,cs:.7});K(In(0,skin(.046),Bx([.14,.6,0],[.125,.75,1.3],.005),above,mk((x,y,z)=>(Math.abs((((z+y*.6+x*.8)/.24)%1+1)%1-.5)-.25)*.13,[-9,-9,-9,9,9,9])),dk,{nl:1,cs:.5});
  K(In(.02,Of(body,.035),Su(.02,El([0,.0,.95],[.83,.76,.9]),El([0,.0,.95],[.71,.64,.9])),Sp(C0,1.06)),dk,{cl:.5});
  // scorching, a crack and a strip of tape, all on the back where there is room
  K(In(0,skin(.03),DB(splat([[.48,.34,.13,.04],[.3,.5,.06,.02]]))),soot,{nl:1,cs:.6});
  K(In(0,skin(.034),DB((x,y)=>Math.min(segD([[-.72,-.18],[-.5,-.02],[-.52,.14],[-.3,.22],[-.3,.42],[-.1,.52]])(x,y),segD([[-.52,.14],[-.72,.24]])(x,y),segD([[-.3,.22],[-.08,.18],[.02,.04]])(x,y))-.026)),dk,{nl:1,cs:.4});
  K(In(0,skin(.032),DB(tape(.34,-.16,.22,.08,-.5))),tp,{m:1,cs:.5});
  for(const s of[-1,1]){for(const q of dummy(.25,[s*1.015,.06,-.06],[0,s*Math.PI/2,0],{}))K(q.f,q.c,q.o);K(Cy([s*.88,.47,.28],[s*1.0,.49,.3],.085,.02),'#9aa0ae',{m:1,cs:.6})}
  // the visor, flipped up and starred
  const V0=[0,.08,-.02],glass=(r0,r1)=>Su(.01,Sp(V0,r1),Sp(V0,r0)),area=(w,y0,y1)=>Bx([0,(y0+y1)/2,.85],[w,(y1-y0)/2,.6],.09),bite=Xf(Poly([[-.2,-.1],[.03,-.02],[.06,.09],[.17,.07],[.22,.2],[-.2,.2]],.9,.01),[.52,.88,.6]);
  K(In(.008,glass(1.035,1.085),Su(0,area(.7,.6,.98),area(.62,.67,.91))),dk,{cl:.5,cs:.6});
  K(In(.008,Su(.005,glass(1.04,1.075),bite),area(.635,.655,.925)),'#62d6f5',{cl:1,cs:.6});
  K(In(0,Su(.005,glass(1.06,1.092),bite),area(.62,.67,.91),D2((x,y)=>Math.min(segD([[.34,.9],[.22,.82],[.25,.76],[.1,.68]])(x,y),segD([[.22,.82],[.06,.86],[-.08,.8]])(x,y),segD([[.25,.76],[.4,.72],[.46,.66]])(x,y))-.012)),'#ffffff',{e:1,nl:1,cs:.35});
  K(In(0,Su(.005,glass(1.06,1.092),bite),area(.62,.67,.91),D2((x,y)=>segD([[-.5,.72],[-.34,.86]])(x,y)-.022)),'#c8f4ff',{e:1,nl:1,cs:.4});
  // the chin strap nobody ever does up
  p_(hd(ribbon([[.76,-.52,.3],[.82,-.72,.4],[.8,-.93,.44]],.045,.018)),dk,{tag:'@strap',cs:.5});
  p_(hd(Su(.006,Bx([.8,-.99,.445],[.075,.062,.028],.018),Bx([.8,-.99,.47],[.036,.028,.05],.008))),'#c3c8d4',{m:1,tag:'@strap',cs:.4});
  // the tuft that found the way out, burnt at the ends
  const tip=(a,b,l)=>{const t=V(1,0,0).cross(V(...N)).normalize(),u=V(...N).cross(t);return at(l).map((v,i)=>v+t.getComponent(i)*a+u.getComponent(i)*b)};
  const locks=[[0,0,1.52,-.08,.03],[.17,.06,1.35,0,0],[-.16,.09,1.37,.02,0],[.03,-.18,1.3,0,.02],[-.06,.18,1.24,0,0]].map(([a,b,l,c,d])=>Tu(.02,[at(.86),tip(a*.55,b*.55,(l+.9)/2),tip(a+c,b+d,l)],[.13,.085,.012]));
  const burnt=(x,y,z)=>{const r=Math.hypot(x,y-2.24,z-.08);return r>1.27?'#1c1230':r>1.19?'#4a2c22':X.Fc};
  p_(hd(U(.03,locks)),X.Fc,{tag:'@tuft',cs:.6,cf:burnt});
  for(const[a,b,l]of[[-.08,.03,1.52],[.17,.06,1.34],[-.14,.09,1.36]])p_(hd(Sp(tip(a,b,l),.034)),'#ff7a1e',{e:1,nl:1,tag:'@ember',cs:.35});
  // the flight recorder: orange, two white bands, bolted on, with an aerial that still blinks
  const B=(c,h,r)=>Bx([c[0],1.23+c[1],-.7+c[2]],h,r);
  p_(B([0,0,0],[.31,.27,.15],.07),'#ff7a1e',{cl:.6,tag:'cape'});
  p_(U(0,[-.14,.14].map(x=>B([x,0,-.004],[.05,.274,.155],.01))),wh,{tag:'cape',cs:.7});
  p_(U(0,[-1,1].map(s=>B([0,s*.2,.03],[.33,.035,.165],.012))),dk,{tag:'cape',cs:.7});
  p_(B([0,0,-.16],[.075,.075,.02],.01),dk,{tag:'cape',cs:.6});p_(Sp([0,1.23,-.885],.038),'#7dff5a',{e:1,tag:'cape',cs:.4});
  p_(Tu(.004,[[.2,1.48,-.72],[.2,1.66,-.74],[.2,1.8,-.74]],.022),'#c3c8d4',{m:1,tag:'cape',cs:.5});
  p_(Sp([.2,1.85,-.74],.058),'#ff2338',{e:1,tag:'@blink',cs:.5});
  // a paper tag on a string: test subject
  const T=[.37,.86,.5];
  p_(Tu(.004,[T,[.4,.74,.56]],.012),dk,{tag:'@tag',cs:.35,nl:1});
  const card=f=>Xf(f,[.42,.6,.57],[0,0,.14]);
  p_(card(Su(.004,Bx([0,0,0],[.095,.145,.018],.012),Cy([0,.1,-.1],[0,.1,.1],.022,.004))),'#ffe6ad',{tag:'@tag',cs:.4});
  p_(card(U(0,[[-.055,.012],[-.028,.006],[-.005,.015],[.026,.006],[.052,.012]].map(([x,w])=>Bx([x,-.045,.017],[w,.05,.007],.002)),Bx([0,.04,.017],[.06,.008,.007],.002))),dk,{tag:'@tag',cs:.3,nl:1});
  // the tail: banded like a barrier, the end of it burnt
  p_(tailOf(.122),k,{sk:1,tag:'fur'});p_(U(0,[2,3,4].map(i=>To(TL[i],dir(TL[i-1],TL[i+1]),.132,.036))),ye,{tag:'fur'});
  p_(Sp(TL[5],.16),soot,{tag:'fur'});
  lids(X)}};

// places in FITS: twelve from 35 on, the prestige ones from 59 on, those of Zombies and Horror from 69 on
const ORDER_=['yeti','vampire','mummy','samurai','astrochef','beekeeper','disco','cardboard','scarecrow','snowglobe','plush','statue','hazmat','cobra','hitman','demon','kraken','clock','warlord','stareater','reaper','apegod','patient0','slasher','bluemonk','director','crashtest'],PLACE=i=>i<12?35+i:47+i;
ORDER_.forEach((n,i)=>{if(!NEW[n])return;CLOTHES['av_'+n]=NEW[n];WEAR[PLACE(i)]={fit:'av_'+n,hat:null}});
// everything of a statue is the same rock, but for what has since grown or sat down on it
const stone=p=>{if(p.o.keep)return p;
 // carved eyes are pale: what was painted black on an eyeball is only scored into the stone
 const c=new T.Color(p.o.tag=='face'&&p.c=='#1c1230'&&p.f.b[1]>2?'#6f6a7c':p.c),l=Math.sqrt(Math.max(0,.3*c.r+.6*c.g+.1*c.b)),base=new T.Color('#3a3f54').lerp(new T.Color('#e4e6ee'),Math.max(0,Math.min(1,(l-.5)*1.45+.5))).getStyle(); 
 return{f:p.f,c:base,o:{...p.o,e:0,m:0,cl:0,cf:undefined}}};
const HEADROOM=mk((x,y,z)=>Math.min(1.5-y,Math.hypot(x,y-2.16,z-.1)-1),[-9,-9,-9,9,9,9]);
const covered=L=>{const i=L.findIndex(p=>p.o.tag=='fur'),tip=L[i+1];if(i<0)return L;
 const head={...L[i],f:In(.02,L[i].f,HEADROOM)};return L.flatMap((p,n)=>n==i?[head]:n==i+1&&tip.o.tag=='fur'?[]:[p])};
// under the mummy's wraps there is no nose, beard or moustache to poke through: of the face only the eyes and brows are left
const SLIT=mk((x,y,z)=>2.08-y,[-9,2,-9,9,9,9]);
const wrapped=L=>L.flatMap(p=>p.o.tag!='face'?[p]:p.c=='#3fa9ff'||p.f.b[4]<2.1||p.f.b[3]-p.f.b[0]>1&&p.f.b[4]-p.f.b[1]<.6?[]:[{...p,f:In(.01,p.f,SLIT)}]);
return()=>{const J=JOBS(),out={};
 for(const k in J){const f=+(/^(?:[mt]\d+|arm[LR]r)_(\d+)$/.exec(k)?.[1]??-1);if(f<35||f>46&&f<59||!WEAR[f])continue;const j=out[k]=J[k],orig=j.parts;
  if(/^m/.test(k)&&f!=46)j.parts=()=>f==37?wrapped(covered(orig())):covered(orig());
  if(f==46)j.parts=()=>orig().map(stone);
  // thin and busy things need more triangles than a plain suit
  if(/^m/.test(k))j.tris=f==46?9500:10500;else if(/^t/.test(k))j.tris=3200;else j.tris=2800;
  // some outfits recolour or leave out what is under them, or need more triangles
  const D=CLOTHES[WEAR[f].fit];if(/^m/.test(k)){if(D.redo){const p0=j.parts;j.parts=()=>p0().map(D.redo).filter(Boolean)}if(D.tris)j.tris=D.tris}}
 return out};
})();
