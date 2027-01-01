// The zombies: monkes gone bad, in loose parts. Each part has its joint at the origin and faces +z, so js/zombies/look.js can
// turn and place it. Colours are the walker's, the other kinds are tinted when drawn
const ZOMBIE=(()=>{
const FUR='#6f8f55',VIOLET='#7a6a92',SKIN='#b3bd8c',DARK='#2a2140',CLOTH='#a35b45',PANTS='#46668a',TOOTH='#fff1c9',GUM='#8a2f55',GOO='#8dff3c',LEAF='#5fb63a',CAP='#e0603a',STEM='#eadcb6',WOOD='#7a5534',STONE='#8d8798';
const two=f=>[-1,1].map(f),ball=(p,r)=>El(p,[r,r,r]);
// patches of the other fur, the same on every bake
const patch=(a,b,k=1)=>(x,y,z)=>Math.sin(x*6.1*k+y*3.3)+Math.sin(y*7.7*k-z*5.2)+Math.sin(z*6.4*k+x*4.1+1.7)>.85?b:a;
const fur=(f,o={})=>P(f,FUR,{r:.8,cf:patch(FUR,VIOLET),...o});
// everything between two heights with a ragged lower edge: clothes are the body a little fatter, cut to this
const band=(lo,hi,rag=.07)=>mk((x,y,z)=>Math.max(y-hi,lo+rag*(Math.sin(x*19+z*7)+Math.sin(z*23-x*5))*.7-y),[-9,-9,-9,9,9,9]);
const cloth=(body,c,lo,hi,holes=[])=>P(Su(.02,In(.02,Of(body,.028),band(lo,hi)),holes),c,{r:.9});
const leaf=(a,dir,l=.22)=>{const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),V(...dir).normalize());return Xf(El([0,l*.6,0],[l*.34,l*.62,.03]),a,q)};
const leaves=list=>P(U(.012,list.map(([a,d,l])=>leaf(a,d,l))),LEAF,{r:.6,cs:.7,cf:patch(LEAF,'#a9d13c',2)});
// a mushroom standing out of a: stem, cap with pale dots
const shroom=(a,dir,s=1)=>{const n=V(...dir).normalize(),b=V(...a).addScaledVector(n,.16*s).toArray(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),n);
 return[P(Cp(a,b,.045*s,.035*s),STEM,{r:.7,cs:.7}),P(Su(.01,Xf(El([0,0,0],[.15*s,.1*s,.15*s]),b,q),Xf(Bx([0,-.12*s,0],[.3*s,.1*s,.3*s],.01),b,q)),CAP,{r:.3,cl:.6,cs:.6}),
  P(U(0,[[0,.095,0],[.09,.06,.04],[-.07,.065,-.06]].map(p=>ball(V(...p).multiplyScalar(s).applyQuaternion(q).add(V(...b)).toArray(),.03*s))),STEM,{cs:.45,nl:1})]};
const drip=(a,l,r=.035)=>U(.03,Tu(.02,[a,[a[0],a[1]-l*.6,a[2]+.01],[a[0]+.01,a[1]-l,a[2]]],[r,r*.4,r*.7]),ball([a[0]+.01,a[1]-l,a[2]],r*1.1));
const goo=f=>P(f,GOO,{r:.15,cl:1,cs:.6,nl:1});
const tooth=(a,b,r=.05)=>Cp(a,b,r,.008);

// ---------- head: heavy brow, one big eye and one small, one ear torn. Joint at the neck
function head(){
 const skull=U(.18,El([0,.56,-.03],[.6,.54,.54]),El([0,.34,.12],[.46,.3,.42]),two(s=>ball([s*.34,.32,.28],.17)));
 const muzzle=U(.1,El([0,.31,.42],[.4,.2,.28]),El([.02,.38,.52],[.22,.15,.19]));
 const brow=U(.09,Tu(.07,[[-.54,.64,.28],[-.36,.82,.5],[-.08,.72,.6]],[.07,.12,.09]),Tu(.07,[[.06,.68,.6],[.3,.72,.55],[.52,.55,.3]],[.08,.1,.06]));
 const socket=[El([-.23,.55,.52],[.215,.2,.2]),El([.25,.52,.55],[.14,.12,.16])];
 const nose=two(s=>El([s*.075,.4,.72],[.035,.055,.06]));
 const face=Su(.04,U(.08,skull,muzzle,brow),socket,nose,El([0,.1,.5],[.34,.15,.34]));
 const skin=(x,y,z)=>{const d=Math.min(Math.hypot(x+.23,y-.55)-.2,Math.hypot(x-.25,y-.52)-.13);if(z>.3&&d<.05)return DARK;
  return z>.28&&y<.78&&Math.hypot(x*1.1,y-.4)<.43?SKIN:patch(FUR,VIOLET)(x,y,z)};
 const ear=(s,torn)=>{const c=[s*.65,.56,-.02],f=Su(.02,Xf(El([0,0,0],[.22,.25,.08]),c,[0,s*.35,0]),torn?[ball([s*.86,.68,0],.14),ball([s*.84,.4,0],.07)]:[]);
  return[fur(Su(.03,f,Xf(El([0,0,0],[.13,.15,.07]),[s*.66,.56,.07],[0,s*.35,0]))),P(In(.02,f,Xf(El([0,0,0],[.14,.16,.08]),[s*.65,.56,.06],[0,s*.35,0])),'#c98a8f',{r:.7,nl:1,cs:.7})]};
 return[P(face,FUR,{r:.8,cf:skin}),...ear(-1,0),...ear(1,1),
  P(ball([-.23,.55,.48],.175),'#fff04a',{e:1,cf:(x,y,z)=>Math.hypot(x+.23,y-.55)>.13?'#ffb627':'#fff04a'}),
  P(ball([.25,.52,.52],.095),'#ff9c2e',{e:1,cs:.6}),
  P(U(0,El([-.2,.54,.65],[.035,.06,.025]),ball([.24,.52,.615],.022)),'#241030',{e:1,cs:.45,nl:1}),
  // upper teeth and the dark of the mouth
  P(In(.02,El([0,.17,.42],[.3,.09,.24]),skull),'#3a0d28',{r:.4,nl:1}),
  P(U(.02,tooth([-.2,.2,.66],[-.23,.07,.7],.055),tooth([-.03,.2,.7],[-.02,.1,.73],.04),tooth([.17,.2,.67],[.2,.11,.69],.045)),TOOTH,{r:.25,cl:.8,cs:.55}),
  // a few wild hairs, a leaf and a mushroom that moved in
  fur(U(.04,[[-.16,1.02,.1,-.32,1.3,.02],[0,1.06,0,.05,1.4,-.1],[.14,1.02,.06,.36,1.22,0],[-.1,1,-.22,-.16,1.2,-.44],[.18,.94,-.28,.3,1.08,-.52]].map(([a,b,c,d,e,f])=>Cp([a,b,c],[d,e,f],.08,.008))),{cs:.8}),
  leaves([[[.3,.98,-.05],[.7,.8,.1],.3],[[.34,.94,-.1],[1,.1,-.4],.22]]),...shroom([-.42,.9,-.1],[-.6,1,0],1.15),
  goo(drip([.24,.17,.64],.14,.028))];
}
// ---------- jaw: hangs crooked. Joint at the back of the mouth
function jaw(){
 const bone=U(.07,two(s=>Tu(.05,[[s*.34,.04,.02],[s*.26,-.08,.26],[s*.1+.04,-.11,.48]],[.075,.095,.09])),El([.04,-.12,.44],[.2,.08,.14]));
 return[P(Su(.04,bone,El([0,.06,.28],[.24,.1,.24])),SKIN,{r:.6}),P(In(.02,Of(El([0,.06,.28],[.24,.1,.24]),.014),bone),'#5a1838',{r:.4,nl:1}),
  P(Tu(.03,[[0,-.06,.16],[.02,-.04,.34],[.08,-.09,.52]],[.09,.085,.03]),GUM,{r:.2,cl:1,cs:.7}),
  P(U(.02,tooth([-.16,-.06,.47],[-.18,.11,.48],.055),tooth([.08,-.08,.54],[.07,.03,.56],.038),tooth([.23,-.05,.42],[.27,.08,.43],.045)),TOOTH,{r:.25,cl:.8,cs:.55}),
  goo(drip([.1,-.18,.46],.2,.033))];
}
// ---------- body: hunched, in a torn shirt and shorts. Joint at the hips
function body(){
 const torso=U(.2,El([0,.1,0],[.34,.24,.26]),El([0,.4,.06],[.34,.3,.28]),El([0,.74,.04],[.48,.34,.32]),El([0,.86,-.14],[.36,.3,.28]),two(s=>ball([s*.4,.86,0],.18)),Cp([0,.9,.04],[0,1.1,.16],.2,.16));
 return[fur(torso),P(In(.02,Of(torso,.012),El([0,.44,.34],[.24,.36,.2])),SKIN,{r:.8,nl:1}),
  cloth(torso,CLOTH,.38,.98,[ball([.2,.62,.36],.12),ball([-.34,.9,-.22],.13),El([0,1.08,.18],[.24,.2,.24])]),
  cloth(torso,PANTS,-.12,.22),
  fur(U(.06,ball([-.4,.99,-.06],.13),ball([-.27,1.03,-.16],.1)),{cf:patch('#93b53c','#6f9a34',3),cs:.8}),
  leaves([[[-.46,1.02,0],[-.7,.8,.2],.26],[[-.38,1.08,-.12],[-.1,1,-.5],.22],[[.16,.98,-.36],[.4,.6,-1],.26]]),
  ...shroom([.4,.98,-.08],[.5,1,-.2]),...shroom([.24,.88,-.36],[.2,.5,-1],.75)];
}
// ---------- arm: long and bent, one piece with a big hand. Joint at the shoulder
function arm(){
 const limb=U(.08,Tu(.07,[[0,0,0],[0,-.52,-.09],[0,-1,.14]],[.15,.115,.13]),ball([0,0,0],.17));
 const hand=U(.06,El([0,-1.14,.2],[.17,.15,.14]),[-1,0,1].map(i=>Tu(.03,[[i*.1,-1.22,.24],[i*.13,-1.4,.3],[i*.12,-1.45,.42]],[.065,.055,.04])),Tu(.03,[[-.13,-1.1,.25],[-.17,-1.18,.38]],[.06,.035]));
 return[fur(Su(.01,limb,ball([.13,-.76,.06],.05))),P(hand,SKIN,{r:.7}),cloth(limb,CLOTH,-.34,.2),
  P(U(0,[-1,0,1].map(i=>Cp([i*.12,-1.43,.39],[i*.12,-1.47,.49],.032,.006))),DARK,{r:.4,nl:1}),
  fur(U(.03,[[0,-.5,-.14,.04,-.64,-.3],[-.06,-.46,-.1,-.2,-.56,-.22],[0,-.9,.04,.02,-1.02,-.1]].map(([a,b,c,d,e,f])=>Cp([a,b,c],[d,e,f],.07,.006))),{cs:.8})];
}
// ---------- leg: short and crooked with a flat foot. Joint at the hip, the sole is .95 below
function leg(){
 const limb=Tu(.08,[[0,0,0],[0,-.42,.11],[0,-.8,-.02]],[.18,.125,.105]);
 return[fur(limb),cloth(limb,PANTS,-.5,.2,[ball([0,-.4,.25],.1)]),P(U(.05,El([0,-.85,.1],[.17,.1,.25]),[-1,0,1].map(i=>ball([i*.1,-.88,.33-Math.abs(i)*.04],.07))),SKIN,{r:.7}),
  P(U(0,[-1,0,1].map(i=>El([i*.11,-.86,.39-Math.abs(i)*.04],[.035,.028,.035]))),DARK,{r:.5,nl:1}),
  // a patch sewn on, crooked
  P(In(.01,Of(limb,.055),Xf(Bx([0,0,0],[.09,.085,.2],.02),[.05,-.2,.18],[0,0,.35])),'#c98a3c',{r:.9})];
}
// ---------- the big one: shoulders like a wall, a small waist
function brute(){
 const torso=U(.24,El([0,.12,0],[.44,.28,.34]),El([0,.55,.06],[.54,.4,.42]),El([0,.98,.02],[.82,.48,.46]),El([0,1.22,-.2],[.6,.42,.4]),two(s=>ball([s*.74,1.16,0],.33)),Cp([0,1.2,.1],[0,1.4,.28],.27,.22));
 const strap=two(s=>Tu(.02,[[s*.3,.42,.5],[s*.44,1.1,.52],[s*.42,1.52,0],[s*.24,1.1,-.6],[s*.18,.4,-.4]],.085));
 return[fur(torso),P(In(.02,Of(torso,.014),El([0,.72,.46],[.44,.52,.26])),SKIN,{r:.8,nl:1}),
  cloth(torso,PANTS,-.14,.5),P(In(.02,Of(torso,.035),U(0,strap)),PANTS,{r:.9}),P(U(0,two(s=>ball([s*.33,.52,.52],.07))),'#ffc93c',{r:.3,m:.6,cs:.6}),
  fur(U(.08,ball([.66,1.46,-.1],.2),ball([.46,1.52,-.24],.17),ball([.78,1.3,-.22],.16)),{cf:patch('#93b53c','#6f9a34',3)}),
  leaves([[[.7,1.6,-.05],[.6,1,.2],.36],[[.86,1.4,-.14],[1,.4,-.2],.3],[[-.2,1.4,-.5],[-.4,.7,-1],.38],[[.1,1.44,-.52],[.3,1,-.8],.32]]),
  ...shroom([-.6,1.44,-.12],[-.4,1,-.1],1.7),...shroom([-.8,1.3,-.22],[-1,.8,-.3],1.15),...shroom([-.4,1.46,-.3],[0,1,-.6],1)];
}
// its arm, with a fist that drags
function fist(){
 const limb=U(.14,ball([0,0,0],.27),Tu(.12,[[0,0,0],[0,-.55,-.1],[0,-1,.12]],[.25,.19,.31]));
 const hand=U(.07,El([0,-1.24,.18],[.34,.28,.3]),[-1.5,-.5,.5,1.5].map(i=>Tu(.04,[[i*.15,-1.3,.36],[i*.16,-1.5,.36],[i*.15,-1.52,.18]],[.095,.09,.075])),Tu(.04,[[-.28,-1.14,.28],[-.3,-1.3,.46],[-.16,-1.4,.5]],[.11,.09,.065]));
 return[fur(limb),P(hand,SKIN,{r:.7}),P(In(.02,Of(limb,.03),mk((x,y,z)=>Math.abs(y+.78)-.09,[-9,-9,-9,9,9,9])),WOOD,{r:.8}),
  fur(U(.04,[[0,-.52,-.24,.06,-.74,-.48],[-.12,-.48,-.2,-.32,-.66,-.36],[.12,-.4,-.2,.3,-.52,-.38]].map(([a,b,c,d,e,f])=>Cp([a,b,c],[d,e,f],.12,.008))),{cs:.8})];
}
// ---------- popper: a round bag of goo about to give way
function pod(){
 const bag=U(.16,El([0,.52,.04],[.76,.72,.7]),El([0,1,.06],[.36,.24,.32]),[[-.5,.86,.3],[.55,.3,.34],[.2,1.02,-.44],[-.58,.26,-.2]].map(p=>ball(p,.2)));
 const warts=[[.52,.86,.36,.14],[-.6,.5,.42,.16],[.14,.2,.72,.12],[.7,.52,-.1,.13],[-.2,.72,-.66,.17],[.42,.38,-.6,.12],[-.34,1.08,.28,.09]];
 const crack=U(0,[[[-.1,.98,.56],[.02,.74,.72],[-.16,.54,.75],[.04,.34,.72]],[[.02,.74,.72],[.28,.66,.66],[.44,.44,.6]],[[-.16,.54,.75],[-.4,.5,.62]]].map(p=>Tu(0,p,.045)));
 return[P(bag,FUR,{r:.5,cl:.4,cf:patch('#8c9c4e',VIOLET)}),cloth(bag,CLOTH,-.1,.36,[El([0,.4,.72],[.3,.3,.3])]),
  P(U(.03,warts.map(([x,y,z,r])=>ball([x,y,z],r))),'#c9d84a',{r:.2,cl:1}),
  P(U(0,warts.map(([x,y,z,r])=>ball(V(x,y-.52,z-.04).setLength(r*.75).add(V(x,y,z)).toArray(),r*.42))),GOO,{e:1,cs:.6,nl:1}),
  P(In(.01,Of(bag,.016),crack),GOO,{e:1,cs:.6,nl:1}),
  leaves([[[-.16,1.14,-.16],[-.6,1,-.5],.28],[[.26,1.08,-.2],[.7,.7,-.3],.24]]),...shroom([.6,.92,-.14],[.8,.8,-.2],1.1)];
}
// ---------- what only one kind wears. Joints as the head's, except the cheeks (the mouth) and the rock (its middle)
const crest=()=>[P(U(.04,[0,1,2,3,4,5].map(i=>{const a=.72-i*.46,y=.56+Math.cos(a)*.48,z=-.03+Math.sin(a)*.48,l=.66-Math.abs(i-2)*.07,x=i%2*.07-.035;return Cp([x,y,z],[x*3,y+Math.cos(a-.35)*l,z+Math.sin(a-.35)*l],.13,.008)})),'#e2622f',{r:.6,cf:patch('#e2622f','#ffb03a',2)})];
const cheeks=()=>[P(U(.08,two(s=>ball([s*.34,0,.02],.22)),El([0,-.2,0],[.22,.17,.18])),'#a8d83c',{r:.15,cl:1,cf:patch('#a8d83c','#7fae3a',2)}),
 P(U(0,two(s=>ball([s*.44,.06,.18],.055))),GOO,{e:1,cs:.5,nl:1}),goo(drip([0,-.32,.12],.2,.04))];
function crown(){
 const antler=two(s=>[Tu(.05,[[s*.34,.94,0],[s*.66,1.28,-.04],[s*.74,1.7,.06]],[.13,.08,.02]),Tu(.03,[[s*.6,1.22,-.03],[s*.98,1.4,.06],[s*1.12,1.66,.1]],[.07,.045,.012]),Tu(.02,[[s*.68,1.46,0],[s*.48,1.68,-.06]],[.05,.012])]).flat();
 return[P(U(.04,antler),WOOD,{r:.8}),P(To([0,.94,-.03],[0,1,.12],.42,.08),'#5b4a2c',{r:.9}),
  P(U(0,[-.24,0,.24].map(x=>Cp([x,.98,.38-x*x],[x*1.25,1.24-Math.abs(x)*.5,.44-x*x],.07,.006))),STEM,{r:.4,cl:.4,cs:.7}),
  leaves([[[.74,1.68,.06],[.3,1,0],.28],[[-1.1,1.64,.1],[-.6,1,.2],.26],[[-.48,1.66,-.06],[.4,1,0],.22],[[.62,1.24,-.06],[1,.2,-.5],.24]]),...shroom([-.5,1.08,.02],[-.3,1,.5],.9)];
}
// a broken lump of paving: flat snapped faces with bright edges, moss on the shoulder, two chips still hanging on
const lump=Su(0,U(.08,El([0,0,0],[.46,.4,.43]),ball([.16,.12,.1],.26),ball([-.2,-.1,-.08],.27)),[[[1,.35,.25],.4],[[-.8,.6,.35],.36],[[.1,1,-.2],.36],[[-.3,-.25,1],.37],[[.25,-1,.1],.3],[[-1,-.35,-.4],.39],[[.4,.2,-1],.38],[[.7,-.5,.7],.41]].map(([n,h])=>Pl(n.map(v=>-v),-h)));
const rock=()=>[P(lump,STONE,{r:.6,cl:.25,cf:(x,y,z)=>y<-.16?'#625b74':patch(STONE,'#a9a3b6',1.4)(x,y,z)}),
 P(Di(In(.03,Of(lump,.028),mk((x,y,z)=>.2-y+.25*x+.06*Math.sin(x*15)+.05*Math.sin(z*17),[-9,-9,-9,9,9,9])),(x,y,z)=>.012*Math.sin(x*29)*Math.sin(z*31),.02),'#93b53c',{r:.9,cf:patch('#93b53c','#6f9a34',3)}),
 P(U(0,ball([.4,-.22,.22],.09),ball([-.38,.2,.26],.075)),'#a9a3b6',{r:.6})];
const blob=()=>[P(U(.1,ball([0,0,0],.26),ball([.16,.11,-.08],.13),ball([-.17,-.07,-.12],.12),ball([.02,-.18,.1],.11),ball([0,.07,-.35],.085),ball([-.04,0,-.52],.05)),GOO,{e:1,cf:(x,y,z)=>y>.13?'#d6ff5a':y<-.1-.05*Math.sin(x*11+z*7)?'#52c41a':GOO}),
 P(U(0,ball([.1,.17,.17],.07),ball([-.16,.11,.17],.035)),'#f4ffd0',{e:1,cs:.6,nl:1}),
 P(U(0,ball([-.09,-.05,.22],.055),ball([.17,-.09,.12],.04),ball([.09,.05,-.28],.04)),'#2f8f22',{e:1,cs:.7,nl:1})];
// name: parts, cell, triangles, width of the ink line
const q={head:[head,.03,600,.03],jaw:[jaw,.022,220,.025],body:[body,.03,780],arm:[arm,.027,320],leg:[leg,.027,210],brute:[brute,.038,1500,.035],fist:[fist,.032,500],pod:[pod,.034,800,.035],
 crest:[crest,.026,150],cheeks:[cheeks,.028,200],crown:[crown,.026,700],rock:[rock,.028,520],goo:[blob,.028,340]};
const out={};for(const[k,[f,cell,tris,ink]]of Object.entries(q))out['zombie_'+k]=[f,cell,tris,ink||.028];
return out})();
