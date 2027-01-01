// The monsters of Horror: heads with a jaw that opens and eyes that shine in the dark, and what else each one wears and holds.
// A head stands where the head of a monke is (middle 0, 2.16, .1), so the one it was wears it over its own. js/horror/beast.js
// puts them together. Sawman (beast_*), Stalker (beast_stalk_*), Howler (beast_howl_*), Puppeteer (beast_doll_*, beast_puppet)
const BEAST=(()=>{
const HIDE='#75678f',DARK='#33234f',FUR=['#1d1236','#2a1a4c','#3f2a6b'],BONE='#e9dcb4',TOOTH='#fff1c9',GUM='#a31f45',MAW='#3a0617';
const at=f=>Xf(f,[0,2.16,.1]),two=f=>[-1,1].map(f);let seed=7;const r=()=>(seed=seed*16807%2147483647)/2147483647;
// a lock of hair: bent, thick at the root
const lock=(a,d,l,w,drop=.18)=>{const n=V(...d).normalize(),m=V(...a).addScaledVector(n,l*.55),e=V(...a).addScaledVector(n,l);e.y-=drop*l;return Tu(.03,[a,m.toArray(),e.toArray()],[w,w*.72,.008])};
// the row of teeth: t from -1 to 1, out to the corners of the mouth
const row=(t,w,z0,z1,y)=>{const a=t*1.38;return[Math.sin(a)*w,y+.1*t*t,z0+Math.cos(a)*(z1-z0)]};
const teeth=(n,w,z0,z1,y,dir,size)=>U(0,Array.from({length:n},(_,i)=>{const t=(i+.5)/n*2-1,p=row(t,w,z0,z1,y),l=size(Math.abs(t),i);return Tu(.01,[p,[p[0]*1.02,p[1]+dir*l*.55,p[2]+.035],[p[0]*(.97+.05*r()),p[1]+dir*l,p[2]+.01]],[.058,.046,.007])}));
const gum=(w,z0,z1,y,k)=>Tu(.04,Array.from({length:11},(_,i)=>row(i/5-1,w,z0,z1,y)),k);
function head(){seed=7;
 const mouth=U(.1,El([0,-.5,.62],[.45,.27,.62]),El([0,-.36,.3],[.5,.2,.5]));
 const snout=U(.14,El([0,.0,.72],[.3,.25,.3]),El([0,-.12,.74],[.42,.2,.34]),two(s=>El([s*.2,-.14,.92],[.19,.14,.15])));
 const brow=U(.1,two(s=>Tu(.08,[[s*.07,.2,.86],[s*.3,.36,.82],[s*.56,.52,.56],[s*.7,.5,.24]],[.1,.155,.13,.05])));
 const cheek=two(s=>U(.1,El([s*.47,-.05,.5],[.2,.15,.22]),Cp([s*.5,-.1,.5],[s*.66,-.12,.1],.13,.1)));
 const skull=U(.16,El([0,.16,-.06],[.77,.68,.68]),El([0,-.14,.05],[.7,.4,.6]),cheek);
 const wrinkles=U(.02,[0,1,2].map(i=>Tu(.02,[[-.15+.03*i,.2-i*.085,.9+i*.035],[0,.25-i*.085,.985+i*.03],[.15-.03*i,.2-i*.085,.9+i*.035]],[.018,.034,.018])),two(s=>[0,1].map(i=>Tu(.02,[[s*.2,.02-i*.08,.96],[s*.33,-.03-i*.07,.88],[s*.45,-.15-i*.05,.72]],[.03,.03,.012]))).flat());
 const socket=two(s=>Xf(El([0,0,0],[.225,.125,.26]),[s*.285,.135,.84],[0,s*.3,s*.5]));
 const nose=two(s=>Xf(El([0,0,0],[.032,.075,.1]),[s*.065,.03,1.05],[.2,0,s*.55]));
 const face=Su(.045,U(.07,skull,snout,brow,wrinkles),socket,nose,mouth);
 const L=[P(at(face),HIDE,{r:.55,cf:(x,y,z)=>{y-=2.16;z-=.1;const back=z<.28+.14*Math.sin(x*9+y*7)||y>.56,near=two(s=>Math.hypot(x-s*.285,(y-.12)*1.35,(z-.84)*.6)).some(d=>d<.235);return back?FUR[1]:near?DARK:z>.9&&y>-.1&&y<.1&&Math.abs(x)<.14?'#4a3566':HIDE}}),
  P(at(In(.02,Of(mouth,.012),skull)),MAW,{r:.3,cl:.5,nl:1}),
  P(at(gum(.37,.42,.94,-.22,.07)),GUM,{r:.2,cl:1}),
  P(at(teeth(15,.385,.42,.965,-.24,-1,(t,i)=>t>.3&&t<.48?.43:.13+.11*((i*7)%5)/4)),TOOTH,{r:.25,cl:.8,cs:.62}),
  // the scar over one eye
  P(at(In(.01,Of(face,.014),U(.01,Tu(.01,[[.2,.62,.7],[.3,.38,.96],[.33,.27,.98]],[.02,.035,.012]),Tu(.01,[[.37,.02,.84],[.44,-.14,.74],[.42,-.24,.7]],[.03,.035,.012])))),'#dfa3bb',{cs:.55,nl:1})];
 // horns: one whole, one broken off
 const horn=(s,n)=>{const p=[[.4,.56,.06],[.66,.86,-.04],[.98,1.04,.04],[1.2,1.3,.26],[1.14,1.58,.5]].slice(0,n).map(q=>[q[0]*s,q[1],q[2]]),k=[.19,.165,.13,.085,.015].slice(0,n);return U(.03,Tu(.05,p,k),p.slice(0,-1).flatMap((q,i)=>[.15,.5,.85].map(t=>{const z=p[i+1],c=q.map((v,j)=>v+(z[j]-v)*t);return To(c,z.map((v,j)=>v-q[j]),(k[i]+(k[i+1]-k[i])*t)*.98,.02)})))};
 L.push(P(at(horn(1,5)),BONE,{r:.4,cl:.4}),P(at(Su(.01,horn(-1,3),Xf(Bx([0,0,0],[.3,.3,.3],.01),[-1.14,1.2,.02],[.3,.5,.6]),Xf(Bx([0,0,0],[.06,.3,.3],.01),[-.9,1.2,.02],[0,0,.7]))),BONE,{r:.4,cl:.4}));
 // ragged ears
 for(const s of[-1,1])L.push(P(at(Su(.02,U(.06,Xf(El([0,0,0],[.36,.19,.07]),[s*.96,.2,-.04],[0,s*.35,s*.35]),Cp([s*1.1,.26,-.08],[s*1.42,.42,-.16],.11,.01)),Xf(El([0,0,0],[.27,.12,.06]),[s*.96,.19,.03],[0,s*.35,s*.35]),Sp([s*1.18,s>0?.1:.44,-.06],.085))),HIDE,{r:.6}));
 // the mane, three layers from the face outwards
 const ring=(n,rx,ry,z,l,w,c,lift)=>{const f=[[],[],[]];for(let i=0;i<n;i++){const a=(i+r()*.5)/n*6.283,x=Math.sin(a),y=Math.cos(a);if(Math.abs(x)<.3&&y<0&&z>0)continue;f[(i*5+(i>>2))%3].push(lock([x*rx,.08+y*ry,z],[x,y*.8+(y>0?.2:-.25),lift],l*(.75+r()*.5),w,.35))}f.forEach((q,i)=>q.length&&L.push(P(at(U(.02,q)),FUR[(c+i)%3],{r:.9,cs:1.1})))};
 ring(19,.72,.6,.26,.44,.13,1,-.18);ring(21,.72,.62,.02,.66,.17,0,-.45);ring(19,.64,.56,-.3,.8,.2,0,-.75);
 // a wild crest down the forehead
 L.push(P(at(U(.03,[[0,.62,.5,.34],[-.14,.68,.38,.42],[.13,.7,.36,.46],[.02,.76,.2,.5],[-.2,.74,.1,.5],[.22,.74,.08,.46]].map(([x,y,z,l])=>lock([x,y,z],[x*1.6,1,-.5],l,.13,.1)))),FUR[2],{r:.9}));
 return L}
function jaw(){seed=31;
 const bone=U(.12,two(s=>Tu(.08,[[s*.56,-.26,.04],[s*.5,-.5,.3],[s*.36,-.58,.66],[s*.1,-.62,.88]],[.1,.14,.125,.12])),El([0,-.62,.62],[.34,.1,.36]),El([0,-.68,.88],[.16,.11,.11]));
 const dip=El([0,-.42,.5],[.33,.17,.46]);
 const beard=U(.02,[-.3,-.18,-.06,.07,.2,.31].map((x,i)=>lock([x,-.68,.72+.16*Math.cos(x*4)],[x*1.1,-1,.1],.34+.16*((i*3)%4)/3,.1,0)));
 return[P(at(Su(.05,bone,dip)),HIDE,{r:.55}),P(at(In(.02,Of(dip,.012),bone)),MAW,{r:.3,cl:.5,nl:1}),
  P(at(gum(.345,.4,.88,-.49,.065)),GUM,{r:.2,cl:1}),
  P(at(teeth(13,.355,.4,.895,-.47,1,(t,i)=>t>.5&&t<.68?.36:.12+.1*((i*5)%4)/3)),TOOTH,{r:.25,cl:.8,cs:.62}),
  P(at(Su(.02,Tu(.1,[[0,-.46,.2],[0,-.44,.52],[.02,-.43,.82],[.05,-.5,1.06]],[.14,.15,.12,.05]),Cp([0,-.28,.3],[.03,-.33,.95],.022))),'#e0486e',{r:.15,cl:1}),
  P(at(beard),FUR[1],{r:.9})]}
const eyes=()=>[P(at(U(0,two(s=>Xf(El([0,0,0],[.165,.088,.1]),[s*.285,.135,.83],[0,s*.3,s*.5])))),'#ffc414',{e:1,cf:(x,y,z)=>{const s=Math.sign(x),a=Math.cos(.5*s),b=Math.sin(.5*s),u=x-s*.285,v=y-2.16-.135,d=Math.hypot((u*a+v*b)/.165,(v*a-u*b)/.088);return d>.78?'#ff5a12':d<.42?'#ffe96a':'#ffc414'}}),
 P(at(U(0,two(s=>Xf(El([0,0,0],[.021,.078,.05]),[s*.277,.135,.9],[0,s*.3,s*.1])))),'#2a0210',{e:1,nl:1})];
// ---------- the Stalker: a long pale face with holes for eyes, a grin from side to side, and two dead branches on top
const SKIN='#cfc8bd',SHADE='#8d8794',HOLE='#0a0610',NAIL='#1c1410',TWIG='#54463f';
function stalkHead(){seed=11;
 const skull=U(.18,El([0,.16,-.04],[.52,.62,.54]),El([0,-.14,.2],[.36,.62,.46]),two(s=>Cp([s*.34,.06,.42],[s*.2,-.3,.6],.1,.06)),Tu(.06,[[-.3,.34,.52],[0,.3,.66],[.3,.34,.52]],.07));
 const sock=two(s=>Xf(El([0,0,0],[.155,.19,.24]),[s*.19,.15,.68],[0,s*.25,s*.28]));
 const grin=Tu(.06,[[-.37,-.14,.5],[-.24,-.33,.66],[0,-.4,.74],[.24,-.33,.66],[.37,-.14,.5]],[.035,.085,.1,.085,.035]);
 const face=Su(.04,skull,sock,grin,two(s=>El([s*.045,-.08,.68],[.025,.07,.08])));
 const lip=t=>{const x=t*.33,k=1-t*t;return[x,-.17-.2*k,.5+.23*k]};
 const needles=U(0,Array.from({length:17},(_,i)=>{const p=lip((i+.5)/8.5-1),l=.07+.09*r();return Tu(.005,[p,[p[0],p[1]-l,p[2]+.02]],[.024,.004])}));
 const L=[P(at(face),SKIN,{r:.6,cf:(x,y,z)=>{y-=2.16;z-=.1;const near=two(s=>Math.hypot(x-s*.19,(y-.14)*.9,(z-.68)*.5)).some(d=>d<.21);return near?'#4a4252':y>.5||z<.1?SHADE:SKIN}}),
  P(at(In(.02,Of(U(0,sock),.014),skull)),HOLE,{r:.2,nl:1}),P(at(In(.02,Of(grin,.012),skull)),'#3a0a18',{r:.3,cl:.5,nl:1}),
  P(at(needles),'#f4ecd8',{r:.2,cl:.9,cs:.55}),
  // cracks run down from the holes
  P(at(In(.008,Of(face,.012),U(0,two(s=>Tu(.005,[[s*.2,.0,.66],[s*.26,-.1,.62],[s*.22,-.18,.66],[s*.28,-.28,.56]],[.018,.014,.012,.006])),Tu(.005,[[.02,.72,.28],[.1,.56,.46],[.04,.46,.54],[.12,.36,.58]],[.012,.018,.012,.008])))),'#6a5a66',{nl:1,cs:.6})];
 for(const s of[-1,1])L.push(P(at(U(.03,Tu(.03,[[s*.24,.64,0],[s*.46,.9,-.04],[s*.5,1.14,.06],[s*.7,1.34,.02]],[.085,.065,.048,.012]),Tu(.02,[[s*.46,.9,-.04],[s*.72,.98,.02],[s*.86,1.16,.1]],[.048,.03,.008]),Tu(.02,[[s*.5,1.14,.06],[s*.38,1.3,.16],[s*.4,1.46,.2]],[.035,.022,.006]),Tu(.02,[[s*.72,.98,.02],[s*.9,.94,-.02]],[.022,.005]))),TWIG,{r:.9}));
 // thin wet hair down the sides
 L.push(P(at(U(.015,two(s=>Array.from({length:7},(_,i)=>{const a=.5+i*.34,x=s*Math.sin(a)*.48,z=Math.cos(a)*.44;return Tu(.01,[[x*.5,.7,z*.5],[x,.38,z],[x*1.16,-.1-r()*.25,z*1.05],[x*1.1,-.5-r()*.45,z]],[.035,.03,.018,.004])})).flat())),'#1a151f',{r:.5,cs:.8}));
 return L}
function stalkJaw(){seed=13;
 const chin=U(.1,two(s=>Tu(.05,[[s*.34,-.18,.16],[s*.26,-.44,.44],[s*.1,-.6,.66]],[.085,.08,.07])),El([0,-.66,.68],[.17,.12,.14])),dip=El([0,-.36,.52],[.22,.17,.3]);
 const lip=t=>{const x=t*.31,k=1-t*t;return[x,-.28-.22*k,.48+.24*k]};
 return[P(at(Su(.04,chin,dip)),SKIN,{r:.6}),P(at(Tu(.02,Array.from({length:9},(_,i)=>lip(i/4-1)),.028)),'#7a1a34',{r:.2,cl:1}),
  P(at(U(0,Array.from({length:14},(_,i)=>{const p=lip((i+.5)/7-1),l=.06+.08*r();return Tu(.005,[p,[p[0],p[1]+l,p[2]+.02]],[.022,.004])}))),'#f4ecd8',{r:.2,cl:.9,cs:.55})]}
const stalkEyes=()=>[P(at(U(0,two(s=>Sp([s*.17,.15,.64],.045)))),'#f2fbff',{e:1,nl:1}),P(at(U(0,two(s=>Sp([s*.167,.147,.683],.012)))),'#10131c',{e:1,nl:1})];
// ribs and a knobbly spine, sticking out of the back. Body space
const stalkBack=()=>[P(U(.03,Array.from({length:7},(_,i)=>{const y=1.86-i*.13,z=-.36-.05*Math.sin(i*.6);return[Sp([0,y,z-.04],.085-i*.004),Tu(.02,[[0,y,z-.04],[0,y+.09,z-.3+i*.018]],[.05,.008])]}).flat()),'#b9b0a4',{r:.5}),
 P(U(.02,two(s=>[0,1,2,3].map(i=>Tu(.02,[[s*.04,1.78-i*.14,-.38],[s*(.32-i*.02),1.76-i*.15,-.3],[s*(.46-i*.04),1.64-i*.15,-.04]],[.045,.035,.014]))).flat()),'#a29a92',{r:.5})];
// hands hang from where the wrist is, and point down
const stalkHand=()=>[P(U(.06,El([0,-.08,0],[.12,.12,.07]),Cp([0,.04,0],[0,-.08,0],.065)),SKIN,{r:.6}),
 P(U(.025,[-.14,-.047,.047,.14].map((x,i)=>Tu(.02,[[x*.55,-.12,0],[x*1.4,-.4+(i%2)*.04,.03],[x*1.5,-.66+(i%3)*.04,.08]],[.042,.034,.022])),Tu(.02,[[.09,-.06,.03],[.24,-.2,.1],[.24,-.38,.15]],[.04,.03,.02])),SHADE,{r:.5}),
 P(U(0,[-.14,-.047,.047,.14].map((x,i)=>Tu(.01,[[x*1.5,-.66+(i%3)*.04,.08],[x*1.55,-.84+(i%3)*.05,.13],[x*1.46,-.92+(i%3)*.05,.2]],[.026,.016,.003])),Tu(.01,[[.24,-.38,.15],[.22,-.5,.22]],[.022,.003])),NAIL,{r:.2,cl:1,cs:.6})];
// ---------- the Howler: no eyes, only stitches. Bat ears, a wrinkled leaf of a nose and a mouth that never ends
const HAIR='#7a4636',DEEP='#3d2019',PINK='#c76a78',FANG='#fff1c9';
function howlHead(){seed=17;
 const skull=U(.18,El([0,.1,-.04],[.7,.62,.64]),two(s=>El([s*.44,-.1,.34],[.28,.24,.3])),El([0,-.06,.62],[.36,.24,.3]),Tu(.1,[[-.46,.3,.46],[0,.42,.6],[.46,.3,.46]],[.08,.14,.08]));
 const mouth=U(.08,El([0,-.44,.66],[.42,.24,.5])),nose=two(s=>Xf(El([0,0,0],[.06,.09,.14]),[s*.09,-.02,.92],[.3,s*.3,s*.5]));
 const face=Su(.04,skull,mouth,nose,two(s=>Tu(.02,[[s*.12,.2,.76],[s*.48,.24,.54]],.035)));
 const ear=s=>Xf(El([0,0,0],[.34,.62,.13]),[s*.78,.68,-.02],[-.1,s*-.35,s*-.62]),inner=s=>Xf(El([0,0,0],[.24,.48,.09]),[s*.77,.69,.09],[-.1,s*-.35,s*-.62]);
 const row=t=>[Math.sin(t*1.3)*.34,-.24+.08*t*t,.62+Math.cos(t*1.3)*.3];
 const L=[P(at(face),HAIR,{r:.8,cf:(x,y,z)=>{y-=2.16;z-=.1;return z<.2||y>.5?DEEP:z>.78&&Math.abs(x)<.24&&y>-.16&&y<.14?'#b07a72':HAIR}}),
  P(at(In(.02,Of(mouth,.012),skull)),MAW,{r:.3,cl:.5,nl:1}),
  P(at(Tu(.035,Array.from({length:11},(_,i)=>row(i/5-1)),.055)),GUM,{r:.2,cl:1}),
  P(at(U(0,Array.from({length:13},(_,i)=>{const t=(i+.5)/6.5-1,p=row(t),big=i==3||i==9,l=big?.4:.1+.05*(i%2);return Tu(.01,[p,[p[0]*1.04,p[1]-l*.6,p[2]+.05],[p[0],p[1]-l,p[2]+.02]],[big?.075:.046,big?.05:.03,.005])}))),FANG,{r:.25,cl:.8,cs:.6})];
 for(const s of[-1,1])L.push(P(at(Su(.03,ear(s),inner(s))),HAIR,{r:.7}),P(at(U(.02,In(.02,inner(s),Of(ear(s),.01)),[0,1,2].map(i=>Tu(.01,[[s*.62,.4+i*.06,.06],[s*(.74+i*.12),.9+(1-i)*.12,.06-i*.03]],[.026,.008])))),PINK,{r:.4,cl:.5}));
 // tufts round the face
 const ring=[[],[]];for(let i=0;i<22;i++){const a=i/22*6.283,x=Math.sin(a),y=Math.cos(a);if(y<-.6)continue;ring[i%2].push(lock([x*.62,.06+y*.54,.06],[x,y*.8,-.6],.34+.2*r(),.13,.3))}
 ring.forEach((q,i)=>L.push(P(at(U(.02,q)),i?DEEP:'#5c3428',{r:.9,cs:1.1})));
 return L}
function howlJaw(){seed=19;
 const bone=U(.12,two(s=>Tu(.08,[[s*.54,-.26,.08],[s*.46,-.56,.36],[s*.22,-.72,.72]],[.11,.14,.12])),El([0,-.74,.66],[.3,.13,.3])),dip=El([0,-.5,.56],[.34,.2,.46]);
 const row=t=>[Math.sin(t*1.3)*.31,-.6+.1*t*t,.6+Math.cos(t*1.3)*.28];
 return[P(at(Su(.05,bone,dip)),HAIR,{r:.8}),P(at(In(.02,Of(dip,.012),bone)),MAW,{r:.3,cl:.5,nl:1}),P(at(Tu(.035,Array.from({length:11},(_,i)=>row(i/5-1)),.05)),GUM,{r:.2,cl:1}),
  P(at(U(0,Array.from({length:11},(_,i)=>{const t=(i+.5)/5.5-1,p=row(t),big=i==2||i==8,l=big?.34:.09+.05*(i%2);return Tu(.01,[p,[p[0]*1.03,p[1]+l*.6,p[2]+.05],[p[0],p[1]+l,p[2]+.02]],[big?.07:.044,big?.045:.028,.005])}))),FANG,{r:.25,cl:.8,cs:.6}),
  P(at(Tu(.1,[[0,-.6,.2],[0,-.58,.6],[.06,-.66,.94],[.12,-.86,1.04]],[.15,.15,.09,.03])),'#e0486e',{r:.15,cl:1}),
  P(at(U(.02,[-.24,-.08,.08,.24].map(x=>lock([x,-.82,.64],[x,-1,.1],.3+r()*.16,.1,0)))),DEEP,{r:.9})]}
// where eyes were: skin sewn shut. And the red deep in the throat, which shines
const howlEyes=()=>[P(at(U(0,two(s=>[0,1,2,3].map(i=>{const x=s*(.17+i*.09),y=.215+i*.008,z=.79-i*.062;return[Cp([x-.035,y-.07,z],[x+.035,y+.07,z-.015],.016),Cp([x+.035,y-.07,z-.015],[x-.035,y+.07,z],.016)]})).flat(2))),'#161018',{r:.5,nl:1}),
 P(at(El([0,-.4,.3],[.16,.12,.08])),'#ff5a2a',{e:1,nl:1})];
const howlBack=()=>{seed=23;const L=[];
 for(const[k,y,z,l]of[[0,1.9,-.24,.62],[1,1.68,-.36,.52],[2,1.46,-.38,.4]])L.push(P(U(.02,Array.from({length:9},(_,i)=>{const t=i/4-1;return lock([t*.5,y-t*t*.12,z+t*t*.14],[t*.8,.5-k*.3,-1],l*(.8+r()*.4),.15,.15)})),k%2?DEEP:'#5c3428',{r:.9}));
 // an iron collar with a chain that tore off
 L.push(P(To([0,1.78,.04],[0,1,.12],.4,.06),'#6b7088',{r:.3,m:.8}),P(U(0,[0,1,2,3].map(i=>To([.14+i*.015,1.66-i*.14,.44],i%2?[1,0,.2]:[0,0,1],.075,.024))),'#8a90a8',{r:.3,m:.8}));
 return L};
const howlHand=()=>[P(U(.08,El([0,-.14,0],[.23,.19,.14]),Cp([0,.06,0],[0,-.12,0],.11),[-.14,0,.14].map(x=>Cp([x*.6,-.16,.02],[x,-.34,.06],.085,.07))),HAIR,{r:.8}),
 P(U(0,[-.14,0,.14].map(x=>Tu(.01,[[x,-.36,.06],[x*1.15,-.52,.13],[x*1.15,-.56,.25]],[.055,.035,.004]))),FANG,{r:.2,cl:1,cs:.6}),
 P(U(.02,El([0,-.15,.11],[.11,.1,.05]),[-.14,0,.14].map(x=>Sp([x,-.32,.11],.045))),PINK,{r:.4,cl:.5})];
// ---------- the Puppeteer: a doll's face of china with a crack in it, button eyes, and a mouth cut like a ventriloquist's
const CHINA='#f1e6da',ROUGE='#d8415f',YARN='#5a2a72',TIMBER='#a8704a',CLOTH='#7a1f44',GOLD='#e8b64a';
const slot=()=>Bx([0,-.47,.6],[.2,.25,.4],.03);
function dollHead(){seed=29;
 const skull=U(.14,El([0,.12,0],[.66,.64,.6]),El([0,-.16,.16],[.5,.42,.48]),two(s=>Sp([s*.3,-.12,.44],.19)));
 const face=Su(.02,skull,slot(),two(s=>Xf(El([0,0,0],[.16,.17,.14]),[s*.25,.11,.68],[0,s*.3,0])));
 const L=[P(at(face),CHINA,{r:.15,cl:1,cf:(x,y,z)=>{y-=2.16;z-=.1;return two(s=>Math.hypot(x-s*.36,y+.1,(z-.52)*.4)).some(d=>d<.125)?ROUGE:CHINA}}),
  P(at(In(.01,Of(slot(),.012),skull)),MAW,{r:.4,nl:1}),
  P(at(Tu(.03,[[0,.04,.56],[0,-.02,.78],[0,-.06,.86]],[.08,.055,.035])),'#e8a9a0',{r:.2,cl:1}),
  P(at(Tu(.02,[[-.2,-.22,.62],[-.08,-.18,.69],[0,-.21,.7],[.08,-.18,.69],[.2,-.22,.62]],[.022,.04,.03,.04,.022])),ROUGE,{r:.1,cl:1}),
  P(at(U(0,two(s=>Tu(.01,[[s*.1,.34,.62],[s*.26,.43,.57],[s*.42,.33,.48]],.018)))),'#3a2433',{nl:1,cs:.6}),
  P(at(U(0,Array.from({length:6},(_,i)=>Bx([-.1+i*.04,-.25,.665],[.017,.035,.02],.006)))),FANG,{r:.25,cl:.8,cs:.55}),
  // the crack
  P(at(In(.008,Of(face,.012),Tu(.005,[[-.2,.76,.3],[-.28,.56,.48],[-.17,.44,.57],[-.3,.3,.57],[-.44,.16,.5],[-.4,0,.56]],[.012,.022,.018,.022,.014,.006]))),'#3a2433',{nl:1,cs:.5})];
 // the sockets the buttons are sewn into
 L.push(P(at(U(0,two(s=>To([s*.25,.11,.7],[s*.3,0,1],.17,.032)))),'#2a1a2c',{r:.5}));
 // loops of yarn for hair
 const hair=[[],[]];for(let i=0;i<46;i++){const a=r()*6.283,h=r(),x=Math.sin(a)*(.66-h*h*.3),z=Math.cos(a)*(.6-h*h*.3),y=-.05+h*.75;if(z>.22&&y<.5)continue;hair[i%2].push(To([x,y,z],[z+r()-.5,r()-.2,-x+r()-.5],.085,.038))}
 hair.forEach((q,i)=>L.push(P(at(U(.01,q)),i?YARN:'#3d1a52',{r:.9,cs:.9})));
 // a little hat, askew
 const hat=(f,c)=>P(at(Xf(f,[.2,.82,-.02],[-.14,0,-.3])),c,{r:.5,cl:.4});
 L.push(hat(U(.03,Cy([0,0,0],[0,.04,0],.3,.02),Cy([0,0,0],[0,.4,0],.17,.03,.2)),'#231529'),hat(To([0,.1,0],[0,1,0],.175,.035),ROUGE));
 return L}
function dollJaw(){const chin=In(.02,El([0,-.28,.2],[.46,.34,.5]),Bx([0,-.47,.6],[.185,.17,.4],.03));
 return[P(at(chin),CHINA,{r:.15,cl:1}),P(at(Tu(.02,[[-.14,-.32,.66],[0,-.33,.69],[.14,-.32,.66]],[.025,.036,.025])),ROUGE,{r:.1,cl:1}),
  P(at(U(0,Array.from({length:6},(_,i)=>Bx([-.1+i*.04,-.3,.63],[.017,.026,.02],.006)))),FANG,{r:.25,cl:.8,cs:.55})]}
const dollEyes=()=>[P(at(U(0,two(s=>Xf(Cy([0,0,0],[0,0,.07],.145,.025),[s*.25,.11,.63],[0,s*.3,0])))),'#17101f',{r:.15,cl:1}),
 P(at(U(0,two(s=>[0,1,2,3].map(i=>Xf(Sp([(i%2?1:-1)*.045,(i>1?1:-1)*.045,.072],.024),[s*.25,.11,.63],[0,s*.3,0]))).flat())),'#ff5ab0',{e:1,nl:1}),
 P(at(U(0,two(s=>[1,-1].map(k=>Xf(Cp([-.045,-.045*k,.082],[.045,.045*k,.082],.009),[s*.25,.11,.63],[0,s*.3,0]))).flat())),GOLD,{e:1,nl:1})];
// a ruff round the neck, and the cross its own strings hang from, sticking up behind. Body space
const dollBack=()=>[P(U(.02,Array.from({length:12},(_,i)=>{const a=i/12*6.283;return Xf(El([0,0,0],[.13,.045,.2]),[Math.sin(a)*.43,1.68+(i%2)*.03,Math.cos(a)*.4],[(i%2)*.16,a,0])})),'#efe2d2',{r:.6}),
 P(U(.02,Bx([0,2.92,-.52],[.62,.055,.07],.03),Bx([0,2.9,-.52],[.07,.055,.36],.03),Cp([0,1.6,-.4],[0,2.9,-.52],.05)),TIMBER,{r:.5,cl:.3}),
 P(U(0,two(s=>[Cp([s*.58,2.9,-.52],[s*.62,1.75,-.08],.011),Sp([s*.62,1.75,-.08],.04)]).flat(),[-1,1].map(k=>Cp([0,2.88,-.52+k*.34],[k*.2,2.72,-.06+k*.12],.011))),'#e8ded0',{r:.6,nl:1})];
const dollHand=()=>[P(U(.05,El([0,-.09,0],[.13,.12,.08])),'#efe2d2',{r:.6}),P(To([0,.02,0],[0,1,0],.09,.035),CLOTH,{r:.7}),
 P(U(0,[-.1,-.033,.033,.1].map((x,i)=>[Cp([x,-.18,0],[x*1.2,-.3,.03],.032),Sp([x*1.2,-.32,.03],.034),Cp([x*1.2,-.34,.03],[x*1.25,-.46+(i%3)*.02,.09],.028,.022)]).flat(),[Cp([.11,-.08,.03],[.23,-.22,.1],.032)]),TIMBER,{r:.4,cl:.5}),
 P(U(0,Cp([-.1,-.47,.09],[-.16,-.98,.1],.008),Cp([.1,-.47,.09],[.15,-.86,.08],.008)),'#e8ded0',{r:.6,nl:1,cs:.6}),
 P(U(.02,Sp([-.16,-1.02,.1],.055),Bx([.15,-.9,.08],[.07,.015,.015],.008),Bx([.15,-.9,.08],[.015,.07,.015],.008)),GOLD,{r:.3,m:.6})];
// the one it sends: a little wooden doll, feet on the floor
const puppet=()=>[P(U(.03,El([0,1.02,0],[.27,.27,.25])),CHINA,{r:.2,cl:1}),
 P(U(0,two(s=>Sp([s*.1,1.06,.22],.075))),'#17101f',{r:.15,cl:1}),P(U(0,two(s=>Sp([s*.1,1.06,.29],.024))),'#ff5ab0',{e:1,nl:1}),
 P(U(.01,Tu(.01,[[-.14,.94,.21],[0,.89,.245],[.14,.94,.21]],.018),Tu(.02,[[0,1.02,.25],[0,.99,.32]],[.035,.02])),ROUGE,{r:.2}),
 P(U(.02,Cy([0,1.2,0],[.06,1.62,-.04],.2,.01,.01),Sp([.06,1.62,-.04],.06)),CLOTH,{r:.7}),
 P(U(.05,Cp([0,.72,0],[0,.5,0],.17,.14)),CLOTH,{r:.7}),P(U(0,[.74,.62].map(y=>Sp([0,y,.165],.03))),GOLD,{r:.3,m:.6}),
 P(U(0,two(s=>[Cp([s*.18,.74,0],[s*.38,.6,.06],.05),Cp([s*.38,.6,.06],[s*.46,.42,.18],.044),Cp([s*.09,.46,0],[s*.15,.26,.06],.06),Cp([s*.15,.26,.06],[s*.15,.07,0],.05)]).flat()),TIMBER,{r:.4,cl:.4}),
 P(U(0,two(s=>[Sp([s*.38,.6,.06],.062),Sp([s*.47,.4,.2],.07),Sp([s*.15,.26,.06],.068),El([s*.16,.06,.07],[.09,.06,.14])]).flat()),'#6a4430',{r:.4,cl:.4}),
 P(U(0,two(s=>Cp([s*.47,.44,.2],[s*.3,1.9,0],.008)),Cp([0,1.28,0],[0,1.9,0],.008),Bx([0,1.9,0],[.34,.022,.035],.012)),'#e8ded0',{r:.6,nl:1,cs:.7})];
return{beast_head:[head,.024,9000],beast_jaw:[jaw,.02,3600],beast_eyes:[eyes,.012,700],
 beast_stalk_head:[stalkHead,.022,8500],beast_stalk_jaw:[stalkJaw,.018,2600],beast_stalk_eyes:[stalkEyes,.01,400],beast_stalk_back:[stalkBack,.022,2600],beast_stalk_hand:[stalkHand,.016,2200],
 beast_howl_head:[howlHead,.024,9000],beast_howl_jaw:[howlJaw,.02,3600],beast_howl_eyes:[howlEyes,.012,900],beast_howl_back:[howlBack,.024,3200],beast_howl_hand:[howlHand,.018,1800],
 beast_doll_head:[dollHead,.022,9000],beast_doll_jaw:[dollJaw,.018,1500],beast_doll_eyes:[dollEyes,.01,1200],beast_doll_back:[dollBack,.02,3000],beast_doll_hand:[dollHand,.014,2200],
 beast_puppet:[puppet,.018,3800]}})();
