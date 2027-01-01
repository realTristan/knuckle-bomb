// contact sheet of finished meshes: node sheet.js out.png '{"cols":5,"items":[{"k":"toast"},{"gun":"freeze","skin":3},{"body":[0,1]}]}'
// node sheet.js out.png '{"skins":[8,9],"guns":["shotgun","minigun","freeze"]}'   a row for each skin
const run=require('../dev/run.js'),fs=require('fs');
const[out,spec]=process.argv.slice(2),o=JSON.parse(spec);
if(o.skins){o.cols=o.guns.length;o.items=o.skins.flatMap(s=>o.guns.map(g=>({gun:g,skin:s})))}
const ALL='input,world,fx,audio,player,vehicles,weapons,monkes,bots,rules,chaos,ui,locker,net';
run({url:'?skip='+ALL,w:400,h:300},async p=>{
 const d=await p.evaluate(async o=>{
  const T=await import('three'),{TIME}=await import('./js/toon.js'),A=G.assets,cols=o.cols||4,rows=Math.ceil(o.items.length/cols),W=o.w||360,H=o.h||280;
  for(let n=0;n<100&&o.items.filter(q=>q.gun?!A.picture('gun:'+q.gun+':'+(q.skin||0)):q.k&&!A.has(q.k)&&(A.want(q.k),1)).length;n++)await new Promise(r=>setTimeout(r,50));
  const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});gl.setSize(cols*W,rows*H);gl.setScissorTest(true);gl.shadowMap.enabled=true;
  for(const q of o.items)if(q.gun)for(let n=0;n<200&&!A.picture('gun:'+q.gun+':'+(q.skin||0));n++)await new Promise(r=>setTimeout(r,50));
  for(let i=0;i<o.items.length;i++){
   const q=o.items[i],s=new T.Scene();s.background=new T.Color(q.bg||o.bg||'#7fb6e8');
   s.add(new T.HemisphereLight('#dff3ff','#c98a6a',1.25));const l=new T.DirectionalLight('#fff0d0',3.1);l.position.set(4,8,6);s.add(l);
   const g=q.gun?A.gun(q.gun,q.skin||0,null):q.body?A.body(...q.body):q.arm?A.arm(...q.arm):A.mesh(q.k);if(g.animate)g.animate(TIME.value=q.t||1.3);
   if(q.pose)for(const[n,r]of Object.entries(q.pose))g.bones[n].rotation.set(...r);if(q.grip!=null)g.setGrip(q.grip);
   const h=new T.Group();h.add(g);s.add(h);h.rotation.set(...(q.r||o.r||[.3,1.05,0]));h.updateMatrixWorld(true);
   const b=new T.Box3();if(q.fit){b.min.set(...q.fit[0]);b.max.set(...q.fit[1])}else b.setFromObject(h);
   const c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3()),k=Math.max(z.x/2/W*H,z.y/2)*1.12,cam=new T.OrthographicCamera(-k*W/H,k*W/H,k,-k,.1,100);cam.position.copy(c).add(new T.Vector3(0,0,30));
   const x=i%cols*W,y=(rows-1-(i/cols|0))*H;gl.setViewport(x,y,W,H);gl.setScissor(x,y,W,H);gl.render(s,cam)}
  return gl.domElement.toDataURL('image/png')},o);
 fs.writeFileSync(out,Buffer.from(d.split(',')[1],'base64'))});
