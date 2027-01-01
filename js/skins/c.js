// Set C: skins 36 to 49. README.md says how to make one. The gear is modelled in tools/gear_c.js
const TAU = Math.PI * 2;
// 0 to 1 and round again, each piece at its own time
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
// pops out with a bounce, stays, shrinks away
const grow = k => Math.max(.001, k < .18 ? Math.sin(k / .18 * 2.1) * 1.16 : k > .9 ? (1 - k) * 10 : 1);
const orbit = (o, a, r, b, z) => o.position.set(Math.cos(a) * r, b.c + Math.sin(a) * r, z);
// there for the middle of its time, gone at both ends
const fade = (k, s = 7) => Math.max(.001, Math.min(1, k * s, (1 - k) * s));

export default [
  {
    name: 'Haunted ghost', need: 8750, rank: 79,
    // ghosts rise out of glowing fog, and something in the dark is watching
    color: `float X=p.z-p.x*.8;vec2 g=vec2(u.x*2.8,u.y*2.8-t*.3);g.y+=mod(floor(g.x),2.)*.5;vec2 c=floor(g),f=fract(g)-.5;float h=h1(c);
      vec3 o=mix(#3a1a78,#170b3a,hi);o=mix(o,#4a2590,cut(.5-ns(u*vec2(4.,7.)+vec2(t*.2,0.)))*.5);shine=.3;
      if(h>.38){f.x+=.05*sin(f.y*9.+t*3.+h*20.);float s=.75+.25*ms(t*1.3+h*30.),x=f.x/s,y=f.y/s,d=max(length(vec2(x,max(y-.1,0.)))-.23,-y-.27+.05*sin(x*40.+t*4.));
        float e=min(length(vec2((abs(x)-.09)*1.2-(y-.12)*.35,(y-.12)*.8))-.05,length(vec2(x,(y+.05)*.7))-.06*ms(t*2.+h*9.)-.02);
        o=mix(o,mix(#3fe0c8,#effffb,smoothstep(-.3,.1,y)),cut(d/2.8));o=mix(o,#1d0f3a,cut(max(d,e)/2.8));o=inked(o,d/2.8,.011);relief=.022*(1.-smoothstep(-.09,0.,d));}
      else{float k=step(.1,fract(t*.35+h*9.)),e=length(vec2((abs(f.x)-.13)*.85,(f.y-(abs(f.x)-.13)*.5)*(2.-k)+(1.-k)*9.))-.075;o=mix(o,#ff3fa4,cut(e/2.8));o=mix(o,#fff2a0,cut((length(vec2(abs(f.x)-.12,f.y))-.022)/2.8)*k);}
      float w=.3+.07*sin(X*6.+t*1.1)+.04*sin(X*15.-t*1.7)-hi-.1*no.y;o=mix(o,#1f9f9c,cut(-w)*.75);o=mix(o,#7dffd0,cut(.1+.03*sin(X*19.+t*2.)-w));o=inked(o,w,.009);
      return vec4(o,.5);`,
    metal: `mix(base,mix(#4a2590,#7dffd0,ms(p.z*4.-t*2.)),.5)`,
    gear: ['c_ghost', 'c_ghost', 'c_ghost', 'c_lamp', 'c_lamp'],
    at(o, i, t, b) {
      if (i > 2) { b.sit(o, i == 3 ? .1 : .62, Math.PI, 0); o.rotation.set(.3 * Math.sin(t * 2.1 + i), 0, .22 * Math.sin(t * 1.7 + i * 2)); return; }
      if (!i) {
        // one lives in the gun: looks out, turns its head, jumps up, gone
        const k = (t * .24 + .2) % 1, up = k < .1 ? k * 5 : k < .5 ? .5 : k < .56 ? .5 + (k - .5) * 10 : k < .85 ? 1.1 - (k - .56) * .3 : Math.max(0, 1 - (k - .85) * 9);
        b.sit(o, .3, .2, -.3 + .5 * up); o.rotateY(1.2 + Math.sin(t * 2) * .9); o.rotateZ(.12 * Math.sin(t * 4)); o.scale.setScalar(1.25 * Math.max(.001, Math.min(1, up * 4)));
        return;
      }
      // the others fly rounds and go through it
      const a = t * 1.1 + i * Math.PI, z = Math.sin(a) * b.L * .4, x = Math.cos(a) * (b.r + .22);
      o.position.set(x, b.c + .12 + .14 * Math.sin(t * 2.3 + i), b.m + z);
      o.rotation.set(.5, Math.atan2(-Math.sin(a) * (b.r + .22), Math.cos(a) * b.L * .4), 0); o.scale.setScalar(.9);
    },
    view: [0, 0, .6],
    // a wail that bends up and down, and a chain
    loud: 1.1,
    sound({ tone, noise, rr }, q) {
      tone('sine', 520, 880, q ? .07 : .2, q ? .26 : .32, { a: .02, vib: [7, 30], rv: q ? 0 : .8 });
      if (q) return;
      tone('sine', 880, 390, .32, .3, { dl: .18, vib: [6, 36], rv: 1 });
      for (let i = 0; i < 3; i++) noise('bandpass', rr(3800, 5200), 3400, .022, .28, { q: 9, dl: .05 + i * .06 });
    },
  },
  {
    name: 'Pirate', need: 215, rank: 22,
    // a ship: planks, a row of gun ports, and the sea that slaps against it
    color: `float X=p.z-p.x*.8,y=u.y*8.5,r=floor(y),f=fract(y),x=u.x*1.7+h1(vec2(r,2.)),n=(abs(fract(x)-.5))/1.7;
      vec3 o=mix(#9a5426,#c9803e,h1(vec2(r,floor(x+.5)))*.9);o=mix(o,o*.78,step(.6,ns(vec2(u.x*5.,u.y*50.))));relief=-.014*smoothstep(.3,.5,abs(f-.5));o=mix(o,#4a2212,max(cut((.47-abs(f-.5))/8.5),cut(n-.004)));
      o=mix(o,#3b1a10,cut(length(vec2(n-.03,(f-.5)/8.5))-.008));shine=.15;
      float b=abs(hi-.76)-.1;o=mix(o,#c9203a,cut(b));o=mix(o,#ffc93f,cut(abs(b)-.018));o=inked(o,abs(b)-.018,.007);
      vec2 g=vec2(fract(u.x*2.1+.2)-.5,u.y-.02)/vec2(2.1,1.);float d=length(g)-.085;if(d<.02){o=mix(o,#ffc93f,cut(d));relief=.02*(1.-smoothstep(-.02,0.,d));shine=1.;float e=d+.027;
        vec3 s=mix(#2a6fd0,#9fe4ff,ms(g.x*30.+g.y*30.-t*2.)*.6);o=mix(o,s,cut(e));o=mix(o,#ffffff,cut(max(e,abs(g.x+g.y-.02)-.008)));o=inked(o,e,.009);o=inked(o,d,.01);}
      float w=.25+.05*sin(X*9.-t*2.4)+.03*sin(X*21.+t*1.5)-hi;if(w>-.02){o=mix(o,#1f7fe0,cut(-w));o=mix(o,#0f4fb0,cut(.1+.03*sin(X*12.+t*2.)-w));o=mix(o,#ffffff,cut(abs(w-.016)-.018));o=inked(o,w+.01,.01);relief=.03*smoothstep(0.,.05,w);shine=.8;}
      return vec4(o,.1);`,
    metal: `base*mix(#ffd08a,#ffb13a,ms(p.z*9.))*1.15`,
    gear: ['c_flag', 'c_cannon', 'c_cannon', 'c_puff', 'c_puff', 'c_puff', 'c_puff'],
    at(o, i, t, b) {
      if (!i) { b.sit(o, .06, 0, 0); o.rotation.set(0, 1.35 + .22 * Math.sin(t * 2.6), .07 * Math.sin(t * 1.9)); o.scale.set(1 + .06 * Math.sin(t * 7), 1, 1 + .5 * Math.sin(t * 5)); return; }
      // left and right fire in turns: a kick, then smoke
      const s = (i - 1) % 2, k = (t * .7 + s * .5) % 1, kick = k < .1 ? k * 10 : Math.max(0, 1 - (k - .1) * 3);
      b.sit(o, .4, s ? -.75 : .75, .01);
      if (i < 3) { o.position.z -= kick * .1; o.rotateX(-.2 * kick); return; }
      const late = i > 4 ? .1 : 0, q = Math.max(0, (k - .04 - late) * 1.5);
      o.position.z += .26 + q * (i > 4 ? .22 : .5); o.position.y += .1 + q * .35; o.rotateZ(q * 2 + i);
      o.scale.setScalar(Math.max(.001, q ? Math.min(1, q * 7) * (1 - q) * 1.5 : 0));
    },
    view: [0, 0, .7],
    // an old cannon and the bell of a ship
    loud: 1,
    sound({ tone, noise }, q) {
      tone('sine', 120, 42, q ? .07 : .3, q ? .5 : .7);
      noise('lowpass', 900, 160, q ? .05 : .22, q ? .35 : .55);
      if (q) return;
      for (const d of [.1, .24]) { tone('sine', 1245, 1240, .22, .16, { dl: d, rv: .5 }); tone('sine', 3090, 3080, .1, .07, { dl: d }); }
    },
  },
  {
    name: 'Samurai', need: 5900, rank: 73,
    // rows of lacquered plates tied with cord. They turn over from red to black in a wave
    color: `float y=u.y*5.6+.12*sin(t*1.3+u.x*3.),r=floor(y),f=fract(y),x=u.x*6.6+mod(r,2.)*.5,n=fract(x)-.5,c=floor(x);
      float k=fract(c*.055+r*.09-t*.2),turned=step(.55,k),flip=smoothstep(0.,.09,abs(k-.55))*smoothstep(0.,.07,min(k,1.-k));
      vec3 o=mix(#e0203c,#2a2144,turned),lace=mix(#fff2d8,#ff3f58,turned);shine=.45;
      o*=.55+.45*flip;relief=-.035*f+.012*flip-.02*smoothstep(.4,.5,abs(n));
      float v=abs(f-.66+abs(n)*.55)-.075;o=mix(o,lace,cut(max(v,abs(n)-.36)/6.6));o=inked(o,max(v,abs(n)-.36)/6.6,.005);
      o=mix(o,#ffc93f,cut((f-.15)/5.6));o=inked(o,(f-.15)/5.6,.008);o=mix(o,INKC,max(cut((.485-abs(n))/6.6),cut((f-.03)/5.6)));
      float w=abs(fract(u.x*.45+u.y*.25-t*.3)-.5);o=mix(o,#ffffff,cut(w-.018)*.5);
      return vec4(o,.1);`,
    move: `p+=n*w*.013*sin(floor(p.z*8.)*.9-t*2.6);`,
    metal: `mix(base*1.15,#ffc93f,step(.86,fract(p.z*1.6)))+.35*step(.95,fract(p.z*.5-t*.5))`,
    gear: ['c_helm', 'c_blade', 'c_lame', 'c_lame', 'c_lame', 'c_lame'],
    at(o, i, t, b) {
      // an empty helmet hovers over the gun and looks for the next one
      if (!i) { b.sit(o, .24, 0, .17 + .03 * Math.sin(t * 2)); o.rotation.set(.08 * Math.sin(t * 1.7), .55 * Math.sin(t * .9) + 1.2 * Math.max(0, Math.sin(t * .45)) ** 6, 0); o.scale.setScalar(1.05); return; }
      if (i == 1) {
        // the sword circles, then cuts once all the way round
        const k = (t * .3) % 1, a = k < .7 ? k * 2.2 : k < .82 ? 1.54 + (k - .7) / .12 * 9.5 : 11.04 + (k - .82) * 8.5;
        orbit(o, a, b.r + .3, b, b.m + .1 * Math.sin(t)); o.rotation.set(0, -1.57, 0); o.rotateX(-a); o.rotateZ(.12 * Math.sin(t * 2)); o.scale.setScalar(1.15);
        return;
      }
      // shoulder guards open and close like wings
      const s = i % 2 ? -1 : 1, lift = .12 + .12 * Math.sin(t * 2.2 + (i > 3 ? 1.4 : 0));
      b.sit(o, i > 3 ? .58 : .34, s * .95, .01); if (s < 0) o.rotateY(Math.PI); o.rotateZ(lift); o.scale.setScalar(.95);
    },
    view: [0, 0, .6],
    // steel leaves its sheath, a deep drum answers
    loud: 1.1,
    sound({ tone, noise }, q) {
      noise('bandpass', 2600, 8200, q ? .05 : .16, q ? .5 : .4, { q: q ? 2 : 5 });
      tone('triangle', 3250, 3420, q ? .05 : .28, q ? .16 : .1, { rv: q ? 0 : .7 });
      if (q) return;
      for (const d of [.03, .17]) { tone('sine', 150, 74, .2, d < .1 ? .6 : .4, { dl: d }); noise('lowpass', 800, 300, .03, .35, { dl: d }); }
    },
  },
  {
    name: 'Robot', need: 875, rank: 42,
    // white panels that slide open. Behind them it thinks, counts and blinks at you
    color: `vec2 g=vec2(u.x*2.5,u.y*3.4);g.x+=mod(floor(g.y),2.)*.5;vec2 c=floor(g),f=fract(g)-.5,m=f/vec2(2.5,3.4);float h=h1(c),k=fract(t*.16+h*7.),open=smoothstep(.45,.5,k)*(1.-smoothstep(.93,.98,k))*step(.35,h);
      vec3 o=h1(c+4.)>.7?#ff7a1f:h1(c+4.)>.5?#9db4d8:#f4f7ff;shine=.7;float d=box(m,vec2(.18,.127),.035);relief=.02*(1.-smoothstep(-.014,.004,d));
      o=mix(o,#6e7ba0,cut(length(abs(m)-vec2(.148,.097))-.01));o=mix(o,o*.8,cut(abs(m.y+.045)-.003)*step(abs(m.x),.06));
      float w=box(m,vec2(.15,.098),.025),s=max(w,abs(m.y)-.1*open);if(open>.01){vec3 a=#10183a;
        if(h>.65){float blink=step(.12,fract(t*.55+h));vec2 e=vec2(abs(m.x)-.05,m.y-.008);a=mix(a,#3dffe0,cut(box(e,vec2(.019,.006+.024*blink),.005)));a=mix(a,#3dffe0,cut(box(m+vec2(0.,.048),vec2(.03,.005),.002)));}
        else{float b=floor(m.x*34.),v=.014+.055*ms(t*(4.+3.*h1(vec2(b,h)))+b*2.);vec2 e=vec2(fract(m.x*34.)-.5,0.);a=mix(a,m.y>-.005?#ffe23a:#3dffe0,step(abs(e.x),.33)*cut(m.y+.06-v*1.5)*step(-.062,m.y)*step(.2,fract(m.y*60.)));}
        o=mix(o,a,cut(s));o=inked(o,s,.009);if(s<0.){relief=0.;shine=0.;}}
      o=inked(o,d,.011);o=mix(o,INKC,step(.004,d));
      float z=hi-.13;if(z<.01){o=mix(#ffc91f,#241c3a,step(.5,fract((u.x+u.y)*7.-t*.35)));relief=0.;}o=inked(o,z,.012);
      return vec4(o,open*.6*step(s,0.)+.1);`,
    metal: `mix(base*1.2,#ff7a1f,step(.84,fract(p.z*1.7)))`,
    gear: ['c_bot', 'c_claw', 'c_claw', 'c_prop', 'c_prop'],
    at(o, i, t, b) {
      if (!i) {
        // the head comes up, looks left, right, left, and nods
        const k = (t * .2 + .3) % 1, up = k < .06 ? k / .06 : k > .9 ? Math.max(0, 1 - (k - .9) / .05) : 1, st = Math.floor(t * 1.5);
        b.sit(o, .27, 0, -.27 + .27 * up); o.rotation.set(0, 1.1 * Math.sin(st * 2.4) + .05 * Math.sin(t * 40) * (t * 1.5 % 1 < .2), .08 * Math.sin(t * 9) * (st % 3 == 0)); o.scale.setScalar(1.05);
        return;
      }
      if (i < 3) { const s = i == 1 ? 1 : -1, snap = (t * 1.3 + i * .5) % 1; b.sit(o, .4, s * 1.35, 0); o.rotateX(.55 + .35 * Math.sin(t * 1.8 + i)); o.rotateZ(.2 * Math.sin(t * 2.6)); o.rotateY(1.57); o.scale.set(snap < .12 || snap > .2 && snap < .3 ? .7 : 1.3, 1.3, 1.3); return; }
      b.sit(o, i == 3 ? .04 : .7, i == 3 ? .3 : -.3, 0); o.rotateY(t * 16);
    },
    view: [0, 0, .65],
    // it counts out loud, then a small motor turns
    loud: .9,
    sound({ tone, notes, semi }, q, n) {
      const f = 660 * semi([0, 4, 9, 2, 11, 7][n % 6]);
      tone('square', f, f, q ? .035 : .05, .2, { lp: 3200 });
      if (q) return;
      tone('square', f * 1.5, f * 1.5, .04, .2, { dl: .06, lp: 3200 }); tone('square', f * .75, f * .75, .07, .2, { dl: .11, lp: 3200 });
      tone('sawtooth', 130, 310, .16, .18, { dl: .2, lp: 1400, vib: [45, 30] });
    },
  },
  {
    name: 'Steampunk', need: 3950, rank: 67,
    // look inside: cogs that really turn each other, under riveted brass
    color: `vec2 g=u*3.3,c=floor(g),f=fract(g)-.5;float s=mod(c.x+c.y,2.)*2.-1.,r=length(f),a=atan(f.y,f.x)+s*t*.7,d=r-.455-.04*s*clamp(cos(a*12.)*1.8,-1.,1.),k=mod(c.x+c.y*2.,3.);
      vec3 o=#2b1a1e,m=k<1.?#e2a33a:k<2.?#c9683a:#a9b2c6;relief=-.02;shine=0.;
      float n=5.,Q=abs(fract(a*n/6.2832)-.5)*6.2832/n,hole=max(max(r-.33,.17-r),.04-(Q*r));
      if(d<.03){o=mix(o,m,cut(d/3.3));relief=.02*(1.-smoothstep(-.05,0.,d))-.025;shine=.9;o=mix(o,#2b1a1e,cut(hole/3.3));o=mix(o,mix(m,#ffffff,.45),cut((abs(r-.39)-.014)/3.3));o=inked(o,hole/3.3,.008);o=mix(o,#ffdf86,cut((r-.085)/3.3));o=inked(o,(r-.085)/3.3,.008);o=inked(o,d/3.3,.01);}
      float e=hi-.66+.05*sin(u.x*5.)+.1*no.y;if(e>-.02){vec3 b=mix(#d9912e,#ffc95a,step(.5,ns(vec2(u.x*2.-t*.5,u.y*3.))));b=mix(b,#fff0b8,cut(abs(fract(u.x*.5+u.y*.3-t*.25)-.5)-.02));
        o=mix(o,b,cut(-e));vec2 v=vec2(fract(u.x*9.)-.5,0.)/9.;float w=length(vec2(v.x,(e-.055)*.8))-.016;if(e>0.){relief=.03*smoothstep(0.,.02,e)+.016*(1.-smoothstep(-.012,0.,w));shine=1.;}o=mix(o,#a8552a,cut(w));o=inked(o,w,.006);o=inked(o,e,.014);}
      return vec4(o,.08);`,
    metal: `mix(base*#ffc27a*1.2,#ffcf5c,step(.88,fract(p.z*2.1)))`,
    gear: ['c_cog', 'c_cogb', 'c_cog', 'c_pipe', 'c_piston', 'c_puff', 'c_puff', 'c_puff'],
    at(o, i, t, b) {
      // a big cog drives a small one on the left, a second big one turns on the right
      if (i < 3) { b.sit(o, .3, i < 2 ? 1.45 : -1.45, .035); const s = i < 2 ? 1 : -1; if (i == 1) { o.position.z -= .235; o.position.y += .15; } o.rotation.set(0, s * 1.57, 0); o.rotateZ(i == 1 ? -t * 1.8 : t * 1.2); return; }
      if (i == 3) { b.sit(o, .1, .25, 0); o.scale.y = 1 + .07 * Math.sin(t * 8) * (t * .8 % 1 < .5); return; }
      if (i == 4) { b.sit(o, .56, -.2, .02 + .06 * Math.sin(t * 5)); return; }
      const k = turn(t, .55, i, 3);
      b.sit(o, .1, .25, .36 + k * .55); o.position.z -= .06 + k * k * .35; o.rotation.set(k * 2, i, t * .6);
      o.scale.setScalar(Math.max(.001, k < .15 ? k * 4 : .6 + k * .6 - Math.max(0, k - .7) * 3.4));
    },
    view: [0, 0, .65],
    // clank, and the steam gets out
    loud: 1,
    sound({ tone, noise }, q, n) {
      tone('triangle', n % 2 ? 392 : 311, n % 2 ? 370 : 294, q ? .05 : .14, q ? .3 : .36); noise('bandpass', 1500, 1200, .025, .5, { q: 7 });
      if (q) return;
      noise('highpass', 2600, 5200, .3, .3, { dl: .08, a: .03 });
      for (let i = 0; i < 4; i++) noise('bandpass', 2100, 1900, .012, .4, { q: 8, dl: .07 + i * .045 });
    },
  },
  {
    name: 'Rusty junk', need: 125, rank: 15,
    // whatever was lying around, bolted together. It rattles
    color: `vec2 g=vec2(u.x*2.1,u.y*2.9);g.x+=h1(vec2(floor(g.y),1.));vec2 c=floor(g);float h=h1(c+2.),j=step(.6,fract(t*.7+h*3.))*.05*sin(t*55.);vec2 f=(fract(g)-.5)*rot((h-.5)*.16+j),m=f/vec2(2.1,2.9);
      vec3 o=h<.2?#3fb0a8:h<.4?#f0b72a:h<.55?#a3adbd:h<.75?#d8574a:#7fa845;if(h>=.2&&h<.4)o=mix(o,#3b3148,step(.5,fract((m.x+m.y)*13.)));
      float d=box(m,vec2(.222,.158),.014),z=ns(u*6.)*.7+ns(u*17.)*.3,e=z-.27-.05*sin(t*.9+h*9.)-.45*smoothstep(-.07,0.,d)-.2*(.5-hi);
      shine=.25;relief=.022*(1.-smoothstep(-.01,.006,d))+.01*smoothstep(0.,.12,e);
      vec3 b=mix(#8a3d1c,#c96a2a,step(.5,ns(u*9.+4.)));o=mix(b,o,1.-cut(e*.15));o=mix(o,#f0a050,cut(abs(e*.15-.004)-.003));
      vec2 k=abs(m)-vec2(.188,.124);float w=length(k)-.018,run=max(abs(k.x)-.008,abs(m.y)-.124);o=mix(o,#a04a1c,cut(max(run,.5-fract(h*7.)-.1))*.8);
      o=mix(o,#d5dce8,cut(w));o=inked(o,w,.008);o=mix(o,INKC,cut(max(abs(k.x+k.y)-.003,w+.005)));if(w<0.)relief=.035;
      if(d>0.)o=mix(#2a1a22,#ffb02e,step(.8,h1(floor(u*16.)+floor(t*7.)))*.9);o=inked(o,d,.012);
      return vec4(o,.07);`,
    move: `vec2 c=floor(vec2(p.z*5.,p.y*5.));p+=n*w*.012*step(.55,fract(t*.7+h1(c)))*sin(t*55.+h1(c)*6.);`,
    metal: `mix(base,mix(#8a3d1c,#d07a35,h1(floor(p.zy*14.))),step(.45,ms(p.z*11.+2.*sin(p.y*17.))))`,
    gear: ['c_spring', 'c_sheet', 'c_sheet', 'c_tap', 'c_nut', 'c_nut', 'c_nut', 'c_spring'],
    at(o, i, t, b) {
      if (!i || i == 7) { const q = (t * 1.1 + i * .07) % 1, s = 1 + .55 * Math.exp(-q * 4) * Math.cos(q * 30); b.sit(o, i ? .58 : .3, i ? -.5 : .15, 0); o.rotateZ(.35 * Math.exp(-q * 3) * Math.sin(q * 26)); o.scale.set(1, s, 1); return; }
      // a sheet of metal hangs on one nail
      if (i < 3) { const s = i == 1 ? 1 : -1; b.sit(o, i == 1 ? .36 : .44, s * 1.4, .03); o.rotation.set(0, s * 1.57, 0); o.rotateZ(.25 + .4 * Math.sin(t * 2.7 + i)); o.scale.setScalar(1.15); return; }
      if (i == 3) { b.sit(o, .06, 0, 0); o.rotateY(1.57 + .05 * Math.sin(t * 30)); return; }
      // nuts hop off
      const k = turn(t, .8, i, 3), s = i % 2 ? 1 : -1;
      b.sit(o, .15 + .2 * (i - 4), s * .7, 0); o.position.y += k * 1.5 - k * k * 2.6; o.position.x += s * k * .35; o.rotation.set(t * 7 + i, t * 5, 0); o.scale.setScalar(fade(k));
    },
    view: [0, 0, .65],
    // somebody kicks a toolbox
    loud: 1,
    sound({ tone, noise, rr }, q) {
      for (let i = q ? 1 : 4; i--;) { const f = rr(420, 1500); tone('triangle', f, f * .97, .05, .24, { dl: i * rr(.03, .05) }); noise('bandpass', f * 3, f * 2.4, .03, .4, { q: 6, dl: i * .04 }); }
      if (!q) tone('triangle', 130, 260, .22, .35, { dl: .1, vib: [24, 70] });
    },
  },
  {
    name: 'Circuit board', need: 1650, rank: 53,
    // gold tracks on green. Every track carries its own signal
    color: `float z=u.x*1.5,x=fract(z),j=clamp((x-.2)/1.5,0.,.1)-clamp((x-.66)/1.5,0.,.1),y=(u.y-j)*11.,r=floor(y),f=fract(y)-.5,h=h1(vec2(r,3.));
      vec3 o=mix(#0c7a45,#0a6b3e,step(.5,fract(u.x*12.)));o=mix(o,#0f8f50,step(.55,ns(u*3.)));shine=.5;
      float d=(abs(f)-.16)/11.,Q=fract(u.x*.8*(h>.5?1.:-1.)-t*(.5+.7*h)+h*9.),on=step(.18,h);
      if(on>.5){o=mix(o,#ffc93f,cut(d));o=mix(o,mix(#3dffe0,#ffffff,smoothstep(.85,.97,Q)),cut(d)*step(.7,Q));o+=#1fd0b0*.35*smoothstep(.7,1.,Q)*(1.-smoothstep(0.,.03,d));relief=.01*(1.-smoothstep(-.005,0.,d));
        o=inked(o,d,.005);}
      float n=floor(z-.07),l=length(vec2((fract(z-.07)-.5)/1.5,f/11.))-.027;if(h1(vec2(r,n))>.45&&mod(r,2.)<1.){o=mix(o,#fff0b0,cut(l));o=mix(o,#0a3a2a,cut(l+.016));o=inked(o,l,.007);}
      vec2 g=vec2(u.x*1.5+.04,u.y*2.4+.45);g.y+=mod(floor(g.x),2.)*.5;vec2 c=floor(g),m=(fract(g)-.5)/vec2(1.5,2.4);float e=box(m,vec2(.125,.075),.012),pin=max(box(m,vec2(.108,.1),.0),.014-abs(fract(m.x*23.)-.5)/23.);
      o=mix(o,#f2f5ff,cut(pin));o=inked(o,pin,.005);if(e<.01){o=mix(o,#1d1b30,cut(e));relief=.03*(1.-smoothstep(-.01,0.,e));float b=floor(m.x*40.);
        o=mix(o,h1(c)>.5?#3dffe0:#ff5fa8,step(.5,h1(vec2(b,floor(t*6.)+c.x)))*step(.25,fract(m.x*40.))*cut(abs(m.y)-.022)*cut(abs(m.x)-.085));o=mix(o,h1(vec2(c.x,floor(t*3.)))>.5?#ff2f55:#5a1030,cut(length(m-vec2(.1,.05))-.011));o=inked(o,e,.01);}
      return vec4(o,.35);`,
    metal: `mix(base,#3dffe0,.9*step(.8,fract(p.z*1.1-t*1.4)))`,
    gear: ['c_chip', 'c_led', 'c_led', 'c_led', 'c_cap', 'c_cap', 'c_bit', 'c_bit'],
    at(o, i, t, b) {
      if (!i) { b.sit(o, .3, 0, 0); const k = (t * .6) % 1; o.position.y += k < .1 ? Math.sin(k * 31.4) * .05 : 0; o.scale.setScalar(1.15); return; }
      // lights go on one after the other
      if (i < 4) { b.sit(o, .46 + .09 * i, [.3, -.3, .3][i - 1], 0); o.scale.setScalar(Math.floor(t * 4) % 3 == i - 1 ? 1.3 : .8); return; }
      if (i < 6) { b.sit(o, .08, i == 4 ? .45 : -.45, 0); o.scale.y = 1 + .12 * Math.max(0, Math.sin(t * 6 + i * 3)); return; }
      // a packet of data takes square corners around the gun
      const k = (t * .5 + (i - 6) * .5) % 1 * 4, s = Math.floor(k), f = Math.min(1, (k - s) * 1.6), r = b.r + .2, P = [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]];
      o.position.set((P[s][0] + (P[s + 1][0] - P[s][0]) * f) * r, b.c + (P[s][1] + (P[s + 1][1] - P[s][1]) * f) * r, b.z0 + b.L * (i == 6 ? .2 + k * .12 : .68 - k * .12));
      o.rotation.set(0, 0, s % 2 ? 1.57 : 0); o.scale.set(1 + (f < 1 ? 1.2 : 0), 1, 1);
    },
    view: [0, 0, .7],
    // two machines talking very fast
    loud: .8,
    sound({ tone, noise, rr }, q) {
      for (let i = q ? 2 : 7; i--;) tone('square', rr(1100, 3600), rr(1100, 3600), .02, .15, { dl: i * .028, lp: 5200 });
      if (!q) { tone('sine', 60, 60, .2, .5); tone('sine', 2400, 2400, .09, .18, { dl: .22 }); noise('highpass', 7600, 7600, .02, .25, { dl: .21 }); }
    },
  },
  {
    name: 'Rainbow', need: 450, rank: 32,
    // broad glossy waves of colour roll along the gun
    color: `float v=u.x*1.15+u.y*.7+.09*sin(u.y*8.+t*1.6)+.05*sin(u.x*9.-t*1.1)-t*.24,k=fract(v)*6.,i=floor(k),f=fract(k)-.5;
      vec3 o=i<1.?#ff3350:i<2.?#ff922e:i<3.?#ffe03a:i<4.?#35d85a:i<5.?#2fb0ff:#8d4dff;
      relief=.05*sqrt(max(0.,.26-f*f));shine=1.;o=mix(o,o*.72,(1.-smoothstep(-.5,0.,f))*.8);o=mix(o,#ffffff,.35*cut((abs(f-.2)-.05)/6.));o=inked(o,(.5-abs(f))/6.,.01);
      vec2 g=u*3.1,c=floor(g),m=fract(g)-.5-.5*(h2(c)-.5);float s=max(0.,sin(t*2.6+h1(c)*40.)),a=abs(m.x*m.y)*26.+length(m)*.9;o=mix(o,#ffffff,cut((a-.3*s)/9.)*step(.05,s)*step(length(m),.4));
      return vec4(o,.22);`,
    move: `p+=n*w*.011*sin(p.z*9.-t*3.);`,
    metal: `mix(base,clamp(abs(fract(p.z*.8-t*.3+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.),.55)`,
    gear: ['c_bow', 'c_bow', 'c_comet', 'c_comet', 'c_comet'],
    at(o, i, t, b) {
      if (i < 2) { b.sit(o, i ? .5 : .2, i ? -.25 : .1, -.02); o.rotation.set(0, 1.57, 0); const s = grow(turn(t, .17, i, 2)); o.scale.set(s, s * (1 + .05 * Math.sin(t * 4 + i)), s); return; }
      // stars chase each other and draw a tail
      const a = -t * 2.1 - i * TAU / 3, r = b.r + .2;
      o.position.set(Math.cos(a) * r, b.c + .15 * Math.sin(a * 2 + i) + (b.r + .12) * (1 - Math.abs(Math.cos(a))), b.m + Math.sin(a) * b.L * .42);
      o.rotation.set(0, Math.atan2(Math.cos(a) * b.L * .42, Math.sin(a) * r), 0, 'YXZ'); o.rotation.z = -.5 * Math.cos(a * 2 + i);
    },
    view: [0, 0, .7],
    // a harp from low to high
    loud: 1,
    sound({ tone, notes, semi }, q, n) {
      const s = [0, 2, 4, 7, 9, 12, 14];
      if (q) return tone('triangle', 523 * semi(s[n % 7]), 523 * semi(s[n % 7]), .07, .34);
      notes('triangle', 392, s, .032, .22, .28, { rv: .5 }); notes('sine', 1568, [0, 7], .1, .12, .1, { dl: .1 });
    },
  },
  {
    name: 'Sunset', need: 2350, rank: 59,
    // the sun goes down over warm water, on every side of the gun
    color: `float X=p.z-p.x*.8,y=(hi-.34)*.8,x=(fract(X*1.15+.32)-.5)/1.15;shine=.3;
      vec3 o=mix(#ff6a5f,#e8387f,smoothstep(0.,.14,y));o=mix(o,#7a2fb0,smoothstep(.16,.36,y));o=mix(o,#35186e,smoothstep(.38,.55,y));
      vec2 Q=vec2(x,y-.08-.03*sin(t*.5));float d=length(Q)-.2,w=abs(fract(Q.y*15.-t*.25)-.5)/15.-.004-.06*clamp(.1-Q.y,0.,.25);
      if(y>0.){o=mix(o,#ff9a4f,cut(length(Q)-.245)*.45);
        float l=ns(vec2(X*2.6+t*.25,floor(y*14.)*3.))-.62;o=mix(o,mix(#ffb070,#b04fd0,smoothstep(.1,.35,y)),cut(max(l*.15,abs(fract(y*14.)-.5)/14.-.014))*step(.07,y));
        o=mix(o,mix(#ff7a3a,#fff47a,clamp(Q.y*3.4+.5,0.,1.)),cut(Q.y>.1?d:max(d,-w)));
        vec2 g=u*13.,c=floor(g);o=mix(o,#fff6c8,step(.9,h1(c))*cut((length(fract(g)-.5)-.16*ms(t*3.+h1(c)*50.))/13.)*step(.36,y));}
      else{float r=floor(y*34.),w=.17+.05*sin(t*2.+r*1.7)+y*.1;o=mix(#b0328a,#4a1a80,clamp(-y*3.4,0.,1.));float s=abs(x+.02*sin(t*3.+r*2.3))-w*step(.38,fract(y*34.));o=mix(o,mix(#ffd94f,#ff5f7f,clamp(-y*4.,0.,1.)),cut(s)*step(.38,fract(y*34.)));
        o=mix(o,#ff8fb0,step(.35,fract(y*34.))*step(.72,ns(vec2(X*6.+t*.5+r*9.,r)))*.7);}
      float i=fract(X*.77+.1)-.5,m=y-.05+abs(i)*.34+.012*sin(X*37.);o=mix(o,#35125e,cut(max(m,-y)));o=inked(o,y,.009);
      return vec4(o,.72);`,
    metal: `mix(base,mix(#ffb13a,#c23fa8,ms(p.z*3.-t*.8)),.55)`,
    gear: ['c_sun', 'c_palm', 'c_palm', 'c_gull', 'c_gull', 'c_gull'],
    at(o, i, t, b) {
      // rises behind the gun, stands, goes down again
      if (!i) { b.sit(o, .42, 0, 0); const k = Math.sin(t * .55 + .4); o.position.y += .07 * k - .02; o.rotation.set(0, 1.57, 0); o.scale.setScalar(Math.max(.001, Math.min(1.2, .75 + k))); return; }
      if (i < 3) { b.sit(o, i == 1 ? .1 : .7, i == 1 ? .25 : -.3, -.01); o.rotateY(i * 2.2); o.rotateX(.1 * Math.sin(t * 1.3 + i)); o.rotateZ((i == 1 ? .16 : -.16) + .07 * Math.sin(t * 1.8 + i)); o.scale.setScalar(i == 1 ? 1 : .75); return; }
      const a = t * .7 + i * 2.1, f = Math.sin(t * 9 + i * 2);
      o.position.set(Math.cos(a) * (b.r + .3), b.c + b.r + .22 + .1 * Math.sin(t * 1.7 + i * 2), b.m + Math.sin(a) * b.L * .36);
      o.rotation.set(0, Math.atan2(-Math.sin(a) * (b.r + .3), Math.cos(a) * b.L * .36), .2); o.scale.set(1.15, f * .5 + .65, 1.15);
    },
    view: [0, 0, .55],
    // a warm chord and a wave on the beach
    loud: 1.1,
    sound({ tone, noise, semi }, q, n) {
      const r = 220 * semi([0, -4, 3, -2][(n >> 1) % 4]);
      if (q) return tone('sawtooth', r * semi([0, 7, 12][n % 3]), r, .07, .24, { lp: 1300 });
      for (const k of [0, 7, 15]) tone('sawtooth', r * semi(k), r * semi(k) * 1.004, .34, .13, { lp: 1500, a: .015, rv: .6 });
      noise('lowpass', 500, 2600, .34, .26, { a: .14, dl: .06 });
    },
  },
  {
    name: 'Aurora', need: 21000, rank: 94,
    // curtains of light over a frozen ridge, and the spirit that runs in them
    line: '#1b2f7a',
    color: `float X=p.z-p.x*.8;vec3 o=mix(#16205c,#070a26,hi);shine=.15;vec2 g=u*12.,c=floor(g);o=mix(o,#ffffff,step(.86,h1(c))*cut((length(fract(g)-.5)-.17*ms(t*2.5+h1(c)*60.))/12.));
      for(int i=0;i<2;i++){float a=float(i),x=X+a*1.7,b=.3+a*.3+.11*sin(x*4.2+t*(.8-a*.3))+.045*sin(x*11.-t*1.3),v=hi-b,n=ns(vec2(x*19.+2.*sin(x*3.+t),t*1.1+a*7.)),l=.1+.42*n,r=.62+.38*step(.5,n);
        if(v>0.){float k=v/l;vec3 m=k<.16?#e6ffd0:k<.45?#3dff95:k<.72?#22c8e8:#9a45ff;o=mix(o,m,(1.-smoothstep(.9,1.,k))*(k<.16?1.:r*(1.-k*.35)));}}
      float z=abs(fract(X*2.3)-.5),z2=abs(fract(X*5.1+.3)-.5),m=hi-.12-.3*z-.12*z2;o=mix(o,#16245f,cut(m));o=mix(o,#dff2ff,cut(max(m,-m-.06-.04*sin(X*60.))));o=mix(o,#3dff95,.35*cut(m+.17));o=inked(o,m,.01);
      return vec4(o,.94);`,
    metal: `mix(#16245f,mix(#3dff95,#9a45ff,ms(p.z*3.+t)),step(.45,ms(p.z*7.-t*2.)))`,
    gear: ['c_fox', 'c_fox', 'c_glint', 'c_glint', 'c_glint'],
    at(o, i, t, b) {
      if (i < 2) {
        // runs rings around the gun in long jumps, with a cub behind it
        const a = -t * 1.35 + i * .95, R = b.r + .3, Z = b.L * .36, x = Math.cos(a) * R, z = Math.sin(a) * Z, j = t * 7 - i * 2, g = i ? .7 : 1.2;
        o.position.set(x, b.c + b.r * .4 + (b.r * .7 + .1) * (1 - Math.abs(Math.cos(a))) + .09 * Math.abs(Math.sin(j)), b.m + z); o.rotation.set(0, Math.atan2(Math.sin(a) * R, -Math.cos(a) * Z), 0); o.rotateX(-.28 * Math.cos(j)); o.scale.set(g, g, g * (1 + .14 * Math.sin(j)));
        return;
      }
      const k = turn(t, .5, i, 3);
      o.position.set(Math.sin(i * 2.4) * (b.r + .1), b.c + b.r + .25 + .1 * (i - 3), b.z0 + b.L * (.05 + .3 * (i - 2))); o.rotation.set(0, 1.2, k * 2); o.scale.setScalar(Math.max(.001, Math.sin(k * Math.PI) ** 3));
    },
    view: [.2, 0, .6],
    // voices of glass, from far away
    loud: 1.3,
    sound({ tone, semi }, q, n) {
      const f = 587 * semi([0, 2, 7, 5][n % 4]);
      if (q) return tone('sine', f * 2, f * 2.01, .09, .22, { a: .012 });
      [1, 1.5, 2.25].forEach((k, i) => tone('sine', f * k, f * k * 1.01, .36, .2, { dl: i * .05, a: .05, vib: [5, 7], rv: 1.3 }));
      tone('triangle', f * 4, f * 4.5, .2, .06, { dl: .14, a: .04, rv: 1.3 });
    },
  },
  {
    name: 'Storm cloud', need: 13000, rank: 86,
    // the gun is the cloud. It swells, rains, and lights up from inside
    color: `float X=p.z-p.x*.8,y=u.y*3.6+.15*sin(X*3.+t*.5),b=0.;vec3 o=#8f97c8;shine=.05;
      for(int i=1;i>-2;i--){float r=floor(y)+float(i),x=X*(2.1+.5*h1(vec2(r,4.)))+h1(vec2(r,1.))*9.+t*.13*(mod(r,2.)*2.-1.),n=floor(x),h=h1(vec2(n,r)),f=(fract(x)-.5)*2.,e=(r+(.75+.4*h)*sqrt(max(0.,1.-f*f*.96))-y)/3.6;
        if(e>-.02){float k=step(.7,h1(vec2(h*9.,floor(t*5.))))*step(.35,fract(t*.6+h*3.));
        vec3 m=mix(#33288a,#7f86e0,clamp(hi*.95+.25*h,0.,1.));m=mix(m,#e6ebff,cut(e-.022-.04*hi));m=mix(m,m*.72,cut(.17-e));
        m=mix(m,e<.1?#fffbd0:#ffd92e,k);o=mix(o,m,cut(-e));o=inked(o,e,.013);if(e>0.){b=k;relief=.05*sqrt(min(1.,e*7.));}}}
      float w=.25+.05*sin(X*8.+t)-hi;if(w>0.){vec2 k=vec2(X*15.+u.y*3.,u.y*4.+t*3.5);k.y+=h1(vec2(floor(k.x),1.))*5.;o=mix(#39356b,#8fd4ff,cut((abs(fract(k.x)-.5)-.15)/15.)*step(.5,fract(k.y)));relief=0.;b=.4;}o=inked(o,w,.012);
      return vec4(o,b*.9);`,
    move: `p+=n*w*(.022*sin(p.z*13.+t*1.5)*sin(p.y*15.-t)+.014*sin(t*2.1+p.z*4.));`,
    metal: `mix(base*.8,#ffe63a,step(.8,h1(vec2(floor(p.z*5.),floor(t*9.)))))`,
    gear: ['c_twist', 'c_cloud', 'c_cloud', 'c_strike', 'c_strike', 'c_cloud'],
    at(o, i, t, b) {
      if (!i) { b.sit(o, .2, 0, -.04); o.rotation.set(.16 * Math.sin(t * 1.9), t * 9, 0, 'XZY'); o.rotation.z = .16 * Math.cos(t * 2.3); o.scale.setScalar(1.15 + .06 * Math.sin(t * 5)); return; }
      if (i == 3 || i == 4) {
        // strikes down twice, quickly
        const k = (t * .75 + i * .5) % 1, n = Math.floor(t * .75 + i * .5), on = k < .09 || k > .13 && k < .24;
        o.position.set(Math.sin(n * 5.3) * b.r * .5, b.c - b.r * .55, b.z0 + b.L * (.12 + .5 * Math.abs(Math.sin(n * 3.7)))); o.rotation.set(0, 1.57, .1 * Math.sin(n * 2)); o.scale.set(n % 2 ? 1.1 : -1.1, 1.15, 1.1); if (!on) o.scale.setScalar(.001);
        return;
      }
      const a = t * .55 + i * 2.1;
      o.position.set(Math.cos(a) * (b.r + .16), b.c + b.r * .55 + .05 * Math.sin(t * 1.4 + i), b.m + Math.sin(a) * b.L * .38); o.rotation.set(0, 1.57 + .2 * Math.sin(t + i), 0); o.scale.set(.85 + .05 * Math.sin(t * 3 + i), .85 + .07 * Math.cos(t * 3 + i), .85);
    },
    view: [0, 0, .6],
    // wind that howls, rain, and a roll far off
    loud: 1.2,
    sound({ tone, noise, rr }, q) {
      noise('bandpass', 500, 1500, q ? .07 : .26, q ? .5 : .6, { q: 7, a: q ? .01 : .08 });
      tone('sine', 78, 44, q ? .06 : .4, q ? .3 : .55, { vib: [13, 16] });
      if (q) return;
      noise('bandpass', 1500, 420, .26, .5, { q: 7, dl: .22 });
      for (let i = 0; i < 6; i++) noise('bandpass', rr(5000, 8000), 4800, .01, .2, { q: 4, dl: rr(.05, .4) });
    },
  },
  {
    name: 'Black hole', need: 26500, rank: 98,
    // space bends here. Stars are pulled long, circle the hole once and are gone
    line: '#2a0f3f',
    color: `vec2 d=vec2((fract(u.x*1.05+.25)-.5)/1.05,(hi-.56)*.8);d=d*rot(.22);float r=length(d),a=atan(d.y,d.x),k=log(max(r,.01));shine=.2;
      vec3 o=mix(#05030f,#1c0a3c,smoothstep(.12,.45,r));
      float s=a/6.2832+k*.34-t*.1,arm=abs(fract(s*3.)-.5);o=mix(o,#5a1fa0,cut((arm-.13)*.05)*(1.-smoothstep(.2,.5,r))*.75);o=mix(o,#c23fb8,cut((arm-.045)*.05)*(1.-smoothstep(.2,.48,r))*.8);
      vec2 g=vec2(s*26.,k*3.2+t*.9),c=floor(g),f=fract(g)-.5;float Q=length(f*vec2(1.,.34+r))-.12;o=mix(o,h1(c+5.)>.6?#ffd08a:#ffffff,step(.66,h1(vec2(mod(c.x,26.),c.y)))*cut(Q*r*.3)*(1.-smoothstep(.4,.5,r)));
      vec2 e=vec2(d.x,d.y*3.1);float w=length(e),b=atan(e.y,e.x)+2.6*log(max(w,.01))-t*2.2,front=step(d.y,0.);
      float hole=r-.1,disc=max(w-.33,.135-w);
      vec3 m=w<.17?#fffbe0:w<.22?#ffd24a:w<.28?#ff8a22:#e02a5a;m=mix(m,#fff3b0,step(.72,ms(b*3.)));
      if(front<.5)o=mix(o,m,cut(disc));
      o=mix(o,#ffb84a,cut(r-.136)*.9);o=mix(o,#fffbe0,cut(r-.122));o=mix(o,#000000,cut(hole));
      if(front>.5)o=mix(o,m,cut(disc));
      relief=-.05*(1.-smoothstep(.0,.3,r));return vec4(o,.96);`,
    move: `p-=n*w*.014*ms(p.z*7.+t*2.4);`,
    metal: `mix(#0c0620,mix(#ff8a22,#fff3b0,ms(p.z*20.-t*8.)),step(.72,fract(p.z*1.9-t*.8)))`,
    gear: ['c_hole', 'c_halo', 'c_rock', 'c_rock', 'c_rock', 'c_rock', 'c_glint'],
    at(o, i, t, b) {
      b.sit(o, .26, 0, .34 + .02 * Math.sin(t * 1.6)); o.rotation.set(0, 0, 0);
      if (!i) { o.rotation.set(.34, 0, .3 * Math.sin(t * .5) + .3); o.rotateY(-t * 2.6); return; }
      if (i == 1) { o.rotation.y = 1.3 + .2 * Math.sin(t * .6); o.scale.setScalar(1 + .035 * Math.sin(t * 9)); return; }
      // rocks fall in on a spiral, faster and longer the closer they get. The last flash is a star
      const k = i == 6 ? (t * .9) % 1 : turn(t, .28, i, 4), r = i == 6 ? .13 : .1 + .62 * (1 - k) ** .7, a = i * 1.57 - 1.9 / (r + .12) - t * .6;
      o.position.x += Math.cos(a) * r; o.position.z += Math.sin(a) * r; o.position.y += -Math.sin(a) * r * .33;
      if (i == 6) { o.rotation.set(0, 1.3, t * 3); o.scale.setScalar(Math.max(.001, 1 - k * 2.5)); return; }
      const s = Math.max(.001, Math.min(1, k * 8, (1 - k) * 2.5)) * 1.1, long = 1 + 2.4 * k * k; o.rotation.set(0, -a, 0); o.scale.set(s / Math.sqrt(long), s / Math.sqrt(long), s * long);
    },
    view: [.6, .25, .6],
    // everything is sucked in, silence, then the bottom drops out
    loud: 1.2,
    sound({ tone, noise }, q) {
      if (q) { noise('bandpass', 400, 2400, .06, .4, { q: 3, a: .04 }); return tone('sine', 90, 34, .07, .5); }
      noise('bandpass', 260, 3800, .17, .55, { q: 3, a: .15 }); tone('sawtooth', 70, 620, .17, .2, { a: .14, lp: 1600 });
      tone('sine', 130, 26, .5, .65, { dl: .2, rv: .6 }); tone('triangle', 65, 30, .4, .3, { dl: .2, vib: [9, 8] });
    },
  },
  {
    name: 'Diamond', need: 30000, rank: 100,
    // big cut stones side by side. Every facet flashes at its own moment, some in colour
    color: `vec2 g=vec2(u.x*2.7,u.y*3.1);g.x+=mod(floor(g.y),2.)*.5;vec2 c=floor(g),f=(fract(g)-.5)*vec2(1.,.87);float h=h1(c),r=length(f),a=atan(f.y,f.x)/.7854+.5,n=floor(a),b=(fract(a)-.5)*.7854,w=r*cos(b),x=r*sin(abs(b));
      float z=w<.19?0.:w-.19<(.118-x)*1.1?1.:2.,sd=z>1.5?step(0.,b):0.,id=h1(vec2(mod(n,8.)*3.+sd,z+h*31.)),l=ms(t*(1.6+id)+id*40.+u.x*3.+sc.x*9.);
      vec3 o=z<.5?mix(#c9f0ff,#ffffff,step(.45,ms(t*1.5+h*30.+f.x*9.+f.y*9.))):l<.2?#2f6fe8:l<.45?#8fcfff:l<.78?#dff6ff:#ffffff;
      if(z>.5&&id>.66)o=mix(o,hue(id*7.+t*.12)*.75+.25,.75*step(.3,l));
      relief=z<.5?.03:.03-.1*(w-.19)+.02*(id-.5)*x*5.;shine=1.;
      float e=(w-.437)/2.7;o=mix(o,#ffffff,cut((min(abs(w-.19),abs(w-.19-(.118-x)*1.1)*.7)-.011)/2.7));
      o=mix(o,#26305e,cut(-e));o=inked(o,e,.014);
      float s=max(0.,sin(t*1.9+h*44.)),Q=(abs(f.x-.12)*abs(f.y-.12)*60.+length(f-.12)-.32*s)/5.;o=mix(o,#ffffff,cut(Q)*step(.35,s)*step(length(f-.12),.36));
      return vec4(o,.5);`,
    metal: `mix(base*1.3,#e8f8ff,.6)+.4*step(.94,fract(p.z*.9+p.y-t*.5))`,
    gear: ['c_gem', 'c_gem', 'c_gem', 'c_gem', 'c_glint', 'c_glint', 'c_glint', 'c_glint'],
    at(o, i, t, b) {
      // the big one turns above the gun, three small ones go round
      if (!i) { b.sit(o, .26, 0, .24 + .03 * Math.sin(t * 2)); o.rotation.set(.18, t * 1.3, .12 * Math.sin(t)); o.scale.setScalar(1.45); return; }
      if (i < 4) { const a = t * 1.2 + i * TAU / 3; orbit(o, a, b.r + .22, b, b.m + (i - 2) * b.L * .27); o.rotation.set(.16, t * 2.4 + i, .1); o.scale.setScalar(.75); return; }
      // a glint jumps to a new place each time
      const k = turn(t, .8, i, 4), n = Math.floor(t * .8 + i / 4) * 7 + i, s = Math.sin(n * 12.9) * .5 + .5, a = (Math.sin(n * 7.3) * 1.5);
      o.position.set(Math.sin(a) * (b.r + .08), b.c + Math.cos(a) * (b.r + .06), b.z0 + b.L * (.05 + .65 * s)); o.rotation.set(0, 1.3, k * 1.4); o.scale.setScalar(Math.max(.001, Math.sin(k * Math.PI) ** 2 * 1.35));
    },
    view: [.5, .2, .6],
    // one pure stroke on crystal, and light running off it
    loud: 1.4,
    sound({ tone, notes, noise, semi }, q, n) {
      const f = 2637 * semi([0, 3, 7, 10][n % 4]);
      tone('sine', f, f, q ? .07 : .5, q ? .16 : .22, { rv: q ? 0 : 1 }); noise('highpass', 9000, 9000, .008, .4);
      if (q) return;
      tone('sine', f * 1.5, f * 1.5, .35, .12, { rv: 1 }); tone('triangle', f / 4, f / 4, .25, .2);
      notes('sine', f, [5, 12, 17, 24], .03, .09, .08, { dl: .09, rv: 1.1 });
    },
  },
  {
    name: 'Chrome', need: 16500, rank: 90,
    // a liquid mirror: sky, a dark horizon and warm ground flow over it
    color: `vec2 m=vec2(ns(u*2.6+vec2(t*.35,0.)),ns(u*3.1+vec2(7.,-t*.4)))-.5;float v=no.y*.75+(hi-.5)*.75+m.y*1.25+.35*sin(u.x*3.+m.x*5.+t*.7)+sc.y*.6;
      vec3 o=v>.78?#ffffff:v>.5?#d4eeff:v>.27?#8cc6ff:v>.09?#3f78d0:v>-.07?#111633:v>-.3?#8a5a48:v>-.6?#e0a878:#fff0d8;
      o=mix(o,#ffffff,cut((abs(v-.52)-.018)*.3));o=mix(o,#ffffff,cut((abs(v+.3)-.014)*.3));
      float w=abs(fract(u.x*.42+u.y*.3+m.x*.3-t*.33)-.5);o=mix(o,#ffffff,cut(w-.022));o=mix(o,#ffffff,cut(abs(w-.045)-.005)*.8);
      relief=.03*m.y+.02*sin(u.x*9.+m.x*9.-t*1.2);shine=1.;return vec4(o,.5);`,
    move: `p+=n*w*(.017*sin(p.z*8.-t*2.1)+.012*sin(p.y*12.+t*1.7));`,
    metal: `mix(base*1.1,mix(#111633,#d4eeff,step(.3,ms(p.y*38.+.8*sin(p.z*5.-t*1.5)))),.55)`,
    gear: ['c_spike', 'c_spike', 'c_spike', 'c_drop', 'c_drop', 'c_drop', 'c_drop', 'c_drop'],
    at(o, i, t, b) {
      // a beat pulls spikes out of the metal
      if (i < 3) { const k = Math.max(0, Math.sin(t * 2.4 - i * .9)); b.sit(o, .14 + .2 * i, [.25, -.3, .2][i], -.02); o.rotateY(t); o.scale.set(1.15 - .25 * k, .12 + 1.05 * k ** 1.5, 1.15 - .25 * k); return; }
      // drops leave it, fly round in a wobble and melt back in
      const k = turn(t, .24, i - 3, 5), a = k * 5 + i * 1.9, out = Math.sin(k * Math.PI), q = .16 * Math.sin(t * 7 + i);
      orbit(o, a, b.r * .6 + out * (b.r * .4 + .24), b, b.z0 + b.L * (.06 + .15 * (i - 3)) + .1 * Math.sin(k * 6)); o.scale.set(1 + q, 1 - q, 1 + q).multiplyScalar(.45 + .65 * out);
    },
    view: [0, 0, .7],
    // a big sheet of metal bends, smooth and low
    loud: 1.1,
    sound({ tone, noise }, q) {
      tone('sine', 196, 294, q ? .06 : .3, q ? .36 : .45, { vib: [11, 24] }); tone('sine', 523, 784, q ? .05 : .26, q ? .12 : .17, { vib: [11, 60], rv: q ? 0 : .8 });
      noise('bandpass', 3100, 4300, q ? .02 : .05, .3, { q: 12 });
      if (!q) { tone('triangle', 294, 98, .2, .34, { dl: .2, vib: [14, 20] }); tone('sine', 1420, 940, .18, .09, { dl: .16, rv: .9 }); }
    },
  },
];
