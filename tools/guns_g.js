// Weapon pack g: airstrike flare and its banana plane, meteor stone, chain bomb, nuke launcher. Same toolbox as parts.js.
const PACK=(()=>{
 const{cos,sin,PI,atan2}=Math;
 const RED='#e3271c',GLOSS={r:.15,cl:1,sk:1};
 // the sculpted banana, put somewhere
 const banana=(p,r=[0,0,0],s=1,o={})=>bananaParts().map(q=>({f:Xf(q.f,p,r,s),c:q.c,o:{...q.o,...o}}));
 // a flame: a fat root, a licking tip and two side tongues, painted pale at the root and red at the tips
 const flame=([x,y,z],h,r,bend=1)=>{
  const lick=a=>Math.abs(Math.cos(a*2.5))**3;
  const f=U(r*.45,El([x,y+r*.7,z],[r,r*.9,r]),
   Tu(.04,[[x,y+r*.6,z],[x+r*.45*bend,y+h*.46,z],[x-r*.3*bend,y+h*.74,z],[x+r*.22*bend,y+h,z]],[r*.8,r*.5,r*.27,.012]),
   Tu(.03,[[x-r*.4,y+r*.6,z+r*.2],[x-r*1.05,y+h*.36,z+r*.45],[x-r*.85,y+h*.68,z+r*.25]],[r*.52,r*.27,.01]),
   Tu(.03,[[x+r*.4,y+r*.6,z-r*.2],[x+r*1.05,y+h*.3,z-r*.45],[x+r*1.15,y+h*.55,z-r*.3]],[r*.48,r*.24,.01]));
  return P(f,'#ff7a14',{e:.82,cs:.75,cf:(a,b,c)=>{const t=(b-y)/h,q=Math.atan2(c-z,a-x);return t<.14+.24*lick(q)?'#fff6c0':t<.36+.28*lick(q+.5)?'#ffc21f':t<.68+.16*lick(q+1)?'#ff7a14':'#ee2a1c'}});
 };
 // ---- a smoke flare
 const airstrike=()=>[
  P(Cy([0,-.6,.5],[0,.5,.5],.26,.08),RED,PAINT),
  P(U(0,[-.3,.22].map(y=>Cy([0,y,.5],[0,y+.12,.5],.285,.02))),CREAM,PAINT),
  P(U(.03,Cy([0,.48,.5],[0,.66,.5],.2,.04),Cy([0,-.72,.5],[0,-.58,.5],.22,.04)),PLUM,{r:.4,m:.4}),
  P(U(.02,To([.24,.62,.5],[0,0,1],.13,.03),Tu(.02,[[0,.66,.5],[.14,.74,.5]],.04)),CHROME,STEEL),
  P(Tu(.02,[[.2,.4,.5],[.32,.2,.5],[.31,-.2,.5]],.04),YEL,PAINT),
  flame([0,.6,.5],.84,.2)];
 // ---- a plane that is a banana, nose along +z
 const plane=()=>[
  ...banana([0,.4,0],[0,-PI/2,0],2.8),
  P(U(.05,Bx([0,-.1,.1],[2.5,.07,.42],.06),Bx([0,.55,-2.15],[.95,.05,.24],.04)),RED,PAINT),
  P(Xf(Bx([0,0,0],[.06,.5,.3],.05),[0,1,-2.2],[-.4,0,0]),RED,PAINT),
  P(El([0,.7,.75],[.38,.34,.58]),'#39d5ff',{r:.05,cl:1}),
  P(U(0,[-1.5,1.5].map(x=>Cy([x,-.18,.1],[x,-.18,.75],.23,.08))),PLUM,PAINT),
  P(U(0,[-1.5,1.5].map(x=>U(.02,Bx([x,-.18,.82],[.5,.05,.03],.025),Bx([x,-.18,.82],[.05,.5,.03],.025)))),CHROME,STEEL)];
 const bomb=()=>[
  P(El([0,0,0],[.3,.3,.52]),'#3f7a46',GLOSS),
  P(U(.02,[0,1,2,3].map(i=>Xf(Bx([0,.24,-.52],[.03,.17,.16],.02),[0,0,0],[0,0,i*PI/2]))),YEL,PAINT),
  P(To([0,0,.12],[0,0,1],.28,.035),YEL,PAINT),P(Sp([0,0,.52],.09),RED,PAINT)];
 // ---- a stone from the sky, glowing in its cracks
 const lumps=(x,y,z)=>.07*sin(x*9+2)*sin(y*8)*sin(z*10+1);
 const stone=(c,r)=>{const b=Di(Sp(c,r),lumps,.09);return[
  P(b,'#4a3440',{r:.9,sk:1,cf:(x,y,z)=>sin(x*8+y*5)*sin(z*9-y*6)>.45?'#ff8a1e':'#4a3440'}),
  P(In(.02,Of(b,.02),U(.02,To(c,[1,1,.3],r,.035),To(c,[-.5,1,1],r,.03))),'#ffb22a',{e:1})]};
 const meteor=()=>[...stone([0,.05,.5],.5),
  flame([0,.4,.48],.78,.25),flame([-.27,.32,.44],.5,.15,-1),flame([.28,.28,.56],.46,.15)];
 // ---- a very fat bomb with three bands, one for each bang
 const bigboy=()=>{const body=Sp([0,.1,.5],.62);return[
  P(body,'#4a2f7a',{r:.2,cl:1,sk:1}),
  P(In(.01,Of(body,.025),U(0,[-.14,.14,.42].map(y=>Bx([0,y-.22,.5],[.8,.045,.8],.02)))),YEL,PAINT),
  P(Cy([0,.64,.5],[0,.84,.5],.2,.04),'#9aa2b8',STEEL),
  P(Tu(.02,[[0,.82,.5],[.03,1,.52],[.16,1.08,.6],[.3,1.02,.66]],.04),'#8a6a4a',RUB),
  P(U(.02,Sp([.33,1.01,.67],.085),ring(6,a=>Cp([.33,1.01,.67],[.33+cos(a)*.2,1.01+sin(a)*.2,.67],.045,.008))),'#ffe27a',{e:1}),
  P(U(0,[-.2,.2].map(x=>El([x,.36,1.03],[.12,.13,.08]))),'#fff',{cl:1}),
  P(U(0,[-.19,.19].map(x=>El([x,.34,1.11],[.05,.06,.04]))),INK,{r:.3}),
  P(U(0,[-1,1].map(s=>Cp([s*.36,.57,1.01],[s*.08,.47,1.11],.04))),INK,{r:.3})]};
 // ---- a small nuke with a grin, and the tube it sits in
 const head=(z,s)=>{const body=El([0,.18,z],[.34*s,.34*s,.5*s]);return[
  P(body,YEL,PAINT),
  P(In(.02,Of(body,.02),Bx([0,.18,z-.16*s],[1,1,.07*s],.03)),PLUM,PAINT),
  P(U(0,[-.14,.14].map(x=>Sp([x*s,.18+.17*s,z+.36*s],.07*s))),'#fff',{cl:1}),
  P(U(0,[-.13,.13].map(x=>Sp([x*s,.18+.17*s,z+.42*s],.035*s))),PLUM,{r:.3}),
  P(In(.01,Of(body,.014),El([0,.18-.13*s,z+.42*s],[.22*s,.09*s,.2*s])),'#5a0e2c',{r:.5})]};
 const fins=(z,s)=>P(U(.02,[0,1,2,3].map(i=>Xf(Bx([0,.3*s,0],[.03,.16*s,.17*s],.02),[0,.18,z],[0,0,i*PI/2+PI/4]))),RED,PAINT);
 const hazard=(x,y,z)=>((z+atan2(y-.18,x)*.35)*3%1+1)%1<.5?PLUM:YEL;
 const nukelauncher=()=>[
  P(Su(.02,Cy([0,.18,-1.25],[0,.18,1.25],.4,.05),Cy([0,.18,.7],[0,.18,1.5],.31,.02),Cy([0,.18,-1.5],[0,.18,-.9],.31,.02)),'#5f7a3a',{r:.4,cl:.5,sk:1}),
  P(U(0,[-.78,.72].map(z=>Su(.01,Cy([0,.18,z],[0,.18,z+.24],.425,.02),Cy([0,.18,z-.1],[0,.18,z+.4],.38,.01)))),YEL,{r:.35,cl:.6,cf:hazard}),
  P(U(.03,Su(.02,Cy([0,.18,1.12],[0,.18,1.34],.47,.05),Cy([0,.18,1],[0,.18,1.5],.32,.01)),Su(.02,Cy([0,.18,-1.42],[0,.18,-1.14],.43,.05,.47),Cy([0,.18,-1.6],[0,.18,-1],.3,.01))),PLUM,{r:.4,m:.4}),
  ...head(1.46,.9),
  P(U(.05,Bx([0,-.18,-.62],[.2,.08,.28],.08),Bx([0,.64,.12],[.07,.08,.2],.04)),PLUM,RUB),
  P(U(.02,Cy([.13,.66,-.02],[.13,.66,.34],.09,.02),Bx([.07,.6,.14],[.08,.03,.08],.02)),'#9aa2b8',STEEL),
  P(El([.13,.66,.34],[.07,.07,.03]),'#39d5ff',{r:.05,cl:1}),
  GRIP(-.15,-.2),GRIP(.55,-.2)];
 const shell=()=>[...head(0,1.2),fins(-.55,1.15),P(Cy([0,.18,-.75],[0,.18,-.5],.16,.03,.2),PLUM,{r:.4,m:.4})]
  .map(p=>({...p,f:Xf(p.f,[0,-.18,0])}));
 return{meshes:{airstrike,'airstrike.plane':plane,'airstrike.bomb':bomb,meteor,'meteor.rock':()=>stone([0,0,0],.62),bigboy,nukelauncher,'nukelauncher.bomb':shell},
  tris:{airstrike:2700,'airstrike.plane':3000,'airstrike.bomb':320,meteor:3400,'meteor.rock':700,bigboy:2600,nukelauncher:3800,'nukelauncher.bomb':800},
  cell:{'airstrike.plane':.035},
  grips:{airstrike:{r:[0,-.2,.5],l:[-.5,-.2,.6]},meteor:{r:[0,-.4,.5],l:[-.5,-.15,.6]},bigboy:{r:[0,-.52,.5],l:[-.55,-.2,.6]},nukelauncher:{r:[0,-.38,-.27],l:[0,-.34,.5]}}};
})();
