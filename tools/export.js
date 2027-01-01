// node export.js            bake keys that are missing from ../js/assets.data.js and merge them in
// node export.js toast m0_  bake these keys again (a trailing _ or * matches a prefix)
// node export.js --drop k   remove keys
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{fork}=require('child_process');
process.chdir(__dirname);
const FILE=path.resolve('../js/assets.data.js'),FIELDS=['p','N','c','m','i','si','sw'];

// the sculpting code is written for a browser page, but only needs three.js maths
function forge(){
 const src=f=>fs.readFileSync(f,'utf8'),scene=src('scene.js').split('const renderer=')[0];
 const code=src('toon.js')+'\n'+scene.replace('function boom(',()=>src('forge.js')+'\n'+src('parts.js')+'\n'+src('bodies.js')+'\n'+src('props.js')+'\n'+src('jobs.js')+'\nfunction boom(');
 return new Function('THREE','window','document',code+'\nreturn{JOBS,bake,ANCHOR,GRIPS}')(require('three'),{},{});
}

function simplify(S,r,tris){
 const P=new Float32Array(r.P0),n=P.length/3,extra=r.W?r.W.groups:[],step=7+extra.length,at=new Float32Array(n*step);
 for(let i=0;i<n;i++){
  at.set([r.N0[i*3],r.N0[i*3+1],r.N0[i*3+2],r.C0[i*3],r.C0[i*3+1],r.C0[i*3+2],r.M0[i*4+3]],i*step);
  extra.forEach((g,j)=>at[i*step+7+j]=g[i]);
 }
 let I=new Uint32Array(r.I0);
 const q=r.W?1:.5,wt=[.25,.25,.25,q,q,q,.2,...extra.map(()=>.25)];
 const lock=new Uint8Array(r.K0);
 for(const err of[.05,.12,.3])if(I.length>tris*3*1.03)I=S.simplifyWithAttributes(I,P,3,at,step,wt,lock,tris*3,err,[])[0];
 return I;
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

async function worker(){
 const F=forge(),J=F.JOBS(),{MeshoptSimplifier:S}=await import('meshoptimizer/simplifier');await S.ready;
 process.on('message',k=>{
  const t=Date.now(),j=J[k],r=F.bake(j.parts(),j.cell,j.ao,j.o).userData.raw;
  if(j.o.weigh)r.W=j.o.weigh(r);
  process.send({k,raw:r.I0.length/3,...pack(r,simplify(S,r,j.tris)),ms:Date.now()-t});
 });
 process.send({ready:1});
}

function read(){
 const window={};new Function('window',fs.readFileSync(FILE,'utf8'))(window);
 const bin=zlib.gunzipSync(Buffer.from(window.BIN,'base64')),meta=window.ASSETS,data={};
 for(const k in meta)if(k[0]!='_'){data[k]={};for(const f of FIELDS)if(meta[k][f])data[k][f]=bin.subarray(meta[k][f][0],meta[k][f][0]+meta[k][f][1])}
 return{meta,data};
}
function write({meta,data}){
 const chunks=[];let off=0,tris=0;
 for(const k in data){tris+=meta[k].t/3;for(const f in data[k]){const b=data[k][f],pad=(4-b.length%4)%4;meta[k][f]=[off,b.length];chunks.push(b,Buffer.alloc(pad));off+=b.length+pad}}
 const gz=zlib.gzipSync(Buffer.concat(chunks),{level:9});
 fs.writeFileSync(FILE+'.tmp','window.ASSETS='+JSON.stringify(meta)+';window.BIN="'+gz.toString('base64')+'"');
 fs.renameSync(FILE+'.tmp',FILE);
 console.log('wrote',(fs.statSync(FILE).size/1e6).toFixed(2)+' MB',Math.round(tris),'triangles',Object.keys(data).length,'meshes');
}

async function main(){
 const args=process.argv.slice(2),db=read(),F=forge(),J=F.JOBS(),hit=(a,k)=>/[_*]$/.test(a)?k.startsWith(a.replace('*','')):a==k;
 db.meta._R=db.meta._R||{};
 if(args[0]=='--drop'){for(const k of Object.keys(db.data))if(args.slice(1).some(a=>hit(a,k))){delete db.data[k];delete db.meta[k];delete db.meta._R[k]}return write(db)}
 const todo=Object.keys(J).filter(k=>args.length?args.some(a=>hit(a,k)):!db.meta[k]);
 for(const[k,[z0,z1,c,r]]of Object.entries(F.ANCHOR))db.meta._A[k]={z0,z1,c,r};
 db.meta._G=F.GRIPS;
 await new Promise(done=>{
  let left=todo.length;if(!left)return done();
  const q=[...todo];
  for(let i=0;i<Math.min(3,todo.length);i++){
   const w=fork(__filename,['--worker'],{serialization:'advanced'}),next=()=>q.length?w.send(q.shift()):w.kill();
   w.on('exit',c=>{if(c)process.exit(1)});
   w.on('message',m=>{
    if(m.ready)return next();
    db.meta[m.k]=m.meta;db.data[m.k]=Object.fromEntries(Object.entries(m.data).map(([f,b])=>[f,Buffer.from(b)]));
    if(J[m.k].o.bones)db.meta._R[m.k]={bones:J[m.k].o.bones};
    console.log(m.k,m.raw,'->',m.meta.t/3,m.ms+'ms');next();if(!--left)done();
   });
  }
 });
 write(db);
}
process.argv[2]=='--worker'?worker():main();
