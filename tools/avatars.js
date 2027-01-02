// node avatars.js             bakes the outfits of wear_av.js, all of them
// node avatars.js yeti plush  only these again, the others stay as they are
// Writes ../src/avatars.data.js (the list) and ../js/data/fits/*.bin, one file for each monke in each outfit and one for
// each pair of arms, so nothing is fetched before somebody wears it. Same packing as export.js
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),{fork}=require('child_process');
process.chdir(__dirname);
const X=require('./export.js'),args=process.argv.slice(2),WORK=args[0]=='--worker';
const LIST=path.resolve('../src/avatars.data.js'),DIR=path.resolve('../js/data/fits');
const NAMES=['yeti','vampire','mummy','samurai','astrochef','beekeeper','disco','cardboard','scarecrow','snowglobe','plush','statue','hazmat','cobra','hitman','demon','kraken','clock','warlord','stareater','reaper','apegod','patient0','slasher','bluemonk','director','crashtest'];
const jobs=F=>F.AVJOB();
const load=()=>X.forge(fs.readFileSync('wear_av.js','utf8'),',AVJOB');
const packOf=k=>/^arm/.test(k)?'arm_'+k.split('_')[1]:'m'+k.slice(1);

async function worker(){
 const F=load(),J=jobs(F),{MeshoptSimplifier:S}=await import('meshoptimizer/simplifier');await S.ready;
 process.on('message',k=>{
  const j=J[k],r=F.bake(j.parts(),j.cell,j.ao,j.o).userData.raw;
  if(j.o.weigh)r.W=j.o.weigh(r);
  const w=X.slim(S,r,j.tris),q=X.pack(w,w.I);
  process.send({k,raw:r.I0.length/3,bones:j.o.bones,...q});
 });
 process.send({ready:1});
}

async function main(){
 const F=load(),J=jobs(F),{MeshoptSimplifier:S}=await import('meshoptimizer/simplifier'),{MeshoptEncoder:E}=await import('meshoptimizer/encoder');await S.ready;await E.ready;
 const want=new Set(args.map(n=>{const i=NAMES.indexOf(n);if(i<0)throw Error('no outfit '+n+', one of: '+NAMES.join(' '));return i<12?35+i:47+i}));
 const old=fs.existsSync(LIST)?JSON.parse(fs.readFileSync(LIST,'utf8').replace(/^[^{]*/,'').replace(/;\s*$/,'')):{packs:{},mesh:{},rigs:[]};
 const todo=Object.keys(J).filter(k=>!want.size||want.has(+k.split('_')[1])||!old.mesh[k]),made={};
 await new Promise(done=>{
  let left=todo.length;if(!left)return done();
  const q=[...todo];
  for(let i=0;i<Math.min(Math.max(2,require('os').cpus().length-1),todo.length);i++){
   const w=fork(__filename,['--worker'],{serialization:'advanced'}),next=()=>q.length?w.send(q.shift()):w.kill();
   w.on('exit',c=>{if(c)process.exit(1)});
   w.on('message',m=>{
    if(m.ready)return next();
    made[m.k]=m;console.log(m.k,m.raw,'->',m.meta.t/3,left-1,'left');next();if(!--left)done();
   });
  }
 });
 // a pack with a mesh baked now is written again, the others keep their file
 const fresh=new Set(todo.map(packOf)),packs={},size={},mesh={},rigs=[],bufs={};
 const rig=bones=>{const s=JSON.stringify(bones);return rigs.findIndex(x=>JSON.stringify(x)==s)+1||rigs.push(bones)};
 for(const k in J){
  const pack=packOf(k);
  if(!fresh.has(pack)){const q=[...old.mesh[k]];if(q[12])q[12]=rig(old.rigs[q[12]-1]);mesh[k]=q;packs[pack]=old.packs[pack];continue}
  const{meta:m,data,bones}=made[k],d=Object.fromEntries(Object.entries(data).map(([f,b])=>[f,Buffer.from(b)]));m.key=k;
  if(m.n>65535)throw Error(k+' has too many vertices');
  const f=X.far(S,m,d),o=X.order(E,m,d,f),b=X.squeeze(m,o),p=i=>[0,1,2].map(j=>d.p.readInt16LE(i*8+j*2)/32767*m.mx),lo=[9,9,9],hi=[-9,-9,-9];let r=0;
  for(let i=0;i<m.n;i++)p(i).forEach((x,j)=>{lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x)});
  const c=lo.map((x,j)=>(x+hi[j])/2);for(let i=0;i<m.n;i++){const q=p(i);r=Math.max(r,Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2]))}
  mesh[k]=[pack,size[pack]||0,m.n,m.t,m.k,o.far.length,f?f.a.length:0,m.mx,...c.map(x=>+x.toFixed(4)),+r.toFixed(4),d.si?rig(bones):0];
  size[pack]=(size[pack]||0)+b.length;(bufs[pack]||(bufs[pack]=[])).push(b);
 }
 fs.mkdirSync(DIR,{recursive:true});
 for(const k in bufs){
  const z=zlib.gzipSync(Buffer.concat(bufs[k]),{level:9}),name=k+'.'+crypto.createHash('sha256').update(z).digest('hex').slice(0,8)+'.bin';
  fs.writeFileSync(path.join(DIR,name),z);packs[k]=['fits/'+name,z.length];
 }
 const used=new Set(Object.values(packs).map(q=>path.basename(q[0])));
 for(const f of fs.readdirSync(DIR))if(!used.has(f))fs.unlinkSync(path.join(DIR,f));
 const row=o=>'{'+Object.entries(o).map(([k,v])=>'\n'+JSON.stringify(k)+':'+JSON.stringify(v)).join(',')+'}';
 fs.writeFileSync(LIST,'export default {"packs":'+row(packs)+',\n"mesh":'+row(mesh)+',\n"rigs":'+JSON.stringify(rigs)+'};\n');
 const sum=Object.values(packs).reduce((a,q)=>a+q[1],0);
 console.log(Object.keys(mesh).length+' meshes in '+used.size+' files, '+(sum/1e6).toFixed(2)+' MB');
}
(WORK?worker():main()).catch(e=>{console.error(e.stack);process.exit(1)});
