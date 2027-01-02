// The prestige extras: the pets Viper, Baby kraken and Pocket sun, what the top entrances arrive in, and what the top trails drop.
// Pets about 1.4 high, feet at 0, looking along +z. Bake with: node export.js thing_pres_
const PI=Math.PI,{sin,cos,atan2,hypot,abs,min,max,sqrt,floor}=Math,two=f=>[-1,1].map(f);
const DARK='#140d24',GOLD='#ffc21f',PALE='#fff3c8',RED='#e0202f';
const oct=(c,r,sy=1)=>mk((x,y,z)=>(abs(x-c[0])+abs(y-c[1])/sy+abs(z-c[2])-r)*.57,[c[0]-r,c[1]-r*sy,c[2]-r,c[0]+r,c[1]+r*sy,c[2]+r]);
const onto=(f,from,to,off=0)=>{const d=to.map((v,i)=>v-from[i]),L=hypot(...d);let t=L;for(;t>0;t-=.008){if(f.d(...from.map((v,j)=>v+d[j]/L*t))<=off)break}return from.map((v,j)=>v+d[j]/L*t)};
const mix=(a,b,t)=>{const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),p=h(a),q=h(b);t=max(0,min(1,t));return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')};

// ---------- viper: two coils and a neck that stands up, the head apart at [0,1.02,.2]
const coil=()=>{const p=[],r=[];for(let i=0;i<=44;i++){const t=i/44,a=t*PI*4-PI*.35,R=.5-.2*t;p.push([sin(a)*R,.07+.07*min(1,t*3)+.34*max(0,min(1,(t-.38)*2.4)),cos(a)*R-.04]);r.push(.045+.125*min(1,t*2.2))}
 const end=p[p.length-1];p.push([end[0]*.6,.66,end[2]*.5-.1],[0,.84,-.06],[0,.98,.08],[0,1.03,.2]);r.push(.155,.135,.115,.11);return{p,r}};
const viper=()=>{const{p,r}=coil(),B=Tu(.035,p,r);
 const marks=[];for(let i=5;i<47;i+=3){const a=p[i],rr=r[i];marks.push([a,rr])}
 const saddle=(k)=>U(0,marks.map(([a,rr])=>{const out=hypot(a[0],a[2])||1,d=a[1]>.6?[0,.35,-1]:[a[0]/out*.62,.8,a[2]/out*.62];return oct([a[0]+d[0]*rr,a[1]+d[1]*rr,a[2]+d[2]*rr],rr*k)}));
 const belly=In(.008,Of(B,.01),U(0,El([0,.74,.1],[.085,.17,.13]),El([0,.93,.17],[.075,.14,.1])));
 const ribs=U(0,[0,1,2,3,4,5].map(i=>Bx([0,.64+i*.075,.1],[.3,.009,.4],.004)));
 const tip=p[0],t2=p[1],back=tip.map((v,i)=>v*2-t2[i]);
 return[
  P(B,'#12a06e',{cl:.6,cs:.8}),
  P(In(.006,Of(B,.011),saddle(1.25)),'#08493c',{cl:.4,cs:.7,nl:1}),
  P(In(.006,Of(B,.02),saddle(.62)),GOLD,{m:1,cs:.6,nl:1}),
  P(Su(.004,belly,ribs),GOLD,{m:1,cs:.6,nl:1}),
  P(U(.012,[0,1,2].map(i=>Sp([tip[0]+(back[0]-tip[0])*i*.75,tip[1]+i*.035,tip[2]+(back[2]-tip[2])*i*.75],.075-i*.012))),'#ffd23a',{m:1,cs:.6}),
 ]};
const vhead=()=>{ // the pivot is where the neck ends
 const H=U(.09,El([0,.05,.1],[.25,.125,.2]),El([0,.04,.27],[.15,.09,.2]),El([0,0,-.02],[.13,.11,.14]));
 const top=Su(.02,H,In(.01,Pl([0,1,-.08],.005),Pl([0,0,-1],-.13)));
 const jaw=U(.07,El([0,-.14,.17],[.16,.06,.19]),El([0,-.1,.01],[.12,.09,.1]));
 const eye=s=>onto(H,[0,.06,.18],[s*.5,.17,.36],-.02);
 const brow=s=>{const e=eye(s);return Tu(.02,[[e[0]*.35,e[1]+.055,e[2]+.07],[e[0]*.98,e[1]+.085,e[2]+.01],[e[0]*1.35,e[1]+.17,e[2]-.15]],[.035,.06,.012])};
 return[
  P(top,'#12a06e',{cl:.6}),
  P(In(.006,Of(top,.009),U(0,oct([0,.17,.07],.1),oct([0,.16,-.06],.075),oct([0,.13,.22],.055))),'#08493c',{nl:1,cs:.7}),
  P(In(.006,Of(top,.016),oct([0,.17,.07],.05)),GOLD,{nl:1,m:1,cs:.6}),
  P(jaw,'#f0d890',{cl:.4}),
  P(U(0,two(s=>El([s*.055,-.055,.24],[.05,.025,.16]))),'#7a1030',{cl:.2,nl:1}),
  P(El([0,-.06,.14],[.12,.035,.16]),'#5a0a24',{nl:1}),
  P(U(0,two(s=>Tu(.01,[[s*.09,.005,.36],[s*.095,-.08,.39],[s*.085,-.14,.36]],[.032,.022,.004]))),'#fffaf0',{cl:1,cs:.5}),
  P(U(.008,Tu(.008,[[0,-.085,.18],[0,-.11,.4],[0,-.15,.49]],[.022,.018,.014]),two(s=>Cp([0,-.15,.49],[s*.06,-.15,.57],.014,.004))),'#ff3d6e',{cs:.5}),
  P(U(0,two(s=>Sp(eye(s),.07))),'#fff23a',{e:1,cs:.45}),
  P(U(0,two(s=>{const e=eye(s);return El([e[0]+s*.028,e[1],e[2]+.058],[.014,.05,.018])})),DARK,{e:1,cs:.4}),
  P(U(0,two(brow)),'#0a6a50',{cl:.4,cs:.7}),
  P(U(0,two(s=>Sp(onto(H,[s*.05,.06,.3],[s*.08,.1,.6],-.004),.017))),DARK,{nl:1,cs:.5}),
 ]};

// ---------- baby kraken: the mantle, its middle at [0,0,0]. Eight arms hang apart
const mantle=()=>U(.14,El([0,0,0],[.4,.36,.38]),El([0,.23,-.07],[.33,.33,.31]),Tu(.08,[[0,.36,-.1],[0,.62,-.2],[0,.76,-.34]],[.24,.13,.035]),El([0,-.22,.0],[.28,.17,.27]));
const krakenHead=()=>{const H=mantle(),eye=s=>onto(H,[0,0,0],[s*.46,.06,1],-.07);
 const fin=s=>U(.05,Tu(.05,[[s*.25,.42,-.18],[s*.46,.56,-.24],[s*.62,.5,-.28]],[.11,.07,.018]),Tu(.04,[[s*.3,.36,-.18],[s*.5,.37,-.25],[s*.62,.5,-.28]],[.07,.045,.014]));
 const spots=U(0,[[-.2,.46,.2,.08],[.05,.54,.16,.05],[.22,.4,.22,.045],[-.34,.22,.1,.055],[.36,.28,0,.07],[.14,.62,-.06,.05],[-.14,.62,-.14,.065],[-.3,.3,-.3,.07],[.22,.44,-.32,.06]].map(([x,y,z,r])=>Sp(onto(H,[0,.15,-.08],[x*2,y*1.5,z*2]),r)));
 const smile=Tu(.01,[-1,-.5,0,.5,1].map(k=>onto(H,[0,-.1,0],[k*.17,-.17+k*k*.05+(k>.7?.025:0),1],-.004)),.026);
 return[
  P(H,'#5a3dff',{cl:.7,cf:(x,y,z)=>mix('#3a1fb8','#6f55ff',y*1.4+.5),cs:.8}),
  P(U(0,two(fin)),'#3a22b0',{cl:.5,cs:.7}),
  P(In(.006,Of(H,.01),spots),'#3df5ff',{e:1,cs:.6}),
  P(U(0,two(s=>Sp(eye(s),.145))),'#fffaf0',{cl:1,cs:.6}),
  P(U(0,two(s=>{const e=eye(s);return El([e[0]+s*.012,e[1]-.012,e[2]+.118],[.082,.095,.042])})),'#12e0ff',{e:1,cs:.45}),
  P(U(0,two(s=>{const e=eye(s);return El([e[0]+s*.008,e[1]-.015,e[2]+.155],[.028,.07,.02])})),DARK,{e:1,cs:.35}),
  P(U(0,two(s=>{const e=eye(s);return Sp([e[0]+s*.012+.035,e[1]+.035,e[2]+.165],.02)})),'#ffffff',{e:1,cs:.3}),
  P(U(0,two(s=>{const e=eye(s);return Tu(.02,[[e[0]-s*.14,e[1]+.1,e[2]+.13],[e[0],e[1]+.16,e[2]+.11],[e[0]+s*.15,e[1]+.17,e[2]-.01]],[.04,.055,.025])})),'#2a1690',{cl:.4,cs:.6}),
  P(smile,DARK,{nl:1,cs:.5}),
  P(U(0,two(s=>{const p=onto(H,[0,-.1,0],[s*.09,-.17,1],.006);return Cp(p,[p[0],p[1]-.05,p[2]+.012],.022,.003)})),'#ffffff',{nl:1,cs:.35}),
 ]};
// one arm: from the middle out along +z, down, and curled up at the end
const ARM=[[0,0,.04],[0,-.14,.26],[0,-.32,.42],[0,-.39,.6],[0,-.31,.75],[0,-.17,.75],[0,-.15,.65],[0,-.22,.63]],ARMR=[.13,.11,.088,.07,.054,.04,.028,.017];
const krakenArm=()=>{const A=Tu(.03,ARM,ARMR);return[
  P(A,'#5a3dff',{cl:.7,cf:(x,y,z)=>mix('#5a3dff','#26c8ff',(z-.25)*1.9)}),
  P(U(0,[1,2,3,4].map(i=>{const a=ARM[i],r=ARMR[i],d=[[0,0],[-.8,-.6],[-.93,-.36],[-1,0],[-.5,.85]][i];return To([0,a[1]+d[0]*r,a[2]+d[1]*r],[0,d[0],d[1]],r*.48,r*.2)})),'#ff8ad8',{cl:.5,cs:.5,nl:1}),
 ]};
// what it took off the last ship
const wheel=()=>[P(U(.012,To([0,0,0],[0,0,1],.17,.032),ring(8,a=>Cp([0,0,0],[cos(a)*.245,sin(a)*.245,0],.019)),ring(8,a=>Sp([cos(a)*.245,sin(a)*.245,0],.033))),'#a8663c',{cl:.4}),
 P(U(.01,Cy([0,0,-.05],[0,0,.05],.062,.02)),GOLD,{m:1})];

// ---------- pocket sun, its middle at [0,0,0]
const sun=()=>{const C=Sp([0,0,0],.4),face=(f,off)=>In(.005,Of(C,off),f,Pl([0,0,-1],-.15));
 const lens=s=>Xf(El([0,0,0],[.16,.1,.3]),[s*.168,.07,.3],[0,0,s*.22]);
 const grin=Su(.004,El([.015,-.15,.35],[.21,.12,.3]),El([.01,-.045,.35],[.32,.115,.4]));
 return[
  P(C,'#ffd21f',{e:1,cf:(x,y,z)=>{const q=hypot(x,y)/.4;return z<0?'#ff8a14':mix(mix('#fff6a8','#ffd01a',q*2.2-.5),'#ff6a10',q*3.2-2.2)}}),
  P(U(.012,face(U(0,two(lens)),.028),face(Bx([0,.105,.35],[.07,.016,.2],.01),.028)),'#241040',{cl:1,cs:.6}),
  P(face(U(0,two(s=>Xf(El([0,0,0],[.05,.014,.3]),[s*.2,.11,.3],[0,0,.62]))),.04),'#ffffff',{e:1,cs:.5}),
  P(face(grin,.012),'#7a0f1e',{e:1,cs:.5}),
  P(face(In(.003,grin,Pl([0,-1,0],.128)),.018),'#ffffff',{e:1,cs:.45}),
  P(U(0,two(s=>In(.004,Of(C,.008),El([s*.27,-.07,.3],[.06,.032,.2])))),'#ff5a3a',{e:1,cs:.5}),
 ]};
// the corona: curling tongues of fire in one plane
const flare=(n,from,to,r,turn,col,tip)=>()=>[P(U(.035,ring(n,(a,i)=>{const b=a+turn,L=to*(i&1?.84:1),at=(R,d,z=0)=>[cos(b+d)*R,sin(b+d)*R,z];return Tu(.03,[at(from,0),at(from+(L-from)*.4,.07),at(from+(L-from)*.74,.2),at(L,.4)],[r,r*.72,r*.4,.008])})),col,{e:1,cf:(x,y,z)=>mix(col,tip,(hypot(x,y)-from)/(to-from))})];
const planet=(col,band,rim)=>()=>{const C=Sp([0,0,0],.1);return[P(C,col,{cl:.6}),P(In(.004,Of(C,.006),Bx([0,.02,0],[.2,.022,.2],.01)),band,{nl:1,cs:.6}),rim&&P(To([0,0,0],[.25,1,.3],.155,.018),rim,{m:1,cs:.6})]};

// ---------- blackout
const casing=()=>[P(Su(.006,U(.008,Cy([0,-.09,0],[0,.075,0],.055,.008),Cy([0,.07,0],[0,.115,0],.055,.008,.042),Cy([0,-.125,0],[0,-.1,0],.066,.006),Cy([0,-.11,0],[0,-.085,0],.045,.004)),Cy([0,.07,0],[0,.2,0],.03,.004)),'#e8b23a',{m:1,cl:.6})];

// ---------- time rift: a clock face 3.8 across, its middle at [0,0,0], and its two hands
const cog=(c,r,n,d)=>Su(.012,Di(Cy([c[0],c[1],c[2]-d],[c[0],c[1],c[2]+d],r,.025),(x,y,z)=>-.05*max(-.5,min(.5,3*cos(atan2(y-c[1],x-c[0])*n))),.06),Cy([c[0],c[1],c[2]-1],[c[0],c[1],c[2]+1],r*.38,.01));
const clock=()=>{
 const marks=[];for(let i=0;i<12;i++){const a=PI/2-i*PI/6,big=i%3==0,n=big?3:1,ux=cos(a),uy=sin(a);for(let k=0;k<n;k++){const o=(k-(n-1)/2)*.085;marks.push(Cp([ux*1.5-uy*o,uy*1.5+ux*o,.13],[ux*1.72-uy*o,uy*1.72+ux*o,.13],big?.032:.042))}}
 return[
  P(U(.04,To([0,0,0],[0,0,1],1.9,.15),To([0,0,.02],[0,0,1],1.36,.055)),'#c8852a',{m:1,cl:.6,cell:.032}),
  P(Su(.01,Cy([0,0,0],[0,0,.08],1.86,.02),Cy([0,0,-1],[0,0,1],1.39,.01)),'#2c1a3a',{cl:.3,cell:.03}),
  P(U(0,marks),'#ffe6a0',{e:1,cell:.02}),
  P(U(0,ring(12,(a,i)=>Sp([cos(a+PI/12)*1.9,sin(a+PI/12)*1.9,.14],.065))),'#3df5ff',{e:1,cell:.022}),
  P(U(0,[[-1.62,1.3,.4,11],[1.9,-.8,.34,10],[1.25,1.72,.26,9],[-1.9,-.95,.24,8]].map(([x,y,r,n])=>cog([x,y,-.06],r,n,.07))),'#b0662a',{m:1,cell:.024}),
  P(U(.02,Cy([0,1.9,0],[0,2.25,0],.14,.05,.08),Sp([0,2.33,0],.13),To([0,2.56,0],[0,0,1],.16,.045)),'#ffc766',{m:1,cell:.024}),
 ]};
const hand=(L,w,col)=>()=>[P(U(.015,Tu(.02,[[0,-.22,0],[0,L*.72,0]],[w*.7,w*.55]),Tu(.02,[[0,L*.62,0],[0,L,0]],[w*1.5,.01]),To([0,L*.56,0],[0,0,1],w*1.5,w*.42),Sp([0,-.24,0],w*1.3)),col,{m:1,e:1,cell:.018}),P(Cy([0,0,-.02],[0,0,.07],.13,.03),'#c8852a',{m:1,cell:.018})];

// ---------- wrath of the gods: a hand of gold, open, palm down. The underside of the palm is at y 0
const godhand=()=>{
 const palm=U(.2,El([0,.3,-.05],[.78,.28,.7]),El([0,.38,-.5],[.52,.34,.42]),Cp([0,.5,-.7],[0,1.9,-1.5],.4,.52));
 const finger=(x,z,dx,L,r)=>{const a=[x,.3,z],b=[x+dx*.5,.34,z+L*.52],c=[x+dx,.1,z+L];return U(.07,Cp(a,b,r*1.08,r),Sp(b,r*1.06),Cp(b,c,r*.96,r*.74))};
 const H=U(.13,palm,finger(-.54,.34,-.24,.68,.17),finger(-.18,.44,-.07,.86,.18),finger(.19,.44,.07,.9,.18),finger(.54,.34,.23,.74,.165),Tu(.1,[[.6,.34,-.38],[1.04,.3,-.02],[1.18,.14,.38]],[.27,.2,.14]));
 const arm=t=>[0,.5+1.4*t,-.7-.8*t],n=[0,1.4,-.8],cuff=(t,R,r)=>To(arm(t),n,R,r);
 const nails=U(0,[[-.78,1.02,.18],[-.25,1.3,.19],[.26,1.34,.19],[.77,1.08,.17]].map(([x,z,r])=>Sp([x,.2,z-.08],r*.72)),Sp([1.18,.22,.32],.11));
 return[
  P(H,'#ffc62a',{m:1,cl:.7,cell:.036,cf:(x,y,z)=>mix('#e89a12','#ffd84a',y*1.8+.2)}),
  P(In(.01,Of(H,.012),nails,Pl([0,-1,0],-.16)),'#fff0b0',{m:1,cell:.022,nl:1}),
  P(U(.03,cuff(.34,.48,.09),cuff(.74,.52,.11),In(.02,Su(.02,Cp(arm(.34),arm(.74),.54,.57),Pl([0,-1.4,.8],-1.52),Pl([0,1.4,-.8],2.55)),Pl([0,1,0],9))),'#b8306a',{cl:.5,cell:.034}),
  P(U(0,cuff(.34,.52,.085),cuff(.74,.57,.09)),'#fff0a0',{m:1,cell:.028}),
  P(Xf(oct([0,0,0],.2,1.4),onto(Cp(arm(.34),arm(.74),.54,.57),arm(.54),[0,2.4,-.2],0),[-.5,0,0]),'#3df5ff',{e:1,cell:.018}),
  P(In(.012,Of(palm,.014),To([0,.62,-.08],[0,1,0],.3,.045)),'#fff3c0',{e:1,cell:.022}),
 ]};
// the ring of cloud it comes through, 2.2 to the middle of the ring
const cloud=()=>{const puffs=ring(14,(a,i)=>{const r=.5+.16*sin(i*2.7),R=2.2+.14*sin(i*4.1);return El([cos(a)*R,.06*sin(i*3),sin(a)*R],[r,r*.72,r])}),more=ring(11,(a,i)=>Sp([cos(a+.3)*2.65,-.05+.1*sin(i*5),sin(a+.3)*2.65],.3+.08*sin(i*3)));
 return[P(U(.12,puffs,more),'#fff0c0',{cell:.075,e:1,cf:(x,y,z)=>mix(mix('#ff9a3d','#ffd76a',(y+.45)*2.2),'#fffbea',y*2.6)})]};

// ---------- what the trails drop: skulls and lost souls, about .6 across, faces along +z
const bone=()=>Su(.03,U(.08,El([0,.06,0],[.25,.24,.25]),El([0,-.12,.08],[.15,.12,.15])),two(s=>Sp([s*.1,.02,.25],.085)),Cp([0,-.08,.2],[0,-.04,.26],.032));
const teeth=()=>U(0,[-2,-1,0,1,2].map(i=>Bx([i*.048,-.165,.215-abs(i)*.012],[.019,.035,.03],.01)));
const skull=()=>[P(bone(),'#f0ffd8',{cl:.4,cf:(x,y,z)=>mix('#b8d890','#fbfff0',y*2.4+.5)}),P(U(0,two(s=>Sp([s*.1,.02,.17],.07))),'#10300f',{e:1,nl:1}),P(U(0,two(s=>Sp([s*.095,.015,.228],.026))),'#a8ff1a',{e:1,nl:1}),P(teeth(),'#ffffff',{cs:.6})];
const imp=()=>[P(bone(),'#3a1018',{cl:.6,cf:(x,y,z)=>mix('#2a0a12','#8a1a24',y*2+.5)}),P(U(0,two(s=>Sp([s*.1,.02,.17],.075))),'#ffd21f',{e:1,nl:1}),
 P(U(0,two(s=>Tu(.03,[[s*.15,.22,0],[s*.33,.34,-.03],[s*.36,.52,0],[s*.28,.6,.05]],[.075,.055,.033,.006]))),'#ff7a1e',{m:1,cf:(x,y,z)=>mix('#c8201a','#ffd24a',(y-.25)*3)}),P(teeth(),'#fff0c8',{cs:.6})];
const soul=()=>{const B=U(.13,El([0,.04,.04],[.24,.26,.22]),Tu(.1,[[0,0,-.06],[.04,-.08,-.32],[-.06,-.05,-.56],[.02,.06,-.76],[.0,.17,-.86]],[.2,.14,.09,.05,.008]),two(s=>Tu(.06,[[s*.16,-.06,0],[s*.33,-.12,-.08],[s*.38,-.08,-.26]],[.075,.045,.008])));
 return[P(B,'#b6fff0',{cf:(x,y,z)=>mix('#5a6cc8','#d8fff6',z*1.5+1+y*.6),cl:.5}),
  P(U(0,two(s=>Xf(El([0,0,0],[.062,.085,.09]),[s*.095,.08,.21],[0,0,s*.45]))),'#0b0d2c',{e:1,nl:1,cs:.6}),
  P(El([0,-.085,.2],[.052,.09,.075]),'#0b0d2c',{e:1,nl:1,cs:.6}),
  P(U(0,two(s=>Sp([s*.095,.075,.295],.02))),'#3df5ff',{e:1,nl:1,cs:.4})]};

const THINGS={
 viper:[viper,3600,{cell:.02,ink:.022}],
 viper_head:[vhead,2600,{cell:.012,ink:.018}],
 kraken:[krakenHead,3400,{cell:.018,ink:.022}],
 kraken_arm:[krakenArm,600,{cell:.013,ink:.018}],
 kraken_wheel:[wheel,700,{cell:.011,ink:.016}],
 sun:[sun,2200,{cell:.016,loose:1}],
 sun_flare:[flare(11,.34,.78,.1,0,'#ff8a14','#ff2a6a'),1300,{cell:.018,loose:1}],
 sun_flare2:[flare(9,.32,.62,.085,.3,'#ffd21f','#ff9a14'),900,{cell:.018,loose:1}],
 sun_planet:[planet('#3df5ff','#5a3dff','#fff3b0'),500,{cell:.012,ink:.015}],
 sun_planet2:[planet('#ff7ae0','#fff3b0'),300,{cell:.012,ink:.015}],
 casing:[casing,180,{cell:.012,ink:.014}],
 clock:[clock,5200,{cell:.03,ink:.035}],
 hand_long:[hand(1.6,.08,'#fff0b0'),500,{cell:.018,ink:.022}],
 hand_short:[hand(1.05,.11,'#3df5ff'),500,{cell:.018,ink:.022}],
 godhand:[godhand,5200,{cell:.036,ink:.04}],
 cloud:[cloud,2600,{cell:.075,loose:1}],
 skull:[skull,420,{cell:.018,ink:.022}],
 imp:[imp,600,{cell:.018,ink:.022}],
 soul:[soul,520,{cell:.022,ink:.022}],
};
