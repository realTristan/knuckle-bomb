// node dev/serve.js [port]  static server
const http=require('http'),fs=require('fs'),p=require('path'),R=p.join(__dirname,'..');const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg'};
module.exports=(port=0)=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=p.normalize(p.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html')));if(!f.startsWith(R))return a.writeHead(403).end();fs.readFile(f,(e,d)=>e?a.writeHead(404).end():a.writeHead(200,{'content-type':T[p.extname(f)]||'application/octet-stream','cache-control':'no-store'}).end(d))}).listen(port,'127.0.0.1',()=>r(s))});
if(require.main===module)module.exports(+process.argv[2]||8080).then(s=>console.log('http://127.0.0.1:'+s.address().port));
