// Bat Brat, and the faces and characters the Seesaw Squad and others of this set are made of.
// face: a monke's face cut out of one surface: sockets with the eyes sunk in them, lids, a brow ridge with its brows, a
// mouth cut in. kid: a whole small one, sitting (on the seesaw) or standing (the Bat Brat itself is put together in parts)
(()=>{
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]),any=[-9,-9,-9,9,9,9],F=(d,b=any)=>mk(d,b);
const FUR='#5c3626',BROW='#2e1712',TEAL='#6fae9f',FLESH='#8e7cb4',WHITE='#f6f2e4',TOOTH='#fff3cc',DARK='#1c0f26',MOUTH='#3a0a1c',TONGUE='#e0607e',PINK='#c47a98',RED='#e0303f',ORANGE='#ff8a1e',SHORTS='#2f5fae',WOOD='#d9a45c',TAPE='#33304a',YEL='#ffc814',BLUE='#1f6fe0',GREEN='#20a566';
const front=(f,x,y)=>{let z=1.5;while(z>-.4&&f.d(x,y,z)>0)z-=.005;return z};
const cut=(S,list,base,how)=>[P(Su(0,S,list.map(q=>q[0])),base,how),...list.map(([g,c,lift=.02,o={r:.8}],i)=>P(In(0,Of(S,lift),Su(0,g,list.slice(i+1).map(q=>q[0]))),c,o))];
// brows: height of the ridge at its outer end, middle and inner end
const BROWS={angry:[.9,.84,.68],glee:[.8,.92,.84],worry:[.74,.84,.92],heavy:[.76,.8,.75],sly:[.84,.9,.86]};
function face(o){
 const{skin=TEAL,fur=FUR,iris='#e8a81c',eyes=[.165,.165],brows=['heavy','heavy'],lids=[.1,.1],mouth='grin',ears=true,snout=false,teeth=true,extra,bw=1}=o;
 const skull=U(.16,El([0,.62,-.03],[.6,.55,.54]),El([0,.37,.08],[.53,.33,.43]),two(s=>ball([s*.32,.31,.25],.2)));
 const muzzle=U(.1,El([0,.29,.38],[.43,.21,.31]),El([0,.39,.5],[.2,.13,.2]));
 // the ridge over each eye: which brow, -1 right then 1 left
 const path=s=>{const[a,b,c]=BROWS[brows[s<0?0:1]];return[[s*.47,a,.38],[s*.27,b,.54],[s*.07,c,.57]]};
 const ridge=U(.05,two(s=>Tu(.05,path(s),[.075,.1,.07])));
 const E=[[-.23,.56,.48,eyes[0]],[.23,.56,.48,eyes[1]]];
 const sockets=E.map(([x,y,z,r])=>ball([x,y,z+.15],r+.012));
 // the mouth, carved into the muzzle
 const line={grin:[[-.3,.3],[-.17,.18],[0,.14],[.17,.18],[.3,.31]],smirk:[[-.24,.18],[-.08,.16],[.1,.19],[.28,.3]],sick:[[-.23,.15],[-.1,.22],[.04,.15],[.16,.21],[.24,.16]],shut:[[-.25,.16],[0,.2],[.25,.16]],grit:[[-.3,.2],[0,.18],[.3,.24]]}[mouth];
 // the mouth is a dark region cut into the face, never a shell laid over it
 const pts=line&&line.map(([x,y])=>[x,y]),wide=line&&line.map((_,i)=>mouth=='grin'?(i==0||i==line.length-1?.032:i==2?.075:.062):mouth=='shut'?.032:.046);
 const along=(x,y)=>{let d=9;for(let i=0;i<pts.length-1;i++){const[ax,ay]=pts[i],ux=pts[i+1][0]-ax,uy=pts[i+1][1]-ay,t=Math.max(0,Math.min(1,((x-ax)*ux+(y-ay)*uy)/(ux*ux+uy*uy)));d=Math.min(d,Math.hypot(x-ax-ux*t,y-ay-uy*t)-(wide[i]+(wide[i+1]-wide[i])*t))}return d};
 const oval=(x,y,cy,rx,ry)=>(Math.hypot(x/rx,(y-cy)/ry)-1)*Math.min(rx,ry);
 const M=F(mouth=='grit'?(x,y,z)=>Math.max(oval(x,y-x*.09,.2,.33,.095),.4-z):mouth=='yell'?(x,y,z)=>Math.max(oval(x,y,.2,.29,.175),y-.31-x*x*.5,.4-z):(x,y,z)=>Math.max(along(x,y),.4-z));
 const tongue=F((x,y,z)=>Math.max(oval(x,y,.06,.18,.085),M.d(x,y,z)+.012,.4-z));
 const head=U(.08,skull,muzzle,ridge,mouth=='yell'?[El([0,.08,.36],[.37,.19,.29])]:[]);
 const base=Su(.022,head,sockets);
 const mask=U(.07,ball([-.23,.57,.55],.25),ball([.23,.57,.55],.25),El([0,.25,.55],[.44,.26,.38]));
 const brow=U(0,two(s=>Tu(0,path(s).map(([x,y,z])=>[x,y+.035,z+.02]),[.04,.06,.036].map(r=>r*bw))));
 const L=cut(base,[[mask,skin,.012,{r:.6,nl:1}],[brow,BROW,.03,{r:.8,cs:.7}],
  [M,MOUTH,-.016,{r:.7,nl:1,cs:.6}],...mouth=='yell'?[[tongue,TONGUE,-.006,{r:.4,nl:1,cs:.6}]]:[]],fur,{r:.85});
 if(mouth=='yell'){
  L.push(P(Tu(0,Array.from({length:23},(_,i)=>{const a=i/22*6.2832,x=Math.cos(a)*.29,y=.21+Math.sin(a)*(Math.sin(a)>0?.1+x*x*.5:.185);return[x,y,front(head,x,y)-.012]}),.024),skin,{r:.6,cs:.55}));
  if(teeth)L.push(P(U(0,[-.1,.1].map(x=>Bx([x,.28,front(head,x,.28)-.018],[.07,.055,.03],.028))),TOOTH,{r:.25,cl:.8,cs:.45,lk:1}));
 }else if(mouth=='grit'){
  // clenched: two rows of teeth that meet, set back in the mouth
  L.push(P(U(0,[-.14,0,.14].map(x=>Bx([x,.232+x*.09,front(head,x,.2)-.016],[.066,.046,.032],.024))),TOOTH,{r:.25,cl:.8,cs:.45,lk:1}),
   P(U(0,[-.07,.08].map(x=>Bx([x,.156+x*.09,front(head,x,.2)-.016],[.066,.04,.032],.02))),'#e9d79a',{r:.25,cl:.8,cs:.45,lk:1}),
   P(Tu(0,Array.from({length:23},(_,i)=>{const a=i/22*6.2832,x=Math.cos(a)*.31,y=.2+x*.09+Math.sin(a)*.09;return[x,y,front(head,x,y)-.01]}),.022),skin,{r:.6,cs:.55}));
 }else if(teeth&&mouth!='shut'){
  const xs=mouth=='sick'?[.03]:[-.11,.01];
  L.push(P(U(0,xs.map(x=>{const y=mouth=='grin'?.18:.19;return Bx([x,y,front(head,x,y)-.016],[.05,.045,.028],.024)})),TOOTH,{r:.25,cl:.8,cs:.45,lk:1}));
 }
 if(!snout&&o.nose!==false)L.push(P(U(0,two(s=>El([s*.065,.4,front(head,s*.065,.4)],[.028,.022,.03]))),DARK,{r:.4,nl:1,cs:.4}));
 // eyes: a white ball deep in the socket, iris and pupil on it, a spark, and the lid over its top
 for(let i=0;i<2;i++){const[x,y,z,r]=E[i],s=i?1:-1,k=i?-.03:.03,tilt=brows[i]=='angry'?-s*.45:brows[i]=='worry'?s*.4:0;
  // iris and pupil sit half in the white; the lid goes over all of it, so nothing comes through it
  L.push(P(ball([x,y,z],r),WHITE,{r:.15,cl:1,cs:.6,lk:1}),
   P(ball([x+k,y-.01,z+r-.05],r*.52),iris,{r:.15,cl:1,nl:1,cs:.4,lk:1}),
   P(ball([x+k,y-.01,z+r-.012],r*.28),DARK,{r:.1,cl:1,nl:1,cs:.3,lk:1}),
   P(In(0,ball([x,y,z],r+.05),F((X,Y,Z)=>y+r*(1-lids[i]*2.4)+(X-x)*tilt-Y),F((X,Y,Z)=>z-.02-Z)),skin,{r:.6,cs:.55}));
 }
 if(ears)for(const s of[-1,1]){const c=[s*.68,.54,-.05],f=Xf(El([0,0,0],[.23,.25,.1]),c,[0,s*.36,0]),inner=Xf(El([0,0,0],[.135,.155,.085]),[s*.69,.54,.055],[0,s*.36,0]);
  L.push(...cut(f,[[inner,PINK,-.018,{r:.6,nl:1,cs:.7}]],fur,{r:.85,cs:.8}))}
 if(extra)L.push(...extra(head));
 return L;
}
// ---------- what they wear on top
const cap=()=>{const dome=El([0,.9,-.04],[.65,.43,.6]),c=Su(.008,In(.008,dome,F((x,y,z)=>.95+z*.16-y)),El([0,1.0,.58],[.18,.12,.2]));
 return[P(c,RED,{r:.7}),
  P(Xf(U(.04,El([0,0,0],[.34,.06,.3]),El([0,0,.14],[.29,.055,.2])),[0,.96,-.74],[-.22,0,0]),RED,{r:.7,cs:.8}),P(ball([0,1.34,-.04],.075),WHITE,{r:.6,cs:.6})]};
const beanie=()=>{const dome=El([0,.88,-.04],[.65,.46,.6]),c=In(.008,dome,F((x,y,z)=>.92+z*.1-y));
 return[P(In(0,c,F((x,y,z)=>-x*(z+.04)*4)),YEL,{r:.7}),P(In(0,c,F((x,y,z)=>x*(z+.04)*4)),BLUE,{r:.7}),
  P(Cp([0,1.28,-.04],[0,1.48,-.04],.05),TAPE,{r:.5,cs:.6}),
  P(U(.02,two(s=>Xf(El([0,0,0],[.26,.045,.11]),[s*.25,1.49,-.04],[s*.45,0,s*.14]))),RED,{r:.35,cl:.6,cs:.6}),P(ball([0,1.5,-.04],.085),YEL,{r:.3,cl:.5,cs:.6})]};
const plaster=h=>{const strip=a=>In(.006,Of(h,.035),Xf(Bx([0,0,0],[.13,.045,.4],.02),[-.4,.34,.35],[0,0,a]),F((x,y,z)=>.15-z));return[P(U(.01,strip(.6),strip(-.6)),'#f0b27a',{r:.8,cs:.55})]};
const HEADS=[()=>[...face({nose:false,mouth:'yell',brows:['angry','angry'],eyes:[.17,.155],lids:[.16,.16],extra:plaster}),...cap()],
 ()=>[...face({nose:false,skin:FLESH,iris:'#3fae52',mouth:'grin',brows:['glee','glee'],eyes:[.175,.175],lids:[.02,.02]}),...beanie()]];
// a bat from the hand at a, towards b
const bat=(a,b,r=.17)=>{const d=b.map((v,i)=>v-a[i]),at=k=>a.map((v,i)=>v+d[i]*k);
 return[P(U(.06,Cp(at(-.14),at(.4),.065),Cp(at(.35),at(.94),.075,r)),WOOD,{r:.4,cl:.35}),
  P(ball(at(-.18),.095),WOOD,{r:.5,cs:.7}),P(U(0,Cp(at(.02),at(.22),.082)),TAPE,{r:.8,cs:.6})]};
// a hand: a palm and three thick fingers curled towards dir
const paw=(c,d=[0,-1,0],c0=TEAL)=>{const l=Math.hypot(...d),n=d.map(v=>v/l);return P(U(.05,El(c,[.115,.1,.11]),[-1,0,1].map(i=>Tu(.02,[[c[0]+i*.065,c[1],c[2]+.03],[c[0]+i*.078+n[0]*.14,c[1]+n[1]*.14,c[2]+.03+n[2]*.14]],[.052,.046]))),c0,{r:.65,cs:.8})};
// an arm out of a sleeve: the sleeve grows out of the tee, the bare forearm out of the sleeve
// one surface for the tee with its sleeves and one for the shorts with its thighs, so nothing runs through anything
// ---------- one sitting, whole. Origin: the top of what it sits on, facing +z
const SIZE=.7,HAT=.42;
const sit=(v,tee,trim,skin,arms)=>()=>{
 const T=U(.12,El([0,.14,0],[.25,.18,.2]),El([0,.33,.01],[.27,.23,.21]),ball([-.17,.43,0],.11),ball([.17,.43,0],.11),Cp([0,.45,0],[0,.62,.02],.13,.12));
 const shirt=U(.07,In(.01,T,F((x,y,z)=>.18-y)),...arms.map(([s,e])=>Tu(.04,[s,e],[.13,.095])));
 const legs=[-1,1].map(s=>({k:[s*.2,.07,.4],a:[s*(.23+v*.03),-.3,.48+s*.08*(v?1:-1)],s}));
 const shorts=U(.07,Su(.005,T,F((x,y,z)=>.17-y)),...legs.map(({k,s})=>Tu(.05,[[s*.13,.08,.02],k],[.14,.105])));
 const L=[P(shirt,tee,{r:.85}),P(Su(.005,shorts,shirt),SHORTS,{r:.85}),
  P(Xf(To([0,0,0],[0,1,0],.125,.055),[0,.56,.02],[.15,0,0]),trim,{r:.8,cs:.6})];
 for(const{k,a}of legs)L.push(P(Tu(.04,[k,a],[.085,.065]),skin,{r:.75}),
  P(Su(.01,U(.05,El([a[0],a[1]-.04,a[2]+.08],[.11,.09,.17]),ball(a,.1)),F((x,y,z)=>y-a[1]+.09)),RED,{r:.4,cl:.5}));
 for(const[s,e,h,d]of arms)L.push(P(Tu(.04,[e.map((q,i)=>q+(s[i]-q)*.12),h],[.075,.07]),skin,{r:.75,cs:.9}),paw(h,d,skin));
 // the head, on the same surface scale as the body
 L.push(...HEADS[v]().filter(q=>q.c!='#f0b27a').map(q=>({...q,f:Xf(q.f,[0,HAT,.04],[v?-.04:.06,v?-.16:.14,v?.07:-.05],SIZE),o:{...q.o,cs:(q.o.cs||1)*.95}})));
 return L;
};
// the batter: its inner hand (+x) on the handle, the other up with the bat
const kida=sit(0,ORANGE,WHITE,TEAL,[[[.2,.43,0],[.34,.24,.16],[.13,.27,.3],[0,-.4,-1]],[[-.2,.43,0],[-.46,.36,.06],[-.56,.6,.14],[.2,.5,.5]]]);
// the other: inner hand (-x) on the handle, outer up in the air
const kidb=sit(1,GREEN,YEL,FLESH,[[[-.2,.43,0],[-.34,.24,.16],[-.13,.27,.3],[0,-.4,-1]],[[.2,.43,0],[.48,.5,.06],[.56,.8,.12],[.2,1,0]]]);
// ---------- the Bat Brat on foot: the batter's head on a small body
const T0=()=>U(.17,El([0,.16,0],[.36,.25,.3]),El([0,.46,.04],[.38,.32,.31]),El([0,.76,0],[.42,.3,.29]),two(s=>ball([s*.33,.86,0],.17)),Cp([0,.9,0],[0,1.06,.08],.2,.17));
function body(){
 const T=T0(),num=U(0,Cp([.02,.79,0],[.02,.47,0],.052),Cp([.02,.79,0],[-.1,.69,0],.045),Cp([-.1,.44,0],[.14,.44,0],.042));
 const through=mk((x,y,z)=>Math.max(num.d(x,y,0),.1-z),[-.3,.3,.1,.3,.9,1]);
 const shirt=F((x,y,z)=>.32+.05*Math.sin(Math.atan2(x,z)*8)-y),S=In(.01,Of(T,.03),shirt);
 return[P(Su(.02,T,F((x,y,z)=>y-.25)),SHORTS,{r:.85}),P(In(.01,Of(T,.025),F((x,y,z)=>y-.3)),SHORTS,{r:.85}),
  P(Su(0,S,through),ORANGE,{r:.85}),P(In(0,Of(T,.044),through,shirt),WHITE,{r:.8,cs:.55}),
  P(Xf(To([0,0,0],[0,1,0],.22,.055),[0,1.04,.05],[.2,0,0]),WHITE,{r:.8,cs:.8})];
}
const PAINT={'#1f6fe0':ORANGE,'#163f8c':WHITE,'#3a3358':SHORTS};
const arm=()=>ZPAINT(ZBASE.a.sleeve(),PAINT),leg=()=>ZPAINT(ZBASE.a.jeans(),PAINT);
const batarm=()=>[...arm(),...bat([0,-1.18,.3],[0,-.72,1.34],.17)];
const place=(list,p,rot,s)=>list.map(q=>({...q,f:Xf(q.f,p,rot,s),o:{...q.o,cs:(q.o.cs||1)*Math.min(1,s*1.2)}}));
ZBASE.rider={place,front,face,bat,paw,cut,kida,kidb};
ZADD('rider',{head:[HEADS[0],.016,2000],body:[body,.026,700],arm:[arm,.026,300],batarm:[batarm,.022,460,.024],leg:[leg,.026,200]});
})();
