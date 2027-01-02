// Mini Me: one of the three that fall out of the big one. All head, stitched down the middle where they came apart, and it
// has made off with a tie that reaches the floor
(()=>{
const{two,ball,where,slab,cut,OVAL,front,torn,through}=ZK1,A=ZBASE.a;
const FUR='#5c3626',FLESH='#8e7cb4',TEAL='#6fae9f',SHIRT='#f6f2e4',TIE='#e8232f',STRIPE='#ffc814',SHORTS='#2f6ad0',INKY='#241a38',PINK='#f0608a',PINK2='#b83464',STITCH='#241a38',WHITE='#f6f2e4',TAG='#f6f2e4';
// ---------- head: look A's with one eye far too big, tongue out, the seam, a sprout of hair, a dummy head behind one ear
function head(){
 const L=ZK1.head({},.2),skull=U(.16,El([0,.6,-.04],[.61,.55,.54]),El([0,.37,.08],[.52,.33,.44]),U(.1,El([0,.3,.4],[.5,.22,.3]),El([0,.38,.5],[.24,.15,.22])));
 // the seam: a raw line over the top from brow to nape, laced shut
 const line=[],n=16,at=t=>{const a=-.25+t*2.9,d=[0,Math.cos(a-.5),Math.sin(.5-a)];let r=1.1;while(r>.2&&skull.d(.06*Math.sin(t*19),.55+d[1]*r,d[2]*r)>0)r-=.004;return[.06*Math.sin(t*19),.55+d[1]*(r+.012),d[2]*(r+.012)]};
 for(let i=0;i<=n;i++)line.push(at(i/n));
 L.push(P(Tu(0,line,.032),PINK2,{r:.5,cs:.65,nl:1}));
 L.push(P(U(0,[1,3,5,7,9,11,13,15].map(i=>{const[x,y,z]=line[i];return Cp([x-.11,y,z],[x+.11,y,z],.027)})),STITCH,{r:.7,cs:.55}));
 // a sprout on top
 L.push(P(U(.03,Tu(.03,[[-.1,1.06,.08],[-.14,1.34,.12],[-.34,1.46,.14],[-.46,1.36,.14]],[.1,.06,.035,.012]),Tu(.03,[[.06,1.08,.04],[.12,1.32,.04],[.3,1.38,.06]],[.08,.045,.012])),FUR,{r:.85,cs:.8}));
 return L;
}
// the jaw: A's chin with the tongue right out, hanging to one side
function jaw(){
 const t=Tu(.05,[[.08,.02,.36],[.17,.01,.54],[.26,-.08,.62],[.3,-.2,.62]],[.065,.075,.085,.075]),flat=mk((x,y,z)=>t.d(x,y,z),t.b);
 return[...ZK1.jaw(),P(flat,PINK,{r:.25,cl:1,cs:.75})];
}
// ---------- a very small body in a very small shirt
const TRUNK=()=>U(.16,El([0,.12,0],[.33,.22,.27]),El([0,.38,.02],[.34,.27,.28]),two(s=>ball([s*.28,.5,0],.16)),Cp([0,.52,0],[0,.74,.07],.18,.16));
function body(){
 const T=TRUNK();
 const L=cut(T,[[slab(.28,.72),SHIRT,.032,{r:.85}],[slab(-.3,.28),SHORTS,.028,{r:.9}],[slab(.22,.31),'#3b2414',.046,{r:.6,cs:.7}]],FLESH,{r:.75});
 L.push(P(U(.01,two(s=>Cp([s*.04,.66,.31],[s*.24,.72,.21],.045,.085))),SHIRT,{r:.9,cs:.65}));
 // the tie: knotted under the chin, down past the knees
 const tie=Xf(U(0,Poly([[-.075,.62],[.075,.62],[.2,-.38],[0,-.6],[-.2,-.38]],.045,.022)),[0,0,.43],[-.06,0,0]);
 const bands=mk((x,y,z)=>Math.abs(((y+x*.8+9)%.28)-.14)-.045,[-9,-9,-9,9,9,9]);
 L.push(...cut(tie,[[bands,STRIPE,.005,{r:.6,nl:1,cs:.65}]],TIE,{r:.6,cs:.7}),P(Bx([0,.65,.38],[.095,.07,.07],.045),TIE,{r:.6,cs:.65}));
 // a name sticker
 L.push(P(In(0,Of(T,.05),through(Bx([.22,.48,0],[.1,.075,1],.015),.05,1)),TAG,{r:.9,cs:.6}),
  P(In(0,Of(T,.062),through(Bx([.22,.525,0],[.1,.028,1],.005),.05,1)),TIE,{r:.9,nl:1,cs:.5}),
  P(Tu(0,[[.17,.49],[.2,.44],[.22,.47],[.25,.43],[.28,.47]].map(([x,y])=>[x,y,front(T,x,y)+.07]),.014),INKY,{r:.8,nl:1,cs:.45}));
 return L;
}
const paint={'#1f6fe0':SHIRT,'#163f8c':'#c9d2e6'},legs={'#3a3358':SHORTS,'#d8202e':'#ff8a1c'};
ZADD('mite',{head:[head,.026,1100],jaw:[jaw,.022,340,.024],body:[body,.026,750],arm:[()=>ZPAINT(A.arm(),paint),.028,300],leg:[()=>ZPAINT(A.leg(),legs),.028,290]});
})();
