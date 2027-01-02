// Sludge: up from the drain. Orange waders under a coat of muck that runs off it, a toilet seat round the neck with its
// lid up, a plunger on its head, a fish in its side, one rubber boot. hump: all that shows of it when it sinks
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),any=[-9,-9,-9,9,9,9],F=(d,b=any)=>mk(d,b);
const MUCK='#5d7c22',MUCK2='#3f5418',SLIME='#a6ff3a',SKIN='#8fbf5a',WADE='#e0782a',WADE2='#a9501a',PORC='#f4f7ff',PORC2='#c3cbe0',RUB='#e0303f',WOOD='#d9a45c',FISH='#5fb7e8',FISH2='#2f7fb8',
 YEL='#ffc814',INKC='#241a38',WHITE='#f6f2e4',DARK='#1c0f26',BONE='#f1e2b8';
const zig=(x,z,n=7,d=.1)=>(Math.abs(((Math.atan2(x,z)*n/6.2832)%1+1)%1-.5)*2-.5)*d;
const front=(f,x,y)=>{let z=1.6;while(z>-.4&&f.d(x,y,z)>0)z-=.005;return z};
// a run of slime: a string with a drop at its end
const drip=(a,l,r=.045)=>U(.04,Tu(.02,[a,[a[0],a[1]-l*.55,a[2]+.012],[a[0],a[1]-l,a[2]+.008]],[r*1.2,r*.55,r*.7]),ball([a[0],a[1]-l,a[2]+.008],r*1.15));
const slime=f=>P(f,SLIME,{r:.12,cl:1,cs:.7,nl:0});
// a flat oval ring lying in x and z
const oval=(c,rx,rz,w,h)=>In(h*.8,mk((x,y,z)=>{const X=x-c[0],Z=z-c[2],k=Math.hypot(X/rx,Z/rz);return Math.abs(k-1)*Math.min(rx,rz)-w},[c[0]-rx-w*2,c[1]-h,c[2]-rz-w*2,c[0]+rx+w*2,c[1]+h,c[2]+rz+w*2]),F((x,y,z)=>Math.abs(y-c[1])-h));
const plunger=(a,b)=>{const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d),n=d.map(v=>v/l),at=k=>a.map((v,i)=>v+n[i]*k);
 return[P(Su(.01,U(.05,Cy(at(0),at(.22),.3,.06,.14),Cy(at(.18),at(.32),.1,.03)),ball(at(-.06),.22)),RUB,{r:.35,cl:.6}),
  P(Cp(at(.28),b,.05),WOOD,{r:.5,cs:.7}),P(ball(b,.075),WOOD,{r:.5,cs:.6})]};
// ---------- head: swamp skin, a cap of muck running down, the plunger stuck on top
const SK={'#5c3626':MUCK2,'#8e7cb4':'#8a9a4a','#6fae9f':SKIN};
function head(){
 const skull=U(.16,El([0,.6,-.04],[.61,.55,.54]),El([0,.37,.08],[.52,.33,.44]));
 const edge=(x,z)=>.94+zig(x,z,7,.16)-Math.max(0,-z)*.35;
 const cap=In(.01,Of(skull,.07),F((x,y,z)=>edge(x,z)-y));
 return[...ZPAINT(ZBASE.a.bare(),SK),
  P(U(.08,cap,El([.08,1.16,-.1],[.3,.14,.28])),MUCK,{r:.25,cl:.8}),
  slime(U(0,drip([-.52,.84,.3],.36),drip([.6,.8,.06],.28,.04),drip([.16,1.02,.54],.18,.035))),
  ...plunger([-.12,1.1,.02],[-.56,2.02,-.08]),
  // a bottle cap and a ring pull caught in the muck
  P(Xf(Cy([0,0,0],[0,0,.07],.11,.02),[.28,1.0,.43],[-.5,.3,0]),YEL,{r:.25,m:.8,cs:.55})];
}
// ---------- body
const T0=()=>U(.22,El([0,.12,0],[.43,.27,.34]),El([0,.48,.08],[.52,.38,.43]),El([0,.82,0],[.53,.34,.36]),two(s=>ball([s*.4,.9,0],.23)),Cp([0,.94,.02],[0,1.1,.1],.23,.2));
function body(){
 const T=T0(),bib=F((x,y,z)=>y-.6),straps=F((x,y,z)=>Math.max(Math.abs(Math.abs(x)-.27)-.065,.4-y));
 const wade=U(0,bib,straps);
 const line=(x,z)=>.76+zig(x,z,6,.3)-Math.max(0,-z)*.2;
 const muck=In(.01,Of(T,.07),F((x,y,z)=>line(x,z)-y));
 const L=[P(Su(0,T,wade),SKIN,{r:.6}),P(In(.01,Of(T,.028),wade),WADE,{r:.6,cl:.3}),
  P(In(.008,Of(T,.05),F((x,y,z)=>Math.abs(y-.2)-.05)),WADE2,{r:.6,cs:.7}),
  P(muck,MUCK,{r:.25,cl:.8}),
  slime(U(0,[[-.34,.6,.36],[.08,.62,.24],[.4,.68,.34]].map(([x,y],i)=>drip([x,y,front(muck,x,.86)-.01],.2+i%2*.12)))),
  // patches of slime on the waders
  P(In(.008,Of(T,.05),Di(ball([.24,.36,.5],.17),(x,y,z)=>.04*Math.sin(x*29)*Math.sin(y*31),.05)),SLIME,{r:.12,cl:1,cs:.7}),
 ];
 // the seat, resting on its shoulders, and the lid up behind its head
 const seat=oval([0,1.16,.1],.58,.56,.14,.065);
 const lid=Xf(In(.04,El([0,0,0],[.6,.72,.2]),F((x,y,z)=>Math.abs(z)-.06)),[0,1.8,-.72],[-.16,0,0]);
 L.push(P(Xf(seat,[0,0,0],[.08,0,0]),PORC,{r:.2,cl:1}),P(lid,PORC,{r:.2,cl:1}),
  P(Xf(In(.01,El([0,0,0],[.46,.57,.3]),F((x,y,z)=>Math.abs(z-.068)-.02)),[0,1.8,-.72],[-.16,0,0]),PORC2,{r:.3,cl:.8,cs:.8}),
  P(U(0,two(s=>Tu(.02,[[s*.2,1.14,-.4],[s*.2,1.14,-.56],[s*.2,1.24,-.68]],.06))),'#aab4c8',{r:.3,m:.8,cs:.6}));
 // a fish that went up the wrong way: its tail still out
 const tail=Su(.02,U(.07,Tu(.04,[[-.44,.5,.08],[-.82,.54,.2],[-1.1,.66,.26]],[.22,.16,.07]),U(.03,Cp([-1.1,.66,.26],[-1.36,.98,.28],.09,.035),Cp([-1.1,.66,.26],[-1.42,.46,.28],.09,.035))),[]);
 L.push(P(tail,FISH,{r:.2,cl:1,cf:(x,y,z)=>x<-1.1?FISH2:Math.sin(x*31)*Math.sin(y*27)>.35?'#8fd6ff':FISH}),
  P(Xf(To([0,0,0],[1,-.25,0],.19,.05),[-.55,.52,.09]),MUCK2,{r:.4,cs:.7}),
  // a bone and a cork in the muck
  P(U(.03,Cp([.44,.9,.28],[.68,1.04,.34],.05),ball([.7,1.08,.33],.07),ball([.72,1.01,.36],.07)),BONE,{r:.5,cs:.6}));
 return L;
}
// ---------- jaw, arms, legs
function jaw(){return[...ZPAINT(ZBASE.a.jaw(),SK),slime(U(0,drip([-.16,-.14,.46],.2,.032),drip([.2,-.15,.38],.12,.028)))]}
function arm(){
 const l=U(.1,Tu(.06,[[0,0,0],[0,-.5,-.08],[0,-.96,.1]],[.16,.13,.14]),ball([0,0,0],.18));
 const muck=In(.01,Of(l,.045),F((x,y,z)=>y+.46-zig(x,z+.08,5,.2)));
 const hand=U(.1,El([0,-1.12,.16],[.24,.2,.19]),[-1,0,1].map(i=>Tu(.04,[[i*.14,-1.2,.22],[i*.19,-1.4,.3]],[.095,.08])),Tu(.05,[[-.16,-1.06,.22],[-.3,-1.22,.34]],[.095,.075]));
 return[P(l,SKIN,{r:.6}),P(muck,MUCK,{r:.25,cl:.8}),P(hand,MUCK2,{r:.25,cl:.8}),slime(U(0,drip([.19,-1.42,.31],.17,.034),drip([.1,-.6,-.06],.24,.032)))];
}
const SHIN=()=>Tu(.08,[[0,0,0],[0,-.42,.09],[0,-.8,-.01]],[.2,.145,.125]);
const waders=(lo)=>In(.01,Of(SHIN(),.03),F((x,y,z)=>lo+zig(x,z,5,.08)-y));
function leg(){
 const boot=U(.08,El([0,-.83,.1],[.19,.125,.27]),ball([0,-.83,.27],.14),Cp([0,-.5,.06],[0,-.82,.01],.165,.15));
 return[P(SHIN(),SKIN,{r:.6}),P(waders(-.5),WADE,{r:.6,cl:.3}),P(In(.01,boot,F((x,y,z)=>-.935-y)),YEL,{r:.3,cl:.7}),
  P(To([0,-.5,.06],[0,1,.1],.16,.045),'#d99a10',{r:.4,cl:.5,cs:.7})];
}
function leg2(){
 const foot=U(.07,El([0,-.86,.06],[.15,.09,.18]),[-1,0,1].map(i=>Tu(.04,[[i*.06,-.88,.12],[i*.18,-.9,.36-Math.abs(i)*.04]],[.08,.065])));
 return[P(SHIN(),SKIN,{r:.6}),P(waders(-.52),WADE,{r:.6,cl:.3}),P(foot,SKIN,{r:.5}),P(U(0,[-1,0,1].map(i=>ball([i*.185,-.878,.41-Math.abs(i)*.04],.042))),INKC,{r:.4,cs:.5})];
}
// ---------- sunk: a hump on the floor with its eyes, what it carries bobbing on it
function hump(){
 const m=In(.02,U(.2,El([0,.0,0],[.86,.3,.8]),El([0,.1,.1],[.5,.28,.44]),[[-.72,.5],[.6,.6],[.8,-.3],[-.5,-.62],[.1,-.74]].map(([x,z])=>El([x,0,z],[.3,.14,.3]))),Pl([0,-1,0],0));
 const eyes=[[-.2,.36,.42,.15],[.21,.37,.41,.125]];
 return[P(m,MUCK,{r:.25,cl:.8}),
  P(U(.03,eyes.map(([x,y,z,r])=>ball([x,y-.02,z-.02],r+.045))),MUCK2,{r:.3,cl:.7}),
  P(U(0,eyes.map(([x,y,z,r])=>ball([x,y,z+.04],r))),WHITE,{r:.15,cl:1,cs:.6,lk:1}),
  P(U(0,ball([-.19,.36,.615],.048),ball([.2,.37,.575],.036)),DARK,{r:.2,cl:1,nl:1,cs:.35,lk:1}),
  P(Xf(oval([0,0,0],.4,.34,.1,.05),[.14,.27,-.22],[-.2,.3,.16]),PORC,{r:.2,cl:1}),
  ...plunger([-.34,.16,-.2],[-.86,.5,-.3]),
  P(Su(.02,U(.06,Cp([.5,.1,.1],[.86,.3,.14],.13,.06),Cp([.86,.3,.14],[.98,.52,.15],.065,.028),Cp([.86,.3,.14],[1.12,.24,.15],.065,.028)),[]),FISH,{r:.2,cl:1,cs:.8}),
  slime(U(0,[[-.55,.18,.42,.1],[.52,.16,.5,.075],[.02,.3,-.5,.09]].map(([x,y,z,r])=>ball([x,y,z],r))))];
}
const bubble=()=>[P(ball([0,0,0],.13),SLIME,{r:.1,cl:1}),P(ball([-.04,.06,.1],.035),'#f4ffd0',{e:1,nl:1,cs:.5})];
ZADD('sewage',{head:[head,.022,1500],jaw:[jaw,.022,240,.024],body:[body,.027,1150],arm:[arm,.026,300],leg:[leg,.026,190],leg2:[leg2,.024,200],hump:[hump,.022,1000,.024],bubble:[bubble,.018,60,.018]});
})();
