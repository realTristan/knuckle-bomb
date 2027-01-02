// Bag of Bones: a lanky skeleton with an oversized bright skull, a big bone through its topknot, a sack for trousers, one
// sneaker and a toe tag. Also the heap it falls into, and the crack it keeps after
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),any=[-9,-9,-9,9,9,9],F=(d,b=any)=>mk(d,b);
const BONE='#fbf3da',BONE2='#b9a883',VOID='#1f0f2a',SACK='#b98a4a',SACK2='#7d5a2c',RED='#e0303f',FUR='#5c3626',WHITE='#f6f2e4',EYE='#ffc21a',SHOE='#1fa36a',INKC='#241a38';
const bone=(f,o={})=>P(f,BONE,{r:.5,...o});
const zig=(x,z,n=7,d=.1)=>(Math.abs(((Math.atan2(x,z)*n/6.2832)%1+1)%1-.5)*2-.5)*d;
const onto=(f,p,lift=0)=>{let[x,y,z]=p;for(let i=0;i<14;i++){const d=f.d(x,y,z)-lift,e=.004,a=f.d(x+e,y,z)-f.d(x-e,y,z),b=f.d(x,y+e,z)-f.d(x,y-e,z),c=f.d(x,y,z+e)-f.d(x,y,z-e),l=Math.hypot(a,b,c)||1;x-=a/l*d;y-=b/l*d;z-=c/l*d}return[x,y,z]};
// a crack lying on a surface, thick where it starts
const crack=(f,pts,r)=>{const q=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<3;k++)q.push(onto(f,pts[i].map((v,j)=>v+(pts[i+1][j]-v)*k/3),.008));q.push(onto(f,pts[pts.length-1],.008));return Tu(0,q,q.map((_,i)=>r*(1-.65*i/(q.length-1))))};
// a long bone with two knobs at each end, a to b
const long=(a,b,r,k=1.7,side=[1,0,0])=>U(.04,Cp(a,b,r),[a,b].flatMap(p=>[-1,1].map(s=>ball(p.map((v,i)=>v+side[i]*s*r*.85),r*k*.78))));
const peg=(x,y,z,w,h,ry=x*2.2,rz=0)=>Xf(Bx([0,0,0],[w,h,.04],Math.min(w,h)*.7),[x,y,z],[0,ry,rz]);

// ---------- the skull: an egg much too big, huge round sockets with lights in them
const front=(f,x,y)=>{let z=1.5;while(z>-.4&&f.d(x,y,z)>0)z-=.005;return z};
const skullForm=()=>{
 const cran=El([0,.8,-.06],[.66,.6,.57]),muzzle=U(.1,El([0,.33,.34],[.4,.18,.3]),El([0,.45,.42],[.22,.16,.2])),
  cheek=two(s=>U(.07,ball([s*.42,.4,.28],.14),Tu(.03,[[s*.46,.42,.28],[s*.57,.46,.04],[s*.52,.58,-.16]],[.09,.062,.07])));
 return Su(.03,U(.1,cran,muzzle,cheek),two(s=>El([s*.5,.27,.22],[.11,.09,.2])),El([0,.05,.5],[.5,.17,.42]))};
function skull(){
 const sk=skullForm(),teeth=[-.25,-.085,.085,.25].map((x,i)=>peg(x,.17+x*x*.9,.34+.31*Math.sqrt(1-(x/.42)**2),.083,.078,x*2.2,[.03,-.02,.02,-.04][i]));
 const top=Tu(0,[[-.74,1.31,-.04],[.74,1.41,-.04]],.085),knobs=[[-.76,1.31],[.76,1.41]].flatMap(([x,y])=>two(s=>ball([x+(x<0?-.02:.02),y+s*.095,-.04],.12)));
 const hole=(cx,cy,rx,ry)=>F((x,y,z)=>Math.max((Math.hypot((x-cx)/rx,(y-cy)/ry)-1)*Math.min(rx,ry),.2-z));
 const dark=[[-.26,.62,.205,.205],[.26,.62,.205,.205],[0,.4,.068,.088]].map(q=>[hole(...q),VOID,-.016,{r:.9,nl:1,cs:.6}]);
 const glow=(x,y,r)=>P(ball([x,y,front(sk,x,y)+r*.35],r),EYE,{e:1,nl:1,cell:.028,lk:1});
 return[...ZBASE.rider.cut(sk,dark,BONE,{r:.5}),P(El([0,.18,.32],[.33,.08,.27]),VOID,{r:.9,nl:1}),
  bone(U(0,teeth),{cs:.55,r:.3}),
  // the lights, one bigger than the other
  glow(-.25,.61,.088),glow(.26,.63,.068),
  // what is left of the hair, tied round a big bone
  P(U(.06,Cp([0,1.24,-.05],[0,1.45,-.06],.17,.1),[[-.2,1.62,.02],[.06,1.7,-.08],[.24,1.58,-.06]].map(p=>Tu(.03,[[0,1.44,-.05],p],[.09,.012]))),FUR,{r:.85,cs:.8}),
  bone(U(.05,top,knobs),{cs:.85}),
  P(Xf(To([0,0,0],[0,1,0],.15,.05),[0,1.36,-.05],[0,0,.07]),RED,{r:.7,cs:.7})];
}
// ---------- the jaw: a loose horseshoe with a gap in its teeth
function jaw(){
 const man=U(.075,two(s=>Tu(.045,[[s*.45,.16,-.08],[s*.43,-.05,-.01],[s*.33,-.15,.24],[s*.18,-.19,.45],[0,-.195,.52]],[.06,.085,.08,.092,.1])),two(s=>ball([s*.45,.16,-.08],.085)));
 return[bone(man),P(El([0,-.14,.2],[.29,.055,.28]),VOID,{r:.9,nl:1}),
  bone(U(0,[[-.24,-.09,.4,.052,.066],[-.09,-.095,.52,.056,.072],[.21,-.095,.43,.052,.062]].map(([x,y,z,w,h])=>peg(x,y,z,w,h,x*2.3,x*.3))),{cs:.55,r:.3}),
  P(peg(.07,-.095,.525,.056,.07,.16,.1),'#ffc93c',{r:.2,m:.8,cs:.55})];
}
// ---------- the body: an open cage of ribs on a string of back bones, a sack tied round the hips
const ribs=(list,rad)=>U(0,list.flatMap(([y,rx,rz])=>two(s=>Tu(.02,[0,1,2,3,4,5].map(i=>{const a=2.95-(2.95-.3)*i/5;return[s*rx*Math.sin(a),y-.085*Math.cos(a),rz*Math.cos(a)]}),[rad*.9,rad,rad*1.05,rad,rad*.9,rad*.72]))));
const spine=U(.02,Array.from({length:8},(_,i)=>{const y=.18+i*.13,z=-.15-Math.sin(i/7*3.14)*.07;return U(.02,El([0,y,z],[.095,.055,.09]),Cp([0,y,z],[0,y-.04,z-.12],.045,.025))}));
function body(){
 const hips=U(.14,El([0,.12,0],[.34,.2,.27]),Cp([0,.08,0],[0,-.22,0],.3,.37));
 const sack=In(.012,hips,F((x,y,z)=>y-.25),F((x,y,z)=>-.24+zig(x,z,9,.15)-y));
 const arrow=[[-.62,.72,.44],[.5,.62,-.44]];
 return[bone(ribs([[.93,.43,.29],[.72,.44,.3],[.51,.36,.26]],.062)),
  bone(U(.03,Cp([0,1.0,.3],[0,.58,.31],.08,.055),ball([0,1.0,.29],.095))),
  bone(U(.03,two(s=>Tu(.02,[[s*.05,1.06,.28],[s*.25,1.09,.22],[s*.5,1.0,.03]],[.065,.052,.095]))),{cs:.9}),
  bone(spine,{cs:.85}),bone(Tu(.03,[[0,1.08,-.14],[0,1.22,.06]],.07)),
  P(sack,SACK,{r:.95}),P(In(.01,Of(hips,.028),F((x,y,z)=>Math.abs(y-.17)-.04)),SACK2,{r:.8,cs:.7}),
  P(In(.01,Of(sack,.02),Bx([-.17,-.03,.36],[.1,.095,.3],.02)),'#7b4fc0',{r:.9,cs:.6}),
  // an arrow that went between the ribs and stayed
  P(Cp(arrow[0],arrow[1],.033),'#a8713a',{r:.6,cs:.55}),
  P(U(0,[0,1].map(i=>{const t=.03+i*.11,p=arrow[0].map((v,j)=>v+(arrow[1][j]-v)*t);return Xf(Poly([[0,-.03],[.1,.1],[.1,.19],[0,.09],[-.1,.19],[-.1,.1]],.032,.012),p,[0,-.9,1.62])})),RED,{r:.6,cs:.45}),
  // a red rag round one shoulder
  P(U(.05,Tu(.03,[[.4,1.13,-.02],[.52,1.06,.14],[.46,.86,.26]],[.09,.08,.035]),Tu(.03,[[.4,1.13,-.02],[.54,1.0,-.18],[.5,.76,-.28]],[.08,.065,.035])),RED,{r:.8,cs:.75})];
}
// a hand of knuckle bones. at: the wrist
const hand=([ox,oy,oz],s=1)=>{const p=(x,y,z)=>[ox+x*s,oy+y*s,oz+z*s],f=[-1,0,1].flatMap(i=>{const x=i*.12,J=[p(x*.6,-.07,.02),p(x,-.21,.08),p(x*1.15,-.34,.17)];return[Tu(.015,J,[.044*s,.04*s,.024*s]),ball(J[1],.062*s)]});
 return U(.022,El(p(0,-.05,.02),[.14*s,.1*s,.095*s]),f,Tu(.02,[p(-.1,-.02,.05),p(-.22,-.12,.14),p(-.18,-.23,.24)],[.055*s,.046*s,.026*s]))};
function arm(){
 return[bone(U(.04,ball([0,0,0],.15),long([0,-.06,0],[0,-.52,-.09],.062,1.75))),
  bone(U(.02,two(k=>Cp([k*.052,-.62,-.08],[k*.062,-1.05,.1],.043,.05)),long([-.05,-.62,-.085],[.05,-.62,-.085],.055,1.5))),
  P(Su(0,Cy([0,-.97,.068],[0,-1.08,.115],.14,.025),Cy([0,-.9,.04],[0,-1.15,.145],.07,.005)),RED,{r:.7,cs:.6}),
  bone(hand([0,-1.12,.12],1.3))];
}
const thigh=()=>[bone(long([0,-.02,0],[0,-.39,.1],.07,1.65)),bone(long([0,-.52,.09],[0,-.8,0],.058,1.6))];
// one leg in a sneaker, the other bare with a tag tied to it
function leg(){
 const sh=In(.012,U(.08,El([0,-.83,.1],[.17,.12,.25]),ball([0,-.84,.27],.13),Cp([0,-.68,0],[0,-.82,.03],.13,.15)),Pl([0,-1,0],.935));
 return[...thigh(),P(In(.01,sh,F((x,y,z)=>-.89-y)),SHOE,{r:.4,cl:.4}),P(In(.01,Of(sh,.022),F((x,y,z)=>y+.89)),WHITE,{r:.6,cs:.7}),
  P(U(0,[.13,.21].map((z,i)=>Cp([-.08,-.71-i*.022,z],[.08,-.71-i*.022,z],.024))),WHITE,{r:.7,cs:.45})];
}
function leg2(){
 const foot=U(.035,ball([0,-.86,.01],.1),[-1,0,1].map(i=>Tu(.02,[[i*.04,-.87,.04],[i*.12,-.895,.26],[i*.14,-.9,.36-Math.abs(i)*.03]],[.052,.048,.055])));
 const tag=Xf(Su(.006,Bx([0,0,0],[.09,.13,.018],.012),ball([0,.085,0],.028)),[.17,-.74,.2],[0,.35,.5]);
 return[...thigh(),bone(foot),P(Tu(.01,[[0,-.79,.05],[.1,-.68,.14],[.15,-.69,.2]],.018),INKC,{nl:1,cs:.4}),
  P(tag,'#ffe9a8',{r:.8,cs:.6}),P(Xf(U(0,[-.005,-.055].map(y=>Bx([0,y,.022],[.055,.012,.008],.005))),[.17,-.74,.2],[0,.35,.5]),INKC,{nl:1,cs:.4})];
}
// ---------- the heap: what is left on the floor, under the skull
function pile(){
 const L=[bone(long([-.74,.12,.24],[.06,.15,.52],.07,1.6,[0,0,1])),bone(long([.3,.12,.55],[.78,.13,-.1],.065,1.6,[1,0,0])),
  bone(long([-.62,.12,-.16],[-.3,.14,-.62],.065,1.6)),bone(long([.16,.12,-.58],[.66,.16,-.4],.058,1.5,[0,0,1]))];
 const rib=(at,ry,rz,r)=>bone(Xf(Tu(.02,Array.from({length:6},(_,i)=>{const a=.25+i*.52;return[Math.cos(a)*r,Math.sin(a)*r,0]}),[.04,.052,.056,.055,.05,.038]),at,[0,ry,rz]),{cs:.85});
 L.push(rib([-.38,.02,.16],.6,.12,.34),rib([.42,.02,.18],-.7,-.1,.32),rib([.06,.0,-.34],1.6,.05,.36),rib([-.44,.0,-.26],-.5,0,.28));
 // the pelvis in its sack, a hand still up, the sneaker
 L.push(P(El([.02,.06,.02],[.42,.15,.4]),SACK,{r:.95}),P(Xf(Su(.01,El([0,0,0],[.22,.1,.17]),El([0,.05,0],[.1,.12,.09])),[.5,.18,.26],[.25,.4,-.2]),BONE,{r:.5}));
 L.push(bone(long([-.52,.08,.06],[-.72,.48,.08],.05,1.6)),bone(Xf(hand([0,0,0],1.15),[-.75,.56,.09],[3.05,0,.2])),
  P(Xf(In(.012,U(.08,El([0,0,.05],[.15,.11,.23]),Cp([0,.14,-.06],[0,0,-.04],.11,.13)),Pl([0,-1,0],.08)),[.64,.12,.38],[0,.9,0]),SHOE,{r:.4,cl:.4}),
  P(Xf(El([0,0,0],[.17,.032,.27]),[.665,.045,.4],[0,.9,0]),WHITE,{r:.6,cs:.7}),
  P(Tu(.03,[[-.1,.17,.38],[-.3,.08,.6],[-.22,.05,.72]],[.09,.06,.02]),RED,{r:.8,cs:.75}),
  bone(U(0,[[.22,.07,.68],[-.6,.06,.5],[.5,.06,-.66],[-.08,.06,-.72]].map(p=>ball(p,.07))),{cs:.7}));
 return L;
}
// ---------- the crack it keeps, and a plaster over it
function cracked(){
 const sk=skullForm(),a=crack(sk,[[-.04,1.41,.06],[-.18,1.22,.36],[-.05,1.07,.5],[-.24,.93,.52],[-.14,.84,.55]],.06),b=crack(sk,[[-.18,1.22,.36],[-.42,1.15,.22],[-.52,.98,.2]],.04);
 const strip=a=>In(.008,Of(sk,.04),Xf(Bx([0,0,0],[.2,.062,.4],.03),[.36,1.14,.34],[0,0,a]),F((x,y,z)=>.1-z));
 return[P(U(.012,a,b),VOID,{r:.9,nl:1,cs:.45}),P(U(.01,strip(.65),strip(-.65)),'#e8a06a',{r:.8,cs:.6})];
}
ZADD('rattler',{head:[skull,.022,1050],jaw:[jaw,.018,220,.022],body:[body,.019,1300,.022],arm:[arm,.021,390,.022],leg:[leg,.022,240,.022],leg2:[leg2,.02,260,.022],
 pile:[pile,.023,1500,.024],crack:[cracked,.017,120,.018]});
})();
