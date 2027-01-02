// Who the monkes of the second crew are, and the clothes of the reward road. monkeParts calls face() and make() with what
// it has built so far (X). The body is the same for everybody, only what sits on it differs.
// Things that move have a bone of their own: bones {name: [parent, [x, y, z] in the rest pose]}, and their parts the tag
// '@name', or '@one>two' for something soft that bends at the second bone. src/wear.ts moves them.
// Other tags (bodies.js gives the weights): hat flies off, face and hood go with the head, pad with the upper arm,
// cape with the trunk, robe hangs over the legs, vest bends with whatever is under it.
const{WHO,CLOTHES}=(()=>{
const GOLD={m:1,cl:1},hex=(c,k)=>new T.Color(c).lerp(new T.Color(k<0?'#1c1230':'#ffffff'),Math.abs(k)).getStyle();
const DB=f=>mk((x,y,z)=>z>0?9:f(x,y),[-9,-9,-9,9,9,0]);                       // like D2, for the back
const near=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),dir=(a,b)=>b.map((v,i)=>v-a[i]);
const band=(a,b,t,R,r)=>To(near(a,b,t),dir(a,b),R,r);
const LIMB=s=>{const n=s>0?'L':'R',j=k=>JOINTS[k+n][1];return{arm:[j('arm'),j('fore'),j('hand')],leg:[j('leg'),j('shin'),j('foot')]}};
// a flat strip from a to b, w wide and h thick
const strip=(a,b,w,h)=>{const d=V(...dir(a,b)),L=d.length(),x=V(0,1,0).cross(d.normalize());if(x.lengthSq()<.01)x.set(1,0,0);x.normalize();const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,V(0,0,0).crossVectors(d,x),d));return Xf(Bx([0,0,0],[w,h,L/2+h],Math.min(h,.03)),near(a,b,.5),q)};
const ribbon=(pts,w,h=.03)=>U(.05,pts.slice(1).map((p,i)=>strip(pts[i],p,w,h)));
const starD=(x,y,R,k=.5)=>{const a=((Math.atan2(x,y)/(Math.PI*2)*5+5.5)%1-.5)*1.2566,r=Math.hypot(x,y);return(r*Math.cos(a)*(1-k)+Math.abs(Math.sin(a))*r*(k+.28)-R*(1-k))*.8};
const bananaD=(x,y,s=1)=>Math.max(Math.hypot(x,y)-.1*s,.085*s-Math.hypot(x-.025*s,y-.06*s));

const HEAD=(x,y,z)=>[x,y+2.16,z+.1],inHead=f=>(x,y,z)=>f(x,y-2.16,z-.1);   // head space and back, for the colours of a hat

// A second colour is a piece of its own that lies on the first, never paint on its corners: its edge comes out clean.
// coatOf takes what of the skin of f (grown by off) lies in a region; the regions below are stripes, checks and bricks.
const coatOf=(f,off,region)=>In(.004,Of(f,off),region);
const REG=d=>mk(d,[-9,-9,-9,9,9,9]),edgeD=(v,c)=>{const u=v/c-Math.floor(v/c);return Math.min(u,1-u)*c},odd=(v,c)=>Math.floor(v/c+100)&1;
const checks=(c,o=0)=>REG((x,y,z)=>((odd(x,c)+odd(y+o,c)+odd(z,c))&1?-1:1)*Math.min(edgeD(x,c),edgeD(y+o,c),edgeD(z,c)));
const stripes=(h,o=0)=>REG((x,y)=>(odd(y+o,h)?-1:1)*edgeD(y+o,h));
// where a ray from a to b meets f, and which way the surface looks there
const onto=(f,a,b)=>{const d=dir(a,b),L=Math.hypot(...d);let t=0,p=a;for(let i=0;i<300&&t<L;i++){p=a.map((v,j)=>v+d[j]*t/L);const q=f.d(...p);if(q<.002){const e=.01,n=[0,1,2].map(j=>{const h=p.slice(),l=p.slice();h[j]+=e;l[j]-=e;return f.d(...h)-f.d(...l)});return[p,V(...n).normalize()]}t+=Math.max(.004,q*.7)}return null};
// stars sewn on: [from, to] rays say where
const stars=(f,rays,R,off=.014)=>U(0,rays.map(([a,b])=>{const h=onto(f,a,b);if(!h)return null;const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),h[1]);return coatOf(f,off,Xf(mk((x,y,z)=>Math.max(starD(x,y,R),Math.abs(z)-.1),[-R,-R,-.1,R,R,.1]),h[0],q))}).filter(Boolean));
const around=(n,y,o=0,cx=0,cz=0,r=2)=>ring(n,a=>[[cx+Math.sin(a+o)*r,y,cz+Math.cos(a+o)*r],[cx,y,cz]]);

// ---------- the second crew ----------
const WHO={
 // a mandrill: born with the loudest face in the jungle, and a sweatband to go with it
 loud:{face(X){const{p_,hd,K,cran,bare,suit,hatOn}=X;
  p_(hd(U(.07,Cp([0,.1,.55],[0,-.1,.72],.05,.1),El([0,-.13,.72],[.14,.085,.07]))),'#ff3b2f',{tag:'face',cl:.6,cs:.5});
  p_(hd(U(0,[-1,1].flatMap(s=>[0,1,2].map(i=>Tu(.02,[[s*(.17+.015*i),.02-i*.12,.68],[s*(.3+.015*i),-.05-i*.125,.655],[s*(.45-.02*i),-.16-i*.12,.56]],[.03,.056,.02]))))),'#3fa9ff',{tag:'face',cl:.5,cs:.42});
  p_(hd(U(0,[-1,1].map(s=>Cp([s*.13,-.2,.73],[s*.135,-.33,.75],.035,.006)))),'#ffffff',{tag:'face',cs:.4,nl:1});
  p_(hd(U(.05,Tu(.04,[[0,-.5,.5],[0,-.68,.55],[.03,-.9,.46]],[.16,.13,.015]),[-1,1].map(s=>Tu(.04,[[s*.15,-.5,.48],[s*.2,-.66,.48],[s*.22,-.8,.4]],[.13,.09,.015])))),'#ffb52e',{sk:1,tag:'face'});
  if(!suit)p_(hd(U(.06,[-1,1].flatMap(s=>[Cp([s*.6,.0,.2],[s*1.02,.16,.06],.17,.015),Cp([s*.6,-.18,.2],[s*1.06,-.16,.08],.17,.015),Cp([s*.52,-.36,.2],[s*.92,-.5,.1],.16,.015)]))),'#f0dca6',{sk:1,tag:'fur'});
  if((bare&&X.o.hat!='crown')||!X.o.fit||!hatOn)p_(hd(U(.06,Tu(.05,[[0,.5,.34],[0,1.0,.36],[0,1.34,.1]],[.2,.17,.02]),Tu(.05,[[0,.55,.02],[0,1.05,-.1],[0,1.24,-.44]],[.22,.17,.02]),Tu(.05,[[0,.5,-.25],[0,.84,-.5],[0,.84,-.92]],[.22,.16,.02]))),X.Fc,{sk:1,tag:'fur'});
  if(!X.o.fit){K(In(.02,Of(cran,.05),Xf(Bx([0,0,0],[1,.085,1],.03),[0,.52,0],[-.12,0,0])),X.C,{sk:1});
   K(In(.012,Of(cran,.075),Xf(Bx([0,0,0],[1,.026,1],.01),[0,.52,0],[-.12,0,0])),X.W,{cs:.5});
   K(In(.01,Of(cran,.095),D2((x,y)=>Math.hypot(x/.17,(y-.61)/.1)*.1-.1)),X.W,{cs:.55});K(In(.01,Of(cran,.115),D2((x,y)=>bananaD(x,y-.61,.7))),INK,{cs:.45,nl:1})}}},
 // a tamarin with a gentleman's moustache and a hat two sizes too small
 tash:{face(X){const{p_,hd,K,suit}=X,k=suit?.66:1;
  p_(hd(U(.03,[-1,1].map(s=>Tu(.04,[[s*.03,-.14,.74],[s*.22*k,-.2,.74],[s*.48*k,-.34,.62],[s*.78*k,-.34,.54],[s*.98*k,-.14,.5],[s*.92*k,.02,.5],[s*.8*k,-.02,.52]],[.085,.115,.1,.07,.05,.04,.045])))),'#fffdf6',{sk:1,cl:.4,tag:'face',cs:.7});
  if(!suit)p_(hd(U(.05,[-1,1].flatMap(s=>[.15,-.3,-.75,-1.15].map((a,i)=>Cp([s*.6,-.16,-.34],[s*(.68+.56*Math.cos(a)),-.18+.54*Math.sin(a),-.4-.02*i],.17,.018))))),'#fffdf6',{sk:1,tag:'fur'});
  if(!X.o.fit){const at=f=>Xf(f,[.14,.7,-.02],[-.06,0,-.2]);K(at(U(.05,Cy([0,-.02,0],[0,.04,0],.5,.035),El([0,.1,0],[.33,.36,.33]))),X.C,{sk:1,cl:.5});K(at(Cy([0,.05,0],[0,.14,0],.345,.03)),INK);K(at(Su(0,To([0,.02,0],[0,1,0],.5,.045),Bx([0,-.1,0],[1,.1,1],.01))),hex(X.C,-.35));
   K(at(U(.02,Cp([.3,.1,.14],[.42,.34,.16],.03,.012),El([.42,.3,.16],[.06,.13,.03]))),'#ffcb1f');
   p_(U(.02,[-1,1].map(s=>Cp([s*.05,1.52,.4],[s*.24,1.52,.36],.04,.1)),Sp([0,1.52,.42],.06)),'#ffcb1f',{tag:'cape',cl:.4,cs:.7})}}},
 // an orangutan who has all the time in the world
 dude:{face(X){const{p_,hd,K,cran,suit,bare,Fc,Sk}=X;
  if(!suit){p_(hd(U(.06,[-1,1].map(s=>Xf(El([0,0,0],[.5,.56,.14]),[s*.52,.02,.3],[0,s*.38,0])))),'#a8644a',{tag:'face'});p_(hd(U(.06,[-1,1].flatMap(s=>[0,1,2].map(i=>Cp([s*(.62+.04*i),.3-.3*i,-.24],[s*(.94-.02*i),-.3-.24*i,-.2],.16,.022))))),Fc,{sk:1,tag:'fur'})}
  p_(hd(U(.05,Tu(.05,[[0,-.52,.46],[0,-.72,.52],[0,-1,.44]],[.19,.16,.02]),[-1,1].flatMap(s=>[Tu(.05,[[s*.18,-.5,.44],[s*.25,-.72,.44],[s*.28,-.9,.36]],[.16,.12,.02])]))),'#f0762a',{sk:1,tag:'face'});
  if(bare){const fr=[];for(const s of[-1,1]){const[a,b,c]=LIMB(s).arm;for(const[p,q,t,l]of[[a,b,.85,.4],[b,c,.1,.5],[b,c,.38,.5],[b,c,.66,.42],[b,c,.92,.26]]){const o=near(p,q,t);fr.push(Cp([o[0],o[1]-.04,o[2]-.03],[o[0]+s*.07,o[1]-l,o[2]-.12],.13,.015))}}p_(U(.05,fr),Fc,{sk:1,tag:'vest'})}
  if(!X.o.fit){const cut=Xf(Pl([0,-1,0],0),[0,.46,0],[-.12,0,0]),at=f=>In(.03,f,cut);K(U(.06,at(Di(Of(cran,.1),(x,y,z)=>.014*Math.sin(Math.atan2(x,z)*26),.03)),at(Su(.05,Cp([0,.58,-.1],[-.04,1.08,-.36],.5,.2),Bx([0,-.4,0],[2,.7,2],.1)))),X.C,{sk:1});K(In(.05,Di(Of(cran,.17),(x,y,z)=>.014*Math.sin(Math.atan2(x,z)*30),.03),Xf(Bx([0,0,0],[1.2,.1,1.2],.05),[0,.54,0],[-.12,0,0])),'#ffcb1f');
   K(Di(Sp([-.05,1.27,-.48],.17),(x,y,z)=>.02*Math.sin(x*40)*Math.sin(y*40)*Math.sin(z*40),.03),X.W)}}},
 // the old silverback: one eye, two medals, no patience
 boss:{face(X){const{p_,hd,K,cran,suit,bare,Fc,W,hatOn}=X,sv='#c9cbe0';
  const ey=El([.225,.18,.5],[.205,.255,.17]);p_(hd(In(.03,Of(ey,.06),Xf(El([0,0,0],[.25,.27,.6]),[.225,.17,.6]))),INK,{tag:'face',cl:.4,cs:.6});
  p_(hd(U(0,[-1,1].map(s=>In(.008,Of(U(.03,cran,X.skin),.02),D2((x,y)=>Math.abs(y-.18-(x-.225)*(s>0?.35:-.42))*.92-.032+Math.max(0,(.225-x)*s)*9))))),INK,{tag:'face',cs:.6,nl:1});
  p_(hd(U(.08,Cp([-.47,.47,.53],[-.08,.37,.71],.05,.082),Cp([.47,.51,.53],[.08,.4,.71],.05,.082))),sv,{sk:1,tag:'face'});
  p_(hd(U(.05,[-.2,-.07,.07,.2].map((x,i)=>Tu(.04,[[x,-.5,.52],[x*1.2,-.66,.54],[x*1.3,-.82-(i%3?.1:0),.46]],[.12,.1,.015])),[-1,1].map(s=>Tu(.04,[[s*.5,-.1,.36],[s*.52,-.34,.38],[s*.4,-.56,.4]],[.06,.1,.09])))),sv,{sk:1,tag:'face'});
  p_(hd(U(0,Cp([-.43,-.01,.62],[-.3,-.22,.7],.024),[0,1].map(i=>Cp([-.44+i*.07,-.13-i*.06,.63+i*.04],[-.32+i*.07,-.06-i*.06,.66+i*.04],.019)))),'#8e7fb0',{tag:'face',cs:.4,nl:1});
  if(!suit&&(bare||!hatOn||!X.o.fit))p_(hd(In(.03,Of(cran,.05),U(.15,El([0,.8,-.1],[.27,.5,.5]),Cp([0,.6,-.55],[0,-.4,-.62],.23,.14)))),X.o.fit?Fc:sv,{sk:1,tag:'fur',cs:.65});
  if(!X.o.fit){const A=f=>Xf(f,[0,.72,-.07],[-.16,0,.1]);K(A(U(.06,Cy([0,-.02,0],[0,.16,0],.6,.05,.64),El([0,.24,-.02],[.78,.17,.74]))),X.C,{sk:1});K(A(Cy([0,-.05,0],[0,.13,0],.625,.03,.65)),hex(X.C,-.5));K(A(In(.03,El([0,-.05,.42],[.52,.09,.5]),Pl([0,0,-1],-.3))),INK,{cl:1});K(A(In(.01,Of(Cy([0,-.05,0],[0,.3,0],.64,.03,.68),.03),D2((x,y)=>starD(x,y-.1,.13)))),YEL,GOLD);
   p_(In(.01,Of(X.jac,.045),D2((x,y)=>Math.min(Math.hypot(x+.2,y-1.12)-.065,Math.hypot(x+.36,y-1.12)-.065))),YEL,{...GOLD,tag:'vest',cs:.5});p_(In(.01,Of(X.jac,.035),D2((x,y)=>Math.min(Math.max(Math.abs(x+.2)-.045,Math.abs(y-1.24)-.07),Math.max(Math.abs(x+.36)-.045,Math.abs(y-1.24)-.07)))),'#e3264a',{tag:'vest',cs:.5})}}},
 // Slobber: one eye too big, and a tongue that never fitted back in
 slob:{bones:{tng1:['head',HEAD(.17,-.4,.76)],tng2:['tng1',HEAD(.34,-.64,.86)],tng3:['tng2',HEAD(.4,-.9,.86)],drip1:['tng3',HEAD(.4,-1.2,.9)],drip2:['tng3',HEAD(.46,-1.14,.86)]},
  face(X){const{p_,hd,K,dec,cran}=X;
   // a lopsided grin that is open on the tongue's side, with two big teeth
   const grin=(x,y)=>{const u=x-.05,v=y+.34-.16*u;return Math.max((Math.hypot(u/.27,v/.14)-1)*.14,v-.045)};
   dec((x,y)=>grin(x,y)-.028,.032,INK);dec(grin,.04,'#7d0f36');dec((x,y)=>Math.max(grin(x,y)+.004,Math.min(Math.max(Math.abs(x+.1)-.042,.02-y-.35+.16*(x-.05)-.04),Math.max(Math.abs(x+.005)-.042,.02-y-.35+.16*(x-.05)-.01))),.05,'#ffffff');
   // the tongue: flat and wide, a groove down the middle and a wet shine
   const pts=[[.02,-.35,.58],[.17,-.4,.78],[.29,-.54,.87],[.36,-.74,.87],[.39,-.95,.86],[.41,-1.1,.88]],R=[.07,.082,.09,.098,.108,.1],T_={tag:'@tng1>tng2>tng3'};
   const side=(dx,dz,r,from=0)=>Tu(.04,pts.slice(from).map(p=>[p[0]+dx,p[1],p[2]+dz]),r);
   const tg=U(.09,side(-.05,0,R),side(.05,0,R));
   p_(hd(tg),'#ff5c93',{...T_,cl:.8});
   p_(hd(In(.01,Of(tg,.008),side(0,.1,.03,1))),'#d82a6c',{...T_,cs:.5,nl:1});
   p_(hd(In(.008,Of(tg,.012),side(.075,.085,.026,2))),'#ffd3e4',{...T_,cs:.45,nl:1});
   // drool: a string at the other corner, and drops off the tip that src/wear.ts lets fall
   p_(hd(U(.04,Cp([-.2,-.4,.69],[-.215,-.55,.68],.014,.01),Sp([-.217,-.57,.68],.04))),'#c4eeff',{tag:'face',cl:1,cs:.4});
   [[.4,-1.22,.9,.042],[.47,-1.15,.86,.03]].forEach(([x,y,z,r],i)=>p_(hd(U(.03,Sp([x,y,z],r),Cp([x,y,z],[x,y+r*2,z],r*.6,.008))),'#c4eeff',{tag:'@drip'+(i+1),cl:1,cs:.4}));
   // a cap on backwards and sideways, as it should be
   if(!X.o.fit){const A=f=>Xf(f,[0,.57,-.04],[-.1,0,.13]),crown=Su(.04,U(.06,Of(cran,.085),A(El([0,.08,0],[.6,.34,.6]))),A(Bx([0,-1,0],[2,1,2],.02)));
    K(crown,X.C,{sk:1,cl:.4});K(A(In(.03,El([0,.04,-.62],[.4,.06,.36]),Pl([0,0,1],-.42))),INK,{cl:.6});K(A(U(.02,Sp([0,.44,0],.08))),YEL,{cl:.7,cs:.6});
    K(In(.01,Of(crown,.018),D2((x,y)=>starD(x+.16,y-.73,.13))),YEL,{cs:.45})}}},
};

// ---------- clothes ----------
// pieces most of them share
const long=(X,r=.05)=>Of(U(.03,X.arms),r),legs_=(X,r=.045)=>In(.03,Of(U(.08,El([0,.84,.02],[.4,.28,.34]),X.legs),r),Bx([0,.6,0],[.9,.4,.9],.03));
const coat=(X,r,y0,y1)=>In(.03,Of(U(.05,X.torso),r),Bx([0,(y0+y1)/2,0],[1,(y1-y0)/2,1],.03));
const belt=(X,r=.1,y=.86,h=.06)=>In(.02,Of(X.torso,r),Bx([0,y,0],[.9,h,.9],.02));
const front=(X,r,f)=>In(.01,Of(X.torso,r),D2(f)),behind=(X,r,f)=>In(.01,Of(X.torso,r),DB(f));
const both=f=>[-1,1].flatMap(s=>f(s,LIMB(s)));
// a coat or robe below the belt: open in front by w metres
const bell=(y0,R,w,top=1.02)=>{const b=Cy([0,y0,-.05],[0,top,-.02],R,.05,.43);return w?Su(.04,b,Xf(Bx([0,0,.7],[w,1,.6],.05),[0,y0,0],[.0,0,0])):b};
const scarf=(X,c,w=.1)=>{X.p_(U(.05,To([0,1.5,-.02],[0,1,.12],.37,.12),Sp([.2,1.42,.34],.12)),c,{sk:1,tag:'cape'})};
const tails=(X,c,x,y,z,w)=>{for(const[s,n]of[[-1,'a'],[1,'b']])X.p_(ribbon([[x+s*.05,y,z],[x+s*.15,y-.06,z-.3],[x+s*.2,y-.22,z-.58],[x+s*.24,y-.44,z-.8]],.03,w),c,{sk:1,tag:`@${n}1>${n}2`})};
const tailBones=(p,x,y,z)=>({a1:[p,[x-.05,y,z]],a2:['a1',[x-.18,y-.14,z-.46]],b1:[p,[x+.05,y,z]],b2:['b1',[x+.18,y-.14,z-.46]]});

const CLOTHES={
 chef:{flat:1,glove:'#e3264a',shoe:'#2b2440',plain:1,cuff:'#fffaf0',
  bones:{ladle:['hips',[.5,.9,.12]],pan:['hips',[-.5,.9,.1]]},
  arm:['#e3264a','#fffaf0',s=>[P(U(0,To([0,0,-.5],[0,0,1],.23,.05)),'#d8d4ea',{tag:'fore'})]],
  make(X){const{p_,K,C,W,cran}=X,w='#fffaf0';
   p_(legs_(X),w,{sk:1,tag:'vest'});p_(coatOf(legs_(X),.012,checks(.15,.02)),'#2b2440',{tag:'vest',cs:.6,nl:1});
   p_(U(.04,coat(X,.07,.78,1.62),long(X,.06)),w,{sk:1,tag:'vest'});
   p_(front(X,.085,(x,y)=>Math.max(Math.abs(x-.19+.12*(y-1.1))-.014,Math.abs(y-1.18)-.34)),'#b9b2d6',{tag:'vest',cs:.6,nl:1});
   p_(U(0,[0,1,2].flatMap(i=>[-.13,.13].map(x=>Sp([x,1.02+i*.16,.415-.02*i],.045)))),'#ffc83d',{...GOLD,tag:'vest',cs:.6});
   p_(In(.03,Of(U(.12,X.torso,El([0,.66,.06],[.44,.4,.36])),.1),D2((x,y)=>Math.hypot(Math.max(0,Math.abs(x)-.24),Math.max(0,Math.abs(y-.66)-.16))-.1)),C,{sk:1,tag:'robe'});
   p_(In(.02,Of(U(.12,X.torso,El([0,.66,.06],[.44,.4,.36])),.13),D2((x,y)=>Math.hypot(Math.max(0,Math.abs(x)-.1),Math.max(0,Math.abs(y-.62)-.05))-.05)),hex(C,-.3),{tag:'robe'});
   p_(belt(X,.115,.87,.045),hex(C,-.35),{tag:'cape'});
   p_(U(.04,To([0,1.5,-.0],[0,1,.16],.36,.09),Sp([0,1.38,.4],.085),[-1,1].map(s=>strip([s*.03,1.36,.44],[s*.15,1.14,.5],.06,.025))),'#ffc83d',{sk:1,tag:'cape'});
   p_(U(.02,Cp([.56,.9,.12],[.6,.44,.12],.035),Su(.02,Sp([.62,.34,.17],.13),Sp([.62,.37,.26],.11))),'#c3cbe0',{m:1,tag:'@ladle',cs:.6});
   p_(U(.03,strip([-.58,.9,.1],[-.64,.6,.1],.035,.03)),INK,{tag:'@pan',cs:.6});p_(Su(.02,Xf(Cy([0,-.04,0],[0,.04,0],.22,.03),[-.68,.38,.1],[0,0,1.5]),Xf(Cy([0,.0,0],[0,.1,0],.17,.02),[-.68,.38,.1],[0,0,1.5])),'#4b4668',{m:1,tag:'@pan',cs:.6});
   K(In(.03,Of(cran,.1),Xf(Bx([0,0,0],[1.2,.17,1.2],.04),[0,.55,0],[-.1,0,.05])),w,{sk:1});
   K(Xf(U(.1,El([0,.98,-.1],[.56,.36,.54]),ring(7,a=>El([Math.cos(a)*.42,.9,-.1+Math.sin(a)*.42],[.3,.27,.3])),El([.1,1.24,-.12],[.4,.22,.38])),[0,0,0],[-.05,0,.07]),w,{sk:1});
   K(In(.02,Of(cran,.12),Xf(Bx([0,0,0],[1.2,.03,1.2],.01),[0,.43,0],[-.1,0,.05])),C)}},

 pirate:{flat:1,neat:1,glove:'#3a2a24',shoe:'#3a2a24',sole:'#ffc83d',cuff:'#ffc83d',plain:1,
  bones:{parrot:['chest',[.86,1.56,.15]],wingL:['parrot',[.96,1.86,.13]],wingR:['parrot',[.76,1.86,.13]]},
  arm:['#3a2a24','#26366e',s=>[P(U(.03,Cy([0,0,-.78],[0,0,-.44],.33,.05,.3)),'#26366e',{sk:1,tag:'fore'}),P(U(0,To([0,0,-.76],[0,0,1],.31,.035),[-1,0,1].map(i=>Sp([i*.2,.25-.05*Math.abs(i),-.6],.04))),'#ffc83d',{...GOLD,tag:'fore'})]],
  make(X){const{p_,K,C,W,cran}=X,n='#26366e',g='#ffc83d';
   p_(legs_(X,.06),'#efe6cf',{sk:1,tag:'vest'});
   p_(coat(X,.045,.7,1.64),W,{sk:1,tag:'vest'});p_(coatOf(coat(X,.045,.7,1.64),.012,stripes(.095)),'#e3264a',{tag:'vest',cs:.6,nl:1});
   const open=D2((x,y)=>Math.abs(x)-.15-.1*Math.max(0,y-1.1)),body=Su(.03,coat(X,.1,.8,1.62),open);
   p_(U(.05,body,long(X,.065)),n,{sk:1,tag:'vest'});
   const sk=Su(.03,Su(.03,bell(.34,.66,.24),Cy([0,.2,-.05],[0,.86,-.02],.58,.03,.36)),Bx([0,.5,-.9],[.03,.4,.4],.02));p_(sk,n,{sk:1,tag:'robe'});
   p_(U(0,In(.01,Of(sk,.02),Bx([0,.37,0],[1,.03,1],.01)),In(.01,Of(body,.016),D2((x,y)=>Math.abs(Math.abs(x)-.2-.1*Math.max(0,y-1.1))-.03))),g,{tag:'robe',cl:1});
   p_(U(0,[-1,1].flatMap(s=>[0,1,2].map(i=>Sp([s*(.31+.02*i),1.02+i*.15,.38-.045*i],.042)))),g,{...GOLD,tag:'vest',cs:.6});
   both((s,l)=>[p_(U(.03,Cy(near(l.arm[1],l.arm[2],.42),near(l.arm[1],l.arm[2],.86),.24,.05,.3)),n,{sk:1,tag:'vest'}),p_(band(l.arm[1],l.arm[2],.44,.245,.03),g,{tag:'vest',cl:1}),p_(U(.03,El([s*.5,1.5,-.02],[.2,.07,.2]),ring(7,a=>Cp([s*.52+Math.cos(a)*.16,1.48,Math.sin(a)*.16],[s*.56+Math.cos(a)*.22,1.36,Math.sin(a)*.22],.035,.02))),g,{cl:1,tag:'cape',cs:.8})]);
   p_(belt(X,.125,.87,.09),C,{sk:1,tag:'cape'});p_(U(.03,strip([-.34,.86,.34],[-.5,.5,.32],.09,.03),strip([-.36,.86,.34],[-.36,.52,.4],.08,.03)),C,{sk:1,tag:'robe'});
   p_(Su(.01,Bx([0,.88,.48],[.13,.1,.04],.03),Bx([0,.88,.5],[.075,.05,.1],.02)),g,{...GOLD,tag:'cape',cs:.6});
   // the parrot has its own opinions
   const q_=(f,c,o)=>p_(Xf(f,[.86-.72*.86,1.56-1.52*.86,.2],[0,0,0],.86),c,o);
   p_(U(.02,Cp([.46,1.5,-.02],[.86,1.49,.14],.04),Cp([.74,1.49,.15],[.98,1.49,.15],.045),Sp([.99,1.49,.15],.065)),'#a8743a',{tag:'cape',cs:.6});
   q_(U(.05,El([.72,1.78,-.08],[.13,.22,.14]),Sp([.73,2.0,-.02],.125)),'#ff3b2f',{sk:1,tag:'@parrot',cs:.6});q_(U(.02,strip([.72,1.66,-.16],[.74,1.3,-.36],.06,.03),Cp([.73,2.1,-.06],[.73,2.24,-.16],.04,.01)),'#2f8bff',{tag:'@parrot',cs:.6});
   q_(U(.02,Tu(.02,[[.73,2.02,.09],[.73,2.0,.17],[.73,1.92,.17]],[.05,.045,.012])),YEL,{cl:1,tag:'@parrot',cs:.5});q_(U(0,[-1,1].map(s=>Sp([.73+s*.085,2.03,.045],.045))),'#fff',{tag:'@parrot',cs:.4,nl:1});q_(U(0,[-1,1].map(s=>Sp([.73+s*.115,2.035,.06],.024))),INK,{tag:'@parrot',cs:.3,nl:1});
   for(const[s,q]of[[1,'L'],[-1,'R']])q_(U(.02,El([.72+s*.13,1.78,-.1],[.045,.15,.1]),Cp([.72+s*.14,1.7,-.14],[.72+s*.14,1.52,-.26],.05,.015)),'#35c46a',{tag:'@wing'+q,cs:.6});
   q_(U(.01,Cp([.68,1.58,-.06],[.66,1.52,.02],.02),Cp([.77,1.58,-.06],[.79,1.52,.02],.02)),YEL,{tag:'@parrot',cs:.5,nl:1});
   // the hat: a wide flap in front and two behind, all turned up
   const brim=(r,t)=>mk((x,y,z)=>{const d=Math.hypot(x,z+.04),a=Math.atan2(x,z+.04),up=.5+.5*Math.cos(3*a),k=Math.max(0,Math.min(1,(d-.66)/.36)),u_=.2+.5*up,h=.42+k*k*u_,R=1.08-.1*up,q=Math.hypot(1,5.6*k*u_),A=(Math.abs(y-h)-t*q)/q*.8+.035,B=(d-R)*.8+.035;return Math.max(Math.min(Math.max(A,B),0)+Math.hypot(Math.max(A,0),Math.max(B,0))-.035,(R-r-d)*.8)},[-1.3,.3,-1.3,1.3,1.35,1.3]);
   const A=f=>Xf(f,[0,.04,0],[-.06,0,0]),rim=Array.from({length:49},(_,i)=>{const a=i/48*Math.PI*2,up=.5+.5*Math.cos(3*a),k=Math.max(0,Math.min(1,(.42-.1*up)/.36)),R=1.08-.1*up;return[Math.sin(a)*(R-.015),.42+k*k*(.2+.5*up),Math.cos(a)*(R-.015)-.04]});
   K(U(.05,In(.03,Of(cran,.1),Pl([0,-1,0],-.38)),A(brim(.65,.05))),'#3a2450',{sk:1,cs:.5});K(A(Tu(.02,rim,.05)),g,{cl:1,cs:.65});
   K(Xf(U(0,U(.05,El([0,.07,0],[.17,.15,.07]),Bx([0,-.08,0],[.085,.06,.05],.03)),Xf(U(.01,Cp([-.22,0,0],[.22,0,0],.03),[-1,1].flatMap(s=>[Sp([s*.23,.035,0],.045),Sp([s*.23,-.035,0],.045)])),[0,-.1,-.02],[0,0,.35])),[0,.82,.98],[.36,0,0]),W,{cs:.6});K(Xf(U(0,[-1,1].map(s=>El([s*.065,.06,.06],[.045,.05,.03]))),[0,.82,.98],[.36,0,0]),INK,{cs:.5,nl:1});
   K(Xf(U(.03,Tu(.03,[[0,0,0],[.12,.36,-.1],[.08,.66,-.34],[-.04,.74,-.62]],[.05,.11,.12,.02])),[.6,.62,-.3],[0,.3,-.25]),C,{sk:1})}},

 shark:{suit:1,beast:1,glove:'#4f7fa8',
  arm:['#4f7fa8','#4f7fa8',s=>[P(U(.06,Xf(El([0,0,0],[.06,.3,.24]),[-s*.1,.26,-.95],[-.7,0,0])),'#4f7fa8',{sk:1,tag:'fore'}),P(To([0,0,-.44],[0,0,1],.2,.05),'#fff6e6',{tag:'fore'})]],
  make(X){const{p_,hd,cran,C,fh,o}=X,b='#4f7fa8',w='#f4f8ff';
   const hood=Su(.05,hd(U(.14,Of(cran,.14),El([0,.5,.42],[.58,.34,.62]),Cp([0,.5,.7],[0,.56,1.02],.24,.08))),fh(.66,.98));
   p_(hood,b,{sk:1,tag:'hood'});p_(U(.06,Of(X.torso,.1),X.sleeve,long(X,.05),Of(U(0,X.legs),.06),Tu(.2,[[0,.85,-.3],[0,.66,-.8],[0,.58,-1.3],[0,.66,-1.66]],[.38,.28,.17,.09]),Xf(El([0,0,0],[.06,.46,.2]),[0,.98,-1.78],[-.5,0,0]),Xf(El([0,0,0],[.055,.3,.16]),[0,.42,-1.72],[.5,0,0])),b,{sk:1,tag:'vest'});
   p_(In(.02,Of(X.torso,.14),D2((x,y)=>Math.hypot(x/.3,(y-1.02)/.46)*.3-.3)),w,{tag:'vest'});
   // two rows of teeth around the face, and the lower jaw hangs like a collar
   p_(hd(U(.05,Tu(.05,[-1,-.7,-.4,-.13,.13,.4,.7,1].map(a=>[Math.sin(a)*.7,-.36-Math.cos(a)*.44,.44+Math.cos(a)*.18]),.1))),w,{tag:'hood'});
   p_(hd(U(0,[-.42,-.25,-.08,.08,.25,.42].map(x=>Cp([x,.5-.35*x*x,.96-.5*x*x],[x*.98,.3-.45*x*x,.98-.5*x*x],.075,.006)),[-.33,-.11,.11,.33].map(x=>Cp([x,-.75+.75*x*x,.67-.45*x*x],[x,-.6+.75*x*x,.7-.45*x*x],.065,.006)))),'#ffffff',{tag:'hood',cs:.8});
   p_(hd(U(0,[-1,1].map(s=>El([s*.56,.56,.46],[.1,.13,.13])))),'#fff',{tag:'hood',cs:.7});p_(hd(U(0,[-1,1].map(s=>El([s*.62,.56,.53],[.07,.085,.075])))),INK,{tag:'hood',cl:1,cs:.7});
   p_(hd(U(0,[-1,1].map(s=>Cp([s*.42,.74,.6],[s*.68,.66,.38],.045,.03)))),hex(b,-.4),{tag:'hood'});
   p_(hd(U(0,[-1,1].flatMap(s=>[0,1,2].map(i=>In(.01,Of(cran,.155),Xf(Bx([0,0,0],[.4,.17-.02*i,.022],.015),[s*.8,-.12,-.1-i*.12],[.3,0,0])))))),hex(b,-.45),{tag:'hood',cs:.7,nl:1});
   p_(hd(U(.05,Tu(.05,[[0,.6,-.12],[0,.95,-.3],[0,1.22,-.62]],[.2,.13,.03]),Tu(.05,[[0,.6,-.4],[0,.85,-.5],[0,1.16,-.62]],[.2,.1,.03]))),b,{sk:1,tag:'hood'});
   both((s,l)=>{const e=l.arm[1];p_(U(.08,Xf(El([0,0,0],[.05,.26,.2]),[e[0]+s*.13,e[1]+.05,e[2]-.2],[-.9,0,-s*.35])),b,{sk:1,tag:'vest'})})}},

 ninja:{suit:1,glove:'#68609a',shoe:'#2a2544',sole:'#57507c',cuff:'#57507c',plain:1,
  bones:{...tailBones('head',...HEAD(0,.44,-.72)),sword:['hips',[.48,.92,.1]]},
  arm:['#68609a','#2a2544',s=>[P(U(.01,[0,1,2,3,4].map(i=>To([0,0,-.48-i*.11],[(i&1?.18:-.18),0,1],.235,.04))),'#57507c',{tag:'fore'})]],
  make(X){const{p_,hd,C}=X,d='#2a2544',g='#57507c',cran=U(.15,X.cran,Cp([-.32,.38,.42],[.32,.38,.42],.34)),skin=X.skin;
   p_(U(.05,Of(X.torso,.05),long(X,.045),Of(U(0,X.legs),.05)),d,{sk:1,tag:'vest'});
   const all=U(.1,Of(cran,.075),Of(skin,.06)),slit=U(.1,El([-.25,.17,.8],[.34,.22,.6]),El([.25,.17,.8],[.34,.22,.6]));
   p_(hd(Su(.04,all,slit)),d,{sk:1,tag:'hood'});p_(hd(Su(.015,In(.015,Of(all,.022),Of(slit,.065)),slit)),g,{tag:'hood',cs:.7});
   p_(hd(In(.02,Of(U(.1,cran,skin),.11),Xf(Bx([0,0,0],[1.2,.1,1.2],.03),[0,.47,0],[-.08,0,0]))),C,{sk:1,tag:'hood'});
   p_(hd(In(.02,Of(U(.1,cran,skin),.145),D2((x,y)=>Math.max(Math.abs(x)-.24,Math.abs(y-.57)-.085)))),'#c3cbe0',{m:1,tag:'hood',cs:.7});p_(hd(In(.01,Of(U(.1,cran,skin),.16),D2((x,y)=>bananaD(x,y-.57,.75)))),INK,{tag:'hood',cs:.5,nl:1});
   p_(hd(U(.04,Sp([0,.44,-.76],.1),[-1,1].map(s=>El([s*.13,.46,-.76],[.12,.08,.06])))),C,{sk:1,tag:'hood'});tails(X,C,...HEAD(0,.44,-.8),.085);
   p_(U(0,In(.01,Of(X.torso,.075),Bx([0,1.25,0],[.055,.6,1],.02)),In(.01,Of(X.torso,.07),D2((x,y)=>Math.abs(Math.abs(x)-.02-.4*Math.max(0,y-1.08))-.045))),g,{tag:'vest',cs:.8});
   p_(belt(X,.095,.88,.085),C,{sk:1,tag:'cape'});p_(U(.03,Sp([-.2,.88,.42],.09),strip([-.22,.86,.42],[-.34,.52,.44],.07,.03),strip([-.2,.86,.42],[-.16,.56,.47],.07,.03)),C,{sk:1,tag:'robe'});
   both((s,l)=>p_(U(.01,[.3,.45,.6,.75].map((t,i)=>band(l.arm[1],l.arm[2],t,.215,.035)),[.35,.5,.65,.8].map(t=>band(l.leg[1],l.leg[2],t,.2,.035))),g,{tag:'vest',cs:.9,nl:1}));
   p_(U(0,Cp([.56,1.02,.34],[.66,.42,-.5],.065,.055)),'#3a2450',{cl:1,tag:'@sword',cs:.7});p_(U(0,To([.552,1.07,.41],[.1,.55,.85],.07,.04),Sp([.535,1.19,.58],.05),To([.58,.88,.14],[.1,.55,.85],.066,.022)),YEL,{...GOLD,tag:'@sword',cs:.6});p_(Cp([.55,1.08,.42],[.537,1.17,.56],.045),C,{tag:'@sword',cs:.6})}},

 rock:{flat:1,glove:'#5b5478',cuff:'#c3cbe0',plain:1,
  bones:{chain:['hips',[.42,.86,.3]]},
  arm:['#5b5478','#2c2738',s=>[P(U(0,ring(9,a=>Cp([Math.cos(a)*.24,Math.sin(a)*.24,-.52],[Math.cos(a)*.34,Math.sin(a)*.34,-.52],.05,.008))),'#c3cbe0',{m:1,tag:'fore'}),P(To([0,0,-.52],[0,0,1],.2,.07),INK,{tag:'fore'}),P(U(0,[0,1].map(i=>To([0,0,-.95-i*.18],[0,.2,1],.235,.028))),'#4a4360',{tag:'fore',nl:1})]],
  make(X){const{p_,hd,K,C,W,cran}=X,l_='#2c2738',sv='#c3cbe0';
   p_(legs_(X,.04),'#fff6e6',{sk:1,tag:'vest'});p_(coatOf(legs_(X,.04),.012,REG((x,y,z)=>(.15-Math.sin(y*29+2.2*Math.sin(x*9+z*5)))/32)),'#26222f',{tag:'vest',cs:.55,nl:1});
   p_(coat(X,.045,.72,1.62),W,{sk:1,tag:'vest'});p_(In(.01,Of(X.torso,.065),Poly([[.09,1.48],[-.16,1.17],[-.02,1.17],[-.1,.92],[.16,1.25],[.02,1.25]],1,.01)),C,{tag:'vest',cs:.5});
   const open=D2((x,y)=>Math.abs(x)-.2-.06*(y-1)),j=Su(.03,coat(X,.1,.84,1.6),open);
   p_(U(.05,j,long(X,.06)),l_,{sk:1,cl:.8,tag:'vest'});p_(In(.01,Of(j,.014),D2((x,y)=>Math.abs(Math.abs(x)-.24-.06*(y-1))-.018)),sv,{m:1,tag:'vest',cs:.6,nl:1});
   p_(U(.04,both((s)=>[strip([s*.16,1.3,.42],[s*.34,1.58,.28],.1,.035),Tu(.05,[[s*.3,1.56,.26],[s*.46,1.66,-.02],[s*.3,1.7,-.3],[0,1.72,-.4]],[.09,.13,.14,.14])])),l_,{sk:1,cl:.8,tag:'cape'});
   p_(U(0,both((s,q)=>[[.5,1.6,.14],[.62,1.55,.0],[.6,1.5,-.16],[.46,1.62,-.06]].map(p=>Cp([s*p[0],p[1]-.08,p[2]],[s*p[0]*1.1,p[1]+.07,p[2]],.05,.008)))),sv,{m:1,tag:'pad',cs:.7});
   p_(behind(X,.115,(x,y)=>starD(x,y-1.24,.26)),C,{tag:'vest',cs:.7});
   p_(belt(X,.075,.84,.05),INK,{tag:'cape'});p_(U(0,ring(14,a=>Sp([Math.cos(a)*.49,.84,.01+Math.sin(a)*.41],.03))),sv,{m:1,tag:'cape',cs:.6,nl:1});
   p_(U(0,Array.from({length:8},(_,i)=>{const t=i/7,a=Math.PI*t;return To([.42+.14*Math.sin(a),.84-.34*Math.sin(a),.3-.5*t],[i&1?1:.2,.3,i&1?.2:1],.045,.018)})),sv,{m:1,tag:'@chain',cs:.45,nl:1});
   // hair that took an hour and a whole can of spray
   K(U(.07,Of(In(.05,Of(cran,.03),Pl([0,-1,.25],-.3)),.02),[[0,.5,.42,0,1.02,.74,.2],[.3,.5,.3,.5,1.08,.52,.18],[-.3,.5,.3,-.5,1.1,.5,.18],[0,.6,.05,.06,1.38,.18,.24],[.4,.45,0,.9,.98,.1,.2],[-.4,.45,0,-.88,1.02,.06,.2],[.24,.55,-.25,.48,1.26,-.42,.22],[-.24,.55,-.25,-.44,1.3,-.36,.22],[0,.45,-.45,.04,1.0,-.94,.22],[.45,.3,-.3,.92,.6,-.56,.18],[-.45,.3,-.3,-.9,.64,-.58,.18]].map(q=>Cp(q.slice(0,3),q.slice(3,6),q[6],.012))),C,{sk:1});
   const el=El([0,.14,.2],[.74,.62,.62]),gl=f=>In(.02,el,D2(f)),two=k=>(x,y)=>Math.min(starD(x-.27,y-.18,k),starD(x+.27,y-.18,k));
   K(Su(0,gl((x,y)=>Math.min(two(.3)(x,y),Math.max(Math.abs(x)-.1,Math.abs(y-.22)-.03))),El([0,.14,.17],[.68,.56,.56])),'#ffc83d',{cl:1,cs:.7});K(In(0,Of(el,.01),D2(two(.215))),'#26222f',{cl:1,cs:.6,nl:1});K(In(0,Of(el,.016),D2((x,y)=>Math.max(two(.19)(x,y),Math.abs((Math.abs(x)-.27)+.6*(y-.2)+.06)-.025))),'#ffffff',{e:1,cs:.5,nl:1});K(In(.01,Of(cran,.095),Bx([0,.2,-.16],[1,.05,.5],.02)),'#ffc83d',{cs:.6})}},

 wizard:{flat:1,glove:'#ffc83d',cuff:'#ffc83d',shoe:'#3a2450',plain:1,
  bones:{orbit:['hips',[0,1.5,0]],beard:['head',[0,1.6,.6]]},
  arm:['#ffc83d','#4b2bb3',s=>[P(Cy([0,0,-1.3],[0,0,-.5],.27,.04,.4),'#4b2bb3',{sk:1,tag:'fore'}),P(coatOf(Cy([0,0,-1.3],[0,0,-.5],.27,.04,.4),.012,REG((x,y,z)=>starD(((Math.atan2(x,y)*.34+9)%.52)-.26,((z+9.1)%.46)-.23,.11))),'#ffe07a',{tag:'fore',cs:.45,nl:1}),P(To([0,0,-.5],[0,0,1],.37,.05),'#ffc83d',{cl:1,tag:'fore'})]],
  make(X){const{p_,hd,K,C,cran}=X,v='#4b2bb3',g='#ffc83d',ye='#ffe07a';
   p_(legs_(X,.04),'#3a2450',{tag:'vest'});const top=U(.05,coat(X,.07,.84,1.64),long(X,.05));p_(top,v,{sk:1,tag:'vest'});p_(stars(top,[...around(3,1.1,3.14),...around(2,1.34,1.57),[[-.23,1.22,2],[-.23,1.22,0]],[[.25,1.04,2],[.25,1.04,0]]],.1),ye,{tag:'vest',cs:.45,nl:1});
   const r=Su(.03,bell(.15,.66,0),Cy([0,.0,-.05],[0,.6,-.02],.6,.03,.48));p_(r,v,{sk:1,tag:'robe'});p_(stars(r,[...around(7,.62,.3),...around(8,.39,0)],.1),ye,{tag:'robe',cs:.45,nl:1});p_(In(.01,Of(r,.02),Bx([0,.19,0],[1,.05,1],.01)),g,{cl:1,tag:'robe'});
   p_(front(X,.09,(x,y)=>Math.max(Math.abs(x)-.05,-y+.9)),g,{cl:1,tag:'vest',cs:.7});p_(U(.04,To([0,1.52,-.04],[0,1,.1],.38,.1)),C,{sk:1,tag:'cape'});
   p_(U(.02,To([0,.9,0],[0,1,0],.46,.05),Sp([.22,.9,.42],.08),Cp([.22,.9,.44],[.26,.52,.58],.035),Cp([.2,.9,.44],[.12,.56,.6],.035),Sp([.26,.48,.59],.06),Sp([.12,.52,.61],.06)),g,{tag:'robe',cs:.8});
   both((s,l)=>{const a=near(l.arm[1],l.arm[2],.05),b=near(l.arm[1],l.arm[2],.93);const sl=Cy(a,b,.2,.05,.34),m=near(a,b,.55);p_(sl,v,{sk:1,tag:'vest'});p_(stars(sl,[[[m[0],m[1],m[2]+2],m],[[m[0]+s*2,m[1],m[2]],m],[[m[0],m[1],m[2]-2],m]],.085),ye,{tag:'vest',cs:.45,nl:1});p_(band(l.arm[1],l.arm[2],.92,.325,.045),g,{cl:1,tag:'vest'})});
   // the beard starts under the mouth, whoever wears it
   const b=U(.07,Tu(.1,[[0,-.56,.52],[0,-.8,.62],[.02,-1.12,.6],[.07,-1.42,.66]],[.26,.27,.2,.03]),[-1,1].flatMap(s=>[Tu(.08,[[s*.5,-.14,.38],[s*.46,-.42,.46],[s*.25,-.66,.56]],[.06,.12,.16]),Tu(.05,[[s*.18,-.6,.58],[s*.24,-.95,.6],[s*.16,-1.2,.66]],[.17,.14,.02])]));p_(hd(b),'#f4f1ff',{sk:1,tag:'@beard'});
   p_(hd(U(0,[-1,1].map(s=>Tu(.03,[[s*.08,.45,.68],[s*.3,.54,.62],[s*.52,.46,.5]],[.07,.1,.02])))),'#f4f1ff',{tag:'face',cs:.8});
   const A=f=>Xf(f,[0,.17,-.05],[-.14,0,0]),cone=A(Tu(.12,[[0,.5,0],[0,.9,-.03],[.06,1.22,-.14],[.24,1.46,-.3],[.5,1.5,-.42]],[.68,.46,.3,.17,.04]));K(A(U(.1,Cy([0,.42,0],[0,.5,0],1.02,.04,1.0),Tu(.12,[[0,.5,0],[0,.9,-.03],[.06,1.22,-.14],[.24,1.46,-.3],[.5,1.5,-.42]],[.68,.46,.3,.17,.04]))),v,{sk:1});K(stars(cone,[...around(4,.86,.79,0,-.02),...around(3,1.12,0,.03,-.1)],.105),ye,{cs:.45,nl:1});
   K(A(In(.03,Of(Tu(.12,[[0,.5,0],[0,.9,-.03]],[.68,.46]),.035),Bx([0,.62,0],[1,.085,1],.03))),C,{sk:1});K(A(Su(.01,Bx([0,.62,.66],[.14,.12,.05],.03),Bx([0,.62,.7],[.08,.06,.1],.02))),g,GOLD);K(A(To([0,.46,0],[0,1,0],1.0,.04)),g,{cl:1});
   ring(3,(a,i)=>p_(Xf(Poly(Array.from({length:10},(_,k)=>{const r=k&1?.11:.23;return[Math.sin(k*.6283)*r,Math.cos(k*.6283)*r]}),.07,.03),[Math.cos(a)*1.28,1.5+.28*(i-1),Math.sin(a)*1.28],[0,-a+1.57,0]),['#ffe07a','#4be1ff','#ff6fb5'][i],{e:1,tag:'@orbit',cs:.6}))}},

 knight:{suit:1,glove:'#646d8c',shoe:'#aab4cc',sole:'#5d6378',cuff:'#ffc83d',plain:1,
  bones:{plume:['head',HEAD(0,.98,-.1)],plume2:['plume',HEAD(0,1.14,-.62)]},
  arm:['#646d8c','#aab4cc',s=>[P(U(.02,[0,1,2].map(i=>Cy([0,0,-.62-i*.2],[0,0,-.42-i*.2],.27+i*.015,.03,.3+i*.015))),'#aab4cc',{m:1,sk:1,tag:'fore'}),P(To([0,0,-.44],[0,0,1],.285,.035),'#ffc83d',{...GOLD,tag:'fore'})]],
  make(X){const{p_,hd,K,C,cran,fh,skin}=X,st='#aab4cc',dk='#6d7695',g='#ffc83d',M={m:1,sk:1};
   p_(U(.03,Of(X.torso,.05),long(X,.055),Of(U(0,X.legs),.05)),'#5d6378',{tag:'vest'});
   const pl=In(.04,Of(U(.05,X.torso,El([0,1.24,.12],[.36,.3,.32])),.09),Bx([0,1.28,0],[1,.34,1],.05));p_(pl,st,{...M,tag:'vest'});
   p_(In(.02,Of(pl,.022),D2((x,y)=>Math.max(Math.abs(x)-.19,-y+.98,y-1.56))),C,{sk:1,tag:'vest'});p_(In(.01,Of(pl,.04),D2((x,y)=>bananaD(x+.01,y-1.26,1.15))),YEL,{tag:'vest',cs:.5});
   p_(In(.01,Of(pl,.03),Bx([0,.965,0],[1,.035,1],.01)),g,{...GOLD,tag:'vest'});
   const sk=Su(.03,bell(.56,.58,0,1),Cy([0,.4,-.05],[0,.9,-.02],.52,.03,.4));p_(Su(.015,sk,ring(8,a=>Xf(Bx([0,0,.5],[.018,.5,.3],.01),[0,.6,-.03],[0,a+.39,0]))),st,{...M,tag:'robe'});
   p_(In(.02,Of(sk,.035),D2((x,y)=>Math.abs(x)-.16)),C,{sk:1,tag:'robe'});p_(belt(X,.14,.93,.05),'#6b4320',{tag:'cape'});
   both((s,l)=>{const e=l.arm[1],k=l.leg[1];p_(U(.03,[0,1,2].map(i=>In(.03,El([s*(.5+.05*i),1.44-.11*i,-.03],[.33-.03*i,.28,.33-.03*i]),Pl([0,-1,0],-1.34+.12*i)))),st,{...M,tag:'pad'});p_(U(0,To([s*.5,1.34,-.03],[s*.25,1,0],.3,.028)),g,{...GOLD,tag:'pad'});
    p_(U(.04,Cy(near(e,l.arm[2],.3),near(e,l.arm[2],.84),.235,.04,.28),Sp([e[0]+s*.05,e[1],e[2]-.06],.2)),st,{...M,tag:'vest'});p_(U(.05,El([k[0],k[1],k[2]+.1],[.15,.15,.12]),Cy(near(k,l.leg[2],.12),near(k,l.leg[2],.8),.2,.04,.19)),st,{...M,tag:'vest'})});
   const cut=Su(.05,Of(U(.08,cran,El([0,-.25,.1],[.62,.5,.56])),.13),El([0,-.06,.98],[.56,.56,.9]),Bx([0,-1,0],[2,.33,2],.05));K(cut,st,M);
   const hole=El([0,-.06,.98],[.56,.56,.9]);K(Su(.015,In(.015,Of(cut,.028),Of(hole,.075),Bx([0,.1,.75],[.8,.8,.55],.05)),hole),g,{...GOLD,cs:.65});K(In(.03,Of(cran,.19),Bx([0,.7,-.1],[.06,.6,.95],.03),Pl([0,-1,0],-.3)),g,GOLD);
   // the visor is up, or he would walk into things
   const A=f=>Xf(f,[0,.42,.1],[-.5,0,0]),vo=El([0,.1,.1],[.89,.65,.89]),vz=In(.035,Su(.02,vo,El([0,.1,.1],[.78,.54,.78])),Bx([0,.12,.7],[.84,.18,.74],.07));K(A(vz),st,{...M,cs:.65});K(A(U(0,[-.34,-.17,0,.17,.34].map(x=>In(.008,Of(vo,.012),Bx([x,.11,.9],[.036,.1,.4],.03))))),'#2b2440',{cs:.5,nl:1});K(U(0,[-1,1].map(s=>Cy([s*.76,.36,.08],[s*.96,.36,.08],.13,.03))),g,GOLD);
   const pts=[[0,.84,-.02],[0,1.12,-.14],[0,1.24,-.42],[0,1.1,-.76],[0,.72,-1.02],[0,.4,-1.06]];p_(hd(Di(Tu(.05,pts,[.06,.16,.2,.2,.14,.02]),(x,y,z)=>.02*Math.sin((y-z)*26),.03)),C,{sk:1,tag:'@plume>plume2'});K(Cy([0,.72,-.02],[0,.94,-.03],.09,.03),g,GOLD)}},

 diver:{suit:1,glove:'#c2572b',shoe:'#8a5a2c',sole:'#d9952f',cuff:'#d9952f',plain:1,
  bones:{valve:['head',HEAD(0,1.16,-.02)],needle:['chest',[.0,1.27,.52]],bub1:['head',HEAD(.62,.5,-.5)],bub2:['head',HEAD(.66,.5,-.5)],bub3:['head',HEAD(.58,.5,-.5)]},
  arm:['#c2572b','#e3b467',s=>[P(U(.02,To([0,0,-.46],[0,0,1],.21,.075)),'#d9952f',{...GOLD,tag:'fore'}),P(U(.01,[0,1,2].map(i=>To([0,0,-.8-i*.26],[(i&1?.2:-.15),.1,1],.24,.035))),'#c4934a',{tag:'fore',nl:1})]],
  make(X){const{p_,hd,K,C,W}=X,can='#e3b467',br='#d9952f',B_={...GOLD,sk:1};
   p_(Di(U(.06,Of(X.torso,.1),long(X,.075),Of(U(0,X.legs),.085)),(x,y,z)=>.012*Math.sin(y*30+4*Math.sin(x*6+z*4)),.03),can,{sk:1,tag:'vest'});
   p_(U(.02,In(.04,Of(U(.1,X.torso,Cy([0,1.44,0],[0,1.6,0],.5,.05)),.13),Bx([0,1.56,0],[1,.2,1],.06)),To([0,1.62,.02],[0,1,0],.52,.09)),br,{...B_,tag:'cape'});
   p_(U(0,ring(10,a=>Sp([Math.cos(a)*.6,1.5,.0+Math.sin(a)*.53],.055))),hex(br,-.4),{m:1,tag:'cape',cs:.7});
   p_(U(.02,belt(X,.15,.86,.05)),'#4a3324',{tag:'cape'});p_(U(0,[-.34,-.02,.3].map(x=>Xf(Bx([0,0,0],[.12,.11,.07],.03),[x,.86,.5-x*x*1.1],[0,x*1.2,0])),[-1,1].map(s=>Bx([s*.6,.86,0],[.06,.11,.13],.03))),'#6a7088',{m:1,tag:'cape',cs:.8});
   p_(Cy([0,1.27,.4],[0,1.27,.5],.15,.03),br,{...GOLD,tag:'vest',cs:.7});p_(Cy([0,1.27,.44],[0,1.27,.51],.115,.01),W,{tag:'vest',cs:.6});p_(strip([0,1.25,.525],[.0,1.36,.525],.014,.012),'#e3264a',{tag:'@needle',cs:.35,nl:1});
   both((s,l)=>[p_(U(.01,[.35,.6].map(t=>band(l.arm[0],l.arm[1],t,.235,.035)),[.45,.75].map(t=>band(l.arm[1],l.arm[2],t,.24,.035))),hex(can,-.22),{tag:'vest',nl:1}),p_(Cy(near(l.leg[1],l.leg[2],.55),near(l.leg[1],l.leg[2],.72),.268,.03),'#4a3324',{tag:'vest'})]);
   // copper, as round as the full moon, with a window on each side
   const o_=Sp([0,.1,0],1.02),in_=Sp([0,.1,0],.92),win=El([0,.02,.95],[.62,.6,.75]);K(Su(.04,Su(.02,o_,in_),win,Bx([0,-1.02,0],[1.3,.34,1.3],.05)),br,B_);
   K(In(.03,Of(Su(.02,o_,in_),.06),Su(.02,El([0,.02,.95],[.72,.7,.85]),El([0,.02,.95],[.6,.58,.9]))),hex(br,-.28),GOLD);K(U(0,ring(8,a=>Sp([Math.cos(a+.39)*.655,.02+Math.sin(a+.39)*.635,.86],.05))),'#f0c476',{m:1,cs:.6});
   for(const s of[-1,1]){K(To([s*.98,.16,-.04],[1,0,0],.26,.065),hex(br,-.28),GOLD);K(In(.01,Of(o_,.02),Cy([s*.7,.16,-.04],[s*1.2,.16,-.04],.25,.01)),'#8fe6ff',{cl:1});K(U(0,[-.1,.06].map(y=>Cp([s*1.05,.2+y-.02,-.25],[s*1.05,.2+y-.02,.17],.022))),hex(br,-.3),{m:1,nl:1})}
   K(In(.02,Of(o_,.03),Bx([0,.9,-.3],[.06,.7,.9],.02),Pl([0,0,1],.5)),hex(br,.25),GOLD);K(Cy([0,1.08,-.02],[0,1.2,-.02],.1,.02),hex(br,-.4),{m:1});
   p_(hd(U(.01,To([0,1.26,-.02],[0,1,0],.2,.04),ring(3,a=>Cp([0,1.26,-.02],[Math.cos(a)*.2,1.26,-.02+Math.sin(a)*.2],.03)),Cy([0,1.18,-.02],[0,1.32,-.02],.055,.02))),'#e3264a',{cl:1,tag:'@valve',cs:.6});
   p_(Tu(.03,[HEAD(.5,.3,-.85),HEAD(.72,0,-1.1),[.62,1.7,-1.12],[.3,1.4,-.9]],.085),C,{sk:1,tag:'cape'});K(Cp([.44,.36,-.68],[.52,.34,-.84],.1),hex(br,-.35),{m:1});
   [[.62,.135],[.68,.115],[.56,.1]].forEach(([x,r],i)=>{p_(hd(Sp([x,.5,-.5],r)),'#c8f4ff',{cl:1,whole:1,tag:'@bub'+(i+1),cs:.35})})}},

 bones:{flat:1,glove:'#fff6e6',shoe:'#fff6e6',sole:'#cfc8ea',cuff:'#2b2350',plain:1,
  bones:{cap1:['head',HEAD(.06,1.02,-.16)],cap2:['cap1',HEAD(.48,1.16,-.34)]},
  arm:['#fff6e6','#2b2350',s=>[P(U(.03,Cp([0,.225,-1.7],[0,.17,-.5],.075),[-1,1].map(i=>Sp([i*.06,.17,-.48],.075))),'#eafff4',{e:1,tag:'fore'})]],
  make(X){const{p_,hd,K,C,cran}=X,n='#2b2350',g='#eafff4',E_={e:1,cs:.7};
   p_(U(.05,Of(X.torso,.06),long(X,.05),Of(U(0,X.legs),.06)),n,{sk:1,tag:'vest'});
   const ribs=(x,y)=>{let d=Math.max(Math.abs(x)-.04,Math.abs(y-1.22)-.34);for(let i=0;i<4;i++){const c=1.44-i*.125,w=[.26,.3,.28,.2][i];d=Math.min(d,Math.max(Math.abs(y-c+.35*x*x)-.034,Math.abs(x)-w))}return Math.min(d,Math.max(Math.min(Math.hypot((Math.abs(x)-.15)/.16,(y-.8)/.13)*.13-.13,Math.abs(x)>.06?9:Math.abs(y-.8)-.05),-(Math.hypot(Math.abs(x)-.16,y-.81)-.055)))};
   p_(front(X,.075,ribs),g,{...E_,tag:'vest',cs:.55});p_(behind(X,.075,ribs),g,{...E_,tag:'vest',cs:.55});
   both((s,l)=>{const bone=(a,b,r,o,w)=>{a=a.map((v,i)=>v+o[i]);b=b.map((v,i)=>v+o[i]);const k=[dir(a,b)[1],-dir(a,b)[0],0],L=Math.hypot(...k);return U(.03,Cp(a,b,r),[a,b].flatMap(q=>[-1,1].map(i=>Sp(q.map((v,j)=>v+i*w*k[j]/L),r*1.25))))};
    p_(In(.01,Of(U(.05,long(X,.05)),.02),U(0,bone(near(l.arm[0],l.arm[1],.45),near(l.arm[0],l.arm[1],.88),.055,[0,0,.15],.06),bone(near(l.arm[1],l.arm[2],.18),near(l.arm[1],l.arm[2],.68),.055,[0,0,.15],.06))),g,{...E_,tag:'vest'});
    p_(In(.01,Of(U(0,X.legs),.08),U(0,bone(near(l.leg[0],l.leg[1],.4),near(l.leg[0],l.leg[1],.85),.05,[0,0,.2],.055),bone(near(l.leg[1],l.leg[2],.15),near(l.leg[1],l.leg[2],.65),.05,[0,0,.2],.055))),g,{...E_,tag:'vest'});
    // slippers with a face
    p_(U(0,[-1,1].map(i=>El([s*.36+i*.085+s*.055,.25,.44],[.055,.065,.05]))),'#2b2350',{tag:'shoe',cs:.6,nl:1});p_(U(0,[-1,0,1].map(i=>Cp([s*.36+i*.06+s*.075,.13,.56],[s*.36+i*.06+s*.075,.18,.555],.012))),'#2b2350',{tag:'shoe',cs:.4,nl:1})});
   const cut=Xf(Pl([0,-1,0],0),[0,.42,0],[-.1,0,0]),cone=U(.1,In(.03,Of(cran,.09),cut),Cp([0,.7,-.05],[.05,1.02,-.16],.46,.24));
   const tail=Tu(.06,[[.05,1.0,-.16],[.26,1.2,-.26],[.5,1.16,-.36],[.72,.88,-.46],[.82,.62,-.5]],[.235,.19,.15,.1,.05]);
   K(cone,C,{sk:1});K(coatOf(cone,.012,stripes(.135,.06)),'#fff6e6',{cs:.6,nl:1});K(In(.05,Of(cran,.16),Xf(Bx([0,0,0],[1.2,.1,1.2],.05),[0,.46,0],[-.1,0,0])),'#fff6e6');
   p_(hd(tail),C,{sk:1,tag:'@cap1>cap2'});p_(hd(coatOf(tail,.012,REG((x,y)=>{const v=x*1.2+(y-2)*0+y*.25;return(odd(v,.15)?1:-1)*edgeD(v,.15)/1.23}))),'#fff6e6',{tag:'@cap1>cap2',cs:.55,nl:1});p_(hd(Di(Sp([.84,.46,-.5],.17),(x,y,z)=>.02*Math.sin(x*40)*Math.sin(y*40)*Math.sin(z*40),.03)),'#fff6e6',{tag:'@cap2'})}},

 sweep:{flat:1,glove:'#26222f',shoe:'#4a3324',cuff:'#8f6b3f',plain:1,
  bones:{...tailBones('chest',-.24,1.48,-.34),s1:['head',HEAD(0,1.34,-.05)],s2:['head',HEAD(.05,1.34,-.05)],s3:['head',HEAD(-.05,1.34,-.05)]},
  arm:['#26222f','#4a4368',s=>[P(U(.03,Cy([0,0,-.66],[0,0,-.42],.27,.04,.28)),'#8f6b3f',{tag:'fore'}),P(U(0,Sp([.24,.13,-.54],.045)),'#ffc83d',{...GOLD,tag:'fore'}),P(Xf(Bx([0,0,0],[.11,.02,.13],.02),[0,.24,-1],[.03,.2,0]),'#2f6df6',{tag:'fore'})]],
  make(X){const{p_,hd,K,C,cran}=X,c='#4a4368',b='#8f6b3f',g='#ffc83d';
   p_(legs_(X,.045),'#2b2440',{sk:1,tag:'vest'});p_(coat(X,.05,.74,1.64),'#fff6e6',{tag:'vest'});
   p_(Su(.03,coat(X,.07,.8,1.5),D2((x,y)=>Math.abs(x)-.35*Math.max(0,y-1.16))),b,{sk:1,tag:'vest'});p_(U(0,[0,1,2].map(i=>Sp([0,.92+i*.1,.455-.006*i],.035))),g,{...GOLD,tag:'vest',cs:.6});
   p_(Su(.03,U(.05,coat(X,.105,.9,1.62),long(X,.06)),D2((x,y)=>y<1.62?Math.abs(x)-.24:9)),c,{sk:1,tag:'vest'});
   p_(Su(.03,bell(.34,.56,0),Cy([0,.2,-.05],[0,.9,-.02],.49,.03,.38),Bx([0,.3,.75],[2,1,.8],.03),Bx([0,.3,-.6],[.03,.5,.5],.02)),c,{sk:1,tag:'robe'});
   p_(In(.01,Of(coat(X,.105,.9,1.62),.02),Bx([-.4,1.12,.3],[.1,.09,.5],.02)),'#2f6df6',{tag:'vest'});p_(Tu(.01,[[.02,.98,.46],[.14,.9,.45],[.26,1.0,.42]],.014),g,{m:1,tag:'vest',cs:.5,nl:1});
   scarf(X,C);tails(X,C,-.24,1.48,-.4,.095);
   // soot
   p_(hd(In(.008,Of(X.skin,.012),D2((x,y)=>Math.min(Math.hypot((x-.36)/1.4,y+.1)-.05,Math.hypot((x-.42)/1.2,y+.18)-.04,Math.hypot((x+.34)/1.5,y+.22)-.04)))),'#6f5a5c',{tag:'face',cs:.5,nl:1});
   // a chimney for a hat, and somebody left the fire on
   const A=f=>Xf(f,[0,.02,-.04],[-.05,0,.05]),stack=Bx([0,.9,0],[.42,.42,.42],.05);
   const lay=(x,y,z)=>{const r=Math.floor(y/.14),side=Math.abs(x)>Math.abs(z),v=(side?z:x)/.28+(r&1)*.5+50;return{r,c:Math.floor(v),side:side?(x>0?1:2):0,d:Math.max(.016-edgeD(y,.14),.016-edgeD(v,1)*.28,.05-Math.abs(Math.abs(x)-Math.abs(z)))}};
   K(A(stack),'#e7d3c0',{cs:.62});K(A(coatOf(stack,.018,REG((x,y,z)=>lay(x,y,z).d))),'#c2403a',{cs:.5,nl:1});
   K(A(U(.02,Bx([0,1.24,0],[.5,.075,.5],.04),Bx([0,.58,0],[.84,.05,.84],.05),In(.03,Of(cran,.07),Pl([0,-1,0],-.44)))),'#5b5374',{sk:1});K(A(Su(.02,Cy([0,1.28,0],[0,1.52,0],.25,.04,.29),Cy([0,1.34,0],[0,1.7,0],.2,.02,.22))),'#e0793f',{sk:1});K(In(.02,Of(cran,.07),Xf(Bx([0,0,0],[1.2,.05,1.2],.02),[0,.46,0],[-.05,0,.05])),INK);
   [[0,.2],[.05,.17],[-.05,.18]].forEach(([x,r],i)=>p_(hd(U(.05,Sp([x,1.34,-.05],r),Sp([x+r*.7,1.34+r*.3,-.05],r*.62),Sp([x-r*.6,1.34+r*.35,-.02],r*.6))),['#efeaf7','#d9d2e6','#c4bbd6'][i],{tag:'@s'+(i+1),cs:.9,whole:1}))}},

 racer:{suit:1,glove:'#26222f',shoe:'#f4f1ff',plain:1,cuff:'#ffc83d',
  bones:{...tailBones('chest',-.24,1.5,-.34),lamp:['head',HEAD(0,1.14,-.3)]},
  arm:['#26222f',0,s=>[P(Tu(.05,[[0,0,-.44],[0,0,-.85],[0,0,-2]],[.235,.255,.28]),'#f4f1ff',{sk:1,tag:'fore'}),P(coatOf(Tu(.05,[[0,0,-.44],[0,0,-.85],[0,0,-2]],[.235,.255,.28]),.01,REG((x,y,z)=>Math.max(((odd(x,.09)+odd(z,.09))&1?-1:1)*Math.min(edgeD(x,.09),edgeD(z,.09)),Math.abs(x)-.09,-y))),'#1c1230',{tag:'fore',cs:.5,nl:1}),P(To([0,0,-.5],[0,0,1],.22,.07),'#ffc83d',{tag:'fore'})]],
  make(X){const{p_,hd,K,C,W,cran}=X,w='#f4f1ff',o='#ff6a1e';
   const suit_=U(.05,Of(X.torso,.085),long(X,.06),Of(U(0,X.legs),.065));p_(suit_,w,{sk:1,tag:'vest'});
   p_(coatOf(suit_,.012,REG((x,y,z)=>Math.max(checks(.085).d(x,y,z),y-.72,Math.abs(z)-.1,.3-Math.abs(x)))),'#1c1230',{tag:'vest',cs:.5,nl:1});
   p_(In(.02,Of(X.torso,.1),U(0,D2((x,y)=>Math.abs(y-1.02)-.07),DB((x,y)=>Math.abs(y-1.02)-.07))),C,{sk:1,tag:'vest'});p_(In(.01,Of(X.torso,.112),U(0,D2((x,y)=>Math.abs(y-.925)-.045),DB((x,y)=>Math.abs(y-.925)-.045))),w,{tag:'vest',cs:.6});p_(coatOf(X.torso,.124,REG((x,y,z)=>{const u=Math.atan2(x,z)*.5;return Math.max(((odd(u,.09)+odd(y-.88,.045))&1?-1:1)*Math.min(edgeD(u,.09),edgeD(y-.88,.045)),Math.abs(y-.925)-.045)})),'#1c1230',{tag:'vest',cs:.45,nl:1});
   p_(front(X,.105,(x,y)=>Math.hypot(x,y-1.28)-.15),o,{tag:'vest',cs:.7});p_(front(X,.12,(x,y)=>Math.min(Math.max(Math.abs(x-.005)-.028,Math.abs(y-1.28)-.095),Math.max(Math.abs(x)-.06,Math.abs(y-1.19)-.018),Math.max(Math.abs(x+.035)-.03,Math.abs(y-1.34+.5*(x+.035)*-1)-.022))),W,{tag:'vest',cs:.45,nl:1});
   p_(belt(X,.13,.82,.035),INK,{tag:'cape'});p_(Bx([0,.82,.47],[.1,.06,.04],.02),'#c3cbe0',{m:1,tag:'cape',cs:.7});
   both((s,l)=>[p_(U(0,Of(Cp(l.arm[0],near(l.arm[0],l.arm[1],.35),.2,.2),.05)),C,{sk:1,tag:'vest'}),p_(U(.02,band(l.arm[0],l.arm[1],.42,.225,.04)),o,{tag:'vest'}),
    // wheels, for the last few metres
    p_(U(0,[-.14,.34].map(z=>Cy([s*.36+s*.18+(z>0?s*.05:0),.07,z],[s*.36+s*.28+(z>0?s*.05:0),.07,z],.115,.03))),INK,{tag:'shoe',cs:.8}),p_(U(0,[-.14,.34].map(z=>Cy([s*.36+s*.2+(z>0?s*.05:0),.07,z],[s*.36+s*.3+(z>0?s*.05:0),.07,z],.055,.02))),o,{tag:'shoe',cs:.6})]);
   scarf(X,C);tails(X,C,-.24,1.5,-.4,.1);
   const sh=U(.1,Of(cran,.2),El([0,-.28,.1],[.78,.5,.74])),eye=El([0,.02,.95],[.63,.52,.8]),shell=Su(.05,sh,eye,Bx([0,-1.04,0],[1.3,.33,1.3],.05),Of(cran,.1));
   K(shell,w,{sk:1,cl:1});K(coatOf(shell,.012,Bx([0,.8,-.45],[.17,.75,1.05],.03)),C,{cl:1,cs:.6});K(coatOf(shell,.022,Bx([0,.8,-.45],[.045,.75,1.05],.02)),'#1c1230',{cs:.5,nl:1});
   K(Su(.015,In(.012,Of(sh,.018),Of(eye,.05)),eye),'#3a3350',{cs:.65});
   const A=f=>Xf(f,[0,.34,.06],[-.62,0,0]);K(A(In(.04,Su(.02,El([0,0,.1],[1.0,.64,.92]),El([0,0,.1],[.9,.54,.82])),Bx([0,.05,.62],[.98,.2,.86],.1))),'#35d3ff',{cl:1,cs:.65});K(A(U(0,Cp([-.3,.17,.94],[-.16,.0,.985],.03),Cp([-.2,.17,.965],[-.12,.07,.985],.016))),'#ffffff',{e:1,nl:1,cs:.6});K(U(0,[-1,1].map(s=>Cy([s*.88,.32,.04],[s*1.05,.32,.04],.14,.04))),o,{cl:1,cs:.6});
   K(U(.05,Xf(Bx([0,0,0],[.5,.04,.17],.03),[0,1.06,-.5],[.28,0,0]),[-1,1].map(s=>Cp([s*.32,.72,-.42],[s*.34,1.04,-.5],.05))),o,{cl:1});K(U(.03,[-1,1].map(s=>Cp([s*.72,-.42,.37],[s*.31,-.6,.68],.085))),o,{cl:1});
   K(Cy([0,.84,-.3],[0,1.0,-.3],.13,.03),INK);p_(hd(El([0,1.08,-.3],[.12,.12,.12])),'#ff3b3b',{e:1,tag:'@lamp',cs:.6})}},

 robot:{suit:1,glove:'#ff8a1e',shoe:'#ff8a1e',sole:'#4b4668',cuff:'#4b4668',plain:1,
  bones:{ant:['head',HEAD(0,1.0,-.06)],ant2:['ant',HEAD(0,1.28,-.06)],dishL:['head',HEAD(1,.1,-.02)],dishR:['head',HEAD(-1,.1,-.02)],bar1:['chest',[-.13,1.13,.48]],bar2:['chest',[0,1.13,.48]],bar3:['chest',[.13,1.13,.48]],blink:['chest',[.27,.96,.44]]},
  arm:['#ff8a1e','#8fa3c0',s=>[P(U(.02,Array.from({length:7},(_,i)=>To([0,0,-.52-i*.17],[0,0,1],.235,.07))),'#6a7794',{m:1,tag:'fore'}),P(U(.03,Cy([0,0,-.52],[0,0,-.34],.28,.05)),'#2fb7c6',{cl:1,sk:1,tag:'fore'})]],
  make(X){const{p_,hd,K,C,W,cran}=X,t='#2fb7c6',o='#ff8a1e',g='#6a7794',PT={sk:1,cl:.8};
   p_(U(.05,long(X,.025),Of(U(0,X.legs),.025),X.torso),g,{m:1,tag:'vest'});
   both((s,l)=>p_(U(0,[.2,.5,.8].map(t=>band(l.arm[0],l.arm[1],t,.19,.035)),[.2,.45].map(t=>band(l.arm[1],l.arm[2],t,.19,.035)),[.35,.65,.95].map(t=>band(l.leg[0],l.leg[1],t,.2,.035))),'#c3cbe0',{m:1,tag:'vest',cs:.75,nl:1}));
   p_(U(.03,Bx([0,1.18,0],[.5,.37,.41],.1),Bx([0,.76,.01],[.42,.13,.36],.07)),t,{...PT,tag:'cape'});p_(Bx([0,.885,0],[.45,.03,.37],.02),INK,{tag:'cape'});
   p_(Su(.02,Bx([0,1.22,.4],[.28,.17,.05],.05),Bx([0,1.22,.47],[.235,.125,.06],.03)),'#f4f1ff',{tag:'cape',cs:.8});p_(Bx([0,1.22,.405],[.25,.14,.03],.01),'#141033',{tag:'cape'});
   [1,2,3].forEach(i=>p_(Bx([-.13*(2-i),1.215,.447],[.045,.085,.014],.012),['#7cf08a','#ffcb1f','#ff5a7a'][i-1],{e:1,tag:'@bar'+i,cs:.45}));
   p_(Sp([.27,.96,.41],.055),'#ff3b3b',{e:1,tag:'@blink',cs:.5});p_(U(0,Sp([.1,.96,.41],.04),Sp([-.02,.96,.41],.04)),'#ffcb1f',{cl:1,tag:'cape',cs:.6});p_(Bx([-.25,.96,.41],[.1,.025,.02],.01),INK,{tag:'cape',cs:.6,nl:1});
   p_(U(0,both(s=>[.9,1.46].map(y=>Sp([s*.42,y,.39],.035)))),'#c3cbe0',{m:1,tag:'cape',cs:.6,nl:1});
   both((s,l)=>{const k=l.leg[1];p_(U(.03,El([s*.52,1.38,-.02],[.24,.24,.25])),t,{...PT,tag:'pad'});p_(U(.01,To([s*.6,1.3,-.02],[1,-s*.6,0],.2,.03)),o,{tag:'pad'});p_(U(.03,Cy(near(l.arm[1],l.arm[2],.5),near(l.arm[1],l.arm[2],.86),.25,.05)),t,{...PT,tag:'vest'});p_(U(.03,Cy(near(k,l.leg[2],.35),near(k,l.leg[2],.85),.23,.05)),t,{...PT,tag:'vest'})});
   // a box with a good view
   const b=Bx([0,.1,-.02],[.95,.82,.84],.2),hole=Bx([0,.0,.9],[.62,.58,.8],.2);K(Su(.03,Su(.02,b,Bx([0,.06,-.02],[.85,.72,.75],.14)),hole,Bx([0,-1.1,0],[1.4,.42,1.4],.03)),t,PT);K(In(.02,Of(b,.045),Su(.02,Bx([0,0,.9],[.72,.68,.4],.24),Bx([0,0,.9],[.6,.56,.8],.19))),'#f4f1ff',{cl:1});
   K(In(.01,Of(b,.02),Bx([0,.78,0],[1.2,.045,1.2],.02)),o);K(In(.02,Of(b,.02),Bx([0,.12,-1],[.5,.4,.4],.1)),INK);K(U(0,[0,1,2,3].map(i=>Bx([0,.36-i*.16,-.88],[.38,.045,.04],.03))),g,{m:1,nl:1});K(U(0,[-1,1].flatMap(s=>[-1,1].map(q=>Sp([s*.8,.78*q*.55+.1,.78],.05)))),'#c3cbe0',{m:1,nl:1,cs:.7});
   K(U(.03,Cy([0,.86,-.06],[0,1.0,-.06],.17,.04)),o);p_(hd(Tu(.004,Array.from({length:33},(_,i)=>[Math.cos(i*.785)*.085,.98+i*.012,-.06+Math.sin(i*.785)*.085]),.03)),'#c3cbe0',{m:1,tag:'@ant',cs:.5});p_(hd(Sp([0,1.42,-.06],.13)),'#ff3b3b',{e:1,tag:'@ant2',cs:.7});
   for(const[s,n]of[[1,'L'],[-1,'R']]){K(Cy([s*.9,.1,-.02],[s*1.02,.1,-.02],.24,.04),INK);p_(hd(U(.03,Cy([s*1.0,.1,-.02],[s*1.12,.1,-.02],.17,.04),[0,1].map(i=>Xf(Bx([0,0,0],[.04,.25,.05],.03),[s*1.09,.1,-.02],[i*1.57,0,0])))),o,{cl:1,tag:'@dish'+n,cs:.8})}}},

 mech:{suit:1,glove:'#ffb01f',shoe:'#6277a8',sole:'#ffb01f',cuff:'#26222f',plain:1,
  bones:{core:['chest',[0,1.22,.5]],radar:['head',HEAD(0,.98,-.3)],eye:['head',HEAD(.5,.66,.5)],pipe1:['chest',[-.68,1.78,-.56]],pipe2:['chest',[.68,1.78,-.56]]},
  arm:['#ffb01f','#6277a8',s=>[P(U(.03,Bx([0,.02,-.86],[.34,.3,.4],.09)),'#6277a8',{cl:.6,sk:1,tag:'fore'}),P(U(0,Bx([0,.33,-.8],[.17,.05,.3],.03)),'#ffb01f',{cl:.6,tag:'fore'}),P(U(0,[0,1,2].map(i=>Bx([0,.375,-.95+i*.14],[.11,.03,.03],.01))),'#26222f',{tag:'fore',nl:1}),P(U(0,[-1,1].map(i=>Sp([i*.27,.24,-.56],.045))),'#4be1ff',{e:1,tag:'fore'})]],
  make(X){const{p_,hd,K,C,W,cran}=X,a='#6277a8',d='#26222f',y='#ffb01f',PT={sk:1,cl:.6};
   const slant=f=>REG((x,y_,z)=>{const v=f(x,y_,z);return(odd(v,.13)?-1:1)*edgeD(v,.13)*.7});
   p_(U(.05,long(X,.02),Of(U(0,X.legs),.02),X.torso),'#3a3350',{tag:'vest'});
   p_(U(.05,Bx([0,1.24,-.02],[.55,.3,.42],.13),Xf(Bx([0,0,0],[.42,.22,.12],.07),[0,1.34,.36],[-.25,0,0]),Bx([0,.8,0],[.42,.13,.37],.07)),a,{...PT,tag:'cape'});
   p_(U(.02,Xf(Bx([0,0,0],[.13,.2,.05],.03),[-.33,1.32,.47],[-.25,-.15,.1]),Xf(Bx([0,0,0],[.13,.2,.05],.03),[.33,1.32,.47],[-.25,.15,-.1]),Bx([0,.79,.36],[.15,.14,.06],.04)),C,{cl:.6,sk:1,tag:'cape'});p_(Bx([0,.96,0],[.47,.065,.4],.02),y,{tag:'cape'});p_(coatOf(Bx([0,.96,0],[.47,.065,.4],.02),.01,slant((x,y_,z)=>x+y_+z)),d,{tag:'cape',cs:.55,nl:1});
   p_(U(0,To([0,1.22,.45],[0,0,1],.17,.05)),d,{cl:1,tag:'cape'});p_(El([0,1.22,.45],[.15,.15,.08]),'#4be1ff',{e:1,tag:'cape',cs:.7});p_(In(.01,El([0,1.22,.48],[.115,.115,.075]),mk((x,y_,z)=>Math.min(Math.abs(x),Math.abs((x+1.73*(y_-1.22))/2),Math.abs((x-1.73*(y_-1.22))/2))-.022,[-9,-9,-9,9,9,9])),'#ffffff',{e:1,tag:'@core',cs:.45});
   both((s,l)=>{const e=l.arm[1],k=l.leg[1],Q_=near(l.arm[1],l.arm[2],.5);
    p_(Xf(U(.03,Bx([0,0,0],[.33,.25,.38],.11)),[s*.76,1.6,-.02],[0,0,-s*.3]),a,{...PT,tag:'pad'});const lip=Xf(Bx([0,.0,0],[.35,.06,.4],.03),[s*.73,1.47,-.02],[0,0,-s*.3]);p_(lip,y,{tag:'pad'});p_(coatOf(lip,.01,slant((x,y_,z)=>z)),d,{tag:'pad',cs:.55,nl:1});
    p_(U(0,[0,1].map(i=>Cp([s*(.66+i*.19),1.62-i*.04,.31],[s*(.66+i*.19),1.62-i*.04,.43],.075,.025))),'#e3264a',{cl:.6,tag:'pad',cs:.6});
    const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),V(...dir(e,l.arm[2])).normalize());p_(Xf(U(.03,Bx([0,0,0],[.25,.25,.2],.07)),Q_,q),a,{...PT,tag:'vest'});p_(Xf(Bx([0,.0,0],[.27,.27,.05],.04),near(e,l.arm[2],.3),q),y,{tag:'vest'});p_(Sp(e,.185),d,{cl:1,tag:'vest'});
    p_(U(.04,Bx([k[0]+s*.02,.36,.05],[.21,.17,.22],.07),El([k[0],k[1]+.02,k[2]+.1],[.17,.14,.13])),a,{...PT,tag:'shin'});p_(Bx([k[0]+s*.02,.4,.26],[.1,.1,.04],.03),y,{tag:'shin'})});
   // half helmet, half cockpit
   const b=U(.12,Of(cran,.16),Bx([0,.1,-.14],[.88,.62,.62],.2)),hole=Bx([0,-.02,.95],[.58,.52,.8],.16);K(Su(.03,b,hole,Of(cran,.08),Bx([0,-1.05,0],[1.4,.38,1.4],.03)),a,PT);K(U(.03,Xf(Bx([0,0,0],[.66,.085,.2],.05),[0,.58,.64],[.16,0,0]),[-1,1].map(s=>Xf(Bx([0,0,0],[.075,.4,.16],.05),[s*.67,.06,.52],[0,0,s*.06]))),y,{cl:.6,sk:1});
   K(U(.03,Cp([-.5,-.52,.5],[-.24,-.62,.72],.07),Cp([.5,-.52,.5],[.24,-.62,.72],.07),Cp([-.24,-.62,.72],[.24,-.62,.72],.07)),d,{cl:.6});K(U(.03,[-1,1].map(s=>Xf(Bx([0,0,0],[.045,.34,.16],.03),[s*.92,.66,-.14],[-.5,0,-s*.24]))),y,{cl:.6,sk:1});K(In(.02,Of(b,.035),Bx([0,.9,-.1],[.15,.5,1.2],.04),Pl([0,-1,0],-.3)),C,{sk:1,cl:.6});K(In(.02,Of(b,.02),Bx([0,.02,-1],[.5,.3,.5],.08)),d);K(U(0,[0,1,2].map(i=>Bx([0,.2-i*.17,-.8],[.38,.05,.06],.03))),y,{cl:.6});
   K(Cy([-.5,.66,.44],[-.5,.66,.64],.1,.03),d);K(U(0,El([-.5,.66,.64],[.075,.075,.04])),'#ff3b3b',{e:1,cs:.6});K(Cy([.5,.66,.44],[.5,.66,.64],.12,.03),d);p_(hd(El([.5,.66,.64],[.095,.095,.05])),'#ff3b3b',{e:1,tag:'@eye',cs:.6});
   p_(hd(Cp([0,.8,-.3],[0,1.0,-.3],.05)),d,{tag:'hood'});p_(hd(U(.02,Su(.02,Xf(El([0,0,0],[.33,.27,.13]),[0,1.18,-.27],[-.3,0,0]),Xf(El([0,0,0],[.27,.21,.13]),[0,1.2,-.17],[-.3,0,0])),Cp([0,.98,-.3],[0,1.1,-.3],.06),Cp([0,1.16,-.22],[0,1.2,-.02],.035),Sp([0,1.2,-.01],.065))),y,{cl:.6,tag:'@radar',cs:.5});
   for(const s of[-1,1])p_(Su(.02,U(.03,Tu(.05,[[s*.5,1.2,-.36],[s*.66,1.4,-.54],[s*.68,1.76,-.56]],.1),To([s*.68,1.76,-.56],[0,1,0],.1,.035)),Cy([s*.68,1.72,-.56],[s*.68,1.95,-.56],.07,.01)),'#9aa6c6',{m:1,tag:'cape'});
   [-1,1].forEach((s,i)=>p_(U(.03,Sp([s*.68,1.8,-.56],.09),Sp([s*.75,1.85,-.56],.065)),'#d9d2e6',{tag:'@pipe'+(i+1),cs:.8}))}},
};
return{WHO,CLOTHES}})();
