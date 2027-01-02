// node export.js            bake keys that are missing from ../src/assets.data.js and merge them in
// node export.js toast m0_  bake these keys again (a trailing _ or * matches a prefix)
// node export.js --drop k   remove keys
// node export.js --repack   write the files again without baking
// node export.js --pack a    the same for one weapon pack: bakes tools/guns_a.js into src/guns/a.data.js and js/data/guns/*.bin,
//                           one file for each weapon. Keys, --drop and --repack work as above, after the letter
// node export.js thing_shop_   the things of tools/things/shop.js: bakes them into src/things/shop.data.js and js/data/thing_shop.*.bin.
//                           thing_shop_turret bakes only that one. Groups never touch each other's files
// Needs three and meshoptimizer in tools/node_modules. Writes src/assets.data.js (the list) and js/data/*.bin (the meshes)
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{fork}=require('child_process'),{shots,boxOf,apart}=require('./ragged.js');
process.chdir(__dirname);
const ARGS=process.argv.slice(2),WORK=ARGS[0]=='--worker'&&ARGS.shift(),LETTER=ARGS[0]=='--pack'?ARGS.splice(0,2)[1]:'',GROUP=/^thing_([a-z0-9]+)_/.exec(ARGS[0]||'')?.[1]||'';
const FILE=path.resolve(LETTER?'../src/guns/'+LETTER+'.data.js':'../src/assets.data.js'),DIR=path.resolve('../js/data'),FIELDS=['p','N','c','m','i','si','sw'];

// the sculpting code is written for a browser page, but only needs three.js maths
function forge(extra='',give=''){
 const src=f=>fs.readFileSync(f,'utf8'),first=['a.js','b.js','c.js'],zombies=()=>first.concat(fs.readdirSync('zombies').filter(f=>/\.js$/.test(f)&&!first.includes(f)).sort()).map(f=>src('zombies/'+f)).join('\n'),scene=src('scene.js').split('const renderer=')[0];
 if(LETTER){extra+='\n'+src('guns_'+LETTER+'.js');give+=',PACK:typeof PACK=="object"&&PACK'}
 // in a box of its own, so names in it may be anything
 if(GROUP){extra+='\nconst THINGS_=(()=>{'+src('things/'+GROUP+'.js')+'\nreturn THINGS})();';give+=',THINGS_'}
 const code=src('toon.js')+'\n'+scene.replace('function boom(',()=>src('forge.js')+'\n'+src('parts.js')+'\n'+src('bodies.js')+'\n'+src('wear.js')+'\n'+src('props.js')+'\n'+src('beast.js')+'\n'+src('zombie.js')+'\n'+zombies()+'\n'+src('jobs.js')+'\n'+extra+'\nfunction boom(');
 return new Function('THREE','window','document',code+'\nreturn{JOBS,bake,ANCHOR,GRIPS'+give+'}')(require('three'),{},{});
}

// the corners that stay may move and take new colours to fit the shape they stand for, or eyes and teeth come out ragged
function simplify(S,r,tris){
 const P=Float32Array.from(r.P0),n=P.length/3,extra=r.W?r.W.groups:[],step=7+extra.length,at=new Float32Array(n*step);
 for(let i=0;i<n;i++){
  at.set([r.N0[i*3],r.N0[i*3+1],r.N0[i*3+2],r.C0[i*3],r.C0[i*3+1],r.C0[i*3+2],r.M0[i*4+3]],i*step);
  extra.forEach((g,j)=>at[i*step+7+j]=g[i]);
 }
 const q=r.W?1:.5,I=new Uint32Array(r.I0),[k]=S.simplifyWithUpdate(I,P,3,at,step,[.1,.1,.1,q,q,q,.2,...extra.map(()=>.25)],new Uint8Array(r.K0),Math.min(Math.round(tris)*3,I.length),1,[]);
 return fitted(P,at,step,r,I.slice(0,k));
}
// a corner that moved takes no colour its loose piece never had, or thin pieces get green and blue fringes
function fitted(P,at,step,r,I){
 const N0=Float32Array.from(r.N0),C0=Float32Array.from(r.C0),up=new Int32Array(P.length/3).map((_,i)=>i),find=i=>{while(up[i]!=i)i=up[i]=up[up[i]];return i},span=new Map();
 for(let i=0;i<r.I0.length;i+=3){const a=find(r.I0[i]);up[find(r.I0[i+1])]=a;up[find(r.I0[i+2])]=a}
 for(const i of r.I0){const k=find(i);let q=span.get(k);if(!q)span.set(k,q=[1,1,1,0,0,0]);for(let j=0;j<3;j++){const v=r.C0[i*3+j];if(v<q[j])q[j]=v;if(v>q[j+3])q[j+3]=v}}
 for(const i of new Set(I)){const a=at.subarray(i*step),l=Math.hypot(a[0],a[1],a[2])||1,q=span.get(find(i));for(let j=0;j<3;j++){N0[i*3+j]=a[j]/l;C0[i*3+j]=Math.min(q[j+3],Math.max(q[j],a[3+j]))}}
 return{...r,P0:P,N0,C0,I};
}
// slims a mesh to the triangles asked for, and looks at it (ragged.js). One that comes out ragged gets more of them, up to
// twice as many. A big part of a zombie a third more, because many stand about at once
const GOOD=2.5;
function slim(S,r,tris,zombie){
 const box=boxOf(r.P0),want=shots(r.P0,r.C0,r.I0,box);let best;
 for(const more of zombie?tris<600?[1.33,1.7,2.2,2.8]:[2,2.4,2.8]:[1,1.2,1.45,1.7,2]){
  for(const f of zombie?[fit,simplify]:[simplify]){const q=f(S,r,tris*more);q.bad=apart(want,shots(q.P0,q.C0,q.I,box));if(!best||q.bad<best.bad*(best.I.length<q.I.length*.95?.85:1))best=q}
  if(best.bad<GOOD||best.I.length>=r.I0.length*.95)break;
 }
 return best;
}

// the two sides of a cut were one point: the slimming may pull them apart, and the outline then splits along the border
function weld(r,q){const at=new Map(),used=new Set(q.I);for(let i=0;i<r.P0.length/3;i++)if(used.has(i)){const k=r.P0[i*3]+' '+r.P0[i*3+1]+' '+r.P0[i*3+2];let l=at.get(k);if(!l)at.set(k,l=[]);l.push(i)}
 for(const l of at.values())if(l.length>1)for(const A of[q.P0,q.N0]){const m=[0,1,2].map(j=>l.reduce((s,i)=>s+A[i*3+j],0)/l.length),len=A==q.N0?Math.hypot(...m)||1:1;for(const i of l)for(let j=0;j<3;j++)A[i*3+j]=m[j]/len}
}

// bakes and slims. A painted pattern is also tried cut along its borders (forge.js), and that stays where it is no more
// ragged and at most 10% heavier: a speckled or fine pattern comes out of the slimming worse, or much bigger, that way
function sculpt(F,S,parts,cell,ao,o,tris,zombie){
 const bake=more=>{const r=F.bake(parts(),cell,ao,{...o,...more}).userData.raw;if(o.weigh)r.W=o.weigh(r);return r};
 const r=bake({plain:1}),q=slim(S,r,tris,zombie);
 if(!o.hid&&parts().flat(9).some(p=>p&&p.o&&p.o.cf&&!p.o.op)){const c=bake(),k=slim(S,c,tris,zombie),box=boxOf(c.P0);
  // both seen against the crisp pattern, which is what was meant
  if(k.I.length<=q.I.length*1.1&&k.bad<apart(shots(c.P0,c.C0,c.I0,box),shots(q.P0,q.C0,q.I,box))+.3){weld(c,k);return{r:c,q:k}}}
 return{r,q};
}

// the zombies have very few triangles each. So every loose piece gets its own share (the small ones more than their size,
// or eyes and teeth turn into crystals), and the corners that stay may move and take new colours and normals to fit the
// shape they stand for, which keeps them smooth instead of faceted
// the loose pieces of a mesh, smallest first, each with how many triangles it may keep. Pieces under least (area) go
function pieces(P,I,tris,least){
 const up=new Int32Array(P.length/3).map((_,i)=>i),find=i=>{while(up[i]!=i)i=up[i]=up[up[i]];return i},bits=new Map();
 for(let i=0;i<I.length;i+=3){const a=find(I[i]);up[find(I[i+1])]=a;up[find(I[i+2])]=a}
 for(let i=0;i<I.length;i+=3){const[a,b,c]=[I[i]*3,I[i+1]*3,I[i+2]*3],u=[0,1,2].map(j=>P[b+j]-P[a+j]),v=[0,1,2].map(j=>P[c+j]-P[a+j]),k=find(I[i]);
  let q=bits.get(k);if(!q)bits.set(k,q={I:[],area:0});q.I.push(I[i],I[i+1],I[i+2]);q.area+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2}
 const list=[...bits.values()].filter(q=>q.area>least),w=q=>q.area**.82;
 // never so few that a piece stops being round, but the small ones together may not starve the big ones
 const low=Math.min(least>.005?12:32,Math.max(least>.005?12:8,Math.floor(tris*.6/(list.length||1)))),give=(q,k)=>Math.min(q.I.length/3,Math.max(low,Math.round(w(q)*k)));
 let a=0,b=1e5;for(let i=0;i<40;i++){const k=(a+b)/2;if(list.reduce((s,q)=>s+give(q,k),0)>tris)b=k;else a=k}
 for(const q of list)q.want=give(q,a);
 return list;
}
function fit(S,r,tris){
 const P=Float32Array.from(r.P0),n=P.length/3,at=new Float32Array(n*7),out=[];
 for(let i=0;i<n;i++)at.set([r.N0[i*3],r.N0[i*3+1],r.N0[i*3+2],r.C0[i*3],r.C0[i*3+1],r.C0[i*3+2],r.M0[i*4+3]],i*7);
 for(const q of pieces(P,r.I0,tris,.0016)){const I=new Uint32Array(q.I),[count]=S.simplifyWithUpdate(I,P,3,at,7,[.5,.5,.5,1,1,1,.2],null,Math.min(q.want*3,I.length),1,['RegularizeLight']);for(let i=0;i<count;i++)out.push(I[i])}
 return fitted(P,at,7,r,new Uint32Array(out));
}

// quantise: 16 bit positions, 8 bit normals and colours, outlined triangles first
function pack(r,I){
 const J=new Set(r.I1),a=[],c=[];
 for(let i=0;i<I.length;i+=3)(J.has(I[i])?a:c).push(I[i],I[i+1],I[i+2]);
 const mp=new Map(),O=a.concat(c).map(v=>{if(!mp.has(v))mp.set(v,mp.size);return mp.get(v)}),n=mp.size;
 let mx=0;for(const v of mp.keys())for(let j=0;j<3;j++)mx=Math.max(mx,Math.abs(r.P0[v*3+j]));
 const p=new Int16Array(n*4),N=new Int8Array(n*4),C=new Uint8Array(n*4),m=new Uint8Array(n*4),si=r.W&&new Uint8Array(n*4),sw=r.W&&new Uint8Array(n*4);
 for(const[v,i]of mp){
  for(let j=0;j<3;j++){p[i*4+j]=Math.round(r.P0[v*3+j]/mx*32767);N[i*4+j]=Math.round(r.N0[v*3+j]*127);C[i*4+j]=Math.round(Math.sqrt(Math.max(0,r.C0[v*3+j]))*63)*4}
  for(let j=0;j<4;j++){m[i*4+j]=Math.round(r.M0[v*4+j]*255);if(si){si[i*4+j]=r.W.si[v*4+j];sw[i*4+j]=r.W.sw[v*4+j]}}
 }
 const buf=t=>Buffer.from(t.buffer,t.byteOffset,t.byteLength);
 const data={p:buf(p),N:buf(N),c:buf(C),m:buf(m),i:buf(n<65536?new Uint16Array(O):new Uint32Array(O))};
 if(si){data.si=buf(si);data.sw=buf(sw)}
 return{meta:{n,t:O.length,k:a.length,mx,w:n>=65536},data};
}

// a pack names its meshes pistol, pistol_slide (a part that moves) or pistol.ball (something that flies)
// a thing: [parts, triangles, {cell, ao, ink, loose}]. The cell follows the size, 1/80 of it
function jobs(F){
 if(GROUP){
  const J={};
  for(const k in F.THINGS_){
   const[parts,tris=600,o={}]=F.THINGS_[k],box=()=>{const b=parts().filter(Boolean).map(p=>p.f.b);return Math.max(...[0,1,2].map(i=>Math.max(...b.map(q=>q[i+3]))-Math.min(...b.map(q=>q[i]))))};
   const cell=o.cell||Math.max(.008,Math.min(.06,box()/80));
   J['thing_'+GROUP+'_'+k]={parts,cell,ao:o.ao||Math.max(.05,cell*2.5),tris,ink:o.ink,o:o.loose?{}:{cull:cell}};
  }
  return J;
 }
 if(!LETTER)return F.JOBS();
 const J={},{meshes:M,tris={},cell={}}=F.PACK;
 for(const k in M)J[k]={parts:M[k],cell:cell[k]||(gunOf(k)==k?.026:.02),ao:.05,tris:tris[k]||(gunOf(k)==k?4000:900),o:{cull:.025}};
 return J;
}
const gunOf=k=>k.split(/[_.]/)[0];

async function worker(){
 const F=forge(),J=jobs(F),{MeshoptSimplifier:S}=await import('meshoptimizer/simplifier');await S.ready;
 process.on('message',k=>{
  const t=Date.now(),j=J[k];let r,q;try{({r,q}=sculpt(F,S,j.parts,j.cell,j.ao,j.o,j.tris,/^zombie_/.test(k)))}catch(e){console.error(k+': '+e.stack.slice(0,600));process.exit(1)}
  process.send({k,raw:r.I0.length/3,bad:+q.bad.toFixed(1),...pack(q,q.I),ms:Date.now()-t},()=>{});
 });
 process.send({ready:1},()=>{});
}

// which file a mesh travels in. core: on screen before the menu. match: everything a game always needs.
// The rest (outfits, weapon skins) is fetched one by one when somebody wears it
const CORE=['banana','piano','crate','goldban','jet'];
const packOf=k=>LETTER?gunOf(k):CORE.includes(k)?'core':/^[mt]\d+_\d+$/.test(k)?'m'+k.slice(1):/^arm.r([4-9]|_[6-9]|_\d\d)$/.test(k)?'arm'+k.slice(5):/^(minigun|rpg|sniper|shotgun)\d$/.test(k)?k:/^beast/.test(k)?'beast':/^zombie_/.test(k)?k.split('_').length>2?'zombie_'+k.split('_')[1]:'zombie':/^pw[A-Z]/.test(k)?'power':'match';

// a lighter index list over the same vertices, for bodies and things far away
const farTris=(k,t)=>/^beast\w*_body$/.test(k)?2200:/^beast\w*_head$/.test(k)?3000:/^beast\w*_jaw$/.test(k)?1200:/^beast_saw$/.test(k)?4200:/^beast/.test(k)?0:/^zombie_/.test(k)?Math.max(12,Math.round(t*.15)):k=='jet'?900:/^m\d/.test(k)?2600:/^t\d/.test(k)?/_(3|1\d)$/.test(k)?1000:600:/^(arm.r|fishA|fishB|star|moon|arc|wing|ball|planet)/.test(k)||t<2000?0:/^(minigun|rpg|sniper|shotgun)\d/.test(k)?2600:Math.round(t*.3);
function far(S,m,d){
 const want=farTris(m.key,m.t/3);if(!want)return null;
 const n=m.n,P=new Float32Array(n*3),p=new Int16Array(d.p.buffer.slice(d.p.byteOffset,d.p.byteOffset+d.p.length)),bones=d.si?12:0,step=6+bones,A=new Float32Array(n*step);
 for(let i=0;i<n;i++){
  for(let j=0;j<3;j++){P[i*3+j]=p[i*4+j]/32767*m.mx;A[i*step+j]=d.N.readInt8(i*4+j)/127;A[i*step+3+j]=(d.c[i*4+j]/255)}
  if(bones)for(let j=0;j<4;j++)A[i*step+6+d.si[i*4+j]%bones]+=d.sw[i*4+j]/255;
 }
 const I=Uint32Array.from({length:m.t},(_,i)=>d.i.readUInt16LE(i*2)),ink=new Set(I.subarray(0,m.k));
 const W=[.5,.5,.5,.8,.8,.8,...Array(bones).fill(.3)];let L;
 // a zombie far away: piece by piece, and crumbs (teeth, studs) go. Bigger crumbs until it is near the count asked for
 if(/^zombie_/.test(m.key))for(let least=.012;least<.1;least*=1.6){L=pieces(P,I,want,least).flatMap(q=>{const I=new Uint32Array(q.I),[a]=S.simplifyWithAttributes(I,P,3,A,step,W,null,q.want*3,1,[]);
   return[...(a.length>q.want*12?S.simplifySloppy(I,P,3,null,q.want*3,1)[0]:a)]});if(L.length<want*3.9)break}
 else[L]=S.simplifyWithAttributes(I,P,3,A,step,W,null,want*3,1,[]);
 const a=[],c=[];for(let i=0;i<L.length;i+=3)(ink.has(L[i])?a:c).push(L[i],L[i+1],L[i+2]);
 return{a,c};
}

// triangles in an order the graphics card likes, vertices in the order they are first used, outlined ones still first
function order(E,m,d,f){
 const all=Uint32Array.from({length:m.t},(_,i)=>d.i.readUInt16LE(i*2)),tidy=list=>{
  if(!list.length)return[];
  const ids=[...new Set(list)],to=new Map(ids.map((v,i)=>[v,i])),I=Uint32Array.from(list,v=>to.get(v)),[re]=E.reorderMesh(I,true,true),back=[];
  re.forEach((v,i)=>{back[v]=ids[i]});return[...I].map(v=>back[v]);
 };
 const mp=new Map(),num=v=>{if(!mp.has(v))mp.set(v,mp.size);return mp.get(v)};
 const I=tidy([...all.subarray(0,m.k)]).concat(tidy([...all.subarray(m.k)])).map(num),F=f?tidy(f.a).concat(tidy(f.c)).map(num):[];
 const o={};for(const q of['p','N','c','m','si','sw'])if(d[q]){const w=q=='p'?8:4,b=Buffer.alloc(m.n*w);for(const[v,i]of mp)d[q].copy(b,i*w,v*w,v*w+w);o[q]=b}
 o.i=Buffer.from(Uint16Array.from(I).buffer);o.far=F;return o;
}

// the other half is src/unpack.ts
function squeeze(m,d){
 const out=[],n=m.n;
 const bytes=(b,comps)=>{for(let j=0;j<comps;j++)for(let i=0,v=0;i<n;i++){const x=b[i*4+j];out.push(x-v&255);v=x}};
 const words=list=>{const z=list.map(x=>(x<<1^x>>31)&65535);for(const x of z)out.push(x&255);for(const x of z)out.push(x>>8)};
 for(let j=0;j<3;j++){let v=0;words(Array.from({length:n},(_,i)=>{const x=d.p.readInt16LE(i*8+j*2),q=(x-v)<<16>>16;v=x;return q}))}
 bytes(d.N,3);bytes(d.c,3);bytes(d.m,4);if(d.si){bytes(d.si,4);bytes(d.sw,4)}
 let top=0;const z=Array.from({length:m.t},(_,i)=>{const x=top-d.i.readUInt16LE(i*2);if(!x)top++;return x});
 for(const x of z)out.push(x&255);for(const x of z)out.push(x>>8);
 let v=0;words(d.far.map(x=>{const q=(x-v)<<16>>16;v=x;return q}));
 return Buffer.from(out);
}

// the format up to the first build: one script with everything in base64
function readOld(src){
 const window={};new Function('window',src)(window);
 const bin=zlib.gunzipSync(Buffer.from(window.BIN,'base64')),meta=window.ASSETS,data={};
 for(const k in meta)if(k[0]!='_'){data[k]={};for(const f of FIELDS)if(meta[k][f])data[k][f]=bin.subarray(meta[k][f][0],meta[k][f][0]+meta[k][f][1])}
 return{meta,data};
}
// the page's code is TypeScript in a package that is not a module: translated here
const tsModule=f=>import('data:text/javascript,'+encodeURIComponent(require('esbuild').transformSync(fs.readFileSync(f,'utf8'),{loader:'ts',format:'esm'}).code));
async function read(){
 if(!fs.existsSync(FILE))return{meta:{_A:{},_G:{},_R:{}},data:{}};
 const src=fs.readFileSync(process.env.OLD||FILE,'utf8');if(src.startsWith('window.'))return readOld(src);
 const A=JSON.parse(src.slice(src.indexOf('{')).replace(/;\s*$/,'')),{unpack}=await tsModule('../src/unpack.ts'),meta={_A:A.boxes,_G:A.grips,_R:{}},data={};
 const buf=t=>Buffer.from(t.buffer,t.byteOffset,t.byteLength);
 for(const k in A.mesh){const[pack,o,n,t,ink,l,fk,mx,,,,,s]=A.mesh[k],b=A._bin?.[pack]||((A._bin||={})[pack]=zlib.gunzipSync(fs.readFileSync(path.join(DIR,A.packs[pack][0])))),u=unpack(b,o,{n,t,l,s});
  meta[k]={n,t,k:ink,mx};data[k]={};for(const f of FIELDS)if(u[f])data[k][f]=buf(u[f]);if(s)meta._R[k]={bones:A.rigs[s-1]}}
 return{meta,data,list:A};
}
// done: the keys baked just now. Files with none of them stay as they are, byte for byte
async function write({meta,data,list:was},done){
 const{MeshoptEncoder:E}=await import('meshoptimizer/encoder'),{MeshoptSimplifier:S}=await import('meshoptimizer/simplifier');await E.ready;await S.ready;
 const fresh=done&&!LETTER&&new Set(done.map(packOf)),packs={},size={},mesh={},rigs=[],DATA=LETTER?DIR+'/guns':DIR,old=fs.existsSync(DATA)?fs.readdirSync(DATA):[],had=LETTER&&fs.existsSync(FILE)?Object.keys(JSON.parse(fs.readFileSync(FILE,'utf8').replace(/^[^{]*|;\s*$/g,'')).packs):[];let tris=0;
 const names={},keep=k=>fresh&&was?.packs[packOf(k)]&&!fresh.has(packOf(k));
 // the rigs of what is kept stay where they are: put them all down first, or a new rig takes a number that is spoken for
 for(const k in data)if(keep(k)&&was.mesh[k][12])rigs[was.mesh[k][12]-1]=was.rigs[was.mesh[k][12]-1];
 for(const k in data){
  if(keep(k)){const q=was.mesh[k],pack=packOf(k);mesh[k]=q;names[pack]=was.packs[pack];tris+=q[3]/3;continue}
  const m=meta[k],d=data[k],pack=packOf(k),list=packs[pack]||(packs[pack]=[]);tris+=m.t/3;m.key=k;
  if(m.n>65535)throw Error(k+' has too many vertices');
  const f=far(S,m,d),o=order(E,m,d,f),b=squeeze(m,o);
  // a ball around it, so the page does not have to measure
  const p=i=>[0,1,2].map(j=>d.p.readInt16LE(i*8+j*2)/32767*m.mx),lo=[9,9,9],hi=[-9,-9,-9];let r=0;
  for(let i=0;i<m.n;i++)p(i).forEach((x,j)=>{lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x)});
  const c=lo.map((x,j)=>(x+hi[j])/2);
  // where the gear of a skin may orbit, unless the pack says so
  if(LETTER&&gunOf(k)==k&&!meta._A[k])meta._A[k]={z0:+(lo[2]+.1).toFixed(2),z1:+(hi[2]-.1).toFixed(2),c:+c[1].toFixed(2),r:+Math.max(.32,(hi[0]-lo[0])*.6).toFixed(2)};for(let i=0;i<m.n;i++){const q=p(i);r=Math.max(r,Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2]))}
  let rig=0;if(d.si){const s=JSON.stringify(meta._R[k].bones);rig=rigs.findIndex(x=>JSON.stringify(x)==s)+1||rigs.push(meta._R[k].bones)}
  mesh[k]=[pack,size[pack]||0,m.n,m.t,m.k,o.far.length,f?f.a.length:0,m.mx,...c.map(x=>+x.toFixed(4)),+r.toFixed(4),rig];
  size[pack]=(size[pack]||0)+b.length;list.push(b);
 }
 fs.mkdirSync(DATA,{recursive:true});let sum=0;for(const k in names)sum+=names[k][1];
 for(const k in packs){
  const z=zlib.gzipSync(Buffer.concat(packs[k]),{level:9}),name=k+'.'+require('crypto').createHash('sha256').update(z).digest('hex').slice(0,8)+'.bin';
  // the name changes with the content, so browsers never mix an old file with a new list
  fs.writeFileSync(path.join(DATA,name),z);names[k]=[LETTER?'guns/'+name:name,z.length];sum+=z.length;
 }
 // other packs keep their files in the same folder
 for(const f of old)if(/\.bin$/.test(f)&&!/^(gear|thing)_/.test(f)&&(!LETTER||had.concat(Object.keys(names)).includes(f.split('.')[0]))&&!Object.values(names).some(n=>path.basename(n[0])==f))fs.unlinkSync(path.join(DATA,f));
 const row=o=>'{'+Object.entries(o).map(([k,v])=>'\n'+JSON.stringify(k)+':'+JSON.stringify(v)).join(',')+'}';
 fs.writeFileSync(FILE+'.tmp',(LETTER?'export default':'export const ASSETS=')+'{"packs":'+row(names)+',\n"mesh":'+row(mesh)+',\n"rigs":'+JSON.stringify(rigs)+',\n"boxes":'+JSON.stringify(meta._A)+',\n"grips":'+JSON.stringify(meta._G)+'};\n');
 fs.renameSync(FILE+'.tmp',FILE);
 console.log('wrote '+Object.keys(names).length+' files, '+(sum/1e6).toFixed(2)+' MB in all'+(LETTER?' ('+Object.values(names).map(n=>n[0].split(/[/.]/)[1]+' '+(n[1]/1e3).toFixed(0)+'K').join(', ')+')':', core '+(names.core[1]/1e6).toFixed(2)+', match '+(names.match[1]/1e6).toFixed(2))+'. '+Math.round(tris)+' triangles, '+Object.keys(data).length+' meshes');
}

// the list of a group: name: [where, bytes, points, triangles*3, of them outlined, size, width of the outline, box]
async function things(){
 const F=forge(),J=jobs(F),FILE=path.resolve('../src/things/'+GROUP+'.data.js'),hit=(a,k)=>/[_*]$/.test(a)?k.startsWith(a.replace('*','')):a==k,made=[];
 const{MeshoptEncoder:E}=await import('meshoptimizer/encoder');await E.ready;
 const old=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,'utf8').replace(/^[^{]*|;\s*$/g,'')):{mesh:{}},bin=old.file&&fs.existsSync(path.join(DIR,old.file))?zlib.gunzipSync(fs.readFileSync(path.join(DIR,old.file))):null;
 const name=k=>k.slice(6),todo=Object.keys(J).filter(k=>ARGS.some(a=>hit(a,k))||!bin||!old.mesh[name(k)]);
 if(!todo.length)throw Error('no such thing in tools/things/'+GROUP+'.js');
 await pool(todo,made);
 const mesh={},out=[];let at=0,tris=0;
 for(const k in J){
  const q=made.find(m=>m[0]==k),n=name(k);let b,row;
  if(q){
   const[,m,d]=q,o=order(E,m,d,null),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];b=squeeze(m,o);
   for(let i=0;i<m.n;i++)for(let j=0;j<3;j++){const x=d.p.readInt16LE(i*8+j*2)/32767*m.mx;lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x)}
   const r=Math.hypot(...hi.map((x,i)=>x-lo[i]))/2;
   row=[0,b.length,m.n,m.t,m.k,m.mx,J[k].ink??+Math.min(.05,.016+r*.016).toFixed(3),[...lo,...hi].map(x=>+x.toFixed(3))];
  }else{row=old.mesh[n];b=bin.subarray(row[0],row[0]+row[1])}
  row[0]=at;at+=b.length;out.push(b);mesh[n]=row;tris+=row[3]/3;
 }
 const z=zlib.gzipSync(Buffer.concat(out),{level:9}),file='thing_'+GROUP+'.'+require('crypto').createHash('sha256').update(z).digest('hex').slice(0,8)+'.bin';
 fs.writeFileSync(path.join(DIR,file),z);fs.mkdirSync(path.dirname(FILE),{recursive:true});
 fs.writeFileSync(FILE,'export default {"file":"'+file+'","size":'+z.length+',"mesh":{'+Object.entries(mesh).map(([k,v])=>'\n'+JSON.stringify(k)+':'+JSON.stringify(v)).join(',')+'}};\n');
 for(const f of fs.readdirSync(DIR))if(f.startsWith('thing_'+GROUP+'.')&&f!=file)fs.unlinkSync(path.join(DIR,f));
 console.log(Object.keys(mesh).length+' things, '+tris+' triangles, '+(z.length/1000).toFixed(1)+' kB in js/data/'+file);
}

function pool(todo,made){
 return new Promise(done=>{
  let left=todo.length;if(!left)return done();
  const q=[...todo];
  for(let i=0;i<Math.min(3,todo.length);i++){
   const w=fork(__filename,['--worker',...LETTER?['--pack',LETTER]:GROUP?['thing_'+GROUP+'_']:[]],{serialization:'advanced'}),next=()=>q.length?w.send(q.shift()):w.kill();
   w.on('exit',c=>{if(c)process.exit(1)});
   w.on('message',m=>{
    if(m.ready)return next();
    made.push([m.k,m.meta,Object.fromEntries(Object.entries(m.data).map(([f,b])=>[f,Buffer.from(b)]))]);
    console.log(m.k,m.raw,'->',m.meta.t/3,'ragged',m.bad,m.ms+'ms');next();if(!--left)done();
   });
  }
 });
}
async function main(){
 const args=ARGS;let db=await read();const F=forge(),J=jobs(F),hit=(a,k)=>/[_*]$/.test(a)?k.startsWith(a.replace('*','')):a==k;
 db.meta._R=db.meta._R||{};
 if(args[0]=='--drop'){const gone=Object.keys(db.data).filter(k=>args.slice(1).some(a=>hit(a,k)));for(const k of gone){delete db.data[k];delete db.meta[k];delete db.meta._R[k]}return write(db,gone)}
 if(args[0]=='--repack')return write(db);
 const todo=Object.keys(J).filter(k=>args.length?args.some(a=>hit(a,k)):!db.meta[k]);
 if(LETTER){db.meta._A={};for(const k of Object.keys(db.data))if(!J[k]){delete db.data[k];delete db.meta[k]}}
 for(const[k,[z0,z1,c,r]]of Object.entries(LETTER?F.PACK.boxes||{}:F.ANCHOR))db.meta._A[k]={z0,z1,c,r};
 const grips=LETTER?F.PACK.grips:F.GRIPS,made=[];db.meta._G=grips;
 await pool(todo,made);
 // somebody else may have baked other things in the meantime
 if(!LETTER){const{_A,_G}=db.meta;db=await read();db.meta._A={...db.meta._A,..._A};db.meta._G=_G}
 for(const[k,m,d]of made){db.meta[k]=m;db.data[k]=d;if(J[k].o.bones)db.meta._R[k]={bones:J[k].o.bones}}
 write(db,todo);
}
if(require.main!==module)module.exports={forge,slim,sculpt,pack,order,squeeze,far};
else WORK?worker():(GROUP?things():main()).catch(e=>{console.error(e.message);process.exit(1)});
