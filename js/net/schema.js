// Every message from another player is hostile until it has been through here.
// A rule returns a fresh, checked value, or undefined when the input is bad. Nothing from the wire is passed on by reference.
// Goes up by one with every change to what pages say to each other, or to the lists those numbers point into.
// Pages with different numbers do not play together: the joining one leaves and says who has to refresh
export const PROTOCOL=15;
import{GOALS}from'../options.js';
import{MAPS}from'../maps/list.js';
import{cleanName}from'../names.js';
import{WEAPONS,GUNS,CHARS,FITS}from'../core.js';
import{KINDS}from'../powers.js';
import{IDS,ACTS}from'../zombies/kinds.js';
const own=Object.hasOwn;
const num=(a,b)=>x=>typeof x==='number'&&x>=a&&x<=b?x:undefined;   // NaN and infinities fail both tests
const int=(a,b)=>x=>Number.isInteger(x)&&x>=a&&x<=b?x:undefined;
const bool=x=>x===true||x===1?true:x===false||x===0?false:undefined;
const one=list=>x=>typeof x==='string'&&list.includes(x)?x:undefined;
const nul=f=>x=>x===null?null:f(x);
const or=(...fs)=>x=>{for(const f of fs){const v=f(x);if(v!==undefined)return v}};
const opt=f=>Object.assign(x=>f(x),{opt:true});
const list=(f,max)=>x=>{
 if(!Array.isArray(x)||x.length>max)return;
 const out=[];for(const y of x){const v=f(y);if(v===undefined)return;out.push(v)}return out};
const tuple=(...fs)=>x=>{
 if(!Array.isArray(x)||x.length!==fs.length)return;
 const out=[];for(let i=0;i<fs.length;i++){const v=fs[i](x[i]);if(v===undefined)return;out.push(v)}return out};
const shape=s=>{const keys=Object.entries(s);return x=>{
 if(!x||typeof x!=='object'||Array.isArray(x))return;
 const out={};
 for(const[k,f]of keys){
  if(!own(x,k)||x[k]===undefined){if(f.opt)continue;return}
  const v=f(x[k]);if(v===undefined)return;out[k]=v}
 return out}};
const text=(re,max)=>x=>typeof x==='string'&&x.length<=max&&re.test(x)?x:undefined;

export const WKEYS=Object.keys(WEAPONS),MOVES=['ground','air','slide','climb','jet','slam','ride','swim'],STATUS=['ice','bubble','dance','shrink','burn'];
export const id=text(/^[A-Za-z0-9]{1,24}$/,24);
const weapon=x=>typeof x==='string'&&own(WEAPONS,x)?x:undefined;
const key=x=>typeof x==='string'&&/^([a-z][a-z0-9_]{0,15})?$/i.test(x)&&!(x in Object.prototype)?x:undefined;                       // short made up names such as a chaos event or a cause of death
const pos=tuple(num(-90,90),num(-30,160),num(-90,90)),dir=tuple(num(-1.01,1.01),num(-1.01,1.01),num(-1.01,1.01)),push=tuple(num(-90,90),num(-90,90),num(-90,90));
const seed=num(-4294967296,4294967296),time=num(-10,100000),why=key;
// a skin this page does not know is plain, see skinOf
const SIZES=['s','m','l'];
const skin=int(0,9999),skins=shape(Object.fromEntries(GUNS.map(k=>[k,opt(skin)])));
const look=shape({char:int(0,CHARS.length-1),fit:int(0,FITS.length-1),tag:opt(int(0,99)),title:opt(int(0,99)),skin,skins:opt(skins)});
const name=x=>typeof x==='string'&&x.length<=40&&cleanName(x)||undefined;

// events. by, id and who may send them are checked in guard.js
export const EVENTS={
 shot:shape({id,w:weapon,o:pos,d:dir,s:opt(seed),x:opt(or(num(-1000,1000),bool,id))}),
 hit:shape({to:id,by:id,dmg:num(0,400),w:opt(nul(key)),head:opt(bool),dir:opt(nul(dir)),k:opt(nul(or(num(-90,90),push))),st:opt(one(STATUS)),stT:opt(num(0,20))}),
 hurt:shape({id,by:opt(nul(id)),dmg:num(0,1000),head:opt(bool),hp:num(-1000,1000),p:opt(nul(pos)),w:opt(nul(key)),s:opt(num(0,100))}),
 die:shape({id,by:opt(nul(id)),w:opt(nul(key)),head:opt(bool),p:opt(nul(pos)),dir:opt(nul(push)),f:opt(nul(or(num(-200,200),push,bool)))}),
 spawn:shape({id,p:pos,yaw:opt(num(-1000,1000))}),
 boom:shape({p:pos,r:num(0,30),w:opt(nul(key)),by:opt(nul(id)),s:opt(seed)}),
 status:shape({id,k:one(STATUS),t:num(0,20),by:opt(nul(id))}),
 take:shape({i:int(0,1e6),id}),
 brings:shape({id,l:list(key,24)}),
 pow:shape({i:int(0,4),id:nul(id),g:nul(one(KINDS)),k:one(KINDS),p:pos,t:num(0,30)}),
 emote:shape({id,k:or(int(0,15),key)}),
 // things on the map that react, see js/world/props.js
 prop:shape({i:int(0,254),e:int(0,3),by:opt(nul(id)),s:opt(seed),p:opt(pos),d:opt(dir)}),
 phit:shape({id,i:int(0,254),dmg:num(0,400)}),
 score:shape({id,n:num(-20,50),why:opt(nul(why)),p:opt(nul(pos)),total:opt(num(-1000,10000))}),
 rebuild:shape({b:or(int(0,65535),list(int(0,65535),400)),s:opt(seed)}),
 chaos:shape({k:key,at:opt(time),s:opt(seed),m:opt(seed)}),
 chaosgo:shape({k:key,s:opt(or(seed,nul(id))),id:opt(nul(id))}),
 nana:shape({i:int(0,255),id}),
 slap:shape({p:pos}),
 slam:shape({p:pos,k:num(0,10)}),
 chaosend:shape({k:key}),
 brk:shape({i:list(int(0,65535),64),e:opt(int(0,1023))}),
 crate:shape({i:int(0,1e6),p:pos,k:weapon}),
 golden:shape({id:nul(id),p:opt(nul(pos))}),
 over:shape({ranks:list(shape({id,score:num(-1000,10000),splats:int(0,10000),deaths:int(0,10000),bot:opt(bool),look:opt(look)}),8)}),
 rematch:shape({s:opt(seed)}),
 duelround:shape({n:int(1,40),seed,at:time}),
 duelend:shape({n:int(1,40),win:nul(id),why:one(['splat','time','draw','coin','left'])}),
 // Horror, see js/horror.js
 hround:shape({n:int(1,12),of:int(1,12),seed,m:id,at:time,ids:list(id,8)}),
 hswing:shape({id,to:id}),
 hhit:shape({id,left:int(0,2),p:pos,d:dir}),
 hend:shape({n:int(1,12),win:one(['monster','runners','left','slain'])}),
 hitem:shape({n:int(1,12),i:int(0,15),id}),
 hdo:shape({k:one(['blind','slip','boo','mark','hurt']),id,by:opt(id),hp:opt(num(0,2000))}),
 hshot:shape({id,dmg:num(0,400),p:pos}),
 huse:shape({id,k:one(['bat','peel','lunge','boo','smash','lamp']),p:pos,d:opt(dir),s:opt(seed)}),
 // Zombies, see js/zombies.js. A zombie goes by a number: see pack() there
 zbreak:shape({n:int(1,999),until:time}),
 zwave:shape({n:int(1,999)}),
 zover:shape({n:int(0,999)}),
 zdown:shape({id}),
 zup:shape({id,by:opt(nul(id))}),
 zdie:shape({id,k:one(IDS),p:pos,by:opt(nul(id)),w:opt(nul(key))}),
 zbite:shape({id,dmg:num(0,150),d:dir,k:num(0,30)}),
 zhit:shape({id,z:id,dmg:num(0,400),w:opt(nul(key)),head:opt(bool),d:opt(nul(dir)),k:num(0,45)}),
 zs:shape({t:int(0,5000),l:list(tuple(int(1,1e6),int(0,IDS.length-1),num(-90,90),num(-30,160),num(-90,90),num(-7,7),int(0,ACTS.length-1),int(0,100),int(0,31),int(0,1023)),32)}),
 zspit:shape({id,p:pos,aim:pos,t:num(0,8),rock:bool}),
 zpop:shape({p:pos}),
 zstomp:shape({p:pos}),
 zbag:shape({p:pos,aim:pos,t:num(0,8)}),
 zpull:shape({id,to:id}),
 zzap:shape({p:pos,ids:list(id,8)}),
 veh:shape({i:opt(or(int(0,63),key)),id:opt(nul(id)),k:opt(key),p:opt(pos),v:opt(push),yaw:opt(num(-1000,1000)),pitch:opt(num(-10,10)),by:opt(nul(id)),hp:opt(num(-1000,5000))}),
};
export const HOST_ONLY=new Set(['score','rebuild','chaos','chaosgo','chaosend','nana','crate','golden','over','take','pow','rematch','duelround','duelend','hround','hhit','hend','hitem','hdo','zbreak','zwave','zover','zdown','zup','zdie','zbite','zs','zspit','zpop','zstomp','zbag','zpull','zzap','prop']);
// what only exists in one kind of room
export const MATCH_ONLY=new Set(['chaos','chaosgo','chaosend','nana','crate','golden','take','pow','veh','spawn','over','rematch','brings']),DUEL_ONLY=new Set(['duelround','duelend']);
// Horror has its own, and a few that are good everywhere
export const ZOMBIE_ONLY=new Set(['zbreak','zwave','zover','zdown','zup','zdie','zbite','zhit','zs','zspit','zpop','zstomp','zbag','zpull','zzap']);
// what a match has and Zombies has not: nobody hurts anybody there, and no event comes by
export const NOT_ZOMBIE=new Set(['hit','die','chaos','chaosgo','chaosend','nana','golden','duelround','duelend']);
export const HORROR_ONLY=new Set(['hround','hswing','hhit','hend','hitem','hdo','huse','hshot']),HORROR_TOO=new Set(['shot','boom','score','over','rebuild','emote','slap','slam','brk','rematch','prop','phit']);
// which field names the player that the sender must own
export const ACTOR={shot:'id',hit:'by',hurt:'id',die:'id',spawn:'id',status:'id',emote:'id',brings:'id',boom:'by',hswing:'id',huse:'id',hshot:'id',zhit:'id',phit:'id'};

// control messages of the net module itself
const score3=[num(-1000,10000),int(0,10000),int(0,10000)];
const row=tuple(id,bool,name,look,...score3);                        // id, bot, name, look, score, splats, deaths
const json=(max)=>x=>plain(x,{n:max},0);
const mapId=one(MAPS);
export const LEVELS=['easy','medium','hard'];                       // how good the bots of a room are
const opts=shape({ups:bool,pows:bool,strk:bool,wild:bool,goal:x=>GOALS.includes(x)?x:undefined});   // see js/options.js
export const CONTROL={
 hi:shape({v:int(0,999),n:name,look,rank:opt(int(0,7))}),
 look,
 sync:shape({t:time,end:time,phase:one(['play','results']),rows:list(row,8),golden:nul(id),round:int(0,1e6),bots:bool,opts,level:one(LEVELS),map:mapId,want:one(['',...MAPS]),size:one(SIZES),game:opt(one(['horror','zombie']))}),
 lobby:shape({bots:bool,opts,level:one(LEVELS),map:one(['',...MAPS]),size:one(SIZES),game:opt(one(['horror','zombie']))}),
 init:shape({world:nul(text(/^[\x20-\x7e]*$/,60000)),mods:json(6000)}),
};
// one player in a frame, as a flat list: id (0 = the sender), p, v, yaw, pitch, hp, weapon, move, flags, then maybe the grab point
const ST=[or(id,int(0,0)),num(-90,90),num(-30,160),num(-90,90),num(-90,90),num(-90,90),num(-90,90),num(-10,10),num(-2,2),num(-1000,1000),
 int(0,WKEYS.length-1),int(0,MOVES.length-1),int(0,4095),num(-90,90),num(-30,160),num(-90,90)];
export const STATE=list(x=>{
 if(!Array.isArray(x)||x.length!==13&&x.length!==16)return;
 for(let i=0;i<x.length;i++)if(ST[i](x[i])===undefined)return;
 return[x[0],[x[1],x[2],x[3]],[x[4],x[5],x[6]],x[7],x[8],x[9],x[10],x[11],x[12],x.length===16?[x[13],x[14],x[15]]:null]},8);

// small, shallow, plain data for other modules: no odd keys, no long strings, a limited number of values
function plain(x,left,deep){
 if(--left.n<0||deep>5)return;
 if(x===null||typeof x==='boolean')return x;
 if(typeof x==='number')return Number.isFinite(x)&&Math.abs(x)<1e10?x:undefined;
 if(typeof x==='string')return/^[A-Za-z0-9_]{0,24}$/.test(x)?x:undefined;
 if(typeof x!=='object')return;
 if(Array.isArray(x)){const out=[];for(const y of x){const v=plain(y,left,deep+1);if(v===undefined)return;out.push(v)}return out}
 const out={};
 for(const k of Object.keys(x)){
  if(k==='name')continue;                                           // names are looked up here, never taken from others
  if(!/^[A-Za-z0-9]{1,24}$/.test(k)||k in Object.prototype)return;
  const v=plain(x[k],left,deep+1);if(v===undefined)return;out[k]=v}
 return out}
