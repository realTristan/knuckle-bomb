import * as THREE from 'three';
import{G,makePlayer,rr}from'./core.js';import{TIME,HEAT}from'./toon.js';import'./assets.js';
// each module exports init(G) and optionally update(G,dt) and reset(G). A module that fails to load is skipped so the rest still runs.
const ORDER=['input','world','fx','audio','player','vehicles','weapons','monkes','bots','rules','chaos','ui','locker','net'],M={};
const q=new URLSearchParams(location.search),skip=(q.get('skip')||'').split(',');
const gl=G.gl=new THREE.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,powerPreference:'high-performance'});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;
const scene=G.scene=new THREE.Scene(),cam=G.cam=new THREE.PerspectiveCamera(85,1,.08,420);scene.add(cam);
G.dpr=Math.min(devicePixelRatio||1,1.5);
function size(){G.W=innerWidth;G.H=innerHeight;gl.setPixelRatio(G.dpr);gl.setSize(G.W,G.H,false);cam.aspect=G.W/G.H;cam.updateProjectionMatrix();G.local('resize')}addEventListener('resize',size);
const errs={},guard=(n,f,...a)=>{try{return M[n]?.[f]?.(G,...a)}catch(e){if(!(errs[n]>3)){errs[n]=(errs[n]||0)+1;console.error(n+'.'+f,e)}}};
// start a match or practice. opts:{online,name}. Called by ui and net.
G.start=(mode,o={})=>{for(const[id]of G.players)if(id!=G.me||true)G.local('gone',{id});G.players.clear();G.mode=mode;G.phase='play';G.time=0;G.endsAt=mode=='match'?300:1e9;G.slow=1;G.freeze=0;const d=G.save.data;
 G.players.set(G.me,makePlayer({id:G.me,name:d.name||'You',look:{char:d.char,fit:d.fit,skin:d.skin},load:[...d.load],w:d.load[0]}));
 for(const n of ORDER)guard(n,'reset',mode);G.setScreen(null);G.local('started',{mode})};
G.leave=()=>{for(const[id]of G.players)G.local('gone',{id});G.players.clear();G.mode='menu';G.phase='play';for(const n of ORDER)guard(n,'reset','menu');G.setScreen('home');G.local('left')};
// exactly one screen is ever open, so nothing can overlap
G.setScreen=s=>{G.screen=s;G.local('screen',{s})};
let last=performance.now(),acc=0,ema=16,good=0;
function frame(t){requestAnimationFrame(frame);const ms=t-last,raw=Math.min(.05,ms/1000);last=t;ema+=(ms-ema)*.05;G.fps=1000/ema;
 if((acc+=raw)>1&&!document.hidden){acc=0;if(ema>20&&G.dpr>.6){G.dpr=Math.max(.6,G.dpr-.15);size()}else if(ema<17.4&&G.dpr<Math.min(devicePixelRatio||1,1.5)&&++good>6){good=0;G.dpr=Math.min(G.dpr+.1,1.5);size()}}
 if(G._slowT>0&&(G._slowT-=raw)<=0)G.slow=1;G.freeze-=raw;// offline, pausing stops the world. Online it cannot
 const held=!G.online&&G.mode!='menu'&&(G.screen=='pause'||G.screen=='settings'),dt=held||G.freeze>0?0:raw*G.slow;G.raw=raw;G.dt=dt;if(G.mode!='menu'&&G.phase=='play'&&!(G.locker?.active&&!G.online))G.time+=dt;TIME.value=t/1000;
 if(G.locker?.active){for(const n of G.online?ORDER:['audio','net'])if(n!='locker')guard(n,'update',G.online?dt:raw);guard('locker','update',raw);return}
 for(const n of ORDER)if(n!='locker')guard(n,'update',dt);gl.render(scene,cam)}
(async()=>{G.save.load();const bar=document.querySelector('#bootbar i');await G.assets.load(k=>bar.style.width=k*100+'%');
 for(const n of ORDER)if(!skip.includes(n))try{M[n]=await import('./'+n+'.js');await guard(n,'init')}catch(e){console.error('module '+n,e)}
 size();document.getElementById('boot').remove();window.G=G;G.setScreen('home');requestAnimationFrame(frame);G.ready=true;G.local('ready');if(q.get('mode'))G.start(q.get('mode'))})();
