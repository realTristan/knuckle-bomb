// Set A: skins 8 to 21. README.md says how to make one. The gear is modelled in tools/gear_a.js
const TAU = Math.PI * 2;
// 0 to 1 and round again, each piece at its own time
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
// pops out with a bounce, stays, shrinks away
const grow = k => k < .18 ? Math.sin(k / .18 * 2.1) * 1.16 : k > .9 ? Math.max(.001, (1 - k) * 10) : 1;
const orbit = (o, a, r, b, z) => o.position.set(Math.cos(a) * r, b.c + Math.sin(a) * r, z);
// a drop that swells under the gun, lets go and falls
const drip = (o, k, b, u, a = Math.PI) => {
  b.sit(o, u, a, -.02);
  o.rotation.set(0, 0, 0);
  const s = k < .6 ? k / .6 : 1, f = Math.max(0, k - .7);
  o.scale.set(.4 + .6 * s, .1 + 1.1 * s, .4 + .6 * s);
  o.position.y -= f * f * 9;
  if (k > .96) o.scale.setScalar(.001);
};

export default [
  {
    name: 'Ice crystal', need: 3450, rank: 65,
    // cut ice with a light that runs through it, and snow on top
    color: `vec2 g=u*4.2;vec4 v=vor(g,0.);vec2 c=v.zw,f=g-c-.5-.4*sin(6.28*h2(c)),k=h2(c+3.)-.5;
      relief=dot(f,k)*.09;shine=1.;float r=h1(c+9.);
      vec3 o=mix(#1668d8,#62ccff,r*.8+.2*ms(t*1.5+r*20.));
      float w=abs(fract(p.z*.45+p.y*.3-t*.28)-.5);o=mix(o,#ffffff,cut(w-.03)*.6);
      o=mix(o,#ffffff,cut(v.y-.05)*.85);
      o=mix(o,#ffffff,cut(h1(c+floor(t*2.+r*9.))-.03)*.9);
      float e=hi-.8+.07*sin(p.z*11.)+.04*sin(p.z*27.+2.)+.14*no.y;
      if(e>0.){relief=.035*smoothstep(0.,.09,e);shine=.2;}
      o=mix(o,#f6fdff,cut(-e));o=inked(o,e,.014);
      return vec4(o,.25);`,
    metal: `mix(base,#a9ecff,.55)+.1*step(.93,fract(p.z*.8-t*.3))`,
    gear: ['a_shard', 'a_shard', 'a_shard', 'a_flake', 'a_flake', 'a_flake'],
    at(o, i, t, b) {
      if (i < 3) { b.sit(o, .16 + .3 * i, [.35, -.5, .3][i], -.03); o.scale.setScalar(grow(turn(t, .16, i, 3)) * (1 - i * .1)); return; }
      const k = turn(t, .22, i, 3);
      o.position.set(Math.sin(i * 2 + t) * .2 + (i - 4) * .28, b.c + b.r + .5 - k * (b.r * 2 + .7), b.z0 + b.L * (.2 + .25 * (i - 3)));
      o.rotation.set(t * .9 + i, t * .7, t * 1.3); o.scale.setScalar(Math.max(.001, Math.min(1, k * 8, (1 - k) * 8)));
    },
    view: [0, 0, .7],
    // a glass chime and a crack
    loud: 1.2,
    sound({ tone, noise, notes, pick5, semi }, q, n) {
      const f = 2093 * semi(pick5[n % 5]);
      tone('sine', f, f, q ? .06 : .3, q ? .18 : .26, { rv: q ? 0 : .8 });
      noise('highpass', 6200, 4200, .02, q ? .2 : .45);
      if (q) return;
      noise('bandpass', 3600, 2400, .03, .4, { q: 5, dl: .05 });
      notes('triangle', f / 2, [12, 7, 4, 0], .05, .12, .12, { dl: .07, rv: .6 });
    },
  },
  {
    name: 'Neon', need: 7650, rank: 77,
    // glass tubes on a night black gun. A pulse runs along them and one of them has a loose contact
    line: '#ff2fc0',
    color: `float z=u.x*2.6,w=abs(fract(z-u.y*1.2*sign(u.y-.02)+.5)-.5)/2.6,id=floor(z-u.y*1.2*sign(u.y-.02)+.5);
      float l=abs(fract(u.y*5.+.25)-.5)/5.,on=step(.12,h1(vec2(floor(t*9.),id))+step(.5,mod(id,4.)));
      vec3 a=mod(id,2.)<.5?#ff2fc0:#25eaff;float pulse=.65+.35*ms(p.z*6.-t*9.);
      vec3 o=mix(#120826,#241050,step(.5,fract(u.x*14.)));
      o=mix(o,a,on*pulse*.55*(1.-smoothstep(.02,.1,w)));
      o=mix(o,a*.35,cut(w-.034));o=mix(o,mix(a,#ffffff,.55*pulse+.1),cut(w-.022)*mix(.25,1.,on));
      o=mix(o,#ffe93a*(.5+.5*pulse),cut(max(l-.009,.1-w)));
      relief=.02*(1.-smoothstep(0.,.026,w));
      return vec4(o,.92);`,
    metal: `mix(#1b0f38,mix(#ff2fc0,#25eaff,ms(p.z*5.-t*6.)),step(.72,fract(p.z*5.-t*1.5)))`,
    gear: ['a_nheart', 'a_nbolt', 'a_nstar', 'a_nheart'],
    at(o, i, t, b) {
      const a = .7 + i * 1.75;
      o.position.set(Math.sin(a) * (b.r + .2), b.c + Math.cos(a) * (b.r + .16) + .03 * Math.sin(t * 2 + i), b.z0 + b.L * (.14 + .21 * i));
      o.rotation.y = Math.sin(a) * 1.57 + .25 * Math.sin(t * 1.4 + i);
      // buzzes off for a moment now and then
      const dark = Math.sin(t * 1.7 + i * 2.3) > .88 && Math.sin(t * 50) > 0;
      o.scale.setScalar(dark ? .001 : 1 + .12 * Math.sin(t * 6 + i * 2));
    },
    view: [0, 0, .7],
    // mains hum with a bright synth on top
    loud: 1.1,
    sound({ tone, notes, noise, semi }, q, n) {
      const f = 220 * semi([0, 7, 10, 12][n % 4]);
      tone('sawtooth', f, f * 1.01, q ? .06 : .22, q ? .22 : .24, { lp: 2600, vib: [50, 14] });
      noise('bandpass', 4200, 4600, q ? .03 : .07, q ? .14 : .25, { q: 6 });
      if (!q) notes('square', f * 4, [0, 12, 7], .06, .09, .07, { dl: .05, lp: 4200, rv: .5 });
    },
  },
  {
    name: 'Pixel', need: 590, rank: 36,
    // a little jumping game scrolls by: sky, hills, grass and earth, all made of blocks
    color: `vec2 g=vec2(u.x*13.,hi*9.);float s=floor(t*5.);vec2 c=floor(g);vec2 m=c+vec2(s,0.);
      vec3 o=c.y>6.?#4fb8ff:#8fd8ff;
      vec2 d=floor(vec2(c.x+floor(s*.4),c.y));if(c.y>5.&&h1(vec2(floor(d.x/4.),d.y*.0+7.))>.45&&(c.y>6.||mod(d.x,4.)>0.)&&c.y<8.)o=#ffffff;
      float hill=2.+floor(3.2*ns(vec2(m.x*.28,3.)));
      if(c.y<=hill+1.)o=mod(m.x+c.y,2.)<1.?#4cc94a:#3fb244;
      if(c.y<hill)o=h1(m)>.8?#7a431d:mod(m.x+c.y,2.)<1.?#b9713a:#a66231;
      if(c.y==hill+3.&&h1(vec2(m.x,5.))>.82)o=ms(t*8.)>.35?#ffd21f:#fff3a0;
      if(c.y<1.&&h1(vec2(floor(m.x/5.),9.))>.6)o=mod(s,2.)<1.?#ff7a1f:#ffb52e;
      vec2 f=abs(fract(g)-.5);float e=max(f.x,f.y);relief=-.02*smoothstep(.34,.5,e);shine=.1;
      return vec4(mix(o,o*.62,cut(.455-e)),.3);`,
    move: `vec3 k=floor(p/.05+.5)*.05;p=mix(p,k,w*.5);`,
    metal: `mix(base,mod(floor(p.z*13.)+floor(p.y*13.)+floor(p.x*13.),2.)<1.?#d8deee:#98a2bd,.8)`,
    gear: ['a_pheart', 'a_pcoin', 'a_pcoin', 'a_pcoin'],
    at(o, i, t, b) {
      // everything moves in steps, like an old game
      const s = Math.floor(t * 10) / 10;
      if (!i) { o.position.set(0, b.c + b.r + .42 + (Math.floor(t * 3) % 2) * .06, b.z0 + b.L * .2); o.rotation.y = 1.57; o.scale.setScalar(Math.floor(t * 3) % 2 ? 1.15 : 1); return; }
      const k = (s * .7 + i / 3) % 1;
      o.position.set((i % 2 ? 1 : -1) * (b.r + .16), b.c + Math.sin(k * Math.PI) * .42, b.z0 + b.L * (.1 + .8 * k));
      o.rotation.y = Math.floor(t * 8 + i) * Math.PI / 4;
    },
    view: [.2, .1, .6],
    // two notes of an old game console
    loud: .8,
    sound({ tone, notes, noise, semi }, q, n) {
      const f = 494 * semi([0, 5, 7, 12][n % 4]);
      if (q) return tone('square', f * 2, f * 2, .04, .14);
      notes('square', f, [0, 7, 12, 19], .045, .05, .2);
      noise('lowpass', 2400, 300, .12, .35, { dl: .02 });
    },
  },
  {
    name: 'Hologram', need: 18500, rank: 92,
    // only light: you can look through it, lines run up it and the picture jumps sometimes
    line: '#7ff6ff',
    color: `float s=fract(p.y*17.-t*1.1),b=abs(fract(p.z*.5-t*.45)-.5),n=h1(vec2(floor(p.y*40.),floor(t*14.)));
      vec3 o=mix(#0a50c8,#22b8ff,hi*.6+.25*ms(p.z*4.+t*2.));
      o=mix(o,#9dfcff,cut(s-.3)*.55);
      vec2 g=abs(fract(u*6.)-.5)/6.;float l=min(g.x,g.y);o=mix(o,#d6ffff,cut(l-.0045));
      o=mix(o,#ff5fe0,cut(b-.018)*.9);o+=#9dfcff*smoothstep(.45,.9,rim);
      see=clamp(.5+.3*cut(s-.3)+.5*cut(l-.0045)+.7*smoothstep(.4,.8,rim)+cut(b-.018)+.25*step(.9,n),0.,.95);
      return vec4(o,1.);`,
    move: `float j=step(.93,fract(t*.63))*w;p.x+=j*.03*sin(floor(p.y*18.)*2.+floor(t*30.));p+=n*w*.004*sin(t*20.);`,
    metal: `mix(#1579e0,#8ffaff,step(.5,fract(p.y*17.-t*1.1)))`,
    gear: ['a_hring', 'a_hring', 'a_hcube'],
    at(o, i, t, b) {
      if (i < 2) {
        const k = turn(t, .3, i, 2);
        o.position.set(0, b.c, b.z0 + b.L * k); o.rotation.z = t * 2 * (i ? -1 : 1);
        o.scale.setScalar((b.r + .14) * 2 * Math.max(.001, Math.min(1, k * 7, (1 - k) * 7)));
        return;
      }
      o.position.set(0, b.c + b.r + .42, b.z0 + b.L * .25);
      o.rotation.set(t * .9, t * 1.3, 0); o.scale.setScalar(1 + .1 * Math.sin(t * 5));
    },
    view: [.3, .1, .7],
    // a picture switching on
    loud: 1,
    sound({ tone, notes, noise }, q) {
      tone('sine', 620, 1860, q ? .05 : .16, q ? .24 : .3, { vib: [60, 90], rv: q ? 0 : .7 });
      if (q) return;
      notes('sine', 1865, [0, 5, 12], .07, .2, .12, { dl: .1, rv: 1.1 });
      noise('bandpass', 5200, 7600, .18, .2, { q: 8, a: .05 });
    },
  },
  {
    name: 'Glitch', need: 11500, rank: 84,
    // the gun falls apart into broken picture lines and jumps back
    color: `float f=floor(t*9.),y=floor(hi*11.),jump=step(.72,h1(vec2(y,f)))*(h1(vec2(f,y+4.))-.5)*.5;
      vec2 g=vec2(u.x+jump,u.y),c=floor(g*vec2(7.,11.));float r=h1(c+floor(t*3.+h1(c)*5.)*.37);
      vec3 o=mix(#17122e,#2c2360,step(.5,fract((g.x+g.y)*6.)));
      if(r>.52)o=#ff2fd0;if(r>.68)o=#1ff4ff;if(r>.84)o=#f4ff3a;if(r>.93)o=#ffffff;
      vec2 q2=floor(u*22.);if(h1(floor(u*2.3)+floor(t*1.5)*3.1)>.72)o=mod(q2.x+q2.y,2.)<1.?#ff2fd0:#120c22;
      float s=abs(fract(hi*1.1-t*.9)-.5);o=mix(o,#ffffff,cut(s-.02)*.8);
      o*=.82+.18*step(.35,fract(p.y*36.));
      return vec4(o,.85);`,
    move: `float y=floor(p.y*9.),f=floor(t*9.),r=h1(vec2(y,f));p.z+=w*step(.8,r)*(h1(vec2(f,y+2.))-.5)*.22;p.x+=w*step(.9,r)*.05;`,
    metal: `mix(base,h1(vec2(floor(p.z*9.),floor(t*8.)))>.5?#1ff4ff:#ff2fd0,step(.7,h1(vec2(floor(p.z*9.),floor(t*8.)+5.))))`,
    gear: ['a_bits', 'a_bits', 'a_bits', 'a_bits'],
    at(o, i, t, b) {
      const k = Math.floor(t * 8 + i * .31), h = s => Math.abs(Math.sin(k * 12.9898 + i * 78.233 + s) * 43758.5453) % 1, a = h(1) * TAU;
      o.position.set(Math.cos(a) * (b.r + .12), b.c + Math.sin(a) * (b.r + .12), b.z0 + b.L * (.1 + .8 * h(2)));
      o.rotation.y = 1.57 * (h(3) > .4 ? 1 : 0);
      o.scale.set(.5 + h(4) * 1.7, .6 + h(5), 1);
      if (h(6) < .3) o.scale.setScalar(.001);
    },
    view: [.2, .1, .7],
    // a stuttering crash, never the same twice
    loud: .9,
    sound({ tone, noise, rr }, q) {
      if (q) return tone('square', rr(300, 2600), rr(200, 3000), .035, .14);
      const f = rr(180, 420);
      for (let i = 0; i < 4; i++) tone('square', f, f * (i % 2 ? 1.5 : 1), .025, .2, { dl: i * .045 });
      tone('sawtooth', rr(1800, 3200), 90, .1, .16, { dl: .19, lp: 3400 });
      noise('bandpass', rr(1800, 5000), 900, .05, .35, { q: 3, dl: .02 });
    },
  },
  {
    name: 'Candy cane', need: 180, rank: 20,
    // the stripes run round and round like on a barber's pole
    color: `float s=fract((p.z+(p.y+p.x)*.8)*2.3-t*.22),d=abs(s-.5)-.25,k=abs(s-.96)-.02;
      vec3 o=mix(#fff8f4,#f02345,cut(d/2.3));o=mix(o,#2fb457,cut(k/2.3));
      relief=.016*(1.-smoothstep(0.,.5,abs(d)*4.))*-1.;shine=1.;
      o=inked(o,d/2.3,.009);return vec4(o,.1);`,
    metal: `mix(#ffffff,#f02345,step(.5,fract((p.z+(p.y+p.x)*.8)*3.2-t*.3)))*(.7+.3*base)`,
    gear: ['a_cane', 'a_cane', 'a_mint', 'a_mint', 'a_mint'],
    at(o, i, t, b) {
      if (i < 2) { b.sit(o, .2 + i * .35, i ? -.45 : .45, 0); o.rotateY(i ? 2.6 : .4); o.rotateZ(.16 * Math.sin(t * 3 + i * 2)); return; }
      const a = t * 1.3 + i * TAU / 3;
      orbit(o, a, b.r + .26, b, b.m + (i - 3) * b.L * .26);
      o.rotation.set(0, 1.57 + .3 * Math.sin(t), t * 4);
    },
    view: [0, 0, .7],
    // sleigh bells
    loud: 1.3,
    sound({ tone, noise, notes, semi }, q, n) {
      const f = 1760 * semi([0, 0, 0, 3, -4, -2, 0][n % 7]);
      noise('highpass', 8200, 7000, q ? .03 : .06, q ? .2 : .3);
      tone('sine', f, f, q ? .05 : .2, q ? .2 : .24);
      if (q) return;
      tone('sine', f * 2.7, f * 2.7, .12, .1);
      for (let i = 1; i < 4; i++) noise('highpass', 8200, 7200, .04, .2, { dl: i * .07 });
      notes('triangle', f / 2, [0, 4, 7], .08, .12, .1, { dl: .06 });
    },
  },
  {
    name: 'Chocolate', need: 765, rank: 40,
    // a bar of milk chocolate, melting from the top, with white chocolate drawn over it
    color: `vec2 g=u*vec2(4.6,6.2),c=floor(g),f=abs(fract(g)-.5);float e=max(f.x,f.y);
      relief=-.034*smoothstep(.27,.46,e);vec3 o=mix(#8a4a22,#a25c2e,h1(c)*.7);o=mix(o,#4a210f,cut(.452-e));
      float b=length((fract(g)-.5)*vec2(1.,.75));relief+=.008*(1.-smoothstep(0.,.03,abs(b-.13)));shine=.45;
      float d=hi-.56+.1*sin(p.z*7.+1.)+.12*ms(p.z*19.)*ms(t*.9+p.z*5.)+.1*no.y;
      if(d>0.){o=#54240e;relief=.04*smoothstep(0.,.08,d);shine=1.;
        float z=abs(u.y-.02-.07*sin(u.x*17.+.6*sin(t*.7)))-.012;if(no.y<.75&&d>.06||no.y>=.75){o=mix(o,#fff0d6,cut(z));relief+=.012*(1.-smoothstep(-.01,.016,z));}}
      o=inked(o,d,.013);return vec4(o,.06);`,
    move: `p.y-=w*.012*(1.+sin(t*1.6+p.z*7.))*step(0.,n.y+.3);`,
    gear: ['a_cdrip', 'a_cdrip', 'a_cdrip', 'a_berry', 'a_berry'],
    at(o, i, t, b) {
      if (i < 3) return drip(o, turn(t, .33, i, 3), b, .2 + .27 * i);
      const a = t * 1.1 + i * Math.PI;
      orbit(o, a, b.r + .28, b, b.m + (i - 3.5) * b.L * .4);
      o.rotation.set(Math.sin(t * 2) * .3, t * 2, .3);
    },
    view: [0, 0, .75],
    // a snap, then something warm and thick
    loud: 1,
    sound({ tone, noise }, q) {
      noise('bandpass', 1900, 1300, .02, q ? .35 : .6, { q: 2 });
      tone('sine', 260, 130, q ? .05 : .22, q ? .3 : .42, { dl: .015 });
      if (q) return;
      noise('bandpass', 1500, 900, .02, .4, { q: 3, dl: .05 });
      tone('triangle', 196, 98, .25, .3, { dl: .1, vib: [7, 12] });
    },
  },
  {
    name: 'Donut', need: 255, rank: 24,
    // pink icing runs down over the dough, with sprinkles on it
    color: `float e=(hi-.42)*.5+.07*sin(p.z*9.+.5*sin(t))+.05*sin(p.z*23.+1.)*ms(t*1.3+p.z*3.)+.12*no.y;
      vec3 o=mix(#d98a3a,#f2b867,ns(u*14.)*.6+.3*no.y+.2);
      relief=.03*smoothstep(0.,.07,e);shine=e>0.?.8:.1;
      o=mix(o,#ff6fb5,cut(-e));o=inked(o,e,.012);
      vec2 g=u*5.5,c=floor(g);vec2 f=(fract(g)-.5-.35*(h2(c)-.5))*rot(h1(c)*6.3+sin(t*2.+h1(c)*9.)*.3);
      float d=box(f,vec2(.24,.09),.085);if(e>.05&&h1(c+3.)>.25){o=mix(o,h1(c+7.)<.33?#ffe14a:h1(c+7.)<.66?#4be1ff:#ffffff,cut(d));relief+=.012*(1.-smoothstep(-.05,.05,d));}
      return vec4(o,.1);`,
    move: `p+=n*w*.008*sin(t*2.+p.z*5.);`,
    gear: ['a_donut', 'a_donut', 'a_donut'],
    at(o, i, t, b) {
      orbit(o, t * 1.1 + i * 2.1, b.r + .26, b, b.m + (i - 1) * b.L * .28);
      o.rotation.set(t * 1.7 + i, t * 1.3, 0);
    },
    view: [0, 0, .7],
    // a soft bite, then a sugary ring
    loud: 1,
    sound({ tone, noise, notes }, q) {
      noise('lowpass', 1400, 400, q ? .04 : .09, .45, { q: 3 });
      tone('triangle', 523, 784, q ? .05 : .1, q ? .25 : .3);
      if (!q) notes('sine', 1047, [0, 4, 7], .07, .14, .16, { dl: .08 });
    },
  },
  {
    name: 'Watermelon', need: 40, rank: 7,
    // striped rind on top, cut open below: red, juicy, with seeds that wiggle
    color: `float e=hi-.52+.03*sin(p.z*6.+t)+.18*no.y;vec3 o;
      if(e>0.){float s=sin(p.z*17.+2.2*ns(u*vec2(5.,11.))+1.4*sin(u.y*16.));o=mix(#62d13c,#17803a,1.-smoothstep(-.12,.12,s-.1));o=mix(o,#a9ef6a,.5*(1.-smoothstep(0.,.1,abs(s-.35))));shine=.9;}
      else{o=mix(#ff3450,#ff6a6f,ns(u*9.+t*.15)*.8);shine=.35;
        o=mix(o,#ffb9a8,smoothstep(-.17,-.09,e));
        vec2 g=vec2(u.x*6.+mod(floor(u.y*5.5),2.)*.5,u.y*5.5),c=floor(g);vec2 f=(fract(g)-.5)*rot(.3*sin(t*5.+h1(c)*20.));
        float d=length(f*vec2(1.9,1.))-.2+.12*f.y;if(e<-.16){o=mix(o,#2b1420,cut(d));o=mix(o,#ffffff,cut(length(f-vec2(-.03,.07))-.035));relief=.014*(1.-smoothstep(-.1,.05,d));}
        o=mix(o,#efffd2,cut(-.085-e));}
      o=inked(o,e+.085,.008);o=inked(o,e,.013);relief+=.03*smoothstep(-.01,.03,e);
      return vec4(o,.08);`,
    gear: ['a_melon', 'a_melon', 'a_seed', 'a_seed', 'a_seed'],
    at(o, i, t, b) {
      if (i < 2) { orbit(o, t * 1.2 + i * Math.PI, b.r + .28, b, b.m + (i - .5) * b.L * .45); o.rotation.set(0, 1.2 + .5 * Math.sin(t * 1.5 + i), .4 * Math.sin(t * 3 + i)); return; }
      // seeds get spat out of the front in an arc
      const k = turn(t, .8, i, 3), s = i % 2 ? 1 : -1;
      o.position.set(s * (b.r * .7 + k * .35), b.c + .5 * k - 1.3 * k * k, b.z1 - .35 + k * .8);
      o.rotation.set(-.4 + k * 2, s * .4, t * 9); o.scale.setScalar(1.6 * Math.max(.001, Math.min(1, (1 - k) * 5)));
    },
    view: [0, 0, .7],
    // a wet crunch and a seed that is spat out
    loud: .9,
    sound({ tone, noise, rr }, q) {
      noise('bandpass', 2300, 800, q ? .04 : .08, q ? .5 : .7, { q: 1.5 });
      tone('sine', rr(900, 1100), 240, q ? .04 : .07, .3);
      if (q) return;
      for (let i = 0; i < 3; i++) noise('bandpass', rr(1200, 2600), 700, .025, .4, { q: 4, dl: .05 + i * .035 });
      tone('sine', 1500, 420, .05, .3, { dl: .2 });
    },
  },
  {
    name: 'Pizza', need: 75, rank: 11,
    // bubbling cheese that runs over the crust, big slices of sausage, basil and olives
    color: `float e=hi-.34+.07*sin(p.z*8.+.6*sin(t*1.1))+.07*sin(p.z*19.)*ms(t*1.2+p.z*4.)+.1*no.y;
      vec3 o=mix(#c97b30,#f0b866,ns(u*12.)*.8+.15);shine=.1;
      if(e>-.05){o=#d8301f;shine=.6;}
      if(e>0.){o=mix(#ffc933,#ffe27a,ns(u*8.+t*.1));relief=.026*smoothstep(0.,.07,e);shine=.5;
        vec2 g=u*3.3+vec2(0.,.35),c=floor(g),f=fract(g)-.5-.2*(h2(c)-.5);float r=length(f),d=r-.33;
        if(h1(c+2.)>.22){vec3 m=mix(#d92a22,#ff5a45,step(.62,ns(u*26.)));o=mix(o,m,cut(d/3.3));o=inked(o,d/3.3,.009);relief+=.018*(1.-smoothstep(-.04,.03,d))-.012*(1.-smoothstep(.05,.3,r));}
        else{vec2 k=f*rot(h1(c)*6.3);float l=length(vec2(k.x*2.1,k.y))-.27;if(h1(c+5.)>.5){o=mix(o,#2fa63c,cut(l/3.3));o=mix(o,#1b6e2c,cut((abs(k.x)-.015)/3.3)*step(l,0.));}else{float a=abs(r-.16)-.075;o=mix(o,#332a45,cut(a/3.3));relief+=.014*(1.-smoothstep(-.03,.03,a));}}
        vec2 g2=u*9.,c2=floor(g2);float b=fract(t*.5+h1(c2)),q3=length(fract(g2)-.5)-.28*b;if(h1(c2+8.)>.86)o=mix(o,#fff3b8,cut(abs(q3)/9.-.004)*(1.-b));}
      o=inked(o,e+.05,.01);o=inked(o,e,.01);return vec4(o,.08);`,
    move: `p.y-=w*.008*(1.+sin(t*1.5+p.z*6.));`,
    gear: ['a_cheese', 'a_cheese', 'a_cheese', 'a_pizza', 'a_pizza'],
    at(o, i, t, b) {
      // the cheese never lets go, it stretches and snaps back
      if (i < 3) { const k = turn(t, .3, i, 3), s = k < .8 ? .3 + k * 1.5 : 1.5 - Math.sin((k - .8) * 5 * 1.57) * 1.2; b.sit(o, .18 + .28 * i, Math.PI, -.03); o.rotation.set(0, 0, 0); o.scale.set(1.25 - s * .4, s, 1.25 - s * .4); return; }
      const a = t + i * Math.PI;
      orbit(o, a, b.r + .32, b, b.m + (i - 3.5) * b.L * .42);
      o.rotation.set(.3 * Math.sin(t * 2), 1.57 + .5 * Math.sin(t * 1.3 + i), Math.sin(t * 2.4 + i) * .4);
    },
    view: [0, 0, .7],
    // a hot sizzle and a rubbery stretch
    loud: 1,
    sound({ tone, noise }, q) {
      noise('highpass', 4200, 6500, q ? .04 : .22, q ? .25 : .26);
      tone('triangle', 196, 392, q ? .05 : .12, q ? .34 : .4, { vib: [30, 20] });
      if (!q) { tone('triangle', 392, 165, .14, .35, { dl: .13, vib: [18, 30] }); noise('lowpass', 900, 300, .06, .4, { q: 4, dl: .02 }); }
    },
  },
  {
    name: 'Slime', need: 1300, rank: 48,
    // wobbly goo with bubbles rising in it. It looks back at you
    color: `vec3 o=mix(#1f9a1d,#8dff3a,hi*.75+.12*sin(p.z*5.+t*1.4)+.1);
      for(int i=0;i<2;i++){float k=3.5+2.5*float(i);vec2 g=vec2(u.x*k,u.y*k-t*(.45+.2*float(i))),c=floor(g),f=fract(g)-.5-.35*(h2(c+4.)-.5);float d=length(f)-.1-.16*h1(c);
        if(h1(c+1.)>.45){o=mix(o,#d4ff8a,cut(d/k)*.75);o=mix(o,#1b7d22,cut((abs(d)-.018)/k)*.7);o=mix(o,#ffffff,cut((length(f-vec2(-.06,.07))-.035)/k));relief+=.008*(1.-smoothstep(-.1,.04,d));}}
      float e=hi-.72+.06*sin(p.z*10.+t*.8)+.05*sin(p.z*23.-t)+.12*no.y;relief+=.035*smoothstep(0.,.1,e);o=mix(o,#c6ff5a,cut(-e)*.55);o=inked(o,e,.008);
      shine=1.;return vec4(o,.3);`,
    move: `p+=n*w*(.016*sin(t*3.2+p.z*7.)+.012*sin(t*2.3-p.y*11.));p.y-=w*.014*ms(t*1.7+p.z*9.);`,
    gear: ['a_eye', 'a_eye', 'a_eye', 'a_goo', 'a_goo', 'a_goo'],
    at(o, i, t, b) {
      if (i > 2) return drip(o, turn(t, .36, i, 3), b, .16 + .28 * (i - 3));
      b.sit(o, [.12, .45, .78][i], [.5, -.35, .9][i], -.02 + .02 * Math.sin(t * 3 + i));
      o.rotateY(Math.sin(t * .9 + i * 2) * 1.1);
      // each blinks in its own time
      const k = (t * .45 + i * .37) % 1, s = [1.1, .85, .7][i];
      o.scale.set(s, s * (k > .94 ? .25 : 1), s);
    },
    view: [0, 0, .8],
    // squelch
    loud: .8,
    sound({ tone, noise, rr }, q) {
      noise('lowpass', rr(500, 800), 1700, q ? .05 : .12, q ? .4 : .6, { q: 9 });
      tone('sine', 150, rr(380, 480), q ? .05 : .11, q ? .34 : .4);
      if (!q) { noise('lowpass', 1600, 260, .14, .55, { q: 8, dl: .12 }); tone('sine', 420, 110, .12, .35, { dl: .13, vib: [26, 40] }); }
    },
  },
  {
    name: 'Jungle vines', need: 1850, rank: 55,
    // old carved stone, and the jungle takes it back while you watch
    color: `vec2 g=u*vec2(3.1,4.6);g.x+=mod(floor(g.y),2.)*.5;vec2 c=floor(g),f=abs(fract(g)-.5);float e=max(f.x-.02,f.y);
      vec3 o=mix(#a79a78,#d2c49a,h1(c));o=mix(o,#8a8060,.5*step(.6,ns(u*11.)));relief=-.03*smoothstep(.36,.49,e);o=mix(o,#4a4434,cut(.46-e));
      vec2 k=(fract(g)-.5)/vec2(3.1,4.6);if(h1(c+6.)>.62){float s=abs(max(abs(k.x),abs(k.y))-.045)-.009;o=mix(o,#6a6048,cut(s));relief-=.01*cut(s);}
      shine=.05;
      for(int i=0;i<3;i++){float a=float(i),y=.17*sin(u.x*(4.+a)+a*2.1+.12*sin(t+a))+.05*sin(u.x*13.+a*4.)-.03+.07*(a-1.),d=abs(u.y-y)-.027,x=u.x*5.+a*.37,n=floor(x);
        vec2 l=vec2((fract(x)-.5)/5.,u.y-y);float s=mod(n,2.)*2.-1.,sz=.075*(.55+.45*ms(t*1.1+n+a*2.));l=(l-vec2(0.,s*sz*1.1))*rot(s*(.5+.15*sin(t*2.+n)));
        float q2=length(vec2(l.x*2.,l.y))-sz;vec3 gr=a<1.?#2fae3a:a<2.?#57cf3c:#1f8f45;
        if(d<.006){o=mix(INKC,gr,cut(d));relief=.03*(1.-smoothstep(-.027,0.,d));shine=.5;}
        if(q2<.006){o=mix(INKC,mix(gr,#c8ff6a,.35+.5*cut(abs(l.x)-.003)),cut(q2));relief=.04;shine=.5;}}
      return vec4(o,.08);`,
    gear: ['a_leaf', 'a_leaf', 'a_leaf', 'a_curl', 'a_curl', 'a_bloom', 'a_bloom'],
    at(o, i, t, b) {
      b.sit(o, [.1, .42, .74, .26, .6, .3, .88][i], [.3, -.5, .55, -.35, .25, 1.15, .1][i], 0);
      const k = turn(t, .13, i * 3, 7), s = Math.max(.001, k < .3 ? Math.sin(k / .3 * 2) * 1.09 : k > .94 ? (1 - k) * 16 : 1);
      if (i > 4) { o.rotateX(-1.57); o.rotateZ(t * .6); o.scale.setScalar(s * (1 + .08 * Math.sin(t * 3 + i))); return; }
      o.rotateY(i * 1.3 + .3 * Math.sin(t * 1.3 + i)); o.rotateX(.35 + .15 * Math.sin(t * 2.1 + i * 2));
      o.scale.set(s, s * (1 + .05 * Math.sin(t * 2 + i)), s);
    },
    view: [0, 0, .7],
    // a bongo and rustling leaves
    loud: 1,
    sound({ tone, noise, semi }, q, n) {
      const f = 196 * semi([0, 5, 0, 7, 3][n % 5]);
      tone('sine', f * 1.6, f, q ? .05 : .16, q ? .4 : .55);
      noise('bandpass', 5200, 3600, q ? .03 : .1, q ? .18 : .28, { q: 1 });
      if (q) return;
      tone('sine', f * 2.1, f * 1.35, .1, .4, { dl: .09 });
      tone('sine', 1900, 2600, .05, .1, { dl: .18, vib: [32, 300] }); tone('sine', 2200, 1700, .06, .1, { dl: .25 });
    },
  },
  {
    name: 'Cherry blossom', need: 5150, rank: 71,
    // dark branches over a pink evening sky. Petals drift past
    color: `vec3 o=mix(#ffc7a8,#ff6fb4,clamp(hi*1.1+.2*sin(p.z*2.+t*.3),0.,1.));shine=.3;
      for(int i=0;i<2;i++){float a=float(i),y=(a<1.?.1:-.1)+.1*sin(u.x*3.3+a*2.)+.03*sin(u.x*12.+a),d=abs(u.y-y)-.017-.008*sin(u.x*9.);o=mix(o,#5b2a33,cut(d));o=inked(o,d,.007);relief=max(relief,.02*(1.-smoothstep(-.02,0.,d)));}
      for(int i=0;i<2;i++){float k=3.4+1.5*float(i);vec2 g=u*k+float(i)*3.7,c=floor(g),f=fract(g)-.5-.24*(h2(c)-.5);if(h1(c+2.)<.42)continue;
        float a=atan(f.y,f.x)+h1(c)*6.+.25*sin(t*1.2+h1(c)*9.),r=length(f),s=.22+.09*abs(cos(a*2.5))-.03*smoothstep(.93,1.,abs(cos(a*2.5))),d=(r-s*(.85+.15*ms(t*1.4+h1(c)*20.)))/k;
        o=mix(o,mix(#ff6fae,#fff2f8,smoothstep(.04,.24,r)),cut(d));o=inked(o,d,.008);o=mix(o,#ffd23a,cut((r-.06)/k));if(d<0.)relief=.03*(1.-smoothstep(-.03,0.,d))-.01*(1.-smoothstep(0.,.1,r));}
      vec2 g=vec2(u.x*5.+.4*sin(t*1.3+u.y*6.),u.y*5.+t*.9),c=floor(g),f=(fract(g)-.5)*rot(t*2.+h1(c)*6.);if(h1(c+5.)>.8)o=mix(o,#ff5f9c,cut((length(f*vec2(1.,1.7))-.14)/5.));
      return vec4(o,.18);`,
    gear: ['a_twig', 'a_twig', 'a_petal', 'a_petal', 'a_petal', 'a_petal', 'a_petal'],
    at(o, i, t, b) {
      if (i < 2) { b.sit(o, .2 + .42 * i, i ? -.4 : .4, 0); o.rotateY(i ? 2.7 : .3); o.rotateZ(.1 * Math.sin(t * 1.6 + i * 2)); return; }
      const k = turn(t, .2, (i - 2) * 2, 5), a = i * 2.4;
      o.position.set(Math.cos(a) * (b.r + .2) + .12 * Math.sin(t * 2 + i), b.c + b.r + .5 - k * (b.r * 2 + .6), b.z0 + b.L * (.1 + .17 * (i - 2)) + .3 * k);
      o.rotation.set(t * 1.9 + i, t * 1.2 + i * 2, t * 1.4); o.scale.setScalar(Math.max(.001, Math.min(1, k * 7, (1 - k) * 7)));
    },
    view: [0, 0, .75],
    // one plucked string
    loud: 1.1,
    sound({ tone, notes, noise, semi }, q, n) {
      const f = 587 * semi([0, 1, 5, 7, 8, 12, 8, 7][n % 8]);
      tone('triangle', f * 1.02, f, q ? .07 : .4, q ? .3 : .42, { rv: q ? 0 : .6 });
      noise('bandpass', 2600, 1800, .015, q ? .15 : .3, { q: 3 });
      if (q) return;
      tone('sawtooth', f, f, .12, .09, { lp: 2400 });
      notes('sine', f * 2, [0, 7], .1, .3, .12, { dl: .1, rv: .9 });
    },
  },
  {
    name: 'Bamboo', need: 395, rank: 30,
    // green poles tied together, and somebody lives on them
    color: `float y=u.y*7.5,c=floor(y),f=fract(y)-.5,x=u.x*2.1+h1(vec2(c,3.))*1.,n=abs(fract(x)-.5)/2.1,id=floor(x);
      relief=.055*sqrt(max(0.,.25-f*f));
      vec3 o=mix(#5fae2c,#a6dc4e,h1(vec2(c,id))*.8);o=mix(o,#d9f28a,.5*cut(abs(f+.18)-.05));o=mix(o,o*.8,step(.55,ns(vec2(u.x*3.,y*6.))));
      relief+=.016*(1.-smoothstep(.006,.022,n));o=mix(o,#e2f0a2,cut(n-.02));o=inked(o,n-.02,.007);o=mix(o,INKC,cut((.465-abs(f))/7.5));
      float r=abs(fract(u.x*1.15+.35)-.5)/1.15-.06;if(r<0.){float s=fract((u.x+u.y*.35)*26.);o=mix(#c98a3f,#f0c070,step(.35,s));o=mix(o,#7a4a1c,cut(abs(s-.05)/26.-.002));relief=.05+.012*sin(s*3.14);}
      o=inked(o,r,.012);
      float w=abs(fract(p.z*.35-t*.22)-.5);o=mix(o,#ffffff,.3*cut(w-.03));shine=.5;return vec4(o,.06);`,
    gear: ['a_panda', 'a_shoot', 'a_shoot', 'a_shoot'],
    at(o, i, t, b) {
      if (i) { b.sit(o, [0, .1, .55, .86][i], [0, -.4, .5, -.3][i], 0); o.rotateY(i * 2 + .2 * Math.sin(t + i)); o.rotateZ(.14 * Math.sin(t * 1.9 + i)); o.scale.setScalar(1.05 - i * .1); return; }
      // the panda hides, looks out, looks around
      const k = (t * .22) % 1, up = k < .08 ? k / .08 : k > .8 ? Math.max(0, 1 - (k - .8) / .06) : 1;
      b.sit(o, .32, .35, -.24 + .24 * up);
      o.rotateY(1.2 + Math.sin(t * 1.6) * .9 * up); o.rotateZ(.12 * Math.sin(t * 5) * up);
    },
    view: [0, 0, .8],
    // hollow wood
    loud: 1,
    sound({ tone, noise, semi }, q, n) {
      const f = 440 * semi([0, 7, 3, 10][n % 4]);
      tone('triangle', f * 1.3, f, q ? .05 : .09, q ? .42 : .55);
      noise('bandpass', f * 2.5, f * 2, .02, q ? .35 : .5, { q: 6 });
      if (!q) { tone('triangle', f * 1.9, f * 1.5, .08, .42, { dl: .08 }); tone('triangle', f * 1.3, f, .09, .32, { dl: .17 }); }
    },
  },
];
