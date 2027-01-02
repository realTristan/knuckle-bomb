// Small meshes for set R, the skins only Zombies and Horror give, see gear_a.js. name: [() => parts, triangles, cell size]. Bake with: node gear.js r
const two=f=>[-1,1].map(f);
// a patch cut from the surface of body, where cut is
const skin_=(body,cut,r=.005)=>In(.003,Of(body,r),cut);
// thorns or barbs along a coil of radius .3 round z
const coil=(turns,i,n,len)=>{const k=i/n,a=k*Math.PI*2*turns;return[Math.cos(a)*.3,Math.sin(a)*.3,-len/2+len*k]};
// a row of teeth in a gum, along z, the teeth hang down from 0 and the mouth looks to +x
const jaw=(gum,lip,tooth,dark,xs,long,r)=>[P(Tu(.02,[[-.005,.012,-.17],[.012,.034,-.085],[.018,.042,0],[.012,.034,.085],[-.005,.012,.17]],[.014,.028,.032,.028,.014]),gum,{cl:.7,cf:(x,y)=>y<.028?lip:gum}),
  P(U(0,xs.map((z,i)=>{const s=[1,.5,.8,.62][i%4],y=.04-z*z*1.1;return Tu(.003,[[.016,y-.018,z],[.028,y-.018-long*s*.55,z],[.022,y-.018-long*s,z]],[r,r*.7,.002])})),tooth,{cl:.6}),
  P(Su(.006,El([-.024,.004,0],[.018,.058,.15]),Pl([0,-1,0],0)),dark,{nl:1})];
// one dog tag hanging under a ball chain, at z
const tag=z=>{const body=Bx([0,-.068,z],[.009,.037,.025],.009);
  return[P(U(0,Cp([0,-.004,z],[0,-.036,z],.0045),To([0,-.031,z],[1,0,0],.008,.0035)),'#6d6a78',{cl:1}),P(body,'#d9d6cf',{cl:1}),
   P(skin_(body,U(0,[-.056,-.072,-.088].map((y,i)=>Bx([.01,y,z],[.012,.0035,i==2?.01:.017],.002))),.003),'#4a4652',{nl:1})]};
const tags=n=>[P(Cp([0,0,-.012],[0,0,(n-1)*.062+.012],.007),'#8d8a96',{cl:1}),...Array.from({length:n},(_,i)=>tag(i*.062)).flat()];
const SET_R={
 // ---- infected: the socket of the wandering eye, faces +z
 r_isock:[()=>{const m=U(.035,To([0,0,0],[0,0,1],.09,.036),[[-.105,.04,.04],[.09,-.075,.046],[.055,.105,.036],[-.06,-.095,.034],[.12,.03,.028]].map(([x,y,r])=>Sp([x,y,-.01],r)),El([0,0,-.035],[.11,.1,.045]));
  return[P(Su(.012,m,Sp([0,0,.022],.083)),'#9a3fb4',{cl:.8,cf:(x,y,z)=>Math.hypot(x,y)<.088&&z>.004?'#5a1250':x<-.085&&y>0||y<-.07&&x>.05?'#8fd42a':'#9a3fb4'})]},700,.0095],
 r_iball:[()=>{const ball=Sp([0,0,0],.078);
  const vein=a=>{const c=Math.cos(a),s=Math.sin(a),q=(r,d)=>{const x=c*r-s*d,y=s*r+c*d;return[x,y,Math.sqrt(Math.max(0,.0062-x*x-y*y))]};return Tu(.002,[q(.074,0),q(.06,.01),q(.05,-.004),q(.04,.004)],[.0075,.0055,.0045,.002])};
  return[P(ball,'#f4f0c8',{cl:1}),P(skin_(ball,U(0,[.2,1.5,2.6,3.7,4.6,5.6].map(vein)),.003),'#d8283c',{nl:1}),
   P(skin_(ball,Sp([0,0,.088],.043),.004),'#c8f01a',{e:1,cf:(x,y)=>Math.hypot(x,y)>.027?'#5fa80a':'#d4ff2a'}),P(skin_(ball,El([0,0,.085],[.011,.028,.04]),.008),'#1c0620',{nl:1}),P(Sp([-.02,.024,.08],.01),'#ffffff',{e:1,nl:1})]},560,.0075],
 r_ijaw:[()=>jaw('#a23cae','#ff6a9a','#fff2c8','#2a0628',[-.12,-.08,-.04,0,.04,.08,.12],.056,.015),680,.0068],
 // a bulge of flesh with boils on it, sits on y 0
 r_ilump:[()=>{const boils=[[.03,.085,.015,.031],[-.05,.056,-.05,.024],[.012,.046,.082,.022],[-.028,.062,.045,.017]];
  return[P(U(.028,El([0,.012,0],[.082,.055,.1]),El([-.035,.028,-.045],[.052,.042,.058]),El([.038,.018,.055],[.046,.036,.05]),boils.map(([x,y,z,r])=>Sp([x,y,z],r))),'#8d35a8',{cl:.9,
   cf:(x,y,z)=>{for(const[a,b,c,r]of boils){const d=Math.hypot(x-a,y-b,z-c);if(d<r*.62)return'#f0ff7a';if(d<r+.009)return'#86d81e'}return y<.022?'#5c2478':'#8d35a8'}})]},520,.0085],
 r_ipus:[()=>[P(U(.012,Sp([0,0,0],.032),Cp([0,.012,0],[0,.07,0],.019,.003)),'#a4e81c',{e:1,cf:(x,y)=>y<-.008?'#5fae14':y>.035?'#eaff8a':'#a4e81c'}),P(Sp([-.012,.008,.027],.008),'#ffffff',{e:1,nl:1})],110,.0075],

 // ---- last stand: a saw blade, faces +z, turns round it
 r_saw:[()=>{const blade=Su(.003,Poly(ring(36,(a,i)=>{const r=[.15,.114,.126][i%3];return[Math.cos(a)*r,Math.sin(a)*r]}),.009,.003),ring(4,a=>Cp([Math.cos(a)*.048,Math.sin(a)*.048,0],[Math.cos(a+.75)*.084,Math.sin(a+.75)*.084,0],.01)));
  return[P(blade,'#c4c8d4',{cl:1,cf:(x,y)=>{const r=Math.hypot(x,y);return r>.112?'#f2f4fa':r>.094?'#c4c8d4':Math.atan2(y,x)>1.2&&Math.atan2(y,x)<2.5&&r>.05?'#c8581e':'#9aa0b0'}}),
   P(U(.004,Cy([0,0,-.022],[0,0,.022],.036,.006),Cy([0,0,-.03],[0,0,.03],.014,.003)),'#e8931c',{cl:1})]},800,.0065],
 // barbed wire, wound round the barrel: radius .3, .42 long
 r_wire:[()=>{const pt=i=>coil(3,i,48,.42);
  return[P(U(0,Tu(0,Array.from({length:49},(_,i)=>pt(i)),.012),Array.from({length:12},(_,j)=>{const p=pt(j*4+2),c=p[0]/.3,s=p[1]/.3;return two(q=>Cp([p[0]-c*.004,p[1]-s*.004,p[2]-q*.014],[p[0]+c*.06,p[1]+s*.06,p[2]+q*.036],.01,.002))})),'#a8a4b4',{cl:1})]},1600,.0085],
 // a board nailed to the side, looks to +x, along z
 r_plank:[()=>{const b=Xf(Poly([[-.23,-.055],[-.2,-.02],[-.235,.012],[-.215,.056],[.18,.05],[.235,.03],[.19,.002],[.22,-.052],[.02,-.058]],.018,.007),[0,0,0],[0,Math.PI/2,0]);
  return[P(b,'#c0823c',{cl:.3,cf:(x,y,z)=>Math.sin(y*150+Math.sin(z*18)*2.4)>.55?'#8a5424':'#c48a42'}),
   P(skin_(b,Xf(Bx([0,0,0],[.06,.09,.036],.004),[0,0,.03],[.35,0,0]),.007),'#b9bcc8',{cl:.8}),
   P(U(0,[[-.17,.022],[-.15,-.028],[.15,.02],[.17,-.026]].map(([z,y])=>Sp([.019,y,z],.0125))),'#4a4450',{cl:1}),
   P(Tu(.003,[[.018,.026,-.085],[.046,.03,-.09],[.052,.052,-.115]],.0068),'#6d6876',{cl:1})]},620,.0075],
 // a car battery, terminals up
 r_batt:[()=>[P(Bx([0,0,0],[.062,.05,.095],.014),'#2c2a3c',{cl:1,cf:(x,y)=>y>.026?'#e8931c':Math.abs(y+.004)<.016?'#ffd21a':'#2c2a3c'}),
   P(Cy([0,.046,-.052],[0,.08,-.052],.018,.004),'#e0242e',{cl:1}),P(Cy([0,.046,.052],[0,.08,.052],.018,.004),'#b9bcc8',{cl:1}),
   P(Tu(.006,[[0,.07,-.052],[.052,.092,-.085],[.084,.05,-.08],[.08,-.01,-.055],[.06,-.025,-.01]],.015),'#d81c30',{cl:.8}),
   P(U(0,[-.03,0,.03].map(z=>Bx([0,.054,z],[.03,.008,.008],.004))),'#57536a',{cl:1})],520,.0085],
 // the spark that jumps between the terminals
 r_spark:[()=>[P(Tu(0,[[0,0,-.052],[0,.04,-.035],[0,.012,-.01],[0,.055,.012],[0,.024,.03],[0,0,.052]],[.004,.01,.009,.01,.009,.004]),'#fff37a',{e:1,nl:1}),P(Tu(0,[[0,.012,-.01],[.01,.04,-.028],[.012,.068,-.012]],[.008,.006,.002]),'#8ff4ff',{e:1,nl:1})],260,.005],
 r_tag1:[()=>tags(1),160,.006],
 r_tag2:[()=>tags(2),320,.006],
 r_tag4:[()=>tags(4),640,.006],

 // ---- nightmare: one lip of the mouth, with needle teeth
 r_nlip:[()=>jaw('#3a2a72','#8a72d0','#eef4ff','#8a0c30',[-.125,-.08,-.046,.0,.045,.085,.125],.1,.0155),760,.0055],
 // the back of a thin hand, the fingers leave it towards +z
 r_npalm:[()=>[P(U(.03,El([.004,0,0],[.028,.075,.065]),Tu(.012,[[0,0,-.03],[-.014,-.012,-.12],[-.05,-.03,-.2],[-.09,-.045,-.27]],[.042,.027,.019,.004]),two(s=>Cp([.004,s*.04,.02],[.008,s*.05,.07],.022,.017))),'#5a4a96',{cl:.8,cf:(x,y,z)=>z>.045?'#7a6abc':'#4a3a82'})],360,.0085],
 // one finger: from the knuckle along +z, it hooks in towards -x
 r_nfin:[()=>{const pts=[[0,0,0],[.022,.002,.09],[.024,.004,.175],[-.005,.002,.235],[-.04,0,.255]];
  return[P(U(.006,Tu(.004,pts,[.024,.017,.016,.012,.009]),Sp(pts[1],.026),Sp(pts[2],.023)),'#6a58aa',{cl:.8,cf:(x,y,z)=>Math.abs(z-.09)<.02||Math.abs(z-.175)<.018?'#9a8ade':z>.19?'#b8b0ee':'#5a4a96'}),
   P(Tu(.002,[[-.036,0,.253],[-.068,0,.258],[-.085,0,.235]],[.0085,.006,.0015]),'#dce8ff',{cl:1})]},300,.006],
 // one white eye, looks along +z
 r_eye1:[()=>{const e=El([0,0,0],[.075,.046,.03]);return[P(e,'#f4fbff',{e:1}),P(skin_(e,El([0,0,.03],[.021,.038,.04]),.004),'#0c0818',{nl:1}),P(Sp([-.02,.012,.03],.008),'#ffffff',{e:1,nl:1})]},300,.0065],
 // the hand out of the floor, from the wrist up, the fingers close towards +z
 r_ghand:[()=>{const f=[[-.07,.33,-1],[-.026,.375,-.33],[.024,.37,.33],[.07,.32,1]];
  return[P(U(.02,Cp([0,-.06,-.02],[0,.15,0],.048,.03),El([0,.19,0],[.06,.062,.03]),f.map(([x,y,s])=>[Tu(.006,[[s*.036,.2,0],[x,y-.06,-.012],[x*1.08,y,.012],[x,y+.012,.065]],[.023,.017,.014,.009]),Sp([x,y-.06,-.012],.0215),Sp([x*1.08,y,.012],.018)]),
     Tu(.008,[[-.035,.15,0],[-.11,.2,.015],[-.125,.26,.04],[-.095,.29,.075]],[.027,.021,.017,.01])),'#241a44',{cl:.8,cf:(x,y)=>y>.31?'#4a3a86':y<.04?'#120c22':'#241a44'}),
   P(U(0,f.map(([x,y])=>Tu(.002,[[x,y+.014,.062],[x*.96,y-.002,.095],[x*.94,y-.03,.104]],[.0095,.007,.0015])),Tu(.002,[[-.095,.29,.074],[-.068,.29,.096],[-.05,.27,.1]],[.01,.007,.0015])),'#dce8ff',{cl:1})]},900,.0085],

 // ---- blood moon: the iron window the moon turns in, faces +z
 r_bframe:[()=>[P(U(.008,To([0,0,0],[0,0,1],.118,.021),ring(8,(a,i)=>{if(i==2)return Cp([0,.12,0],[0,.205,0],.022,.002);const c=Math.cos(a),s=Math.sin(a),l=i%2?.165:.185;return Tu(.004,[[c*.128,s*.128,0],[c*l-s*.012,s*l+c*.012,0]],[.017,.002])})),'#231a2e',{cl:1}),
   P(To([0,0,.017],[0,0,1],.118,.0085),'#dfe4f4',{cl:1,nl:1}),P(U(0,ring(8,a=>Sp([Math.cos(a+.39)*.119,Math.sin(a+.39)*.119,.026],.0095))),'#ff2038',{e:1,nl:1})],760,.0075],
 // the moon itself: the red marks it for the shader, which fills it from below
 r_bmoon:[()=>[P(Sp([0,0,0],.096),'#ff0000',{e:1,sk:1,cs:.9})],360,.01],
 // a bat, looks along +z, the wings go out to the sides
 r_bat:[()=>{const w=s=>Poly([[s*.015,.018],[s*.06,.062],[s*.135,.07],[s*.12,.03],[s*.128,.0],[s*.095,.012],[s*.078,-.026],[s*.052,-.004],[s*.018,-.028]],.007,.003);
  return[P(U(.004,two(w)),'#b0122e',{cl:.6,cf:(x,y)=>y>.046?'#ff4a58':'#b0122e'}),
   P(U(.012,El([0,0,0],[.028,.036,.024]),Sp([0,.032,.006],.024),two(s=>Cp([s*.012,.046,.004],[s*.022,.076,0],.01,.002))),'#4a1a3c',{cl:.7}),
   P(U(0,two(s=>Sp([s*.01,.036,.029],.0065))),'#ff3a2a',{e:1,nl:1})]},360,.0055],
 // thorns round the barrel: radius .3, .5 long
 r_thorn:[()=>{const pt=i=>coil(2.3,i,40,.5);
  return[P(U(.006,Tu(.006,Array.from({length:41},(_,i)=>pt(i)),.019),Array.from({length:13},(_,j)=>{const p=pt(j*3+2),c=p[0]/.3,s=p[1]/.3,q=j%2?1:-1;return Cp([p[0],p[1],p[2]],[p[0]+c*.062,p[1]+s*.062,p[2]+q*.035],.015,.0015)})),'#2a1424',{cl:1,cf:(x,y)=>Math.hypot(x,y)>.33?'#c0162e':'#2a1424'})]},1300,.0095],
 // a silver crescent with points, for the back
 r_bwing:[()=>[P(U(.008,Tu(.008,[[0,0,0],[0,.06,-.03],[0,.085,-.1],[0,.065,-.17],[0,.105,-.215]],[.022,.019,.014,.01,.002]),Tu(.006,[[0,.08,-.07],[0,.14,-.085],[0,.17,-.13]],[.012,.008,.002]),Tu(.006,[[0,.04,-.025],[0,.018,-.085],[0,-.022,-.11]],[.013,.009,.002])),'#d4dcf0',{cl:1,m:.5}),
   P(Sp([0,.006,0],.028),'#231a2e',{cl:1}),P(Sp([.022,.006,.004],.012),'#ff2038',{e:1})],360,.0065],

 // ---- what only the shows use. The huge moon behind
 r_fmoon:[()=>{const c=[[.035,.04,.075,.026],[-.05,-.01,.08,.018],[.005,-.055,.08,.022],[-.03,.062,.07,.012],[.066,-.028,.068,.013]];
  return[P(Sp([0,0,0],.1),'#ff3226',{e:1,cf:(x,y,z)=>{for(const[a,b,d,r]of c)if(Math.hypot(x-a,y-b,z-d)<r)return'#c0101e';return Math.hypot(x+.02,y-.015)>.082?'#ff6a30':'#ff3226'}})]},600,.007],
 // a cape with nobody in it, stands on y 0
 r_cape:[()=>{const outer=Cy([0,0,0],[0,.24,0],.15,.01,.055),shell=Su(.004,outer,Cy([0,-.03,0],[0,.27,0],.128,.004,.03),Bx([0,.12,.17],[.075,.16,.13],.02),ring(9,a=>Sp([Math.sin(a+.3)*.155,-.012,Math.cos(a+.3)*.155],.043)));
  return[P(shell,'#1a0c20',{cl:.6,cf:(x,y,z)=>Math.hypot(x,z)<.135-y*.38?'#c01430':'#1a0c20'}),
   P(U(.008,two(s=>Tu(.01,[[s*.02,.225,-.052],[s*.075,.26,-.035],[s*.105,.33,-.012]],[.024,.019,.002]))),'#1a0c20',{cl:.6,cf:(x,y,z)=>z>-.024?'#c01430':'#1a0c20'}),
   P(U(0,two(s=>Sp([s*.047,.236,.036],.015))),'#d4dcf0',{cl:1})]},800,.0085],
};
