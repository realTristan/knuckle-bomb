// Theme park and mall: three more carousel mounts, the carousel, the drop tower, a flume log, bunting poles,
// the fountain monke and the sides of the escalators
const PI=Math.PI,{sin,cos,atan2,hypot,abs,max,min,floor}=Math,two=f=>[-1,1].map(f);
const GOLD='#ffb91f',RED='#e23a2b',HOT='#ee2f78',NIGHT='#1c1230',WHITE='#fffaf0',CREAM_='#fff0d8',YELLOW='#ffd23a',CYAN_='#3fd8ff',VIOLET='#7c3df0',STEEL_='#9aa2c4',FUR='#8a5230',SKIN='#f0b98a',LIGHT='#fff3a0';
const fract=v=>v-floor(v);
// a pair of wild eyes that look along +z: white, and a pupil that never looks the same way twice
const peep=(x,y,z,r,o=[0,0],cross=.25)=>[
 P(U(0,two(s=>El([s*x,y,z],[r,r*1.1,r*.72]))),WHITE,{cl:1,cs:.6}),
 P(U(0,two(s=>El([s*x-s*r*cross+o[0],y+o[1]+s*r*.14,z+r*.66],[r*(s<0?.42:.3),r*(s<0?.46:.34),r*.24]))),NIGHT,{cl:.6,cs:.4,nl:1}),
];
// buck teeth: two, side by side, hanging from y
const teeth=(y,z,w,h,d=w*.5)=>P(U(0,two(s=>Bx([s*w*.54,y-h/2,z],[w*.48,h/2,d/2],w*.2))),WHITE,{cl:.8,cs:.45});

// ---------- the mounts fill the same place as extra_carousel_mount: nose along +z, seat at 1.9, the pole through the middle
const pole=()=>[
 P(Cy([0,.5,0],[0,5.9,0],.075,.02),'#ffd968',{m:1,cl:.8,cs:.7,cf:(x,y,z)=>fract(y*1.1+atan2(z,x)/(2*PI))<.5?'#ffd968':HOT}),
 P(U(0,Sp([0,5.9,0],.16),Sp([0,.52,0],.13)),GOLD,{m:1,cs:.7}),
];
// a saddle cloth round the body, a seat with a high back, a gold edge
const saddle=(body,col,y)=>[
 P(In(.03,Of(body,.05),Bx([0,y-.08,-.18],[.8,.32,.32],.09)),col,{cl:.5}),
 P(U(.06,Cp([-.17,y+.07,-.45],[.17,y+.07,-.45],.09),Cp([-.16,y+.05,.1],[.16,y+.05,.1],.06)),GOLD,{m:1,cl:.6,cs:.6}),
];
const trot=(x,pts,r=[.17,.11,.09])=>Tu(.04,pts.map(([y,z])=>[x,y,z]),r);
const hooves=(at,col,r=.13)=>P(U(0,at.map(([x,y,z])=>Cy([x,y+.08,z],[x,y-.12,z],r*.85,.035,r))),col,{cl:.7,cs:.7});

// ---------- the flume log: 2.8 long, riders stand in it at y .55
const logOut=()=>Bx([0,.16,-.08],[.66,.6,1.31],.42);
const logIn=()=>Bx([0,.98,-.1],[.47,.52,1.08],.2);

// ---------- the canopy of the carousel: a sagging tent, thin at the rim
const roofY=r=>6.62+2.25*max(0,1-r/6.35)**1.5;
const tent=()=>mk((x,y,z)=>{const r=hypot(x,z),a=atan2(z,x),sag=.13*abs(sin(a*6))*min(1,r/3)*min(1,(6.4-r)/.6+.3);return max((y-roofY(r)+sag)*.6,6.2-y,r-6.38)},[-6.4,6.2,-6.4,6.4,9,6.4]);

const THINGS={
 // ---------- a banana that was peeled for this job and is thrilled about it
 mount_banana:[()=>{
  const B=U(.2,Tu(.14,[[0,2.55,-1.35],[0,1.9,-1.02],[0,1.5,-.4],[0,1.46,.3],[0,1.7,.85],[0,2.28,1.12],[0,2.72,1.1]],[.07,.24,.37,.4,.38,.27,.13]));
  const front=(x,y,o=0)=>onto(B,[x,y,3],[x,y,.75],o);
  const peel=s=>Tu(.05,[[s*.3,1.6,.3],[s*.62,1.58,.12],[s*.7,1.24,-.2],[s*.82,1.16,-.6]],[.13,.12,.09,.035]);
  const feet=[[-.2,.78,.78],[.2,.92,1.06],[-.2,.66,-.95],[.2,.6,-.6]];
  return[
   P(B,'#ffd52e',{cl:.6,sk:1}),
   P(U(.04,Sp([0,2.57,-1.36],.085),Cp([0,2.72,1.1],[0,2.96,1.04],.1,.075)),'#6e4424',{cs:.6}),
   P(U(0,two(peel)),'#ffe88a',{cl:.4,cs:.7}),
   P(U(.03,trot(-.2,[[1.3,.4],[1.0,.86],[.78,.78]],.065),trot(.2,[[1.3,.4],[1.1,1.0],[.92,1.06]],.065),trot(-.2,[[1.25,-.4],[.92,-.62],[.66,-.95]],.065),trot(.2,[[1.25,-.4],[.88,-.34],[.6,-.6]],.065)),NIGHT,{cl:.3,cs:.6}),
   P(U(0,feet.map(([x,y,z])=>El([x,y-.04,z+.07],[.12,.1,.18]))),HOT,{cl:.7,cs:.7}),
   ...saddle(B,VIOLET,1.86),
   ...peep(.17,front(.17,2.22)[1],front(.17,2.22)[2]-.01,.17),
   P(In(.01,Of(B,.018),El([0,1.8,1.3],[.27,.15,.4])),'#5a0e2c',{cs:.5}),
   teeth(1.93,front(.06,1.86)[2]+.03,.1,.17,.09),
   ...pole(),
  ]},1600,{cell:.028,ink:.03}],

 // ---------- a shark who says he only wants to give rides
 mount_shark:[()=>{
  const B=U(.18,El([0,1.5,.1],[.43,.44,.95]),El([0,1.52,.78],[.37,.34,.55]),Tu(.14,[[0,1.5,-.4],[0,1.62,-1.08],[0,1.82,-1.44]],[.36,.17,.1]));
  const fin=(pts,h=.07)=>Xf(Poly(pts,h,.04),[0,0,0],[0,-PI/2,0]);
  const mouth=El([0,1.27,1.28],[.5,.17,.5]);
  const front=(x,y,o=0)=>onto(B,[x,y,3],[x,y,.75],o);
  return[
   P(Su(.04,B,mouth),'#5b8ec9',{cl:.6,sk:1}),
   P(U(.05,fin([[-.52,1.8],[-1.06,2.62],[-1.0,1.72]]),fin([[-1.34,1.86],[-1.86,2.52],[-1.58,1.72],[-1.74,1.14],[-1.36,1.62]]),
     two(s=>Xf(Poly([[0,.18],[s*.42,-.34],[s*.08,-.2]],.06,.04),[s*.36,1.34,.24],[0,0,0]))),'#47739f',{cl:.5,sk:1}),
   P(Su(.03,In(.03,Of(B,.022),Bx([0,.9,.1],[1,.42,1.5],.05)),Of(mouth,.03)),CREAM_,{cl:.5,cs:.7}),
   P(In(.02,Of(mouth,.03),Of(B,-.09)),'#b3203c',{cs:.6}),
   P(U(0,[-.24,-.12,0,.12,.24].map(x=>Cp([x,1.46,front(x,1.5)[2]-.09],[x,1.3,front(x,1.42)[2]-.04],.055,.008))),WHITE,{cl:.8,cs:.4}),
   P(U(0,[-.18,-.06,.06,.18].map(x=>Cp([x,1.07,front(x,1.06)[2]-.08],[x,1.2,front(x,1.1)[2]-.05],.05,.008))),WHITE,{cl:.8,cs:.4}),
   ...peep(.22,1.76,front(.22,1.76)[2]-.02,.14),
   P(U(0,two(s=>Cp([s*.1,2.0,front(.1,1.92)[2]-.03],[s*.36,1.93,front(.3,1.9)[2]-.07],.05,.035))),'#2f4d77',{cs:.5}),
   ...saddle(B,HOT,1.9),
   // a plaster: somebody bit back
   P(In(.006,Of(B,.018),Xf(Bx([0,0,0],[.6,.055,.12],.02),[0,1.66,-.76],[.6,0,0])),'#f0c49a',{cs:.5}),
   ...pole(),
  ]},1200,{cell:.028,ink:.03}],

 // ---------- a pig that has not galloped since school
 mount_pig:[()=>{
  const B=U(.22,El([0,1.48,-.2],[.46,.46,.7]),El([0,1.6,.42],[.42,.42,.4]),El([0,2.02,.8],[.36,.36,.34]),Cp([0,1.94,.95],[0,1.93,1.17],.19,.2));
  const feet=[[-.24,.72,.74],[.24,.9,1.0],[-.24,.64,-.98],[.24,.56,-.66]];
  return[
   P(U(.07,B,trot(-.24,[[1.3,.34],[.96,.78],[.72,.74]],[.18,.12,.1]),trot(.24,[[1.3,.34],[1.1,.96],[.9,1.0]],[.18,.12,.1]),trot(-.24,[[1.3,-.55],[.94,-.68],[.64,-.98]],[.2,.12,.1]),trot(.24,[[1.3,-.55],[.9,-.42],[.56,-.66]],[.2,.12,.1])),'#ff9cbc',{cl:.55,sk:1}),
   P(U(.03,two(s=>Tu(.04,[[s*.2,2.28,.74],[s*.36,2.56,.72],[s*.44,2.5,.94]],[.13,.09,.02]))),'#f2749c',{cl:.4,cs:.7}),
   P(Tu(.02,[[0,1.6,-.86],[0,1.74,-1.04],[.12,1.86,-1.06],[.14,1.72,-1.1],[.02,1.72,-1.2],[-.06,1.9,-1.22]],[.07,.06,.055,.05,.04,.03]),'#f2749c',{cs:.5}),
   hooves(feet,'#8a3f63'),
   P(El([0,1.93,1.27],[.21,.17,.09]),'#f2749c',{cl:.6,cs:.6}),
   P(U(0,two(s=>El([s*.08,1.94,1.35],[.042,.066,.035]))),NIGHT,{cs:.35,nl:1}),
   ...peep(.17,2.2,1.06,.13),
   teeth(1.77,1.17,.085,.16,.07),
   ...saddle(El([0,1.48,-.2],[.46,.46,.7]),'#2f86e8',1.9),
   // butcher's chart, half scrubbed off
   P(In(.004,Of(B,.014),U(0,[-.62,-.46,-.3].map((z,i)=>Xf(Bx([0,0,0],[.7,.016,.06],.008),[0,1.44+i%2*.03,z],[PI/2,0,0])))),'#b8486e',{nl:1,cs:.4}),
   ...pole(),
  ]},1850,{cell:.026,ink:.03}],

 // ---------- the flume log, hollowed out, with a beaver who was not asked
 log:[()=>{
  const bark=Di(logOut(),(x,y,z)=>{const a=atan2(y-.16,x)*13/(2*PI)+.12*sin(z*4);return .04*max(0,1-abs(fract(a)-.5)*5)-.012},.05);
  const hole=logIn();
  const head=U(.12,El([0,.46,1.42],[.37,.34,.3]),two(s=>El([s*.17,.34,1.6],[.2,.16,.17])));
  return[
   P(Su(.04,bark,Of(hole,.035)),'#8a5230',{cl:.25}),
   P(Su(.02,In(.03,Of(hole,.1),Of(logOut(),-.045)),hole),'#e8b46c',{cl:.3,cs:.8}),
   P(U(.04,two(s=>Tu(.05,[[s*.5,.66,-1.08],[s*.52,.67,0],[s*.5,.66,.92]],.085)),Cp([-.46,.65,-1.16],[.46,.65,-1.16],.09)),'#c98a4a',{cl:.35,cs:.7}),
   // the sawn end at the back, its rings
   P(Cy([0,.14,-1.45],[0,.14,-1.34],.48,.03),'#e8b46c',{cl:.3,cs:.8}),
   P(U(0,To([0,.14,-1.45],[0,0,1],.31,.035),To([0,.14,-1.45],[0,0,1],.16,.032),Sp([0,.14,-1.45],.055)),'#a8663c',{cs:.5,nl:1}),
   // a branch stub with one leaf left
   P(Tu(.04,[[-.56,.28,-.6],[-.74,.5,-.68],[-.78,.68,-.66]],[.12,.08,.07]),'#8a5230',{cs:.7}),
   P(Xf(El([0,0,0],[.07,.17,.1]),[-.79,.84,-.62],[.4,0,.4]),'#4cbb5a',{cl:.5,cs:.6}),
   P(head,'#a8663c',{cl:.4}),
   P(U(.03,two(s=>U(.02,El([s*.29,.75,1.36],[.11,.12,.07])))),'#6e3c24',{cs:.6}),
   P(El([0,.47,1.75],[.12,.085,.07]),NIGHT,{cl:.9,cs:.5}),
   ...peep(.15,.62,1.66,.1),
   teeth(.31,1.76,.1,.22,.08),
   // paws over the edge
   P(U(.03,two(s=>U(.03,[0,1,2].map(i=>Cp([s*.4+(i-1)*.07,.68,1.02],[s*.43+(i-1)*.085,.54,1.28],.065,.05))))),'#6e3c24',{cs:.6}),
  ]},1100,{cell:.025,ink:.03}],

 // ---------- a bunting pole: crooked stripes, and a balloon on top who is scared of heights
 pole:[()=>{
  const at=y=>[.09*sin(y*1.9),y,.04*sin(y*3.1)],seg=i=>Cp(at(.1+i*.6),at(.1+(i+1)*.6),.135-i*.008,.135-(i+1)*.008);
  const B=U(.14,El([0,4.74,0],[.4,.43,.4]),Cp([0,4.38,0],[0,4.5,0],.05,.18));
  const front=(x,y,o=0)=>onto(B,[x,y,2],[x,y,0],o);
  return[
   P(U(0,[0,2,4,6].map(seg)),CREAM_,{cl:.5,cs:.8}),
   P(U(0,[1,3,5].map(seg)),HOT,{cl:.5,cs:.8}),
   P(U(.05,Cy([0,0,0],[0,.16,0],.3,.06,.2),To([...at(4.28)],[0,1,0],.14,.06)),GOLD,{m:1,cl:.6,cs:.7}),
   P(B,'#ffd52e',{cl:.95,sk:1}),
   ...peep(.15,4.86,front(.15,4.86)[2]-.01,.115,[0,-.02]),
   P(In(.01,Of(B,.018),El([0,4.6,.4],[.14,.09,.2])),NIGHT,{cs:.6}),
  ]},700,{cell:.024,ink:.028}],

 // ---------- the drop tower's mast: candy stripes, riveted collars, 28 of it
 mast:[()=>{
  const R=y=>1.0-y*.007,seg=i=>Cy([0,i*2,0],[0,i*2+2,0],R(i*2),.02,R(i*2+2)),joints=Array.from({length:13},(_,i)=>i*2+2);
  return[
   P(U(0,[0,2,4,6,8,10,12].map(seg)),HOT,{cl:.6,cs:1.4}),
   P(U(0,[1,3,5,7,9,11,13].map(seg)),CREAM_,{cl:.5,cs:1.4}),
   P(U(0,joints.map(y=>Cy([0,y-.24,0],[0,y+.24,0],R(y)+.12,.12))),STEEL_,{m:1,cl:.5}),
   P(U(0,joints.flatMap((y,j)=>ring(4,a=>Sp([cos(a+j*.78)*(R(y)+.13),y,sin(a+j*.78)*(R(y)+.13)],.17)))),GOLD,{m:1,cs:.6}),
   P(U(.1,Cy([0,0,0],[0,.3,0],1.3,.08,1.15),Cy([0,.2,0],[0,.7,0],1.1,.1,1.02)),VIOLET,{cl:.5}),
  ]},3200,{cell:.07,ink:.07}],

 // ---------- and on top of it, the manager. 4 high, mouth open, sits on the mast at y 28
 clown:[()=>{
  const H=U(.5,El([0,2.35,-.15],[1.95,1.8,1.65]),two(s=>El([s*.85,1.6,.5],[.95,.8,.9])),El([0,1.15,.5],[1.25,.75,.95]));
  const face=U(.25,two(s=>El([s*.68,2.72,1.14],[.78,.84,.5])),El([0,1.65,1.22],[1.38,.98,.62]));
  const mouth=El([0,1.38,1.85],[.9,.66,.72]);
  const ear=s=>U(.12,To([s*2.15,2.5,-.2],[s*.25,0,1],.46,.24),El([s*2.15,2.5,-.28],[.5,.5,.14]));
  const skin=Su(.07,face,mouth);
  return XP([
   P(Su(.07,H,mouth),FUR,{cl:.3}),
   P(U(0,two(ear)),FUR,{cl:.3,cs:.8}),
   P(U(0,two(s=>El([s*2.16,2.5,-.08],[.3,.31,.12]))),SKIN,{cs:.7}),
   P(skin,SKIN,{cl:.35}),
   P(In(.04,Of(mouth,.05),Of(H,-.25)),'#5a0e2c',{}),
   P(Su(.06,In(.06,Of(mouth,.17),Of(U(.25,H,face),.1)),mouth),RED,{cl:.7,cs:.8}),
   P(U(0,[-.48,-.16,.16,.48].map((x,i)=>Bx([x,1.88-abs(x)*.12,1.75-abs(x)*.2],[.14,i==2?.14:.22,.09],.06))),WHITE,{cl:.8,cs:.6}),
   P(El([0,.92,1.62],[.5,.17,.45]),'#ff6f8f',{cl:.6,cs:.7}),
   P(U(0,two(s=>El([s*.62,2.92,1.55],[.46,.54,.2]))),WHITE,{cl:.7,cs:.6}),
   P(U(0,two(s=>El([s*.57-s*.02,2.86+s*.06,1.74],[.19,.22,.1]))),NIGHT,{cl:.6,cs:.4,nl:1}),
   P(U(0,two(s=>Xf(Poly([[-.09,.72],[.09,.72],[0,.48]],.07,.03),[s*.62,2.9,1.62]))),'#2f86e8',{cs:.5}),
   P(U(0,two(s=>Tu(.05,[[s*.2,3.5,1.5],[s*.68,3.82,1.34],[s*1.15,3.55,1.14]],[.09,.13,.08]))),NIGHT,{cs:.6}),
   P(Sp([0,2.36,1.9],.36),RED,{cl:1,cs:.7}),
   P(U(.14,two(s=>[[1.45,3.38,-.1,.52],[1.88,3.0,-.5,.46],[1.05,3.85,-.35,.42],[1.75,3.65,-.75,.35]].map(([x,y,z,r])=>Sp([s*x,y,z],r))).flat()),'#ff8a1e',{cl:.35}),
   // a hat far too small for him
   P(U(.05,Cy([.25,3.95,0],[.4,4.12,0],.68,.07,.66),Cy([.35,4.05,0],[.72,5.0,0],.46,.1,.12)),VIOLET,{cl:.5,cs:.8}),
   P(Sp([.75,5.05,0],.22),YELLOW,{cl:.8,cs:.6}),
   // the ruff, and bulbs round it
   P(U(.14,ring(11,a=>El([cos(a)*1.5,.42,sin(a)*1.5],[.62,.34,.62])),Cy([0,0,0],[0,.6,0],1.4,.15)),CREAM_,{cl:.4}),
   P(U(0,ring(11,a=>Sp([cos(a+PI/11)*1.92,.46,sin(a+PI/11)*1.92],.2))),LIGHT,{e:1,cs:.6}),
  ],[0,0,0],[.22,0,0])},2300,{cell:.05,ink:.07}],

 // ---------- the ring that falls: eight bucket seats, floor just under the origin, the mast goes through
 seats:[()=>{
  const each=f=>ring(8,(a,i)=>Xf(f(i),[0,0,0],[0,-(a+PI/8),0]));  // built out along +x
  const back=U(.12,Bx([2.05,.72,0],[.18,.7,.46],.17),El([2.08,1.5,0],[.22,.32,.32]),two(s=>El([2.24,.62,s*.44],[.34,.44,.14])),El([2.36,.14,0],[.46,.15,.48]));
  const bar=s=>Tu(.04,[[2.05,1.5,s*.3],[2.38,1.84,s*.46],[2.76,1.6,s*.52],[2.88,1.05,s*.5]],[.1,.11,.11,.115]);
  return[
   P(Su(.05,Cy([0,-.3,0],[0,-.02,0],3.9,.1),Cy([0,-1,0],[0,1,0],1.38,.02)),VIOLET,{cl:.4}),
   P(To([0,-.14,0],[0,1,0],3.94,.24),NIGHT,{cl:.6}),
   P(To([0,.02,0],[0,1,0],1.52,.16),YELLOW,{cl:.6,cs:.7}),
   P(U(0,each(i=>back).filter((_,i)=>i&1)),'#2f86e8',{cl:.6,cs:.8}),
   P(U(0,each(i=>back).filter((_,i)=>!(i&1))),CYAN_,{cl:.6,cs:.8}),
   P(U(0,each(i=>U(.05,El([2.24,1.02,0],[.12,.34,.28]),El([2.44,.27,0],[.34,.08,.32])))),HOT,{cl:.4,cs:.7}),
   P(U(0,each(i=>U(0,two(bar)))),YELLOW,{cl:.8,cs:.7}),
   P(U(0,each(i=>U(0,two(s=>Sp([2.89,1.0,s*.5],.14))))),NIGHT,{cl:.6,cs:.7}),
   P(U(0,ring(8,a=>Sp([cos(a)*3.94,.1,sin(a)*3.94],.15))),LIGHT,{e:1,cs:.6}),
  ]},4000,{cell:.05,ink:.045}],

 // ---------- the carousel's canopy: sagging stripes, a scalloped skirt, bulbs and a crown that slipped
 canopy:[()=>{
  const T_=tent(),wedge=mk((x,y,z)=>{const a=atan2(z,x)*6/(2*PI);return(abs(fract(a)-.5)-.25)*max(.3,hypot(x,z))},[-7,5,-7,7,10,7]);
  const skirt=mk((x,y,z)=>{const r=hypot(x,z),a=atan2(z,x),low=6.2-.5*abs(sin(a*12))**.6;return max(abs(r-6.36)-.11,low-y,y-6.52)},[-6.5,5.7,-6.5,6.5,6.52,6.5]);
  const tilt=f=>Xf(f,[.08,8.88,0],[0,0,-.16],1.35);
  const crown=U(.04,Cy([0,0,0],[0,.38,0],.6,.07,.68),ring(5,a=>U(.03,Cp([cos(a)*.6,.3,sin(a)*.6],[cos(a)*.76,.86,sin(a)*.76],.17,.05),Sp([cos(a)*.78,.92,sin(a)*.78],.11))));
  return[
   P(T_,CREAM_,{cl:.4}),
   P(In(.04,Of(T_,.07),wedge),HOT,{cl:.4}),
   P(skirt,YELLOW,{cl:.5,cs:.8}),
   P(To([0,6.52,0],[0,1,0],6.36,.16),VIOLET,{cl:.5}),
   P(U(0,ring(24,a=>Sp([cos(a)*6.5,6.52,sin(a)*6.5],.19))),LIGHT,{e:1,cs:.7}),
   P(tilt(crown),GOLD,{m:1,cl:.6,cs:.7}),
   P(tilt(U(0,ring(5,a=>Sp([cos(a+PI/5)*.64,.19,sin(a+PI/5)*.64],.14)))),CYAN_,{cl:1,cs:.6}),
   P(Cp([0,8.6,0],[0,9.05,0],.34,.3),VIOLET,{cl:.5}),
   // the brass edge of the deck, down on the floor
   P(To([0,.06,0],[0,1,0],6.22,.11),GOLD,{m:1,cl:.6,cs:1.2}),
  ]},4000,{cell:.07,ink:.06}],

 // ---------- the drum in the middle: mirrors in gold frames, three of them with somebody in them
 drum:[()=>{
  const turn=(i,f)=>Xf(f,[0,0,0],[0,i*PI/3,0]),all=f=>[0,1,2,3,4,5].map(i=>turn(i,f(i))),odd=f=>[0,2,4].map(i=>turn(i,f)),even=f=>[1,3,5].map(i=>turn(i,f));
  const arch=d=>U(.02,Bx([0,2.85,1.22],[.5-d,.9-d,.16],.04),Cy([0,3.72,1.06],[0,3.72,1.38],.5-d,.04));
  return[
   P(Cy([0,.1,0],[0,6.1,0],1.22,.05),'#d99a22',{cl:.5}),
   P(U(0,all(()=>Su(.02,arch(-.1),Bx([0,2.9,1.5],[.42,.86,.2],.05),Cy([0,3.72,1.2],[0,3.72,1.8],.42,.02)))),GOLD,{m:1,cl:.7,cs:.7}),
   P(U(0,odd(arch(.09))),'#bfe8ff',{m:1,cl:1,cs:.7}),
   P(U(0,even(arch(.09))),YELLOW,{cl:.6,cs:.7}),
   // three grinning faces
   P(U(0,even(U(0,two(s=>El([s*.19,3.2,1.38],[.18,.23,.09]))))),WHITE,{cl:.8,cs:.5}),
   P(U(0,even(U(0,two(s=>El([s*.16,3.17+s*.04,1.45],[.095,.115,.055]))))),NIGHT,{cs:.35,nl:1}),
   P(U(0,even(Su(.02,El([0,2.66,1.36],[.34,.3,.1]),Bx([0,2.96,1.4],[.5,.27,.3],.02)))),'#5a0e2c',{cs:.5}),
   P(U(0,even(U(0,two(s=>Bx([s*.1,2.62,1.45],[.09,.11,.05],.035))))),WHITE,{cs:.35}),
   P(U(0,even(U(0,two(s=>El([s*.32,2.86,1.37],[.1,.09,.06]))))),HOT,{cs:.5,nl:1}),
   // streaks on the mirrors
   P(U(0,odd(U(0,Cp([-.18,2.95,1.37],[.16,3.65,1.37],.08,.05)))),WHITE,{e:1,cs:.4,nl:1}),
   P(U(0,ring(6,a=>Cp([cos(a)*1.3,1.62,sin(a)*1.3],[cos(a)*1.3,4.76,sin(a)*1.3],.12))),GOLD,{m:1,cl:.6,cs:.7}),
   P(U(.08,Cy([0,.1,0],[0,.7,0],1.56,.12,1.42),Cy([0,.7,0],[0,1.5,0],1.34,.1),To([0,1.52,0],[0,1,0],1.32,.09)),HOT,{cl:.5}),
   P(U(.08,Cy([0,4.8,0],[0,5.5,0],1.34,.1),Cy([0,5.5,0],[0,6.15,0],1.4,.12,1.75)),HOT,{cl:.5}),
   P(U(0,ring(12,a=>Sp([cos(a)*1.4,5.12,sin(a)*1.4],.14))),LIGHT,{e:1,cs:.6}),
   P(U(0,ring(12,a=>El([cos(a)*1.36,1.08,sin(a)*1.36],[.16,.16,.16]))),CYAN_,{cl:1,cs:.6}),
  ]},6500,{cell:.05,ink:.035}],

 // ---------- the fountain: a chubby golden monke on a shell, gargling. The water leaves its mouth at y 4.4
 statue:[()=>{
  const shell=Su(.06,Di(U(.06,El([0,2.16,0],[1.45,.46,1.45]),ring(11,a=>El([cos(a)*1.34,2.27,sin(a)*1.34],[.36,.18,.36]))),(x,y,z)=>.06*max(0,1-abs(fract(atan2(z,x)*11/(2*PI))-.5)*5)*min(1,hypot(x,z)),.06),Bx([0,2.9,0],[3,.54,3],.02));
  const body=U(.2,El([0,2.8,-.05],[.66,.6,.55]),El([0,2.66,.2],[.56,.46,.5]),Cp([0,3.1,-.05],[0,3.45,-.08],.34,.28),
   two(s=>Tu(.1,[[s*.35,2.5,.1],[s*.95,2.52,.42],[s*.35,2.5,.85]],[.27,.22,.16])),two(s=>Tu(.05,[[s*.52,3.22,0],[s*1.02,2.9,.16],[s*.46,2.68,.68]],[.18,.14,.15])));
  // the head, tipped right back
  const tip=f=>Xf(f,[0,3.86,-.02],[-.25,0,0]);
  const head=U(.18,El([0,0,0],[.58,.54,.52]),El([0,-.14,.22],[.46,.36,.38]));
  const mouth=El([0,-.14,.62],[.17,.17,.22]);
  const pile=[[1.9,.7,1.1],[1.55,.7,1.55],[2.15,.74,1.45],[-2.0,.7,-.6],[-1.75,.7,-1.15],[-.5,.7,2.1],[1.0,.7,-2.0],[-1.5,.7,1.6]];
  return[
   P(U(.16,Cy([0,.3,0],[0,.95,0],.82,.14,.62),Cy([0,.9,0],[0,1.75,0],.62,.1,.52),To([0,1.3,0],[0,1,0],.6,.12),Cy([0,1.65,0],[0,2.0,0],.5,.1,.95)),CREAM_,{cl:.35}),
   P(shell,'#ff8fae',{cl:.6}),
   P(body,GOLD,{cl:.8,m:.5}),
   P(tip(Su(.04,head,mouth)),GOLD,{cl:.8,m:.5}),
   P(tip(U(.03,two(s=>U(.05,To([s*.6,.02,0],[s*.2,0,1],.17,.08),El([s*.6,.02,-.03],[.18,.18,.05]))))),GOLD,{cl:.8,m:.5,cs:.7}),
   P(tip(In(.02,Of(mouth,.015),Of(head,-.06))),'#5a2a14',{cs:.5}),
   P(tip(To([0,-.14,.575],[0,0,1],.15,.065)),'#ffd968',{cl:.8,cs:.5}),
   // the monke face, paler, and eyes that did not expect to be doing this all day
   P(tip(Su(.02,In(.02,Of(head,.018),U(.04,two(e=>El([e*.18,.14,.5],[.23,.24,.3])),El([0,-.18,.5],[.34,.26,.3]))),Of(mouth,.03))),'#ffe27a',{cl:.7,cs:.6}),
   ...XP(peep(.19,.17,.52,.14,[0,.02]),[0,3.86,-.02],[-.25,0,0]),
   P(tip(El([0,.06,.6],[.13,.08,.07])),'#e2961a',{cs:.5}),
   P(tip(Tu(.04,[[0,.5,.06],[.04,.68,.08],[.2,.68,.08]],[.09,.06,.025])),GOLD,{cl:.8,cs:.6}),
   P(In(.006,Of(body,.014),El([0,2.74,.72],[.06,.075,.2])),'#c9781a',{cs:.35,nl:1}),
   // somebody made it modest
   P(Su(.01,In(.02,Of(body,.05),Bx([0,2.48,.2],[.62,.14,.8],.04)),Bx([0,2,0],[2,.3,2],.01)),'#2f86e8',{cl:.5,cs:.6}),
   // what people threw in, and one duck's worth of moss
   P(U(0,pile.map(([x,y,z])=>Cy([x,y,z],[x,y+.07,z],.17,.025))),GOLD,{m:1,cs:.5}),
  ]},3000,{cell:.035,ink:.035}],

 // ---------- a side of an escalator: 12 long, climbs 6 along +z. A plate says no running
 escalator:[()=>{
  const side=(pts,h,r)=>Xf(Poly(pts,h,r),[0,0,0],[0,-PI/2,0]),at=(z,up)=>[z,(z+6)/2+up];
  const slab=side([at(-6,-.12),at(6,-.12),at(6,1),at(-6,1)],.13,.06);
  const ends=(h,r)=>[[-6,.5],[6,6.5]].map(([z,y])=>Cy([-h,y,z],[h,y,z],r,.07));
  const rail=Tu(.06,[[0,.05,-6.4],[0,.5,-6.72],[0,1.05,-6.5],[0,1.16,-5.95],[0,7.16,6.05],[0,7.05,6.5],[0,6.5,6.72],[0,6.05,6.4]],.15);
  const plate=f=>two(s=>Xf(f(s),[s*.13,3.47,0],[0,s*PI/2,0],.9));
  return[
   P(U(.12,slab,ends(.11,.56)),'#8d93c8',{cl:.5,m:.4,sk:1}),
   P(rail,NIGHT,{cl:.9}),
   P(side([at(-5.6,.06),at(5.6,.06),at(5.6,.52),at(-5.6,.52)],.19,.05),YELLOW,{cl:.6,cs:.9}),
   P(U(0,ends(.17,.26)),GOLD,{m:1,cl:.7,cs:.8}),
   P(U(0,plate(()=>Cy([0,0,-.05],[0,0,.05],.66,.03))),WHITE,{cl:.5,cs:.7}),
   // a monke at full tilt
   P(U(0,plate(()=>U(.03,Sp([.14,.26,.05],.11),To([.26,.3,.05],[0,0,1],.05,.028),Cp([.06,.14,.05],[-.08,-.1,.05],.085),
     Tu(.02,[[.04,.1,.05],[.24,0,.05],[.34,.12,.05]],.045),Tu(.02,[[.04,.1,.05],[-.18,.14,.05],[-.3,.02,.05]],.045),
     Tu(.02,[[-.08,-.1,.05],[.14,-.18,.05],[.12,-.4,.05]],.055),Tu(.02,[[-.08,-.1,.05],[-.22,-.28,.05],[-.42,-.24,.05]],.055),Tu(.02,[[-.1,-.08,.05],[-.32,-.02,.05],[-.36,.2,.05],[-.25,.25,.05]],.028)))),NIGHT,{cs:.5,nl:1}),
   P(U(0,plate(()=>U(0,To([0,0,.06],[0,0,1],.62,.075),Xf(Bx([0,0,0],[.6,.055,.035],.02),[0,0,.09],[0,0,-PI/4])))),RED,{cl:.6,cs:.6}),
  ]},1700,{cell:.033,ink:.035}],
};
