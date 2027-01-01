// node dev/serve.js [port]  static server. Scripts and styles are zipped, as GitHub Pages does
const http=require('http'),zlib=require('zlib'),fs=require('fs'),p=require('path'),R=p.join(__dirname,'..');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
// the page only runs scripts its security policy knows, so an edited import map needs its new hash in the same file
function checkPolicy(){
 const h=fs.readFileSync(p.join(R,'index.html'),'utf8'),policy=h.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1];
 if(!policy)throw new Error('index.html has no Content-Security-Policy');
 for(const[,code]of h.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)){
  const want='sha256-'+require('crypto').createHash('sha256').update(code).digest('base64');
  if(!policy.includes("'"+want+"'"))throw new Error("index.html: an inline script does not match the policy. Put '"+want+"' in script-src");
 }
}
module.exports=(port=0,root=R)=>{
 if(root==R)checkPolicy();
 const s=http.createServer((q,a)=>{
  const f=p.normalize(p.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html')));
  if(!f.startsWith(root))return a.writeHead(403).end();
  fs.readFile(f,(e,d)=>{
   if(e)return a.writeHead(404).end();
   // the real relay only takes pages from the real site, so here online play is off. Use ?net=local or ?relay=ws://127.0.0.1:...
   if(root==R&&f==p.join(R,'js/config.js'))d=Buffer.from("export const RELAY_URL='';");
   const h={'content-type':T[p.extname(f)]||'application/octet-stream','cache-control':'no-store'};
   if(/\.(js|css|html)$/.test(f)&&/gzip/.test(q.headers['accept-encoding'])){d=zlib.gzipSync(d,{level:5});h['content-encoding']='gzip'}
   h['content-length']=d.length;a.writeHead(200,h).end(d)})});
 return new Promise(r=>s.listen(port,'127.0.0.1',()=>r(s)))};
if(require.main===module)module.exports(+process.argv[2]||8080).then(s=>console.log('http://127.0.0.1:'+s.address().port));
