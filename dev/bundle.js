// node dev/bundle.js <folder that has esbuild in node_modules>   makes dist/: the whole game with one plain script and online play off
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),OUT=path.join(R,'dist');
const esbuild=require(path.resolve(process.argv[2]||'.','node_modules/esbuild'));
(async()=>{
 fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT);
 await esbuild.build({entryPoints:[path.join(R,'js/main.js')],outfile:path.join(OUT,'game.js'),bundle:true,minify:true,format:'iife',target:'es2022',charset:'utf8',
  alias:{three:path.join(R,'lib/three.module.min.js')},legalComments:'inline',logLevel:'warning',
  plugins:[{name:'no-net',setup(b){b.onLoad({filter:/[\\/]js[\\/]config\.js$/},()=>({contents:"export const RELAY_URL='';"}))}}]});
 const html=fs.readFileSync(path.join(R,'index.html'),'utf8')
  .replace(/<script type="importmap">[^]*?<\/script>\s*/,'').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\s*/,'').replace(/<link rel="modulepreload"[^>]*>\s*/g,'')
  .replace('<script type="module" src="js/main.js"></script>','<script src="game.js"></script>');
 if(/type="(module|importmap)"/.test(html)||!html.includes('src="game.js"'))throw Error('index.html changed, adjust dev/bundle.js');
 fs.writeFileSync(path.join(OUT,'index.html'),html);
 fs.copyFileSync(path.join(R,'style.css'),path.join(OUT,'style.css'));fs.copyFileSync(path.join(R,'road.css'),path.join(OUT,'road.css'));fs.copyFileSync(path.join(R,'menu.css'),path.join(OUT,'menu.css'));fs.cpSync(path.join(R,'art'),path.join(OUT,'art'),{recursive:true});fs.copyFileSync(path.join(R,'LICENSES.md'),path.join(OUT,'LICENSES.md'));
 fs.cpSync(path.join(R,'lib/fonts'),path.join(OUT,'lib/fonts'),{recursive:true});
 // the meshes stay separate files next to the page, and the browser check runs first
 fs.cpSync(path.join(R,'js/data'),path.join(OUT,'js/data'),{recursive:true});fs.copyFileSync(path.join(R,'js/check.js'),path.join(OUT,'js/check.js'));
 console.log('dist/game.js '+(fs.statSync(path.join(OUT,'game.js')).size/1e6).toFixed(1)+' MB')})().catch(e=>{console.error(e.message);process.exit(1)});
