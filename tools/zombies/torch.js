// Hothead: charred to a crisp, still alight, a marshmallow left toasting on him. Put out, he is black, wet and sorry
(()=>{
const{two,ball,where,slab,cut,OVAL,front,torn,through}=ZK1,A=ZBASE.a;
const CHAR='#4c302c',CHAR2='#2e1c1e',ASH='#8a6a5e',SHIRT='#20b8b0',SHIRT2='#128078',SHORTS='#8a2430',EMBER='#ffa21f',EMBER2='#ff5a1a',FLAME='#ffd92e',FLAME2='#ff8a14',FLAME3='#ee3226',
 WHITE='#fff6e6',PINK='#ff7aa8',STICK='#c89a5a',TOAST='#b8641e',WET='#2c2a36',WET2='#1c1a24',DRIP='#5ab4ff',INKY='#241a38';
// look A's colours, burnt
const burnt={'#5c3626':CHAR2,'#6fae9f':CHAR,'#8e7cb4':CHAR,'#f1e2b8':ASH,'#c47a98':'#a84a34','#6c769a':'#1c0f26','#7a1020':EMBER2,'#93152c':EMBER2,'#1f6fe0':SHIRT,'#163f8c':SHIRT2,'#3a3358':SHORTS,'#d8202e':'#3a2a34'};
// and soaked: keys are the burnt colours
const wet={[CHAR]:WET,[CHAR2]:WET2,[ASH]:'#565468','#a84a34':'#3e3a4e',[EMBER2]:WET2,[SHIRT]:'#1c5866',[SHIRT2]:'#123c48',[SHORTS]:'#46182a','#fff3cc':'#c8c4d0','#ffd21f':'#8a7c34',[WHITE]:'#9ab8c0',[EMBER]:'#8a6a2a'};
const soak=list=>ZPAINT(list,wet).map(q=>q.o.e||q.c=='#f6f2e4'?q:{...q,o:{...q.o,r:.16,cl:1}});
const drip=(a,l,r=.06)=>U(.06,Cp(a,[a[0],a[1]-l,a[2]],r*.4,r*.75),ball([a[0],a[1]-l,a[2]],r));
// a glowing crack: a jagged line lying on the skin, fat in the middle
const crack=(f,pts,c=EMBER)=>{const q=pts.map(([x,y])=>[x,y,front(f,x,y)+.004]);return P(Tu(0,q,q.map((_,i)=>i&&i<q.length-1?.048:.028)),c,{e:1,nl:1,cs:.45})};
// ---------- head
const COLS={fur:CHAR2,mask:CHAR,bone:ASH,pink:'#a84a34',lid:CHAR,pupil:'#1c0f26',ember:EMBER},OUTC={fur:WET2,mask:WET,bone:'#565468',pink:'#3e3a4e',lid:WET,pupil:'#1c0f26',ember:WET2,tooth:'#c8c4d0'};
const char=()=>ZK1.head(COLS);
// a stick with a marshmallow on it, planted in the top of his head
const treat=(m,toast,stick)=>{const a=[-.3,1.0,.1],b=[-.72,1.46,.34],at=f=>Xf(f,b,[.35,0,.75]);
 return[P(Tu(.01,[a,b],[.035,.03]),stick,{r:.8,cs:.7}),P(at(Cy([0,-.16,0],[0,.18,0],.175,.08)),m,{r:.6,cs:.7}),P(at(Su(0,Cy([0,0,0],[0,.195,0],.19,.08),Pl([0,1,0],.06))),toast,{r:.7,cs:.65,nl:1})]};
const head=()=>[...char(),...treat(WHITE,TOAST,STICK),
 // brows singed into a scowl, and an ember in the bone of one socket
 P(U(0,two(s=>Tu(.02,[[s*.1,.78,.65],[s*.36,.89,.54]],[.062,.045]))),INKY,{r:.9,nl:1,cs:.6})];
// put out: heavy lids, water running off everything, the marshmallow a lump of coal
const headout=()=>[...soak(ZK1.head(OUTC)),...treat('#3a3644','#16141c','#5a4638'),
 P(In(0,ball([-.23,.55,.5],.195),where((x,y,z)=>.57-y-(x+.23)*.22)),WET,{r:.16,cl:1,cs:.65}),
 P(U(.02,drip([-.44,.88,.4],.18,.085),drip([.08,.38,.82],.14,.075),drip([.52,.44,.4],.2,.07),drip([-.72,.44,.02],.12,.075)),DRIP,{r:.05,cl:1,cs:.9,lk:1})];
// ---------- flames: tongues, cut into three colours with jagged edges
const tongue=(a,b,c,r)=>Tu(.08,[a,b,c],[r,r*.72,.035]);
const fire=(list,y0,h)=>{const S=U(.09,list),zig=(a)=>where((x,y,z)=>a+.08*(Math.abs(((x+z*.7)*1.9+9)%1-.5)*4-1)-y);
 return cut(S,[[zig(y0+h*.36),FLAME2,.008,{e:1,nl:1,cs:.8}],[zig(y0+h*.7),FLAME3,.014,{e:1,nl:1,cs:.75}]],FLAME,{e:1,nl:1,cs:.85})};
const crown=()=>fire([
 tongue([0,1.02,-.1],[-.08,1.45,-.14],[.14,1.92,-.18],.31),tongue([.3,.96,-.06],[.54,1.24,-.1],[.5,1.64,-.14],.22),tongue([-.24,.98,-.2],[-.42,1.28,-.3],[-.28,1.62,-.38],.2),
 tongue([.02,.9,-.4],[.14,1.16,-.62],[-.02,1.46,-.72],.22),tongue([.12,1.08,.16],[.28,1.3,.22],[.2,1.52,.18],.13),tongue([.46,.74,-.22],[.86,.98,-.26],[.92,1.42,-.3],.2),tongue([-.46,.74,-.22],[-.82,.94,-.28],[-.86,1.32,-.32],.18)],1.02,.86);
// the same, small, for a shoulder
const flare=()=>fire([tongue([0,0,0],[.06,.26,-.02],[-.05,.58,-.04],.19),tongue([.12,-.04,.04],[.27,.12,.04],[.28,.36,.02],.11),tongue([-.1,-.03,-.04],[-.2,.14,-.1],[-.16,.36,-.16],.1)],.02,.54);
// ---------- chest: what is left of a holiday shirt
const TRUNK=()=>U(.18,El([0,.12,0],[.36,.24,.28]),El([0,.42,.05],[.37,.3,.3]),El([0,.76,.03],[.52,.34,.33]),El([0,.86,-.12],[.4,.3,.3]),two(s=>ball([s*.4,.9,0],.19)),Cp([0,.92,.04],[0,1.1,.14],.2,.17));
function chest(){
 const T=TRUNK();
 // hanging open in front, a great burnt hole on one side, its hem eaten
 const gape=mk((x,y,z)=>Math.max(Math.abs(x+.02)-(.1+Math.max(0,y-.3)*.24)-.05*Math.abs((y*6+9)%1-.5),.02-z),[-9,-9,-9,9,9,9]);
 const hole=U(.04,ball([.42,.5,.2],.2),ball([.48,.3,.08],.16),ball([-.46,1.04,-.04],.15)),shirt=Su(0,torn(.34,1.3,.14),gape,hole);
 const L=cut(T,[
  [shirt,SHIRT,.036,{r:.85}],
  [Su(0,U(0,two(s=>Tu(0,[[s*.16,1.06,.34],[s*.27,.9,.42]],[.085,.05]))),gape),SHIRT2,.056,{r:.8,cs:.7}],
  [In(0,shirt,where((x,y,z)=>Math.abs(Math.abs(x+.02)-.34)-.075)),'#ffd21f',.056,{r:.9,cs:.75}],
  [slab(-.3,.25),SHORTS,.028,{r:.9}],[slab(.19,.28),CHAR2,.048,{r:.7,cs:.7}]],CHAR,{r:.8});
 return{T,L};
}
function body(){
 const{T,L}=chest();
 L.push(crack(T,[[-.06,.93],[.05,.8],[-.06,.68],[.06,.55]]));
 return L;
}
function bodyout(){
 const{T,L}=chest();
 return[...soak(L),P(U(.02,[[-.27,.38],[.52,.96]].map(([x,y],i)=>{const z=front(T,x,y)+.07;return drip([x,y,z],.12+.03*i,.07)})),DRIP,{r:.05,cl:1,cs:.9,lk:1})];
}
const armout=()=>soak(ZPAINT(A.arm(),burnt));
const jaw=()=>ZK1.jaw(COLS),jawout=()=>soak(ZK1.jaw(OUTC));
ZADD('torch',{head:[head,.026,950],headout:[headout,.026,950],crown:[crown,.03,600],flare:[flare,.026,260],jaw:[jaw,.022,220,.024],jawout:[jawout,.022,220,.024],armout:[armout,.028,300],
 body:[body,.026,1000],bodyout:[bodyout,.026,1150],arm:[()=>ZPAINT(A.arm(),burnt),.028,300],leg:[()=>ZPAINT(A.leg(),burnt),.028,260]});
})();
