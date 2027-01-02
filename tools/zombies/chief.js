// The Chief: an old silverback who wears a bull's skull pushed back on his head. Horns, a great mane, knuckles to the ground.
// He carries a rock in his right hand (look.js)
(()=>{
const{hole,topOval,two,ball,where,slab,half,oval,cut,front,eye,teeth,spikes,tube,stitch}=ZK;
const HIDE='#8a7f99',HIDE2='#6d627e',FUR='#3a2430',SILVER='#b9b2c8',BONE='#f1e2b8',HORN='#d9c49a',HORNT='#4a3428',GOLD='#ffc93c',RED='#d8202e',DARK='#1c0f26',TOOTH='#fff3cc',LEATHER='#6b4023',GLOW='#9dff2e';

function head(){
 const skull=U(.18,El([0,.62,-.1],[.58,.52,.5]),El([0,.4,.08],[.6,.34,.44]));
 const muzzle=U(.1,El([0,.3,.42],[.46,.25,.3]),El([0,.45,.54],[.26,.16,.2]));
 const brow=Tu(.08,[[-.52,.6,.36],[-.25,.7,.56],[0,.64,.6],[.25,.7,.56],[.52,.6,.36]],[.09,.13,.11,.13,.09]);
 const socket=two(s=>ball([s*.23,.54,.64],.15)),nostril=two(s=>El([s*.1,.43,.74],[.06,.045,.09]));
 const face=Su(.035,U(.08,skull,muzzle,brow),socket,nostril,El([0,.08,.52],[.42,.15,.36]));
 const mask=where((x,y,z)=>Math.max(.12-z,Math.min(Math.hypot(Math.abs(x)-.23,y-.54)-.3,Math.hypot(x/.52,(y-.32)/.3)*.3-.3)));
 const L=cut(face,[[mask,HIDE,.014,{r:.6,nl:1}],[oval(.3,.33,.13,.09,.2),HIDE2,-.01,{r:.6,nl:1}]],FUR,{r:.85});
 L.push(hole(L.slice(),face,U(0,two(s=>oval(s*0.23,0.54,0.14,0.135,0.3))),DARK),P(U(0,two(s=>El([s*.1,.43,.7],[.05,.035,.03]))),DARK,{r:.8,nl:1,cs:.5}));
 L.push(...eye(-.23,.535,.53,.115,{white:'#ffd23d',iris:RED,glow:1,pupil:.45,lid:.72,slant:-.5,skin:HIDE2}),...eye(.23,.535,.53,.115,{white:'#ffd23d',iris:RED,glow:1,pupil:.45,lid:.72,slant:.5,skin:HIDE2}));
 // upper teeth
 L.push(teeth([-.2,-.07,.07,.2].map((x,i)=>[x,.19,.68-x*x*1.1,.055,.05,[.08,-.05,.06,-.1][i]]),TOOTH));
 // small round ears, one with a gold ring
 for(const s of[-1,1]){const c=[s*.66,.5,-.08],f=Xf(El([0,0,0],[.17,.19,.08]),c,[0,s*.4,0]);
  L.push(...cut(f,[[Xf(El([0,0,0],[.095,.11,.08]),[s*.67,.5,-.0],[0,s*.4,0]),HIDE,-.016,{r:.6,nl:1,cs:.6}]],FUR,{r:.85,cs:.8}))}
 L.push(P(To([.74,.28,-.04],[.2,0,1],.09,.028),GOLD,{r:.25,m:.8,cs:.5}));
 // the bull's skull, worn back on the head: its long nose comes down to between the eyes
 const plate=U(.12,El([0,1.04,.02],[.5,.27,.47]),Tu(.08,[[0,1.06,.25],[0,.94,.53],[0,.73,.72]],[.25,.17,.1]),two(s=>ball([s*.33,1.06,.14],.18)));
 const holes=two(s=>Xf(El([0,0,0],[.13,.09,.2]),[s*.23,.99,.48],[-.4,0,s*.45]));
 const slit=two(s=>Xf(El([0,0,0],[.03,.075,.09]),[s*.05,.76,.8],[-.6,0,-s*.35]));
 const bone=Su(.02,In(.02,plate,half([0,.84,.2],[0,-1,.38])),holes,slit);
 L.push(P(bone,BONE,{r:.45,cl:.3}),P(U(0,two(s=>ball([s*.21,.99,.36],.11))),DARK,{r:.9,nl:1,cs:.7}));
 // a crack down the bone
 L.push(P(tube([[.06,1.32,.12],[.0,1.24,.36],[.08,1.12,.5],[.02,1.02,.6]].map(([x,y])=>[x,y,front(bone,x,y)]),[.026,.02,.016,.008],0),'#6a4a3a',{r:.9,nl:1,cs:.6}));
 // the horns: out, then up and in at the tips. One has lost its point and got a red rag
 for(const s of[-1,1]){
  const pts=[[s*.38,1.08,.06],[s*.74,1.1,.02],[s*1.08,1.22,.04],[s*1.3,1.48,.12],[s*1.28,1.82,.2]],rs=[.19,.17,.13,.085,.012];
  let h=U(.03,tube(pts,rs,.05));if(s<0)h=Su(.01,h,half([-1.29,1.66,.17],[-.1,-1,-.25]));
  L.push(...cut(h,[[where((x,y,z)=>1.55-y),HORNT,.008,{r:.4,cl:.4}]],HORN,{r:.4,cl:.4}),P(To([s*.55,1.09,.05],[1,.15*s,0],.185,.05),GOLD,{r:.25,m:.8,cs:.6}));
 }
 L.push(P(U(.02,To([-1.24,1.43,.11],[-.5,.82,.2],.115,.05),tube([[-1.33,1.42,.16],[-1.4,1.2,.2],[-1.36,.98,.22]],[.05,.065,.02])),RED,{r:.9,cs:.6}));
 return L;
}
// the chin, thrust out, with two tusks
function jaw(){
 const chin=Su(.03,U(.09,El([0,-.08,.34],[.4,.15,.28]),two(s=>Tu(.06,[[s*.46,.12,0],[s*.4,-.04,.14],[s*.24,-.09,.38]],[.1,.12,.12])),El([0,-.1,.5],[.26,.12,.12])),El([0,.09,.4],[.32,.11,.3]));
 return[...cut(chin,[[oval(0,-.17,.24,.12,.3),SILVER,.012,{r:.9,nl:1}]],HIDE,{r:.6}),
  P(In(.01,Of(chin,-.02),El([0,.04,.36],[.34,.12,.3])),'#2c0616',{r:.6,nl:1}),
  P(spikes(two(s=>[[s*.25,-.04,.54],[s*.31,.2,.62],.075])),TOOTH,{r:.25,cl:.8,cs:.6}),
  teeth([-.09,.04,.13].map((x,i)=>[x,-.015,.6-x*x,.04,.035,[.1,-.12,.05][i]]),TOOTH)];
}
// a mass of a chest and a mane round the shoulders, grey with age. On his back, where it hurts, boils that glow
function body(){
 const H=U(.24,El([0,.16,0],[.46,.3,.36]),El([0,.62,.08],[.56,.44,.44]),El([0,1.02,.02],[.82,.5,.48]),El([0,1.26,-.2],[.66,.46,.42]),two(s=>ball([s*.7,1.16,0],.33)),Cp([0,1.22,.08],[0,1.4,.3],.28,.22),two(s=>El([s*.25,.9,.36],[.3,.24,.2])),U(0,[.52,.7].flatMap(y=>two(s=>El([s*.13,y,.44-(.7-y)*.2],[.14,.1,.09])))));
 const zig=(x,z)=>Math.abs((((Math.atan2(x,z)*8/6.2832)%1)+1)%1-.5)*.24;
 const L=cut(H,[
  [where((x,y,z)=>Math.max(y-.4,-y-.6)),LEATHER,.035,{r:.9}],
  [where((x,y,z)=>Math.max(y-.47,.33-y)),'#3b2414',.055,{r:.6,cs:.7}],
 ],HIDE,{r:.75});
 // the hide hanging from the belt
 const skirt=In(.02,Su(.02,U(.1,El([0,.18,.02],[.56,.5,.46]),El([0,-.02,.04],[.5,.4,.42])),Of(U(.1,El([0,.18,.02],[.56,.5,.46]),El([0,-.02,.04],[.5,.4,.42])),-.06)),where((x,y,z)=>Math.max(y-.34,-.2-zig(x,z)*1.4-y)));
 L.push(P(skirt,'#8a5a30',{r:.9}));
 // stitches down the breast
 L.push(stitch(H,[[-.46,1.06],[-.3,.94],[-.18,.82]]));
 // the belt buckle: a fat gold plate with a red stone
 const bz=front(H,0,.4)+.1;
 L.push(P(Su(.01,El([0,.38,bz],[.21,.16,.06]),El([0,.38,bz+.08],[.12,.085,.06])),GOLD,{r:.25,m:.8,cs:.55}),P(ball([0,.38,bz-.005],.075),RED,{r:.15,cl:1,cs:.55}));
 // the mane: thick locks round the neck and over the shoulders, hanging
 const locks=[];for(let i=0;i<19;i++){const a=-Math.PI+i/18*Math.PI*2,s=Math.sin(a),c=Math.cos(a),fr=Math.max(0,c);
  const p0=[s*.52,1.46-fr*.14,c*.34-.08],p1=[s*(.92+.06*(i%2)),1.38-fr*.36-(i%2)*.08,c*.6-.08],p2=[s*(1.05+.14*(i%2)),1.08-fr*.4-(i%3)*.08,c*.66-.1];
  locks.push(Tu(.04,[p0,p1,p2],[.2,.15,.012]))}
 const mane=Su(.03,U(.1,El([0,1.34,-.14],[.66,.34,.42]),locks),El([0,1.4,.42],[.34,.4,.36]),oval(0,.9,.4,.5,.22));
 L.push(...cut(mane,[[where((x,y,z)=>Math.min(y-1.12+.07*Math.sin(x*11+z*9),Math.max(z+.35,Math.abs(x)-.25))),SILVER,.012,{r:.9,cs:.9}]],FUR,{r:.9,cs:.9}));
 // boils on the back, where it hurts
 L.push(P(U(.05,[[0,.82,-.46,.18],[.23,.62,-.38,.11],[-.22,.66,-.36,.13],[.12,1.02,-.54,.1]].map(([x,y,z,r])=>ball([x,y,z],r))),'#c2456a',{r:.25,cl:1}),
  P(U(0,[[0,.82,-.63,.085],[.24,.62,-.47,.05],[-.23,.66,-.47,.06]].map(([x,y,z,r])=>ball([x,y,z],r))),GLOW,{e:1,nl:1,cs:.5}));
 // an arrow somebody left in him
 L.push(P(Cp([-.6,1.2,.16],[-1.14,1.9,.42],.04),'#c08a4a',{r:.7,cs:.6}),
  P(U(0,[0,1,2].map(i=>Xf(Bx([.085,0,0],[.085,.16,.014],.01),[-1.09,1.83,.4],[0,i*2.09,.66]))),RED,{r:.8,cs:.6}));
 return L;
}
// an arm like a tree, the knuckles wrapped in cord, a bone bead bracelet
function arm(){
 const l=U(.16,ball([0,0,0],.27),Tu(.12,[[0,0,0],[0,-.5,-.12],[0,-1.02,.1]],[.23,.19,.28]));
 const F=[-1.5,-.5,.5,1.5],hd=U(.03,U(.08,El([0,-1.24,.18],[.35,.25,.28])),F.map(i=>Tu(.02,[[i*.17,-1.28,.34],[i*.18,-1.5,.4],[i*.175,-1.56,.2]],[.1,.095,.075])),Tu(.04,[[-.28,-1.12,.28],[-.36,-1.28,.44],[-.26,-1.38,.54]],[.12,.1,.072]));
 return[...cut(l,[[where((x,y,z)=>Math.max(y+.02+.09*Math.sin(x*17+z*13),-y-.5)),FUR,.018,{r:.9}],
   [slab(-1.07,-.8),'#d8cfb8',.028,{r:.9,cs:.75}]],HIDE,{r:.7}),
  P(hd,HIDE2,{r:.65}),
  P(U(0,F.map(i=>El([i*.18,-1.5,.48],[.055,.065,.03]))),DARK,{r:.35,cl:.5,cs:.45}),
  P(U(0,Array.from({length:9},(_,i)=>{const a=i*.698;return ball([Math.sin(a)*.275,-.93,.06+Math.cos(a)*.275],.065)})),BONE,{r:.4,cs:.6})];
}
// short bandy legs and great bare feet
function leg(){
 const l=Tu(.09,[[0,0,0],[.02,-.4,.08],[0,-.76,0]],[.22,.17,.14]);
 const foot=In(.015,U(.08,El([0,-.85,.1],[.2,.12,.28]),[-1,0,1].map(i=>ball([i*.125,-.89,.36-Math.abs(i)*.03],.085))),Pl([0,-1,0],.95));
 return[...cut(l,[[slab(-.3,.6),LEATHER,.035,{r:.9}]],HIDE,{r:.75}),P(foot,HIDE2,{r:.7}),
  P(U(0,[-1,0,1].map(i=>El([i*.125,-.875,.44-Math.abs(i)*.03],[.042,.034,.034]))),BONE,{r:.5,cs:.5})];
}
ZADD('chief',{head:[head,.026,1950,.026],jaw:[jaw,.022,300,.024],body:[body,.03,2100,.028],arm:[arm,.028,560,.028],leg:[leg,.026,240]});
})();
