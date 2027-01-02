// The zombies: loose parts, each with its joint at the origin and facing +z, so src/zombies/look.ts can turn and place them.
// The sculpts are in tools/zombies/: a.js, b.js, c.js are the three looks, the other files are the other kinds. Here is what
// they all use. How to add one: see the ZADD lines there
const ZOMBIE={},ZBASE={};
// name 'crawler' and part 'head' make the mesh zombie_crawler_head. part: [sculpt, cell, triangles, ink width]
const ZADD=(name,parts)=>{const b=name&&(ZBASE[name]=ZBASE[name]||{});for(const[k,[f,cell,tris,ink]]of Object.entries(parts)){if(b)b[k]=f;ZOMBIE['zombie_'+(name?name+'_':'')+k]=[f,cell,tris,ink||.028]}};
// another look's part in other colours
const ZPAINT=(list,map)=>list.map(q=>map[q.c]?{...q,c:map[q.c]}:q);

// ---------- what flies: a lump of paving the chief throws and the spitter's goo. Both are turned round their middle
(()=>{
const ball=(p,r)=>El(p,[r,r,r]),GOO='#8dff3c';
// flat snapped faces with bright edges, two chips still hanging on
const STONE='#8d8798';
const lump=Su(0,U(.08,El([0,0,0],[.46,.4,.43]),ball([.16,.12,.1],.26),ball([-.2,-.1,-.08],.27)),[[[1,.35,.25],.4],[[-.8,.6,.35],.36],[[.1,1,-.2],.36],[[-.3,-.25,1],.37],[[.25,-1,.1],.3],[[-1,-.35,-.4],.39],[[.4,.2,-1],.38],[[.7,-.5,.7],.41]].map(([n,h])=>Pl(n.map(v=>-v),-h)));
const rock=()=>[P(lump,STONE,{r:.6,cl:.25,cf:(x,y,z)=>y<-.16?'#625b74':Math.sin(x*11+y*5)*Math.sin(z*9)>.3?'#a9a3b6':STONE}),
 P(Di(In(.03,Of(lump,.028),mk((x,y,z)=>.2-y+.25*x+.06*Math.sin(x*15)+.05*Math.sin(z*17),[-9,-9,-9,9,9,9])),(x,y,z)=>.012*Math.sin(x*29)*Math.sin(z*31),.02),'#4a4456',{r:.9}),
 P(U(0,ball([.4,-.22,.22],.09),ball([-.38,.2,.26],.075)),'#a9a3b6',{r:.6})];
const blob=()=>[P(U(.1,ball([0,0,0],.26),ball([.16,.11,-.08],.13),ball([-.17,-.07,-.12],.12),ball([.02,-.18,.1],.11),ball([0,.07,-.35],.085),ball([-.04,0,-.52],.05)),GOO,{e:1,cf:(x,y,z)=>y>.13?'#d6ff5a':y<-.1-.05*Math.sin(x*11+z*7)?'#52c41a':GOO}),
 P(U(0,ball([.1,.17,.17],.07),ball([-.16,.11,.17],.035)),'#f4ffd0',{e:1,cs:.6,nl:1}),
 P(U(0,ball([-.09,-.05,.22],.055),ball([.17,-.09,.12],.04),ball([.09,.05,-.28],.04)),'#2f8f22',{e:1,cs:.7,nl:1})];
ZADD('',{rock:[rock,.028,520],goo:[blob,.028,340]});
})();
