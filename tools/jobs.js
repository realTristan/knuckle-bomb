// Every mesh the game loads: key -> parts function, cell size, shade reach, triangle budget, options
function JOBS(){const J={},job=(k,parts,cell,ao,tris=3500,o={})=>J[k]={parts,cell,ao,tris,o};
 const heavy={nuke:4500,disco:4500,boombox:4500,toaster:4500,freeze:4500,bubble:4500,bees:6000};
 for(const k in GUNS)job(k,GUNS[k],.026,.05,heavy[k]||4000,{cull:.025});
 if(typeof PROPS=='object')for(const k in PROPS)job(k,PROPS[k][0],PROPS[k][1],PROPS[k][1]*2,PROPS[k][2],{cull:.025});
 if(typeof BEAST=='object')for(const k in BEAST)job(k,BEAST[k][0],BEAST[k][1],.06,BEAST[k][2],{cull:.03,...BEAST[k][3]});
 if(typeof ZOMBIE=='object')for(const k in ZOMBIE)job(k,ZOMBIE[k][0],ZOMBIE[k][1],.06,ZOMBIE[k][2],{cull:.03,hid:.007,ink:ZOMBIE[k][3]});
 if(typeof BODIES=='function')BODIES(job);
 return J}
