// The eight zombies of the four areas: look A's body in other clothes, each with a head of its own. Things of theirs that
// move apart from the body (case, lids, sleep, crackle, heap, puddle) are parts of their own, see js/zombies/bodies/areas.js
(()=>{
const A=ZBASE.a,ball=(p,r)=>El(p,[r,r,r]),two=f=>[-1,1].map(f);
const ring=(c,R,r,flat=1)=>mk((x,y,z)=>Math.hypot(Math.hypot(x-c[0],(z-c[2])/flat)-R,y-c[1])-r,[c[0]-R-r,c[1]-r,c[2]-(R+r)*flat,c[0]+R+r,c[1]+r,c[2]+(R+r)*flat]);
const loop=(c,R,r)=>To(c,[0,0,1],R,r);
const GOLD='#ffc93c',INKC='#241a38',MUD='#7a5232',MUD2='#5b3a22',STEEL='#aab4c8',RED='#e8323c',HAZ='#ffd21f',OOZE='#8dff3c',PALE='#cfeaff',TOOTH='#fff1c9';
const metal={r:.3,m:.8},gloss={r:.35,cl:.6},glows={e:1},fine={cs:.7};
// A's colours by name, to swap them
const dress=(hood,jeans,more={})=>({'#1f6fe0':hood[0],'#163f8c':hood[1],'#1652b0':hood[1],'#3a3358':jeans,...more});
const skinned=(fur,flesh,teal)=>({'#5c3626':fur,'#8e7cb4':flesh,'#6fae9f':teal});
const porter=dress(['#d62f45','#8f1f30'],'#2b2a55'),pyjamas=dress(['#8cc6ff','#5b8fd0'],'#78aef2',{'#d8202e':'#5a6fe0'}),
 drab=dress(['#5d6b52','#3f4a38'],'#54473c'),can=dress(['#4f6f8f','#33495f'],'#4a4456'),
 mud={...dress(['#6d6246','#4c4430'],'#4c4636',{'#d8202e':MUD2,'#f6f2e4':'#a98d68'}),...skinned(MUD,MUD2,'#a98d68')},
 spook={...dress(['#a9bdf2','#7f93d0'],'#a9bdf2',{'#f6f2e4':'#fff','#2c0616':'#33406a','#1c0f26':'#33406a','#7a1020':'#7f93d0','#93152c':'#7f93d0','#34040f':'#33406a','#3d2450':'#4d5c96','#3b2414':'#7f93d0'}),...skinned('#b9c4ff',PALE,'#f4fbff')},
 burnt=dress(['#3d4a6b','#2c3350'],'#2c3350'),
 haz=dress([HAZ,'#c79a10'],HAZ,{'#3b2414':INKC,'#d8202e':'#33304a'}),sick=skinned('#79c93a','#4fae4a','#d4f78a');
const head=(map,more)=>()=>[...ZPAINT(A.bare(),map),...more()];
const body=(map,more=()=>[])=>()=>[...ZPAINT(A.hoodie(),map),...more()];
const arm=(map,more=()=>[])=>()=>[...ZPAINT(A.sleeve(),map),...more()];
const leg=(map,more=()=>[])=>()=>[...ZPAINT(A.jeans(),map),...more()];

// ---------- porter: a bellhop, gold buttons and braid, pillbox cap with a strap
const porterhead=head({},()=>[
 P(Su(.01,U(.03,Cp([.04,1.04,-.02],[.07,1.36,-.06],.33,.34)),Bx([0,.86,0],[.6,.17,.6],0),Bx([0,1.68,0],[.6,.24,.6],0)),'#d62f45',{r:.6}),
 P(ring([.05,1.11,-.03],.34,.045),GOLD,metal),P(ball([.07,1.47,-.06],.08),GOLD,metal),
 P(Tu(.02,[[-.3,1.08,.06],[-.56,.72,.3],[-.44,.3,.52],[-.14,.06,.74],[0,.04,.76]],.03),INKC,fine)]);
const porterbody=body(porter,()=>[P(U(0,[.44,.62,.8].flatMap(y=>[-.14,.14].map(x=>ball([x,y,.36+(y-.44)*.08],.055)))),GOLD,{r:.3,m:1,cs:.6}),
 P(U(.04,two(s=>El([s*.47,1.08,0],[.22,.075,.22]))),GOLD,metal)]);
const porterarm=arm(porter,()=>[P(ring([0,-.5,-.07],.16,.045),GOLD,metal)]);
const portercase=()=>[P(Bx([0,-.42,0],[.17,.33,.5],.1),'#a8642f',gloss),
 P(U(0,[-.27,.27].map(z=>Bx([0,-.42,z],[.185,.345,.055],.02))),'#5a3418',{r:.6}),
 P(Tu(.03,[[0,-.1,-.16],[0,.02,-.1],[0,.02,.1],[0,-.1,.16]],.04),INKC),
 P(El([-.17,-.34,.02],[.03,.13,.13]),'#7fd8ff',fine),P(El([.17,-.52,-.1],[.03,.1,.14]),GOLD,fine),
 // a sock that did not make it in
 P(Tu(.03,[[0,-.7,.46],[0,-.84,.58],[0,-.8,.72]],[.05,.07,.05]),'#f1f6ff',fine)];

// ---------- sleeper: pyjamas and a long floppy night cap
const sleeperhead=head({},()=>[
 P(Tu(.1,[[0,1.04,-.05],[.14,1.42,-.16],[.54,1.54,-.2],[.9,1.26,-.14],[1.0,.84,-.06]],[.42,.25,.14,.09,.05]),'#5a6fe0',{r:.9}),
 P(ring([0,1.03,-.04],.43,.09),'#f1f6ff',{r:.9}),P(ball([1.02,.72,-.05],.16),'#f1f6ff',{r:.9})]);
const sleeperbody=body(pyjamas,()=>[P(U(0,[.34,.56,.78].map(y=>ball([0,y,.38+(y-.34)*.06],.055))),'#f1f6ff',{cs:.6}),
 P(U(.03,two(s=>Cp([0,.94,.38],[s*.24,1.1,.28],.05,.085))),'#f1f6ff',fine)]);
const sleeperlids=()=>[P(U(0,In(ball([-.23,.55,.5],.19),Bx([-.23,.55,.7],[.22,.22,.2],0)),In(ball([.25,.54,.52],.16),Bx([.25,.54,.72],[.18,.18,.19],0))),'#8e7cb4',{cs:.7}),
 P(U(0,Cp([-.36,.52,.685],[-.1,.52,.685],.022),Cp([.14,.52,.68],[.36,.52,.68],.02)),INKC,{nl:1,cs:.55})];
const sleeperz=()=>[P(U(0,Cp([-.17,.17,0],[.17,.17,0],.055),Cp([.17,.17,0],[-.17,-.17,0],.055),Cp([-.17,-.17,0],[.17,-.17,0],.055)),'#dff1ff',{e:1,cs:.7})];

// ---------- ironhead: a car door held in front, a dented bucket jammed on with a slot to see through
const tinhead=head({},()=>{
 const pot=In(.01,Cp([0,.5,-.04],[.04,1.46,-.1],.72,.44),Bx([0,1.12,0],[.9,.66,.9],0)),slot=Bx([0,.56,.6],[.4,.07,.4],.04);
 return[P(Su(.02,pot,slot),STEEL,metal),P(Bx([0,.56,.38],[.37,.075,.05],.02),INKC,{nl:1,cs:.9}),
  P(ring([0,.47,-.04],.72,.06),STEEL,metal),P(ring([.02,1.22,-.07],.56,.035),'#77829a',metal),
  P(U(0,two(s=>ball([s*.2,.57,.5],.07))),'#ffd21f',{e:1,nl:1,cs:.6}),
  P(Tu(.02,[[-.64,.6,0],[-.66,.25,.22],[-.4,.02,.46],[0,-.03,.52]],.028),'#77829a',fine)]});
const tinbody=body(can,()=>[
 P(Su(.03,U(.04,Bx([0,.28,.68],[.7,.52,.075],.06),Bx([0,.84,.66],[.62,.34,.06],.2)),Bx([0,.86,.66],[.46,.22,.3],.12)),'#4f8fbf',metal),
 P(U(0,El([.14,.14,.752],[.17,.13,.02]),El([.24,.08,.752],[.1,.09,.02]),El([-.56,-.12,.752],[.12,.1,.02])),'#a8582a',fine),
 P(Bx([0,.5,.755],[.7,.035,.02],.015),STEEL,metal),P(Bx([.42,.34,.77],[.15,.045,.04],.03),STEEL,metal),
 P(U(.03,Cp([-.64,.64,.7],[-.86,.7,.74],.04),El([-.92,.74,.74],[.13,.1,.09])),'#4f8fbf',metal),
 P(U(0,[-.55,.55].flatMap(x=>[-.13,.38].map(y=>ball([x,y,.76],.04)))),INKC,fine),
 P(Tu(0,[[-.3,1.04,.72],[-.22,.9,.72],[-.34,.78,.72]],.016),'#dff6ff',fine)]);

// ---------- magnet: a horseshoe magnet as tall as it is on its back, and on its head a copper coil with everything stuck to it
const magnethead=head({},()=>[
 P(Cp([0,.96,-.05],[0,1.16,-.06],.46,.4),'#5d6378',metal),
 P(U(0,[1.22,1.36,1.5].map((y,i)=>ring([0,y,-.06],.3-i*.04,.085))),'#e0782a',{r:.3,m:.7,cs:.8}),
 P(Cp([0,1.15,-.06],[0,1.72,-.06],.11,.09),RED,gloss),P(ball([0,1.84,-.06],.17),'#7fd8ff',glows),
 // two spoons, a fork and nails that came to it
 P(U(.02,Cp([-.44,.9,.3],[-.96,1.16,.36],.035),El([-1.04,1.2,.37],[.15,.1,.05]),Cp([.42,.86,.34],[.92,.98,.5],.035),El([.99,1.0,.52],[.11,.14,.05])),STEEL,metal),
 P(U(0,[[-.6,.5,.28,-1,.42,.34],[.56,.36,.36,.9,.22,.5],[-.2,1.08,.4,-.34,1.34,.7],[.24,1.04,.42,.44,1.26,.72]].map(([a,b,c,d,e,f])=>U(0,Cp([a,b,c],[d,e,f],.028),ball([d,e,f],.07)))),'#c9a24a',metal)]);
const magnetbody=body(drab,()=>[
 P(Tu(.06,[[-.72,1.82,-.52],[-.7,.92,-.52],[-.46,.52,-.52],[0,.38,-.52],[.46,.52,-.52],[.7,.92,-.52],[.72,1.82,-.52]],.19),RED,gloss),
 P(U(0,two(s=>Cp([s*.72,1.84,-.52],[s*.725,2.14,-.52],.2))),'#dfe6f2',metal),
 P(U(.02,two(s=>Tu(.02,[[s*.4,.7,-.42],[s*.46,1.08,-.06],[s*.3,.82,.34],[-s*.18,.4,.36]],.055))),INKC),
 P(U(.02,loop([-.72,1.46,-.32],.11,.038),Cp([.62,1.2,-.34],[.94,1.52,-.3],.035),El([.98,1.57,-.3],[.09,.11,.04])),'#c9a24a',metal)]);

// ---------- digger: caked in mud, a miner's helmet with a lamp, shovels where its hands were
const diggerhead=head(mud,()=>{
 const dome=In(.01,El([0,.96,-.04],[.68,.5,.66]),Pl([0,-1,0],-.96));
 return[P(U(.03,dome,ring([0,.98,-.04],.66,.07)),'#e8932a',{r:.35,cl:.5}),
  P(Cp([0,1.18,.48],[0,1.2,.72],.17,.21),'#5d6378',metal),P(ball([0,1.2,.72],.16),'#fff6a8',{e:1,nl:1}),
  P(Tu(.02,[[.5,1.14,.1],[.74,1.3,.14],[.86,1.16,.2],[.82,1.02,.24]],[.07,.065,.06,.05]),'#f08a9b',gloss)]});
const diggerbody=body(mud,()=>[P(U(.06,ball([.44,1.04,-.04],.17),ball([-.42,1.02,.02],.2),ball([-.16,.92,-.36],.19)),MUD2,{r:.9})]);
const diggerarm=arm(mud,()=>[
 P(U(.06,Bx([0,-1.4,.29],[.3,.18,.08],.04),Cp([-.17,-1.52,.31],[0,-1.9,.36],.12,.025),Cp([.17,-1.52,.31],[0,-1.9,.36],.12,.025),El([0,-1.58,.32],[.23,.23,.07])),STEEL,metal),
 P(U(.03,Cp([0,-.98,.14],[0,-1.24,.25],.18,.12),Bx([0,-1.22,.27],[.19,.06,.14],.03)),'#a8743c',{r:.7})]);
const diggermound=()=>[P(U(.12,El([0,0,0],[.85,.34,.85]),ball([.3,.2,.2],.22),ball([-.34,.16,-.1],.26),ball([0,.24,-.3],.2)),MUD,{r:.9,cf:(x,y,z)=>Math.sin(x*9)*Math.sin(z*11)>.25?MUD2:MUD}),
 P(U(0,ball([.72,.12,.42],.13),ball([-.66,.1,.56],.1),ball([-.2,.12,-.84],.12)),MUD2,{r:.9})];

// ---------- ghost: washed out, see-through (the drawing does that), its hair drawn up into a wisp, a wisp for legs
const ghosthead=head(spook,()=>[P(Tu(.08,[[0,1.04,-.08],[.02,1.42,-.14],[-.16,1.66,-.32],[-.06,1.64,-.56],[.06,1.5,-.6]],[.34,.2,.11,.05,.02]),PALE,{r:.9})]);
const ghostbody=body(spook,()=>[P(Tu(.14,[[0,.14,0],[0,-.22,-.04],[.14,-.5,-.2],[-.08,-.72,-.48],[.06,-.74,-.82]],[.38,.3,.18,.09,.03]),PALE,{r:.9})]);
const ghostarm=arm(spook),ghostjaw=()=>ZPAINT(A.jaw(),spook);

// ---------- sparky: wound up in cables, hair on end, a live bulb screwed into its head
const sparkyhead=head(burnt,()=>[
 P(U(.05,[[-.6,1.34,0],[-.36,1.64,.08],[0,1.74,-.04],[.34,1.6,.04],[-.24,1.5,-.46],[.24,1.48,-.48]].map(([x,y,z])=>Cp([x*.4,1,z*.4],[x,y,z],.12,.012))),'#e9e4ff',{r:.7,cs:.8}),
 P(Cp([.38,1,.14],[.56,1.16,.2],.09),STEEL,metal),P(ball([.66,1.32,.25],.19),'#fff27a',glows)]);
const sparkybody=body(burnt,()=>[
 P(U(0,Tu(.02,[[-.46,.95,.22],[-.14,.78,.44],[.28,.62,.4],[.48,.52,0],[.22,.44,-.36],[-.3,.36,-.3],[-.44,.26,.1],[-.1,.18,.34],[.34,.24,.24]],.06)),'#2b2740',gloss),
 P(Tu(.02,[[-.3,.7,-.36],[-.72,1.24,-.3],[-.86,1.62,-.06],[-.6,1.4,.16],[-.38,.98,.22]],.05),'#2b2740',gloss),
 P(Tu(.02,[[.34,.24,.24],[.62,.04,.3],[.72,-.34,.34]],.05),'#ffb627',gloss),
 P(Bx([.74,-.46,.34],[.11,.13,.08],.04),'#ffb627',gloss),P(U(0,[-.045,.045].map(x=>Cp([.74+x,-.58,.34],[.74+x,-.72,.34],.025))),STEEL,{m:1,cs:.6})]);
const sparkyarm=arm(burnt,()=>[P(U(.01,[-.62,-.8].map((y,i)=>ring([0,y,-.05+i*.04],.17,.045))),'#2b2740',{cl:1,cs:.8})]);
const sparkyzap=()=>[P(U(0,[0,1,2,3,4].map(i=>{const a=i*1.257+.3,c=Math.cos(a),s=Math.sin(a),at=(r,side)=>[c*r-s*side,s*r+c*side,Math.sin(i*2.4)*r*.5];
 return Tu(0,[at(.55,0),at(.75,.14),at(.9,-.08),at(1.15,.05)],[.05,.045,.035,.012])})),'#fff9a8',{e:1,cs:.7})];

// ---------- glow: a hazmat suit gone wrong: hood, air tanks, ooze getting out everywhere
const glowhead=head(sick,()=>[
 P(Su(.03,El([0,.62,-.08],[.84,.8,.74]),El([0,.58,-.06],[.72,.68,.66]),El([0,.47,.64],[.62,.58,.58]),Bx([0,-.18,0],[1,.36,1],0)),HAZ,gloss),
 P(loop([0,.52,.5],.6,.065),INKC),P(Cp([-.5,.92,.44],[-.24,.72,.78],.02),'#dff6ff',{e:1,cs:.5}),
 P(U(.05,ball([.36,1.3,.14],.12),Cp([.38,1.28,.2],[.5,1.02,.42],.06,.035)),OOZE,{e:1,cs:.7})]);
const glowbody=body(haz,()=>[
 P(U(.06,two(s=>Cp([s*.2,.42,-.46],[s*.2,1,-.54],.17))),'#e8edf5',metal),
 P(U(.03,two(s=>Tu(.02,[[s*.2,1.14,-.52],[s*.52,1.24,-.24],[s*.3,1.12,.26]],.055))),INKC),
 P(ring([0,.22,.01],.38,.065,.8),INKC),P(Bx([0,.22,.35],[.11,.085,.05],.03),STEEL,metal),
 P(U(.06,El([-.18,.66,.36],[.15,.12,.08]),Cp([-.2,.62,.38],[-.22,.36,.38],.05,.035),ball([-.22,.3,.38],.055),El([-.34,.94,.28],[.1,.08,.08])),OOZE,glows)]);
const glowarm=arm(haz,()=>[P(ring([0,-.96,.09],.17,.055),INKC,fine),P(U(.04,ball([.12,-.44,0],.08),Cp([.13,-.46,0],[.14,-.68,.02],.045,.03)),OOZE,{e:1,cs:.7})]);
const glowpuddle=()=>[P(U(.25,El([0,0,0],[1,.055,.9]),El([.8,0,.5],[.4,.05,.36]),El([-.76,0,-.42],[.46,.05,.4]),El([-.5,0,.74],[.3,.045,.3]),ball([1.3,0,-.4],.11)),OOZE,{e:1,cs:1.4}),
 P(U(0,ball([.3,.04,.18],.09),ball([-.36,.04,-.06],.065),ball([.02,.04,-.44],.05)),'#e4ff9a',{e:1,cs:.8})];

const H=f=>[f,.028,1050],B=f=>[f,.03,900],R=f=>[f,.028,420],L=f=>[f,.028,270];
ZADD('areas',{porterhead:H(porterhead),porterbody:B(porterbody),porterarm:R(porterarm),porterleg:L(leg(porter)),portercase:[portercase,.03,300],
 sleeperhead:H(sleeperhead),sleeperbody:B(sleeperbody),sleeperarm:R(arm(pyjamas)),sleeperleg:L(leg(pyjamas)),sleeperlids:[sleeperlids,.022,160],sleeperz:[sleeperz,.025,80],
 tinhead:H(tinhead),tinbody:B(tinbody),tinarm:R(arm(can)),tinleg:L(leg(can)),
 magnethead:H(magnethead),magnetbody:B(magnetbody),magnetarm:R(arm(drab)),magnetleg:L(leg(drab)),
 diggerhead:H(diggerhead),diggerbody:B(diggerbody),diggerarm:R(diggerarm),diggerleg:L(leg(mud)),diggermound:[diggermound,.06,260],
 ghosthead:H(ghosthead),ghostbody:B(ghostbody),ghostarm:R(ghostarm),ghostjaw:[ghostjaw,.022,220],
 sparkyhead:H(sparkyhead),sparkybody:B(sparkybody),sparkyarm:R(sparkyarm),sparkyleg:L(leg(burnt)),sparkyzap:[sparkyzap,.03,160],
 glowhead:H(glowhead),glowbody:B(glowbody),glowarm:R(glowarm),glowleg:L(leg(haz)),glowpuddle:[glowpuddle,.05,300]});
})();
