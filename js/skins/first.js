// The first eight skins. They have guns sculpted for them, so the baked weight aM.w says what moves (`own`).
// README.md explains every field.
export default [
  { name: 'Classic', need: 0, rank: 0 },
  {
    name: 'Bubblegum drip', need: 10, rank: 1, own: true,
    color: `vec2 g=q*9.,c=floor(g);vec2 o=.5+.25*(h2(c)-.5);float d=length(fract(g)-o);return vec4(mix(vec3(.2,.9,.78),h1(c)>.5?vec3(1.,.95,.6):vec3(1.),step(d,.16+.05*sin(t*3.+h1(c)*6.))),.2);`,
    move: `p.y-=w*(.05+.05*sin(t*2.4+floor(p.z*6.)*2.1));p.x+=w*.015*sin(t*3.+p.z*8.);`,
    // Bubblegum drip: a wet, stretchy pop
    loud: 0.7,
    sound({ tone, noise, notes, semi, pick5, rr }, q, n) {
      tone('sine', rr(300, 380), rr(900, 1150), q ? .05 : .09, q ? .3 : .5);
      noise('lowpass', 1100, 300, q ? .05 : .13, q ? .3 : .55, { q: 7, dl: .02 });
      if (!q) { tone('sine', 700, 190, .16, .35, { dl: .1, vib: [22, 60] }); noise('bandpass', 1500, 700, .05, .3, { q: 5, dl: .22 }); }
    },
  },
  {
    name: 'Disco', need: 30, rank: 5, own: true,
    color: `vec2 g=vec2(p.z*7.,atan(p.y-.12,p.x)*3.2);vec2 c=floor(g),f=abs(fract(g)-.5);float k=h1(c+floor(t*3.+h1(c)*2.));vec3 o=hue(k+t*.1);o=mix(o,vec3(1.),step(.82,k)*.8);return vec4(mix(o*(.55+.6*k),vec3(.1,.05,.2),smoothstep(.41,.45,max(f.x,f.y))),.85);`,
    gear: ['ball', 'star', 'star'],
    at(o, i, t, b) {
      if(!i){o.position.set(0,b.c+b.r+.42+.03*Math.sin(t*3),b.z0+b.L*.22);o.rotation.y=t*2.2}else{const a=t*1.6+i*3.14;o.position.set(Math.cos(a)*(b.r+.3),b.c+Math.sin(a)*(b.r+.3),b.m+(i-1.5)*b.L*.35);o.rotation.set(0,1.57,t*3)}
    },
    view: [.75, .3, .6],
    // Disco: a funky synth stab that climbs with every shot
    loud: 1.8,
    sound({ tone, noise, notes, semi, pick5, rr }, q, n) {
      const f = 330 * semi([0, 3, 5, 7, 10, 12, 10, 7][n % 8]);
      tone('sawtooth', f, f, q ? .06 : .16, q ? .13 : .24, { lp: q ? 2200 : 3000 });
      tone('square', f * 2, f * 2, q ? .04 : .1, q ? .05 : .1, { lp: 3600 });
      if (!q) { tone('sawtooth', f * 1.5, f * 1.5, .16, .16, { lp: 2600 }); noise('highpass', 7000, 6000, .05, .2, { dl: .11 }); noise('highpass', 7000, 6000, .05, .16, { dl: .22 }); }
    },
  },
  {
    name: 'Lava', need: 100, rank: 13, own: true,
    color: `vec2 m=q*4.+vec2(t*.22,sin(t*.3)*.2);vec4 v=vor(m,t*.5);float c=v.y+ns(m*3.)*.12;float w=.1+.12*heat+.03*sin(t*3.);vec3 hot=mix(vec3(1.,.16,.02),vec3(1.,.86,.25),smoothstep(w,w*.25,c));float e=smoothstep(w+.07,w,c);return vec4(mix(vec3(.13,.05,.1)+.05*h1(v.zw),hot,e),.35+.65*e);`,
    move: `p+=n*w*.018*(1.+sin(t*4.+p.z*6.));`,
    // Lava: a deep burn with crackling stones
    loud: 1.4,
    sound({ tone, noise, notes, semi, pick5, rr }, q, n) {
      tone('sawtooth', 92, 40, q ? .07 : .3, q ? .3 : .5, { lp: 420 });
      noise('lowpass', 700, 180, q ? .07 : .4, q ? .3 : .6, { q: 2 });
      for (let i = q ? 1 : 6; i--;) noise('bandpass', rr(1400, 3200), rr(700, 1200), .018, .35, { q: 4, dl: rr(.02, q ? .05 : .36) });
    },
  },
  {
    name: 'Aquarium', need: 300, rank: 26, own: true,
    help: `float fish(vec2 q,float w){float b=length(q*vec2(1.,1.9))-.115;vec2 k=q+vec2(.15,0.);k.y+=sin(w)*.02;float tl=max(abs(k.y)-(-k.x+.02)*.9,max(-k.x-.085,k.x-.02));return min(b,tl);}`,
    color: `vec3 o=mix(vec3(.02,.25,.62),vec3(.15,.8,.95),smoothstep(-.35,.45,q.y));float ca=vor(q*5.+t*.25,t).y;o+=.35*smoothstep(.09,.02,ca)*smoothstep(-.2,.4,q.y);for(int i=0;i<4;i++){float f=float(i),d=mod(f,2.)*2.-1.;vec2 c=vec2(mod(t*(.22+.06*f)+f*.83,3.4)-1.2,.12+.2*sin(f*2.3)+.05*sin(t*1.4+f));vec2 r=(q-vec2(c.x*d+ (d<0.?1.:0.),c.y))*vec2(d,1.);float k=fish(r,t*9.+f);vec3 fc=i==0?vec3(1.,.5,.08):i==1?vec3(1.,.85,.15):i==2?vec3(1.,.25,.55):vec3(.95);if(k<.016)o=vec3(.05,.06,.2);if(k<0.)o=mix(fc,vec3(1.),step(abs(r.x),.018));if(length(r-vec2(.065,.018))<.017)o=vec3(.03);}for(int i=0;i<7;i++){float f=float(i);vec2 b=vec2(fract(f*.37)*2.4-.8+.03*sin(t*3.+f),fract(t*.25+f*.29)*1.3-.6);float d=length(q-b);if(d<.03+.012*mod(f,3.))o=mix(o,vec3(.9,1.,1.),.75);}return vec4(o,.8);`,
    move: `p.x+=w*.08*sin(t*2.6+p.y*7.+p.z*3.);p.z+=w*.05*cos(t*2.1+p.y*6.);`,
    gear: ['fishA', 'fishB', 'fishA'],
    at(o, i, t, b) {
      const a=-t*(.9+.2*i)+i*2.1;o.position.set(Math.cos(a)*(b.r+.34),b.c+.12+Math.sin(t*2+i*2)*.16,b.m+Math.sin(a)*(b.L*.36));o.rotation.y=Math.atan2(-Math.sin(a)*(b.r+.34),Math.cos(a)*b.L*.36)+3.14+Math.sin(t*11+i)*.22
    },
    // Aquarium: bubbles on their way up
    loud: 0.7,
    sound({ tone, noise, notes, semi, pick5, rr }, q, n) {
      for (let i = 0; i < (q ? 1 : 5); i++) { const f = rr(420, 760) * (1 + i * .16); tone('sine', f, f * 2.1, .055, q ? .32 : .36, { dl: i * .055 }); }
      if (!q) noise('bandpass', 620, 1500, .26, .5, { q: 2.2, a: .04 });
    },
  },
  {
    name: 'Galaxy', need: 1000, rank: 44, own: true,
    color: `vec2 u=sc*1.4+p.zy*1.5;float a=ns(u*1.3+t*.08)*.6+ns(u*3.1-t*.1)*.4;vec3 o=mix(vec3(.06,.02,.2),vec3(.5,.1,.75),smoothstep(.3,.7,a));o=mix(o,vec3(1.,.3,.6),smoothstep(.6,.85,a));o=mix(o,vec3(.1,.6,.95),smoothstep(.55,.8,ns(u*1.7+9.-t*.06))*.7);for(int i=0;i<3;i++){float f=float(i)+1.;vec2 g=u*(3.+2.5*f)+vec2(t*.15*f,f*7.);vec2 c=floor(g);float r=h1(c);vec2 d=abs(fract(g)-.5);float st=(.06*r)/(d.x*d.y*40.+.25*length(d)+.02);o+=step(.55,r)*smoothstep(.16,.7,st)*(.9+.5*sin(t*4.+r*40.));}return vec4(o,.92);`,
    move: `p+=n*w*.016*sin(t*3.+p.z*9.);`,
    gear: ['planet', 'moon'],
    at(o, i, t, b) {
      const a=t*(i?2.6:.9)+i*2;if(!i)o.position.set(-.1,b.c+b.r+.42+.05*Math.sin(t*1.7),b.z0+b.L*.25);else o.position.set(-.1+Math.cos(a)*.46,b.c+b.r+.42+Math.sin(a)*.2,b.z0+b.L*.25+Math.sin(a)*.46);o.rotation.set(.35,t*1.2,.25)
    },
    view: [.75, .3, .6],
    // Galaxy: a shimmering laser
    loud: 1,
    sound({ tone, noise, notes, semi, pick5, rr }, q, n) {
      tone('sine', 2100, 380, q ? .06 : .24, q ? .2 : .36, { rv: q ? 0 : .8, vib: [38, 130] });
      if (q) return;
      tone('triangle', 1050, 190, .3, .24, { rv: .6 });
      notes('sine', 1319, [0, 7, 12, 19], .06, .22, .09, { dl: .1, rv: 1.2 });
    },
  },
  {
    name: 'Thunder', need: 3000, rank: 63, own: true,
    color: `vec3 o=mix(vec3(.05,.07,.25),vec3(.14,.2,.55),ns(q*3.+t*.3));float fl=0.;for(int i=0;i<3;i++){float f=float(i),sd=floor(t*5.+f*.33);float y=(ns(vec2(q.x*4.+sd*3.1,sd+f*9.))-.5)*.7+(ns(vec2(q.x*14.,sd*2.+f))-.5)*.16+.1;float d=abs(q.y-y);float on=step(.35,h1(vec2(sd,f)));fl+=on*(smoothstep(.035,.012,d)*1.4+.02/(d+.05));}o+=vec3(.45,.75,1.)*fl;return vec4(o,.85);`,
    move: `p.x+=w*.02*sin(t*43.+p.z*9.)*step(.55,fract(t*1.7+p.z));`,
    gear: ['arc', 'arc', 'arc'],
    at(o, i, t, b) {
      const k=Math.floor(t*9+i*.37),h=Math.abs(Math.sin(k*78.233+i*37.7)*43758.5)%1,a=h*6.28;o.visible=h>.25;o.position.set(Math.cos(a)*(b.r+.1),b.c+Math.sin(a)*(b.r+.1),b.m+(i-1)*b.L*.3);o.rotation.set(0,0,a);o.scale.set(1,1,.7+h*.8)
    },
    // Thunder: a sharp electric crack, then a roll
    loud: 1.5,
    sound({ tone, noise, notes, semi, pick5, rr }, q, n) {
      noise('highpass', 5200, 2600, q ? .025 : .05, q ? .3 : .6);
      tone('square', rr(1500, 2300), 110, q ? .045 : .1, q ? .12 : .22, { vib: [95, 600] });
      if (q) return;
      for (let i = 0; i < 4; i++) noise('bandpass', rr(3000, 5200), 2000, .02, .34, { q: 3, dl: .05 + i * rr(.03, .05) });
      noise('lowpass', 240, 70, .75, .8, { dl: .1, a: .05, rv: .7 });
    },
  },
  {
    name: 'Liquid gold', need: 10000, rank: 81, own: true,
    color: `float w=sin(q.x*7.+t*1.5+3.*ns(q*3.+t*.4))*.5+.5;vec3 o=mix(vec3(.86,.45,.05),vec3(1.,.83,.2),smoothstep(.25,.55,w));o=mix(o,vec3(1.,.98,.75),smoothstep(.78,.84,w));float sw=abs(fract(q.x*.35+q.y*.2-t*.35)-.5);o+=vec3(1.)*smoothstep(.04,.02,sw);return vec4(o,.5);`,
    move: `p.y-=w*(.03+.04*sin(t*1.8+floor(p.z*5.)*1.7));`,
    gear: ['wing', 'wing'],
    at(o, i, t, b) {
      const q=i?-1:1,f=Math.sin(t*5)*.38;o.position.set(q*(b.r*.62),b.c+b.r*.55,b.z0+b.L*.42);o.scale.x=q;o.rotation.z=q*(.45+f)
    },
    view: [0, 0, .7],
    // Liquid gold: a ringing coin
    loud: 1.3,
    sound({ tone, noise, notes, semi, pick5, rr }, q, n) {
      const f = 1568 * semi(pick5[n % 5]) / (q ? 1 : 2);
      tone('sine', f, f, q ? .09 : .42, q ? .14 : .26, { rv: q ? 0 : .7 });
      tone('sine', f * 2.76, f * 2.76, q ? .05 : .2, q ? .07 : .12);
      if (!q) notes('triangle', f, [0, 7, 12], .055, .16, .12, { dl: .06, rv: .5 });
    },
  },
];
