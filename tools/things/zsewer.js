// The sewer and the bunker of Deep Line: the clarifier and what people left round it, and the things of a mad Major
const PI=Math.PI,{sin,cos,atan2,hypot,abs,sqrt,max,min,floor}=Math,two=f=>[-1,1].map(f);
const RUST='#c4622d',RUST2='#9a4a28',DARK='#4d4a3a',STONE='#e6dcb8',WOODEN='#a8704a',DUCK='#ffd21f',RED='#e03a2c',BONE='#f2e8cf',NIGHT='#1c1230',WHITE='#fffaf0';
const HAZ='#ffc61a',OLIVE='#66753a',OLIVE2='#7c8a47',METAL='#9aa0a6',STEEL_='#c3cbe0',GOLD='#ffb91f',FUR='#7a4a34',SKIN='#e8b98a',BANANA='#ffe23d',SLIME='#69c23a',PINKY='#ff4f9a',BLUE='#3d8fb5';
// eyes into a face that looks along +z, with heavy lids
const peepers=(x,y,z,r,lid,c)=>[
 P(U(0,two(s=>El([s*x,y,z],[r,r*1.08,r*.7]))),WHITE,{cl:1,cs:.6}),
 P(U(0,two(s=>El([s*x,y-r*.12,z+r*.62],[r*.42,r*.47,r*.28]))),NIGHT,{cl:.5,cs:.45,nl:1}),
 lid&&P(U(0,two(s=>In(r*.1,El([s*x,y,z],[r*1.18,r*1.24,r*.98]),Pl([s*(lid[1]||0),-1,0],(x*(lid[1]||0)-(y+r*(1-lid[0]*2)))/hypot(lid[1]||0,1))))),c,{cs:.6})].filter(Boolean);

// ---------- the sewer ----------
// the drive of the clarifier on its pier: a ribbed column, two collars and a fat gear drum
const drive=()=>{
 const teeth=ring(12,a=>Xf(Bx([0,0,0],[.16,.24,.14],.06),[cos(a)*1.1,4.45,sin(a)*1.1],[0,-a,0]));
 return[
  P(U(.12,Cy([0,0,0],[0,4.3,0],.62,.08,.46),Cy([0,0,0],[0,.35,0],.85,.12,.7),ring(4,a=>Cp([cos(a+.8)*.72,.2,sin(a+.8)*.72],[cos(a+.8)*.5,1.5,sin(a+.8)*.5],.14,.06))),DARK,{cl:.4,m:1}),
  P(U(0,[.65,3.1].map(y=>To([0,y,0],[0,1,0],.62,.16))),STONE,{cl:.3}),
  P(U(.05,Cy([0,4.1,0],[0,4.85,0],1.1,.14),teeth),RUST,{cl:.4,cf:(x,y,z)=>sin(x*5)*sin(z*4+y*6)>.55?RUST2:RUST}),
  P(U(0,ring(6,a=>Sp([cos(a)*.62,.4,sin(a)*.62],.1))),METAL,{m:1,cs:.6}),
  // a little door that somebody has to use
  P(Bx([0,1.9,.56],[.22,.38,.08],.07),'#6f8f4e',{cl:.4}),P(Sp([.1,1.9,.66],.055),GOLD,{m:1,cs:.4}),
 ]};
// the arm that turns: two trusses out to 7.4, a fat iron weight at the other end, a scraper, and the lamp
const arm=()=>{
 const L=7.4,top=x=>1.15-x/L*.95,T=[];
 for(const z of[-.5,.5]){
  T.push(Tu(.04,[[-3,0,z],[L,0,z]],.15),Tu(.04,[[-3,.25,z],[0,1.15,z],[L,top(L),z]],.11));
  for(let x=0;x<L-.8;x+=1.45)T.push(Cp([x,0,z],[x,top(x),z],.085),Cp([x,top(x),z],[x+1.45,0,z],.075));
 }
 for(let x=.4;x<L;x+=1.75)T.push(Cp([x,0,-.5],[x,0,.5],.09));
 const W=U(.25,Bx([-3.25,0,0],[.75,.62,.72],.34),Cy([-3.25,.5,0],[-3.25,.85,0],.4,.14));
 return[
  P(U(.05,T),RUST,{cl:.4}),
  P(W,DARK,{cl:.5,m:1}),P(To([-3.25,.98,0],[0,0,1],.2,.08),METAL,{m:1,cs:.7}),
  ...two(s=>P(In(.02,Of(W,.02),Bx([-3.25+s*.3,0,0],[.11,1,1],.02)),HAZ,{cl:.3,cs:.7})),
  P(U(.06,Cp([L,0,0],[L,-.9,0],.13),Xf(Bx([0,0,0],[.2,.4,1.25],.16),[L,-1.15,0],[0,0,.18])),RUST2,{cl:.4}),
  // a sock it fished out and never let go of
  P(U(.08,Tu(.05,[[L+.15,-.85,.75],[L+.5,-1,.78],[L+.52,-1.5,.8]],[.13,.14,.12]),El([L+.66,-1.55,.8],[.26,.13,.13])),PINKY,{cs:.6}),
  P(Cy([0,.05,0],[0,1.35,0],.13,.03,.09),DARK,{m:1}),
  P(Cy([0,1.28,0],[0,1.45,0],.3,.06),METAL,{m:1}),P(El([0,1.62,0],[.28,.28,.28]),'#ff5a4a',{e:1}),
  P(U(0,[1.5,3,4.5,6,7.4].map(x=>El([x,-.24,.55],[.15,.18,.15]))),'#ffd27a',{e:1,cs:.6}),
 ]};
// the hard hat of the giant duck, its lamp to -x
const hardhat=()=>{
 const D=U(.12,In(.06,El([0,0,0],[1.04,.86,1.04]),Pl([0,-1,0],0)),Cy([0,0,0],[0,.16,0],1.3,.07),El([-1.05,.04,0],[.55,.09,.8]));
 const ridge=Tu(.1,[[-.86,.5,0],[-.45,.83,0],[.1,.92,0],[.6,.72,0],[.95,.35,0]],.13);
 return[
  P(Su(.12,U(.1,D,ridge,two(s=>Tu(.05,[[-.6,.55,s*.52],[0,.74,s*.55],[.6,.55,s*.52]],.08))),Sp([.5,.98,.72],.3)),RUST,{cl:.75,sk:1}),
  P(In(.02,Of(D,.04),Bx([0,.3,0],[1.5,.09,1.5],.02),Of(El([0,0,0],[1.04,.86,1.04]),.08)),NIGHT,{cl:.2}),
  P(Cy([-.92,.45,0],[-1.3,.5,0],.32,.09,.36),DARK,{m:1,cl:.5}),
  P(El([-1.31,.5,0],[.09,.25,.25]),'#d6ff9a',{e:1,cs:.6}),
  // a sticker, and a crack
  P(In(.01,Of(D,.035),Tu(.03,[[-.3,.58,1.1],[0,.42,1.1],[.34,.62,1.1]],[.07,.14,.07])),BANANA,{nl:1,cs:.5}),
  P(In(.01,Of(D,.03),Tu(.02,[[.2,.85,-.4],[.42,.66,-.6],[.34,.55,-.76],[.55,.34,-.9]],.045)),NIGHT,{nl:1,cs:.5}),
 ]};
// a raft of three doors that once led somewhere, a sock for a flag
const raft=()=>{
 const door=i=>{const x=i*1.22-1.22,z=i%2*.18;return U(0,Su(.04,Bx([x,0,z],[.57,.13,1.45],.07),two(s=>Bx([x,.17,z+s*.66],[.37,.09,.42],.06))),two(s=>Bx([x,.08,z+s*.66],[.25,.07,.3],.06)))};
 return[
  ...['#c9574a','#4d8f9a','#d9a03e'].map((c,i)=>P(door(i),c,{cl:.35,cf:(x,y,z)=>sin(x*9+z*2)*sin(z*3.3)>.72?'#8c6a4a':c})),
  P(U(0,[0,1,2].map(i=>Sp([i*1.22-.82,.16,i%2*.18],.11))),GOLD,{m:1,cs:.6}),
  P(U(0,two(s=>Tu(.03,[[-1.85,-.04,s*.95],[0,.1,s*.95+.06],[1.85,-.04,s*.95+.18]],.09))),'#b99860',{cl:.2}),
  P(U(.04,Tu(.03,[[-1.4,0,-.9],[-1.47,1.4,-.9],[-1.52,2.75,-.9]],.1),Sp([-1.52,2.8,-.9],.15)),WOODEN,{cl:.3}),
  P(U(.14,Tu(.08,[[-1.45,2.5,-.9],[-.85,2.42,-.84],[-.45,2.1,-.9],[-.42,1.62,-.86]],[.24,.24,.23,.2]),El([-.17,1.55,-.86],[.34,.19,.2])),PINKY,{cl:.2,cf:(x,y,z)=>x>-.14||x<-1.2?'#fff3da':y<2&&y>1.85?'#fff3da':PINKY}),
 ]};
// bent bars across the outfall, one forced apart, and what drips off them
const grate=()=>{
 const bar=i=>{const x=-1.6+i*.8,h=sqrt(5.6-(i-2)**2*.64)+.05,bend=i==1?-.34:i==2?.36:0;return Tu(.06,[[x,-h,0],[x+bend*.5,-h*.4,-.04],[x+bend,0,-.1],[x+bend*.5,h*.45,-.04],[x,i==3?.1:h,0]],.13)};
 return[
  P(U(.08,[0,1,2,3,4].map(bar),Sp([.8,.14,-.04],.19)),DARK,{m:1,cl:.5,cf:(x,y,z)=>sin(x*11)*sin(y*5.5)>.5?RUST2:DARK}),
  P(U(.07,Cp([-2.1,-.9,-.08],[2.1,-.9,-.08],.1)),RUST2,{m:1}),
  P(U(.1,[[-1.52,-.9,.55],[-.34,-.9,.8],[.86,-.9,.4],[1.65,-.9,.6]].map(([x,y,l])=>[Cp([x,y,-.17],[x,y-l,-.17],.07,.1),El([x,y+.02,-.15],[.24,.12,.12])])),SLIME,{cl:1,cs:.7}),
 ]};
// a pair of eyes that are not a duck's, looking along +z
const lurker=()=>[
 P(U(0,two(s=>In(.04,El([s*.36,0,0],[.3,.23,.13]),Pl([s*-.35,1,0],.04)))),'#ff6a3a',{e:1}),
 P(U(0,two(s=>El([s*.33,-.05,.12],[.05,.15,.05]))),NIGHT,{e:1,cs:.5}),
 P(U(0,two(s=>Sp([s*.24,.01,.14],.045))),WHITE,{e:1,cs:.4}),
];
// the flange that holds the big pipe together: three quarters of a ring, fat bolts
const flange=()=>{
 const R=2.36,at=a=>[cos(a)*R,sin(a)*R,0];
 return[
  P(U(.05,Tu(.02,Array.from({length:19},(_,i)=>at(-PI/4+i/18*PI*1.5)),.2),two(s=>Bx([s*R*.707,-R*.707,0],[.28,.22,.3],.1))),STONE,{sk:1,cl:.4}),
  P(U(0,ring(7,(q,i)=>{const a=-.35+i*.64;return Cy([cos(a)*(R+.1),sin(a)*(R+.1),0],[cos(a)*(R+.34),sin(a)*(R+.34),0],.14,.06)})),NIGHT,{m:1,cl:.5,cs:.8}),
 ]};
// a collar for any pipe: radius .6, along y
const collar=()=>[
 P(Su(.05,U(.03,Cy([0,-.14,0],[0,.14,0],.6,.08)),Cy([0,-1,0],[0,1,0],.25,.02)),DARK,{sk:1,m:1,cl:.4}),
 P(U(0,ring(6,a=>two(s=>Sp([cos(a+.3)*.43,s*.13,sin(a+.3)*.43],.105)))),METAL,{m:1,cs:.8}),
];
// the cheap one, for the many joints along the walls
const band=()=>[P(Su(.04,Cy([0,-.16,0],[0,.16,0],.6,.1),Cy([0,-1,0],[0,1,0],.25,.02)),DARK,{sk:1,m:1,cl:.4})];
// a shopping cart, bent: basket .55 to 1.35, the handle at +z
const cart=()=>{
 const lo=[[-.5,.56,-.7],[.5,.56,-.7],[.5,.56,.7],[-.5,.56,.7]],hi=lo.map(([x,,z],i)=>[x*1.26,1.34-(i==1?.14:0),z*1.25]),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),bars=[];
 for(let i=0;i<4;i++){const j=(i+1)%4;bars.push(Cp(lo[i],lo[j],.065),Cp(hi[i],hi[j],.085),Cp(lo[i],hi[i],.06));
  for(const k of i%2?[.25,.5,.75]:[.33,.67])bars.push(Cp(mix(lo[i],lo[j],k),mix(hi[i],hi[j],k),.048));}
 for(const k of[-.23,.23])bars.push(Cp([k*2,.56,-.7],[k*2,.56,.7],.05));
 return[
  P(U(.02,bars),'#c9cfe0',{sk:1,m:1,cl:.5}),
  P(U(.03,two(s=>[Tu(.03,[hi[s<0?3:2],[s*.62,1.47,1.1]],.06),Tu(.03,[[s*.5,.56,.7],[s*.5,.3,.72]],.06),Tu(.03,[[s*.5,.56,-.7],[s*.54,.3,-.76]],.06)])),METAL,{m:1}),
  P(Cp([-.66,1.48,1.12],[.66,1.48,1.12],.11),RED,{cl:.8}),
  P(U(0,[[-.5,.72],[.5,.72],[-.54,-.76],[.54,-.76]].map(([x,z])=>Cy([x-.09,.18,z],[x+.09,.18,z],.18,.07))),NIGHT,{cl:.5}),
  P(U(0,[[-.5,.72],[.5,.72],[-.54,-.76],[.54,-.76]].map(([x,z])=>Cy([x-.12,.18,z],[x+.12,.18,z],.07,.02))),HAZ,{cs:.7}),
 ]};
// a rat with a crust, sitting up. Looks along +z
const rat=()=>{
 const B=U(.12,El([0,.24,-.06],[.23,.24,.32]),El([0,.46,.12],[.17,.17,.18]),Cp([0,.43,.2],[0,.39,.38],.12,.045));
 return[
  P(B,'#8d7f8f',{cl:.3}),
  P(U(0,two(s=>El([s*.16,.63,.08],[.11,.12,.045]))),'#8d7f8f',{cs:.6}),P(U(0,two(s=>El([s*.16,.63,.115],[.065,.075,.03]))),'#ff9ab0',{cs:.5,nl:1}),
  ...peepers(.075,.52,.25,.055,[.4,.5],'#6e6274'),
  P(Sp([0,.39,.42],.045),'#ff7a9a',{cl:.8,cs:.6}),P(Bx([0,.31,.34],[.04,.05,.02],.012),WHITE,{cs:.4}),
  P(Xf(Bx([0,0,0],[.15,.07,.06],.035),[0,.23,.31],[.3,0,.2]),'#e0a04a',{cl:.2,cs:.7}),
  P(U(0,two(s=>[Cp([s*.14,.32,.14],[s*.1,.23,.31],.055,.042),El([s*.16,.04,.12],[.08,.045,.14])])),'#ff9ab0',{cs:.6}),
  P(Tu(.03,[[0,.14,-.34],[.24,.05,-.5],[.44,.05,-.25],[.4,.05,.08],[.52,.06,.22]],[.065,.05,.042,.035,.025]),'#ff9ab0',{cs:.6}),
 ]};
// the miner's pick, stuck in the wall of the tank, from where it hit
const pick=()=>[
 P(U(.05,Tu(.03,[[0,0,0],[-.75,.55,.48],[-1.5,1,1]],[.09,.085,.1]),Sp([-1.5,1,1],.14)),WOODEN,{cl:.3}),
 P(U(.08,Tu(.05,[[-.5,.45,-.8],[-.22,.4,-.48],[0,.1,0],[.25,-.28,.28],[.52,-.62,.42]],[.015,.09,.15,.09,.015])),METAL,{m:1,cl:.6}),
 P(Xf(To([0,0,0],[0,0,1],.12,.05),[-1.05,.72,.7],[0,.98,0]),RED,{cs:.6}),
];
// the lunch he never came back for
const lunch=()=>{
 const B=U(.06,Bx([0,.16,0],[.42,.16,.24],.09),In(.05,Cy([-.42,.3,0],[.42,.3,0],.24,.06),Pl([0,-1,0],-.3)));
 return[
  P(B,'#e0525f',{cl:.6}),
  P(In(.01,Of(B,.018),Bx([0,.3,0],[1,.028,1],.01)),NIGHT,{nl:1,cs:.5}),
  P(To([0,.53,0],[0,0,1],.13,.045),NIGHT,{m:1,cs:.6}),
  P(U(0,two(s=>Bx([s*.24,.29,.245],[.055,.085,.03],.015))),STEEL_,{m:1,cs:.5}),
  P(Xf(Poly([[-.2,0],[.2,0],[0,.24]],.07,.03),[.5,.02,.18],[0,-.5,-.12]),'#f0c878',{cs:.6}),
  P(Xf(Bx([0,0,0],[.2,.022,.09],.012),[.5,.09,.19],[0,-.5,-.12]),'#5fae5a',{cs:.4}),
 ]};
const mug=()=>[
 P(Su(.02,U(.05,Cy([0,0,0],[0,.34,0],.15,.05,.17),To([.18,.18,0],[0,0,1],.09,.036)),Cy([0,.2,0],[0,1,0],.125,.02)),WHITE,{cl:.7,cs:.7}),
 P(Cy([0,.18,0],[0,.29,0],.135,.01),'#5a3420',{cl:.9,cs:.7}),
 P(In(.005,Of(Cy([0,0,0],[0,.34,0],.15,.05,.17),.012),U(0,two(s=>Sp([s*.05,.2,.17],.028)),Tu(.01,[[-.07,.11,.17],[0,.08,.17],[.07,.12,.17]],.017))),NIGHT,{nl:1,cs:.4}),
];
// a fishing rod, leaning out over the water from where its handle is
const rod=()=>[
 P(Tu(.02,[[0,0,0],[0,.7,.75],[0,1.16,1.5],[0,1.1,2]],[.07,.055,.04,.032]),WOODEN,{cl:.4}),
 P(Tu(.03,[[0,-.06,-.07],[0,.32,.34]],.095),RED,{cl:.5}),
 P(Cy([.06,.34,.4],[.2,.34,.4],.14,.04),METAL,{m:1}),P(Sp([.24,.44,.4],.05),NIGHT,{cs:.6}),
];
// one old boot, slumped, its toe out for air
const boot=()=>{
 const B=U(.16,Cy([0,.3,-.12],[.03,.82,-.17],.2,.07,.23),El([0,.19,-.08],[.23,.2,.27]),El([0,.16,.22],[.22,.16,.25]),Xf(El([0,0,0],[.22,.15,.2]),[0,.2,.4],[-.3,0,0]));
 return[
  P(Su(.04,B,Cy([.03,.62,-.17],[.04,1,-.18],.16,.02),El([0,.11,.6],[.24,.06,.18])),'#7a5232',{cl:.35,cf:(x,y,z)=>sin(x*13+1)*sin(y*11)*sin(z*9)>.4?'#5f3d26':'#7a5232'}),
  P(U(.06,El([0,.05,-.1],[.26,.07,.3]),El([0,.04,.28],[.24,.06,.3])),NIGHT,{cl:.2}),
  P(El([.02,.61,-.17],[.16,.04,.16]),NIGHT),
  P(El([0,.15,.54],[.1,.075,.1]),SKIN,{cl:.4,cs:.6}),P(El([0,.2,.615],[.052,.035,.025]),'#fff3da',{cl:.8,cs:.4,nl:1}),
  P(U(0,[.38,.5].map((y,i)=>Cp([-.11,y,.08-i*.02],[.11,y+.08,.06-i*.02],.028)),Tu(.02,[[.1,.57,.05],[.25,.44,.14],[.28,.22,.18]],.03)),HAZ,{cs:.6}),
 ]};
const plunger=()=>[
 P(U(.1,Su(.05,U(.08,El([0,.18,0],[.5,.42,.5]),To([0,.07,0],[0,1,0],.46,.07)),Pl([0,1,0],.01)),Cy([0,.45,0],[0,.72,0],.19,.07,.12)),'#c23b30',{cl:.75}),
 P(U(.06,Tu(.03,[[0,.65,0],[.03,1.2,0],[0,1.76,0]],.085),Sp([0,1.82,0],.14)),WOODEN,{cl:.5}),
 P(U(0,two(s=>El([s*.09,.62,.15],[.075,.09,.06]))),WHITE,{cl:1,cs:.5}),P(U(0,two(s=>Sp([s*.085,.61,.21],.034))),NIGHT,{cs:.35,nl:1}),
];
// NO SWIMMING: a tin sign on two posts, bitten, with a skull of a duck on top
const sign=()=>{
 const B=Su(.06,Bx([0,3.1,0],[2.8,.95,.11],.09),[[2.85,4.1,.68],[2.1,4.25,.34],[2.95,3.4,.34]].map(([x,y,r])=>Cy([x,y,-1],[x,y,1],r,.02)));
 return[
  P(B,'#2a2a1e',{cl:.3}),
  P(Su(.02,Of(B,.06),Bx([0,3.1,0],[2.62,.8,1],.06)),HAZ,{cl:.4,cf:(x,y,z)=>sin(x*3.1+2)*sin(y*4+x)>.6?RUST:HAZ}),
  P(U(.04,two(s=>Tu(.03,[[s*2.4,0,0],[s*2.43,1.2,0],[s*2.4,2.2,0]],.13)),two(s=>Cy([s*2.4,0,0],[s*2.4,.16,0],.26,.05))),RUST2,{m:1,cl:.4}),
  P(U(0,two(s=>two(t=>Sp([s*2.45,3.1+t*.6,.14],.085)))),METAL,{m:1,cs:.6}),
  // what is left of a duck that did not read it
  P(Su(.03,U(.1,Sp([-1.9,4.36,0],.3),El([-1.9,4.22,.05],[.24,.17,.22])),two(s=>Sp([-1.9+s*.13,4.42,.27],.1))),BONE,{cl:.4,cs:.7}),
  P(U(0,two(s=>Sp([-1.9+s*.13,4.42,.17],.09))),NIGHT,{cs:.6}),
  P(U(.04,El([-1.9,4.22,.34],[.17,.055,.16]),El([-1.9,4.13,.28],[.12,.035,.1])),'#ff8a1e',{cl:.6,cs:.6}),
 ]};
// the hands of the clock, which stopped at lunch
const hands=()=>[P(U(.02,Cp([0,0,0],[0,.42,0],.045,.025),Cp([0,0,0],[.27,0,0],.055,.035),Sp([0,0,0],.08)),NIGHT,{cl:.6})];

// ---------- the bunker ----------
// the pad the rocket sits on, radius 2.8, with vents for its temper
const pad=()=>{
 const B=U(.12,Cy([0,0,0],[0,.26,0],2.82,.08,2.72),Cy([0,.1,0],[0,.7,0],2.6,.1,2.42));
 return[
  P(Su(.05,B,Cy([0,.56,0],[0,2,0],2.0,.04),ring(8,a=>Xf(Bx([0,0,0],[.6,.19,.32],.08),[cos(a)*2.6,.36,sin(a)*2.6],[0,-a,0]))),DARK,{cl:.3}),
  P(U(0,ring(8,a=>Xf(Bx([0,0,0],[.12,.15,.3],.04),[cos(a)*2.36,.36,sin(a)*2.36],[0,-a,0]))),'#ff7a1e',{e:1}),
  P(To([0,.7,0],[0,1,0],2.2,.1),HAZ,{cl:.4,cf:(x,y,z)=>floor(atan2(z,x)*24/PI/2+24)%2?NIGHT:HAZ}),
  P(U(0,ring(8,a=>El([cos(a+.39)*2.64,.5,sin(a+.39)*2.64],[.13,.13,.13]))),METAL,{m:1,cs:.6}),
 ]};
// the tower that holds the rocket, behind it: arms that reach to +z
const gantry=()=>{
 const post=(x,z)=>Tu(.04,[[x,0,z],[x,10.4,z]],.13),B=[];
 for(let i=0,y=0;i<6;i++,y+=1.7){const s=i%2?1:-1;B.push(Cp([-.8*s,y+.1,.6],[.8*s,y+1.7,.6],.085),Cp([-.8*s,y+.1,-.6],[.8*s,y+1.7,-.6],.085),Cp([.8*s,y+.1,-.6],[.8*s,y+1.7,.6],.07),Cp([-.8*s,y+.1,.6],[-.8*s,y+1.7,-.6],.07))}
 return[
  P(U(.03,[[-.8,-.6],[.8,-.6],[-.8,.6],[.8,.6]].map(([x,z])=>post(x,z)),B),RED,{cl:.4}),
  P(U(0,[1.7,3.4,5.1,6.8,8.5,10.2].map(y=>Bx([0,y,0],[.98,.09,.76],.06))),HAZ,{cl:.3}),
  P(U(0,[[-.8,-.6],[.8,-.6],[-.8,.6],[.8,.6]].map(([x,z])=>Cy([x,0,z],[x,.22,z],.27,.06))),DARK,{m:1}),
  // two clamps that hug the rocket and will not let go
  P(U(.1,[3.4,8.5].map(y=>[two(s=>Tu(.05,[[s*.5,y,.6],[s*.75,y,1.6],[s*.55,y,2.45]],[.17,.15,.13])),Bx([0,y,.75],[.65,.18,.14],.08)])),HAZ,{cl:.4}),
  P(U(0,[3.4,8.5].map(y=>two(s=>El([s*.5,y,2.5],[.24,.27,.22])))),NIGHT,{cl:.3}),
  P(U(.05,Cp([0,10.3,-.3],[0,11,.2],.11),Cp([0,11,.2],[0,11,1.3],.1)),DARK,{m:1}),P(Cp([0,11,1.3],[0,10.55,1.3],.05),NIGHT,{cs:.7}),
  P(To([0,10.42,1.3],[1,0,0],.13,.055),METAL,{m:1,cs:.7}),
  P(El([0,10.55,-.5],[.26,.26,.26]),'#ff5a4a',{e:1}),
 ]};
// a fuel tank: radius 1, 3.3 high, its gauge to +z
const tank=()=>{
 const B=U(.15,Cy([0,.25,0],[0,2.75,0],1,.16),El([0,2.75,0],[.96,.5,.96]));
 return[
  P(Di(B,(x,y,z)=>.06*max(0,1-hypot(x-.7,y-1.5,z-.72)/.6),.06),OLIVE,{cl:.5,cf:(x,y,z)=>sin(x*4+y*2)*sin(y*3-z*5)>.68?OLIVE2:OLIVE}),
  P(U(0,[.65,2.25].map(y=>To([0,y,0],[0,1,0],1.0,.1))),HAZ,{cl:.4}),
  P(U(.05,ring(3,a=>Cp([cos(a+.5)*.7,.5,sin(a+.5)*.7],[cos(a+.5)*.92,.08,sin(a+.5)*.92],.16,.13))),DARK,{m:1}),
  P(Cy([0,1.45,.85],[0,1.45,1.12],.36,.07),STEEL_,{m:1,cl:.6}),P(Cy([0,1.45,1.05],[0,1.45,1.15],.27,.02),WHITE,{cl:.8,cs:.8}),
  P(Cp([0,1.45,1.16],[.17,1.58,1.16],.035),RED,{cs:.5}),
  P(U(.05,Cy([0,3.1,0],[0,3.4,0],.22,.04),To([0,3.52,0],[0,1,0],.26,.06),Cp([-.26,3.52,0],[.26,3.52,0],.04),Cp([0,3.35,0],[0,3.52,0],.06)),RED,{cl:.6,cs:.8}),
 ]};
// the red button under its glass dome, and the cap of who was to watch it
const button=()=>{
 const B=U(.1,Bx([0,.55,0],[.7,.55,.7],.2),Bx([0,1.17,0],[.76,.09,.76],.07),Bx([0,.08,0],[.76,.08,.76],.06));
 return[
  P(B,DARK,{cl:.35,cf:(x,y,z)=>y>.24&&y<.62?(floor((x+z+y)*3.2+40)%2?NIGHT:HAZ):y>1.06?HAZ:DARK}),
  P(Cy([0,1.2,0],[0,1.4,0],.5,.06),METAL,{m:1,cl:.6}),
  P(U(.08,El([0,1.55,0],[.4,.23,.4]),Cy([0,1.35,0],[0,1.5,0],.24,.03)),'#ff3a30',{cl:.9,e:1}),
  P(U(.04,two(s=>[Tu(.03,Array.from({length:9},(_,i)=>[cos(i/8*PI)*.62,1.3+sin(i/8*PI)*.82,0]),.034),Tu(.03,Array.from({length:9},(_,i)=>[0,1.3+sin(i/8*PI)*.82,cos(i/8*PI)*.62]),.034)]),To([0,1.3,0],[0,1,0],.62,.06),Sp([0,2.15,0],.1)),'#c8ffd9',{cl:1,cs:.7}),
  P(U(0,two(s=>two(t=>Sp([s*.55,1.27,t*.55],.07)))),METAL,{m:1,cs:.6}),
  // he only meant to close his eyes
  P(U(.08,El([.62,1.34,.5],[.25,.15,.25]),Cp([.62,1.42,.5],[.66,1.48,.46],.17,.13)),OLIVE2,{cl:.2,cs:.8}),
  P(Xf(El([0,0,0],[.2,.035,.17]),[.74,1.27,.72],[.15,.6,0]),NIGHT,{cl:.6,cs:.6}),
  P(Sp([.7,1.4,.74],.06),GOLD,{m:1,cs:.4}),
 ]};
// the steel ring the round door shuts into, open at the foot
const doorring=()=>{
 const R=2.75,arc=(k,n)=>Array.from({length:n+1},(_,i)=>{const a=-PI*.22+i/n*PI*1.44;return[cos(a)*k,sin(a)*k,0]});
 return[
  P(U(.1,Tu(.03,arc(R,24),.33),two(s=>Bx([s*2.1,-1.76,0],[.4,.3,.42],.12))),METAL,{m:1,cl:.5}),
  P(U(0,ring(9,(q,i)=>{const a=-PI*.18+i*PI*.17;return Sp([cos(a)*R,sin(a)*R,.3],.17)})),HAZ,{cl:.5,cs:.8}),
  P(U(0,arc(R+.02,4).filter((_,i)=>i%4).map(([x,y])=>Xf(Bx([0,0,0],[.2,.42,.38],.09),[x,y,0],[0,0,atan2(y,x)+PI/2]))),DARK,{m:1}),
 ]};
// the door itself, 4.8 across, both faces alike
const door=()=>{
 const y=2.45,face=s=>[
  P(Su(.04,Cy([0,y,s*.22],[0,y,s*.42],1.9,.05),Cy([0,y,s*.29],[0,y,s*1],1.55,.03)),METAL,{m:1,cl:.5}),
  P(U(.08,To([0,y,s*.6],[0,0,1],.75,.11),[0,1,2].map(i=>{const a=i*PI/3+.1;return Cp([cos(a)*.75,y+sin(a)*.75,s*.6],[-cos(a)*.75,y-sin(a)*.75,s*.6],.08)}),Cy([0,y,s*.3],[0,y,s*.6],.2,.05)),HAZ,{cl:.6}),
  P(Su(.04,El([0,y,s*.62],[.27,.27,.17]),Bx([0,y,s*.8],[.16,.03,.06],.015)),RED,{cl:.9,cs:.7}),
  P(U(0,ring(10,a=>Sp([cos(a)*2.15,y+sin(a)*2.15,s*.28],.14))),DARK,{m:1,cs:.9}),
 ];
 return[
  P(Cy([0,y,-.3],[0,y,.3],2.4,.16),OLIVE,{cl:.45,cf:(x,q,z)=>sin(x*3+q)*sin(q*2.6-x*1.4)>.72?'#55632f':OLIVE}),
  P(Cy([0,y,-.36],[0,y,.36],1.55,.05),OLIVE2,{cl:.45}),
  ...face(1),...face(-1),
  P(U(.08,[1.2,3.7].map(v=>[Bx([-2.28,v,0],[.72,.28,.34],.14),Cy([-2.85,v-.46,0],[-2.85,v+.46,0],.24,.08)])),DARK,{m:1,cl:.5}),
 ]};
// the countdown: a fat casing with a hazard brow and a bell that rings at nothing
const countdown=()=>[
 P(Su(.04,Bx([0,0,-.02],[.83,.88,.17],.16),Bx([0,0,.2],[.6,.72,.07],.05)),OLIVE,{cl:.5}),
 P(Bx([0,0,.12],[.62,.74,.03],.02),NIGHT,{cl:.6}),
 P(Xf(Bx([0,0,0],[.9,.09,.27],.06),[0,.86,.08],[.22,0,0]),HAZ,{cl:.4,cf:(x,y,z)=>floor(x*5+10)%2?NIGHT:HAZ}),
 P(U(0,two(s=>two(t=>Sp([s*.72,t*.7,.15],.085)))),METAL,{m:1,cs:.6}),
 P(U(.04,two(s=>Sp([s*.42,1.06,0],.19)),Cp([0,.92,0],[0,1.16,0],.05)),RED,{cl:.8}),
 P(Sp([0,1.18,0],.08),STEEL_,{m:1,cs:.6}),
];
// a stove pipe with a kink and a hat against the rain
const stovepipe=()=>[
 P(U(.1,Tu(.06,[[0,0,0],[0,.7,0],[.24,1.1,0],[.24,1.75,0]],.27),Cy([0,0,0],[0,.14,0],.45,.05)),DARK,{m:1,cl:.4}),
 P(U(0,[.45,1.45].map((y,i)=>To([i*.24,y,0],[0,1,0],.28,.06))),RUST2,{m:1,cs:.8}),
 P(U(.04,Cy([.24,1.94,0],[.24,2.18,0],.54,.03,.06),two(s=>Cp([.24+s*.2,1.68,0],[.24+s*.3,2,0],.045))),METAL,{m:1,cl:.5}),
];
// what the dish stands on
const dishfoot=()=>[
 P(U(.15,Cy([0,0,0],[0,.22,0],.62,.06,.52),Cy([0,.1,0],[0,1.5,0],.38,.06,.26),ring(3,a=>Cp([cos(a)*.56,.1,sin(a)*.56],[cos(a)*.22,.95,sin(a)*.22],.11,.07))),DARK,{m:1,cl:.4}),
 P(To([0,1.4,0],[0,1,0],.28,.09),HAZ,{cl:.4}),
];
// the map: a sea, countries nobody has heard of, pins, a toy submarine, red string. Its top at y .03
const mapboard=()=>{
 const isle=(x,z,r,s)=>U(.22,El([x,0,z],[r,.1,r*.8]),El([x+r*.6*cos(s),0,z+r*.5*sin(s)],[r*.6,.085,r*.5]),El([x+r*.5*cos(s+2.4),0,z+r*.5*sin(s+2.4)],[r*.45,.08,r*.5]));
 const I=[[-2.2,-.3,.55,1],[-1.45,.35,.42,4],[.3,-.4,.48,2],[.85,.18,.6,5],[2.4,.35,.42,3],[2,-.55,.34,0]].map(q=>isle(...q));
 const pins=[[-2,-.3,RED],[.5,-.5,RED],[1.1,.3,HAZ],[2.5,.3,RED],[-1.2,.5,HAZ]];
 return[
  P(Bx([0,-.02,0],[3.1,.05,1],.035),BLUE,{cl:.7,cf:(x,y,z)=>sin(x*5+sin(z*6)*1.4)>.9?'#6fc0dd':BLUE}),
  P(U(.04,two(s=>Cp([-3.1,.02,s*1],[3.1,.02,s*1],.07)),two(s=>Cp([s*3.1,.02,-1],[s*3.1,.02,1],.07))),WOODEN,{cl:.4}),
  P(U(0,I),OLIVE2,{cl:.2}),
  P(U(0,[[-2.25,-.33],[.85,.2],[.25,-.42]].map(([x,z])=>Cy([x,.06,z],[x+.03,.3,z],.16,.03,.02))),STONE,{cl:.2,cs:.7}),
  P(U(0,pins.map(([x,z])=>Cp([x,.05,z],[x,.52,z],.026))),NIGHT,{cs:.6}),
  ...[RED,HAZ].map(c=>P(U(0,pins.filter(q=>q[2]==c).map(([x,z])=>Xf(Poly([[0,.11],[.36,.04],[.24,0],[.36,-.1],[0,-.1]],.028,.012),[x,.42,z]))),c,{cs:.6})),
  P(Tu(.02,[[-2,.52,-.3],[-.7,.2,.1],[.5,.52,-.5],[1.6,.2,0],[2.5,.52,.3]],.028),'#ff5340',{cs:.7}),
  P(U(.08,El([-.4,.13,.74],[.36,.13,.14]),Bx([-.35,.28,.74],[.1,.08,.07],.04)),STEEL_,{m:1,cl:.6}),
  P(U(.02,Cp([-.31,.32,.74],[-.31,.5,.74],.027),Cp([-.31,.5,.74],[-.2,.5,.74],.027),Bx([-.8,.13,.74],[.04,.13,.025],.012)),RED,{cs:.5}),
 ]};
// the wall of screens: its board, eight heavy bezels, a strip of knobs. z 0 is .02 behind the board's face
const screens=()=>{
 const at=f=>[0,1,2,3].flatMap(i=>[0,1].map(j=>f(-4.1+i*2.75,1.2+j*1.65,i+j*4)));
 return[
  P(Bx([0,2.05,-.02],[5.8,1.76,.07],.07),DARK,{cl:.3}),
  P(U(0,at((x,y)=>Su(.035,Bx([x,y,.05],[1.34,.8,.1],.13),Bx([x,y,.2],[1.14,.62,.13],.1)))),OLIVE2,{cl:.5,m:1,cs:.7}),
  P(U(0,at((x,y)=>two(s=>two(t=>Sp([x+s*1.22,y+t*.69,.15],.05))))),METAL,{m:1,cs:.35}),
  P(U(0,[-5.2,-4.7,-2.4,-1.9,1.5,4.1,4.6,5.1].map(x=>Cy([x,.38,0],[x,.38,.2],.13,.04))),METAL,{m:1,cs:.6}),
  P(U(0,[-3.9,-3.5,.1,.5,2.6].map(x=>El([x,.38,.07],[.11,.11,.09]))),'#ff5340',{e:1,cs:.6}),
  P(Bx([-1,.36,.07],[.5,.13,.04],.03),HAZ,{cs:.6}),
 ]};
// the frame of a bunk bed, the beds go in at y 0 and 1.4; a ladder and a sock at its foot
const bunkframe=()=>[
 P(U(.05,[-1.08,1.12].map(x=>two(s=>[Cp([x,.05,s*.74],[x,2.3,s*.74],.085),Sp([x,2.34,s*.74],.13)])),two(s=>Cp([-1.08,2.05,s*.74],[1.12,2.05,s*.74],.05)),[-1.08,1.12].map(x=>Cp([x,2.15,-.74],[x,2.15,.74],.05))),DARK,{m:1,cl:.5}),
 P(U(.04,[.25,.68].map(x=>Tu(.03,[[x,0,.9],[x,1.75,.79]],.05)),[.35,.75,1.15,1.55].map(y=>Cp([.25,y,.9-y*.063],[.68,y,.9-y*.063],.045))),METAL,{m:1}),
 P(U(.1,Tu(.06,[[-.9,2.06,.76],[-.88,1.7,.8],[-.86,1.5,.8]],[.07,.09,.085]),El([-.76,1.47,.8],[.15,.085,.08])),'#f2e6cc',{cs:.7,cf:(x,y,z)=>y>1.85?RED:'#f2e6cc'}),
];
// a shelf for tins: planks at .5, 1.5, 2.5
const shelf=w=>()=>[
 P(U(0,[.5,1.5,2.5].map(y=>Bx([0,y,0],[w/2,.06,.32],.04))),METAL,{m:1,cl:.4}),
 P(U(.04,two(s=>[two(t=>Cp([s*w/2,.05,t*.26],[s*w/2,3.05,t*.26],.065)),Cp([s*w/2,3.05,-.26],[s*w/2,3.05,.26],.05),two(t=>Sp([s*w/2,.07,t*.26],.1))])),DARK,{m:1,cl:.5}),
];
// one tin of bananas, .52 high: metal, a fat yellow label. Nearly a hundred of them stand about, so no more than that
const tin=()=>[
 P(Cy([0,-.26,0],[0,.26,0],.168,.03),METAL,{m:1,cl:.5,nl:1}),
 P(Cy([0,-.15,0],[0,.13,0],.188,.02),BANANA,{cl:.3,nl:1}),
];
// a tank of the lab: plinth, cap, four ribs in front and a green light behind. Open to -x
const vatbase=()=>[
 P(U(.08,Cy([0,0,0],[0,.62,0],1.46,.1,1.34),To([0,.1,0],[0,1,0],1.44,.09)),DARK,{cl:.4,m:1}),
 P(To([0,.68,0],[0,1,0],1.24,.11),HAZ,{cl:.4,cf:(x,y,z)=>floor(atan2(z,x)*16/PI/2+16)%2?NIGHT:HAZ}),
 P(U(0,ring(6,a=>Sp([cos(a+.2)*1.4,.36,sin(a+.2)*1.4],.12))),METAL,{m:1,cs:.6}),
];
const vat=()=>[
 ...vatbase(),
 P(U(.12,Cy([0,3.75,0],[0,4.22,0],1.34,.12),El([0,4.18,0],[1.1,.42,1.1]),Cy([0,4.4,0],[0,5.4,0],.3,.05),To([0,5.3,0],[0,1,0],.3,.08)),DARK,{cl:.5,m:1}),
 P(To([0,3.8,0],[0,1,0],1.24,.11),HAZ,{cl:.4}),
 P(In(.04,Su(.04,Cy([0,.6,0],[0,3.85,0],1.22,.04),Cy([0,0,0],[0,5,0],1.06,.02)),Pl([-1,0,0],-.72)),'#2fbf92',{e:1,cf:(x,y,z)=>sin(y*3+z*2)>.75?'#6dffc4':'#2fbf92'}),
 P(U(0,[.5,.75,1.25,1.5].map(k=>Cp([cos(PI*k)*1.15,.6,sin(PI*k)*1.15],[cos(PI*k)*1.15,3.85,sin(PI*k)*1.15],.065)),two(s=>To([0,2.25+s*.75,0],[0,1,0],1.15,.05))),'#c8ffd9',{cl:1,cs:.8}),
];
// the one that got out: the foot, and teeth of glass
const vatbroken=()=>[
 ...vatbase(),
 P(Su(.02,U(0,ring(9,(a,i)=>{const h=.45+i*5%4*.3,c=cos(a),s=sin(a),w=.34,at=(u,y)=>[c*1.15-s*u,y,s*1.15+c*u];return Tu(.08,[at(0,.65),at((i%3-1)*.14,.65+h)],[.2,.015])}))),'#c8ffd9',{cl:1,cs:.6}),
 P(U(.1,El([0,.64,0],[1.05,.07,1.05]),El([-1.1,.62,.3],[.34,.1,.28]),Tu(.06,[[-1.3,.6,.3],[-1.46,.3,.34],[-1.52,.06,.36]],[.13,.08,.1])),'#6dffc4',{e:1}),
];
// a banana as big as a man, who was one, or the other way round. Looks to -x
const bananaman=()=>{
 const B=Tu(.16,[[-.05,1.38,-.06],[-.06,1.85,-.34],[-.07,2.5,-.4],[-.06,3,-.18],[-.02,3.34,.16]],[.17,.4,.46,.34,.11]);
 const eye=(z,y,r)=>[P(Sp(onto(B,[-2,y,z],[0,y,z],-.03),r),WHITE,{cl:1,cs:.5}),P(Sp(add3(onto(B,[-2,y,z],[0,y,z],-.03),[-r*.86,-.01,0]),r*.46),NIGHT,{cs:.35,nl:1})];
 const add3=(a,b)=>a.map((v,i)=>v+b[i]),at=(z,y)=>onto(B,[-2,y,z],[0,y,z],.01);
 return[
  P(B,BANANA,{cl:.5,cf:(x,y,z)=>sin(x*9+2)*sin(y*8)*sin(z*10)>.55?'#c98a1a':BANANA}),
  P(U(.04,Cp([-.02,3.3,.14],[.02,3.52,.34],.09,.07),Sp([-.05,1.34,-.05],.16)),'#7a4a34',{cl:.3,cs:.8}),
  ...eye(-.52,2.72,.17),...eye(-.15,2.88,.11),
  P(Tu(.02,[at(-.62,2.28),at(-.48,2.16),at(-.32,2.24),at(-.18,2.15),at(-.04,2.3)],.042),NIGHT,{cs:.5,nl:1}),
  P(U(.06,two(s=>[Tu(.04,[[s*.1-.05,2.05,-.36+s*.4],[-.34,1.75,-.36+s*.72],[-.62,1.9,-.36+s*.62]],[.1,.075,.065]),Sp([-.66,1.92,-.36+s*.62],.115)])),SKIN,{cl:.3,cs:.8}),
  P(U(.05,two(s=>Tu(.04,[[s*.1-.1,2,-.38],[-.4,1.6+s*.05,-.38+s*.5],[-.34,1.2,-.4+s*.75]],[.17,.1,.02]))),'#e8c520',{cl:.4}),
 ]};
// what is left of the ape from the third tank: three eyes, one mood. Looks to -x, floats with y .95 to 3.5
const apeblob=()=>{
 const t=f=>Xf(f,[0,0,0],[0,-PI/2,0]);
 const B=U(.18,El([0,2.12,0],[.5,.6,.44]),El([0,2.94,.06],[.42,.4,.38]),two(s=>Tu(.08,[[s*.4,2.4,0],[s*.74,1.9,.16],[s*.62,1.38,.28]],[.18,.14,.15])),two(s=>Tu(.08,[[s*.22,1.72,0],[s*.36,1.3,.14],[s*.22,1.1,.28]],[.18,.12,.13])),two(s=>Sp([s*.42,2.98,0],.16)));
 const muzzle=U(.1,El([0,2.8,.36],[.28,.19,.2]),two(s=>Sp([s*.12,3.05,.36],.15)),Sp([0,3.18,.34],.13));
 return[
  P(t(B),FUR,{cl:.25}),
  P(t(U(.08,muzzle,El([0,2.05,.36],[.28,.34,.14]),two(s=>Sp([s*.66,1.32,.32],.14)),two(s=>El([s*.44,2.98,.12],[.07,.1,.06])))),SKIN,{cl:.3,cs:.8}),
  ...[[-.13,3.03,.1],[.13,3.04,.085],[.01,3.22,.075]].flatMap(([x,y,r])=>[P(t(Sp([x,y,.47],r)),WHITE,{cl:1,cs:.45}),P(t(Sp([x+.01,y-.01,.47+r*.86],r*.45)),NIGHT,{cs:.35,nl:1})]),
  P(t(Tu(.02,[[-.16,2.74,.54],[-.05,2.7,.56],[.07,2.76,.57],[.17,2.72,.53]],.034)),NIGHT,{cs:.45,nl:1}),
  P(t(Xf(Bx([0,0,0],[.04,.06,.025],.012),[.09,2.69,.55])),WHITE,{cs:.4}),
  P(t(Tu(.04,[[-.1,3.3,.06],[.04,3.48,.1],[.16,3.4,.14]],[.08,.055,.02])),FUR,{cs:.7}),
 ]};
// four flasks on a desk, each brewing something else
const flasks=()=>{
 const one=(x,r,c)=>{const y=r*.92;return[
  P(El([x,y,0],[r,r*.95,r]),c,{e:1,cf:(a,b,d)=>b>y+r*.45?'#e6fff4':c}),
  P(U(.03,Cy([x,y+r*.7,0],[x,y+r+.3,0],.055,.015),To([x,y+r+.3,0],[0,1,0],.065,.025)),'#c8ffd9',{cl:1,cs:.6}),
  P(Sp([x+r*.1,y+r+.34,0],.06),WOODEN,{cs:.6}),
 ]};
 return[...one(-1,.24,'#6dffc4'),...one(-.35,.18,'#ff6ad5'),...one(.3,.21,'#ffe23d'),...one(1,.16,'#6dffc4'),
  P(Tu(.04,[[-1,.74,0],[-.72,.9,.1],[-.35,.68,0]],.028),'#c8ffd9',{cl:1,cs:.6}),
  P(U(.03,Bx([.65,.03,0],[.2,.03,.14],.015),Cp([.6,.09,.02],[.76,.09,-.03],.045)),BONE,{cs:.7})];
};
// the armoured vending slot: a hatch with a face. Front at +z, its foot at y 1
const locker=()=>{
 const B=Bx([0,2.2,0],[1.2,1.2,.48],.17),mouth=Bx([0,2.55,.5],[.74,.17,.2],.1);
 return[
  P(Su(.04,B,mouth),OLIVE,{cl:.45,cf:(x,y,z)=>sin(x*4+y*3)*sin(y*5-x*2)>.74?'#55632f':OLIVE}),
  P(Bx([0,2.55,.3],[.76,.19,.05],.03),NIGHT,{cl:.2}),
  P(U(0,[-.5,-.25,0,.25,.5].map((x,i)=>Cp([x,2.72,.44],[x,2.62-i%2*.05,.44],.075,.02))),METAL,{m:1,cs:.7}),
  P(U(.04,Bx([0,2.8,.46],[.86,.085,.09],.05),Bx([0,2.3,.46],[.86,.085,.09],.05)),DARK,{m:1,cl:.5}),
  P(In(.01,Of(B,.025),Bx([0,1.5,0],[2,.17,1],.01)),HAZ,{cl:.4,cf:(x,y,z)=>floor((x+y)*3.4+20)%2?NIGHT:HAZ}),
  ...two(s=>[P(Cy([s*.4,3.05,.38],[s*.4,3.05,.52],.2,.05),METAL,{m:1}),P(El([s*.4,3.04,.52],[.12,.12,.06]),'#ff5340',{e:1,cs:.6})]).flat(),
  P(U(0,two(s=>Tu(.02,[[s*.16,3.34,.5],[s*.66,3.22,.5]],.06))),NIGHT,{cs:.6}),
  P(U(0,two(s=>[1.2,1.85,3.2].map(y=>Sp([s*1.02,y,.47],.085)))),METAL,{m:1,cs:.6}),
  P(U(.04,To([0,1.9,.54],[0,0,1],.2,.05),Cp([-.2,1.9,.54],[.2,1.9,.54],.035),Cp([0,1.7,.54],[0,2.1,.54],.035),Cp([0,1.9,.46],[0,1.9,.56],.07)),RED,{cl:.7,cs:.8}),
 ]};
// the steel roof of the armoured stop on two posts at x -3.1 and 3.3, z -.6
const canopy=()=>[
 P(Xf(Di(U(.05,Bx([.1,0,0],[3.75,.09,1.05],.07),[-3.5,-2.4,-1.3,-.2,.9,2,3.1].map(x=>Cp([x+.1,.07,-1],[x+.1,.07,1],.11))),(x,y,z)=>.05*max(0,1-hypot(x-2.2,z-.6)/.8),.05),[0,4.22,.1],[.08,0,0]),OLIVE,{cl:.5,cf:(x,y,z)=>sin(x*2.2+1)*sin(z*3.4)>.65?RUST2:floor((x-.1)/1.1+9.5)%2?OLIVE:OLIVE2}),
 P(U(.08,[-3.1,3.3].map(x=>[Tu(.04,[[x,1,-.6],[x,4.15,-.6]],.13),Cy([x,1,-.6],[x,1.2,-.6],.28,.06),Tu(.04,[[x,3.4,-.6],[x,4.08,.4]],.08)])),DARK,{m:1,cl:.5}),
 P(Xf(Bx([0,0,0],[3.86,.13,.07],.05),[.1,4.13,1.16],[.08,0,0]),HAZ,{cl:.4,cf:(x,y,z)=>floor(x*2.4+20)%2?NIGHT:HAZ}),
];
// an ammunition box with a strap, a latch and the skull of a monke
const crate=()=>{
 const B=U(.03,Bx([0,-.04,0],[.41,.26,.28],.07),Bx([0,.22,0],[.44,.075,.31],.05));
 return[
  P(B,'#5a6438',{cl:.4}),
  P(U(0,two(s=>In(.01,Of(B,.022),Bx([s*.27,0,0],[.06,1,1],.01)))),HAZ,{cl:.3,cs:.7}),
  P(U(0,two(s=>To([s*.45,.02,0],[1,0,0],.1,.035))),DARK,{m:1,cs:.6}),
  P(U(.05,Sp([0,0,.27],.11),two(s=>Sp([s*.11,.02,.27],.05)),El([0,-.08,.28],[.075,.055,.06])),BONE,{cs:.5}),
  P(U(0,two(s=>Sp([s*.044,.012,.37],.032))),NIGHT,{cs:.35,nl:1}),
  P(Bx([0,.16,.31],[.06,.07,.03],.015),STEEL_,{m:1,cs:.5}),
 ]};

const THINGS={
 drive:[drive,1000,{cell:.05}],arm:[arm,2500,{cell:.05,ink:.04}],hardhat:[hardhat,900,{cell:.028,ink:.035}],raft:[raft,1100,{cell:.03,ink:.025}],
 grate:[grate,600,{cell:.045,ink:.03}],lurker:[lurker,200,{cell:.016}],flange:[flange,500,{cell:.05,ink:.035}],band:[band,90,{cell:.05,ink:.025}],collar:[collar,200,{cell:.03,ink:.025}],
 cart:[cart,900,{cell:.024,ink:.018}],rat:[rat,450,{cell:.014,ink:.013}],pick:[pick,300,{cell:.028,ink:.02}],lunch:[lunch,350,{cell:.018,ink:.015}],
 mug:[mug,240,{cell:.01,ink:.01}],rod:[rod,220,{cell:.022,ink:.014}],boot:[boot,500,{cell:.016,ink:.015}],plunger:[plunger,380,{cell:.022,ink:.018}],
 sign:[sign,1100,{cell:.04,ink:.03}],hands:[hands,80,{cell:.014,ink:.012}],
 pad:[pad,700,{cell:.055,ink:.035}],gantry:[gantry,2000,{cell:.06,ink:.04}],tank:[tank,600,{cell:.035,ink:.028}],button:[button,1500,{cell:.032,ink:.02}],
 doorring:[doorring,800,{cell:.06,ink:.035}],door:[door,2200,{cell:.04,ink:.03}],countdown:[countdown,600,{cell:.022,ink:.022}],
 stovepipe:[stovepipe,320,{cell:.03,ink:.022}],dishfoot:[dishfoot,240,{cell:.03,ink:.022}],mapboard:[mapboard,1500,{cell:.024,ink:.016}],
 screens:[screens,1300,{cell:.04,ink:.022}],bunkframe:[bunkframe,600,{cell:.03,ink:.02}],shelf:[shelf(3),300,{cell:.036,ink:.022}],shelf2:[shelf(2.6),300,{cell:.036,ink:.022}],
 tin:[tin,80,{cell:.03,ink:.012}],vat:[vat,1000,{cell:.055,ink:.035}],vatbroken:[vatbroken,900,{cell:.035,ink:.028}],
 bananaman:[bananaman,1200,{cell:.02,ink:.022}],apeblob:[apeblob,1300,{cell:.022,ink:.022}],flasks:[flasks,600,{cell:.014,ink:.012}],
 locker:[locker,1100,{cell:.028,ink:.026}],canopy:[canopy,800,{cell:.045,ink:.03}],crate:[crate,300,{cell:.016,ink:.015}],
};
