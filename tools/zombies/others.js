// The spitter and the popper: heads (and the popper's body) of their own
(()=>{
const ball=(p,r)=>El(p,[r,r,r]),two=f=>[-1,1].map(f),A=ZBASE.a;
const GOO='#8dff3c',DARK='#1c0f26',TOOTH='#fff3cc',WHITE='#f6f2e4',INKC='#241a38';
const drip=(a,l,r=.035)=>P(U(.03,Tu(.02,[a,[a[0],a[1]-l*.6,a[2]+.01],[a[0]+.01,a[1]-l,a[2]]],[r,r*.5,r*.7]),ball([a[0]+.01,a[1]-l,a[2]],r*1.2)),GOO,{r:.15,cl:1,nl:1,cs:.7});

// ---------- spitter: a wide flat toad head, eyes up on two knobs, a round funnel of a mouth. Its cheek sacs swell as a part of their own
const SKIN='#7fa83c',PALE='#c8d878',WART='#5a7a28';
function spitterhead(){
 const skull=U(.14,El([0,.4,-.02],[.68,.34,.5]),two(s=>ball([s*.36,.74,.12],.23)),El([0,.28,.3],[.4,.22,.3]));
 const pipe=U(.04,Cp([0,.32,.42],[0,.34,.86],.17,.22));
 const solid=Su(.02,U(.09,skull,pipe),El([0,.34,.95],[.17,.15,.2]));
 return[P(solid,SKIN,{r:.35,cl:.6}),
  P(To([0,.34,.88],[0,0,1],.2,.065),'#c2456a',{r:.25,cl:1,cs:.8}),P(El([0,.34,.76],[.16,.14,.05]),DARK,{r:.8,nl:1}),
  P(U(0,two(s=>ball([s*.38,.77,.24],.17))),'#ffe14a',{r:.15,cl:1,cs:.7}),P(U(0,two(s=>El([s*.39,.77,.4],[.035,.11,.03]))),DARK,{r:.2,nl:1,cs:.45}),
  P(U(0,[[-.2,.72,-.24,.08],[.14,.74,-.12,.06],[.44,.5,-.3,.09],[-.5,.5,-.2,.07],[.02,.7,-.38,.07]].map(([x,y,z,r])=>ball([x,y,z],r))),WART,{r:.5}),
  drip([0,.16,.9],.2,.04)];
}
const spitterjaw=()=>{const chin=Su(.03,El([0,-.07,.26],[.4,.1,.3]),El([0,.05,.3],[.3,.09,.26]));
 return[P(chin,PALE,{r:.35,cl:.5}),drip([.14,-.13,.5],.16,.03)]};
const spittercheeks=()=>[P(U(.08,two(s=>ball([s*.38,0,0],.23)),El([0,-.2,-.02],[.24,.18,.2])),'#b8e04a',{r:.15,cl:1,cf:(x,y,z)=>Math.sin(x*13+y*9)*Math.sin(z*11+y*7)>.35?'#8fbf34':'#b8e04a'})];

// ---------- popper: a little round head sunk on the bag, grinning with its mouth stitched shut, a blister on a stalk like a fuse
function popperhead(){
 const skull=U(.12,ball([0,.56,0],.47),two(s=>ball([s*.22,.4,.2],.24)));
 const mouth=Tu(0,[[-.32,.4,.4],[-.17,.3,.47],[0,.27,.49],[.17,.3,.47],[.32,.4,.4]],.055);
 return[P(Su(.02,skull,two(s=>ball([s*.18,.66,.45],.13)),mouth),'#d99a6a',{r:.3,cl:.6}),
  P(U(0,two(s=>ball([s*.18,.66,.37],.125))),WHITE,{r:.15,cl:1,cs:.7}),P(U(0,ball([-.17,.66,.5],.035),ball([.2,.68,.49],.055)),DARK,{r:.2,nl:1,cs:.4}),
  P(In(.01,Of(skull,-.035),Of(mouth,.03)),DARK,{r:.8,nl:1,cs:.6}),
  P(U(0,[-.22,-.075,.075,.22].map(x=>{const y=.27+x*x*1.3,z=.49-x*x*.8;return Cp([x+.02,y+.09,z-.01],[x-.02,y-.09,z-.01],.022)})),INKC,{r:.6,nl:1,cs:.5}),
  P(Tu(.03,[[0,.98,0],[.06,1.2,-.02],[.2,1.3,.02]],[.08,.05,.045]),'#7a4a6a',{r:.5}),
  P(ball([.3,1.34,.04],.17),'#d4e34a',{r:.2,cl:1}),P(ball([.36,1.39,.14],.07),GOO,{e:1,nl:1,cs:.6})];
}
const popperpod=()=>{
 const bag=U(.16,El([0,.52,.04],[.76,.72,.7]),El([0,1,.06],[.36,.24,.32]),[[-.5,.86,.3],[.55,.3,.34],[.2,1.02,-.44],[-.58,.26,-.2]].map(p=>ball(p,.2)));
 const warts=[[.52,.86,.36,.15],[-.6,.5,.42,.17],[.16,.24,.74,.14],[.72,.52,-.1,.14],[-.2,.72,-.68,.18],[.44,.38,-.6,.13],[-.36,1.08,.28,.1]];
 const hem=mk((x,y,z)=>Math.max(y-.36-.08*Math.sin(Math.atan2(x,z)*7),-.5-y),[-9,-9,-9,9,9,9]);
 return[P(bag,'#c97a8a',{r:.3,cl:.6}),P(In(.01,Of(bag,.03),hem),'#1f6fe0',{r:.9}),
  P(U(.03,warts.map(([x,y,z,r])=>ball([x,y,z],r))),'#d4e34a',{r:.2,cl:1}),
  P(U(0,warts.map(([x,y,z,r])=>ball(V(x,y-.52,z-.04).setLength(r*.75).add(V(x,y,z)).toArray(),r*.42))),GOO,{e:1,cs:.6,nl:1})];
};

ZADD('others',{spitterhead:[spitterhead,.028,950],spitterjaw:[spitterjaw,.022,220],spittercheeks:[spittercheeks,.028,200],
 popperhead:[popperhead,.024,900],popperpod:[popperpod,.032,1000,.035]});
})();
