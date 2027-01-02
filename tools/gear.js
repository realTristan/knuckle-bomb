// node gear.js a [name ...]   bakes the small meshes of one set of skins, all of them or only the ones named.
// Reads gear_a.js, writes ../src/skins/a.gear.js (the list) and ../js/data/gear_a.*.bin (the meshes)
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const X=require('./export.js'),[set,...only]=process.argv.slice(2),LIST=path.resolve('../src/skins/'+set+'.gear.js'),DIR=path.resolve('../js/data');
const buf=t=>Buffer.from(t.buffer,t.byteOffset,t.byteLength);
(async()=>{
 if(!/^[a-z]$/.test(set||'')||!fs.existsSync('gear_'+set+'.js'))throw Error('which set? node gear.js a');
 const F=X.forge(fs.readFileSync('gear_'+set+'.js','utf8'),',GEAR_:SET_'+set.toUpperCase()),{MeshoptSimplifier:S}=await import('meshoptimizer/simplifier'),{MeshoptEncoder:E}=await import('meshoptimizer/encoder'),{unpack}=await import('data:text/javascript,'+encodeURIComponent(require('esbuild').transformSync(fs.readFileSync('../src/unpack.ts','utf8'),{loader:'ts',format:'esm'}).code));
 await S.ready;await E.ready;
 const old=new Function('return '+fs.readFileSync(LIST,'utf8').replace(/^export default /,''))(),was=old.packs['gear_'+set]&&zlib.gunzipSync(fs.readFileSync(path.join(DIR,old.packs['gear_'+set][0])));
 const mesh={},out=[];let size=0,tris=0;
 for(const k in F.GEAR_){
  if(!k.startsWith(set+'_'))throw Error(k+': names start with '+set+'_');
  let m,d;const o=old.mesh[k];
  if(only.length&&!only.includes(k)&&o){
   const u=unpack(was,o[1],{n:o[2],t:o[3]});m={n:o[2],t:o[3],k:o[4],mx:o[7]};d={p:buf(u.p),N:buf(u.N),c:buf(u.c),m:buf(u.m),i:buf(u.i)};
  }else{
   const[parts,want=500,cell=.016]=F.GEAR_[k],{r,q:w}=X.sculpt(F,S,parts,cell,cell*2.5,{cull:.02},want),q=X.pack(w,w.I);
   m=q.meta;d=q.data;console.log(k,r.I0.length/3,'->',m.t/3,'ragged',w.bad.toFixed(1));
  }
  const b=X.squeeze(m,X.order(E,m,d,null)),p=i=>[0,1,2].map(j=>d.p.readInt16LE(i*8+j*2)/32767*m.mx),lo=[9,9,9],hi=[-9,-9,-9];let r=0;
  for(let i=0;i<m.n;i++)p(i).forEach((x,j)=>{lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x)});
  const c=lo.map((x,j)=>(x+hi[j])/2);for(let i=0;i<m.n;i++){const q=p(i);r=Math.max(r,Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2]))}
  mesh[k]=['gear_'+set,size,m.n,m.t,m.k,0,0,m.mx,...c.map(x=>+x.toFixed(4)),+r.toFixed(4),0];
  size+=b.length;out.push(b);tris+=m.t/3;
 }
 const z=zlib.gzipSync(Buffer.concat(out),{level:9}),name='gear_'+set+'.'+crypto.createHash('sha256').update(z).digest('hex').slice(0,8)+'.bin';
 for(const f of fs.readdirSync(DIR))if(f.startsWith('gear_'+set+'.')&&f!=name)fs.unlinkSync(path.join(DIR,f));
 fs.writeFileSync(path.join(DIR,name),z);
 fs.writeFileSync(LIST,'export default {"packs":{"gear_'+set+'":["'+name+'",'+z.length+']},\n"mesh":{'+Object.entries(mesh).map(([k,v])=>'\n'+JSON.stringify(k)+':'+JSON.stringify(v)).join(',')+'}};\n');
 console.log(Object.keys(mesh).length+' meshes, '+tris+' triangles, '+(z.length/1000).toFixed(1)+' kB');
})().catch(e=>{console.error(e.message);process.exit(1)});
