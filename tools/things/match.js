// What one sees in any match: the crate's parachute, what bites in the water, the things one arrives with, the duel lamps and the pickup plates
const PI=Math.PI,{sin,cos,atan2,hypot,abs,min,max}=Math,two=f=>[-1,1].map(f),lie=[-PI/2,0,0];
const PINKY='#ff4f93',MILK='#fff0cf',GOLD='#ffb91f',RED='#e23a4b',MAW='#8c1c38',TONGUE='#ff7aa8',TOOTH='#fff8e0',ROPE='#6a4a8a',IRON='#4a3d6e';
const eyes=(c,x,r,look=[0,0])=>[P(U(0,two(s=>El([c[0]+s*x,c[1],c[2]],[r,r*1.1,r*.65]))),'#fffaf0',{cl:1,cs:.6}),P(U(0,two(s=>El([c[0]+s*x+look[0],c[1]+look[1],c[2]+r*.6],[r*.45,r*.52,r*.25]))),INK,{cs:.5,nl:1})];
const banana=(R,r,from=-2.75,to=-.4,n=8)=>{const p=[],q=[];for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;p.push([cos(a)*R,sin(a)*R+R*.75,0]);q.push(r*(.35+.65*sin(PI*min(.93,max(.07,i/n)))**.7))}return{f:Tu(.02,p,q),a:p[0],b:p[n]}};
// where a line first meets the surface
const onto=(f,from,to,off=0)=>{const d=to.map((v,i)=>v-from[i]),L=hypot(...d);let t=L;for(;t>0;t-=.015){if(f.d(...from.map((v,j)=>v+d[j]/L*t))<=off)break}return from.map((v,j)=>v+d[j]/L*t)};
// ---------- the canopy: eight puffed gores over sagging ropes. Built as a sheet, so that every seam is clean
// at(u, v): u round the canopy (1 = one gore), v from the top down to the scalloped rim. out: how far off the cloth
const chuteAt=(u,v,out=0)=>{const w=u-Math.floor(u),bow=sin(PI*w),a=u*PI/4,low=Math.asin((.17+.26*bow)/1.4),f=PI/2+(low-PI/2)*v,k=(1+.09*bow*min(1,v*1.6))*(1+out);return[cos(a)*cos(f)*1.8*k,1.45+sin(f)*1.4*(1+.03*bow*v*(1-v)*4)*(1+out),sin(a)*cos(f)*1.8*k]};
// a piece of cloth as a mesh: f(s, t) over 0..1, flip turns it inside out
const sheet=(f,n,m,flip)=>()=>{const pos=[],N=[],idx=[],e=.002;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const s=i/n,t=j/m,p=f(s,t),S=min(1-e,max(e,s)),T=min(1-e,max(e,t)),a=f(S+e,T),b=f(S-e,T),c=f(S,T+e),d=f(S,T-e),x=[0,1,2].map(k=>a[k]-b[k]),y=[0,1,2].map(k=>c[k]-d[k]);let q=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];const l=hypot(...q)||1;q=q.map(v=>v/l*(flip?-1:1));pos.push(...p);N.push(...q)}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;flip?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c)}return{pos:new Float32Array(pos),N:new Float32Array(N),idx}};
const cloth=(c,list,o={})=>list.map(geo=>P(mk(()=>9,[-1.9,0,-1.9,1.9,2.9,1.9]),c,{cl:.35,...o,geo}));

// ---------- shark and crocodile: the hinge of each jaw
const cutUnder=(z,h,slope)=>In(0,Pl([0,0,-1],-z),Pl([0,1,-slope],h-slope*z));
const THINGS={
 chute:[()=>{
  const gore=(g,flip,out)=>sheet((s,t)=>chuteAt(g+s,.04+t*.96,out),6,7,flip),rim=g=>sheet((s,t)=>chuteAt(g+s,1,-t*.05),6,1,false);
  const half=odd=>[0,1,2,3,4,5,6,7].filter(g=>g%2==odd);
  // a square of another cloth with a banana on it, and a hole that was never mended
  const pu=1.5,pv=.62,P_=(x,y,out=.03)=>chuteAt(pu+x,pv+y,out);
  const patch=sheet((s,t)=>P_((s-.5)*.66,(t-.5)*.36),6,5,false);
  const stitch=[];for(let i=-2;i<=2;i++){for(const y of[-.18,.18])stitch.push(Cp(P_(i*.13,y-.04,.04),P_(i*.13,y+.04,.04),.028));stitch.push(...[-.33,.33].map(x=>Cp(P_(x-.07,i*.075,.04),P_(x+.07,i*.075,.04),.028)))}
  const ban=[-2.6,-2.15,-1.7,-1.25,-.75].map(a=>P_(-cos(a)*.24,-.1-sin(a)*.2,.075));
  const jag=[1,.55,.9,.6,1.1,.5,.85,.65,.95],tear=sheet((s,t)=>{const a=s*2*PI,k=t*jag[Math.round(s*9)%9];return chuteAt(2.5+cos(a)*.27*k,.6+sin(a)*.17*k,.018-.002*t)},9,1,true);
  const ropes=ring(8,a=>Tu(.02,[chuteAt(a*4/PI,1,-.03),[cos(a)*1.4,1.02,sin(a)*1.4],[cos(a)*.74,.47,sin(a)*.74],[0,.1,0]],.04));
  return[
   ...cloth(PINKY,half(0).flatMap(g=>[gore(g),rim(g)])),...cloth(MILK,half(1).flatMap(g=>[gore(g),rim(g)])),
   ...cloth('#b8306a',half(0).map(g=>gore(g,true,-.05))),...cloth('#d8c09a',half(1).map(g=>gore(g,true,-.05))),
   ...cloth('#35c9b0',[patch],{nl:1}),...cloth('#2a1540',[tear],{nl:1,cl:0}),
   P(U(0,stitch),INK,{nl:1,cs:.55}),
   P(Tu(.02,ban,[.05,.085,.1,.085,.04]),'#ffd21f',{cl:.5,cs:.7}),P(U(0,Sp(ban[0],.06),Sp(ban[4],.06)),'#6a4320',{cs:.6}),
   P(U(.05,Cy([0,2.8,0],[0,2.94,0],.24,.05,.17),Tu(.03,[[0,2.92,0],[.04,3.07,0],[.14,3.12,0]],[.09,.065,.06])),'#c98a1a',{cl:.4}),
   P(U(0,ropes),ROPE,{cs:.6}),
   P(U(.03,To([0,.06,0],[0,0,1],.14,.055),Sp([0,.2,0],.1)),GOLD,{m:1,cl:.7,cs:.7}),
  ]},3600,{cell:.034}],

 // nose to +z, the jaw apart at [0,-.05,.55]
 shark:[()=>{
  const B0=U(.4,El([0,.15,.05],[.9,.85,1.55]),El([0,.34,1.05],[.72,.56,.98]),Tu(.25,[[0,.15,-.8],[0,.18,-1.7],[0,.28,-2.3]],[.55,.26,.16]));
  const B=Su(.07,B0,cutUnder(.55,-.05,.12));
  const blade=(p,h,r)=>Xf(Poly(p,h,r),[0,0,0],[0,PI/2,0]);
  const tail=blade([[2.1,.48],[2.45,1.1],[3.02,1.55],[2.8,.85],[2.58,.3],[2.85,-.45],[2.4,-.15],[2.1,.08]],.08,.06);
  const fin=blade([[-.45,.75],[.05,1.5],[.5,1.82],[.82,1.86],[.62,1.5],[.65,1.15],[.8,.85]],.11,.08);
  const flap=s=>Xf(El([0,0,0],[.75,.09,.34]),[s*1.08,-.28,.02],[0,s*.55,-s*.42]);
  const back=U(.14,B,fin,tail,two(flap));
  const lineY=z=>-.05+.12*(z-.55);
  const palate=In(.01,Of(B0,-.09),Pl([0,0,-1],-.66),Pl([0,1,-.12],lineY(0)+.05),Pl([0,-1,.12],-lineY(0)+.06));
  const lip=a=>{const o=[0,0,.95];o[1]=lineY(.95);const p=onto(B0,o,[sin(a)*2,lineY(.95+cos(a)*.9),.95+cos(a)*2],-.08);return p};
  const teeth=[-1.5,-1.12,-.75,-.4,-.1,.22,.55,.9,1.2,1.55].map((a,i)=>{const p=lip(a),l=.2+.13*abs(sin(i*2.7));return Cp([p[0],p[1]+.08,p[2]],[p[0]*1.03+.05*sin(i*5),p[1]-l,p[2]+.03*cos(i*3)],.085,.012)});
  const brow=s=>{const a=onto(B0,[0,.55,.9],[s*.9,.95,2.3],0),b=onto(B0,[0,.55,.6],[s*2,.9,1.5],0);return Tu(.03,[[a[0]*.9,a[1]+.02,a[2]+.04],[b[0]*1.02,b[1]+.16,b[2]]],[.06,.11])};
  const eye=s=>onto(B0,[0,.5,.8],[s*1.4,.75,2],-.035);
  const gill=[0,1,2].flatMap(i=>two(s=>Tu(.01,[.62,.3,-.02,-.3].map((y,k)=>onto(B0,[0,y,.25-i*.27],[s*2,y,.25-i*.27-[.06,.02,.01,.1][k]],.002)),.033)));
  const plaster=(r,w)=>In(.008,Of(fin,.04),Xf(Bx([0,0,0],[.3,w,.27],.08),[.0,1.36,-.25],[r,0,0]));
  return[
   P(back,'#4f8fc4',{cl:.5}),
   P(In(.02,Of(B,.022),Pl([0,1,-.05],-.14),Pl([0,0,1],1.05)),'#eef4ff',{cl:.4}),
   P(palate,MAW,{cl:.3}),
   P(U(0,teeth),TOOTH,{cl:.6,cs:.6}),
   P(U(0,two(s=>Sp(eye(s),.14))),'#fffaf0',{cl:1,cs:.55}),
   P(U(0,two(s=>{const p=eye(s);return Sp([p[0]+s*.055,p[1]-.02,p[2]+.11],.06)})),INK,{cs:.5,nl:1}),
   P(U(0,two(brow)),'#2f5f8f',{cl:.4,cs:.7}),
   P(U(0,gill),'#25466e',{nl:1,cs:.55}),
   P(U(0,two(s=>Sp([s*.17,.55,onto(B0,[s*.17,.55,0],[s*.17,.55,3])[2]],.05))),INK,{nl:1,cs:.6}),
   P(plaster(.55,.13),'#eab18a',{cl:.2,cs:.7}),P(plaster(-.75,.12),'#f3c8a4',{cl:.2,cs:.7}),
  ]},3000,{cell:.032}],
 shark_jaw:[()=>{
  const J=Su(.05,El([0,.04,.8],[.76,.56,1.1]),Pl([0,-1,0],-0.0),El([0,.1,.86],[.57,.36,.9]));
  const rim=a=>[sin(a)*.66,0,.8+cos(a)*.96];
  const teeth=[-1.75,-1.32,-.95,-.58,-.22,.18,.52,.9,1.3,1.72].map((a,i)=>{const p=rim(a),l=[.2,.3,.24,.46,.22,.26,.5,.22,.32,.2][i];return Cp([p[0],-.08,p[2]],[p[0]*1.08+.04*sin(i*4),l,p[2]+(p[2]-.8)*.06],.095,.012)});
  return[
   P(J,'#eef4ff',{cl:.4}),
   P(In(.02,Of(J,.022),Pl([0,1,0],-.36)),'#4f8fc4',{cl:.5}),
   P(In(.01,El([0,.1,.86],[.62,.4,.95]),Pl([0,1,0],-.09)),MAW,{cl:.3}),
   P(U(.1,El([0,-.14,.75],[.3,.12,.55]),El([0,-.08,1.15],[.2,.1,.28])),TONGUE,{cl:.8}),
   P(U(0,teeth),TOOTH,{cl:.6,cs:.6}),
  ]},1100,{cell:.028}],

 // the jaw apart at [0,.02,.5]
 croc:[()=>{
  const B0=U(.3,El([0,.02,-.5],[.86,.6,1.3]),El([0,.16,.55],[.66,.48,.75]),El([0,.17,1.75],[.43,.25,1.15]),El([0,.22,2.72],[.4,.27,.34]),
   two(s=>El([s*.34,.58,.8],[.27,.27,.3])),Tu(.25,[[0,.02,-1.4],[0,-.02,-2.3],[.26,0,-2.95],[.55,.08,-3.4]],[.55,.34,.18,.05]));
  const B=Su(.05,B0,cutUnder(.5,.04,0));
  const leg=(s,z)=>U(.1,Tu(.12,[[s*.6,-.12,z],[s*1.08,-.3,z-.12],[s*1.2,-.72,z+.1]],[.26,.19,.13]),El([s*1.22,-.74,z+.2],[.22,.11,.28]));
  const legs=[[-1,.15],[1,.15],[-1,-1.25],[1,-1.25]];
  const knobs=[[.2,1.35],[-.22,1.62],[.18,1.95],[-.16,2.25],[0,1.5],[.3,-.1],[-.5,-.3],[.55,-.8],[-.55,-1.0]].map(([x,z],i)=>Sp(onto(B0,[x,0,z],[x,2,z],-.04),.085+.02*sin(i*3)));
  const scutes=[];[.25,-.2,-.65,-1.1,-1.55,-2.0,-2.45,-2.88].forEach((z,i)=>{const k=1-i*.085,x=z<-2.4?(-2.4-z)*.5:0;for(const s of i>4?[0]:[-1,1]){const p=onto(B0,[x+s*.25*k,0,z],[x+s*.25*k,2,z],-.04);scutes.push(Cp(p,[p[0]+s*.04,p[1]+.3*k+.04,p[2]-.13],.17*k+.03,.035))}});
  const teeth=[1.05,1.38,1.72,2.08,2.4,2.72].flatMap((z,i)=>two(s=>{if(s==1&&i==4)return null;const p=onto(B0,[0,.1,z],[s*1.2,.07,z],-.06),l=.17+.08*abs(sin(i*2.3+s));return Cp([p[0],.12,z],[p[0]*1.07,.05-l,z+.02],.068,.01)}).filter(Boolean));
  const fang=two(s=>Cp([s*.13,.12,2.97],[s*.15,-.17,3.04],.065,.012));
  const gold=onto(B0,[0,.1,2.4],[1.2,.07,2.4],-.04);
  const eye=s=>El([s*.37,.69,1.0],[.25,.25,.21]);
  return[
   P(U(.07,B,knobs,legs.map(([s,z])=>leg(s,z))),'#5aa744',{cl:.3}),
   P(In(.02,Of(B,.02),Pl([0,1,0],-.2),Pl([0,0,1],.5)),'#e2d57a',{cl:.3}),
   P(In(.01,Of(B0,-.08),Pl([0,0,-1],-.65),Pl([0,1,0],.09),Pl([0,-1,0],.01)),MAW),
   P(U(.02,scutes),'#2f7a38',{cl:.3,cs:.7}),
   P(U(0,teeth,fang),TOOTH,{cl:.6,cs:.55}),
   P(Cp([gold[0],.14,2.4],[gold[0]*1.1,-.3,2.44],.1,.02),'#ffc21f',{m:1,cl:1,cs:.55}),
   // heavy lids: he has seen it all
   P(U(0,two(eye)),'#ffe04a',{cl:1,cs:.7}),
   P(U(0,two(s=>El([s*.38,.665,1.205],[.055,.15,.035]))),INK,{cs:.5,nl:1}),
   P(U(0,two(s=>In(.015,Of(eye(s),.04),Pl([s*-.16,-1,-.14],-(.75+.14))))),'#3f8a36',{cl:.4,cs:.6}),
   P(Tu(.03,[[.14,.94,1.1],[.38,1.06,1.08],[.6,.94,.94]],[.05,.07,.04]),'#2f7a38',{cs:.7}),P(Tu(.03,[[-.14,.9,1.12],[-.38,.95,1.1],[-.6,.86,.96]],[.05,.07,.04]),'#2f7a38',{cs:.7}),
   P(U(0,two(s=>El([s*.15,.47,2.82],[.11,.09,.12]))),'#5aa744',{cs:.7}),P(U(0,two(s=>El([s*.16,.54,2.86],[.05,.035,.06]))),INK,{cs:.5,nl:1}),
   P(U(0,legs.flatMap(([s,z])=>[-1,0,1].map(i=>Cp([s*1.22+i*.13,-.76,z+.4],[s*1.22+i*.17,-.8,z+.6],.065,.015)))),TOOTH,{cl:.5,cs:.7}),
  ]},3600,{cell:.034}],
 croc_jaw:[()=>{
  const J=Su(.04,U(.2,El([0,0,.35],[.6,.4,.6]),El([0,0,1.3],[.43,.29,1.12])),Pl([0,-1,0],0),El([0,.06,1.3],[.3,.19,1.0]));
  const teeth=[.55,.9,1.25,1.6,1.95,2.2].flatMap((z,i)=>two(s=>{const p=onto(J,[0,-.07,z],[s*1.2,-.07,z],-.05),l=.15+.12*abs(sin(i*1.9+s*2));return Cp([p[0],-.08,z],[p[0]*1.08,l,z+.02],.062,.01)}));
  return[
   P(J,'#5aa744',{cl:.3}),
   P(In(.02,Of(J,.02),Pl([0,1,0],-.15)),'#e2d57a',{cl:.3}),
   P(In(.01,El([0,.06,1.3],[.34,.23,1.05]),Pl([0,1,0],-.07)),MAW,{cl:.3}),
   P(El([0,-.11,1.0],[.17,.07,.7]),TONGUE,{cl:.8}),
   P(U(0,teeth),TOOTH,{cl:.6,cs:.55}),
  ]},1100,{cell:.027}],

 // ---------- the door: a fat crooked frame with a star on a spring
 door:[()=>{
  const F=U(.14,two(s=>Tu(.1,[[s*1.06,.1,0],[s*1.16,1.2,0],[s*1.05,2.4,0],[s*1.07,3.4,0]],[.22,.2,.2,.23])),Tu(.1,[[-1.07,3.4,0],[-.45,3.6,0],[.3,3.68,0],[1.07,3.4,0]],[.23,.22,.24,.23]));
  const R=Su(.04,F,Bx([0,1.6,0],[.84,1.64,1],.1));
  const S=ring(10,(a,i)=>[sin(a)*(i%2?.15:.34),cos(a)*(i%2?.15:.34)]),star=f=>Xf(f,[.3,4.2,.04],[0,0,-.42]);
  return[
   P(R,'#8a45f0',{cl:.4}),
   P(U(.04,two(s=>Bx([s*1.08,.18,0],[.27,.18,.3],.09)),Sp([-1.07,3.44,0],.29),Sp([1.07,3.44,0],.29)),'#5a2fb0',{cl:.5}),
   P(U(0,two(s=>[.9,1.75,2.6].map(y=>Sp(onto(R,[s*1.1,y,0],[s*1.1,y,1],-.02),.07)))),GOLD,{m:1,cl:.8,cs:.6}),
   P(Bx([0,.05,0],[1.2,.05,.38],.04),'#4d3a86',{cl:.3}),
   P(U(0,[0,1,2,3,4,5].map(i=>Cp([sin(i*PI/1.5)*.09,3.84+i*.045,.04],[sin((i+1)*PI/1.5)*.09+.02,3.885+i*.045,.04],.035))),'#aeb6d0',{m:1,cs:.6}),
   P(star(Poly(S,.09,.05)),'#ffd21f',{cl:.7}),
   P(U(0,two(s=>star(El([s*.075,.02,.095],[.035,.06,.025])))),INK,{cs:.5,nl:1}),
   P(star(Tu(.01,[[-.08,-.085,.095],[0,-.12,.1],[.09,-.08,.095]],.022)),INK,{cs:.5,nl:1}),
  ]},1500,{cell:.032}],
 // hinge at the origin, the leaf reaches along +x
 door_leaf:[()=>{
  const B=Su(.025,U(.08,Bx([.82,1.56,0],[.8,1.54,.08],.06),El([.82,1.65,0],[.72,1.3,.12])),[.43,.82,1.21].map(x=>two(s=>Bx([x,1.56,s*.14],[.016,1.6,.08],.006))));
  const head=[.82,1.72,.17],on=(x,y,z)=>[head[0]+x,head[1]+y,head[2]+z];
  return[
   P(B,'#ff8a1e',{cl:.35}),
   P(U(0,[.52,2.92].map(y=>[In(.01,Of(B,.035),Bx([.6,y,0],[.62,.1,.5],.03)),Cy([.02,y-.15,0],[.02,y+.15,0],.09,.02)])),IRON,{m:1,cl:.5}),
   P(U(0,[.52,2.92].map(y=>[.25,.62,.98].map(x=>Sp([x,y,.16],.05)))),'#d7def2',{m:1,cs:.6}),
   // the peephole looks out
   P(Su(.02,Cy([.82,2.42,0],[.82,2.42,.18],.27,.05),Sp([.82,2.42,.24],.19)),GOLD,{m:1,cl:.8}),
   P(Sp([.82,2.42,.08],.18),'#fffaf0',{cl:1,cs:.7}),P(El([.86,2.4,.245],[.075,.09,.045]),INK,{cs:.5,nl:1}),
   P(Sp([.885,2.44,.285],.024),'#ffffff',{e:1,cs:.4}),
   // a brass monke that bites its own knocker
   P(U(.06,El(head,[.27,.26,.14]),two(s=>Sp(on(s*.31,.07,-.03),.14)),El(on(0,-.09,.07),[.18,.13,.11])),'#b87414',{m:1,cl:.8,cs:.7}),P(In(.01,Of(U(.06,El(head,[.27,.26,.14]),El(on(0,-.09,.07),[.18,.13,.11])),.012),U(.04,El(on(0,-.1,.1),[.17,.11,.2]),two(s=>El(on(s*.09,.07,.1),[.1,.11,.2])))),'#ffd66a',{cl:.8,cs:.55,nl:1}),
   P(U(0,two(s=>El(on(s*.09,.08,.125),[.055,.06,.035])),two(s=>Sp(on(s*.035,-.04,.185),.022))),INK,{cs:.45,nl:1}),
   P(U(0,two(s=>Cp(on(s*.17,.18,.11),on(s*.03,.13,.15),.032))),'#8a5a12',{cs:.6}),
   P(To(on(0,-.34,.17),[0,0,1],.2,.045),'#ffd04a',{m:1,cl:1,cs:.6}),
   P(U(.02,two(s=>U(.02,Sp([1.36,1.4,s*.2],.11),Cy([1.36,1.4,0],[1.36,1.4,s*.16],.05,.01)))),GOLD,{m:1,cl:.9,cs:.7}),
   P(To([.82,2.42,-.13],[0,0,1],.16,.04),GOLD,{m:1,cs:.7}),
  ]},1500,{cell:.022}],

 // ---------- the crate: one wall of four, standing on its lower edge, and the lid
 wall:[()=>{
  const planks=[.38,1.12,1.87,2.62].map((y,i)=>Xf(Bx([0,0,0],[.98,.355,.08],.06),[0,y,0],[0,0,[.006,-.008,.005,-.006][i]]));
  const dents=U(0,Sp([1.04,3.02,.1],.22),Sp([-1.02,0,.14],.18),Sp([.35,2.97,.12],.1));
  const W=Su(.03,U(0,planks),dents),bat=Su(.03,U(.02,two(x=>Bx([x*.84,1.5,.04],[.13,1.47,.1],.05))),dents);
  const at=(x,y,rx,ry)=>El([x,y,.1],[rx,ry,.3]);
  const skull=Su(.02,U(.08,at(0,1.86,.43,.38),at(0,1.53,.27,.19),two(s=>at(s*.45,1.9,.15,.16))),two(s=>at(s*.17,1.84,.12,.14)),at(0,1.61,.07,.06),[-.12,0,.12].map(x=>Bx([x,1.42,.1],[.022,.09,.4],.01)),two(s=>at(s*.46,1.9,.06,.07)));
  const arrow=U(0,Xf(Poly([[-.14,.42],[.14,.42],[.14,0],[.36,0],[0,-.36],[-.36,0],[-.14,0]],.3,.02),[0,.82,.1]),Bx([0,.33,.1],[.42,.055,.3],.01));
  return[
   P(W,'#d8943f',{cl:.15}),
   P(bat,'#9a5c24',{cl:.2}),
   P(In(0,Of(W,.035),skull),'#3a2748',{nl:1,cs:.45}),
   P(In(0,Of(W,.035),arrow),'#c0303f',{nl:1,cs:.45}),
   P(U(0,two(x=>[.17,2.83].map(y=>In(.01,Of(bat,.035),Bx([x*.84,y,0],[.2,.16,.5],.03))))),IRON,{m:1,cl:.4,cs:.8}),
   P(U(0,two(x=>[.17,2.83].map(y=>Sp([x*.84,y,.18],.062)))),'#d7def2',{m:1,cs:.6}),
  ]},1100,{cell:.026}],
 lid:[()=>{
  const planks=[-.85,-.28,.28,.85].map((z,i)=>Xf(Bx([0,0,0],[1.15,.085,.275],.06),[0,0,z],[0,[.008,-.006,.007,-.01][i],0]));
  const W=Su(.03,U(0,planks),Sp([1.2,.05,1.15],.25),Sp([-1.17,.08,-.7],.14)),bat=U(0,two(x=>Bx([x*.8,.09,0],[.14,.07,1.15],.04)));
  return[
   P(W,'#d8943f',{cl:.15}),P(bat,'#9a5c24',{cl:.2}),
   P(U(0,two(x=>two(z=>Sp([x*.8,.17,z*.95],.065)))),'#d7def2',{m:1,cs:.6}),
   P(Tu(.02,[[-.34,.08,0],[-.22,.33,.03],[.04,.38,-.02],[.24,.3,0],[.34,.08,0]],.06),'#e8d3a0',{cs:.8}),
   P(U(0,two(x=>To([x*.34,.1,0],[0,1,0],.08,.035))),IRON,{m:1,cs:.6}),
  ]},550,{cell:.027}],
 // screwed under the keys of the piano that falls on the spot
 nameplate:[()=>{const b=banana(.24,.07);return[
   P(Su(.02,Bx([0,0,0],[.46,.22,.04],.04),two(x=>Sp([x*.48,.23,0],.09)),two(x=>Sp([x*.48,-.23,0],.09))),'#ffc21f',{m:1,cl:1}),
   P(Xf(b.f,[0,-.08,.055]),'#fff0a0',{cl:.8,cs:.6}),
   P(U(0,two(x=>Sp([x*.34,0,.04],.045))),'#8a5a12',{cs:.6}),
  ]},300,{cell:.012}],

 // ---------- a fairground post that bends over its own lamp, which is a banana with worries
 lamp:[()=>{
  const post=Tu(.08,[[0,.2,-.25],[0,1.3,-.28],[.05,2.4,-.42],[0,3.3,-.46],[0,4.0,-.35],[0,4.32,-.05],[0,4.3,.22],[0,4.08,.3]],[.16,.135,.125,.115,.11,.1,.085,.07]);
  const rings=U(0,[[0,.62,-.255],[0,1.12,-.27],[.01,1.62,-.32],[.035,2.12,-.39],[.035,2.65,-.43],[0,3.72,-.4]].map(c=>Cy([c[0],c[1]-.11,c[2]+.012],[c[0],c[1]+.11,c[2]-.012],.172-c[1]*.012,.035)));
  const b=banana(.34,.15,-2.7,-.45),hang=f=>Xf(f,[0,3.55,.3],[0,0,-1.25]);
  return[
   P(post,PINKY,{cl:.5}),P(rings,MILK,{cl:.5}),
   P(U(.06,Cy([0,0,-.25],[0,.18,-.25],.42,.07,.34),El([0,.3,-.25],[.24,.2,.24]),To([0,3.32,-.46],[0,1,0],.13,.06)),IRON,{m:1,cl:.4}),
   P(U(.04,Cy([0,3.98,.3],[0,4.1,.3],.22,.05,.08),Cy([0,3.1,.3],[0,3.18,.3],.2,.03),Sp([0,3.04,.3],.07)),IRON,{m:1,cl:.6,cs:.8}),
   P(U(.02,ring(4,a=>Tu(.02,[[cos(a+.79)*.13,4.02,.3+sin(a+.79)*.13],[cos(a+.79)*.36,3.76,.3+sin(a+.79)*.36],[cos(a+.79)*.38,3.44,.3+sin(a+.79)*.38],[cos(a+.79)*.16,3.14,.3+sin(a+.79)*.16]],.032))),GOLD,{m:1,cl:.7,cs:.6}),
   P(Xf(Tu(.02,[[-.04,.27,0],[-.16,.06,0],[-.14,-.17,0],[.0,-.31,0],[.13,-.36,0]],[.05,.13,.16,.12,.045]),[0,3.57,.3]),'#ffe23d',{e:1,cs:.7}),
   P(U(0,Sp([-.04,3.84,.3],.055),Sp([.13,3.21,.3],.05)),'#8a5a12',{cs:.6}),
   P(U(0,El([-.16,3.58,.46],[.045,.06,.025]),El([-.06,3.61,.46],[.045,.06,.025]),Tu(.01,[[-.16,3.44,.45],[-.1,3.47,.46],[-.03,3.43,.45]],.022)),INK,{cs:.45,nl:1}),
  ]},1600,{cell:.022}],

 // ---------- what a pickup floats over. All pale: the pickup gives it its colour
 plate:[()=>{
  const B=Su(.04,U(.04,Cy([0,0,0],[0,.08,0],.82,.03),Cy([0,.06,0],[0,.19,0],.72,.05,.66)),El([0,.27,0],[.52,.13,.52]));
  return[
   P(B,'#d9d5e8',{cl:.5,sk:1}),
   P(To([0,.185,0],[0,1,0],.57,.035),'#ffffff',{cl:.9,sk:1}),
   P(U(0,ring(8,a=>Sp([cos(a)*.76,.09,sin(a)*.76],.075))),'#8f8aac',{m:1,cs:.45}),
  ]},620,{cell:.022}],
};
