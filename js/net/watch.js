// Nobody is in charge here, so the players check each other: the host looks for somebody who never falls,
// and everybody looks for a host whose scores or clock do not fit what they saw happen.
import{G}from'../core.js';
import{Bucket}from'./guard.js';
const now=()=>performance.now()/1000,CARS=['buggy','tank','chopper','boat'];
const SLACK=12,SPLAT=22;                        // points that may be off, and the most one splat can give (5, head 2, crown 10, streak 5)
const SMALL=['assist','crate','power','smash'];

export class Watch{
 constructor(){this.hurts=new Map();this.gifts=new Map();this.saw=new Map();this.cars=new Map();this.round(true)}
 round(first){
  this.base=new Map();this.earned=new Map();this.last=new Map();this.first=true;this.clock=null;this.nanas=0;
  this.gold=new Bucket(1.15,6);this.small=new Bucket(1,14);if(!first)this.hurts.clear()}

 // somebody of `owner` hit a player, and the hit was a fair one. Gives true when that player should have fallen long ago
 hit(d,owner,awake){
  const p=G.players.get(d.to),t=now();
  if(!p||!p.alive||p.dummy||d.by===d.to||G.phase!=='play')return false;
  this.saw.set(d.by+'>'+d.to,t);
  const duel=G.rules?.duel;if(duel&&duel.phase!=='fight')return false;
  if(G.time<(p.safe||0)+.3||p.owner!==p.id||!awake||G.vehicles?.of?.(p.id))return false;
  // one count for each shooter: the player may have blocked one of them, and then does not hear those hits
  const k=d.to+'<'+owner,full=p.king?500:100;let e=this.hurts.get(k);
  if(!e)this.hurts.set(k,e={to:d.to,owner,hp:full+(t-(this.gifts.get(d.to)??-99)<12?100:0),t,missed:0,king:p.king});
  if(p.king&&!e.king)e.hp=full;else if(e.king&&!p.king)e.hp=Math.min(full,e.hp);e.king=p.king;
  if(t-e.t>5&&!duel)e.hp=Math.max(e.hp,Math.min(full,e.hp+20*(t-e.t-5)));
  e.hp-=Math.min(d.dmg,150)*.7;e.t=t;
  if(e.hp>-100)return false;
  e.hp=full;e.missed++;
  let n=0;for(const o of this.hurts.values())if(o.to===d.to&&o.missed>=(duel?2:3)){if(o.owner===G.me)return true;n++}
  return n>1}
 // a shield or a heal: that much more before anybody wonders
 gift(id){this.gifts.set(id,now());for(const e of this.hurts.values())if(e.to===id)e.hp+=100}
 car(by){if(by!=null)this.cars.set(by,now())}
 // who a fallen player says did it, or who it was when they keep quiet about it
 who(d){
  const t=now(),hit=by=>t-(this.saw.get(by+'>'+d.id)??-99);
  if(d.by!=null&&d.by!==d.id)return hit(d.by)<12||CARS.includes(d.w)||t-(this.cars.get(d.by)??-99)<12?d.by:null;
  let best=d.by??null,at=4;
  for(const p of G.players.values())if(p.id!==d.id&&hit(p.id)<at){at=hit(p.id);best=p.id}
  return best}
 died(d){
  const by=d.by!=null&&d.by!==d.id?d.by:this.who(d);
  for(const e of this.hurts.values())if(e.to===d.id){e.hp=100;e.missed=Math.max(0,e.missed-1.5)}
  for(const k of this.saw.keys())if(k.endsWith('>'+d.id))this.saw.delete(k);
  if(by!=null&&by!==d.id)this.earn(by,SPLAT)}
 gone(id){for(const m of[this.gifts,this.base,this.earned,this.last,this.cars])m.delete(id);
  for(const[k,e]of this.hurts)if(e.to===id||e.owner===id)this.hurts.delete(k);
  for(const k of this.saw.keys())if(k.startsWith(id+'>')||k.endsWith('>'+id))this.saw.delete(k)}

 // another host takes over: it must go on from the scores and the clock I know
 host(){
  this.base.clear();this.earned.clear();this.last.clear();this.first=!G.players.size;
  for(const p of G.players.values())this.base.set(p.id,p.score);
  this.clock=document.hidden?null:[G.time,now()]}
 earn(id,n){this.earned.set(id,(this.earned.get(id)||0)+n)}
 chaos(k){this.nanas=k==='banana'?30:0}
 point(d){
  if(d.why==='golden'&&G.players.get(d.id)?.golden&&this.gold.take())this.earn(d.id,1);
  else if(d.why==='banana'&&this.nanas>0){this.nanas--;this.earn(d.id,1)}
  else if(SMALL.includes(d.why)&&d.n>0&&d.n<3&&this.small.take())this.earn(d.id,d.n)}
 // rows of a sync. Gives how badly it does not add up: about one for each splat that nobody saw
 check(rows,time){
  let n=0;
  for(const r of rows){
   const id=r[0],score=r[4];
   if(!this.base.has(id))this.base.set(id,this.first?score:0);
   const over=score-this.base.get(id)-(this.earned.get(id)||0);
   const off=Math.max(over,(this.last.get(id)??score)-score);
   if(off>SLACK){n+=Math.min(3,off/18);this.base.set(id,score);this.earned.set(id,0)}
   this.last.set(id,score)}
  this.first=false;
  const t=now();
  if(!this.clock)this.clock=[time,t];
  else if(time-this.clock[0]>t-this.clock[1]+6){n++;this.clock=[time,t]}
  return n}
 // is it really over?
 fair(ranks){
  let top=0;for(const p of G.players.values())top=Math.max(top,p.score);
  return(G.time>=G.endsAt-5||top>=G.goal-SLACK)&&ranks.every(r=>!G.players.has(r.id)||Math.abs(r.score-G.players.get(r.id).score)<=SLACK)}}
