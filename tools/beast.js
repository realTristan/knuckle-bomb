// The monster of Horror: a head, a jaw that opens, and eyes that shine in the dark. It stands where the head of a monke is
// (middle 0, 2.16, .1), so the one it was wears it over its own. One horn is broken off. js/horror/beast.js puts it together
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
return{beast_head:[head,.024,9000],beast_jaw:[jaw,.02,3600],beast_eyes:[eyes,.012,700]}})();
