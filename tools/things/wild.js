// The temple and the sky islands: the idol that rolls, the monke with the fire bowl, rusty fangs and their jaw frame,
// rocks under the islands, the windmill, the winch of a bridge and the goggled puffins
const PI=Math.PI,{sin,cos,atan2,hypot,abs,max,min}=Math,two=f=>[-1,1].map(f),lie=[-PI/2,0,0];
const STONE_='#b3a37e',DEEPST='#8a7b5c',MOSS_='#6f9a4a',HOLE='#2b1c30',BONE_='#f1e6c8',RUST='#b85a2a',IRON_='#73676f',WOOD_='#a8623a',WOODD='#7a4430',ROPE_='#dcae68',BRASS='#f0b429',REDP='#e23a2b';
const mix=(x,y,z,s)=>sin(x*s+1.7*sin(z*s*.8))+sin(y*s*1.13+1.4*sin(x*s*.7))+sin(z*s*.91+1.9*sin(y*s*.9));

// ---------- the boulder: an old idol head that fell off, and has had enough. A face on four sides, as it rolls
const FACE=()=>{
 const eye=s=>El([s*.56,.34,1.94],[.42,.3,.42]);
 const mouth=U(.14,Bx([0,-.76,1.84],[.72,.36,.6],.3),two(s=>El([s*.72,-.9,1.68],[.3,.27,.5])));
 return{
  holes:[two(eye),mouth],
  dark:[two(s=>In(0,Of(eye(s),.05),Sp([0,0,0],1.74))),In(0,Of(mouth,.05),Sp([0,0,0],1.68))],
  rock:U(.07,Tu(.08,[[-1.14,1.03,1.38],[-.64,.85,1.76],[-.13,.54,1.9]],[.11,.23,.17]),Tu(.08,[[1.14,1.03,1.38],[.64,.85,1.76],[.13,.54,1.9]],[.11,.23,.17]),
   U(.14,Cp([0,.42,1.9],[0,-.14,1.98],.11,.17),two(s=>Sp([s*.21,-.2,1.88],.18))),
   Tu(.08,[[-.94,-1.1,1.44],[-.72,-.5,1.72],[0,-.32,1.93],[.72,-.5,1.72],[.94,-1.1,1.44]],[.08,.11,.12,.11,.08])),
  eyes:two(s=>El([s*.52,.28,1.8],[.2,.17,.14])),
  slits:two(s=>El([s*.49,.28,1.93],[.045,.135,.05])),
  teeth:U(0,[-.45,-.15,.15,.45].map((x,i)=>Xf(Bx([0,0,0],[.125,i==2?.13:.18,.12],.05),[x,i==2?-.53:-.57,1.74-abs(x)*.1],[0,x*.25,(i-1.5)*.06])),two(s=>Cp([s*.6,-1.08,1.64],[s*.66,-.72,1.86],.14,.03))),
 };
};
const boulder=()=>{
 const F=[0,1,2,3].map(i=>{const f=FACE(),turn=g=>Xf(g,[0,0,0],[0,i*PI/2,0]);return{holes:f.holes.flat().map(turn),dark:f.dark.flat().map(turn),rock:turn(f.rock),eyes:f.eyes.map(turn),slits:f.slits.map(turn),teeth:turn(f.teeth)}});
 const B0=Di(Sp([0,0,0],1.97),(x,y,z)=>.022*mix(x,y,z,3.1),.07);
 // cracks and bites, where no face is
 const crack=(pts,r=.075)=>Tu(.02,pts.map(p=>{const k=1.99/hypot(...p);return p.map(v=>v*k)}),r);
 const cracks=U(0,crack([[-.2,2,.5],[.15,1.9,.1],[-.1,2,-.35],[.3,1.8,-.8]]),crack([[.1,1.9,.1],[.7,1.8,.35],[1.15,1.45,.9]],.065),crack([[.4,-2,-.3],[0,-1.9,.2],[.35,-1.8,.8],[.9,-1.4,1.1]]),crack([[1.5,.3,1.4],[1.3,-.3,1.35],[1.55,-.8,1.15]],.06));
 const bites=[[1.35,1.15,-.95],[-1.25,-1.05,1.2],[-1.4,1.2,1.0],[1.2,-1.25,-1.15]].map(p=>{const k=2.12/hypot(...p);return Sp(p.map(v=>v*k),.42)});
 const B=Su(.05,B0,cracks,bites,F.map(f=>f.holes).flat());
 const moss=U(.2,[[0,1,0,1.05],[.45,.86,.3,.7],[-.6,.72,-.35,.65],[-.72,.35,.68,.55],[.7,-.5,-.7,.7],[-.68,-.6,-.7,.6],[.72,.62,-.7,.55],[.7,-.15,.72,.35],[0,-1,0,.75]].map(([x,y,z,r])=>{const k=2/hypot(x,y,z);return Sp([x*k,y*k,z*k],r)}));
 return[
  P(U(.07,B,F.map(f=>f.rock)),STONE_,{cl:.05,cf:(x,y,z)=>mix(x,y,z,2.3)>1.25?DEEPST:STONE_}),
  P(Su(.02,In(.02,Of(B0,.07),Di(moss,(x,y,z)=>.05*mix(x,y,z,6),.15)),U(0,F.map(f=>[f.holes,f.rock]).flat(2))),MOSS_,{cl:.15}),
  P(U(0,F.map(f=>f.dark).flat()),HOLE,{cl:.1}),
  P(U(0,F.map(f=>f.eyes).flat()),'#ffb11f',{e:1,cs:.6}),
  P(U(0,F.map(f=>f.slits).flat()),HOLE,{nl:1,cs:.4}),
  P(U(0,F.map(f=>f.teeth)),BONE_,{cl:.5,cs:.7}),
 ];
};

// ---------- the fire bowl: a stone monke who has been holding it for a thousand years
const firemonke=()=>{
 const bowl=Su(.05,U(.05,Cy([0,1.3,0],[0,1.6,0],.3,.1,.62),To([0,1.6,0],[0,1,0],.6,.085)),El([0,1.66,0],[.54,.24,.54]));
 const plinth=U(.03,Cy([0,.05,0],[0,.16,0],.62,.05,.56));
 const H=g=>Xf(g,[0,-.19,-.012],[0,0,0],1.2),head0=U(.1,El([0,.97,.08],[.31,.28,.28]),two(s=>Su(.03,El([s*.35,1.0,.04],[.14,.16,.08]),El([s*.37,1.0,.12],[.07,.09,.06]))));
 const head=H(head0),muzzle=El([0,.87,.3],[.22,.15,.14]),eye=s=>El([s*.12,1.05,.33],[.085,.095,.07]);
 const body=U(.045,El([0,.52,-.05],[.33,.34,.27]),
  two(s=>U(.07,Tu(.08,[[s*.2,.38,-.02],[s*.52,.46,.16],[s*.4,.22,.32]],[.17,.14,.1]),El([s*.4,.22,.42],[.15,.08,.2]))),
  two(s=>Tu(.07,[[s*.24,.68,0],[s*.6,.84,.06],[s*.54,1.2,.1],[s*.4,1.38,.14]],[.13,.1,.09,.085])),
  two(s=>El([s*.42,1.4,.16],[.13,.12,.14])),
  Tu(.06,[[0,.3,-.25],[.3,.2,-.45],[.52,.22,-.25],[.48,.4,-.2]],[.09,.08,.07,.06]));
 return[
  P(U(.06,body,head),STONE_,{cl:.25,cf:(x,y,z)=>mix(x,y,z,6)>1.5?DEEPST:STONE_}),
  P(plinth,DEEPST,{cl:.2}),
  P(H(Su(.02,muzzle,El([0,.82,.43],[.11,.055,.08]))),'#cdbd94',{cl:.2,cs:.7}),
  P(H(In(0,Of(El([0,.82,.43],[.11,.055,.08]),.03),Of(muzzle,-.05))),HOLE,{nl:1,cs:.6}),
  P(H(El([0,.78,.4],[.07,.035,.075])),'#e8707a',{cl:.6,cs:.5}),
  P(H(U(0,two(eye))),BONE_,{cl:.5,cs:.6}),
  P(H(U(0,two(s=>Sp([s*.12,1.09,.4],.038)))),HOLE,{nl:1,cs:.4}),
  P(H(U(0,two(s=>Cp([s*.02,1.17,.36],[s*.22,1.2,.31],.038,.028)))),DEEPST,{cs:.6}),
  P(H(U(0,two(s=>Sp([s*.035,.93,.44],.022)))),HOLE,{nl:1,cs:.4}),
  // one drop of sweat
  P(H(U(.04,Sp([.27,1.0,.31],.055),Cp([.27,1.01,.31],[.25,1.13,.28],.035,.008))),'#6fd6ff',{cl:1,cs:.5}),
  P(bowl,DEEPST,{cl:.3}),
  P(To([0,1.46,0],[0,1,0],.48,.05),BRASS,{m:1,cl:.6,cs:.7}),
  P(El([0,1.5,0],[.47,.08,.47]),'#ff7a1e',{e:1,cf:(x,y,z)=>mix(x,y,z,14)>.7?'#ffd21f':mix(x,y,z,11)<-.9?'#a8321c':'#ff7a1e'}),
  P(In(.02,Of(U(.06,body,head),.02),U(0,Sp([-.2,.75,.15],.15),Sp([.35,.4,-.15],.16),Sp([-.4,.3,.3],.11))),MOSS_,{cl:.15,cs:.7}),
 ];
};

// ---------- spikes: four bent fangs of old iron for each block, two long and two short
const rusty=(x,y,z)=>y>.9?'#e8dcc8':y<.42?RUST:IRON_;
const fang=(x,z,h,bx,bz)=>Tu(.01,[[x,0,z],[x-bx*.1,h*.4,z-bz*.1],[x+bx*.4,h*.74,z+bz*.4],[x+bx*1.7,h*.96,z+bz*1.7]],[.12,.092,.06,.022]);
const fangs=()=>[
 P(U(0,fang(-.25,-.25,1.15,.11,.04),fang(.25,.25,1.13,-.1,-.05),fang(.25,-.25,.8,.06,.11),fang(-.25,.25,.84,-.08,-.08)),IRON_,{m:.5,cl:.5,cf:rusty}),
];
// the stone they come out of
const plate=()=>{
 const at=[[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]];
 return[
  P(Su(.012,Bx([0,.095,0],[.488,.04,.488],.022),at.map(([x,z])=>Cy([x,0,z],[x,.3,z],.16,.01))),'#a4936d',{cl:.15}),
  P(U(0,at.map(([x,z])=>Cy([x,.07,z],[x,.094,z],.19,.004))),HOLE,{nl:1}),
 ];
};
// one metre of jaw along x: the gum, and two blunt teeth that lean in (+z)
const jaw=()=>[
 P(U(.04,Bx([0,.07,0],[.52,.07,.13],.06),two(s=>El([s*.25,.08,.02],[.2,.09,.15]))),DEEPST,{cl:.2}),
 P(U(0,two(s=>Cp([s*.25,.1,.03],[s*.26,.31,.11],.11,.025))),BONE_,{cl:.4}),
];
const knuckle=()=>[
 P(U(.06,Sp([0,.1,0],.23),Cy([0,0,0],[0,.08,0],.28,.04)),DEEPST,{cl:.2}),
 P(To([0,.28,0],[0,1,0],.09,.04),BONE_,{cl:.4}),
];

// ---------- the rock under an island: radius 1 at the top, hangs d deep. Origin in the middle of the top
const GRASSV='#55a346',ROOT='#8d5a3a';
const strata=d=>(x,y,z)=>{const t=-y+.07*sin(x*5+z*3)+.05*sin(z*8-x*4);return t<.13?'#a8704a':t<.2?'#7d5440':t<d*.34?'#9687b6':t<d*.43?'#776798':t<d*.68?'#8b7bab':'#685989'};
const rockParts=(d,seed,more=[])=>{
 const q=i=>.5+.5*sin(seed*7.3+i*12.9),at=(a,r,y)=>[cos(a)*r,y,sin(a)*r];
 // the slab, two steps under it, and points that hang
 const step=(y0,y1,r0,r1,x=0,z=0)=>Cy([x*.6,y0,z*.6],[x,y1,z],r0,.045,r1);
 const F=U(.09,step(-.01,-.2*d,1.1,.93),step(-.17*d,-.43*d,.83,.55,.1*(q(1)-.5),.12*(q(2)-.5)),step(-.38*d,-.66*d,.53,.22,.22*(q(3)-.5),.24*(q(4)-.5)),
  Cp([.05,-.55*d,0],[.22*(q(5)-.5),-d*.98,.22*(q(6)-.5)],.25,.018),
  [0,1,2,3,4].map(i=>{const a=seed+i*1.257+q(i)*.5,r=.5+q(i+9)*.28,y=-d*(.18+q(i+3)*.08);return Cp(at(a,r,y),at(a+.1,r*1.06,y-d*(.18+q(i+5)*.22)),.23+q(i)*.08,.015)}),
  [0,1,2,3,4,5,6].map(i=>{const a=seed*2+i*.9+q(i+2),y=-.09-q(i+4)*.08;return Sp(at(a,.98,y),.13+q(i+1)*.07)}),...more);
 const J=Di(F,(x,y,z)=>.045*abs(sin(x*6.1+y*4.3+seed)+sin(z*5.7-y*5.1))-.04+.018*sin(x*13+z*11)*sin(y*15),.08);
 const root=(a,r,y,len,w)=>Tu(.02,[at(a,r-.1,y),at(a,r+.05,y-.04),at(a+.09,r+.04,y-len*.45),at(a-.04,r-.02,y-len*.75),at(a+.06,r+.01,y-len)],[w,w*1.15,w*.8,w*.55,w*.25]);
 return[
  P(J,'#8b7bab',{cl:.15,cf:strata(d)}),
  P(U(0,[0,1,2].map(i=>root(seed+2+i*2.2,1.08,-.08,d*(.28+q(i+7)*.2),.035))),ROOT,{cl:.2,cs:.7}),
  P(U(.03,[0,1,2,3,4,5,6,7].map(i=>{const a=seed*3+i*.79+q(i)*.35,y=-.03;return U(.03,El(at(a,1.05,y),[.15,.07,.15]),Tu(.03,[at(a,1.09,y),at(a+.03,1.14,y-.13-q(i+1)*.12),at(a+.01,1.11,y-.22-q(i+2)*.22)],[.07,.045,.025]))})),GRASSV,{cl:.2,cs:.8}),
 ];
};
// a shelf to sit on, for somebody who has been waiting long
const rock1=()=>rockParts(1.8,1,[Bx([0,-.86,.8],[.36,.1,.34],.08),Cp([0,-.94,.86],[0,-1.35,.4],.22,.08)]);

// ---------- the windmill: four sails of patched cloth on a lattice, and a brass monke nose
const sailArm=(a,i)=>{
 const R=g=>Xf(g,[0,0,0],[0,0,a]),wavy=x=>.07*sin((x-1.35)*PI/.98)**2;
 // the cloth sags between the rungs
 const flat=Su(.03,Poly([[1.38,.16],[5.26,.16],[5.28,.9],[5.1,1.34],[4.5,1.2],[3.9,1.36],[3.3,1.22],[2.6,1.35],[2,1.2],[1.4,1.28]],.04,.035),i==1?Poly([[3.2,.5],[3.75,.42],[3.6,.72],[3.95,.98],[3.35,.9],[3.05,.74]],.4,.02):Sp([9,9,9],.1));
 const cloth=mk((x,y,z)=>flat.d(x,y,z-.3+wavy(x)*min(1,max(0,(y-.16)*2))),[flat.b[0],flat.b[1],.18,flat.b[3],flat.b[4],.4]);
 const patch=[[2.4,.72,.38,.3,.3],[4.35,.55,.42,.24,-.25],[1.9,.5,.3,.26,.15],[4.7,.95,.28,.24,.5]][i],[px,py,w,h,t]=patch;
 const pbox=Xf(Bx([0,0,0],[w,h,.5],.05),[px,py,.25],[0,0,t]);
 return{
  wood:R(U(.02,Cp([.3,0,.18],[5.38,0,.18],.15,.08),[1.45,2.43,3.41,4.39,5.22].map(x=>Cp([x,0,.16],[x,1.34,.16],.055,.05)),Cp([1.45,1.32,.14],[5.22,1.34,.14],.05))),
  cloth:R(cloth),
  patch:R(In(.01,Of(cloth,.022),pbox)),
  stitch:R(U(0,[-1,1].flatMap(s=>[-.55,0,.55].map(k=>{const c=cos(t),q=sin(t),p=(u,v)=>{const x=px+c*u-q*v,y=py+q*u+c*v;return[x,y,.375-wavy(x)*min(1,max(0,(y-.16)*2))]};return Cp(p(s*w-.07,k*h),p(s*w+.07,k*h),.03)})))),
 };
};
const sails=()=>{
 const N=g=>Xf(g,[0,0,-.12],[0,0,0],1.4),A=[0,1,2,3].map(i=>sailArm(i*PI/2+.0,i)),C=['#fff0cf','#ff8a5c','#fff0cf','#ff8a5c'],PC=['#3fa9e0','#ffd23f','#e85a8a','#5cc46a'];
 return[
  P(U(0,A.map(a=>a.wood)),WOOD_,{cl:.25,cs:.8}),
  ...A.map((a,i)=>P(a.cloth,C[i],{cl:.15,cs:.75})),
  ...A.map((a,i)=>P(a.patch,PC[i],{cl:.15,cs:.75,nl:1})),
  P(U(0,A.map(a=>a.stitch)),'#3a2748',{nl:1,cs:.6}),
  // the hub: iron collar, and the muzzle of a very patient monke
  P(U(.04,Cy([0,0,-.42],[0,0,.4],.5,.08),ring(8,a=>Sp([cos(a+.39)*.55,sin(a+.39)*.55,.3],.11))),'#5a4a62',{m:.6,cl:.5,cs:.8}),
  P(N(Su(.05,U(.22,El([0,-.12,.62],[.62,.46,.46]),El([0,.2,.55],[.34,.3,.34])),two(s=>El([s*.17,.07,1.06],[.085,.12,.16])),Tu(.02,[[-.34,-.24,1.06],[0,-.36,1.1],[.34,-.24,1.06]],.05))),BRASS,{m:1,cl:.8,cs:.8}),
  P(N(U(0,two(s=>El([s*.16,.07,.93],[.09,.12,.08])))),HOLE,{nl:1,cs:.6}),
  P(N(U(0,two(s=>Sp([s*.22,.44,.72],.14)))),BONE_,{cl:.9,cs:.7}),
  P(N(U(0,two(s=>Sp([s*.2,.43,.85],.055)))),HOLE,{nl:1,cs:.5}),
 ];
};

// ---------- the winch of a bridge: a fat capstan full of rope. The block to shoot sits on it
const winch=()=>[
 P(U(.03,Cy([0,0,0],[0,.16,0],.55,.06,.5),Cy([0,.1,0],[0,.9,0],.3,.03),Cy([0,.84,0],[0,.995,0],.47,.05,.53)),WOOD_,{cl:.25,cf:(x,y,z)=>abs(sin(atan2(z,x)*7))<.16?WOODD:WOOD_}),
 P(U(.015,[.26,.4,.54,.68].map((y,i)=>To([0,y,0],[i%2?.06:-.05,1,.03],.35,.082)),Tu(.04,[[.3,.24,.3],[.42,.1,.4],[.5,.2,.3],[.52,.17,.16]],.06)),ROPE_,{cl:.15,cs:.8,cf:(x,y,z)=>sin(atan2(z,x)*22+y*44)>.55?'#b9874a':ROPE_}),
 P(U(0,ring(6,a=>Sp([cos(a+.5)*.49,.92,sin(a+.5)*.49],.06))),'#55475e',{m:1,cl:.5,cs:.7}),
 // the crank
 P(U(.03,Cp([.3,.48,0],[.62,.48,0],.055),Cp([.62,.48,0],[.62,.78,.06],.05),Sp([.62,.48,0],.09)),'#55475e',{m:1,cl:.5,cs:.7}),
 P(Cp([.64,.79,.07],[.84,.79,.07],.075),REDP,{cl:.7,cs:.7}),
];
// round the red block: a bullseye on every side and a knot on top. Gone when the block is. Origin under the block
const bull=()=>{
 const side=[0,1,2,3].map(i=>{const R=g=>Xf(g,[0,0,0],[0,i*PI/2,0]);return{
  white:R(U(0,Cy([0,.5,.47],[0,.5,.522],.4,.012))),
  red:R(U(0,To([0,.5,.522],[0,0,1],.265,.05),El([0,.5,.525],[.11,.11,.035])))}});
 return[
  P(U(0,side.map(s=>s.white)),BONE_,{cl:.4,cs:.7}),
  P(U(0,side.map(s=>s.red)),REDP,{cl:.5,cs:.6,nl:1}),
  P(U(.02,Bx([0,1.0,0],[.53,.045,.075],.035),Bx([0,1.0,0],[.075,.045,.53],.035),To([0,1.14,0],[1,.25,0],.14,.075),To([0,1.14,0],[0,.25,1],.14,.075),Tu(.03,[[0,1.2,0],[.14,1.34,.06],[.27,1.31,.1]],[.07,.06,.035]),Tu(.03,[[0,1.2,0],[-.13,1.37,-.05],[-.2,1.47,-.06]],[.07,.06,.035])),ROPE_,{cl:.15,cs:.7}),
 ];
};

// ---------- the puffin: fat, goggled, thinks it is a fighter pilot. Faces +z
const puffin=()=>{
 const B=U(.2,El([0,0,-.08],[.3,.29,.44]),El([0,.14,.26],[.25,.25,.25])),eye=s=>[s*.135,.23,.45];
 return[
  P(B,'#2d2745',{cl:.4}),
  P(In(.015,Of(B,.018),U(.08,El([0,-.2,.16],[.27,.27,.44]),El([0,.07,.47],[.19,.14,.14]))),BONE_,{cl:.3}),
  P(Su(.012,U(.09,El([0,.06,.53],[.1,.15,.14]),Cp([0,.07,.53],[0,-.01,.79],.09,.02)),Bx([0,.04,.75],[.2,.011,.17],.008)),'#ff7a1e',{cl:.6,cs:.6,cf:(x,y,z)=>z<.57?'#e23a2b':z<.62?'#ffd23f':'#ff7a1e'}),
  P(U(.01,two(s=>To(eye(s),[s*.35,0,1],.096,.036)),Cp([-.06,.23,.49],[.06,.23,.49],.027)),BRASS,{m:1,cl:.8,cs:.55}),
  P(U(0,two(s=>El(eye(s),[.085,.085,.05]))),'#7de3ff',{cl:1,cs:.6}),
  P(U(0,two(s=>Sp([s*.15,.22,.505],.034))),HOLE,{nl:1,cs:.45}),
  P(Tu(.02,[[-.22,.24,.39],[-.23,.31,.22],[0,.4,.18],[.23,.31,.22],[.22,.24,.39]],.033),'#7a4430',{cs:.6}),
  P(U(.04,two(s=>U(.03,Cp([s*.13,-.24,-.25],[s*.14,-.3,-.42],.05,.04),El([s*.15,-.31,-.49],[.085,.028,.1])))),'#ff7a1e',{cl:.4,cs:.6}),
  P(U(.04,[-1,0,1].map(i=>Cp([0,.04,-.4],[i*.12,.14,-.68],.08,.025))),'#2d2745',{cl:.4,cs:.8}),
 ];
};
// both wings, scaled up and down by the map to flap
const wings=()=>{
 const out=s=>[[.2,.02,-.02],[.45,.16,-.01],[.72,.23,-.06],[1.0,.15,-.17]].map(p=>[p[0]*s,p[1],p[2]]);
 const wing=s=>U(.06,Tu(.06,out(s),[.085,.08,.065,.03]),[[.34,.06,.3,.11],[.56,.11,.34,.1],[.77,.13,.34,.085],[.93,.1,.3,.06]].map(([x,y,l,r])=>Cp([s*x,y+.04,-.04],[s*(x+.1),y-.01,-l-.02],r,.022)));
 return[P(U(0,two(wing)),'#3a3358',{cl:.4,cf:x=>abs(x)>.86?'#fff6e6':'#3a3358'})];
};

const THINGS={
 boulder:[boulder,4000,{cell:.042,ink:.05}],
 firemonke:[firemonke,1500,{cell:.017}],
 fangs:[fangs,300,{cell:.011,ink:.018}],
 plate:[plate,300,{cell:.014,ink:.018}],
 jaw:[jaw,130,{cell:.014,ink:.02}],
 knuckle:[knuckle,140,{cell:.014,ink:.02}],
 rock1:[rock1,1500,{cell:.026,ink:.012}],
 rock2:[()=>rockParts(2.5,2.6),1300,{cell:.03,ink:.014}],
 rock3:[()=>rockParts(3,4.4),1200,{cell:.034,ink:.02}],
 sails:[sails,3900,{cell:.036,ink:.045}],
 winch:[winch,900,{cell:.016}],
 bull:[bull,700,{cell:.014,ink:.022}],
 puffin:[puffin,800,{cell:.012,ink:.022}],
 puffin_wing:[wings,520,{cell:.01,ink:.022}],
};
