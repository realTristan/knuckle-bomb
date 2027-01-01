// Weapon pack e: blades and saws. Same toolbox as parts.js.
// A mesh called katana_charm moves on its own, cleaver.blade flies, knives_left is for the left hand.
const PACK=(()=>{
 const H=1.5708,WHITE='#ffffff',RED='#e3271c',GOLD={r:.22,m:.6,cl:.8},SHINY={r:.12,cl:1},KEEN={r:.14,m:.9,cl:1,sk:1},OILY={r:.12,m:.5,cl:1,sk:1};
 const both=f=>U(0,[-1,1].map(f)),flip=(f,y=0)=>mk((x,a,z)=>f.d(x,2*y-a,z),[f.b[0],2*y-f.b[4],f.b[2],f.b[3],2*y-f.b[1],f.b[5]]);
 // a flat outline seen from the side, points are [z, y]
 const side=(pts,h,r=.015,p=[0,0,0])=>Xf(Poly(pts,h,r),p,[0,-H,0]);
 const steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
 // how far from a line of points [z, y]
 const away=L=>(y,z)=>{let m=9;for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((z-a)*u+(y-b)*v)/(u*u+v*v)));m=Math.min(m,Math.hypot(z-a-u*t,y-b-v*t))}return m};
 // steel that gets thin towards its edge L
 const wedge=(pts,L,h=.05,k=.3,r=.01)=>{const q=away(L),b=side(pts,h,r);return In(.004,b,mk((x,y,z)=>(Math.abs(x)-Math.min(h,.017+k*q(y,z)))*.9,b.b))};
 // bright at the edge, a dark line, then the flat
 const ground=(L,flat,w=.06,wave=()=>0,line='#8b97bd')=>{const q=away(L),f=typeof flat=='function'?flat:()=>flat;return(x,y,z)=>{const d=q(y,z)-w-wave(z,y);return d<0?WHITE:d<.02?line:f(x,y,z)}};
 const slot=(z0,z1,y,r)=>Cp([0,y,z0],[0,y,z1],r);
 const through=(y,z,r)=>Cy([-.4,y,z],[.4,y,z],r,.005);

 // ---- a butterfly knife, and the butterfly is a monarch. The main mesh is the half that stays in the hand, P1 and P2 are its pins
 const wing=[[.34,.012],[.38,.05],[.36,.13],[.26,.155],[.14,.135],[.04,.165],[-.1,.14],[-.24,.17],[-.4,.14],[-.56,.175],[-.72,.14],[-.8,.08],[-.77,.012]];
 const monarch=s=>(x,y,z)=>{y*=s;if(y>.118)return Math.abs(((z*9)%1+1)%1-.5)<.2&&y>.126?CREAM:INK;return Math.abs(Math.sin(z*8.5+y*13))<.16||y<.03?INK:z<-.45?'#ffb31f':'#ff7a10'};
 const half=s=>{const f=Su(.015,side(wing,.072,.03),[-.58,-.36,-.14,.08].map(z=>slot(z-.045,z+.045,.078,.024)),Bx([0,.06,-.2],[.03,.03,.7],.01));return[
  P(s>0?f:flip(f),'#ff7a10',{r:.22,cl:1,sk:1,cf:monarch(s)}),
  P(both(q=>Cy([q*.05,.07*s,.28],[q*.1,.07*s,.28],.05,.012)),YEL,GOLD),P(both(q=>Sp([q*.078,.08*s,-.72],.022)),YEL,GOLD)]};
 const butterfly=()=>half(1);
 const butterfly_bite=()=>[...half(-1),P(U(.02,Cp([0,-.06,-.78],[0,.05,-.87],.026),Cp([0,.05,-.87],[0,.13,-.84],.022)),CHROME,STEEL)];
 const BF=[[.5,-.135],[1.15,-.15],[1.4,-.09],[1.62,.03],[1.74,.145]],SHEEN=['#3fc6ee','#6f8cff','#a874ff','#ee7ae0'];
 const butterfly_blade=()=>[
  P(Su(.01,wedge([[.2,.09],[.2,-.09],[.42,-.1],[.46,-.15],...BF,[1.5,.13],[1.3,.1],[1.1,.13],[.5,.14],[.42,.1]],BF,.045,.32),slot(.72,1.02,.07,.03),through(.06,1.16,.028),Bx([0,-.15,.47],[.2,.045,.022],.01)),'#6f8cff',{...OILY,cf:ground(BF,(x,y,z)=>SHEEN[Math.max(0,Math.min(3,Math.floor((z-.4)*2.9+y*1.6+.25*Math.sin(z*9))))],.055,()=>0,'#3d4f9a')}),
  // small eyes painted on, as moths have them
  P(both(s=>Cy([s*.03,-.01,.62],[s*.053,-.01,.62],.05,.006)),YEL,{r:.4,nl:1}),P(both(s=>Cy([s*.03,-.01,.62],[s*.06,-.01,.62],.026,.006)),INK,{r:.4,nl:1})];

 // ---- the good cutlery: one for steak, one for cheese, with the napkin still on
 const saw=(z0,y0,z1,y1,n,h)=>steps(n,(t,i)=>[[z0+(z1-z0)*t,y0+(y1-y0)*t]].concat(i<n?[[z0+(z1-z0)*(t+.82/n),y0+(y1-y0)*(t+.82/n)-h]]:[])).flat();
 const haft=(c,dark)=>[
  P(Su(.012,side([[.26,.1],[.1,.115],[-.1,.1],[-.34,.13],[-.56,.14],[-.68,.06],[-.66,-.1],[-.52,-.14],[-.4,-.07],[-.22,-.11],[-.04,-.07],[.1,-.125],[.26,-.11]],.092,.06),both(s=>Bx([s*.1,.02,-.2],[.012,.012,.36],.008))),c,{r:.2,cl:1,sk:1,cf:(x,y,z)=>Math.sin(z*6+y*26+Math.sin(z*17)*.8)>.72?dark:c}),
  P(U(0,[-.48,-.2,.06].map(z=>both(s=>Cy([s*.07,.015,z],[s*.104,.015,z],.036,.01)))),YEL,GOLD),
  P(U(.03,Cy([0,0,.24],[0,0,.34],.118,.03),To([0,0,.25],[0,0,1],.1,.03)),YEL,GOLD)];
 const KR=[...saw(.44,-.15,1.12,-.13,8,.05),[1.3,-.02],[1.47,.17]];
 const knives=()=>[...haft('#d4232f','#8b1239'),
  P(wedge([[.3,.07],[.3,-.07],[.4,-.1],...KR,[1.36,.16],[1.2,.13],[.9,.12],[.4,.12]],KR.slice(-3),.05,.25),CHROME,{...KEEN,cf:(x,y,z)=>y<-.095+Math.max(0,z-1.1)*.55?WHITE:y>.075?'#7f8cb6':CHROME}),
  P(both(s=>Xf(Poly(ring(10,(a,i)=>{const r=i%2?.03:.07;return[Math.sin(a)*r,Math.cos(a)*r]}),.012,.006),[s*.048,.01,.52],[0,H,0])),RED,{r:.4,nl:1})];
 const KL=[[.44,-.13],[.8,-.17],[1.1,-.15],[1.27,-.05]];
 const knives_left=()=>[...haft('#1fa89c','#0e5f6b'),
  P(Su(.012,wedge([[.3,.07],[.3,-.07],[.4,-.1],...KL,[1.36,.02],[1.5,.1],[1.5,.23],[1.4,.15],[1.31,.13],[1.28,.24],[1.34,.31],[1.2,.27],[1.05,.17],[.7,.13],[.4,.12]],KL,.05,.3),through(.0,.64,.055),through(.04,.84,.04),through(-.02,1.0,.06)),CHROME,{...KEEN,cf:ground(KL,(x,y)=>y>.09?'#7f8cb6':CHROME,.045)}),
  // a bit of cheese that did not want to leave
  P(Su(.02,U(.03,Bx([0,-.02,1.15],[.085,.06,.055],.02),Cp([.06,-.05,1.13],[.065,-.13,1.12],.022)),Sp([.09,0,1.16],.022),Sp([-.09,-.03,1.14],.025)),'#ffc21f',{r:.4,cl:.5})];
 const check=(x,y,z)=>{const u=Math.floor((x+y+4)*13)%2,v=Math.floor((z-y+4)*13)%2;return u&&v?'#2f6df6':u||v?'#8fb4ff':CREAM};
 const knives_rag=()=>[P(U(.03,To([0,0,.24],[0,0,1],.125,.042),El([0,.15,.24],[.06,.05,.055]),Xf(side([[0,-.04],[0,.05],[-.16,.11],[-.3,.1],[-.38,.14],[-.35,-.05],[-.2,-.06]],.03,.022),[.03,.17,.22],[0,.4,-.2]),Xf(side([[0,-.04],[0,.05],[-.14,.17],[-.24,.2],[-.31,.28],[-.31,.1],[-.16,.02]],.03,.022),[-.03,.18,.22],[0,-.45,.2])),CREAM,{r:.8,cf:check})];

 // ---- a long blade with a slice of something sour for a guard
 const arc=t=>[.42+1.98*t,.02+.2*t*t],KE=steps(12,t=>{const[z,y]=arc(t*.94);return[z,y-.1]}).concat([[2.4,.2]]);
 const katana=()=>[
  P(wedge([[.34,.1],[.34,-.08],...KE,...steps(10,t=>{const[z,y]=arc(.95-t*.95);return[z,y+.085]})],KE,.05,.34),CHROME,{...KEEN,cf:ground(KE,(x,y,z)=>{const t=(z-.42)/1.98,c=.02+.2*t*t;return y-c>.045?'#39427a':'#9fb4e6'},.05,z=>.018*Math.sin(z*21)+.012*Math.sin(z*37),'#6f86c9')}),
  P(Bx([0,.0,.4],[.062,.115,.07],.02),YEL,GOLD),
  // the slice: peel, pith, and eight segments on both faces
  P(Cy([0,0,.235],[0,0,.315],.31,.03),'#ffd21f',{r:.3,cl:.8,sk:1,cf:(x,y,z)=>{const r=Math.hypot(x,y),a=Math.atan2(y,x);if(r>.265)return'#ffc400';if(r>.235||r<.03)return CREAM;return Math.abs(Math.sin(a*4))*r<.022?CREAM:r>.21||Math.sin(a*24+r*40)>.93?'#ffe98a':'#ffdf2e'}}),
  P(U(.01,Cy([0,0,.19],[0,0,.24],.13,.02),Cy([0,0,.31],[0,0,.345],.125,.015)),'#2c8a4b',{r:.35,cl:.6}),
  // handle with a crossed ribbon
  P(Di(Xf(Cp([0,0,-.72],[0,0,.2],.1),[0,0,0],[0,0,0]),(x,y,z)=>{const a=Math.atan2(y,x)/Math.PI,u=((z*4.2+a)%1+1)%1,v=((z*4.2-a)%1+1)%1,d=Math.min(Math.abs(u-.5),Math.abs(v-.5));return d<.3?-.022*(1-d/.3*.5):.008},.03),'#2b2f78',{r:.7,cf:(x,y,z)=>{const a=Math.atan2(y,x)/Math.PI,u=((z*4.2+a)%1+1)%1,v=((z*4.2-a)%1+1)%1;return Math.min(Math.abs(u-.5),Math.abs(v-.5))<.3?'#2b2f78':CREAM}}),
  P(U(.02,Cy([0,0,-.84],[0,0,-.7],.125,.04),To([0,-.08,-.84],[1,0,0],.05,.02)),'#2c8a4b',{r:.3,cl:.8})];
 const katana_charm=()=>[P(Tu(.0,[[0,-.12,-.85],[0,-.2,-.86],[0,-.32,-.85]],.016),RED,RUB),
  P(In(.01,Cy([-.035,-.3,-.85],[.035,-.3,-.85],.17,.015),Bx([0,-.47,-.85],[.1,.17,.2],.01)),'#ffd21f',{r:.3,cl:.8,cf:(x,y,z)=>{const r=Math.hypot(y+.3,z+.85),a=Math.atan2(y+.3,z+.85);return r>.145?'#ffc400':r>.125||Math.abs(Math.sin(a*3))*r<.014||y>-.318?CREAM:'#ffdf2e'}}),
  P(U(.02,Xf(El([0,0,0],[.022,.035,.08]),[0,-.27,-.77],[-.5,0,0]),Sp([0,-.29,-.85],.03)),'#3fa845',{r:.4})];

 // ---- a big friendly cleaver. Somebody took a bite out of it, or the other way round
 const CE=[[.36,-.43],[1.0,-.47],[1.5,-.42]];
 const cleaver=()=>[
  P(Su(.012,wedge([[.3,.1],[.3,-.1],[.36,-.16],...CE,[1.52,.2],[1.44,.27],[.5,.3],[.38,.24]],CE,.062,.22),through(.13,1.34,.075),[[1.55,-.07,.11],[1.54,-.21,.085]].map(([z,y,r])=>through(y,z,r))),CHROME,{...KEEN,cf:ground(CE,(x,y,z)=>y>.235?'#6d7aa3':Math.abs(y*.9+z-.92)<.05||Math.abs(y*.9+z-1.04)<.02?'#dbe3f6':'#aebbdc',.1)}),
  // the face, punched in on both sides
  P(both(s=>U(.0,Cy([s*.045,.0,.66],[s*.07,.0,.66],.055,.008),Cy([s*.045,.02,1.06],[s*.07,.02,1.06],.055,.008),Tu(.01,steps(6,t=>[s*.06,-.1-.13*Math.sin(t*Math.PI),.62+t*.5]),.026))),INK,{r:.5,nl:1}),
  P(both(s=>Tu(.01,[[s*.062,.12,.57],[s*.062,.15,.66],[s*.062,.11,.74]],.022)),INK,{r:.5,nl:1}),
  P(both(s=>U(0,Cy([s*.045,-.1,.56],[s*.066,-.1,.56],.045,.006),Cy([s*.045,-.08,1.18],[s*.066,-.08,1.18],.045,.006))),'#ff8fb4',{r:.5,nl:1}),
  // handle: dark wood, brass and a wrap of butcher's string
  P(U(.03,Bx([0,.0,.28],[.08,.13,.07],.03),Cy([0,0,.2],[0,0,.27],.115,.03)),YEL,GOLD),
  P(U(.06,Cp([0,0,-.5],[0,0,.18],.1,.092),El([0,-.05,-.56],[.1,.14,.12])),'#b5562a',{...WOOD,cf:(x,y,z)=>Math.sin(x*30+y*22+Math.sin(z*5)*2)>.62?'#8a3a1c':'#c96a34'}),
  P(Di(Cp([0,0,-.2],[0,0,.02],.112),(x,y,z)=>.01*Math.sin(z*85),.02),CREAM,{r:.9,cf:(x,y,z)=>Math.sin(z*14)>.3?RED:CREAM}),
  P(both(s=>U(0,Cy([s*.07,0,.12],[s*.108,0,.12],.032,.01),Cy([s*.07,-.01,-.36],[s*.112,-.01,-.36],.032,.01))),YEL,GOLD),P(To([0,-.1,-.62],[1,0,0],.05,.022),YEL,GOLD)];
 // two sausages that came along
 const cleaver_links=()=>[P(U(.05,Tu(.06,[[0,-.24,-.66],[0,-.33,-.7],[0,-.42,-.68]],[.06,.07,.06]),Tu(.06,[[0,-.53,-.64],[0,-.62,-.59],[0,-.7,-.5]],[.055,.066,.058])),'#d8553a',{r:.15,cl:1,cf:(x,y,z)=>Math.sin(y*60+z*22)>.9?'#8b2a1c':'#dc5c3c'}),
  P(U(.01,Tu(0,[[0,-.14,-.63],[0,-.2,-.655]],.018),Sp([0,-.48,-.665],.032),Cp([0,-.72,-.47],[0,-.76,-.43],.022,.012)),CREAM,RUB)];

 // ---- the chainsaw that loves trees: one grows out of its tank, hearts all over
 const BY=.04,BR=.19,BZ=1.66,PITCH=Math.PI*BR/4;
 const bar=(r,h)=>In(.006,Cp([0,BY,.2],[0,BY,BZ],r),Bx([0,BY,1],[h,1,1],.01));
 const heart=(s=1)=>[[0,-.15],[.15,.0],[.15,.09],[.08,.13],[0,.06],[-.08,.13],[-.15,.09],[-.15,.0]].map(q=>[q[0]*s,q[1]*s]);
 const chainsaw=()=>[
  P(Su(.02,U(.1,Bx([0,.1,-.12],[.24,.25,.36],.11),Bx([0,-.06,.16],[.2,.17,.24],.08),El([0,.3,-.1],[.2,.12,.28])),both(s=>U(0,[0,1,2].map(i=>Bx([s*.25,.02+i*.0,.18+i*.08],[.03,.1,.016],.01)))),Bx([0,.24,.33],[.3,.03,.08],.02)),'#ff5a1f',{r:.18,cl:1,sk:1,cf:(x,y,z)=>y<-.06+.05*Math.sin(z*11)?'#c9341a':'#ff5a1f'}),
  // pull starter on the left, a cap on the right
  P(Su(.01,Cy([.2,.1,-.16],[.3,.1,-.16],.2,.03),ring(8,a=>Bx([.3,.1+Math.cos(a)*.13,-.16+Math.sin(a)*.13],[.03,.018,.018],.008))),CREAM,{r:.3,cl:.7}),P(Cy([.28,.1,-.16],[.325,.1,-.16],.065,.015),INK,RUB),
  P(Xf(side(heart(.95),.016,.01),[-.25,.13,-.14]),CREAM,{r:.5}),P(Xf(side(heart(.66),.02,.01),[-.255,.13,-.14]),'#ee2f78',{r:.3,cl:.8}),
  // bar with a carving, and the rail the teeth run on
  P(bar(BR-.035,.04),'#c3cbe0',{r:.2,m:.8,cl:.6}),P(both(s=>Xf(side(heart(.68),.03,.01),[s*.026,BY+.005,1.1])),RED,{r:.4,nl:1}),
  P(both(s=>U(.0,Cp([s*.036,BY-.08,.84],[s*.036,BY+.08,1.37],.016),Cp([s*.036,BY+.08,1.37],[s*.036,BY+.085,1.29],.016),Cp([s*.036,BY+.08,1.37],[s*.036,BY+.01,1.35],.016),Cp([s*.036,BY-.08,.84],[s*.036,BY-.02,.82],.016))),INK,{r:.5,nl:1}),
  P(Su(.006,bar(BR,.05),bar(BR-.045,.2)),'#3b3560',{r:.3,m:.6}),
  // spikes, exhaust, tank lid
  P(U(.01,[-.1,.02,.14].map(y=>Xf(Cy([0,0,0],[0,0,.1],.034,.006,.008),[-.1,y,.38]))),CHROME,STEEL),
  P(Su(.01,U(.02,Cy([-.18,-.1,.14],[-.31,-.1,.14],.075,.02),Cy([-.28,-.1,.14],[-.35,-.06,.14],.045,.01)),Cy([-.3,-.085,.14],[-.4,-.04,.14],.028,.005)),'#9aa2b8',STEEL),
  P(U(.02,Cy([0,.4,-.02],[0,.47,-.02],.1,.02),To([0,.45,-.02],[0,1,0],.095,.018)),YEL,GOLD),P(Cy([0,.455,-.02],[0,.482,-.02],.075,.01),'#5a3a1c',{r:.9}),
  // handles
  P(U(.05,Tu(.05,[[0,.2,-.4],[0,.26,-.62],[0,.17,-.86],[0,-.02,-.93],[0,-.14,-.84],[0,-.1,-.5],[0,-.06,-.36]],[.08,.075,.08,.085,.07,.06,.07])),INK,RUB),P(Cp([0,.14,-.56],[0,.06,-.6],.026),YEL,PAINT),
  P(Tu(.06,[[-.26,-.02,.1],[-.34,.3,.12],[-.24,.52,.13],[.2,.54,.13],[.35,.36,.11],[.33,.0,.08],[.24,-.1,.06]],.052),INK,RUB),P(Cp([-.12,.535,.13],[.14,.54,.13],.068),'#ee2f78',RUB),
  P(Xf(Bx([0,0,0],[.2,.1,.022],.02),[0,.55,.34],[.35,0,0]),INK,RUB)];
 const tooth=(z,s)=>side([[z-.05,0],[z+.045,0],[z+.062,.085],[z+.02,.05],[z-.03,.055]],.042,.008,[0,0,0]);
 const fangs=f=>[P(f,WHITE,{r:.15,m:.5,cl:1})];
 // one tooth further and it looks the same again, that is the whole trick. Over the top forwards, under the bar back
 const chainsaw_top=()=>fangs(Xf(U(.0,steps(7,(_,i)=>tooth(BZ-(i+1)*PITCH))),[0,BY+BR-.012,0]));
 const chainsaw_low=()=>fangs(Xf(U(.0,steps(7,(_,i)=>tooth(-BZ+i*PITCH))),[0,BY-BR+.012,0],[Math.PI,0,0]));
 const chainsaw_nose=()=>fangs(U(0,[0,1,2,3].map(j=>Xf(Xf(tooth(0),[0,BR-.012,0]),[0,BY,BZ],[j*Math.PI/4,0,0]))));
 const leaf=(p,r,s)=>Xf(Su(.01,U(.02,El([0,0,.17*s],[.1*s,.03,.17*s]),Cp([0,0,0],[0,0,.08],.018)),Cp([0,.03,.05],[0,.03,.27*s],.012)),p,r);
 const chainsaw_leaf=()=>[P(U(.02,Tu(.02,[[0,.46,-.02],[.01,.58,-.03],[-.01,.7,-.02]],[.028,.022,.018]),leaf([0,.68,-.02],[-.35,.5,.5],1.25),leaf([0,.69,-.02],[-2.5,-.4,.5],1.35),leaf([0,.6,-.03],[-.6,-1.2,0],.7)),'#4cc23f',{r:.35,cl:.6,cf:(x,y,z)=>y<.6&&Math.hypot(x,z+.02)<.05?'#2c8a3b':'#58d048'})];

 // ---- a saw blade that goes for a walk
 const DZ=1.2;
 const disc=(c,R)=>{const pts=[];for(let i=0;i<14;i++){const a=i/14*6.2832;for(const[d,r]of[[0,.84],[.13,.88],[.3,1.03],[.36,.99]])pts.push([c[2]+Math.sin(a+d)*R*r,c[1]+Math.cos(a+d)*R*r])}
  const rad=(y,z)=>Math.hypot(y-c[1],z-c[2])/R,spiral=(x,y,z)=>{const r=rad(y,z);if(r>.83)return WHITE;if(r>.79)return'#39305f';return((Math.atan2(z-c[2],y-c[1])/6.2832*2+r*2.1)%1+1)%1<.5?'#ff2f63':CREAM};return[
  P(Su(.008,side(pts,.045,.01),ring(5,a=>through(c[1]+Math.cos(a)*R*.52,c[2]+Math.sin(a)*R*.52,R*.085))),CHROME,{r:.16,m:.3,cl:1,sk:1,cf:spiral}),
  P(U(.01,Cy([-.075,c[1],c[2]],[.075,c[1],c[2]],R*.25,.02),Cy([-.11,c[1],c[2]],[.11,c[1],c[2]],R*.13,.02)),YEL,GOLD),P(Cy([-.125,c[1],c[2]],[.125,c[1],c[2]],R*.06,.008),INK,STEEL)]};
 const hazard=(x,y,z)=>((z*4+y*4)%1+1)%1<.5?YEL:INK;
 const buzzsaw=()=>[
  // two arms hold the axle, a hood over the top
  P(both(s=>U(.05,Tu(.05,[[s*.14,.02,.3],[s*.17,.0,.7],[s*.15,0,DZ]],[.09,.07,.075]),Cy([s*.11,0,DZ],[s*.2,0,DZ],.12,.03))),'#2f6df6',{r:.2,cl:1,sk:1}),
  P(both(s=>Cy([s*.19,0,DZ],[s*.235,0,DZ],.065,.015)),YEL,GOLD),
  P(Su(.01,In(.02,Su(.01,Cy([-.13,0,DZ],[.13,0,DZ],.72,.03),Cy([-.095,0,DZ],[.095,0,DZ],.67,.02)),Xf(Pl([0,-1,0],-.1),[0,0,DZ],[-.55,0,0])),[0,1,2].map(i=>Xf(Bx([0,.7,0],[.06,.1,.03],.01),[0,0,DZ],[-.2-i*.3,0,0]))),YEL,{r:.25,cl:.8,cf:(x,y,z)=>{const a=Math.atan2(z-DZ,y)*3.2;return Math.hypot(y,z-DZ)>.69&&((a%1)+1)%1<.5?INK:YEL}}),
  // motor, battery, and a plug that never found its socket
  P(Su(.015,U(.08,Cy([0,.02,-.42],[0,.02,.36],.235,.07),Bx([0,.0,.3],[.2,.14,.16],.07)),[0,1,2,3].map(i=>Su(0,Cy([0,.02,-.3+i*.085],[0,.02,-.27+i*.085],.3,.005),Cy([0,.02,-.4],[0,.02,.2],.205,.005)))),'#2f6df6',{r:.2,cl:1,sk:1}),
  P(Cy([0,.02,.1],[0,.02,.2],.245,.02),YEL,{r:.3,cl:.7,cf:hazard}),P(U(.02,Bx([0,.02,-.52],[.17,.17,.11],.05),both(s=>Cy([s*.07,.16,-.52],[s*.07,.22,-.52],.03,.008))),INK,RUB),
  P(both(s=>Xf(side([[.02,.13],[-.07,-.01],[-.005,-.01],[-.03,-.13],[.08,.03],[.01,.03],[.05,.13]],.014,.008),[s*.17,.02,-.52])),YEL,{r:.3,cl:.8,nl:1}),
  P(Tu(.02,[[.1,-.08,-.62],[.2,-.2,-.78],[.1,-.36,-.86],[-.05,-.42,-.96],[-.08,-.28,-1.06]],.028),INK,RUB),P(U(.02,Bx([-.08,-.24,-1.1],[.06,.06,.06],.025),both(s=>Cp([-.08+s*.03,-.2,-1.12],[-.08+s*.03,-.11,-1.15],.013))),'#ee2f78',PAINT),
  P(U(.03,Cp([0,-.14,.42],[0,-.38,.4],.075,.085),Cy([0,-.16,.4],[0,-.1,.4],.1,.02)),INK,RUB),
  P(Cp([0,-.2,-.16],[0,-.3,-.12],.032),RED,SHINY),GRIP(-.34,-.12)];
 const buzzsaw_blade=()=>disc([0,0,DZ],.58),wheel=()=>disc([0,0,0],.58);

 // ---- a saw that would rather be a violin. The blade is four keys in a row, so that it can bend
 const TONES=['#ee2f78','#ffb31f','#35c46a','#2f8bf0'],HZ=[.12,.58,1.04,1.5,1.98],top=z=>.24-.05*Math.max(0,z-.1),low=z=>-.34+.15*(z-.1);
 const blade=i=>()=>{const z0=HZ[i]-(i?.02:.06),z1=HZ[i+1],n=5,b=[];for(let j=0;j<n;j++){const a=HZ[i]+(z1-HZ[i])*j/n,e=HZ[i]+(z1-HZ[i])*(j+1)/n;b.push([a,low(a)+.055],[a+.02,low(a)-.035])}b.push([z1,low(z1)+.055]);
  const end=i==3?[[z1+.06,.0],[z1+.03,.06],[z1+.03,.11],[z1-.04,top(z1)]]:[[z1,top(z1)]];return[
  P(Su(.008,side([[z0,top(z0)],[z0,low(z0)+.05],...b,...end],.03,.008),i==3?[through(.06,z1-.08,.045)]:[]),CHROME,{r:.1,m:.8,cl:1,sk:1,cf:(x,y,z)=>{const t=top(z)-y;return t<.02?'#8b97bd':t<.115?TONES[i]:t<.135?INK:y<low(z)+.07?WHITE:Math.sin((z*.5+y)*26)>.82?WHITE:'#b9c6e6'}}),
  // a note on every key
  i<3&&P(both(s=>{const y=-.12+.035*i,z=(HZ[i]+z1)/2;return U(.006,Xf(El([0,0,0],[.03,.04,.055]),[s*.022,y,z-.045],[.4,0,0]),Cp([s*.03,y,z],[s*.03,y+.14,z],.016),Cp([s*.03,y+.14,z],[s*.03,y+.1,z+.07],.018))}),INK,{r:.5,nl:1})].filter(Boolean)};
 const handsaw=()=>{const wood=(x,y,z)=>Math.sin(y*24+Math.sin(z*6)*3+x*9)>.72?'#8a3a14':'#c4601f';return[
  P(Su(.02,U(.07,side([[.2,.2],[.24,-.2],[.1,-.37],[-.1,-.36],[-.32,-.42],[-.46,-.38],[-.44,-.26],[-.36,-.1],[-.4,.12],[-.3,.27],[-.1,.3],[.08,.27]],.085,.06),Bx([0,-.05,.1],[.075,.2,.1],.05)),In(.03,Of(side([[-.02,.15],[.03,-.1],[-.05,-.24],[-.2,-.25],[-.25,-.1],[-.27,.08],[-.18,.16]],.4,.05),0),Bx([0,0,0],[.4,1,1]))),'#c4601f',{r:.2,cl:1,sk:1,cf:wood}),
  // the scroll, where a violin keeps its pegs
  P(U(.03,Tu(.03,steps(16,t=>{const a=-1.2+t*8.6,r=.17*(1-t*.82);return[0,.37+Math.sin(a)*r,-.36+Math.cos(a)*r]}),steps(16,t=>.062-.02*t)),Cp([0,.24,-.24],[0,.27,-.3],.07)),'#c4601f',{r:.2,cl:1,sk:1,cf:wood}),
  P(U(.01,both(s=>U(.02,Cy([s*.05,.37,-.36],[s*.14,.37,-.36],.02,.006),El([s*.17,.37,-.36],[.022,.05,.045]))),both(s=>U(.02,Cy([s*.05,.25,-.06],[s*.15,.25,-.06],.02,.006),El([s*.18,.25,-.06],[.022,.05,.045])))),INK,{r:.25,cl:.9}),
  P(both(s=>U(.008,Tu(.0,steps(8,t=>[s*.088,.14-t*.34,.12+.045*Math.sin((t-.5)*5.6)]),.013),Sp([s*.085,.13,.145],.026),Sp([s*.085,-.19,.095],.026))),INK,{r:.4,nl:1}),
  P(both(s=>U(0,Cy([s*.07,.17,.03],[s*.1,.17,.03],.035,.01),Cy([s*.07,-.27,.02],[s*.1,-.27,.02],.035,.01))),YEL,GOLD)]};

 // ---- the harvest is in and everybody is happy about it
 const CS=steps(14,t=>{const a=-.25+t*1.95;return[1.02+Math.cos(a)*.86,.42+Math.sin(a)*.95]}),CI=steps(14,t=>{const a=-.1+t*1.8,w=.3*(1-t)**.8;return[1.0+Math.cos(a)*(.84-w),.4+Math.sin(a)*(.93-w*.9)]}).reverse();
 const scythe=()=>[
  P(Di(Tu(.03,steps(12,t=>[0,-.09*Math.sin(t*7)*(1-t*.5),-1.15+t*3.0]),steps(12,t=>.075+.012*Math.sin(t*19))),(x,y,z)=>.008*Math.sin(Math.atan2(y,x)*3+z*8),.02),'#5b3a8c',{r:.4,cl:.5,sk:1,cf:(x,y,z)=>Math.sin(Math.atan2(y,x)*3+z*8)>.55?'#452a70':'#6a46a0'}),
  // hook, its edge looks back at you
  P(wedge([...CS,...CI],CI,.06,.34,.008),'#b9a2ff',{...OILY,cf:ground(CI,(x,y,z)=>Math.hypot(z-1.02,(y-.42)*.9)>.8?'#5a3fc0':Math.sin(Math.atan2(y-.42,z-1.02)*12)>.9?'#cdbdff':'#9a7df0',.055,()=>0,'#4a2fa0')}),
  // where it is tied on: brass, straw and a red cloth
  P(U(.03,Cy([0,-.03,1.5],[0,-.02,1.92],.13,.04),Bx([0,.1,1.74],[.075,.13,.12],.04)),YEL,GOLD),
  P(Di(Cy([0,-.04,1.3],[0,-.03,1.5],.125,.03),(x,y,z)=>.012*Math.sin(Math.atan2(y,x)*9),.02),'#e9b84c',{r:.9}),P(U(.0,ring(7,a=>Cp([Math.cos(a)*.09,-.04+Math.sin(a)*.09,1.34],[Math.cos(a)*.2,-.05+Math.sin(a)*.2,1.14],.028,.012))),'#f0c658',{r:.9}),
  P(U(.01,To([0,-.035,1.4],[0,0,1],.13,.035),Di(Xf(side([[0,-.03],[0,.03],[-.34,.1],[-.3,.0],[-.36,-.08]],.018,.014),[.13,-.05,1.4],[0,.5,0]),(x,y,z)=>.018*Math.sin(z*22),.03)),RED,{r:.7}),
  // grips
  P(Di(Cp([0,.0,-.85],[0,-.04,-.45],.095),(x,y,z)=>.01*Math.sin(z*44),.02),INK,RUB),P(Di(Cp([0,-.06,.02],[0,-.01,.42],.095),(x,y,z)=>.01*Math.sin(z*44),.02),INK,RUB),
  P(U(.02,El([0,0,-1.2],[.11,.11,.1]),To([0,0,-1.1],[0,0,1],.085,.03)),YEL,GOLD)];
 // a lantern that grins
 const scythe_lamp=()=>{const C=[0,-.42,1.66],lit=(z,y,r)=>Xf(Poly([[-r,-r*.8],[r,-r*.8],[0,r]],.12,.008),[z,C[1]+y,C[2]+.2],[0,0,0]);
  const rib=Di(El(C,[.245,.205,.245]),(x,y,z)=>.022*Math.abs(Math.cos(Math.atan2(z-C[2],x)*4)),.03),grin=U(0,lit(-.085,.05,.042),lit(.085,.05,.042),Xf(Su(.0,Poly([[-.14,-.02],[-.09,-.05],[-.05,-.03],[0,-.06],[.05,-.03],[.09,-.05],[.14,-.02],[.08,-.12],[.03,-.1],[0,-.13],[-.04,-.1],[-.08,-.12]],.12,.004)),[0,C[1],C[2]+.2]));
  const all=U(0,grin,Xf(grin,[0,0,2*C[2]],[0,Math.PI,0]));return[
  P(Su(.006,rib,all),'#ff8a1e',{r:.3,cl:.8}),P(El(C,[.2,.17,.2]),'#ffe45c',{e:1}),
  P(Tu(.02,[[0,-.25,1.66],[.01,-.17,1.67],[-.01,-.06,1.66]],[.045,.028,.02]),'#3fa845',{r:.5}),P(leaf([0,-.235,1.68],[.2,.9,0],.7),'#4cc23f',{r:.5})]};

 return{
  meshes:{butterfly,butterfly_blade,butterfly_bite,knives,knives_left,knives_rag,katana,katana_charm,cleaver,cleaver_links,'cleaver.blade':()=>XP(cleaver(),[0,0,-.5]),
   chainsaw,chainsaw_top,chainsaw_low,chainsaw_nose,chainsaw_leaf,buzzsaw,buzzsaw_blade,'buzzsaw.blade':wheel,
   handsaw,handsaw_a:blade(0),handsaw_b:blade(1),handsaw_c:blade(2),handsaw_d:blade(3),scythe,scythe_lamp},
  // thin steel needs a finer grid than the rest
  cell:{butterfly:.018,butterfly_blade:.016,butterfly_bite:.018,knives:.019,knives_left:.019,katana:.02,cleaver:.021,'cleaver.blade':.021,chainsaw:.024,scythe:.022,scythe_lamp:.018},
  tris:{butterfly:1900,butterfly_blade:1300,butterfly_bite:1900,knives:2600,knives_left:2800,knives_rag:800,katana:3600,katana_charm:600,cleaver:3300,cleaver_links:700,'cleaver.blade':2200,
   chainsaw:4200,chainsaw_top:380,chainsaw_low:380,chainsaw_nose:220,chainsaw_leaf:500,buzzsaw:3600,buzzsaw_blade:1500,'buzzsaw.blade':1500,
   handsaw:2400,handsaw_a:650,handsaw_b:650,handsaw_c:650,handsaw_d:650,scythe:4300,scythe_lamp:1100},
  // where hands go, in gun space: r = trigger hand, l = support hand
  grips:{butterfly:{r:[0,.04,-.22],l:[0,.04,.1]},knives:{r:[0,0,-.18],l:[0,0,-.18]},katana:{r:[0,0,.02],l:[0,0,-.5]},cleaver:{r:[0,0,-.08],l:[0,0,.2]},chainsaw:{r:[0,.2,-.66],l:[.06,.54,.13]},
   buzzsaw:{r:[0,-.35,-.4],l:[0,-.3,.41]},handsaw:{r:[0,-.05,-.34],l:[0,0,0]},scythe:{r:[0,-.03,.2],l:[0,0,-.65]}},
  boxes:{butterfly:[-.7,1.4,.04,.17],knives:[-.5,1.3,0,.16],katana:[.4,2.3,.08,.12],cleaver:[.35,1.5,-.08,.38],chainsaw:[-.45,1.7,.06,.3],buzzsaw:[-.5,1.6,.02,.3],handsaw:[.1,2,-.02,.28],scythe:[-.9,1.8,-.03,.12]}};
})();
