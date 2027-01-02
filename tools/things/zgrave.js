// The Last Stop circus and graveyard
const PI=Math.PI,{sin,cos,atan2,hypot,abs,sqrt,max,min,floor}=Math,two=f=>[-1,1].map(f);
const RED='#d6334a',DRED='#a81f3d',CREAM_='#fff0d6',BLUE_='#2f4fa8',SKY='#5b82e0',GOLD='#ffbe2e',DGOLD='#c98a1a',PINK_='#ff8a9a',ORANGE_='#ff8a2a',WHITE='#fffaf0',NIGHT='#1c1230',
 WOOD_='#9a5b3c',DWOOD='#6e3c24',STEEL_='#b9c3dc',IRON_='#514868',BRONZE_='#c89445',BONE='#f2e8cf',FUR='#a8704a',SKIN='#ffcf9a',STRAW='#e8c25a',
 STONE0='#a2a6c4',STONE1='#8a8eb0',TRIM_='#d9d4e4',MOSS_='#5f8a6c',LEAF='#4d8a62',DIRT_='#6b5060',SLATE_='#54467e',FLESH='#9fc48a';
const fract=v=>v-floor(v);
// round eyes that sit into a face looking +z, with a pupil and a lid
const eyeballs=(x,y,z,r,lid,look=[0,0])=>[
 P(U(0,two(s=>El([s*x,y,z],[r,r*1.08,r*.7]))),WHITE,{cl:1,cs:.6}),
 P(U(0,two(s=>El([s*x+look[0],y+look[1],z+r*.64],[r*.42,r*.47,r*.24]))),NIGHT,{cl:.5,cs:.45,nl:1}),
 ...lid?[P(U(0,two(s=>In(r*.1,El([s*x,y,z],[r*1.16,r*1.22,r*.96]),Pl([0,-1,0],-(y+r*.45))))),lid,{cs:.6})]:[]];
// a flat patch of paint on the plane z
const paint2=(pts,z,d=.07)=>Xf(Poly(pts,d,.03),[0,0,z]);
const star=(n,R,r,turn=0)=>Array.from({length:n*2},(_,i)=>{const a=turn+i*PI/n,k=i%2?r:R;return[sin(a)*k,cos(a)*k]});

// ================================================================ the clown face. Front +z, origin on the wall
// one eye: s is the side of the nose it looks to
const eye=s=>()=>[
 P(U(0,paint2([[-1.75,0],[-1.3,1.2],[-.36,1.75],[0,2.45],[.36,1.75],[1.3,1.2],[1.75,0],[1.3,-1.2],[.36,-1.75],[0,-2.35],[-.36,-1.75],[-1.3,-1.2]],.05,.1)),BLUE_,{cl:.3}),
 P(El([0,0,.12],[1.22,1.28,.38]),WHITE,{cl:1}),
 P(El([s*.28,-.22,.47],[.5,.55,.14]),NIGHT,{cl:.8,cs:.6,nl:1}),
 P(El([s*.28+.14,.02,.6],[.15,.16,.07]),WHITE,{e:1,cs:.5,nl:1}),
 // a heavy lid: this one was up all night
 P(In(.06,El([0,0,.12],[1.34,1.4,.55]),Pl([s*.12,-1,0],-.5)),'#e85a73',{cl:.5}),
 P(Tu(.06,[[-1.4,2.0,.22],[0,2.6+s*.15,.38],[1.4,2.0,.22]],[.13,.3,.13]),NIGHT,{cl:.4}),
];
const cheek=()=>[
 P(El([0,0,.02],[1.15,1.15,.34]),PINK_,{cl:.5}),
 P(Tu(.04,Array.from({length:12},(_,i)=>{const a=i*.62,k=.12+i*.062;return[cos(a)*k,sin(a)*k,.34-k*k*.1]}),.11),'#e0506e',{cs:.7}),
];
// a mass of curls. s: 1 the side at local -x
const hair=s=>()=>{
 const C=[[0,1.9,1.3],[-.9,0,1.55],[-.7,-2.3,1.2],[1,3.4,1.05],[-1.25,1.45,.8]].map(([x,y,r])=>[s*x,y,r]);
 const F=U(.18,C.map(([x,y,r])=>El([x,y,0],[r,r,r*.8])));
 const curl=([x,y,r])=>Tu(.06,Array.from({length:10},(_,i)=>{const a=i*.75,k=r*(.75-i*.062),z=sqrt(max(.05,r*r-k*k))*.8;return[x+cos(a)*k,y+sin(a)*k,z]}),r*.17);
 return[P(F,ORANGE_,{cl:.35}),P(U(.04,C.map(curl)),'#ffab3d',{cl:.4,cs:.8})];
};
const clownnose=()=>[
 P(El([0,0,.55],[1.35,1.32,1.3]),RED,{cl:1,m:0}),
 P(Xf(El([0,0,0],[.36,.24,.14]),[-.5,.6,1.68],[-.4,-.35,.6]),'#ffb0b0',{e:1,cs:.6,nl:1}),
 // a plaster over an old bump
 P(In(.03,Of(El([0,0,.55],[1.35,1.32,1.3]),.07),Xf(Bx([0,0,0],[.5,.18,1],.05),[.55,-.35,1.5],[0,0,.6])),'#f0c49a',{cs:.5}),
];
// the grin round the way in. Origin: on the wall, on the floor, middle of the door
const grin=()=>{
 const lips=U(.2,Tu(.12,[[4.6,7.3,.12],[4.1,6.25,.22],[3.1,5.55,.25],[1.6,5.2,.25],[0,5.45,.28],[-1.6,5.2,.25],[-3.1,5.55,.25],[-4.1,6.25,.22],[-4.6,7.3,.12]],[.2,.4,.52,.58,.45,.58,.52,.4,.2]),
  two(s=>Tu(.15,[[s*3.3,5.5,.2],[s*3.62,3.9,.16],[s*3.36,2.2,.14],[s*3.55,.9,.14],[s*3.25,.3,.16]],[.46,.34,.27,.34,.42])),
  two(s=>Sp([s*4.62,7.32,.14],.3)));
 const tooth=(x,h,w=.4,tip=0)=>Xf(Bx([0,-h/2,0],[w,h/2,.18],.22),[x,5.05,.02],[0,0,tip]);
 return[P(lips,RED,{cl:.8}),
  P(Tu(.05,[[3.8,6.65,.6],[2.6,5.8,.74],[1,5.65,.72]],[.04,.11,.04]),'#ff8f9c',{cl:1,nl:1,cs:.6}),
  P(U(0,tooth(2.4,1.25,.38,.12),tooth(1.55,1.75),tooth(.68,1.4),tooth(-1.66,1.65,.42,-.06),tooth(-2.5,1.1,.36,-.14)),'#fffdf4',{cl:.7,cs:.6}),
  P(tooth(-.76,1.3),GOLD,{m:1,cs:.6}),
  P(Sp([-.6,4.3,.22],.12),WHITE,{e:1,cs:.4,nl:1}),
  // the tongue runs out to meet whoever comes in
  P(Su(.04,U(.2,Bx([0,.03,1],[1.6,.06,.9],.05),El([0,.03,2.2],[1.5,.1,.9])),Cp([0,.16,.6],[0,.16,2.7],.08)),'#e85a73',{cl:.6,cs:.7}),
 ];
};
// the rim of the skull over the blocks. Origin at the middle of the face circle
const headrim=()=>{
 const pts=Array.from({length:13},(_,i)=>{const a=.5+i*(PI-1)/12;return[cos(a)*7.3,sin(a)*7.3,0]});
 return[P(U(.25,Tu(.1,pts,.4),pts.slice(1,-1).filter((p,i)=>i%2==0).map(([x,y])=>Sp([x,y,0],.56))),CREAM_,{cl:.4})];
};
// a hat far too small, with a hole in it. Origin at its brim
const clownhat=()=>{
 const C=U(.15,Cy([0,.2,0],[.15,2,.25],1.45,.2,.9),Tu(.2,[[.15,1.9,.25],[.35,3,.5],[.9,3.6,.65]],[.9,.45,.25]));
 return[
  P(U(.1,Cy([0,-.05,0],[0,.3,0],1.9,.14,1.85)),BLUE_,{cl:.4}),
  P(C,BLUE_,{cl:.4,cf:(x,y,z)=>fract(y*.9+atan2(z,x)/PI)<.18?SKY:BLUE_}),
  P(In(.04,Of(C,.07),Bx([0,.75,0],[3,.3,3],.02)),GOLD,{cl:.5}),
  P(U(0,Sp([1.05,3.6,.7],.55),Sp([-.12,1.55,1.18],.25),Sp([.3,2.55,1.02],.2)),GOLD,{cl:.6,cs:.7}),
  // a tired daisy
  P(Tu(.03,[[-.9,.6,.9],[-1.35,1.8,1.1],[-2,2.1,1.2]],[.09,.08,.07]),'#4d8a62',{cs:.6}),
  P(U(.04,ring(6,a=>El([-2.05+cos(a)*.34,2.05+sin(a)*.34,1.22],[.23,.23,.12]))),WHITE,{cs:.6}),
  P(Sp([-2.05,2.05,1.34],.2),ORANGE_,{cs:.6,nl:1}),
 ];
};
// frills of the ruff, five in a row. Origin at their middle
const ruff=()=>{
 const S=i=>Xf(Su(.05,El([0,0,0],[.66,.72,.42]),ring(5,a=>Cp([cos(a*.5)*.25,-abs(sin(a*.5))*.15-.2,.52],[cos(a*.5)*.5,-.75,.5],.05,.16))),[(i-2)*1.06,0,i%2*.08]);
 return[P(U(.04,[0,2,4].map(S)),CREAM_,{cl:.35}),P(U(.04,[1,3].map(S)),GOLD,{cl:.5}),
  P(U(0,[0,1,2,3,4].map(i=>Sp([(i-2)*1.06,.42,.38+i%2*.08],.16))),RED,{cl:.8,cs:.6})];
};

// ================================================================ boards and banners
// a name board with bulbs. Front +z, its face at z .1 for the letters
const marquee=()=>{
 const edge=U(.08,two(s=>Cp([-4.6,s*1.18,0],[4.6,s*1.18,0],.17,.17)),two(s=>Cp([s*4.72,-1.15,0],[s*4.72,1.15,0],.17,.17)),
  two(s=>two(t=>To([s*4.9,t*1.22,0],[0,0,1],.24,.13))),Tu(.08,[[-1.5,1.22,0],[-.7,1.62,0],[0,1.7,0],[.7,1.62,0],[1.5,1.22,0]],[.14,.18,.22,.18,.14]));
 return[
  P(Bx([0,0,-.04],[4.65,1.14,.14],.08),NIGHT,{cl:.25}),
  P(edge,GOLD,{cl:.6,cs:.8}),
  P(U(0,[-3.8,-2.3,2.3,3.8].map(x=>Sp([x,1.2,.17],.17)),[-3.8,-2.3,-.75,.75,2.3,3.8].map(x=>Sp([x,-1.2,.17],.17))),'#ffe9a8',{e:1,cs:.6}),
  P(Xf(Poly(star(5,.5,.23),.09,.04),[0,1.66,.18]),RED,{cl:.6,cs:.7}),
 ];
};
// a torn canvas banner, 4.2 by 2.2. Its face at z .08
const banner=()=>{
 const cloth=Di(Su(.03,Bx([0,0,0],[2.05,1.08,.07],.05),
   ring(7,(a,i)=>Cp([-1.8+i*.6,-1.24,-.3],[-1.8+i*.6,-1.24,.3],.26)),Cp([2.1,.55,-.3],[2.1,.55,.3],.18),Cp([-2.1,-.3,-.3],[-2.1,-.3,.3],.13)),(x,y)=>.012*sin(x*4.5)*sin(y*2+1),.015);
 const inner=In(.01,Of(cloth,.018),Bx([0,.02,0],[1.86,.86,1],.05));
 return[P(cloth,CREAM_,{cl:.15}),
  P(inner,'#ffffff',{sk:1,cl:.15}),
  P(U(.03,Cp([-2.25,1.1,0],[2.25,1.1,0],.11,.11),two(s=>Sp([s*2.32,1.1,0],.2))),WOOD_,{cl:.4,cs:.7}),
  P(U(0,two(s=>Sp([s*1.85,.82,.08],.1))),GOLD,{m:1,cs:.5}),
  // a patch sewn on a corner
  P(In(.01,Of(cloth,.04),Xf(Bx([0,0,0],[.22,.19,1],.03),[1.6,-.74,0],[0,0,.25])),STRAW,{cs:.5}),
 ];
};
const goldstar=()=>[P(Xf(Poly(star(5,.34,.16),.08,.04),[0,0,0]),GOLD,{cl:.6,cs:.8})];

// ================================================================ the big top
// the tip of a mast: a gilt pole with a jester on it. Origin at the canvas
const finial=()=>[
 P(U(.08,Cp([0,0,0],[0,2.4,0],.14,.11),Sp([0,2.3,0],.22),Sp([0,.2,0],.28)),GOLD,{m:1,cs:.6}),
 P(El([0,3,0],[.42,.46,.4]),CREAM_,{cl:.5}),
 ...eyeballs(.15,3.08,.32,.11,0),
 P(Sp([0,2.92,.42],.1),RED,{cl:.8,cs:.6}),
 P(Tu(.02,[[-.2,2.8,.34],[0,2.7,.38],[.22,2.82,.33]],.05),RED,{cs:.6,nl:1}),
 P(U(.08,El([0,3.35,-.02],[.45,.2,.43]),two(s=>Tu(.06,[[s*.25,3.4,0],[s*.7,3.75,0],[s*.95,3.35,0]],[.22,.12,.05]))),RED,{cl:.4}),
 P(Tu(.06,[[0,3.4,-.05],[0,3.95,-.1],[0,3.95,.28]],[.22,.11,.05]),BLUE_,{cl:.4}),
 P(U(0,two(s=>Sp([s*.96,3.28,0],.13)),Sp([0,3.92,.34],.13)),GOLD,{m:1,cs:.6}),
];
// a ragged pennant, hoist at the origin, flying +x
const flag=()=>[
 P(Poly([[0,.62],[1.2,.5],[2.4,.3],[3.5,.08],[2.8,0],[3.4,-.2],[2.2,-.22],[1,-.4],[0,-.62]],.07,.04),'#ffffff',{sk:1,cl:.2,cs:.8}),
 P(U(0,[.75,1.75].map(x=>Poly([[x,.62-x*.17-.05],[x+.35,.62-(x+.35)*.17-.05],[x+.35,-.62+(x+.35)*.24+.05],[x,-.62+x*.24+.05]],.095,.02))),'#ffe9b8',{cs:.8}),
];
// a little board to stand on, with two stays running down and back. Origin: middle of the board
const perch=()=>[
 P(U(.03,[-.5,0,.5].map(z=>Bx([0,0,z],[1.02,.09,.23],.06))),WOOD_,{cl:.2}),
 P(U(.03,two(s=>Cp([s*.8,-.02,.72],[s*.8,-1.42,-.72],.08,.08)),two(s=>Sp([s*.8,-.05,.7],.14))),STEEL_,{m:1,cs:.6}),
 P(U(0,two(s=>two(t=>Sp([s*.8,.09,t*.5],.09)))),GOLD,{m:1,cs:.5}),
 // a banana left for later
 P(Tu(.02,[[-.5,.17,.5],[-.2,.15,.62],[.15,.2,.6]],[.06,.1,.05]),'#ffe23d',{cl:.5,cs:.6}),
];
// who still hangs on the trapeze. Origin: middle of the bar, he hangs by his knees
const acrobat=()=>{
 const legs=U(.1,two(s=>Tu(.08,[[s*.34,-.6,.34],[s*.33,.2,.2],[s*.3,.14,-.14],[s*.24,-.45,-.12],[s*.1,-1.05,.05]],[.13,.19,.2,.2,.3])));
 const body=U(.22,El([0,-1.22,.05],[.42,.34,.33]),Cp([0,-1.25,.05],[0,-2.15,.08],.34,.44));
 const head=U(.12,El([0,-2.74,.1],[.4,.4,.38]),El([0,-2.62,.34],[.26,.2,.2]),two(s=>El([s*.44,-2.72,.05],[.15,.17,.09])));
 return[
  P(U(.05,Cp([-1.1,0,0],[1.1,0,0],.11,.11),two(s=>Sp([s*1.12,0,0],.16))),RED,{cl:.5}),
  P(U(.14,legs,El([0,-1.15,.05],[.43,.3,.34])),BLUE_,{cl:.35}),
  P(U(0,[[.43,-1.1,.15],[-.4,-1.22,.2],[.15,-1.0,.33],[-.18,-1.05,-.24],[.25,-1.28,-.22],[.36,.16,.36],[-.34,.18,.36],[.36,-.3,.54],[-.36,-.26,.54],[.12,-1.32,.36]].map(p=>Sp(onto(U(.14,legs,El([0,-1.15,.05],[.43,.3,.34])),[p[0]*3,p[1],p[2]*3],[p[0]*.6,p[1],p[2]*.3],-.01),.085))),CREAM_,{cs:.6,nl:1}),
  P(Su(.05,body,Bx([0,-.6,0],[1,.72,1],.02)),CREAM_,{}),
  P(In(.008,Of(Su(.05,body,Bx([0,-.6,0],[1,.72,1],.02)),.022),U(0,[-1.5,-1.82,-2.14].map(y=>Bx([0,y,0],[1,.07,1],.02)))),RED,{cs:.7}),
  P(U(.06,two(s=>Tu(.06,[[s*.34,-.62,.34],[s*.36,-.86,.42],[s*.44,-.95,.64]],[.14,.17,.07]))),DRED,{cl:.6,cs:.7}),
  P(head,FUR,{cl:.25}),
  P(U(.08,El([0,-2.66,.4],[.22,.2,.14]),two(s=>Sp([s*.13,-2.78,.38],.14))),SKIN,{cs:.7}),
  // upside down: his eyes are shut and he snores through it
  P(U(0,two(s=>Tu(.01,[[s*.07,-2.86,.46],[s*.14,-2.9,.47],[s*.21,-2.84,.43]],.028))),NIGHT,{cs:.4,nl:1}),
  P(Tu(.03,[[-.42,-2.6,.4],[-.24,-2.56,.55],[0,-2.65,.57],[.24,-2.56,.55],[.42,-2.6,.4]],[.02,.07,.06,.07,.02]),NIGHT,{cs:.5}),
  P(El([0,-2.74,.58],[.09,.08,.07]),'#6e4030',{cs:.5}),
  P(U(.08,two(s=>Tu(.05,[[s*.36,-1.95,.08],[s*.62,-2.5,.14],[s*.66,-3.3,.2]],[.15,.11,.09]))),CREAM_,{}),
  P(U(0,two(s=>U(0,[[.5,-2.25,.11],[.64,-2.75,.16]].map(([x,y,z])=>To([s*x,y,z],[s*.25,-1,.05],.12,.045))))),RED,{cs:.6}),
  P(U(.07,two(s=>U(.08,El([s*.66,-3.5,.2],[.16,.22,.13]),Cp([s*.62,-3.5,.25],[s*.5,-3.66,.3],.07,.05)))),FUR,{cl:.25,cs:.7}),
 ];
};
// whoever came through the roof: two legs out of the broken floor, toes to +x
const cannonlegs=()=>{
 const leg=s=>Tu(.08,[[0,0,s*.35],[-.05,.8,s*.55],[.12,1.55,s*.8]],[.3,.22,.18]);
 const shoe=s=>U(.12,El([.3,1.72,s*.82],[.42,.22,.27]),Sp([.62,1.76,s*.84],.24),Tu(.06,[[.72,1.8,s*.84],[.98,2.02,s*.85],[.82,2.22,s*.86]],[.15,.08,.04]),El([.08,1.6,s*.8],[.22,.2,.22]));
 const plank=(a,i)=>Xf(Su(.01,Bx([0,.18,0],[.09,.22+i%3*.08,.19],.03),Cp([-.3,.46+i%3*.08,.1],[.3,.34+i%3*.08,-.05],.08)),[cos(a)*(1+i%2*.18),.02,sin(a)*(1+i%2*.18)],[0,-a,-.5-i%2*.3]);
 return[
  P(leg(-1),BLUE_,{}),
  P(leg(1),GOLD,{}),
  P(U(0,[.45,.9,1.3].map(y=>In(.008,Of(leg(-1),.02),Bx([0,y,-.6],[1,.09,.55],.02)))),CREAM_,{cs:.7}),
  P(U(0,[.45,.9,1.3].map(y=>In(.008,Of(leg(1),.02),Bx([0,y,.6],[1,.09,.55],.02)))),RED,{cs:.7}),
  P(U(0,two(shoe)),RED,{cl:.8}),
  P(U(0,two(s=>Sp([.62,1.98,s*.84],.11))),GOLD,{cl:.6,cs:.6}),
  P(U(0,ring(9,plank)),'#d9a862',{cl:.15}),
 ];
};
// a drum for an animal to sit on, that is not here
const tub=h=>()=>{
 const F=U(.03,Cy([0,.02,0],[0,h,0],.98,.08,.77));
 return[
  P(F,'#ffffff',{sk:1,cl:.4}),
  P(U(0,To([0,h,0],[0,1,0],.74,.11),To([0,.12,0],[0,1,0],.95,.11)),GOLD,{m:1,cs:.6}),
  P(In(.01,Of(F,.04),U(0,ring(5,a=>Xf(Poly(star(5,.3,.16),.4,.03),[sin(a+.3)*.9,h*.52,cos(a+.3)*.9],[0,a+.3,0])))),CREAM_,{cs:.45}),
 ];
};

// ================================================================ the cannon
// origin under the middle of the carriage, it fires to -x and up
const cannon=()=>{
 const A=[1.4,1.9,0],M=[-3,5.2,0],on=t=>A.map((v,i)=>v+(M[i]-v)*t);
 const barrel=U(.16,Cy(on(0),on(.93),.86,.05,.72),Cy(on(.9),on(1.05),1.02,.1,1.14),El(A,[.9,.9,.9]),Tu(.1,[on(0),[2.1,1.45,0]],[.4,.25]));
 const band=t=>In(.05,Of(barrel,.07),Xf(Bx([0,0,0],[.17,1.5,1.5],.02),on(t),[0,0,atan2(3.3,-4.4)]));
 // the carriage: two curved cheeks and an axle
 const cheek=s=>Xf(Poly([[-1.75,.85],[-1.65,1.7],[-.5,2.25],[.35,1.95],[1.1,1.5],[2.2,1.15],[2.25,.35],[1.6,.4],[.8,.8]],.14,.09),[0,0,s*.94]);
 const face=U(0,two(s=>El([-.55,3.38,s*.72],[.38,.4,.16])));
 return[
  P(Su(.05,barrel,Cp(on(1.06),on(1.3),.74,.76)),BLUE_,{cl:.6}),
  P(Cy(on(.86),on(.92),.64,.02),NIGHT,{nl:1}),
  P(U(0,band(.08),band(.4),band(.72),band(.95)),GOLD,{m:1}),
  P(U(.05,two(cheek),Bx([.1,1.15,0],[1.3,.2,.9],.08),Cp([0,1.15,-1.2],[0,1.15,1.2],.16,.16)),RED,{cl:.35}),
  P(U(0,two(s=>U(0,[[-1.3,1.35],[-.5,1.8],[1.5,.85]].map(([x,y])=>Sp([x,y,s*1.07],.12))))),GOLD,{m:1,cs:.5}),
  // the soot shows who was last in: a monke, both sides
  P(U(0,two(s=>U(.1,El([-.25,3.05,s*.8],[.5,.42,.13]),Sp([.14,3.4,s*.73],.24),Sp([-.72,2.78,s*.76],.22)))),'#241a3c',{cl:.1,nl:1,cs:.7}),
  P(U(0,two(s=>[-.18,.12].map(d=>Sp([-.28+d,3.1+d*-.6,s*.93],.1)))),WHITE,{e:1,cs:.4,nl:1}),
  P(Sp([2.35,1.4,0],.3),GOLD,{m:1}),
  P(Tu(.04,[[2.05,2.4,0],[2.45,2.85,.1],[2.35,3.15,.2],[2.7,3.1,.3]],.07),'#d9a862',{cs:.6}),
 ];
};
const shot=(c,r=.37)=>Sp(c,r);
const cannonballs=()=>[
 P(U(0,shot([-.32,.36,-.5]),shot([.4,.36,0]),shot([-.12,.36,.52]),shot([0,.9,.02])),'#3d4570',{cl:.9}),
 P(U(0,two(s=>El([s*.12,.96,.37],[.09,.1,.05]))),WHITE,{cs:.4,nl:1}),
 P(U(0,two(s=>Sp([s*.11,.95,.42],.04)),Tu(.01,[[-.15,.8,.36],[0,.76,.4],[.15,.82,.36]],.025)),NIGHT,{cs:.35,nl:1}),
 P(Tu(.02,[[0,1.22,0],[.1,1.42,0],[.28,1.44,.05]],.05),'#d9a862',{cs:.5}),
];
const spark=()=>[
 P(Xf(Poly(star(8,.5,.15),.05,.02),[0,0,0]),'#ffd21f',{e:1,cs:.6}),
 P(El([0,0,0],[.17,.17,.12]),'#fff9d0',{e:1,cs:.6}),
];

// ================================================================ the cage wagons
// one bar, four high, with a collar
const bar=()=>[P(U(.05,Cp([0,0,0],[0,4,0],.07,.07),Sp([0,.18,0],.13),Sp([0,3.82,0],.13),Sp([0,2.6,0],.11)),STEEL_,{m:1,cl:.4,cs:.6})];
// the door that was bent off, lying flat. Origin in its middle
const grille=()=>{
 const rods=[-1.2,-.6,0,.6,1.2].map((x,i)=>Tu(.05,[[x-.2,.1,-1.3],[x+(i==2?.5:i==3?.3:0),.1+(i==2?.35:0),0],[x+.25,.1,1.35]],.08));
 return[P(U(.06,rods,Cp([-1.5,.1,-1.15],[1.25,.1,-1.25],.1,.1),Cp([-1.2,.1,1.2],[1.55,.14,1.15],.1,.1)),STEEL_,{m:1,cl:.4,cs:.6}),
  P(Bx([-1.35,.14,-.2],[.17,.11,.25],.05),GOLD,{m:1,cs:.6})];
};
// the scrolled board over a cage, seven long. Front +z
const crest=()=>{
 const F=U(.1,Bx([0,.16,0],[3.2,.17,.12],.08),two(s=>U(.1,Tu(.08,[[s*3.2,.15,0],[s*2.6,.62,0],[s*1.7,.4,0],[s*1,.65,0],[0,1.05,0]],[.2,.19,.14,.18,.2]),To([s*3.15,.42,0],[0,0,1],.28,.13))));
 return[P(F,GOLD,{cl:.6,cs:.7}),
  P(El([0,.55,0],[.65,.52,.24]),CREAM_,{cl:.4}),
  // a lion who has no teeth left
  P(U(.06,ring(9,a=>Sp([cos(a)*.52,.58+sin(a)*.44,.08],.2))),ORANGE_,{cs:.7}),
  P(El([0,.56,.17],[.4,.36,.18]),'#ffd27a',{cs:.7}),
  ...eyeballs(.15,.66,.3,.09,'#ffd27a'),
  P(U(.03,El([0,.49,.36],[.09,.07,.06]),Tu(.02,[[-.15,.36,.3],[0,.42,.36],[.15,.36,.3]],.035)),NIGHT,{cs:.4,nl:1}),
  P(U(0,two(s=>U(0,[1.3,2.1].map(x=>Sp([s*x,.17,.12],.12))))),RED,{cl:.8,cs:.6}),
 ];
};
// old straw and what was left of lunch. Six by two and a half
const straw=()=>{
 const mat=Di(U(.4,El([-1.8,0,.1],[1.3,.12,.9]),El([.3,0,-.15],[1.6,.1,1.0]),El([2,0,.15],[1.1,.13,.85])),(x,y,z)=>.05*sin(x*7+z*3)*sin(z*8-x*2),.07);
 const blade=(a,i)=>{const x=-2.5+i*.42,z=sin(i*2.4)*.75;return Cp([x,.07,z],[x+cos(a*2.3)*.45,.16+i%3*.03,z+sin(a*2.3)*.35],.085,.045)};
 return[P(mat,'#c99a3a',{cl:.1}),
  P(U(0,ring(13,blade)),STRAW,{cs:.5}),
  P(U(.06,Cp([-1.4,.2,-.5],[-.6,.2,-.1],.085,.085),[[-1.46,-.43],[-1.34,-.61],[-.5,-.16],[-.62,.02]].map(([x,z])=>Sp([x,.2,z],.13))),BONE,{cl:.4,cs:.6}),
 ];
};

// ================================================================ the midway
// a mirror that has seen things, on the floor. Front +z, 1.6 wide, 3.6 high
const mirror=()=>{
 const rim=U(.12,Tu(.08,[[-.68,.5,0],[-.74,1.4,0],[-.62,2,0],[-.76,2.6,0],[-.6,3.05,0],[0,3.28,0],[.6,3.05,0],[.76,2.6,0],[.62,2,0],[.74,1.4,0],[.68,.5,0],[0,.36,0],[-.68,.5,0]],.13),
  two(s=>U(.08,To([s*.72,.42,0],[0,0,1],.13,.09),To([s*.7,3.02,0],[0,0,1],.12,.08))));
 return[
  P(Xf(Poly([[-.68,.5],[-.74,1.4],[-.62,2],[-.76,2.6],[-.6,3.05],[0,3.28],[.6,3.05],[.76,2.6],[.62,2],[.74,1.4],[.68,.5],[0,.36]],.04,.02),[0,0,-.02]),'#a8e4f5',{cl:1,cf:(x,y)=>fract((x*.8+y*.42)*.9)<.14?'#eefcff':y<1?'#8fd0ea':'#bdeefa'}),
  P(rim,GOLD,{m:1,cs:.6}),
  P(El([0,3.4,.04],[.24,.23,.17]),CREAM_,{cl:.5,cs:.7}),
  P(U(0,two(s=>Sp([s*.25,3.48,.02],.14))),ORANGE_,{cs:.7}),
  P(Sp([0,3.36,.22],.07),RED,{cl:.8,cs:.5}),
  P(U(0,two(s=>Sp([s*.09,3.46,.2],.035)),Tu(.01,[[-.11,3.28,.17],[0,3.24,.2],[.11,3.28,.17]],.025)),NIGHT,{cs:.4,nl:1}),
 ];
};
// the popcorn cart's kettle house: floor at y 1, roof at 2.9. Front +z
const popcorn=()=>{
 const heap=U(.04,El([0,2.02,0],[.72,.22,.52]),[[-.5,2.16,.3],[-.22,2.22,.08],[.12,2.24,-.2],[.45,2.18,.22],[-.42,2.18,-.28],[.5,2.14,-.24],[-.14,2.16,.4],[.28,2.15,.44],[.05,2.28,.08],[-.6,2.08,0],[.62,2.08,0]].map(([x,y,z],i)=>Sp([x,y,z],.15+i%3*.02)));
 const roof=Xf(Poly([[-1,0],[-.75,.28],[-.3,.45],[0,.7],[.3,.45],[.75,.28],[1,0]],.8,.08),[0,2.82,0]);
 return[
  P(U(.06,Bx([0,1.5,0],[.82,.5,.66],.12),Bx([0,1.98,0],[.9,.07,.74],.05),Bx([0,1.06,0],[.9,.08,.74],.05)),RED,{cl:.4}),
  P(U(.04,two(s=>two(t=>Cp([s*.76,1.9,t*.62],[s*.76,2.85,t*.62],.08,.08))),two(t=>Cp([-.8,2.84,t*.66],[.8,2.84,t*.66],.09,.09))),GOLD,{m:1,cs:.7}),
  P(roof,CREAM_,{cf:(x,y,z)=>fract(x*2.2+.25)<.5?RED:CREAM_}),
  P(U(0,Sp([0,3.55,0],.16),two(s=>To([s*.5,1.5,.68],[0,0,1],.2,.06))),GOLD,{m:1,cs:.6}),
  P(heap,'#fff4c2',{cl:.3,cs:.8}),
  // one kernel is having a fine time
  P(U(.1,Sp([.05,2.55,.44],.23),Sp([-.14,2.65,.39],.15),Sp([.24,2.67,.37],.16),Sp([.06,2.77,.37],.13)),'#ffe27a',{cl:.4,cs:.6}),
  ...eyeballs(.085,2.62,.62,.068,0),
  P(El([.05,2.45,.65],[.12,.06,.06]),NIGHT,{cs:.4,nl:1}),
 ];
};
const spill=()=>{
 const k=(x,z,r,a)=>U(.05,Sp([x,r*.8,z],r),Sp([x+cos(a)*r,r*.9,z+sin(a)*r],r*.7),Sp([x+cos(a+2.4)*r*.9,r*.7,z+sin(a+2.4)*r*.9],r*.65));
 return[P(U(0,k(0,0,.12,0),k(.55,.2,.1,2),k(-.5,-.35,.11,4),k(-.35,.5,.09,1),k(.3,-.6,.1,3)),'#fff4c2',{cl:.3,cs:.6}),
  P(U(0,k(.9,-.3,.09,5),k(-.85,.15,.1,2.5)),GOLD,{cl:.4,cs:.6})];
};
// test your strength: the bell of the map sits on the top at y 9.4. Front +z
const striker=()=>{
 const tower=U(.2,Bx([0,1,0],[.55,.75,.28],.2),Bx([0,4.9,0],[.31,4.3,.19],.12),El([0,8.9,0],[.5,.45,.25]));
 const mark=i=>Bx([0,1.5+i*.98,.17],[.42,.3,.09],.08);
 const face=(y,mood)=>[P(El([0,y,.24],[.3,.27,.13]),FUR,{cs:.5}),P(El([0,y-.07,.33],[.2,.15,.08]),SKIN,{cs:.4}),
  P(U(0,two(s=>Sp([s*.09,y+.07,.36],.045)),Tu(.01,mood<0?[[-.1,y-.14,.39],[0,y-.07,.42],[.1,y-.14,.39]]:[[-.12,y-.05,.39],[0,y-.14,.42],[.12,y-.05,.39]],.025)),NIGHT,{cs:.35,nl:1})];
 return[
  P(U(.08,Bx([0,.25,0],[1.1,.25,1.1],.12)),BLUE_,{cl:.4}),
  P(tower,CREAM_,{cl:.35}),
  P(U(0,mark(0),mark(1),mark(2)),BLUE_,{cl:.5}),P(U(0,mark(3),mark(4),mark(5)),GOLD,{cl:.5}),P(U(0,mark(6),mark(7)),RED,{cl:.5}),
  P(U(.08,Cy([0,9.2,0],[0,9.5,0],.6,.08,.78),two(s=>To([s*.6,8.9,0],[0,0,1],.3,.1))),GOLD,{m:1,cs:.8}),
  P(U(.03,El([0,.75,.6],[.42,.18,.36])),RED,{cl:.8,cs:.6}),
  ...face(1.02,-1),...face(8.93,1),
  // the mallet, leaning
  P(Tu(.04,[[.85,1.55,.9],[1.75,.42,1.14]],[.09,.11]),WOOD_,{cl:.3,cs:.7}),
  P(Cy([1.52,.35,1.18],[2.3,.35,1.12],.36,.1),RED,{cl:.5}),
  P(U(0,To([1.62,.35,1.17],[1,0,-.08],.34,.06),To([2.2,.35,1.13],[1,0,-.08],.34,.06)),GOLD,{m:1,cs:.6}),
 ];
};
// the strong man's weights, and the bar he bent
const barbell=()=>{
 const bell=s=>U(.06,El([s*1.3,.72,0],[.7,.72,.7]),Cy([s*.75,.72,0],[s*.5,.72,0],.25,.05));
 return[
  P(U(0,two(bell)),'#3d4570',{cl:.7}),
  P(U(0,two(s=>To([s*1.92,.72,0],[1,0,0],.34,.09))),GOLD,{m:1,cs:.6}),
  P(Tu(.06,[[-.7,.72,0],[-.35,.98,0],[0,1.22,0],[.35,.98,0],[.7,.72,0]],.13),STEEL_,{m:1,cs:.7}),
  P(U(0,two(s=>Xf(Poly([[-.34,.2],[.34,.2],[.26,-.22],[-.26,-.22]],.06,.04),[s*1.3,.75,.68]))),CREAM_,{cs:.5}),
  P(U(0,two(s=>U(.01,[-.15,.02,.17].map(d=>To([s*1.3+d,.74,.76],[0,0,1],.055,.022))))),NIGHT,{cs:.3,nl:1}),
 ];
};
// two stilts stood against each other, so that nobody has to hold them. Origin between the front feet
const stilts=()=>{
 const A=[[0,.12,-.5],[-1.05,5.4,.08]],B=[[-1.9,.12,.5],[-.85,5.4,-.08]],at=([a,b],y)=>{const t=(y-a[1])/(b[1]-a[1]);return a.map((v,i)=>v+(b[i]-v)*t)};
 const rest=(S,d)=>{const[x,y,z]=at(S,2);return Bx([x+d*.28,y,z],[.3,.09,.17],.05)};
 const shoeAt=at(A,2.22);
 return[
  P(U(.03,Cp(...A,.1,.1),Cp(...B,.1,.1)),WOOD_,{cl:.2,cs:.8}),
  P(U(.04,rest(A,1),rest(B,-1)),RED,{cl:.5,cs:.7}),
  P(U(0,[A,B].map(S=>U(0,[3.25,4.6].map(y=>To(at(S,y),S[1].map((v,i)=>v-S[0][i]),.14,.06))))),'#5a3a6a',{cs:.5}),
  // one shoe stayed on
  P(U(.09,El([shoeAt[0]+.36,shoeAt[1],shoeAt[2]],[.33,.16,.2]),Sp([shoeAt[0]+.28,shoeAt[1]+.1,shoeAt[2]],.17),Sp([shoeAt[0]+.78,shoeAt[1]+.11,shoeAt[2]],.15)),BLUE_,{cl:.6,cs:.7}),
  P(Sp([shoeAt[0]+.36,shoeAt[1]+.27,shoeAt[2]],.08),GOLD,{cs:.5}),
 ];
};
// one enormous shoe, heel at -x, toe to +x
const shoe=()=>{
 const F=Su(.12,U(.35,El([.95,.52,0],[.78,.52,.72]),Cp([-.7,.45,0],[.4,.4,0],.48,.42),Cp([-.72,.5,0],[-.75,.95,0],.52,.5)),Cy([-.78,.95,0],[-.8,1.7,0],.34,.04));
 return[
  P(F,RED,{cl:.9}),
  P(In(.02,Of(F,.04),Bx([0,0,0],[3,.15,2],.02)),CREAM_,{cl:.4,cs:.7}),
  P(U(0,To([-.76,1.12,0],[0,1,0],.45,.11)),GOLD,{cl:.5}),
  P(U(.04,two(s=>U(.04,To([0,.98,s*.22],[.3,.5,s],.17,.08),Tu(.03,[[.02,.92,s*.08],[.2,.8,s*.42],[.28,.62,s*.6]],.065))),Sp([0,.95,0],.13)),CREAM_,{cs:.7}),
  // a hole at the toe, and a toe in it
  P(El([1.62,.68,.32],[.17,.2,.2]),NIGHT,{cs:.6,nl:1}),
  P(El([1.74,.66,.35],[.14,.12,.13]),SKIN,{cs:.5}),
 ];
};
// a striped pole with a jester's ball on top, 6.8 high
const barber=()=>[
 P(U(.08,Cp([0,.1,0],[0,6.5,0],.18,.15),Cy([0,0,0],[0,.3,0],.34,.08,.24)),CREAM_,{cl:.3}),
 P(Tu(0,Array.from({length:41},(_,i)=>{const a=i*PI/5,y=.6+i*.14,r=.18-y*.0045;return[cos(a)*r,y,sin(a)*r]}),.085),RED,{cl:.5,cs:.8}),
 P(Sp([0,6.72,0],.33),GOLD,{cl:.7,cs:.6}),
 P(U(0,two(s=>Sp([s*.12,6.79,.29],.075))),WHITE,{cs:.4}),
 P(U(0,two(s=>Sp([s*.12,6.78,.355],.035)),Tu(.01,[[-.14,6.64,.28],[0,6.57,.33],[.14,6.64,.28]],.03)),NIGHT,{cs:.35,nl:1}),
 P(U(.06,two(s=>Tu(.04,[[s*.1,6.95,0],[s*.42,7.22,0],[s*.55,6.96,0]],[.14,.08,.04]))),BLUE_,{cs:.6}),
];
const knob=()=>[
 P(U(.04,Cp([0,0,0],[0,.4,0],.08,.08),Sp([0,.56,0],.24),Sp([0,.84,0],.09)),GOLD,{cl:.7,cs:.8}),
];

// ================================================================ the graveyard
// a wrought iron picket, 1.9 high, and the post with its skull
const picket=()=>[P(U(.03,Cp([0,0,0],[0,1.65,0],.05,.045),Xf(Poly([[0,.34],[.13,.06],[.03,0],[-.03,0],[-.13,.06]],.04,.015),[0,1.6,0])),IRON_,{cl:.35,cs:.7})];
const fencepost=()=>[
 P(U(.05,Cp([0,0,0],[0,1.95,0],.11,.09),Sp([0,.1,0],.17),two(s=>Tu(.04,[[0,1.5,0],[s*.24,1.68,0],[s*.3,1.48,0]],[.06,.05,.04]))),IRON_,{cl:.35,cs:.8}),
 P(U(.05,El([0,2.14,0],[.17,.16,.16]),El([0,2.02,.04],[.11,.09,.1])),BONE,{cl:.35,cs:.8}),
 P(U(0,two(s=>Sp([s*.068,2.15,.14],.052))),NIGHT,{cs:.5,nl:1}),
];
// the base of the angel, 2.8 high
const plinth=()=>[
 P(U(.04,Bx([0,.3,0],[1.5,.3,1.5],.12),Bx([0,1.7,0],[.9,.85,.9],.1)),STONE1,{cl:.15,cf:(x,y,z)=>y<.3+.12*sin(x*5+z*4)?MOSS_:STONE1}),
 P(U(.05,Bx([0,.74,0],[1.15,.16,1.15],.09),Bx([0,2.65,0],[1.1,.16,1.1],.09),Bx([0,2.48,0],[.98,.1,.98],.07)),TRIM_,{cl:.2}),
 P(U(0,ring(4,a=>Xf(Bx([0,0,0],[.52,.5,.05],.04),[sin(a)*.9,1.7,cos(a)*.9],[0,a,0]))),'#6e6a8c',{cl:.1}),
 // an hourglass on each face: somebody's time
 P(U(0,ring(4,a=>Xf(Poly([[-.2,.3],[.2,.3],[.03,0],[.2,-.3],[-.2,-.3],[-.03,0]],.05,.02),[sin(a)*.96,1.7,cos(a)*.96],[0,a,0]))),TRIM_,{cs:.5}),
];
// the angel herself, on her plinth at y 0. Front +z. Where her head was: a stump at y 4
const angel=()=>{
 const robe=Di(U(.3,Cy([0,.12,0],[0,2.3,0],1.02,.12,.5),El([0,3.05,0],[.72,.72,.46]),Cp([0,2.2,0],[0,3.2,0],.46,.5),two(s=>Sp([s*.55,3.35,0],.3))),(x,y,z)=>y<2.3?.085*sin(atan2(z,x)*9+y*1.2)*min(1,2.3-y):0,.09);
 const arms=U(.1,two(s=>Tu(.08,[[s*.62,3.3,0],[s*.66,2.5,.28],[s*.1,2.85,.72]],[.22,.2,.13])));
 const hands=U(.06,two(s=>Cp([s*.07,2.85,.74],[s*.03,3.24,.8],.1,.055)),Cp([.05,2.9,.74],[.15,3.0,.82],.05,.04));
 const wing=s=>{
  const out=[[.3,2.6],[.5,3.7],[1.4,4.9],[2.5,5.55],[3.35,5.15],[3.6,4.3],[3.15,4.45],[3.35,3.35],[2.75,3.6],[2.85,2.3],[2.25,2.75],[2.15,1.3],[1.6,2.05],[1.35,.75],[.85,1.75]].map(([x,y])=>[s*x,y]);
  return Xf(Poly(s<0?out.reverse():out,.08,.07),[0,0,-.52]);
 };
 const bone=s=>Tu(.1,[[s*.35,3.05,-.48],[s*.75,4.05,-.46],[s*1.5,4.92,-.46],[s*2.5,5.52,-.46],[s*3.35,5.15,-.46]],[.24,.25,.2,.16,.08]);
 const row=(s,y0)=>U(.05,[[.75,3.4],[1.25,4],[1.9,4.55],[2.6,4.9]].map(([x,y],i)=>Cp([s*x,y+y0,-.42],[s*(x+.1+i*.1),y-.9+y0,-.42],.2,.08)));
 return[
  P(U(.08,robe,arms),TRIM_,{cl:.2,cf:(x,y,z)=>y<.35+.2*sin(atan2(z,x)*5)?MOSS_:TRIM_}),
  P(hands,'#e8e4f0',{cl:.25,cs:.7}),
  P(U(0,two(wing)),STONE0,{cl:.15}),
  P(U(.04,two(s=>U(.04,bone(s),row(s,0)))),TRIM_,{cl:.2}),
  P(U(.05,To([0,2.05,0],[0,1,0],.56,.09),Tu(.04,[[.15,2.05,.55],[.22,1.4,.75],[.3,.9,.9]],[.07,.06,.05])),STONE1,{cs:.7}),
  // the neck, broken clean off
  P(Su(.03,Cp([0,3.5,0],[0,4.0,0],.22,.2),Pl([.35,-1,.15],-4.02*.93)),STONE0,{cs:.7}),
  P(El([0,3.99,0],[.13,.05,.13]),SLATE_,{cs:.6,nl:1}),
  P(U(.04,Sp([0,3.3,.84],.14),Sp([.07,3.36,.8],.1)),'#e0525f',{cl:.6,cs:.6}),
  P(Tu(.02,[[0,3.22,.84],[.06,2.9,.82],[.02,2.65,.8]],.035),MOSS_,{cs:.5}),
 ];
};
// her head, where it came down: still pretty, not sorry. Front +z, on the ground
const angelhead=()=>{
 const H=U(.08,El([0,.52,0],[.52,.58,.52]),El([0,.25,.22],[.25,.18,.24]));
 const curls=U(.07,ring(9,a=>Sp([cos(a*.72+.25-PI*.2)*.5,.52+sin(a*.72+.25-PI*.2)*.55,-.02],.2)),El([0,.62,-.2],[.52,.52,.4]));
 return[
  P(Su(.02,H,Tu(.01,[[.12,1.15,.3],[.24,.9,.5],[.12,.76,.52],[.2,.62,.55]],.035)),TRIM_,{cl:.25}),
  P(curls,STONE0,{cl:.15,cs:.8}),
  ...eyeballs(.18,.6,.44,.12,TRIM_,[.035,-.02]),
  P(El([0,.46,.53],[.07,.11,.09]),TRIM_,{cs:.6}),
  P(Tu(.02,[[-.16,.31,.45],[0,.28,.5],[.16,.32,.45]],.045),SLATE_,{cs:.45,nl:1}),
  // she sticks her tongue out at whoever looks
  P(Cp([.04,.28,.48],[.08,.15,.62],.07,.09),'#e0525f',{cl:.7,cs:.5}),
  P(U(0,El([-.25,.04,.2],[.6,.08,.45]),Sp([.55,.08,.25],.12),Sp([-.6,.07,-.2],.1)),DIRT_,{cl:.1}),
 ];
};
// the legs and boots of who stood under the bell, out to -x. Origin at the hips
const boots=()=>{
 const leg=s=>Tu(.08,[[.35,.55,s*.35],[-.6,.32,s*.5],[-1.35,.22,s*.62]],[.26,.2,.17]);
 const boot=s=>U(.12,El([-1.55,.24,s*.65],[.2,.22,.22]),El([-1.62,.52,s*.66],[.18,.38,.24]),Sp([-1.62,.86,s*.66],.19));
 return[P(U(0,two(leg)),'#4f6a8a',{cl:.2}),
  P(U(0,two(boot)),'#7a4a36',{cl:.5}),
  P(U(0,two(s=>El([-1.8,.55,s*.66],[.07,.42,.22]))),'#d9a862',{cs:.7}),
  P(U(0,two(s=>[.45,.65].map(y=>Sp([-1.45,y,s*.66],.05)))),NIGHT,{cs:.4,nl:1}),
 ];
};
// a freshly dug grave: planks, a crumbled rim, a heap at +x, and fingers over the side. The dark floor is the map's
const pit=()=>{
 const heap=Di(U(.3,El([2,0,0],[.9,.55,1.05]),El([2.5,0,.4],[.62,.44,.6]),El([1.75,0,-.65],[.5,.35,.5])),(x,y,z)=>.09*sin(x*8+z*3)*sin(z*9)*sin(y*8+x),.1);
 const clods=U(.06,[[-.9,-1.45,.2],[-.3,-1.52,.14],[.45,-1.47,.18],[.95,-1.2,.13],[-1.05,.3,.12],[.2,1.5,.17],[-.6,1.48,.13],[1.1,1.1,.22]].map(([x,z,r])=>El([x,r*.35,z],[r*1.3,r*.8,r])));
 return[
  P(U(.04,two(s=>Bx([s*.86,.09,s*.06],[.13,.07,1.45],.04))),'#7a5645',{cl:.15}),
  P(U(0,heap,clods),DIRT_,{cl:.05,cf:(x,y,z)=>sin(x*6+2)*sin(z*7)>.55?'#8a6a70':DIRT_}),
  P(U(.04,[-.24,-.08,.08,.24].map((z,i)=>Tu(.03,[[-.62,.03,z+.5],[-.78,.25+i%2*.03,z+.5],[-1.02,.17,z*1.2+.5]],[.08,.07,.055]))),FLESH,{cl:.4,cs:.55}),
  P(Bx([2.05,.62,.1],[.06,.2,.06],.03),'#7a5645',{cs:.6}),
 ];
};
// a coffin with six sides, open, leaning. Origin on the floor under its middle
const coffin=()=>{
 const six=(k,h)=>Xf(Poly([[-.34*k,1.15*k],[.34*k,1.15*k],[.56*k,.55*k],[.34*k,-1.15*k],[-.34*k,-1.15*k],[-.56*k,.55*k]],h,.05),[0,0,0],[PI/2,0,0]);
 const T=f=>Xf(f,[0,.52,0],[0,0,.48]);
 return[
  P(T(Su(.03,six(1,.22),Xf(six(.84,.22),[0,.16,0]))),WOOD_,{cl:.25}),
  P(T(Xf(six(.83,.05),[0,-.03,0])),'#8c3354',{cl:.3}),
  P(T(Xf(Bx([0,0,0],[.28,.08,.22],.08),[0,.05,-.62])),CREAM_,{cs:.7}),
  P(T(U(0,two(s=>[-.6,.3].map(z=>Sp([s*.5,.02,z],.07))))),BRONZE_,{m:1,cs:.6}),
  P(Di(U(.2,El([.15,0,0],[.75,.2,1.0]),El([.55,.05,.3],[.4,.2,.45])),(x,y,z)=>.05*sin(x*11)*sin(z*12),.06),DIRT_,{cl:.05}),
 ];
};
const block=()=>[
 P(Su(.03,Di(Bx([0,.25,0],[.55,.25,.4],.12),(x,y,z)=>.025*sin(x*9+y*5)*sin(z*11),.03),Cp([.6,.5,.1],[.3,.62,.5],.13)),STONE1,{cl:.1,cf:(x,y,z)=>y<.14+.07*sin(x*9+z*7)?MOSS_:STONE1}),
];
const mug=()=>[
 P(Su(.01,U(.02,Cy([0,0,0],[0,.26,0],.13,.025),To([.15,.13,0],[0,0,1],.075,.028)),Cy([0,.2,0],[0,.4,0],.1,.01)),'#ee2f78',{cl:.7,cs:.8}),
 P(Cy([0,.18,0],[0,.22,0],.105,.01),'#6e3c24',{cl:1,nl:1}),
];
// a spade standing in its own little mound
const shovel=()=>[
 P(U(.03,Cp([0,.6,0],[0,1.85,0],.055,.055),Cp([-.18,1.9,0],[.18,1.9,0],.065,.065),Cp([0,1.72,0],[0,1.88,0],.07,.07)),'#a8704a',{cl:.25,cs:.7}),
 P(U(.05,Xf(Poly([[-.23,.68],[.23,.68],[.22,.3],[0,.04],[-.22,.3]],.04,.025),[0,0,0]),Cp([0,.6,0],[0,.85,0],.09,.065)),'#8d93a8',{m:1,cl:.5,cs:.7}),
 P(U(0,To([0,1.18,0],[0,1,0],.065,.035),To([0,1.28,0],[0,1,0],.065,.035)),'#d9a862',{cs:.5}),
 P(Di(El([0,.04,0],[.42,.18,.36]),(x,y,z)=>.04*sin(x*17)*sin(z*19),.05),DIRT_,{cl:.05}),
];
// a wooden barrow full of somebody. Long side x, handles to -x, the wheel goes at x .85
const barrow=()=>{
 const tray=Su(.04,Xf(Poly([[-.62,.5],[-.78,1.08],[.8,1.08],[.52,.5]],.46,.05),[0,0,0]),Bx([0,1.15,0],[.66,.34,.36],.1));
 return[
  P(tray,'#7d6a52',{cl:.2,cf:(x,y,z)=>fract(y*4.2)<.16?DWOOD:'#5f8a6c'}),
  P(U(.04,two(s=>Tu(.03,[[-1.45,.74,s*.38],[-.6,.6,s*.36],[.95,.36,s*.16]],.06)),two(s=>Cp([-.55,.6,s*.34],[-.7,.05,s*.4],.065,.065))),WOOD_,{cl:.2,cs:.7}),
  P(U(.05,El([.28,1.08,.05],[.21,.2,.2]),El([.28,.96,.14],[.13,.09,.12]),Cp([-.62,1.0,-.18],[-.05,1.18,.2],.07,.07),Sp([-.65,1.0,-.14],.11),Cp([-.4,1.05,.22],[-.55,1.38,-.15],.065,.065),Sp([-.57,1.4,-.17],.1),El([-.15,.92,0],[.45,.15,.3])),BONE,{cl:.35,cs:.8}),
  P(U(0,two(s=>Sp([.28+s*.085,1.11,.22],.058))),NIGHT,{cs:.5,nl:1}),
 ];
};
// a hinge strap on the great door, curling at +x, and the knocker. Flat against a wall, front +z
const hinge=()=>[
 P(U(.04,Cp([-.55,0,0],[.3,0,0],.08,.065),two(s=>Tu(.03,[[.2,0,0],[.42,s*.18,0],[.56,s*.1,0],[.47,s*.04,0]],[.06,.05,.045,.04])),Cp([.28,0,0],[.58,0,0],.06,.03),El([-.55,0,0],[.08,.17,.08])),'#332850',{m:1,cl:.4,cs:.7}),
 P(U(0,[-.32,-.02,.26].map(x=>Sp([x,0,.07],.055))),BRONZE_,{m:1,cs:.5}),
];
const knocker=()=>[
 P(U(.04,El([0,.04,0],[.23,.22,.1]),two(s=>Sp([s*.22,.08,0],.09))),BRONZE_,{m:1,cl:.5,cs:.8}),
 P(El([0,-.02,.07],[.15,.12,.08]),'#e0b060',{cs:.7}),
 P(U(0,two(s=>Sp([s*.08,.09,.095],.043)),Tu(.01,[[-.08,-.03,.15],[0,-.06,.16],[.08,-.03,.15]],.022)),NIGHT,{cs:.5,nl:1}),
 P(To([0,-.2,.12],[0,0,1],.15,.038),'#e0b060',{m:1,cs:.6}),
];
// the hands of a church clock, stopped at twelve. Origin at the middle of the clock
const hands=()=>[
 P(U(.02,Tu(.02,[[0,-.14,.5],[0,.6,.5],[0,.88,.5]],[.07,.06,.02]),To([0,.52,.5],[0,0,1],.1,.035),Tu(.02,[[0,-.1,.55],[.08,.28,.55],[.16,.6,.55]],[.07,.065,.03])),NIGHT,{cl:.4,cs:.6}),
 P(Sp([0,0,.57],.13),BRONZE_,{m:1,cs:.6}),
];
// a long oak beam with iron straps, middle at the origin
const oakbeam=()=>[
 P(Di(Cp([-3.5,0,0],[3.5,0,0],.2,.18),(x,y,z)=>.02*sin(atan2(z,y)*6+x),.025),'#7a5645',{cl:.15,cs:.8}),
 P(U(0,[-3,-.4,0,2.9].map(x=>To([x,0,0],[1,0,0],.2,.06))),'#332850',{m:1,cs:.6}),
];
// the cross on the roof, foot at y 0
const cross=()=>{
 const arm=(a,b)=>Cp(a,b,.15,.15),tip=(x,y)=>U(.1,Sp([x,y,0],.25),Sp([x+.16,y+.16,0],.12),Sp([x-.16,y-.16,0],.12));
 return[P(U(.1,arm([0,.3,0],[0,2.9,0]),arm([-.85,1.72,0],[.85,2.08,0]),tip(0,2.98),tip(-.9,1.71),tip(.9,2.09),Sp([0,.12,0],.32),To([0,1.9,0],[0,0,1],.48,.08)),BRONZE_,{m:1,cl:.5}),
  P(El([0,1.9,.15],[.2,.2,.12]),BONE,{cs:.7}),P(U(0,two(s=>Sp([s*.07,1.93,.25],.05))),NIGHT,{cs:.5,nl:1})];
};
// ivy that hangs from the origin, four down and two wide, flat against its wall (front +z)
const ivy=()=>{
 const leaf=(x,y,z,s,a)=>Xf(Poly([[0,.42],[.2,.18],[.4,.12],[.24,-.1],[.14,-.32],[0,-.44],[-.14,-.32],[-.24,-.1],[-.4,.12],[-.2,.18]],.045,.03),[x,y,z],[0,0,a],s);
 const L=Array.from({length:24},(_,i)=>{const t=i/24,x=sin(i*2.4)*(.85-t*.5),y=-t*4+sin(i*5.1)*.22;return leaf(x,y-.15,.1+(i%3)*.05,1.05-t*.35,sin(i*3.7)*.9)});
 const vine=(s,d)=>Tu(.03,[[s*.1,0,0],[s*.65,-d*.3,.03],[s*.2,-d*.65,.02],[s*.4,-d,.03]],.05);
 return[P(U(0,vine(1,3.9),vine(-1,2.9)),'#5a4452',{cs:.7}),
  P(U(0,L.filter((_,i)=>i%2)),MOSS_,{cl:.3,cs:.7}),P(U(0,L.filter((_,i)=>!(i%2))),LEAF,{cl:.3,cs:.7})];
};
// a column with a monkey holding up the weight, 3.3 high
const column=()=>[
 P(U(.05,Bx([0,.13,0],[.46,.13,.46],.06),To([0,.32,0],[0,1,0],.3,.09),Di(Cy([0,.25,0],[0,2.8,0],.33,.04,.27),(x,y,z)=>.025*sin(atan2(z,x)*10),.025),Bx([0,3.18,0],[.44,.13,.44],.06)),TRIM_,{cl:.2,cf:(x,y,z)=>y<.3+.1*sin(x*9+z*7)?MOSS_:TRIM_}),
 P(U(.08,El([0,2.86,.05],[.34,.3,.34]),two(s=>Sp([s*.34,2.9,.03],.13))),STONE0,{cl:.2,cs:.8}),
 P(El([0,2.8,.3],[.2,.17,.13]),TRIM_,{cs:.6}),
 P(U(0,two(s=>Sp([s*.12,2.96,.34],.062)),Tu(.01,[[-.1,2.74,.41],[0,2.78,.44],[.1,2.74,.41]],.028)),NIGHT,{cs:.5,nl:1}),
 P(U(.04,two(s=>Tu(.04,[[s*.2,2.6,.25],[s*.44,2.75,.24],[s*.36,3.08,.28]],[.08,.075,.065]))),STONE0,{cs:.6}),
];
// the stone the letters R I P are on, its face at z .09
const tablet=()=>[
 P(U(.1,Bx([0,0,0],[1.14,.5,.08],.07),El([0,.46,0],[.6,.22,.09]),two(s=>Sp([s*1.12,.46,0],.15))),STONE0,{cl:.2,cs:.8}),
 P(Bx([0,-.02,.04],[.98,.4,.06],.04),'#2a2040',{cl:.2}),
 P(U(.05,El([0,.6,.07],[.13,.12,.09]),El([0,.52,.09],[.08,.06,.06])),BONE,{cs:.5}),
 P(U(0,two(s=>Sp([s*.05,.61,.15],.035))),NIGHT,{cs:.4,nl:1}),
];
// an urn with its shroud and a green flame that likes it there. 1.4 high with the flame
const urn=()=>{
 const F=U(.06,Cy([0,0,0],[0,.14,0],.24,.04,.16),El([0,.46,0],[.4,.32,.4]),Cy([0,.62,0],[0,.74,0],.3,.04,.36));
 const tongue=(x,h,lean)=>Tu(.08,[[x,.82,0],[x+lean,.82+h*.5,0],[x-lean*.4,.82+h,0]],[.2,.12,.015]);
 return[
  P(F,SLATE_,{cl:.6}),
  P(Di(In(.02,Of(F,.05),Xf(Bx([0,0,0],[.6,.2,.6],.02),[0,.66,0],[0,0,.24])),(x,y,z)=>.015*sin(atan2(z,x)*11),.02),TRIM_,{cs:.7}),
  P(U(.06,tongue(0,.62,.1),tongue(-.16,.36,-.08),tongue(.17,.42,.07)),'#8dffc8',{e:1,cs:.8}),
  P(U(0,two(s=>El([s*.075,.99,.17],[.035,.055,.03]))),'#1c4a3a',{cs:.4,nl:1}),
 ];
};
// a sawn limb for crows: from the origin to two along x and .8 up
const branch=()=>[
 P(U(.07,Tu(.05,[[0,0,0],[.9,.24,.03],[1.5,.56,-.02],[2.05,.8,0]],[.17,.13,.12,.11]),Cp([1,.3,0],[.85,.72,.15],.08,.03),Cp([1.55,.55,0],[1.8,.28,-.25],.065,.025)),'#5c4660',{cl:.1,cs:.8}),
 P(Sp([2.13,.83,0],.085),'#d9a862',{cs:.6}),
];

const THINGS={
 eyel:[eye(1),520,{ink:.06}], eyer:[eye(-1),520,{ink:.06}],
 cheek:[cheek,260,{ink:.05}],
 hairr:[hair(1),700,{ink:.07}], hairl:[hair(-1),700,{ink:.07}],
 clownnose:[clownnose,380,{ink:.05}],
 grin:[grin,1500,{ink:.06}],
 headrim:[headrim,500,{ink:.07}],
 clownhat:[clownhat,900,{ink:.06}],
 ruff:[ruff,600,{ink:.04}],
 marquee:[marquee,900,{ink:.035,cell:.06}],
 banner:[banner,700,{ink:.025,cell:.035}],
 goldstar:[goldstar,60,{ink:.02,cell:.02}],
 finial:[finial,600,{cell:.035,ink:.03}],
 flag:[flag,200,{cell:.04,ink:.03}],
 perch:[perch,350,{cell:.03,ink:.025}],
 acrobat:[acrobat,2400,{cell:.032,ink:.03}],
 cannonlegs:[cannonlegs,1600,{cell:.03,ink:.03}],
 tub:[tub(1),700,{ink:.03,cell:.022}], tublow:[tub(.7),700,{ink:.03,cell:.022}],
 cannon:[cannon,2200,{cell:.055,ink:.05}],
 cannonballs:[cannonballs,350,{ink:.03}],
 spark:[spark,90,{ink:.015}],
 bar:[bar,60,{cell:.032,ink:.022}],
 grille:[grille,450,{cell:.035,ink:.025}],
 crest:[crest,800,{cell:.045,ink:.035}],
 straw:[straw,500,{cell:.04,ink:.02}],
 mirror:[mirror,700,{cell:.028,ink:.022}],
 popcorn:[popcorn,1600,{cell:.03,ink:.028}],
 spill:[spill,220,{cell:.022,ink:.012}],
 striker:[striker,1500,{cell:.05,ink:.035}],
 barbell:[barbell,600,{ink:.035,cell:.035}],
 stilts:[stilts,500,{cell:.032,ink:.028}],
 shoe:[shoe,800,{cell:.035,ink:.035}],
 barber:[barber,600,{cell:.04,ink:.035}],
 knob:[knob,80,{cell:.022,ink:.02}],
 picket:[picket,44,{cell:.02,ink:.018}],
 fencepost:[fencepost,240,{cell:.025,ink:.022}],
 plinth:[plinth,450,{cell:.04,ink:.035}],
 angel:[angel,3400,{cell:.052,ink:.045}],
 angelhead:[angelhead,900,{cell:.018,ink:.022}],
 boots:[boots,450,{cell:.03,ink:.028}],
 pit:[pit,700,{cell:.04,ink:.03}],
 coffin:[coffin,600,{cell:.028,ink:.028}],
 block:[block,160,{ink:.022}],
 mug:[mug,200,{cell:.01,ink:.012}],
 shovel:[shovel,300,{cell:.022,ink:.022}],
 barrow:[barrow,800,{cell:.028,ink:.028}],
 hinge:[hinge,220,{cell:.018,ink:.018}],
 knocker:[knocker,240,{cell:.012,ink:.014}],
 hands:[hands,200,{cell:.016,ink:.016}],
 oakbeam:[oakbeam,200,{cell:.05,ink:.03}],
 cross:[cross,600,{cell:.035,ink:.04}],
 ivy:[ivy,1100,{cell:.032,ink:.022}],
 column:[column,700,{cell:.028,ink:.028}],
 tablet:[tablet,300,{cell:.025,ink:.022}],
 urn:[urn,450,{cell:.022,ink:.022}],
 branch:[branch,220,{cell:.028,ink:.025}],
};
