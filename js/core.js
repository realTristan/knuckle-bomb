import * as THREE from 'three';
import a from'./guns/a.names.js';
import b from'./guns/b.names.js';
import c from'./guns/c.names.js';
import d from'./guns/d.names.js';
import e from'./guns/e.names.js';
import f from'./guns/f.names.js';
import { ALL, ORDER, drawn } from './skins/index.js';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,rr=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
export const arr=v=>[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)],vec=a=>V(a[0],a[1],a[2]);
export const rng=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const PAL={ink:'#1c1230',panel:'#231a3a',yel:'#ffcb1f',pink:'#ee2f78',blue:'#2f6df6',orange:'#ff8a1e',purple:'#7c3df0',green:'#35c46a',cyan:'#4be1ff',cream:'#fff6e6'};
const L={};
// G is the whole game. Modules hang their public functions on it: G.world, G.fx, G.audio...
export const G={V,PAL,
 me:'me',isHost:true,online:false,            // my client id, whether I run the match
 players:new Map(),                           // id -> Player (see makePlayer)
 mode:'menu',phase:'play',screen:'home',      // menu|match|practice, play|results, home|locker|join|settings|pause|results|null
 time:0,dt:0,endsAt:0,goal:150,slow:1,freeze:0,// time = match clock in seconds (host synced)
 mapId:'city',air:1,                          // the map, and how strong gravity is there
 grav:1,                                     // the same, with moon gravity and the like on top
 scene:null,cam:null,gl:null,W:1,H:1,dpr:1,
 input:null,world:null,player:null,weapons:null,vehicles:null,monkes:null,bots:null,rules:null,chaos:null,fx:null,audio:null,ui:null,locker:null,net:null,assets:null,save:null,
 on(t,f){(L[t]||(L[t]=[])).push(f)},
 // run handlers here only
 local(t,d={},from=G.me){for(const f of L[t]||[])try{f(d,from)}catch(e){console.error('handler '+t,e)}},
 // run handlers here now AND on every other client. Data must be plain JSON.
 send(t,d={}){G.local(t,d,G.me);if(G.online&&G.net)G.net.broadcast(t,d)},
 mine:p=>!!p&&p.owner===G.me,                 // do I simulate this player (me, or a bot if I host)
 self:()=>G.players.get(G.me),
 canPlay:()=>G.mode!='menu'&&G.phase=='play'&&!G.screen,
 hitstop(s){if(!G.online)G.freeze=Math.max(G.freeze,s*G.save.data.set.freeze)},
 slowmo(k,s){if(!G.online){G.slow=k;G._slowT=s}},
};
export function makePlayer(o){return Object.assign({id:'',name:'Monke',bot:false,dummy:false,owner:G.me,
 p:V(),v:V(),yaw:0,pitch:0,                   // p = feet. yaw 0 looks along -z. eye is p.y + eye
 eye:2.3,r:.62,h:2.9,scale:1,                 // body size, multiply by scale
 hp:100,maxHp:100,alive:true,ground:false,jet:false,fuel:1,stun:0,
 look:{char:0,fit:0,skin:0},                  // char 0..3, outfit 0..5, weapon skin, a number in SKINS. skins: {gun:skin} for guns that have their own
 w:'minigun',load:['minigun','rpg','shotgun'],ammo:{},power:null,
 score:0,splats:0,deaths:0,streak:0,meter:0,crown:false,golden:false,
 st:{},                                       // status effects: name -> G.time when it ends (ice, bubble, dance, shrink, burn)
 lastHit:null,lastHitT:0,respawnAt:0,firing:false,
},o)}
// saved progress, in this browser only
// bananas = all you ever earned, own = what is yours, see road.js. Splats, wins and the rest are only numbers to look at
const VERSION=2,DEF={v:VERSION,name:'',char:0,fit:0,skin:0,skins:{},load:['minigun','shotgun','boomerang'],bananas:0,own:[],splats:0,wins:0,matches:0,best:0,set:{vol:.8,music:.6,sens:1,shake:1,freeze:1,fov:85,invert:false,pad:'',aim:'auto',autofire:false,quality:'auto'}};
G.save={data:structuredClone(DEF),load(){try{let d=JSON.parse(localStorage.getItem('knucklebomb')||'{}');if(d?.v!==VERSION)d={nameIx:d?.nameIx,set:d?.set};G.save.data={...structuredClone(DEF),...d,set:{...DEF.set,...d.set}}}catch{}return G.save.data},write(){try{localStorage.setItem('knucklebomb',JSON.stringify(G.save.data))}catch{}}};
// name and rank: how far down the reward road it waits (road.js sets the price)
// skins: the number of a skin is its place in js/skins/index.js. SHELF has those you can wear, common ones first
export const SKINS=ALL.map(s=>[s.name,s.rank]),SHELF=ORDER;
export const FITS=[['Street',0],['Banana',1],['Dino',3],['Space monke',10],['King',30],['Lava monke',100]];
export const CHARS=[['Tank Top','#2f6df6'],['Fuse','#ee2f78'],['Shades','#7c3df0'],['Boom Boom','#ff8a1e']];
// every weapon. power weapons come from crates and the banana meter, one use each
export const WEAPONS={
 minigun:{n:'Minigun'},rpg:{n:'RPG'},shotgun:{n:'Double barrel'},sniper:{n:'Sniper'},glove:{n:'Spring glove'},boomerang:{n:'Nanarang'},
 jam:{n:'Walking jam'},bees:{n:'Bee blaster'},flame:{n:'Hot sauce'},freeze:{n:'Brain freeze'},toaster:{n:'Toaster'},bubble:{n:'Bubble blaster'},
 plunger:{n:'Plunger hook'},boombox:{n:'Boom box'},disco:{n:'Disco bomb'},
 piano:{n:'Piano strike',power:1},blackhole:{n:'Pocket black hole',power:1},nuke:{n:'Mini nuke',power:1},
 // the packs in js/guns
 ...a,...b,...c,...d,...e,...f};
export const GUNS=Object.keys(WEAPONS).filter(k=>!WEAPONS[k].power);
// the skin on one gun. Those without one of their own take the one picked last. One this page does not know is plain
export const skinOf=(l,w)=>{const s=l?.skins?.[w]??l?.skin;return drawn(s)?s:0};
