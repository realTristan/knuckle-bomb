// The Abomination: one enormous baby, sewn up from more than one. A single curl, a dummy, drool, a sagging nappy with
// a great pin, and a rattle made from something it found. On its back, where it hurts, the seam has burst
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,back,eye,teeth,spikes,tube,stitch}=ZK;
const SKIN='#e0a58c',SKIN2='#b9848f',PATCH='#9db48a',ROSY='#e0606c',HAIR='#5a3a22',BLUE='#4be1ff',BLUE2='#2a8fc4',YEL='#ffcb1f',NAPPY='#f4f6ff',STEEL='#cfd8ea',GORE='#93152c',GLOW='#9dff2e',DARK='#1c0f26',PINK='#ee2f78',TOOTH='#fff3cc',DROOL='#bfefff',MINT='#7fd8b0',BONNET='#ffd76a';

function head(){
 // a great pudding of a head, brows knotted, bawling
 const skull=U(.22,El([0,.9,-.08],[.74,.7,.68]),El([0,.52,.08],[.74,.46,.56]),two(s=>ball([s*.4,.42,.32],.31)),El([0,.16,.28],[.42,.24,.36]));
 const brow=U(.05,two(s=>tube([[s*.54,.99,.46],[s*.32,.94,.66],[s*.1,.79,.72]],[.075,.12,.09],.04)));
 const form=U(.07,skull,brow,ball([0,.57,.76],.1));
 const socket=two(s=>El([s*.29,.7,.68],[.18,.14,.2]));
 // the mouth: a wide square howl, corners dragged down
 const mouth=mk((x,y,z)=>{const q=y-(.29-x*x*.35),d=Math.hypot(x/.34,q/(q>0?.14:.2));return Math.max((d-1)*.13,.34-z)},[-.36,0,.34,.36,.46,1.1]);
 const solid=Su(.035,form,socket,mouth);
 const patch=where((x,y,z)=>Math.max(-(x-.2-(y-.9)*.4+.035*Math.sin(y*17)),.78-y,.0-z));
 const L=cut(solid,[[patch,PATCH,.006,{r:.7,nl:1}],[two(s=>ball([s*.5,.47,.52],.16))[0],ROSY,.014,{r:.7,nl:1}],[two(s=>ball([s*.5,.47,.52],.16))[1],ROSY,.014,{r:.7,nl:1}]],SKIN,{r:.6});
 // inside the howl: dark, gums, a few teeth, the tongue and the thing at the back
 L.push(P(In(.01,Of(form,-.07),mouth),'#4a0c1c',{r:.7,nl:1}),
  P(U(.03,tube([[-.18,.18,.52],[0,.14,.6],[.18,.18,.52]],[.05,.055,.05],.02),El([0,.15,.48],[.2,.07,.16])),'#d8506a',{r:.3,cl:1,nl:1,cs:.6}),
  P(Cp([0,.43,.46],[.005,.32,.5],.025,.055),'#d8506a',{r:.3,cl:1,nl:1,cs:.5}),
  teeth([[-.13,.375,.66,.055,.055,.08],[.02,.125,.69,.05,.055,-.06],[.14,.145,.665,.042,.045,.1]],TOOTH,{cs:.5}));
 // the lips, rolled round it
 const rim=Array.from({length:21},(_,i)=>{const a=i/20*6.2832,x=Math.cos(a)*.34,y=.29-x*x*.35+Math.sin(a)*(Math.sin(a)>0?.14:.2);return[x,y,front(form,x,y)-.004]});
 L.push(P(Tu(0,rim,.032),'#b8606c',{r:.4,cl:.5,cs:.6}));
 L.push(hole(L.slice(),solid,U(0,two(s=>oval(s*.29,.7,.17,.135,.3))),'#8a4a52'));
 // small furious eyes, lids above and below
 L.push(...eye(-.29,.695,.575,.15,{lid:.5,low:.3,slant:-.55,iris:'#2a8fc4',pupil:.34,skin:SKIN2,px:.15}),...eye(.29,.695,.575,.15,{lid:.62,low:.3,slant:.55,iris:'#2a8fc4',pupil:.34,skin:PATCH,px:-.15}));
 L.push(P(U(0,two(s=>tube([[s*.52,1.03,.58],[s*.32,.97,.76],[s*.12,.84,.81]].map(([x,y])=>[x,y,front(form,x,y)+.012]),[.026,.04,.028],0))),HAIR,{r:.9,nl:1,cs:.55}));
 // tears and a bubble of snot
 L.push(P(U(.03,two(s=>tube([[s*.43,.62,.0],[s*.5,.48,0],[s*.52,.36,0]].map(([x,y])=>[x,y,front(solid,x,y)+.012]),[.022,.028,.052],.02))),DROOL,{r:.08,cl:1,nl:1,cs:.6}),
  P(ball([.08,.5,.86],.075),'#c8f06a',{r:.08,cl:1,cs:.6}),stitch(Of(solid,.018),[[.26,.98],[.34,1.14],[.4,1.3],[.44,1.42]]));
 // ears that stick out under the bonnet
 for(const s of[-1,1]){const c=[s*.86,.6,.04];L.push(...cut(Xf(El([0,0,0],[.2,.23,.09]),c,[0,s*.35,0]),[[Xf(El([0,0,0],[.11,.13,.08]),[s*.88,.6,.11],[0,s*.35,0]),ROSY,-.014,{r:.6,nl:1,cs:.6}]],s>0?PATCH:SKIN,{r:.7,cs:.8}))}
 // the bonnet: a deep frill all round the face, tied under the chin, one curl through a tear in the top
 const cap=Su(.01,Su(0,El([0,.87,-.18],[.9,.88,.8]),El([0,.87,-.18],[.83,.81,.73])),where((x,y,z)=>.18-.12*(y-.9)**2-z),where((x,y,z)=>y-.3-Math.max(0,z+.1)*.7),ball([.02,1.68,-.04],.2));
 L.push(P(cap,BONNET,{r:.85}));
 L.push(P(In(.008,Of(cap,.018),Bx([.12,.95,-.9],[.26,.22,.4],.05)),BLUE,{r:.8,cs:.7}),P(U(0,[-1,1].flatMap(k=>[-.12,0,.12].map(d=>Cp([.12+d-.03,.95+k*.22-.05,back(cap,.12+d-.03,.95+k*.22-.05)-.03],[.12+d+.03,.95+k*.22+.05,back(cap,.12+d+.03,.95+k*.22+.05)-.03],.022)))),'#241a38',{r:.7,nl:1,cs:.5}));
 const frill=Array.from({length:15},(_,i)=>{const a=-2.35+i/14*4.7;return ball([Math.sin(a)*.86,.88+Math.cos(a)*.8,.14-.1*Math.cos(a)**2],i%2?.13:.15)});
 L.push(P(U(.08,frill),NAPPY,{r:.85,cs:.85}));
 L.push(P(U(.02,two(s=>tube([[s*.66,.34,.08],[s*.4,.02,.34],[0,-.07,.5]],[.04,.045,.05],.02)),two(s=>Cp([0,-.07,.52],[s*.17,-.02,.52],.03,.08)),two(s=>Cp([0,-.07,.52],[s*.1,-.24,.52],.03,.048))),BLUE,{r:.5,cl:.4,cs:.65}));
 L.push(P(tube([[0,1.56,-.04],[-.04,1.84,.0],[.1,2.0,.04],[.3,1.98,.06],[.36,1.82,.07],[.24,1.74,.07],[.16,1.83,.07]],[.12,.095,.08,.07,.058,.048,.012],.02),HAIR,{r:.85,cs:.7}));
 return L;
}
function body(){
 const H=U(.22,El([0,.34,.06],[.82,.62,.7]),El([0,.82,.02],[.62,.48,.48]),two(s=>ball([s*.52,.92,0],.25)),Cp([0,1,0],[0,1.14,.08],.34,.3));
 const nappy=where((x,y,z)=>Math.max(y-.27-.04*Math.cos(Math.atan2(x,z)*2),-.6-y));
 const L=cut(H,[
  [where((x,y,z)=>Math.max(-(x-.28+.18*(y-.6)+.03*Math.sin(y*19)),.2-y,-z+.0)),PATCH,.006,{r:.7,nl:1}],
 ],SKIN,{r:.6});
 L.push(stitch(Of(H,.006),[[.36,1.06],[.34,.86],[.28,.66],[.26,.48],[.3,.34]]),P(In(.01,Of(H,.004),ball([-.06,.46,.75],.07)),'#8a4a52',{r:.8,nl:1,cs:.5}));
 // the nappy, sagging low, with its waistband and tabs
 const N=U(.18,Of(H,.07),El([0,-.02,-.02],[.6,.34,.56]));
 L.push(P(Su(0,In(.02,N,nappy),where((x,y,z)=>Math.max(-.3-y,.14-Math.abs(x)-(-.3-y)*.5))),NAPPY,{r:.8}),
  P(In(.01,Of(N,.028),where((x,y,z)=>Math.abs(y-.26-.04*Math.cos(Math.atan2(x,z)*2))-.06)),'#c9d2ee',{r:.7,cs:.75}));
 // the pin
 const pz=front(N,0,.08)+.05;
 L.push(P(U(.015,tube([[-.34,.12,pz-.08],[-.14,.14,pz+.04],[.24,.14,pz+.01],[.38,.07,pz-.08],[.22,0,pz],[-.22,.06,pz+.02]],[.03,.035,.035,.035,.035,.02],.01),To([-.34,.1,pz-.07],[-.4,0,1],.065,.03)),STEEL,{m:.9,r:.25,cs:.55}),
  P(Xf(El([0,0,0],[.11,.09,.075]),[.33,.07,pz-.06],[0,.45,0]),PINK,{r:.3,cl:.8,cs:.6}));
 // its dummy, dropped, hanging on a ribbon
 const on=(x,y,o)=>[x,y,front(H,x,y)+o];
 L.push(P(tube([on(-.46,.98,.02),on(-.42,.8,.04),on(-.34,.66,.06),on(-.24,.58,.08)],[.032,.032,.032,.032],0),PINK,{r:.6,nl:1,cs:.6}),
  P(Su(.01,Xf(El([0,0,0],[.17,.12,.045]),on(-.2,.54,.09),[-.15,-.2,.25]),[-1,1].map(s=>ball(on(-.2+s*.09,.55,.13),.028))),BLUE,{r:.25,cl:.8,cs:.6}),
  P(To(on(-.17,.47,.13),[.2,.3,1],.075,.026),YEL,{r:.25,cl:.8,cs:.55}));
 // the burst seam on its back
 const bz=back(H,0,.88);
 L.push(P(In(.02,Of(H,.012),oval(0,.88,.34,.3,-.1,1)),GORE,{r:.25,cl:.8,nl:1}),
  P(U(.05,[[0,.9,.2],[-.14,.76,.12],[.15,1.0,.11],[.1,.74,.09]].map(([x,y,r])=>ball([x,y,back(H,x,y)+r*.35],r))),GLOW,{e:1,cs:.7}),
  P(U(0,[-.2,0,.2].map((d,i)=>Cp([-.42,.9+d,back(H,-.42,.9+d)-.015],[-.2,.86+d*.9,back(H,-.2,.86+d*.9)-.05],.028))),'#241a38',{r:.7,nl:1,cs:.6}),
  P(U(0,[-.16,.08].map(d=>Cp([.42,.86+d,back(H,.42,.86+d)-.015],[.22,.92+d,back(H,.22,.92+d)-.05],.028))),'#241a38',{r:.7,nl:1,cs:.6}));
 return L;
}
// fat arms with a crease at the wrist and dimpled fists. The right one was somebody else's
const ARM=()=>U(.1,ball([0,0,0],.24),Cp([0,0,0],[0,-.5,-.06],.22,.2),Cp([0,-.52,-.06],[0,-.92,.08],.24,.15));
const FIST=()=>U(.07,El([0,-1.14,.14],[.23,.2,.22]),[-1.5,-.5,.5,1.5].map(i=>ball([i*.105,-1.24,.3],.07)),Cp([-.2,-1.08,.2],[-.22,-1.2,.34],.085,.07));
const limb=(c,c2)=>[P(Su(0,ARM(),slab(-9,-.93)),c,{r:.6}),P(To([0,-.93,.085],[0,1,-.35],.13,.055),c2,{r:.6,cs:.7})];
function arm(){return[...limb(SKIN,SKIN2),P(FIST(),SKIN,{r:.6})]}
// the rattle
function arm2(){return[...limb(PATCH,'#7f9f78'),P(FIST(),PATCH,{r:.6}),
 P(Cp([0,-1.2,.06],[0,-1.1,.62],.062),PINK,{r:.3,cl:.8,cs:.65}),
 ...cut(ball([0,-1.06,.86],.27),[[where((x,y,z)=>Math.abs(y+1.06+(z-.86)*.3)-.075),MINT,.012,{r:.25,cl:.8,cs:.8}]],YEL,{r:.25,cl:.8,cs:.8}),
 P(spikes([[[0,-.84,.86],[0,-.66,.86],.05],[[-.2,-1.04,.9],[-.38,-1.02,.92],.05],[[.2,-1.04,.9],[.38,-1.02,.92],.05],[[0,-1.06,1.08],[0,-1.06,1.25],.05]]),STEEL,{m:.8,r:.3,cs:.55})]}
const shin=()=>Tu(.1,[[0,0,0],[.02,-.32,.08],[0,-.74,0]],[.26,.22,.16]);
// one bootie left on
function leg(){
 const b=In(.015,U(.08,El([0,-.83,.1],[.2,.14,.27]),Cp([0,-.62,0],[0,-.8,0],.2,.19)),Pl([0,-1,0],.95));
 return[P(Su(0,shin(),slab(-9,-.64)),SKIN,{r:.6}),...cut(b,[[slab(-9,-.89),BLUE2,.012,{r:.9}]],BLUE,{r:.9}),P(To([0,-.62,0],[0,1,0],.185,.06),NAPPY,{r:.9,cs:.7}),
  P(U(0,ball([0,-.72,.24],.07),ball([-.08,-.68,.22],.06),ball([.08,-.68,.22],.06)),PINK,{r:.9,cs:.6})];
}
function leg2(){
 const foot=In(.015,U(.07,El([0,-.85,.1],[.19,.12,.26]),[-1.5,-.5,.5,1.5].map(i=>ball([i*.09,-.89,.34-Math.abs(i)*.02],.065))),Pl([0,-1,0],.95));
 return[P(Su(0,shin(),slab(-9,-.76)),SKIN2,{r:.6}),P(foot,SKIN2,{r:.6})];
}
ZADD('baby',{head:[head,.032,3300,.02],body:[body,.03,2150,.02],arm:[arm,.026,430,.02],arm2:[arm2,.026,650,.02],leg:[leg,.024,260,.02],leg2:[leg2,.024,180,.02]});
})();
