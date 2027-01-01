// Limits what one connected stranger can do: how much they send, for whom, and how far fetched it may be.
import{G}from'../core.js';
import{HOST_ONLY,ACTOR}from'./schema.js';
const now=()=>performance.now()/1000;
export class Bucket{
 constructor(rate,burst){this.rate=rate;this.max=this.n=burst;this.t=now()}
 take(k=1){const t=now();this.n=Math.min(this.max,this.n+(t-this.t)*this.rate);this.t=t;if(this.n<k)return false;this.n-=k;return true}}

// events a second and burst, for each player the sender controls
const RATE={shot:[32,40],hit:[60,80],hurt:[60,80],die:[.6,2],spawn:[.6,3],boom:[14,30],status:[12,24],take:[3,6],emote:[1.5,4],veh:[45,60],
 score:[25,60],rebuild:[30,200],chaos:[1,4],chaosgo:[1,4],chaosend:[1,4],crate:[4,20],golden:[4,10],brk:[20,40],nana:[20,60],slap:[6,10],slam:[2,4],over:[.2,2],rematch:[.2,2]};
const SHOTS={minigun:32,flame:32,bees:16,bubble:16,freeze:16,shotgun:8,boomerang:8,glove:8,toaster:10,sniper:4,rpg:6,jam:5,boombox:6,disco:4,plunger:6,piano:2,blackhole:2,nuke:2};
const DMG={nuke:400,piano:400,blackhole:400,rpg:200,sniper:200};      // everything else: 150 a hit
const SPEED=95,SLACK=9;                                              // metres a second, and metres, before a move looks like a teleport

export class Guard{
 constructor(){this.heat=0;this.muted=0;this.seen=-1;this.over=false;this.strikes=0;this.b=new Map();this.fired=new Map();
  this.frames=new Bucket(20,150);this.msgs=new Bucket(200,500);this.bytes=new Bucket(4e4,3e5);this.dmg=new Bucket(450,900)}
 // host runs up to seven bots, so it may say more
 wide(host){if(this.isHost===host)return;this.isHost=host;this.msgs.rate=host?900:200;this.msgs.max=host?1500:500;this.bytes.rate=host?12e4:4e4}
 // a flood only counts once for each second it lasts, so a page waking from sleep is forgiven
 flood(k=1){const s=Math.floor(now());if(s!==this.seen){this.heat=Math.max(0,this.heat-(s-this.seen-1)*.25)+k;this.seen=s;if(this.heat>=3)this.muted=now()+10}}
 bad(k=1){const t=now();this.strikes=Math.max(0,this.strikes-(t-(this.badT??t))*.5)+k;this.badT=t;if(this.strikes>=25)this.muted=t+10}
 // drop for good: kept flooding, or kept sending broken messages
 get out(){return this.heat>=7||this.strikes>=60}
 pass(len){if(!this.bytes.take(len)||!this.frames.take()){this.flood();return false}return now()>=this.muted}
 item(){if(this.msgs.take())return true;this.flood();return false}
 rate(type,who){
  const r=RATE[type];if(!r)return true;
  const k=type+who;let b=this.b.get(k);
  if(!b){if(this.b.size>300)this.b.clear();this.b.set(k,b=new Bucket(...r))}
  return b.take()}
 // true: run it. false: quietly ignore. 'bad': ignore and count against the sender.
 event(t,d,from,isHost){
  if(HOST_ONLY.has(t)&&!isHost)return'bad';
  const who=ACTOR[t]&&d[ACTOR[t]],P=G.players,me=who==null?null:P.get(who);
  if(who!=null){if(!me)return false;if(me.owner!==from)return'bad'}
  if(t==='boom'&&who==null&&!isHost)return false;
 // a big blast needs a big weapon that we saw them use
 if(t==='boom'&&d.r>14&&!isHost&&!(now()-(this.fired.get(who)?.[d.w]??-1e9)<30&&DMG[d.w]))return false;
  if((t==='slap'||t==='slam')&&far(d.p,P.get(from).p,16))return false;
 if(t==='spawn'&&me.bot&&!isHost)return'bad';
  for(const k of['by','to'])if(d[k]!=null&&!P.has(d[k]))return false;
  if((t==='score'||t==='take'||t==='nana')&&!P.has(d.id)||t==='golden'&&d.id&&!P.has(d.id))return false;
  if(!this.rate(t,who||''))return false;
  if(t==='shot'){
   const k=d.w+who;let b=this.b.get(k);if(!b)this.b.set(k,b=new Bucket(SHOTS[d.w]||8,(SHOTS[d.w]||8)+4));
   if(!b.take())return false;
   if(far(d.o,me.p,14))return false;
   this.fired.set(who,{...this.fired.get(who),[d.w]:now()})}
  if(t==='hit'){
   const to=P.get(d.to);if(to.owner!==G.me)return false;
   if(d.by===d.to)return'bad';
   const w=d.w&&Object.hasOwn(SHOTS,d.w);
   if(d.dmg>(w?DMG[d.w]||150:400))return'bad';
   if(w&&!(now()-(this.fired.get(who)?.[d.w]??-1e9)<30))return false;  // never saw them fire it
   if(d.w==='glove'&&dist(me.p,to.p)>18||d.w==='flame'&&dist(me.p,to.p)>32)return false;
   if(!this.dmg.take(d.dmg))return false}
  if(t==='veh'&&d.id&&P.has(d.id)&&P.get(d.id).owner!==from&&!isHost)return'bad';
  return true}
 // is this new position reachable since the last one we accepted?
 move(track,p,t){
  if(!track.ok||t<track.free){track.ok=p;track.at=t;return true}
  const[a,b,c]=track.ok,d=Math.hypot(p[0]-a,p[1]-b,p[2]-c);
  if(d>SLACK+SPEED*Math.min(3,t-track.at))return false;
  track.ok=p;track.at=t;return true}}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),far=(o,p,m)=>Math.hypot(o[0]-p.x,o[1]-p.y,o[2]-p.z)>m;
