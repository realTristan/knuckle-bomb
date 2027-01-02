// The giant kitchen: what stands on the counter and hangs far beyond it. Put together by src/maps/kitchen.ts
const PI=Math.PI,{sin,cos,atan2,hypot,abs}=Math,two=f=>[-1,1].map(f),lie=[-PI/2,0,0];
const STEEL_='#b9c4dc',HOTPINK='#ee2f78',DEEP='#b81e5e',NIGHT='#2a1d47',MAW='#5a0e2c',TONGUE='#ff7aa8',WOOD_='#c9823f',DARKWOOD='#8a5228',BRASS='#ffc02e',RED='#e23a2b',GLASS='#a9e4f5',CRUSTC='#b0662c',CRUMB='#ffe2a0',WHITE='#fffaf0';
const ball=(x,y,z,r)=>Sp([x,y,z],r);
// a pair of eyes that look to +z, at a height, with heavy lids or angry brows
const peepers=(x,y,z,r,brow=0,look=[0,0],col=INK)=>[
 P(U(0,two(s=>El([s*x,y,z],[r,r*1.12,r*.62]))),WHITE,{cl:1,cs:.6}),
 P(U(0,two(s=>El([s*x*.9+look[0]*r,y+look[1]*r,z+r*.55],[r*.42,r*.5,r*.22]))),INK,{cl:1,cs:.45,nl:1}),
 P(U(0,two(s=>Sp([s*x*.9+look[0]*r-r*.14,y+look[1]*r+r*.18,z+r*.76],r*.13))),'#ffffff',{e:1,cs:.35}),
 brow?P(U(0,two(s=>Cp([s*(x+r),y+r*(1.05+brow),z+r*.35],[s*(x-r*.85),y+r*(1.05-brow),z+r*.65],r*.24))),col,{cs:.6}):null];
const banana=(c,R,r,from=-2.6,to=-.55,n=7)=>{const p=[],q=[];for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;p.push([c[0]+cos(a)*R,c[1]+sin(a)*R,c[2]]);q.push(r*(.35+.65*sin(PI*Math.min(.92,Math.max(.08,i/n)))**.7))}return{f:Tu(.05,p,q),a:p[0],b:p[n]}};

// ---------- the jars: a bellied glass, what is in it, a screw lid and a torn label that has seen things
const jar=(H,fill,inside,extra)=>{
 const R=2.75,top=H-1.25,G=U(.5,Cy([0,.05,0],[0,top-.9,0],R,.8),El([0,top*.42,0],[3,top*.42,3]),Cy([0,top-1.1,0],[0,top,0],2.05,.25));
 const low=Bx([0,fill/2,0],[5,fill/2,5],.1),band=Bx([0,fill*.55,3],[2.1,fill*.27,3],.5);
 const tear=U(0,band,Cp([-2,fill*.82,3],[-1.5,fill*.9,3],.35,.05),Cp([1.5,fill*.3,3],[2,fill*.2,3],.4,.05));
 const label=In(.03,Of(G,.2),Su(.03,tear,ball(1.9,fill*.82,2.6,.75),ball(-1.7,fill*.27,2.6,.55)));
 const face=(f,c,o={})=>P(In(.01,Of(G,.27),f),c,{cs:.5,nl:1,...o});
 return[
  P(Su(.03,G,Of(low,-.02)),GLASS,{cl:1}),
  P(In(.03,Of(G,.02),low),inside,{cl:.7,sk:1}),
  ...extra(G),
  P(label,'#fff0d2',{cs:.7}),
  face(U(0,two(s=>El([s*.75,fill*.68,3],[.34,.48,1]))),INK),
  face(U(0,two(s=>ball(s*.75-.12,fill*.68+.17,3.1,.13))),'#ffffff',{e:1,cs:.35}),
  face(Tu(.05,[[-1.15,fill*.47,3],[-.4,fill*.4,3],[.5,fill*.41,3],[1.2,fill*.52,3]],[.15,.19,.19,.15]),INK),
  face(El([.55,fill*.36,3],[.34,.34,1]),TONGUE),
  P(U(.12,Cy([0,top-.15,0],[0,H-.05,0],2.4,.3),[0,1].map(i=>To([0,top+.15+i*.6,0],[0,1,0],2.38,.14))),'#e9b13c',{m:1,cl:.7}),
  P(Di(Cy([0,H-.1,0],[0,H+.14,0],1.7,.12),(x,y,z)=>.03*cos(hypot(x,z)*6),.04),'#ffd766',{m:1,cl:.6}),
  P(U(0,Cp([-1.5,top-1.5,2.1],[-2.25,top*.5,1.75],.17,.1),ball(-2.3,top*.38,1.7,.13)),'#ffffff',{e:1,cs:.6}),
 ];
};
// lumps that press against the glass, in rows
const pressed=(G,rows,n,make)=>U(0,rows.flatMap((y,j)=>ring(n,(a,i)=>{const t=a+j*.6,p=onto(G,[sin(t)*5,y,cos(t)*5],[0,y,0],0);return p[2]>1.6&&abs(p[0])<2.1?null:make(p,t,i+j)})).filter(Boolean));

// one door of a cupboard, x from a to b, its face at z
const door=(a,b)=>{const m=(a+b)/2,w=(b-a)/2;return Su(.15,U(.25,Bx([m,0,2.6],[w,8.1,.45],.3),Bx([m,0,3.0],[w-1.6,6.4,.45],.4)),Su(.1,Bx([m,0,3.35],[w-1.0,7.0,.45],.3),Bx([m,0,3.35],[w-1.9,6.1,1],.3)))};
const handle=(x,y,z)=>U(.15,Tu(.15,[[x,y+1.6,z],[x,y+1.3,z+.9],[x,y-1.3,z+.9],[x,y-1.6,z]],.3),ball(x,y+1.6,z,.5),ball(x,y-1.6,z,.5));
const cupboard=open=>{
 const hole=Bx([3.95,0,2],[3.9,7.8,3.4],.2);
 const box=U(.25,Bx([0,0,0],[8.8,8.8,2.2],.5),Bx([0,8.75,.3],[9.2,.55,2.6],.4),Bx([0,9.25,.5],[9.4,.3,2.9],.25),Bx([0,-8.7,.2],[9.1,.45,2.45],.3));
 const leaf=door(-8.4,-.12),right=door(.12,8.4),swing=f=>open?Xf(Xf(f,[-8.4,0,-2.6]),[8.4,0,2.6],[0,.75,0]):f;
 return[
  P(open?Su(.1,box,hole):box,DARKWOOD,{cl:.35}),
  P(leaf,WOOD_,{cl:.45}),P(swing(right),WOOD_,{cl:.45}),
  P(U(0,handle(-1.5,-3,3.2),swing(handle(1.5,-3,3.2))),BRASS,{m:1,cl:.8,cs:.6}),
  P(U(0,[[-7.9,6],[-7.9,-6]].map(([x,y])=>Cp([x,y+.6,3.1],[x,y-.6,3.1],.28))),BRASS,{m:1,cs:.6}),
  ...open?[
   P(Bx([3.95,0,-1.1],[3.95,7.85,.4],.1),'#140c20',{nl:1}),
   P(U(0,two(s=>El([1.35+s*.65,1.4,.9],[.55,.75,.35]))),'#fff27a',{e:1}),
   P(U(0,two(s=>El([1.35+s*.65-.15,1.35,1.22],[.2,.45,.1]))),INK,{e:1,cs:.5}),
   P(Tu(.1,[[.4,-1,1],[.9,-1.6,1.15],[1.5,-1.2,1.15],[2.1,-1.7,1.15],[2.6,-.9,1]],.14),'#fff6e6',{e:1,cs:.6}),
  ]:[],
 ];
};

const THINGS={
 // ---------- the toaster: twelve by ten, two slots to wait in, and it is hungry. Origin in the middle of its floor
 toaster:[()=>{
  const slot=two(s=>Bx([s*2.5,4.6,0],[1.52,2.6,3.02],.18));
  const B=U(.5,Bx([0,2.62,0],[5.9,2.38,4.86],1.05),El([0,2.35,0],[6.25,2.3,5.15]));
  // three layers that meet and never lie on one another
  const band=(y0,y1,grow)=>In(0,Of(B,grow),Bx([0,(y0+y1)/2,0],[9,(y1-y0)/2,9],.06));
  return[
   P(Su(.08,band(.75,4.0,0),slot),HOTPINK,{cl:.65,cs:1.4}),
   P(Su(.08,band(3.98,5.05,.08),slot),STEEL_,{m:1,cl:.5,cs:1.3}),
   P(band(-.2,.8,.14),STEEL_,{m:1,cl:.6,cs:1.4}),
   // the slots: sooty at the bottom, and the wires that do the work
   P(U(0,two(s=>Bx([s*2.5,1.82,0],[1.55,.22,3.05],.06))),'#3a2440',{nl:1,cs:1.2}),
   P(U(0,two(s=>two(t=>[2.8,3.8].map(y=>Cp([s*2.5+t*1.5,y,-2.6],[s*2.5+t*1.5,y,2.6],.17))))),'#ff8a2a',{e:1,nl:1}),
  ]},2600,{cell:.16,ink:.07}],
 // the front of it: a dial for a nose, and it has been eyeing that bread
 toaster_face:[()=>{
  const M=Tu(.1,[[-1.75,1.75,5.1],[-.95,1.2,5.12],[0,1.05,5.14],[.95,1.2,5.12],[1.75,1.75,5.1]],[.2,.48,.58,.48,.2]);
  return[
   ...peepers(.85,3.95,4.98,.72,.32,[0,-.25]),
   P(U(.05,Cy([0,2.55,4.75],[0,2.55,5.4],.78,.16),Cy([0,2.55,5.2],[0,2.55,5.55],.55,.14)),STEEL_,{m:1,cl:.7,cs:.8}),
   P(U(0,ring(5,(a,i)=>{const t=(i-2)*.8;return Sp([sin(t)*1.05,2.55+cos(t)*1.05,5.08],.14)})),INK,{cs:.6,nl:1}),
   P(Xf(Bx([0,.2,0],[.11,.38,.08],.05),[0,2.55,5.58],[0,0,-.7]),RED,{cl:.8,cs:.6}),
   P(Su(.05,M,Bx([0,0,3.9],[4,4,1],.1)),MAW,{cl:.3}),
   P(U(0,[-1.15,-.6,0,.6,1.15].map((x,i)=>Cp([x,1.66-.24*(1-abs(x)/1.6),5.45],[x*.96,1.24-.2*(1-abs(x)/1.6)+(i==3?-.12:0),5.55],.22,.07))),WHITE,{cl:.7,cs:.8}),
   P(U(.2,El([.45,.78,5.45],[.75,.26,.45]),El([.9,.55,5.65],[.52,.34,.26])),TONGUE,{cl:.9}),
   // the two tracks the levers run in
   P(U(0,two(s=>Bx([s*2.5,2.75,4.9],[.26,1.5,.16],.12))),INK,{nl:1}),
  ]},1100,{cell:.085,ink:.065}],
 // feet, a cord that gave up, and the crumbs of many breakfasts
 toaster_bits:[()=>[
   P(U(0,two(s=>two(t=>Cy([s*4.6,0,t*3.7],[s*4.6,.42,t*3.7],.8,.15)))),NIGHT,{cl:.4}),
   P(Tu(.1,[[1,1.1,-4.7],[1.4,.4,-6],[3.4,.28,-6.6],[5,.28,-6],[5.6,.28,-7.4],[4.4,.28,-8.2]],.27),INK,{cl:.4}),
   P(U(.15,Bx([4,.5,-8.3],[.55,.42,.45],.2),two(s=>Cp([3.5,.5+s*.17,-8.3],[2.8,.5+s*.17,-8.35],.1))),BRASS,{cl:.5}),
   P(U(0,[[-5.2,.16,5.6,.26],[-4.3,.14,6,.18],[3.9,.2,5.9,.28],[5.9,.14,4.8,.2]].map(([x,y,z,r])=>ball(x,y,z,r))),CRUSTC,{cs:.8}),
  ],500,{cell:.09,ink:.05}],
 // the way up is the bread board. Origin at its foot, it climbs five in ten towards +x
 board:[()=>{
  const a=atan2(1,2),T=1.4,up=Bx([0,5,0],[20,5,6],.05),at=f=>Xf(f,[5+sin(a)*T/2,2.5-cos(a)*T/2,0],[0,0,a]);
  const slab=Su(.08,Bx([0,0,0],[5.7,T/2,1.95],.35),[-3.4,-.4,2.6].map(x=>two(s=>Bx([x,T/2,s*.9],[.07,.1,.55],.05))),To([-4.9,T/2,0],[0,1,0],.55,.16));
  return[
   P(In(.04,at(slab),up),'#e0a55e',{cl:.35,cf:(x,y,z)=>abs(z)>1.45?'#b9733a':(((z*1.7+.35*sin(x*.9))%1+1)%1<.14?'#cf9050':'#e0a55e')}),
   // cleats to climb by, and what is left of a loaf
   P(In(.04,at(U(0,[-2,1,3.9].map(x=>Cp([x,T/2,-1.7],[x,T/2,1.7],.15)))),up),DARKWOOD,{cl:.3}),
   P(at(U(0,[[-3,.75,1.2,.24],[-1.1,.74,-1.3,.17],[2,.76,.5,.2],[4.6,.75,-.8,.26]].map(([x,y,z,r])=>Di(El([x,y,z],[r,r*.6,r]),(a,b,c)=>.03*sin(a*21)*sin(c*17),.04)))),CRUMB,{cs:.5}),
  ]},600,{cell:.08,ink:.06}],
 // a slice, lying flat, its dome to -z. Scorched on both sides, and not happy about it
 toast:[()=>{
  const out=[[-1.15,-2.65],[1.15,-2.65],[1.12,.9],[1.3,1.35],[1.3,2.0],[.95,2.55],[.35,2.72],[0,2.6],[-.35,2.72],[-.95,2.55],[-1.3,2.0],[-1.3,1.35],[-1.12,.9]];
  const S=Xf(Poly(out,.25,.2),[0,0,0],lie),in_=Xf(Poly(out.map(([x,y])=>[x*.82,y*.88]),1,.2),[0,0,0],lie);
  const on=(s,f)=>In(.01,Of(S,.05),f,Bx([0,s,0],[3,.6,4],.01));
  return[
   P(S,CRUSTC,{cl:.25}),
   P(In(.02,Of(S,.03),in_),'#ffd27a',{cs:.8}),
   ...two(s=>[
    P(on(s*.7,U(0,two(t=>El([t*.46,s*.3,-.7],[.26,.5,.36])))),INK,{cs:.5,nl:1}),
    P(on(s*.7,U(0,two(t=>Cp([t*.85,s*.3,-1.55],[t*.22,s*.3,-1.18],.11)),Tu(.04,[[-.65,s*.3,1.05],[-.25,s*.3,.6],[.25,s*.3,.6],[.65,s*.3,1.05]],.14))),'#6b3416',{cs:.5,nl:1}),
    P(on(s*.7,U(.1,El([-.75,s*.3,-2],[.3,.5,.22]),El([.7,s*.3,1.8],[.38,.5,.3]),El([.35,s*.3,2],[.2,.5,.2]))),'#d98a3a',{cs:.5,nl:1}),
   ]).flat(),
  ]},500,{cell:.06,ink:.06}],
 // the lever: a fat chrome arm out of the track, with a red knob
 lever:[()=>[
  P(U(.15,Bx([0,0,-.28],[.5,.17,.25],.1),Cp([0,0,-.25],[0,0,.2],.2),Bx([0,0,.1],[.72,.16,.14],.12)),STEEL_,{m:1,cl:.6}),
  P(El([0,.02,.38],[1.02,.34,.34]),RED,{cl:1}),
  P(U(0,Cp([-.62,.18,.62],[-.2,.24,.68],.07,.05)),'#ffffff',{e:1,cs:.6}),
 ],240,{cell:.05,ink:.05}],

 // ---------- the tap: a swan of a mixer over the sink. Origin at its foot, the mouth at x 11
 tap:[()=>{
  const neck=spline([[0,1.2,0],[0,5,0],[.2,9,0],[1.6,11.8,0],[4.6,13,0],[8,12.9,0],[10.4,12,0],[11,10.9,0]],3);
  const head=U(.4,El([10.85,11.35,0],[1.15,1.15,1.05]),Cy([11,11.3,0],[11,10.15,0],.8,.18,.95));
  const cross=(c,s)=>P(U(.15,ring(4,a=>U(.1,Cp([0,3.3,s*2.1],[cos(a)*1.05,3.3+sin(a)*1.05,s*2.1],.24),Sp([cos(a)*1.12,3.3+sin(a)*1.12,s*2.1],.36))),Cy([0,3.3,s*1.75],[0,3.3,s*2.45],.46,.18)),c,{cl:.9,cs:.6});
  return[
   P(U(.6,Cy([0,0,0],[0,.55,0],1.5,.2),Cy([0,.3,0],[0,4.2,0],1.05,.3,.75),El([0,3.3,0],[1.15,1.1,1.25]),Tu(.15,neck,neck.map((_,i)=>.72-.14*sin(PI*i/(neck.length-1)))),head),STEEL_,{m:1,cl:.8}),
   P(U(0,two(s=>Cy([0,3.3,s*.8],[0,3.3,s*1.85],.36,.08))),STEEL_,{m:1,cl:.7}),
   cross(RED,1),cross('#2f8df6',-1),
   P(U(0,To([11,10.2,0],[0,1,0],.86,.17),Cy([11,10,0],[11,10.5,0],.7,.08)),'#8d97b4',{m:1,cl:.6,cs:.7}),
   // it looks down its nose at you
   ...two(s=>[P(El([11.35,11.75,s*.82],[.42,.48,.32]),WHITE,{cl:1,cs:.6}),P(El([11.55,11.65,s*1.07],[.2,.25,.13]),INK,{cs:.45,nl:1}),
    P(Cp([10.75,12.45,s*.85],[11.85,12.05,s*.95],.17),'#8d97b4',{m:1,cs:.6})]).flat(),
   // limescale, and the one drip it will never stop
   P(Di(U(.2,[[11.75,10.55,.4,.3],[11.55,10.25,-.55,.26],[10.3,10.45,.6,.24],[1.25,.6,.7,.42],[.4,.62,1.35,.34],[-.9,.6,-1.0,.4]].map(([x,y,z,r])=>ball(x,y,z,r))),(x,y,z)=>.06*sin(x*13)*sin(y*15)*sin(z*11),.07),'#e9f2d8',{cs:.6}),
   P(U(.2,ball(11.15,9.25,.35,.34),Cp([11.15,9.4,.35],[11.1,10.1,.3],.18,.05)),'#6fd8ff',{cl:1,cs:.6}),
  ]},2200,{cell:.09,ink:.07}],

 // ---------- the blender: a chunky ring, four glass ribs to walk between, a lid rim with a lip. Origin in the middle
 blender:[()=>{
  const c=[0,1,2,3].map(i=>PI/4+i*PI/2),at=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
  const rib=a=>Tu(.2,[at(a,5,.9),at(a,4.85,4),at(a,4.95,8),at(a,5.25,11)],[.58,.46,.44,.56]);
  const turn=(a,f)=>Xf(Array.isArray(f)?U(0,f):f,[0,0,0],[0,a,0]);
  return[
   P(To([0,.02,0],[0,1,0],5.05,.3),HOTPINK,{cl:.6}),
   P(U(0,c.map(a=>U(.25,Cy(at(a,5,0),at(a,5,.75),1.05,.22,.95),Cy(at(a,5,.6),at(a,5,1.4),.82,.25,.6)))),HOTPINK,{cl:.65}),
   P(U(0,c.map(a=>turn(a,[-.48,0,.48].map(x=>El([x,.42,6.02-abs(x)*.25],[.2,.2,.17]))))),'#fff0d2',{cl:.8,cs:.5}),
   P(U(0,c.map(a=>turn(a,El([0,.9,5.92],[.13,.1,.1])))),'#8dff3c',{e:1,cs:.4}),
   P(U(0,c.map(rib)),GLASS,{cl:1}),
   // measuring marks, long and short
   P(U(0,[c[0],c[3]].map(a=>turn(a,[2,3,4,5,6,7,8,9].map((y,i)=>Cp([-(i%2?.18:.36),y,5.38],[i%2?.18:.36,y,5.38],.09))))),'#ffffff',{cs:.5,nl:1}),
   P(U(0,c.map(a=>turn(a,Cp([.28,2.2,5.16],[.28,9.2,5.2],.09)))),'#ffffff',{e:1,cs:.5}),
   P(U(.35,To([0,11.15,0],[0,1,0],5.25,.42),To([0,10.7,0],[0,1,0],5.2,.2),turn(PI/2,U(.4,Cp([0,11.15,5.2],[0,11.55,6.4],.62,.3),El([0,11.1,5.4],[1.3,.4,.6])))),HOTPINK,{cl:.65}),
   // the handle of the jug
   P(turn(c[2],U(.3,Tu(.3,[[0,10.6,5.4],[0,10.3,6.7],[0,8.6,7.1],[0,6.4,6.7],[0,5.6,5.1]],[.44,.44,.46,.42,.38]))),HOTPINK,{cl:.65}),
   // the last smoothie, still on the wall, and somebody watching from the rim
   P(turn(c[1],U(.25,El([0,6.6,5.25],[.75,.8,.38]),El([.35,7.35,5.2],[.38,.38,.3]),Cp([-.25,6.2,5.35],[-.25,4.9,5.3],.2,.16),Cp([.3,6.2,5.35],[.3,5.5,5.3],.17,.14))),'#ff6fb0',{cl:.9,cs:.6}),
   ...peepers(.72,11.4,5.45,.6,.35,[0,-.3]).filter(Boolean).map(p=>({...p,f:turn(c[0],p.f)})),
  ]},3200,{cell:.095,ink:.06}],
 // what turns: four bent blades and a hub that means it. Origin on the axis
 blades:[()=>{
  const B=Poly([[.35,-.42],[1.8,-.72],[3.2,-.72],[4.4,.5],[3.0,.12],[1.7,.42],[.35,.45]],.1,.05);
  const each=f=>U(0,ring(4,a=>Xf(Xf(f,[0,0,0],[0,0,.085]),[0,0,0],[0,a,0])));
  return[
   P(each(Xf(B,[0,0,0],lie)),STEEL_,{m:1,cl:.8}),
   P(each(Tu(.02,[[.9,.1,.5],[2.2,.1,.62],[3.2,.1,.6],[3.95,.1,0]],[.04,.08,.08,.03])),'#ffffff',{e:1,cs:.5}),
   P(U(.15,Cy([0,-.18,0],[0,.35,0],.85,.15,.7),El([0,.35,0],[.62,.42,.62])),NIGHT,{cl:.7}),
   P(U(0,two(s=>El([s*.26,.68,.18],[.2,.13,.2]))),'#ffe23d',{e:1,cs:.6}),
   P(U(0,two(s=>Cp([s*.5,.85,.0],[s*.08,.75,.3],.08))),HOTPINK,{cs:.6}),
   P(Xf(Poly(ring(8,(a,i)=>[sin(a)*(i%2?.12:.5),cos(a)*(i%2?.12:.5)]),.03,.01),[3.9,.6,-.1],[-.9,0,0]),'#ffffff',{e:1,cs:.5}),
  ]},700,{cell:.05,ink:.05}],

 // ---------- the sink: a rolled steel lip round the basin, in the same cells as ever. Origin in its middle
 sink:[()=>{
  // a thin wall under a fat rolled lip, round at the corners: one U to the west, two hooks to the east
  const run=pts=>U(.25,Tu(.3,pts.map(([x,z])=>[x,1.5,z]),.57),Tu(.3,pts.map(([x,z])=>[x,.3,z]),.42),pts.slice(1).map(([x,z],i)=>Cp([(x+pts[i][0])/2,.4,(z+pts[i][1])/2],[(x+pts[i][0])/2,1.4,(z+pts[i][1])/2],.4)),pts.slice(1).map(([x,z],i)=>{const[u,v]=pts[i];return Bx([(x+u)/2,.85,(z+v)/2],[abs(x-u)/2+.32,.75,abs(z-v)/2+.32],.3)}));
  const W=U(0,run([[-2.4,-8],[-9.7,-8],[-10.5,-7.2],[-10.5,7.2],[-9.7,8],[-2.4,8]]),two(s=>run([[3.4,s*8],[9.7,s*8],[10.5,s*7.2],[10.5,s*3.9]])));
  const sponge=Di(Bx([-10.5,2.55,4.6],[.62,.5,1.35],.35),(x,y,z)=>.09*Math.max(0,sin(x*9)*sin(y*8+1)*sin(z*7)),.1);
  return[
   P(W,STEEL_,{m:1,cl:.5}),
   P(U(0,two(s=>[Cp([-9,2,s*7.9],[-4,2,s*7.9],.07),Cp([5,2,s*7.9],[8.5,2,s*7.9],.07)])),'#ffffff',{e:1,cs:.7}),
   // the drain with its strainer
   P(U(0,To([0,.1,0],[0,1,0],1.35,.17),Bx([0,.08,0],[1.35,.06,.09],.03),Bx([0,.08,0],[.09,.06,1.35],.03),To([0,.08,0],[0,1,0],.7,.08),ball(0,.12,0,.28)),'#8d97b4',{m:1,cl:.6,cs:.7}),
   P(Cy([0,.01,0],[0,.06,0],1.3,.02),'#3a2f55',{nl:1}),
   // a sponge that has given up, and the soap it left behind
   P(sponge,'#ffd42a',{cl:.15,cs:.7}),
   P(Bx([-10.5,2.1,4.6],[.66,.15,1.4],.1),'#2fb56b',{cl:.2,cs:.7}),
   P(U(0,two(s=>El([-9.9,2.7,4.6+s*.45],[.18,.24,.22]))),WHITE,{cs:.5}),
   P(U(0,two(s=>El([-9.72,2.62,4.6+s*.45],[.07,.11,.1]))),INK,{cs:.4,nl:1}),
   P(U(.5,El([-8.6,.03,4.4],[1.5,.12,1.1]),El([-7.6,.03,5.4],[1.1,.11,.9]),El([-9.2,.03,5.9],[.8,.1,.7]),El([-9.9,1.2,4.9],[.3,.9,.35])),'#d9f6ff',{cl:1,cs:.7}),
   P(U(0,[[-8.9,.35,4.1,.42],[-8.2,.22,4.9,.26],[-7.4,.28,5.7,.33],[-10.1,3.15,5.4,.24]].map(([x,y,z,r])=>ball(x,y,z,r))),'#eefcff',{cl:1,cs:.6}),
  ]},2200,{cell:.085,ink:.07}],

 // ---------- the cutlery. One fork, forged in one piece, and the pea that met it. Origin at (wx -10.35, wz -12)
 fork:[()=>{
  const out=[[-7.1,.75],[-6.2,.95],[-4.8,.55],[-2,.72],[1.2,.98],[2.6,.62],[3.4,.75],[3.9,1.55],[4.5,1.92],[5.1,1.9],[5.1,-1.9],[4.5,-1.92],[3.9,-1.55],[3.4,-.75],[2.6,-.62],[1.2,-.98],[-2,-.72],[-4.8,-.55],[-6.2,-.95],[-7.1,-.75]];
  const body=U(.35,Xf(Poly(out,.4,.34),[0,.45,0],lie),El([-6.85,.45,0],[.85,.46,.98]));
  const tines=[-1.5,-.5,.5,1.5].map(q=>Tu(.08,[[4.6,.45,q*1.08],[5.9,.36,q*1.1],[6.9,.46,q*1.08],[7.6,.82,q*1.02]],[.42,.34,.24,.06]));
  const pz=.54,py=.95,pea=ball(6.25,py,pz,.86);
  return[
   P(U(.22,body,tines),STEEL_,{m:1,cl:.7}),
   P(U(.05,To([-6.6,.9,0],[0,1,0],.42,.13),Tu(.05,[[-6.15,.88,0],[-5.4,.9,.28],[-4.7,.86,0],[-5.2,.88,-.2]],.11),Tu(.05,[[-1,.84,0],[1,.86,0]],.1),[-1,1].map(s=>Tu(.05,[[-3.8,.83,s*.18],[-1.5,.85,s*.4],[1.4,.86,s*.2]],[.07,.11,.07]))),'#e8eefc',{m:1,cl:.8,cs:.6}),
   P(pea,'#7ed63a',{cl:.7}),
   P(U(0,two(s=>El([6.0+s*.27,py+.66,pz+.4],[.23,.27,.2]))),WHITE,{cl:1,cs:.4}),
   P(U(0,two(s=>ball(6.0+s*.25,py+.68,pz+.6,.085))),INK,{cs:.35,nl:1}),
   P(In(.01,Of(pea,.04),El([6.05,py+.05,pz+.9],[.24,.3,.4])),INK,{cs:.4,nl:1}),
   P(Cp([6.75,py+.55,pz+.5],[6.9,py+.25,pz+.66],.1,.05),'#a9e9ff',{cl:1,cs:.45}),
  ]},1500,{cell:.07,ink:.07}],
 // the chef knife stands on its edge. Origin at (wx -4, wz 17.5), the point to +x
 knife:[()=>{
  const blade=Poly([[-2.2,1.98],[4,1.98],[5.5,1.85],[6.45,1.58],[5.6,1.08],[4.3,.52],[2.6,.14],[.6,0],[-2.2,.02]],.24,.16);
  const grip=Poly([[-5.9,1.86],[-5.2,2],[-3.6,1.84],[-2.1,2],[-2.1,.2],[-3,.4],[-4.2,.14],[-5.3,.02],[-6,.3]],.52,.34);
  const jam=U(.25,El([2.6,1.45,0],[1.1,.48,1]),El([3.7,1.6,0],[.65,.3,1]),Cp([2.2,1.3,0],[2.15,.55,0],.2,.24),Cp([3,1.25,0],[3.05,.85,0],.16,.18),El([4.6,1.45,0],[.3,.2,1]));
  return[
   P(blade,STEEL_,{m:1,cl:.8}),
   P(In(.02,Of(blade,.025),U(0,Tu(.02,[[-1.6,.5,0],[1,.45,0],[3.4,.8,0],[5.2,1.4,0]],.09),Bx([0,.4,0],[.01,.01,1],.01))),'#eef3ff',{cl:1,cs:.6}),
   P(U(.15,Bx([-2.05,1,0],[.32,1,.58],.25),El([-1.95,1,0],[.42,.75,.4])),'#8d97b4',{m:1,cl:.7}),
   P(grip,DARKWOOD,{cl:.55,cf:(x,y,z)=>(((y*2.4+.4*sin(x*1.4))%1+1)%1<.16?'#6d3c1c':'#8a5228')}),
   P(U(0,[-4.9,-3.8,-2.8].map(x=>two(s=>Cy([x,1.05,s*.4],[x,1.05,s*.6],.26,.07)))),BRASS,{m:1,cl:.9,cs:.55}),
   P(In(.02,Of(blade,.09),jam),'#d6214f',{cl:1,cs:.7}),
   P(U(0,two(s=>two(t=>El([2.75+t*.34,1.55,s*.36],[.2,.25,.11])))),WHITE,{cl:1,cs:.45}),
   P(U(0,two(s=>two(t=>ball(2.72+t*.32,1.53,s*.47,.08)))),INK,{cs:.35,nl:1}),
  ]},1100,{cell:.065,ink:.065}],
 // one spoon with a real bowl and a neck, and breakfast still in it. Origin at (wx 33.5, wz 2), the bowl at x 4.5
 spoon:[()=>{
  const neck=spline([[-5.9,.46,0],[-4,.56,0],[-1.6,.38,0],[.6,.4,0],[1.7,.66,0],[2.7,.8,0]],3);
  const out=El([4.55,.86,0],[2.5,.9,2.12]),bowl=Su(.15,out,El([4.6,1.5,0],[2.12,1.12,1.74]),Bx([4.5,2.15,0],[4,1,4],.1));
  const yog=U(.35,El([4.75,.68,.05],[1.6,.45,1.25]),El([4.7,1.05,0],[.9,.4,.75]),Tu(.2,[[4.7,1.25,0],[4.9,1.65,.05],[4.65,1.95,.1],[4.4,1.85,.1]],[.34,.24,.13,.07]));
  return[
   P(U(.4,bowl,Tu(.2,neck,neck.map((_,i)=>{const t=i/(neck.length-1);return .6-.3*sin(PI*Math.min(1,t*1.15))**.7+(t>.85?.08:0)})),El([-6.05,.46,0],[.98,.44,.82])),STEEL_,{m:1,cl:.75}),
   P(U(.05,To([-6.05,.88,0],[0,1,0],.4,.11),Tu(.05,[[-5.4,.88,0],[-3.6,.9,0]],.09)),'#e8eefc',{m:1,cl:.8,cs:.6}),
   P(yog,'#fff4e8',{cl:.9}),
   P(U(.15,Cp([6.5,1.05,1.0],[6.95,.75,1.35],.24,.2),El([7.1,.1,1.65],[.5,.14,.42])),'#fff4e8',{cl:.9,cs:.6}),
   P(U(0,two(s=>El([4.7+s*.36,1.4,.68],[.2,.25,.15]))),INK,{cl:1,cs:.45,nl:1}),
   P(U(0,two(s=>ball(4.65+s*.36,1.5,.83,.065))),'#ffffff',{e:1,cs:.35}),
   P(U(0,[[3.9,1.12,-.35,.24],[5.5,1.05,.45,.2],[5.3,1.1,-.7,.17]].map(([x,y,z,r])=>ball(x,y,z,r))),'#e23a5a',{cl:1,cs:.6}),
  ]},1300,{cell:.065,ink:.065}],

 // ---------- a stove knob: fluted bakelite in a chrome collar, and the pointer to +z
 knob:[()=>{
  const body=Di(Cy([0,.28,0],[0,1.55,0],1.08,.3,.94),(x,y,z)=>y<1.35?.05*(1-abs(sin(atan2(z,x)*7))):0,.07);
  const fl=(x,z,s)=>Xf(Poly([[-.2,-.1],[-.14,-.26],[.06,-.3],[.22,-.16],[.2,.06],[.06,.36],[.04,.1],[-.08,.18],[-.22,.08]],.04,.015),[x,1.57,z],lie,s);
  return[
   P(U(.12,Cy([0,0,0],[0,.24,0],1.3,.09),To([0,.28,0],[0,1,0],1.14,.1)),STEEL_,{m:1,cl:.8}),
   P(body,'#3b2a3f',{cl:.85}),
   P(U(.12,Bx([0,1.6,.1],[.17,.14,.86],.12),El([0,1.6,.92],[.25,.17,.2])),HOTPINK,{cl:.8,cs:.7}),
   P(U(0,fl(-.56,.28,1),fl(.52,-.34,1.35)),'#ff8a1f',{e:1,cs:.45}),
   P(In(.02,Of(body,.03),U(.12,El([.78,1.5,.55],[.28,.3,.3]),Cp([.9,1.5,.6],[.9,1.05,.6],.07,.12))),'#8a6a2a',{cl:1,cs:.6}),
  ]},550,{cell:.045,ink:.05}],

 // ---------- the HOT sign: a wooden spoon and a whisk hold a scorched tin up. Front to +z, the word goes at y 3
 sign:[()=>{
  const plate=Su(.05,Bx([0,3,0],[2.78,.9,.08],.07),ball(2.85,3.95,0,.28),ball(-2.75,2.05,0,.22));
  const blaze=U(.18,El([0,4.15,-.02],[.5,.42,.2]),Tu(.12,[[0,4.3,-.02],[.2,4.75,-.02],[-.05,5.15,-.02]],[.34,.18,.02]),Cp([-.25,4.2,-.02],[-.62,4.72,-.02],.2,.02),Cp([.3,4.15,-.02],[.66,4.5,-.02],.18,.02));
  return[
   P(plate,'#ffc93a',{cl:.4}),
   P(Su(.02,In(0,Of(plate,.025),Bx([0,3,0],[4,2,.3],.02)),Bx([0,3,0],[2.56,.7,1],.1)),INK,{nl:1,cs:.7}),
   P(In(.01,Of(plate,.045),U(.2,El([-2.4,3.72,0],[.55,.32,.5]),El([-1.85,3.88,0],[.32,.2,.5]),El([2.5,2.28,0],[.48,.35,.5]),El([1.9,2.14,0],[.3,.18,.5]))),'#5a3320',{cs:.5,nl:1}),
   P(U(0,two(s=>two(t=>ball(s*2.42,3+t*.52,.09,.1)))),STEEL_,{m:1,cs:.4}),
   P(U(.14,Cp([2.3,0,0],[2.3,2,-.16],.17,.15),Cp([2.3,2,-.16],[2.3,3.5,-.22],.15,.2),El([2.35,4.3,-.2],[.58,.8,.2])),'#d99a55',{cl:.4,cs:.7}),
   P(U(.1,Cy([-2.3,0,0],[-2.3,.75,0],.22,.06),ball(-2.3,.08,0,.26)),HOTPINK,{cl:.7,cs:.6}),
   P(U(.05,To([-2.3,.8,0],[0,1,0],.2,.09),[0,1,2,3].map(i=>{const a=i*PI/4,X=cos(a),Z=sin(a)*.45;return Tu(.02,[[-2.3,.8,0],[-2.3+X*.5,1.35,Z*.5],[-2.3+X*.72,2.05,-.08+Z*.72],[-2.3+X*.5,2.6,-.2+Z*.5],[-2.3,2.8,-.2]],.095)})),STEEL_,{m:1,cl:.8,cs:.6}),
   // the flame that did the scorching
   P(blaze,'#ff6a1e',{e:1,cs:1.2}),
   P(El([0,4.22,.14],[.4,.34,.14]),'#ffd42a',{e:1,nl:1}),
   P(U(0,two(s=>El([s*.15,4.3,.29],[.09,.13,.06]))),INK,{e:1,nl:1,cs:.8}),
   P(Tu(.02,[[-.19,4.1,.28],[0,4.02,.3],[.19,4.12,.28]],.055),INK,{e:1,nl:1,cs:.9}),
  ]},1500,{cell:.045,ink:.04}],

 // ---------- jars: pickles, beans, sweets
 pickles:[()=>jar(9,6.2,'#a8d64a',G=>[
  P(pressed(G,[1.5,4.4],7,(p,t,i)=>{const o=(i%3-1)*.28;return Cp([p[0]*1.0,p[1]-.95,p[2]],[p[0]*.99+o*cos(t),p[1]+.95,p[2]*.99-o*sin(t)],.62,.55)}),'#5f9a2a',{cl:.8,sk:1,cs:.8}),
 ]),1600,{cell:.1,ink:.08}],
 beans:[()=>jar(7,4.4,'#f2c98a',G=>[
  P(pressed(G,[.9,2.3,3.7],9,(p,t,i)=>Xf(El([0,0,0],[.74,.52,.45]),[p[0],p[1],p[2]],[0,t,(i%4-1.5)*.6])),'#d2502e',{cl:.8,sk:1,cs:.8}),
 ]),1600,{cell:.09,ink:.08}],
 sweets:[()=>jar(9.5,6.6,'#ffd0e4',G=>['#ff4fa0','#ffcb1f','#4be1ff'].map((c,k)=>
  P(pressed(G,[[1,5.4],[2.5,6.6],[4]][k],8,p=>ball(p[0],p[1],p[2],.75)),c,{cl:1,sk:k?0:1,cs:.8}))),1600,{cell:.1,ink:.08}],

 // ---------- the wall cupboards, far off. Origin in their middle, the doors to +z. One has somebody at home
 cupboard:[()=>cupboard(false),900,{cell:.17,ink:.14}],
 cupboard_open:[()=>cupboard(true),1100,{cell:.17,ink:.14}],

 // ---------- the fridge, thirty wide and sixty high. Origin at its foot, doors to +z
 fridge:[()=>{
  const B=Su(.4,Bx([0,30,0],[15,30,8],4.5),Bx([0,27,8],[20,.35,.9],.2));
  const front=(x,y,f)=>Xf(f,[x,y,8]),paper=Xf(Poly([[-4.6,-5.6],[4.4,-5.2],[4.8,5],[2,5.6],[-4.3,5.2]],.25,.1),[-5,37,8.05],[0,0,.05]);
  const draw=(f,c)=>P(In(.02,Of(paper,.08),f),c,{cs:.35,nl:1});
  const mag=(x,y,turn)=>{const b=banana([0,2.6,0],3,.85);return[P(Xf(b.f,[x,y,8.6],[0,0,turn]),'#ffd42a',{cl:.6,cs:.6}),P(Xf(U(0,ball(...b.a,.34),ball(...b.b,.34)),[x,y,8.6],[0,0,turn]),'#6b4416',{cs:.5})]};
  return[
   P(B,'#a9ecdb',{cl:.75}),
   P(Bx([0,1,.3],[14,1.2,7.6],.5),'#3a2f66'),
   P(U(0,[[42,9.5],[17,5.5]].map(([y,h])=>U(.6,Cp([11,y-h,10],[11,y+h,10],1),[-1,1].map(s=>Cp([11,y+s*(h-1),10],[11,y+s*(h-1),7.6],.75))))),STEEL_,{m:1,cl:.8}),
   P(U(0,front(-4,52,U(.5,El([0,0,0],[5,1.3,.5]),El([0,0,0],[2,2,.5])))),STEEL_,{m:1,cl:.8}),
   // the note: a monke with his tongue out, signed with a scribble
   P(paper,'#fffdf2',{cs:.6}),
   draw(U(.4,El([-5,38,8],[2.6,2.5,1]),two(s=>El([-5+s*2.8,38.4,8],[.9,1,1]))),'#8a4a22'),
   draw(U(.4,El([-5,37.1,8],[2,1.5,2]),two(s=>El([-5+s*.8,38.6,8],[.9,1,2])),two(s=>El([-5+s*2.9,38.4,8],[.4,.5,2]))),'#ffc58f'),
   draw(U(0,El([-5.8,38.8,8],[.35,.5,3]),Tu(.05,[[-4.6,38.7,8],[-4,39,8],[-3.5,38.7,8]],.18),Tu(.05,[[-6.4,36.8,8],[-5,36.2,8],[-3.6,36.8,8]],.18),Tu(.1,[[-7.8,32.8,8],[-6.6,33.5,8],[-5.6,32.7,8],[-4.4,33.4,8],[-2.6,32.9,8]],.16),Tu(.05,[[-7,40.9,8],[-5,41.6,8],[-3,40.9,8]],.2)),INK),
   draw(U(.2,El([-4.4,35.6,8],[.6,.9,3]),El([-4.4,36.2,8],[.7,.35,3])),'#ff5a8f'),
   P(front(-8.8,42.2,ball(0,0,.6,.85)),RED,{cl:1}),
   ...mag(.6,43,-.5),...mag(-1,31.5,.35),...mag(4,16,2.4),
  ]},2200,{cell:.28,ink:.16}],

 // ---------- the window. Origin in its middle, on the wall
 window:[()=>{
  const open=Bx([0,0,0],[15.4,9.4,4],.6);
  const frame=U(.4,Su(.3,Bx([0,0,.5],[17,11,.8],.7),open),Su(.2,Bx([0,0,1.1],[16.2,10.2,.55],.4),open));
  const curtain=s=>U(.5,[0,1,2].map(i=>Tu(.4,[[s*(17+i*2.2),11.6,1.9],[s*(18.4+i*1.8),5,2+i%2*.4],[s*(21+i*.5),-2.6,2],[s*(19.4+i*1.6),-7,2+i%2*.3],[s*(18.6+i*2.2),-11.5,1.8]],[1.4,1.25,.6,1.15,1.35])),Cp([s*17,11.6,1.8],[s*21.6,11.6,1.8],1.1));
  const sun=U(0,ball(8.5,4.6,.5,2.5)),rays=ring(9,a=>Cp([8.5+cos(a)*2.9,4.6+sin(a)*2.9,.55],[8.5+cos(a)*4,4.6+sin(a)*4,.55],.45,.12));
  const cactus=U(.4,Cp([-8,-8.6,1.9],[-8,-3.2,1.9],1.35,1.2),Tu(.3,[[-8,-6.6,1.9],[-10.2,-6.2,1.9],[-10.4,-4.2,1.9]],[.65,.6,.65]),Tu(.3,[[-8,-5.6,1.9],[-6,-5.2,1.9],[-5.8,-3,1.9]],[.6,.55,.62]));
  return[
   P(frame,CREAM,{cl:.4}),
   P(Bx([0,0,.1],[15.8,9.8,.25],.1),'#8fdcf7',{e:1}),
   P(U(0,[[-9,2,3.2],[-6,2.6,2.4],[-3.4,1.8,2],[4,-4,2.6],[7,-3.4,2]].map(([x,y,r])=>El([x,y,.3],[r,r*.7,.25]))),'#ffffff',{e:1}),
   P(U(.15,Bx([0,0,.55],[.5,9.6,.35],.25),Bx([0,0,.55],[15.6,.5,.35],.25)),CREAM,{cl:.4}),
   P(sun,'#ffd42a',{e:1,cs:.7}),P(U(0,rays),'#ffb01f',{e:1,cs:.6}),
   P(U(0,two(s=>El([8.5+s*.85,5.2,2.9],[.36,.52,.3]))),INK,{e:1,cs:.4}),
   P(In(.02,Of(sun,.1),Tu(.05,[[6.9,3.9,3],[8.5,3.1,3],[10.1,4,3]],.28)),INK,{e:1,cs:.4}),
   P(U(.4,Bx([0,-11.4,1.5],[18,.7,1.9],.55),Bx([0,-12.2,.8],[16.5,.5,1],.35)),CREAM,{cl:.4}),
   // a cactus that has never once been watered
   P(Su(.25,cactus,[-.55,.55].map(x=>Cp([-8+x,-8,3.35],[-8+x,-4,3.25],.14))),'#37b866',{cl:.4,cs:.7}),
   P(U(.3,Cy([-8,-10.8,1.9],[-8,-8.4,1.9],1.5,.2,2),Cy([-8,-8.7,1.9],[-8,-7.9,1.9],2.2,.25)),'#e2682f',{cl:.5,cs:.7}),
   P(U(.15,ring(5,a=>ball(-8+cos(a)*.6,-1.9+sin(a)*.6,2.1,.45))),'#ff4fa0',{cl:.7,cs:.5}),
   P(ball(-8,-1.9,2.55,.36),'#ffe23d',{cs:.4}),
   P(U(0,two(s=>El([-8+s*.48,-4.7,3.2],[.34,.4,.22]))),WHITE,{cs:.4}),P(U(0,two(s=>El([-8+s*.45,-4.82,3.4],[.16,.2,.1]))),INK,{cs:.3,nl:1}),
   P(U(0,two(s=>Cp([-8+s*.9,-4.35,3.4],[-8+s*.12,-4.2,3.45],.13))),'#1d6e3c',{cs:.4}),
   // curtains tied back
   P(U(0,two(curtain)),HOTPINK,{cl:.25,sk:1}),
   P(U(0,two(s=>U(.2,To([s*21.6,-2.6,2],[0,1,0],1.75,.42),ball(s*21,-3,3.8,.6),Cp([s*21,-3,3.7],[s*20.6,-5,3.6],.25,.55)))),BRASS,{m:1,cl:.7,cs:.7}),
   P(U(.2,Cp([-24,12.6,1.9],[24,12.6,1.9],.45),two(s=>ball(s*24.6,12.6,1.9,.95))),BRASS,{m:1,cl:.8}),
  ]},3200,{cell:.17,ink:.14}],
};
