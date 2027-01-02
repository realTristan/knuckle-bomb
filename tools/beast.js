// The monsters of Horror: heads with a jaw that opens and eyes that shine in the dark, and what else each one wears and holds.
// A head stands where the head of a monke is (middle 0, 2.16, .1), so the one it was wears it over its own. src/horror/beast.ts
// puts them together. Sawman (beast_*), Stalker (beast_stalk_*), Howler (beast_howl_*), Puppeteer (beast_doll_*, beast_puppet)
// Skin, bone and china are sculpted. Everything thin (hair, teeth, claws, horns, strings, cracks) is drawn ring by ring, so it
// keeps its points, and two colours on one skin meet along a line that is cut into the triangles
const BEAST=(()=>{
const HIDE='#75678f',DARK='#33234f',FUR=['#1d1236','#2a1a4c','#3f2a6b'],BONE='#e9dcb4',TOOTH='#fff1c9',GUM='#a31f45',MAW='#3a0617',TONGUE='#e0486e';
const MID=[0,2.16,.1],Z=[0,0,0],at=f=>Xf(f,MID),two=f=>[-1,1].map(f);let seed=7;const r=()=>(seed=seed*16807%2147483647)/2147483647;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),unit=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// ---------- drawn ring by ring ----------
// a smooth line through the points, t from 0 to 1
function spline(P,closed){const n=P.length,g=i=>closed?P[(i+n)%n]:i<0?add(P[0],sub(P[0],P[1])):i>=n?add(P[n-1],sub(P[n-1],P[n-2])):P[i];
 return t=>{const s=closed?t*n:t*(n-1),i=Math.min(Math.floor(s),closed?n:n-2),u=s-i,a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return[0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u))}}
// a tube along pts. rad(t): half width, or [half width, half thickness]. Where that is nothing it ends in a point. out: which
// way the flat side looks (a vector, or a function of the place)
function tube(pts,rad,o={}){const{S=7,R=6,out=[0,0,1],closed=false,cap=true}=o,c=spline(pts,closed),R2=t=>{const q=rad(t);return Array.isArray(q)?q:[q,q]};
 const pos=[],idx=[],rings=[],caps=[],vert=p=>(pos.push(...p),pos.length/3-1);let last=null;
 const N=closed?R:R+1;
 for(let i=0;i<N;i++){const t=i/R,p=c(t),T_=unit(sub(c(closed?(t+.002)%1:Math.min(1,t+.002)),c(closed?(t+.998)%1:Math.max(0,t-.002)))),[a,b]=R2(t);
  let v=typeof out=='function'?out(p,t):out;v=sub(v,T_.map(x=>x*dot(v,T_)));if(Math.hypot(...v)<1e-4)v=last||cross(T_,[1,0,0]);v=unit(v);last=v;const u=cross(v,T_);
  if(a<1e-4&&b<1e-4){rings.push([vert(p)]);continue}
  rings.push(Array.from({length:S},(_,j)=>{const q=j/S*6.28318;return vert(add(add(p,u,Math.cos(q)*a),v,Math.sin(q)*b))}));
  if(cap&&!closed&&(i==0||i==N-1))caps.push([rings[i],p,i==0])}
 for(let i=0;i<(closed?N:N-1);i++){const A=rings[i],B=rings[(i+1)%N];
  for(let j=0;j<S;j++){const a=A[j%A.length],b=A[(j+1)%A.length],d=B[j%B.length],e=B[(j+1)%B.length];if(A.length>1)idx.push(a,b,e);if(B.length>1)idx.push(a,e,d)}}
 // flat ends, with their own points so the edge stays sharp
 for(const[ring,p,first]of caps){const m=vert(p),q=ring.map(i=>vert(pos.slice(i*3,i*3+3)));for(let j=0;j<S;j++)first?idx.push(m,q[(j+1)%S],q[j]):idx.push(m,q[j],q[(j+1)%S])}
 // what the shading of its own shadow needs: a rough solid of it
 const solid=[];const M=Math.max(2,Math.ceil(R/2));for(let i=0;i<M;i++){const a=i/M,b=(i+1)/M;solid.push(Cp(c(a),c(b),Math.min(...R2(a)),Math.min(...R2(b))))}
 return{pos,idx,solid}}
function merge(list){const pos=[],idx=[];for(const q of list){const n=pos.length/3;pos.push(...q.pos);idx.push(...q.idx.map(i=>i+n))}
 return{pos:new Float32Array(pos),idx,N:normals(pos,idx)}}
function normals(pos,idx){const N=new Float32Array(pos.length);for(let i=0;i<idx.length;i+=3){const[a,b,c]=[idx[i],idx[i+1],idx[i+2]],p=j=>[pos[j*3],pos[j*3+1],pos[j*3+2]],n=cross(sub(p(b),p(a)),sub(p(c),p(a)));for(const v of[a,b,c])for(let k=0;k<3;k++)N[v*3+k]+=n[k]}
 for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N}
// one part from many tubes. off: where its middle is. It is never thinned out afterwards
function G(list,color,o={},off=MID){list=[list].flat(3);return P(Xf(U(0,list.flatMap(q=>q.solid)),off),color,{...o,lk:1,geo:()=>{const m=merge(list);for(let i=0;i<m.pos.length;i+=3){m.pos[i]+=off[0];m.pos[i+1]+=off[1];m.pos[i+2]+=off[2]}return m}})}
// ---------- colours on one skin ----------
// layers: [f, colour], painted where f(x,y,z)<0, later ones over earlier ones. The triangles are cut along f=0
function paint(layers,off=MID){return r=>{
 const pos=Array.from(r.pos),N=Array.from(r.N);let tri=[];for(let i=0;i<r.idx.length;i+=3)tri.push([r.idx[i],r.idx[i+1],r.idx[i+2],null]);
 for(const[f,col]of layers){
  const F=i=>f(pos[i*3]-off[0],pos[i*3+1]-off[1],pos[i*3+2]-off[2]),v=[];for(let i=0;i<pos.length/3;i++)v[i]=F(i);
  // a corner that the line passes close by is pulled onto it, so there are no slivers
  const near=new Map();for(const q of tri)for(let e=0;e<3;e++){const a=q[e],b=q[(e+1)%3];if(v[a]*v[b]<0){const t=v[a]/(v[a]-v[b]);if(t<.22&&!(near.get(a)?.[0]<t))near.set(a,[t,b])}}
  const moved=new Map();for(const[a,[t,b]]of near)if(!near.has(b)){moved.set(a,[0,1,2].map(k=>pos[a*3+k]+(pos[b*3+k]-pos[a*3+k])*t))}
  for(const[a,p]of moved){pos.splice(a*3,3,...p);v[a]=0}
  const cache=new Map(),mid=(a,b)=>{const key=a<b?a+'_'+b:b+'_'+a;let m=cache.get(key);if(m!=null)return m;const t=v[a]/(v[a]-v[b]);m=pos.length/3;
   for(let k=0;k<3;k++)pos.push(pos[a*3+k]+(pos[b*3+k]-pos[a*3+k])*t);const n=unit([0,1,2].map(k=>N[a*3+k]+(N[b*3+k]-N[a*3+k])*t));N.push(...n);v[m]=0;cache.set(key,m);return m};
  const next=[];for(const q of tri){const ids=q.slice(0,3),c=q[3],neg=ids.some(i=>v[i]<0),pso=ids.some(i=>v[i]>0);
   if(!(neg&&pso)){const inside=neg||!pso&&f(...[0,1,2].map(k=>(pos[ids[0]*3+k]+pos[ids[1]*3+k]+pos[ids[2]*3+k])/3-off[k]))<0;next.push([...ids,inside?col:c]);continue}
   const inP=[],outP=[];for(let e=0;e<3;e++){const a=ids[e],b=ids[(e+1)%3];if(v[a]<=0)inP.push(a);if(v[a]>=0)outP.push(a);if(v[a]*v[b]<0){const m=mid(a,b);inP.push(m);outP.push(m)}}
   for(const[poly,k]of[[inP,col],[outP,c]])for(let i=1;i+1<poly.length;i++)next.push([poly[0],poly[i],poly[i+1],k])}
  tri=next}
 // one point for each colour that meets there, and the line stays as it is
 const key=new Map(),P_=[],N_=[],C=[],K=[],idx=[],cols=new Map();
 for(const q of tri)for(let e=0;e<3;e++){const i=q[e],c=q[3],k=i+'|'+c;let j=key.get(k);if(j==null){j=P_.length/3;key.set(k,j);P_.push(pos[i*3],pos[i*3+1],pos[i*3+2]);N_.push(N[i*3],N[i*3+1],N[i*3+2]);C.push(c);(cols.get(i)||cols.set(i,[]).get(i)).push(j)}idx.push(j)}
 for(const q of cols.values())if(q.length>1)for(const j of q)K[j]=1;
 return{pos:new Float32Array(P_),N:new Float32Array(N_),idx,C,K}}}
// a skin painted in layers: base colour first
const skin=(f,base,layers,o={},off=MID)=>{const cut=paint(layers,off);return P(Xf(f,off),base,{...o,cut:m=>{const q=cut(m);q.C=q.C.map(c=>c||base);return q}})};
// a second skin just over the first, only where f<0: hair roots, a scalp
const cap=(shell,f,col,o={},off=MID)=>{const cut=paint([[f,col]],off);return P(Xf(shell,off),col,{...o,nl:1,cut:m=>{const q=cut(m),idx=[];for(let i=0;i<q.idx.length;i+=3)if(q.C[q.idx[i]]==col)idx.push(q.idx[i],q.idx[i+1],q.idx[i+2]);q.idx=idx;q.C=q.C.map(()=>col);return q}})};
const near=(f,d=0)=>(x,y,z)=>f.d(x,y,z)-d;
// the nearest place on a sculpted form, and which way it faces there
const grad=(f,p,e=.004)=>unit([0,1,2].map(k=>{const a=[...p],b=[...p];a[k]+=e;b[k]-=e;return f.d(...a)-f.d(...b)}));
const onto=(f,p,lift=0)=>{for(let i=0;i<8;i++)p=add(p,grad(f,p),-(f.d(...p)-lift)*.8);return p};
// from the middle of the head outwards until the skin is left
const ray=(f,from,to,lift=0)=>{const n=unit(sub(to,from));let t=1.6;while(t>0&&f.d(...add(from,n,t))>lift)t-=.012;return add(from,n,t)};
// a line lying on the skin: scars, cracks, brows, stitches. w: half width at the fattest
function line(f,pts,w,o={}){const n=o.n||Math.max(6,pts.length*3),c=spline(pts),on=Array.from({length:n+1},(_,i)=>onto(f,c(i/n),o.lift??.004));
 const taper=o.taper||(t=>Math.max(0,Math.min(1,t*5,(1-t)*5))**.7);return tube(on,t=>[w*taper(t),w*(o.thick??.55)*taper(t)],{S:6,R:n,out:p=>grad(f,p)})}
// ---------- hair, teeth, claws ----------
// a lock of hair: bent, flat, pointed. It lies with its flat side away from the middle
const lock=(a,d,l,w,drop=.18,from=[0,.05,-.05])=>{const n=unit(d),m=add(a,n,l*.52),e=add(a,n,l);e[1]-=drop*l;m[1]-=drop*l*.22;
 return tube([a,m,e],t=>{const k=t<.25?.82+.72*t:Math.max(0,1-((t-.25)/.75)**1.5);return[w*k,w*.5*k]},{S:6,R:4,out:sub(a,from),cap:false})};
// a fang or a claw: thick at the root, hooked, a needle point
const fang=(a,b,c,w,o={})=>tube([a,b,c],t=>w*(1-t**(o.p||1.7)),{S:o.S||6,R:o.R||3,cap:!o.open});
// the row of teeth: t from -1 to 1, out to the corners of the mouth
const row=(t,w,z0,z1,y)=>{const a=t*1.38;return[Math.sin(a)*w,y+.1*t*t,z0+Math.cos(a)*(z1-z0)]};
const teeth=(n,w,z0,z1,y,dir,size,wide=.055)=>Array.from({length:n},(_,i)=>{const t=(i+.5)/n*2-1,p=row(t,w,z0,z1,y),l=size(Math.abs(t),i),k=.9+.2*r();
 return fang(p,[p[0]*1.025,p[1]+dir*l*.6,p[2]+.03],[p[0]*(.96+.05*r()),p[1]+dir*l*k,p[2]+.005],l>.3?wide*1.2:wide*(.75+.25*((i*3)%2)))});
const gum=(w,z0,z1,y,k)=>tube(Array.from({length:11},(_,i)=>row((i/5-1)*1.03,w,z0,z1,y)),t=>k*Math.min(1,.5+3*t,.5+3*(1-t)),{S:9,R:28,out:[0,1,0]});
const TEETH={r:.25,cl:.8,nl:1},CLAW={r:.22,cl:1};

// ---------- the Sawman ----------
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
 const dark=(x,y,z)=>Math.min(...two(s=>Math.hypot(x-s*.285,(y-.125)*1.45,(z-.84)*.6)))-.235;
 const L=[skin(face,HIDE,[[(x,y,z)=>Math.min(z-.22-.05*Math.cos(x*11),.62-y),FUR[1]],[(x,y,z)=>Math.max(Math.abs(x)-.12-(y-.1)*.2,Math.abs(y-.03)-.16,.9-z),'#55406e'],[dark,DARK],[near(U(0,nose),.012),MAW],[near(mouth,.022),MAW]],{r:.55,cs:.75}),
  G(gum(.375,.42,.94,-.215,.06),GUM,{r:.2,cl:1,nl:1}),
  G(teeth(13,.385,.42,.965,-.235,-1,(t,i)=>t>.3&&t<.48?.42:.135+.09*((i*7)%5)/4),TOOTH,TEETH),
  // the scar over one eye
  G([line(face,[[.17,.66,.72],[.27,.47,.9],[.35,.34,.99],[.33,.24,.99]],.028,{thick:.4,lift:.002}),line(face,[[.35,.01,.9],[.43,-.11,.82],[.45,-.22,.76]],.026,{thick:.4,lift:.002})],'#d98cac',{r:.5,nl:1})];
 // horns: one whole, one broken off. Ringed, and rooted in the skull
 const path=s=>[[.34,.52,.06],[.62,.85,-.02],[.95,1.04,.04],[1.18,1.31,.24],[1.13,1.62,.5]].map(q=>[q[0]*s,q[1],q[2]]);
 const ringed=t=>1+.09*Math.max(0,Math.cos(t*44))**3;
 L.push(G(tube(path(1),t=>.18*(1-t**1.45)*ringed(t),{S:12,R:28}),BONE,{r:.4,cl:.4}));
 const stub=spline(path(-1)),cut=.56,part=[0,.2,.4,.6,.8,1].map(t=>stub(t*cut)),end=part[5],dir=unit(sub(end,stub(cut-.03))),side=unit(cross(dir,[0,0,1])),up=cross(dir,side),R1=.18*(1-cut**1.45);
 L.push(G([tube(part,t=>.18*(1-(t*cut)**1.45)*ringed(t*cut),{S:12,R:16}),
  // what is left sticking up where it snapped
  [[1,0,.11],[-.5,.85,.07],[-.5,-.85,.15]].map(([a,b,l])=>{const p=add(add(end,side,a*R1*.55),up,b*R1*.55);return fang(add(p,dir,-.04),add(p,dir,l*.45),add(p,dir,l),R1*.5,{p:1.2,S:6,R:3})})],BONE,{r:.4,cl:.4}));
 L.push(G(tube([add(end,dir,-.02),add(end,dir,.012)],()=>R1*.72,{S:12,R:1}),'#a88a5c',{r:.7,nl:1}));
 // ragged ears, clear of the mane
 for(const s of[-1,1]){const ear=Su(.02,U(.06,Xf(El([0,0,0],[.35,.2,.085]),[s*1.0,.2,.0],[0,s*.3,s*.35]),Cp([s*1.14,.27,-.04],[s*1.45,.45,-.12],.105,.008)),Xf(El([0,0,0],[.27,.125,.07]),[s*1.0,.195,.085],[0,s*.3,s*.35]),Sp([s*1.22,s>0?.08:.47,-.03],.09));
  L.push(skin(ear,HIDE,[[near(Xf(El([0,0,0],[.26,.115,.12]),[s*1.0,.195,.08],[0,s*.3,s*.35])),'#5a2f5c']],{r:.6,cs:.7}))}
 // the mane: three layers from the face outwards and one down the back, in big locks
 const lay=[[],[],[]];
 const ring=(n,rx,ry,z,l,w,c,lift,turn=0)=>{for(let i=0;i<n;i++){const a=(i+turn+r()*.3)/n*6.283,x=Math.sin(a),y=Math.cos(a);if(Math.abs(x)<.34&&y<0&&z>0)continue;
  // room for the ears and the horns
  const ear=Math.abs(x)>.86&&y>-.1&&y<.5&&z>-.2,horn=y>.4&&y<.8&&Math.abs(x)>.55&&z>-.1;
  lay[(c+i)%3].push(lock([x*rx,.08+y*ry,z],[x,y*.8+(y>0?.2:-.25),lift],l*(ear||horn?.45:.85+r()*.35),w,.3))}};
 ring(15,.69,.59,.22,.44,.145,2,-.25);ring(14,.71,.61,-.04,.64,.19,0,-.55,.5);ring(12,.6,.54,-.34,.74,.22,1,-1);
 ring(9,.38,.36,-.58,.6,.22,2,-2,.5);
 for(const[x,y,z]of[[0,.16,-.7],[-.2,-.02,-.65],[.2,-.02,-.65],[0,-.2,-.6]])lay[x?0:1].push(lock([x,y,z],[x*.6,-.75,-.62],.62,.2,.2));
 lay.forEach((q,i)=>L.push(G(q,FUR[i],{r:.9})));
 // a wild crest down the forehead
 L.push(G([[0,.66,.44,.38],[-.17,.65,.4,.42],[.16,.68,.38,.45],[.02,.74,.18,.52],[-.24,.72,.08,.46],[.25,.72,.06,.44]].map(([x,y,z,l])=>lock([x,y,z],[x*1.5,1,-.55],l,.12,.12)),FUR[2],{r:.9}));
 return L}
function jaw(){seed=31;
 const bone=U(.12,two(s=>Tu(.08,[[s*.56,-.26,.04],[s*.5,-.5,.3],[s*.36,-.58,.66],[s*.1,-.62,.88]],[.1,.14,.125,.12])),El([0,-.62,.62],[.34,.1,.36]),El([0,-.68,.88],[.16,.11,.11]));
 const dip=El([0,-.42,.5],[.33,.17,.46]);
 const beard=[-.32,-.19,-.06,.07,.2,.33].map((x,i)=>lock([x,-.66,.72+.14*Math.cos(x*4)],[x*1.1,-1,.1],.36+.14*((i*3)%4)/3,.095,0,[0,-.4,.2]));
 return[skin(Su(.05,bone,dip),HIDE,[[near(dip,.028),MAW]],{r:.55,cs:.85}),
  G(gum(.35,.4,.88,-.495,.058),GUM,{r:.2,cl:1,nl:1}),
  G(teeth(11,.36,.4,.9,-.475,1,(t,i)=>t>.5&&t<.68?.34:.125+.085*((i*5)%4)/3),TOOTH,TEETH),
  G(tube([[0,-.5,.22],[0,-.44,.52],[.02,-.43,.82],[.04,-.47,.98],[.06,-.56,1.07]],t=>{const k=t<.75?.8+t*.4:1.1*Math.max(0,1-((t-.75)/.25)**2)**.5;return[.15*k,.062*k]},{S:12,R:16,out:[0,1,0]}),TONGUE,{r:.15,cl:1}),
  G(line(El([0,-.44,.62],[.17,.066,.5]),[[0,-.36,.35],[.02,-.36,.65],[.035,-.38,.92]],.018,{lift:.001}),'#9c2450',{r:.3,nl:1}),
  G(beard,FUR[1],{r:.9})]}
const eyes=()=>[-1,1].flatMap(s=>{const a=Math.cos(.5*s),b=Math.sin(.5*s),d=(x,y)=>{const u=x-s*.285,v=y-.135;return Math.hypot((u*a+v*b)/.165,(v*a-u*b)/.088)};
 return[skin(Xf(El([0,0,0],[.165,.088,.1]),[s*.285,.135,.83],[0,s*.3,s*.5]),'#ff5a12',[[(x,y)=>(d(x,y)-.8)*.1,'#ffc414'],[(x,y)=>(d(x,y)-.43)*.1,'#ffe96a']],{e:1,cs:.7,nl:1}),
  G(tube([[s*.277,.055,.915],[s*.277,.135,.937],[s*.277,.215,.915]],t=>[.022*Math.sin(Math.PI*t)**.6,.012*Math.sin(Math.PI*t)**.6],{S:8,R:8,out:[0,0,1]}),'#2a0210',{e:1,nl:1})]});
// ridges of hair down the back, standing out to all sides. Body space
function back(){seed=41;const L=[[],[],[]],from=[0,1.5,0];
 for(let i=0;i<5;i++)for(const s of[-1,0,1]){const k=(i+s+3)%3;L[k].push(lock([s*.24,1.82-i*.17,-.3-(s?0:.06)],[s*.55,.25-i*.09,-.75-(s?0:.2)],(s?.42:.54)-i*.025+r()*.06,.14,.12,from))}
 for(const s of[-1,1])for(let i=0;i<3;i++)L[i].push(lock([s*(.38+i*.03),1.72-i*.03,.08-i*.17],[s,.25-i*.05,-.35],.42,.13,.25,from));
 return L.map((q,i)=>G(q,FUR[i],{r:.9},Z))}
// ---------- the Stalker: a long pale face with holes for eyes, a grin from side to side, and two dead branches on top
const SKIN='#d6cfc4',SHADE='#8d8794',HOLE='#0a0610',NAIL='#1c1410',TWIG='#54463f',HAIR0='#1a151f',NEEDLE='#f4ecd8';
function stalkHead(){seed=11;
 const skull=U(.18,El([0,.16,-.04],[.52,.62,.54]),El([0,-.14,.2],[.36,.62,.46]),two(s=>Cp([s*.34,.06,.42],[s*.2,-.3,.6],.1,.06)),Tu(.06,[[-.3,.34,.52],[0,.3,.66],[.3,.34,.52]],.07));
 const sock=two(s=>Xf(El([0,0,0],[.155,.19,.24]),[s*.19,.15,.68],[0,s*.25,s*.28]));
 const grin=Tu(.06,[[-.37,-.14,.5],[-.24,-.33,.66],[0,-.4,.74],[.24,-.33,.66],[.37,-.14,.5]],[.035,.085,.1,.085,.035]);
 const nose=two(s=>El([s*.045,-.08,.68],[.025,.07,.08]));
 const face=Su(.04,skull,sock,grin,nose);
 const lip=t=>{const x=t*.34,k=1-t*t;return[x,-.16-.205*k,.5+.235*k]};
 const ring=(x,y,z)=>Math.min(...two(s=>Math.hypot(x-s*.19,(y-.14)*.9,(z-.68)*.45)))-.212;
 const L=[skin(face,SKIN,[[(x,y,z)=>Math.min(.52+.04*Math.cos(x*19)-y,z-.08),SHADE],[ring,'#4a4252'],[near(U(0,sock),.022),HOLE],[near(U(0,nose),.014),HOLE],[near(grin,.02),'#4a0c1e']],{r:.6,cs:.75}),
  // thin lips drawn back from long needles
  G(tube(Array.from({length:11},(_,i)=>onto(face,lip(i/5-1),.006)),t=>.022*Math.min(1,.4+4*t,.4+4*(1-t)),{S:8,R:30}),'#7a1a34',{r:.2,cl:1,nl:1}),
  G(Array.from({length:15},(_,i)=>{const p=lip((i+.5)/7.5-1),l=.075+.065*((i*5)%4)/3+.02*r();return fang([p[0],p[1],p[2]+.004],[p[0],p[1]-l*.55,p[2]+.03],[p[0]*.98,p[1]-l,p[2]+.015],.023,{p:1.3,S:6,R:3})}),NEEDLE,TEETH),
  // cracks run down from the holes and from the top
  G([two(s=>[line(face,[[s*.2,-.03,.68],[s*.27,-.11,.63],[s*.23,-.18,.65],[s*.29,-.27,.56]],.012,{n:18,taper:t=>1-t*t})]),
   line(face,[[.02,.72,.3],[.11,.57,.47],[.04,.46,.56],[.11,.34,.64]],.014,{n:18}),line(face,[[.11,.57,.47],[.2,.52,.46],[.24,.44,.54]],.009,{n:10,taper:t=>1-t*t})],'#6a5a66',{r:.8,nl:1})];
 // two dead branches. Every twig grows out of the inside of the one before
 const limb=(p,w)=>tube(p,t=>w[0]+(w[1]-w[0])*t,{S:8,R:p.length*3});
 for(const s of[-1,1]){const m=p=>p.map(q=>[q[0]*s,q[1],q[2]]);
  L.push(G([limb(m([[.2,.56,0],[.44,.88,-.04],[.5,1.14,.05],[.68,1.34,.02]]),[.082,.004]),limb(m([[.45,.9,-.04],[.71,.99,.01],[.87,1.19,.1]]),[.05,.003]),limb(m([[.5,1.13,.045],[.38,1.3,.15],[.41,1.48,.2]]),[.036,.003]),limb(m([[.7,.985,.01],[.9,.93,-.03]]),[.027,.003])],TWIG,{r:.9}))}
 // thin wet hair: it lies on the skull and then hangs, in lank hanks of their own widths and lengths, strays over them
 const C0=[0,.1,0],strand=(a,y1,w,len,lift=.016,sway=0)=>{const x=Math.sin(a),z=Math.cos(a),k=sway+(r()-.5)*.14,top=ray(face,C0,[x*.2,1,z*.2],lift),mid=ray(face,C0,[x+z*k*.4,.85,z-x*k*.4],lift+.006),low=ray(face,C0,[x,y1,z],lift+.012),end=[low[0]*1.07+z*k,low[1]-len,low[2]*1.03-x*k];
  return tube([top,mid,low,end],t=>{const q=Math.min(1,.3+t*3)*Math.max(0,1-t**2.6);return[w*q,w*.22*q]},{S:6,R:9,out:p=>sub(p,C0),cap:false})};
 const hank=[[],[],[]];
 for(const[a,y,w,l,c,lift]of[[.74,.3,.035,.25,0,.016],[1.0,.06,.07,.62,1,.018],[1.36,.22,.045,.3,0,.03],[1.75,-.04,.095,.8,0,.016],[2.22,.18,.06,.4,1,.032],[2.62,-.06,.12,.6,0,.018],[3.05,.2,.075,.25,1,.034],[3.5,-.1,.13,.85,0,.02],[3.98,.12,.065,.5,1,.032],[4.4,-.02,.1,.6,0,.017],[4.92,.2,.045,.36,0,.03],[5.25,.04,.075,.78,1,.018],[5.55,.3,.032,.3,0,.016]])hank[c].push(strand(a,y,w,l+r()*.1,lift));
 for(const[a,y,l,sw]of[[.9,.2,.4,.2],[2.4,-.05,.9,-.25],[2.95,.0,.65,.3],[3.75,.15,.7,-.2],[4.15,-.1,.35,.25],[5.4,.1,.5,-.22]])hank[2].push(strand(a,y,.018,l,.046,sw));
 L.push(G(hank[0],HAIR0,{r:.5}),G(hank[1],'#2c2436',{r:.5}),G(hank[2],'#3d3448',{r:.5}));
 return L}
function stalkJaw(){seed=13;
 const chin=U(.1,two(s=>Tu(.05,[[s*.34,-.18,.16],[s*.26,-.44,.44],[s*.1,-.6,.66]],[.085,.08,.07])),El([0,-.66,.68],[.17,.12,.14])),dip=El([0,-.36,.52],[.22,.17,.3]);
 const bone=Su(.04,chin,dip),lip=t=>{const x=t*.31,k=1-t*t;return[x,-.27-.225*k,.48+.25*k]};
 return[skin(bone,SKIN,[[near(dip,.024),'#4a0c1e']],{r:.6,cs:.8}),
  G(tube(Array.from({length:11},(_,i)=>onto(bone,lip(i/5-1),.006)),t=>.024*Math.min(1,.4+4*t,.4+4*(1-t)),{S:8,R:28}),'#7a1a34',{r:.2,cl:1,nl:1}),
  G(Array.from({length:12},(_,i)=>{const p=lip((i+.5)/6-1),l=.065+.06*((i*3)%4)/3+.02*r();return fang([p[0],p[1],p[2]+.004],[p[0],p[1]+l*.55,p[2]+.03],[p[0]*.98,p[1]+l,p[2]+.015],.022,{p:1.3,S:6,R:3})}),NEEDLE,TEETH)]}
const stalkEyes=()=>[P(at(U(0,two(s=>Sp([s*.17,.15,.64],.045)))),'#f2fbff',{e:1,nl:1,cs:.7}),P(at(U(0,two(s=>Sp([s*.167,.147,.681],.013)))),'#10131c',{e:1,nl:1,cs:.6})];
// ribs and a knobbly spine, sticking out of the back. Body space
const stalkBack=()=>{const bone=[],rib=[];
 for(let i=0;i<7;i++){const y=1.86-i*.13,z=-.36-.05*Math.sin(i*.6);bone.push(tube([[0,y,z],[0,y+.02,z-.16],[0,y+.1,z-.3+i*.016]],t=>.058*(1-t**1.4),{S:8,R:6,out:[1,0,0],cap:false}))}
 for(const s of[-1,1])for(let i=0;i<4;i++)rib.push(tube([[s*.05,1.79-i*.14,-.4],[s*(.31-i*.02),1.78-i*.15,-.32],[s*(.45-i*.035),1.68-i*.15,-.14],[s*(.46-i*.04),1.6-i*.15,.04]],t=>.043*(1-t**2.5),{S:8,R:10,cap:false}));
 return[P(U(.05,Array.from({length:7},(_,i)=>Sp([0,1.86-i*.13,-.4-.05*Math.sin(i*.6)],.082-i*.004))),'#c4bbae',{r:.5,cs:.8}),G(bone,'#c4bbae',{r:.5},Z),G(rib,'#a89f95',{r:.5},Z)]};
// hands hang from where the wrist is, and point down. Long fingers with knuckles, and nails like thorns
const stalkHand=()=>{const fingers=[],nails=[];
 [-.15,-.05,.05,.15].forEach((x,i)=>{const a=[x*.62,-.13,0],b=[x*1.25,-.37+(i%2)*.04,.035],c=[x*1.55,-.66+(i%3)*.04,.07];
  fingers.push(tube([a,b,c],t=>.036-.016*t+.012*Math.max(0,1-Math.abs(t-.5)*9),{S:8,R:14}));
  nails.push(fang(add(c,[0,.015,0]),[x*1.62,c[1]-.18,.115],[x*1.45,c[1]-.28,.215],.027,{p:1.5,R:6}))});
 fingers.push(tube([[.07,-.07,.03],[.24,-.2,.1],[.25,-.37,.15]],t=>.04-.018*t+.01*Math.max(0,1-Math.abs(t-.5)*9),{S:8,R:10}));
 nails.push(fang([.25,-.36,.15],[.24,-.47,.19],[.2,-.53,.26],.025,{R:5}));
 return[P(U(.06,El([0,-.09,0],[.12,.12,.068]),Cp([0,.05,0],[0,-.08,0],.066)),SKIN,{r:.6,cs:.8}),G(fingers,'#b4adb2',{r:.5},Z),G(nails,NAIL,{r:.2,cl:1},Z)]};
// the blades it has grown over the backs of its hands: flat, hooked, black, with a pale edge. Hand space
const stalkClaws=()=>{const dark=[],edge=[],horn=[];
 [-1.5,-.5,.5,1.5].forEach((k,i)=>{const len=i==1||i==2?1:.86,x=k*.062,p=[[x,-.13,-.088],[x*1.5,-.4*len,-.2],[x*1.8,-.75*len,-.19],[x*1.9,-.98*len,-.07],[x*1.86,-1.13*len,.12]];
  const w=t=>.043*Math.min(1,.6+2*t)*Math.max(0,1-t**2.4);
  dark.push(tube(p,t=>[w(t),w(t)*.36],{S:8,R:18,out:[1,0,0]}));
  edge.push(tube(p.map((q,j)=>[q[0],q[1],q[2]+[.03,.036,.03,.014,0][j]]),t=>[w(t)*.34,w(t)*.22],{S:6,R:16,out:[1,0,0],cap:false}));
  // one barb on the back of each, hooked upwards
  horn.push(fang([x*1.6,-.55*len,-.22],[x*1.65,-.56*len,-.285],[x*1.7,-.48*len,-.31],.022,{p:1.1,S:6,R:4}))});
 const band=tube(Array.from({length:10},(_,i)=>{const q=i/10*6.283;return[Math.cos(q)*.122,-.105,Math.sin(q)*.088]}),()=>[.014,.034],{S:8,R:30,closed:true,out:p=>[p[0],0,p[2]]});
 return[G([dark,horn],'#1d1624',{r:.22,m:.7,cl:.9},Z),G(edge,'#a99cbc',{r:.2,m:.8,nl:1},Z),G(band,'#3a2a34',{r:.7},Z),
  P(U(.02,Bx([0,-.12,-.095],[.115,.055,.026],.02)),'#2a2134',{r:.3,m:.7,cs:.7}),P(U(0,[-.07,0,.07].map(x=>Sp([x,-.105,-.124],.018))),'#c3cbe0',{r:.25,m:.8,cs:.5,nl:1})]};
// ---------- the Howler: no eyes, only stitches. Bat ears, a wrinkled leaf of a nose and a mouth that never ends
const HAIR='#7a4636',DEEP='#3d2019',RUFF='#57302a',PINK='#d0707e',FANG='#fff1c9';
function howlHead(){seed=17;
 const skull=U(.18,El([0,.1,-.04],[.7,.62,.64]),two(s=>El([s*.44,-.1,.34],[.28,.24,.3])),El([0,-.06,.62],[.36,.24,.3]),Tu(.1,[[-.46,.3,.46],[0,.42,.6],[.46,.3,.46]],[.08,.14,.08]));
 const mouth=U(.08,El([0,-.44,.66],[.42,.24,.5])),nose=two(s=>Xf(El([0,0,0],[.055,.09,.14]),[s*.095,-.04,.93],[.3,s*.3,s*.5]));
 // the leaf: a pointed flap standing on the nose
 const leaf=U(.07,El([0,-.04,.86],[.2,.14,.12]),two(s=>Cp([s*.15,-.09,.9],[s*.05,.05,.95],.05,.045)),Cp([0,0,.93],[0,.22,.9],.075,.012));
 const face=Su(.03,U(.04,skull,leaf),mouth,nose,two(s=>Tu(.02,[[s*.13,.2,.8],[s*.48,.25,.56]],.028)));
 const L=[skin(face,HAIR,[[(x,y,z)=>Math.min(z-.18-.05*Math.cos(y*17),.5+.035*Math.cos(x*15)-y),DEEP],[near(leaf,.016),'#b87670'],[near(U(0,nose),.014),'#3a1018'],[near(mouth,.022),MAW]],{r:.8,cs:.75}),
  // folds across the leaf
  G([line(face,[[-.13,-.1,.98],[0,-.125,1.02],[.13,-.1,.98]],.016),line(face,[[0,.01,1.0],[0,.16,.96]],.016)],'#8a4c4e',{r:.8,nl:1})];
 const row=t=>[Math.sin(t*1.3)*.34,-.235+.08*t*t,.62+Math.cos(t*1.3)*.3];
 L.push(G(tube(Array.from({length:11},(_,i)=>row((i/5-1)*1.03)),t=>.056*Math.min(1,.5+3*t,.5+3*(1-t)),{S:9,R:28,out:[0,1,0]}),GUM,{r:.2,cl:1,nl:1}),
  G(Array.from({length:11},(_,i)=>{const t=(i+.5)/5.5-1,p=row(t),big=i==2||i==8,l=big?.4:.1+.04*(i%2);return fang(p,[p[0]*1.05,p[1]-l*.62,p[2]+.055],[p[0],p[1]-l,p[2]+.02],big?.075:.048,{R:big?6:3,S:big?8:6})}),FANG,TEETH));
 // great bat ears, dished, with ribs in them
 for(const s of[-1,1]){const R0=[-.1,s*-.35,s*-.62],C1=[s*.77,.68,-.02],e=Xf(El([0,0,0],[.33,.62,.115]),C1,R0),dish=Xf(El([0,0,0],[.255,.52,.085]),[s*.755,.69,.105],R0),E=Su(.025,e,dish);
  const inner=near(Xf(El([0,0,0],[.25,.515,.22]),[s*.755,.69,.1],R0));
  L.push(skin(E,HAIR,[[inner,PINK]],{r:.6,cs:.75}));
  const M=new T.Euler(...R0,'XYZ'),q=(x,y)=>{const v=new T.Vector3(x,y,.02).applyEuler(M);return[s*.755+v.x,.69+v.y,.105+v.z]};
  L.push(G([[[0,-.4],[.01*s,0],[0,.4]],[[0,-.24],[s*.09,-.02],[s*.16,.18]],[[0,-.08],[-s*.09,.12],[-s*.15,.28]]].map(p=>line(E,p.map(([x,y])=>q(x,y)),.017,{n:12,lift:0,taper:t=>1-t*t*.9})),'#a84a62',{r:.6,nl:1}))}
 // tufts round the face and down the back of the head
 const ring=[[],[]];for(let i=0;i<18;i++){const a=(i+.5)/18*6.283,x=Math.sin(a),y=Math.cos(a);if(y<-.62||Math.abs(x)>.5&&y>.3)continue;ring[i%2].push(lock([x*.63,.07+y*.55,.04],[x,y*.8,-.65],.36+.13*r(),.14,.3))}
 for(let i=0;i<5;i++){const y=.62-i*.17,z=-.52-.14*Math.sin((i+.4)/4.6*3.14);ring[i%2].push(lock([0,y,z],[0,-.55,-1],.44-i*.02,.13,.2));if(i<4)for(const s of[-1,1])ring[(i+1)%2].push(lock([s*.28,y-.06,z+.05],[s*.5,-.7,-.8],.42,.15,.2))}
 ring.forEach((q,i)=>L.push(G(q,i?DEEP:RUFF,{r:.9})));
 return L}
function howlJaw(){seed=19;
 const bone=U(.12,two(s=>Tu(.08,[[s*.54,-.26,.08],[s*.46,-.56,.36],[s*.22,-.72,.72]],[.11,.14,.12])),El([0,-.74,.66],[.3,.13,.3])),dip=El([0,-.5,.56],[.34,.2,.46]);
 const row=t=>[Math.sin(t*1.3)*.31,-.605+.1*t*t,.6+Math.cos(t*1.3)*.28];
 return[skin(Su(.05,bone,dip),HAIR,[[near(dip,.028),MAW]],{r:.8,cs:.85}),
  G(tube(Array.from({length:11},(_,i)=>row((i/5-1)*1.03)),t=>.05*Math.min(1,.5+3*t,.5+3*(1-t)),{S:9,R:28,out:[0,1,0]}),GUM,{r:.2,cl:1,nl:1}),
  G(Array.from({length:9},(_,i)=>{const t=(i+.5)/4.5-1,p=row(t),big=i==1||i==7,l=big?.33:.095+.04*(i%2);return fang(p,[p[0]*1.04,p[1]+l*.62,p[2]+.05],[p[0],p[1]+l,p[2]+.02],big?.07:.047,{R:big?6:3,S:big?8:6})}),FANG,TEETH),
  G(tube([[0,-.62,.22],[0,-.57,.58],[.04,-.6,.86],[.09,-.72,1.02],[.13,-.9,1.04]],t=>{const k=t<.5?.85+t*.4:1.05*Math.max(0,1-((t-.5)/.5)**1.6);return[.14*k,.06*k]},{S:12,R:20,out:[0,1,.2]}),TONGUE,{r:.15,cl:1}),
  G([-.24,-.08,.08,.24].map((x,i)=>lock([x,-.8,.66-Math.abs(x)*.2],[x,-1,.1],.3+.08*(i%2)+r()*.05,.095,0,[0,-.5,.2])),DEEP,{r:.9})]}
// where eyes were: lids sewn shut. And the red deep in the throat, which shines
function howlEyes(){
 const skull=U(.18,El([0,.1,-.04],[.7,.62,.64]),two(s=>El([s*.44,-.1,.34],[.28,.24,.3])),El([0,-.06,.62],[.36,.24,.3]),Tu(.1,[[-.46,.3,.46],[0,.42,.6],[.46,.3,.46]],[.08,.14,.08]));
 const y=x=>.205+(Math.abs(x)-.17)*.12,seam=[],stitch=[];
 for(const s of[-1,1]){seam.push(line(skull,[.11,.22,.33,.47].map(x=>[s*x,y(x),.9-x*.62]),.032,{n:14,lift:.012}));
  for(let i=0;i<4;i++){const x=.16+i*.085,z=.9-x*.62;for(const k of[-1,1])stitch.push(line(skull,[[s*(x-k*.03),y(x)-.07,z],[s*x,y(x),z+.02],[s*(x+k*.03),y(x)+.07,z-.01]],.014,{n:8,lift:k>0?.026:.022,thick:.9}))}}
 return[G(seam,'#c58a80',{r:.7,nl:1}),G(stitch,'#150c14',{r:.5,nl:1}),P(at(El([0,-.37,.24],[.11,.06,.05])),'#d0202c',{e:1,nl:1})]}
const howlBack=()=>{seed=23;const tuft=[[],[]];
 for(const[k,y,z,l,n]of[[0,1.9,-.26,.54,5],[1,1.68,-.36,.5,5],[2,1.46,-.37,.4,3]])for(let i=0;i<n;i++){const t=n>1?i/(n-1)*2-1:0;tuft[(k+i)%2].push(lock([t*.4,y-t*t*.1,z+t*t*.14],[t*.75,.45-k*.33,-1],l*(.85+r()*.3),.15,.15,[0,1.5,0]))}
 // an iron collar with a chain that tore off
 const ring=(c,a,b,R,w,o={})=>tube(Array.from({length:10},(_,i)=>{const q=i/10*6.283;return add(add(c,a,Math.cos(q)*R),b,Math.sin(q)*R*(o.k||1))}),()=>o.flat?[w*.6,w]:w,{S:o.S||8,R:o.R||20,closed:true,out:o.out||cross(a,b)});
 const collar=[ring([0,1.78,.04],[1,0,0],unit([0,-.12,1]),.4,.055,{R:40,S:10})],spikes=[],links=[];
 for(let i=0;i<7;i++){const q=(i/6-.5)*2.6,x=Math.sin(q),z=Math.cos(q),p=[x*.44,1.78-z*.048,.04+z*.4];if(Math.abs(x)<.2)continue;spikes.push(fang(p,add(p,[x,0,z],.07),add(p,[x,0,z],.15),.042,{p:1.1}))}
 for(let i=0;i<4;i++)links.push(ring([.1+i*.012,1.67-i*.105,.455+i*.006],i%2?unit([.4,0,-1]):[1,0,0],[0,1,0],.04,.019,{k:1.7,S:6,R:14}));
 return[G(tuft[0],RUFF,{r:.9},Z),G(tuft[1],DEEP,{r:.9},Z),G(collar,'#6b7088',{r:.3,m:.8},Z),G([spikes,links],'#a4abc0',{r:.3,m:.8},Z)]};
const howlHand=()=>{const claws=[-.14,0,.14].map(x=>fang([x,-.33,.05],[x*1.35,-.58,.08],[x*1.3,-.69,.27],.056,{p:1.6,R:9,S:8}));
 claws.push(fang([.17,-.14,.04],[.27,-.24,.1],[.25,-.32,.21],.042,{R:6}));
 return[P(U(.07,El([0,-.13,0],[.22,.18,.13]),Cp([0,.06,0],[0,-.12,0],.11),[-.14,0,.14].map(x=>Tu(.02,[[x*.6,-.15,.02],[x,-.27,.05],[x,-.36,.055]],[.085,.07,.06])),Cp([.1,-.07,.03],[.19,-.16,.05],.07,.05)),HAIR,{r:.8,cs:.75}),
  G(claws,FANG,CLAW,Z),
  P(U(.03,El([0,-.14,.12],[.11,.095,.04]),[-.14,0,.14].map(x=>El([x,-.32,.105],[.045,.052,.03]))),PINK,{r:.4,cl:.5,cs:.75,nl:1})]};
// ---------- the Puppeteer: a doll's face of china with a crack in it, button eyes, and a mouth cut like a ventriloquist's
const CHINA='#f1e6da',ROUGE='#d8415f',YARN='#5a2a72',YARN2='#3d1a52',TIMBER='#a8704a',CLOTH='#7a1f44',GOLD='#e8b64a',INKY='#3a2433';
const slot=()=>Bx([0,-.47,.6],[.2,.25,.4],.03);
const box=(c,h,k,col,o,off=MID)=>P(Xf(Bx(c,h,k),off),col,{...o,cs:.5});
function dollHead(){seed=29;
 const skull=U(.14,El([0,.12,0],[.66,.64,.6]),El([0,-.16,.16],[.5,.42,.48]),two(s=>Sp([s*.3,-.12,.44],.19)));
 const face=Su(.02,skull,slot(),two(s=>Xf(El([0,0,0],[.16,.17,.14]),[s*.25,.11,.68],[0,s*.3,0])));
 const rouge=(x,y,z)=>Math.min(...two(s=>Math.hypot(x-s*.375,y+.105,(z-.5)*.35)))-.12;
 // the scalp the yarn grows from: over the top, low at the back, and a clean line over the brow
 const scalp=(x,y,z)=>Math.max(z-.44+Math.max(0,y-.4)*.1,.46*Math.max(0,Math.min(1,(z+.1)/.4))-.12*(1-Math.max(0,Math.min(1,(z+.1)/.4)))-y+.025*Math.cos(x*20+z*17));
 const L=[cap(Of(face,.011),scalp,YARN2,{r:.95,cs:.9}),
  skin(face,CHINA,[[rouge,ROUGE],[near(slot(),.018),MAW]],{r:.15,cl:1,cs:.7}),
  // inside the mouth nothing shines
  cap(Of(face,.007),near(slot(),.012),MAW,{r:.95,cs:.7}),
  G(tube([[0,.04,.58],[0,-.01,.76],[0,-.065,.865]],t=>.078-.042*t,{S:12,R:10}),'#e8a9a0',{r:.2,cl:1},MID),
  P(at(Sp([0,-.066,.866],.037)),'#e8a9a0',{r:.2,cl:1,cs:.6,nl:1}),
  G(tube([[-.205,-.232,.62],[-.09,-.18,.7],[0,-.205,.715],[.09,-.18,.7],[.205,-.232,.62]],t=>.046*Math.sin(Math.PI*(t*.94+.03))**.6,{S:10,R:24,out:[0,0,1]}),ROUGE,{r:.1,cl:1}),
  G(two(s=>line(face,[[s*.09,.34,.64],[s*.26,.44,.58],[s*.43,.33,.47]],.028,{n:14})),INKY,{r:.6,nl:1}),
  ...[...Array(6)].map((_,i)=>box([-.1+i*.04,-.25,.665],[.017,.033,.022],.008,FANG,{r:.25,cl:.8,nl:1})),
  // the crack, and the pieces that run off it
  G([line(face,[[-.19,.72,.3],[-.28,.57,.47],[-.17,.45,.57],[-.3,.31,.57],[-.44,.17,.49],[-.4,.02,.55],[-.45,-.05,.5]],.017,{n:36,lift:.002}),
   line(face,[[-.17,.45,.57],[-.07,.4,.6],[-.05,.33,.62]],.01,{n:10,lift:.002,taper:t=>1-t*.9}),line(face,[[-.44,.17,.49],[-.52,.2,.39],[-.57,.16,.28]],.01,{n:10,lift:.002,taper:t=>1-t*.9})],INKY,{r:.6,nl:1})];
 // the sockets the buttons are sewn into
 L.push(G(two(s=>{const n=unit([s*.3,0,1]),a=unit(cross([0,1,0],n));return tube(Array.from({length:12},(_,i)=>{const q=i/12*6.283;return add(add([s*.25,.11,.7],a,Math.cos(q)*.172),[0,1,0],Math.sin(q)*.172)}),()=>.032,{S:7,R:24,closed:true,out:n})}),'#2a1a2c',{r:.5}));
 // yarn: fat woollen strands from the crown, each its own length, a knot at the end
 const yarn=[[],[]],knots=[[],[]],C0=[0,.08,0];
 const strand=(a,h1,lift,c)=>{const x=Math.sin(a),z=Math.cos(a),w=(r()-.5)*.28,at_=(a2,h,l)=>ray(face,C0,[Math.sin(a2)*Math.cos(h),.08+Math.sin(h),Math.cos(a2)*Math.cos(h)],l);
  const p=[at_(a,1.45,lift*.4),at_(a+w*.5,(1.45+h1)*.62,lift+.012),at_(a-w*.3,h1+.25,lift+.02),at_(a+w,h1,lift+.03)];
  yarn[c].push(tube(p,()=>.031,{S:5,R:6,out:[x,0,z]}));knots[c].push(Sp(p[3],.043))};
 for(let i=0;i<30;i++){const a=(i+.5)/30*6.283+(r()-.5)*.07,front=Math.cos(a)>.45,side=Math.cos(a)>0;strand(a,front?.72+.1*Math.cos(i*2.4):side?.22+.25*r():-.12+.3*r(),.012+.02*(i%2),i%2)}
 for(let i=0;i<14;i++){const a=(i+.5)/14*6.283;strand(a,Math.cos(a)>.4?.92:.48+.2*r(),.06,(i+1)%2)}
 yarn.forEach((q,i)=>L.push(G(q,i?YARN:'#48205f',{r:.9}),P(at(U(0,knots[i])),i?YARN:'#48205f',{r:.9,cs:.9})));
 // a little hat, askew, sitting down in the yarn
 const hat=(f,c,o={})=>P(at(Xf(f,[.22,.78,-.02],[-.14,0,-.3])),c,{r:.5,cl:.4,cs:.65,...o});
 L.push(hat(U(.025,Cy([0,0,0],[0,.06,0],.29,.022),Cy([0,.04,0],[0,.42,0],.17,.035,.2)),'#231529'),hat(Su(.008,Cy([0,.08,0],[0,.17,0],.2,.015,.207),Cy([0,0,0],[0,.3,0],.14,.01)),ROUGE));
 return L}
function dollJaw(){const chin=In(.02,El([0,-.28,.2],[.46,.34,.5]),Bx([0,-.47,.6],[.185,.17,.4],.03));
 return[skin(chin,CHINA,[[(x,y,z)=>-.318-y,MAW]],{r:.15,cl:1,cs:.75}),
  G(tube([[-.15,-.322,.665],[-.07,-.328,.69],[0,-.33,.695],[.07,-.328,.69],[.15,-.322,.665]],t=>.038*Math.sin(Math.PI*(t*.9+.05))**.6,{S:10,R:20}),ROUGE,{r:.1,cl:1}),
  ...[...Array(5)].map((_,i)=>box([-.08+i*.04,-.302,.633],[.017,.026,.022],.008,FANG,{r:.25,cl:.8,nl:1})),
  // the dark behind the mouth comes down with the jaw, so nothing shows through
  P(at(Bx([0,-.29,.4],[.17,.18,.03],.02)),MAW,{r:.95,nl:1,cs:.8})]}
const dollEyes=()=>{const xf=s=>[[s*.25,.11,.63],[0,s*.3,0]];
 return[P(at(U(0,two(s=>Xf(Su(.012,Cy([0,0,0],[0,0,.075],.145,.028),To([0,0,.092],[0,0,1],.085,.022)),...xf(s))))),'#17101f',{r:.15,cl:1,cs:.7}),
  P(at(U(0,two(s=>[0,1,2,3].map(i=>Xf(Sp([(i%2?1:-1)*.045,(i>1?1:-1)*.045,.074],.025),...xf(s)))).flat())),'#ff5ab0',{e:1,nl:1,cs:.6}),
  P(at(U(0,two(s=>[1,-1].map(k=>Xf(Cp([-.045,-.045*k,.09],[.045,.045*k,.09],.011),...xf(s)))).flat())),GOLD,{e:1,nl:1,cs:.6})]};
// a ruff round the neck, and the cross its own strings hang from, sticking up behind. Body space
function dollBack(){
 // the ruff: one band of cloth pleated round the neck
 const N=16,M=N*6,pos=[],idx=[],solid=[];
 for(let i=0;i<M;i++){const a=i/M*6.283,w=Math.cos(a*N),x=Math.sin(a),z=Math.cos(a),ring=(R,y,d)=>pos.push(x*R,y+d,z*R);
  const y=1.69,lift=w*.052,out=.61+w*.018;ring(.3,y+.03,lift*.2);ring(out,y,lift);ring(out+.012,y-.018,lift);ring(out,y-.036,lift);ring(.3,y-.04,lift*.2)}
 for(let i=0;i<M;i++){const a=i*5,b=(i+1)%M*5;for(let j=0;j<4;j++)idx.push(a+j,a+j+1,b+j+1,a+j,b+j+1,b+j)}
 solid.push(Cy([0,1.655,0],[0,1.69,0],.55,.015));
 const strings=[two(s=>tube([[s*.58,2.9,-.52],[s*.61,2.3,-.3],[s*.62,1.75,-.08]],()=>.011,{S:5,R:8,out:[1,0,0]})),[-1,1].map(k=>tube([[0,2.88,-.52+k*.34],[k*.2,2.72,-.06+k*.12]],()=>.011,{S:5,R:2,out:[1,0,0]}))];
 return[G({pos,idx,solid},'#efe2d2',{r:.6},Z),
  P(U(.015,Bx([0,2.92,-.52],[.64,.052,.068],.025),Bx([0,2.9,-.52],[.068,.052,.37],.025),Cp([0,1.6,-.4],[0,2.9,-.52],.048)),TIMBER,{r:.5,cl:.3,cs:.8}),
  G(strings,'#e8ded0',{r:.6,nl:1},Z),
  P(U(0,two(s=>Sp([s*.62,1.75,-.08],.045))),GOLD,{r:.3,m:.6})]}
const dollHand=()=>{const digits=[],knobs=[];
 [-.105,-.035,.035,.105].forEach((x,i)=>{const a=[x,-.18,0],b=[x*1.2,-.31,.03],c=[x*1.25,-.47+(i%3)*.02,.09];
  digits.push(Cp(a,[x*1.16,-.285,.024],.032),Cp([x*1.22,-.34,.036],c,.029,.022));knobs.push(Sp(b,.033))});
 return[P(U(.05,El([0,-.09,0],[.135,.12,.082])),'#efe2d2',{r:.6,cs:.8}),P(To([0,.02,0],[0,1,0],.09,.035),CLOTH,{r:.7}),
 P(U(0,digits,Cp([.11,-.08,.03],[.215,-.2,.09],.032,.027)),TIMBER,{r:.4,cl:.5,cs:.8}),P(U(0,knobs),'#6a4430',{r:.4,cl:.5}),
 P(U(0,Cp([-.1,-.47,.09],[-.16,-.98,.1],.009),Cp([.1,-.47,.09],[.15,-.86,.08],.009)),'#e8ded0',{r:.6,nl:1,cs:.6}),
 P(U(.02,Sp([-.16,-1.02,.1],.058),Bx([.15,-.9,.08],[.072,.017,.017],.008),Bx([.15,-.9,.08],[.017,.072,.017],.008)),GOLD,{r:.3,m:.6,cs:.7})]};
// the one it sends: a little wooden doll, feet on the floor
const puppet=()=>[skin(El([0,1.02,0],[.27,.27,.25]),CHINA,[[(x,y,z)=>Math.min(...two(s=>Math.hypot(x-s*.17,y-.95,(z-.2)*.4)))-.05,ROUGE]],{r:.2,cl:1,cs:.8},Z),
 P(U(0,two(s=>El([s*.1,1.07,.228],[.075,.075,.05]))),'#17101f',{r:.15,cl:1,cs:.7}),P(U(0,two(s=>Sp([s*.1,1.07,.282],.022))),'#ff5ab0',{e:1,nl:1,cs:.6}),
 P(U(.01,Tu(.01,[[-.12,.93,.22],[0,.895,.238],[.12,.93,.22]],.017),Tu(.02,[[0,1.03,.24],[0,.99,.3]],[.035,.022])),ROUGE,{r:.2,cs:.7}),
 // a cap that sits on the head, its point flopped back, and a bell on the end
 P(U(.04,In(.01,El([0,1.04,-.005],[.29,.29,.27]),Pl([0,-1,.45],-1.16)),Tu(.04,[[0,1.24,-.02],[.04,1.46,-.06],[.14,1.55,-.12],[.22,1.5,-.16]],[.17,.085,.045,.022])),CLOTH,{r:.7,cs:.8}),
 P(Sp([.235,1.475,-.17],.055),GOLD,{r:.3,m:.6,cs:.8}),
 P(U(.05,Cp([0,.72,0],[0,.5,0],.17,.14)),CLOTH,{r:.7}),P(U(0,[.72,.6].map(y=>Sp([0,y,.165],.032))),GOLD,{r:.3,m:.6,cs:.7}),
 P(U(0,two(s=>[Cp([s*.18,.74,0],[s*.38,.6,.06],.05),Cp([s*.38,.6,.06],[s*.46,.42,.18],.044),Cp([s*.09,.46,0],[s*.15,.26,.06],.06),Cp([s*.15,.26,.06],[s*.15,.07,0],.05)]).flat()),TIMBER,{r:.4,cl:.4}),
 P(U(0,two(s=>[Sp([s*.38,.6,.06],.062),Sp([s*.47,.4,.2],.07),Sp([s*.15,.26,.06],.068),El([s*.16,.06,.07],[.09,.06,.14])]).flat()),'#6a4430',{r:.4,cl:.4}),
 G([two(s=>tube([[s*.47,.44,.2],[s*.36,1.9,0]],()=>.008,{S:5,R:2,out:[1,0,0]})),tube([[0,1.25,-.22],[0,1.9,0]],()=>.008,{S:5,R:2,out:[1,0,0]})],'#e8ded0',{r:.6,nl:1},Z),
 P(Bx([0,1.9,0],[.39,.024,.036],.012),'#e8ded0',{r:.6,cs:.7})];
// ---------- bodies of their own ----------
// On the bones of a monke, so every move works: [shoulder, elbow, where the fist is] and [hip, knee, ankle]. Body space
const ARM=s=>[[s*.4,1.36,-.02],[s*.85,1.01,-.04],[s*.98,.84,.16]],LEG=s=>[[s*.2,.76,0],[s*.33,.46,.11],[s*.36,.22,.03]];
const mixP=(a,b,t)=>add(a,sub(b,a),t);
const bones=()=>boneList(BN,JOINTS);
// which bone every point goes with. tag 'wing' is a skin between arm and flank: by how far out it is
const weigh=tail=>r=>{const W=weighBody({arms:two(s=>Tu(0,ARM(s),.17)),legs:two(s=>Tu(0,[...LEG(s),[s*.36,.08,.22]],.14)),torso:U(.1,El([0,1.2,-.02],[.42,.38,.32]),El([0,.86,0],[.36,.28,.3])),head:Sp([0,2.14,.06],.56),tail:tail?Tu(.05,tail,.12):Sp([0,-9,-9],.1)})(r);
 for(let i=0;i<r.T0.length;i++)if(r.T0[i]=='wing'){const x=r.P0[i*3],y=r.P0[i*3+1],s=x>0?'L':'R',a=sstep(.3,.9,Math.abs(x)),c=sstep(.86,1.16,y),w=[['arm'+s,a*255],['chest',(1-a)*c*255],['hips',(1-a)*(1-c)*255]].map(([n,v])=>[BN.indexOf(n),Math.round(v)]);
  w[0][1]+=255-w.reduce((t,q)=>t+q[1],0);for(let j=0;j<4;j++){W.si[i*4+j]=w[j]?.[0]||0;W.sw[i*4+j]=w[j]?.[1]||0}}
 return W};
const body=tail=>({bones:bones(),weigh:weigh(tail)});
// a fist with its claws, for the one who holds a saw
const fist=(s,col,nail)=>{const c=[s*.99,.83,.16],k=[-.105,0,.105];
 return[P(U(.05,El(c,[.17,.17,.18]),k.map(d=>Cp(add(c,[s*.06,.03,d]),add(c,[s*.1,-.1,d+.03]),.075,.062)),Tu(.03,[add(c,[-s*.08,0,.1]),add(c,[-s*.1,-.1,.17]),add(c,[0,-.14,.17])],[.08,.065,.052])),col,{r:.6,cs:.75,tag:'glove'}),
  G([...k.map(d=>fang(add(c,[s*.1,-.11,d+.03]),add(c,[s*.09,-.2,d+.05]),add(c,[s*.03,-.24,d+.06]),.035,{S:6,R:3}))],nail,{r:.3,cl:.8,tag:'glove'},Z)]};

// ---- Sawman: a butcher. A hump of shoulders, arms like hams, an apron and great boots
function sawBody(){seed=47;
 const torso=U(.15,El([0,1.3,-.05],[.55,.34,.36]),El([0,1.02,.01],[.41,.32,.32]),El([0,.82,0],[.37,.22,.28]),two(s=>U(.1,Cp([s*.1,1.5,-.12],[s*.46,1.4,-.05],.21,.19),El([s*.23,1.28,.17],[.24,.18,.17]))));
 const neck=Cp([0,1.42,-.02],[0,1.78,.04],.25,.22);
 const arms=two(s=>{const[a,e,h]=ARM(s);return U(.09,Sp(add(a,[s*.06,.01,0]),.25),Tu(.06,[a,mixP(a,e,.5),e],[.2,.215,.165]),Tu(.06,[e,mixP(e,h,.45),mixP(e,h,.85)],[.175,.215,.135]))});
 const legs=U(0,two(s=>Tu(.08,LEG(s),[.2,.165,.135])));
 const hide=U(.07,torso,neck,arms),front=Of(torso,.03);
 const apron=In(.012,U(.04,Of(torso,.038),two(s=>Of(Tu(.08,LEG(s).slice(0,2),[.2,.165]),.06)),Bx([0,.66,.2],[.24,.24,.07],.04)),Bx([0,.9,.5],[.33,.44,.46],.03));
 const stain=(x,y,z)=>Math.min(Math.hypot((x-.13)*1.2,y-.93)-.12,Math.hypot(x+.17,y-1.1)-.06,Math.hypot((x-.06)*1.6,(y-.72)*.7)-.085,Math.hypot(x+.1,y-.62)-.035)+.022*Math.sin(x*41+y*23)*Math.sin(y*37);
 const strap=s=>line(front,[[s*.25,1.3,.3],[s*.33,1.52,.08],[s*.3,1.55,-.18],[s*.16,1.24,-.36],[-s*.08,.94,-.32]],.048,{n:30,lift:.016,thick:.35,taper:()=>1});
 return[skin(hide,HIDE,[[(x,y,z)=>Math.hypot(x,(y-1.22)*1.4)-.2-z*0+(z>0?0:9),'#8a7aa3']],{r:.65,cs:.95},Z),
  P(In(.02,U(.06,Of(legs,.012),El([0,.8,0],[.41,.22,.32])),Pl([0,1,0],.93)),'#2c2138',{r:.85,tag:'vest'}),
  skin(apron,'#8a4428',[[stain,'#4e0a16']],{r:.5,tag:'vest',cs:.75},Z),
  P(In(.012,Of(torso,.062),Bx([0,.86,0],[.9,.045,.9],.02)),'#1c131c',{r:.6,tag:'vest',cs:.8}),
  P(Bx([0,.86,.415],[.085,.065,.022],.012),'#aab0c4',{r:.3,m:.8,tag:'vest',cs:.6}),
  G([strap(1),strap(-1)],'#1c131c',{r:.6,tag:'vest'},Z),
  // old wounds, sewn badly
  G([line(hide,[[.5,1.46,.12],[.66,1.3,.14],[.74,1.12,.1]],.014),[.3,.55,.8].map(t=>{const p=[.5+t*.25,1.45-t*.34,.14];return line(hide,[add(p,[-.05,-.04,.02]),p,add(p,[.05,.045,0])],.011,{n:6})})],'#d98cac',{r:.6,nl:1},Z),
  ...two(s=>fist(s,HIDE,'#1c1230')).flat(),
  ...two(s=>P(U(.07,Cy([s*.36,.12,0],[s*.35,.34,.02],.165,.035,.18),El([s*.37,.15,.15],[.185,.13,.27])),'#33222c',{r:.5,cl:.3,tag:'shoe'})),
  ...two(s=>P(In(.02,U(.07,El([s*.37,.15,.15],[.205,.15,.29]),Cy([s*.36,.0,0],[s*.36,.2,0],.18,.02)),Bx([s*.37,.035,.1],[.4,.045,.5],.012)),'#120c16',{r:.9,tag:'shoe',cs:.9})),
  ...two(s=>P(In(.015,El([s*.37,.15,.15],[.197,.142,.282]),Pl([0,0,-1],-.3)),'#9298ac',{r:.3,m:.8,tag:'shoe',cs:.8}))]}
// ---- Stalker: starved. A cage of ribs on a stalk of a waist, knots for joints, rags from the hips
const PALE='#aaa2a8';
function stalkBody(){seed=53;
 const chest=U(.1,El([0,1.3,-.02],[.34,.27,.23]),two(s=>Cp([s*.08,1.48,-.04],[s*.42,1.4,-.03],.1,.075))),hips=U(.07,El([0,.82,-.02],[.2,.13,.16]),two(s=>Cp([s*.06,.84,0],[s*.27,.93,.07],.08,.035)));
 const trunk=U(.09,chest,Tu(.04,[[0,1.16,-.05],[0,1.0,-.07],[0,.84,-.03]],[.12,.085,.12]),hips,Cp([0,1.44,-.03],[0,1.78,.04],.1,.095));
 const arms=two(s=>{const[a,e,h]=ARM(s);return U(.035,Sp(a,.12),Tu(.03,[a,mixP(a,e,.5),e],[.085,.062,.08]),Sp(e,.108),Tu(.03,[e,mixP(e,h,.6)],[.085,.06]))});
 const legs=two(s=>{const[h,k,f]=LEG(s);return U(.035,Tu(.03,[h,mixP(h,k,.5),k],[.115,.072,.085]),Sp(k,.118),Tu(.03,[k,mixP(k,f,.5),f],[.082,.055,.07]),Sp(f,.085))});
 const flesh=U(.06,trunk,arms,legs);
 const toes=two(s=>[-1,0,1].map(i=>{const a=[s*.36,.14,.04],b=[s*.36+i*.1,.075,.27],c=[s*.36+i*.17,.05,.44];return tube([a,b,c],t=>.055*(1-t*.45),{S:7,R:5})}));
 const nails=two(s=>[-1,0,1].map(i=>fang([s*.36+i*.17,.05,.43],[s*.36+i*.195,.06,.54],[s*.36+i*.2,.005,.6],.033,{R:4})));
 const ribs=two(s=>[0,1,2,3].map(i=>{const y=1.42-i*.095;return line(flesh,[[s*.045,y-.035,.25],[s*.17,y,.23],[s*.28,y+.02,.13],[s*.34,y+.01,-.02]],.027-i*.002,{n:14,lift:.006,thick:.8,taper:t=>1-t*t*.75})}));
 // rags, in strips of their own length
 const rags=[[],[]];for(let i=0;i<13;i++){const a=(i+.3*r())/13*6.283,x=Math.sin(a),z=Math.cos(a),l=.28+.2*r()+(z<0?.12:0),w=.085+.025*r();rags[i%2].push(tube([[x*.2,.9,z*.16],[x*.29,.72,z*.24],[x*(.31+r()*.04),.9-l,z*.27]],t=>[w*(t<.7?1:Math.max(0,1-((t-.7)/.3))),.012],{S:6,R:7,out:[x,0,z]}))}
 return[skin(flesh,PALE,[[(x,y,z)=>Math.hypot(x*.9,(y-1.06)*1.3)-.17+(z>-.2?0:9),'#5c5266'],[(x,y,z)=>.16-y,'#5c5266']],{r:.65,cs:.9},Z),
  G(ribs,'#ded6ca',{r:.55,nl:1},Z),
  ...two(s=>P(U(.05,Cp([s*.36,.24,.02],[s*.36,.13,.07],.078,.095)),'#5c5266',{r:.65,tag:'shoe'})),
  G(toes,'#8b8290',{r:.6,tag:'shoe'},Z),G(nails,NAIL,{r:.2,cl:1,tag:'shoe'},Z),
  P(In(.02,Of(hips,.035),Bx([0,.86,0],[.6,.085,.6],.02)),'#231c2c',{r:.9,tag:'vest',cs:.8}),
  G(rags[0],'#3a3044',{r:.9,tag:'robe'},Z),G(rags[1],'#261f30',{r:.9,tag:'robe'},Z)]}
// ---- Howler: a bat on its hind legs. A barrel of a chest, wings of skin from the arms to the flanks, short bowed legs
const HAND=.9;
function howlBody(){seed=59;
 const chest=U(.16,El([0,1.3,-.09],[.48,.37,.38]),two(s=>Sp([s*.3,1.42,-.14],.21))),trunk=U(.14,chest,El([0,.96,-.01],[.3,.28,.25]),El([0,.8,0],[.28,.2,.23]),Cp([0,1.45,-.04],[0,1.78,.04],.25,.22));
 const arms=two(s=>{const[a,e,h]=ARM(s);return U(.07,Tu(.05,[a,mixP(a,e,.5),e],[.165,.115,.125]),Tu(.05,[e,mixP(e,h,.7)],[.14,.11]))});
 const legs=two(s=>{const[h,k,f]=LEG(s);return U(.08,Tu(.06,[h,add(k,[s*.06,.02,.04]),f],[.18,.11,.085]))});
 const fur=U(.08,trunk,arms,legs);
 const ruff=[[],[]];
 for(const[y,R,n,l,w]of[[1.5,.34,13,.34,.12],[1.34,.4,11,.3,.12]])for(let i=0;i<n;i++){const a=(i+(y<1.4?.5:0))/n*6.283,x=Math.sin(a),z=Math.cos(a);if(z<-.4)continue;const root=ray(fur,[0,y,-.06],[x*R*2,y+.02,-.06+z*R*2],-.03);ruff[y<1.4?1:0].push(lock(root,[x*.55,-.75,z*.55],l*(.85+.3*r()),w,.15,[0,y,-.06]))}
 const wings=[],struts=[];
 for(const s of[-1,1]){const[a,e,h]=ARM(s),top=spline([add(a,[-s*.06,-.04,-.1]),add(e,[0,-.03,-.06]),add(h,[s*.04,.02,-.14])]),low=spline([[s*.27,.74,-.16],[s*.72,.52,-.2],[s*1.24,.34,-.1]]),N=18,M=7,pos=[],idx=[],solid=[];
  const at_=(u,v)=>{const p=mixP(top(u),low(u),v);p[1]+=v*v*.12*Math.abs(Math.sin(u*3*Math.PI));p[2]-=.07*Math.sin(v*3.14);return p};
  for(const side of[1,-1]){const n0=pos.length/3;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++)pos.push(...add(at_(i/N,j/M),[0,0,side*.011]));
   for(let i=0;i<N;i++)for(let j=0;j<M;j++){const p=n0+i*(M+1)+j,q=p+M+1,f=(side>0)==(s>0);idx.push(...(f?[p,p+1,q+1,p,q+1,q]:[p,q+1,p+1,p,q,q+1]))}}
  solid.push(Cp(at_(.5,.5),at_(.55,.5),.01));wings.push({pos,idx,solid});
  for(const u of[.333,.667,1])struts.push(tube([0,.33,.66,1].map(v=>add(at_(u*.997,v),[0,0,0])),t=>.032*(1-t*.75),{S:6,R:7}));
  struts.push(tube([0,.25,.5,.75,1].map(u=>at_(u,1)),()=>.014,{S:5,R:18}))}
 const toes=two(s=>[-1,0,1].map(i=>fang([s*.36+i*.085,.085,.2],[s*.36+i*.14,.11,.36],[s*.36+i*.15,.005,.43],.052,{R:5})));
 return[skin(fur,HAIR,[[(x,y,z)=>Math.hypot(x*1.1,(y-1.06)*.8)-.23+(z>0?0:9),'#a8705c'],[(x,y,z)=>.24-y,DEEP]],{r:.85,cs:.9},Z),
  G(ruff[0],RUFF,{r:.9},Z),G(ruff[1],DEEP,{r:.9},Z),
  G(wings,'#7c3048',{r:.6,tag:'wing'},Z),G(struts,'#2a1512',{r:.7,tag:'wing'},Z),
  ...two(s=>P(U(.07,El([s*.36,.11,.1],[.16,.1,.19]),Cp([s*.36,.23,.03],[s*.36,.12,.08],.09,.1)),DEEP,{r:.8,tag:'shoe'})),
  G(toes,FANG,{r:.25,cl:.8,tag:'shoe'},Z),
  G(lock([0,.82,-.22],[0,-.25,-1],.46,.13,.3,[0,1.1,0]),DEEP,{r:.9},Z)]}
// ---- Puppeteer: a showman's coat with two long tails, legs of jointed wood, shoes that curl up
const COAT='#8a2350',BREECH='#33213f';
function dollBody(){seed=61;
 const trunk=U(.1,El([0,1.32,-.02],[.34,.25,.24]),El([0,1.08,0],[.24,.24,.2]),El([0,.86,0],[.27,.17,.22]),two(s=>Sp([s*.37,1.4,-.03],.18)),Cp([0,1.46,-.02],[0,1.76,.03],.13,.12));
 const coat=In(.02,trunk,Pl([0,1,0],1.6));
 const arms=two(s=>{const[a,e,h]=ARM(s);return U(.04,Tu(.04,[a,mixP(a,e,.5),e],[.125,.085,.1]),Tu(.03,[e,mixP(e,h,.55)],[.1,.125]))});
 const shirt=(x,y,z)=>z<.06?9:Math.max(Math.abs(x)-.03-(y-1.0)*.3,y-1.52,.98-y);
 const lapel=s=>line(coat,[[s*.07,.98,.24],[s*.14,1.2,.27],[s*.22,1.4,.22],[s*.17,1.52,.14]],.052,{n:16,lift:.014,thick:.35,taper:t=>Math.min(1,.3+t*1.6,(1-t)*4)});
 const tails=two(s=>tube([[s*.13,.92,-.17],[s*.2,.72,-.3],[s*.33,.48,-.36],[s*.52,.3,-.34]],t=>[.15*(1-t**2.2),.022],{S:10,R:12,out:[0,.2,-1]}));
 const flaps=two(s=>tube([[s*.22,.92,.06],[s*.31,.72,.03],[s*.43,.58,-.06]],t=>[.11*(1-t**2),.018],{S:8,R:8,out:[s,0,.25]}));
 const wood=[],balls=[];
 for(const s of[-1,1]){const[h,k,f]=LEG(s);wood.push(Cp(mixP(h,k,.18),mixP(h,k,.82),.095,.07),Cp(mixP(k,f,.18),mixP(k,f,.86),.072,.05));balls.push(Sp(k,.085),Sp(f,.066))}
 const shoes=two(s=>tube([[s*.36,.13,-.08],[s*.36,.11,.14],[s*.37,.1,.34],[s*.39,.15,.5],[s*.4,.27,.52],[s*.4,.31,.45]],t=>{const k=t<.35?.105+t*.08:.133*Math.max(0,1-((t-.35)/.65)**1.4)+.012;return[k,k*.8]},{S:10,R:18,out:[0,1,0]}));
 return[skin(U(.05,coat,arms),COAT,[[shirt,'#efe2d2']],{r:.55,cs:.9,tag:'vest'},Z),
  G([lapel(1),lapel(-1)],'#3a1030',{r:.4,cl:.5,tag:'vest'},Z),
  P(U(0,[1.08,1.22,1.36].flatMap(y=>two(s=>Sp([s*.085,y,ray(trunk,[s*.085,y,0],[s*.085,y,1])[2]+.012],.036)))),GOLD,{r:.3,m:.6,tag:'vest',cs:.6,nl:1}),
  P(In(.012,Of(trunk,.02),Bx([0,.93,0],[.6,.045,.6],.015)),GOLD,{r:.3,m:.6,tag:'vest',cs:.8}),
  P(In(.015,U(.04,El([0,.82,0],[.285,.18,.235]),two(s=>Tu(.04,LEG(s).slice(0,2),[.125,.1]))),Pl([0,-1,0],-.58)),BREECH,{r:.8,tag:'vest'}),
  G(tails,COAT,{r:.55,tag:'robe'},Z),G(flaps,'#5e1638',{r:.55,tag:'robe'},Z),
  P(U(.005,wood),TIMBER,{r:.4,cl:.5,cs:.85}),P(U(0,balls),'#5a3826',{r:.4,cl:.5,cs:.85}),
  ...two(s=>P(To(mixP(ARM(s)[1],ARM(s)[2],.55),unit(sub(ARM(s)[2],ARM(s)[1])),.105,.035),'#efe2d2',{r:.7,cs:.8,tag:'vest'})),
  G(shoes,'#1d141f',{r:.25,cl:.8,tag:'shoe'},Z)]}
// its own forearm and fist, for when it is me who holds the saw: the parts of a monke's arm, in hide, with claws
const sawArm=s=>()=>[...armParts(s,HIDE,HIDE).filter(p=>p.o.tag!='hand'||p.c==HIDE).map(p=>({...p,c:HIDE,o:{r:.65,tag:p.o.tag}})),
 P(U(0,To([0,0,-.42],[0,0,1],.2,.06),To([0,0,-.56],[0,0,1],.22,.045)),'#1c131c',{r:.6,tag:'fore'}),
 ...[-.215,0,.215].map(x=>G(fang([x*1.05,.02,.66],[x*1.07,0,.75],[x*1.08,-.08,.79],.055,{R:5,S:7}),'#1c1230',{r:.3,cl:.8,tag:'finger'},Z))];
// ---------- the Sawman's saw: old, rusty, hooked teeth. Same places as the chainsaw of tools/guns_e.js, so hands, chain and
// rattle are the same. In the hand, barrel along +z
const SY=.04,SR=.19,SZ=1.66,PITCH=Math.PI*SR/4,RUST='#8c4a24',GRIME='#43251c',IRON='#8b8f9e',BLOOD='#6e0c16';
const blot=(x,y,z)=>Math.sin(x*11+z*6+2*Math.sin(y*13))*Math.sin(y*12-z*5+1.7*Math.sin(x*9+z*14))+.45*Math.sin(z*19+y*15+x*7);
function saw(){
 const motor=U(.05,Bx([0,.08,-.13],[.25,.26,.37],.055),Bx([0,-.08,.18],[.22,.17,.26],.045),Bx([0,.32,-.14],[.19,.1,.27],.05),Cy([-.28,.06,-.16],[.28,.06,-.16],.17,.03));
 const cut=Su(.008,motor,two(s=>[0,1,2,3].map(i=>Bx([s*.25,-.05+i*.065,.2],[.045,.014,.13],.008))).flat(),[0,1,2].map(i=>Bx([0,.41,-.3+i*.13],[.15,.035,.022],.008)));
 const bar=(rad,h)=>In(.006,Cp([0,SY,.2],[0,SY,SZ],rad),Bx([0,SY,1],[h,1,1.2],.01));
 const gore=(x,y,z)=>Math.min(Math.hypot((z-1.46)*.7,(y-.08))-.115,Math.hypot((z-1.12)*.6,y+.05)-.06,Math.hypot(z-.9,(y-.1)*1.8)-.05)+.018*Math.sin(z*43)*Math.sin(y*61);
 const hose=(p,w,col,o)=>P(Tu(.05,p,w),col,o);
 return[skin(cut,RUST,[[(x,y,z)=>blot(x,y,z)+.55,GRIME],[(x,y,z)=>.85-blot(y,z,x),'#b8682c'],[(x,y,z)=>Math.hypot(x,(y+.05)*1.3,(z-.42)*1.2)-.2+.03*Math.sin(x*50+y*37),BLOOD]],{r:.6,m:.35,cs:.9},Z),
  skin(bar(SR-.035,.036),IRON,[[(x,y,z)=>blot(x*2,y*2,z)+.62,'#7a5140'],[gore,BLOOD]],{r:.25,m:.8,cs:.7},Z),
  skin(Su(.006,bar(SR,.05),bar(SR-.048,.2)),'#33303e',[[gore,BLOOD]],{r:.35,m:.6,cs:.7},Z),
  P(U(0,two(s=>[.5,.72,1.62].map(z=>Cy([s*.028,SY,z],[s*.056,SY,z],.035,.008))).flat()),'#3a3644',{r:.3,m:.7,cs:.55,nl:1}),
  // teeth of the bumper that it leans into the wood, or whatever, with
  G(two(s=>[.22,.04,-.14].map(y=>fang([s*.14,y,.4],[s*.15,y+.01,.52],[s*.15,y-.075,.57],.048,{R:5,p:1.2}))),'#c6cad8',{r:.25,m:.8},Z),
  // the starter, its cord, the cap and a crooked exhaust
  P(Su(.008,Cy([.24,.06,-.16],[.32,.06,-.16],.16,.025),ring(8,a=>Bx([.32,.06+Math.cos(a)*.1,-.16+Math.sin(a)*.1],[.03,.018,.018],.006))),'#4b4756',{r:.45,m:.6,cs:.75}),
  P(Cy([.3,.06,-.16],[.35,.06,-.16],.055,.012),'#1a141c',{r:.9,cs:.7}),
  P(Su(.006,U(.03,Tu(.02,[[-.2,-.02,.02],[-.34,-.02,.02],[-.36,.14,-.06],[-.36,.22,-.14]],.062),Cy([-.36,.2,-.125],[-.36,.27,-.18],.078,.012)),Cp([-.36,.24,-.155],[-.36,.34,-.235],.04)),'#5c5866',{r:.35,m:.7,cs:.75}),
  P(U(.015,Cy([0,.4,-.02],[0,.462,-.02],.065,.012),To([0,.41,-.02],[0,1,0],.07,.016)),'#b9902e',{r:.3,m:.6,cs:.7}),
  // handles, wrapped in old tape
  hose([[0,.2,-.4],[0,.26,-.62],[0,.17,-.86],[0,-.02,-.93],[0,-.14,-.84],[0,-.1,-.5],[0,-.06,-.36]],[.08,.075,.08,.085,.07,.06,.07],'#1f1a20',{r:.85}),
  hose([[-.24,-.02,.1],[-.34,.3,.12],[-.24,.52,.13],[.2,.54,.13],[.35,.36,.11],[.32,.0,.08],[.22,-.1,.06]],.05,'#262028',{r:.7,m:.3}),
  P(Di(Cp([-.13,.537,.13],[.15,.54,.13],.07),(x)=>.006*Math.sin(x*110),.015),'#b9a276',{r:.9,cs:.6}),
  P(Xf(Bx([0,0,0],[.21,.09,.022],.015),[0,.53,.34],[.35,0,0]),'#2a242c',{r:.8,cs:.8})]}
// one cutter: a link, and a hook that leans forward
const link=(z,y,up)=>{const q=(a,b)=>[0,y+up*b,z+a];return[tube([q(-.062,.004),q(0,.012),q(.062,.004)],()=>[.046,.02],{S:6,R:2,out:[0,up,0]}),
 fang(q(-.04,.012),q(-.03,.1),q(.085,.135),[.044],{S:6,R:5,p:2.2})]};
const chain=list=>[G(list,'#dde0ea',{r:.18,m:.85,cl:.8},Z)];
const sawTop=()=>chain(Array.from({length:7},(_,i)=>link(SZ-(i+1)*PITCH,SY+SR-.012,1)));
// under the bar they run back: upside down and the other way round
const spun=(list,f)=>list.map(q=>({pos:q.pos.flatMap((v,i)=>i%3?[]:f(q.pos.slice(i,i+3))),idx:q.idx,solid:q.solid.map(s=>Xf(s,...f.solid))}));
const sawLow=()=>{const f=p=>[p[0],2*SY-p[1],2*SZ-7*PITCH-p[2]];f.solid=[[0,2*SY,2*SZ-7*PITCH],[Math.PI,0,0]];return chain(Array.from({length:7},(_,i)=>spun(link(SZ-(i+1)*PITCH,SY+SR-.012,1),f)))};
const sawNose=()=>chain([0,1,2,3].map(j=>{const a=j*Math.PI/4,c=Math.cos(a),s=Math.sin(a),f=p=>[p[0],SY+p[1]*c-p[2]*s,SZ+p[1]*s+p[2]*c];f.solid=[[0,SY,SZ],[a,0,0]];return spun(link(0,SR-.012,1),f)}));
// the exhaust lid, that rattles
const sawLeaf=()=>[P(U(.01,Cy([0,.47,-.02],[0,.5,-.02],.095,.008),Bx([0,.485,-.13],[.025,.012,.04],.006),Sp([0,.52,-.02],.028)),'#6e3a22',{r:.5,m:.5,cs:.6})];
return{beast_head:[head,.022,9000],beast_jaw:[jaw,.022,3600],beast_eyes:[eyes,.014,900],beast_back:[back,.03,1600],
 beast_body:[sawBody,.027,5600,body()],beast_stalk_body:[stalkBody,.021,5200,body()],beast_howl_body:[howlBody,.026,5600,body()],beast_doll_body:[dollBody,.022,5400,body()],
 beast_armL:[sawArm(1),.026,2400,{bones:boneList(ARMN,ARMJ),weigh:weighArm,cull:.04}],beast_armR:[sawArm(-1),.026,2400,{bones:boneList(ARMN,ARMJ),weigh:weighArm,cull:.04}],
 beast_saw:[saw,.02,10000],beast_saw_top:[sawTop,.02,700],beast_saw_low:[sawLow,.02,700],beast_saw_nose:[sawNose,.02,400],beast_saw_leaf:[sawLeaf,.014,300],
 beast_stalk_head:[stalkHead,.022,9000],beast_stalk_jaw:[stalkJaw,.018,2600],beast_stalk_eyes:[stalkEyes,.01,500],beast_stalk_back:[stalkBack,.022,2600],beast_stalk_hand:[stalkHand,.016,2400],beast_stalk_claws:[stalkClaws,.012,3000],
 beast_howl_head:[howlHead,.024,9000],beast_howl_jaw:[howlJaw,.02,3200],beast_howl_eyes:[howlEyes,.012,1200],beast_howl_back:[howlBack,.024,3400],beast_howl_hand:[howlHand,.018,2000],
 beast_doll_head:[dollHead,.022,10000],beast_doll_jaw:[dollJaw,.018,1800],beast_doll_eyes:[dollEyes,.01,1400],beast_doll_back:[dollBack,.02,3200],beast_doll_hand:[dollHand,.014,2400],
 beast_puppet:[puppet,.018,4600]}})();
