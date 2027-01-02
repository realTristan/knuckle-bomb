// Set C: skins 36 to 49. README.md says how to make one. The gear is modelled in tools/gear_c.js
const TAU = Math.PI * 2;
// 0 to 1 and round again, each piece at its own time
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
// pops out with a bounce, stays, shrinks away
const grow = (k) => {
  let picked;
  if (k < 0.18) {
    picked = Math.sin((k / 0.18) * 2.1) * 1.16;
  } else if (k > 0.9) {
    picked = (1 - k) * 10;
  } else {
    picked = 1;
  }
  return Math.max(0.001, picked);
};
const orbit = (o, a, r, b, z) => o.position.set(Math.cos(a) * r, b.c + Math.sin(a) * r, z);
// there for the middle of its time, gone at both ends
const fade = (k, s = 7) => Math.max(0.001, Math.min(1, k * s, (1 - k) * s));

export default [
  {
    name: 'Haunted ghost',
    need: 8750,
    rank: 79,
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
      if (i > 2) {
        b.sit(o, i == 3 ? 0.1 : 0.62, Math.PI, 0);
        o.rotation.set(0.3 * Math.sin(t * 2.1 + i), 0, 0.22 * Math.sin(t * 1.7 + i * 2));
        return;
      }
      if (!i) {
        // one lives in the gun: looks out, turns its head, jumps up, gone
        const k = (t * 0.24 + 0.2) % 1;
        let up;
        if (k < 0.1) {
          up = k * 5;
        } else if (k < 0.5) {
          up = 0.5;
        } else if (k < 0.56) {
          up = 0.5 + (k - 0.5) * 10;
        } else if (k < 0.85) {
          up = 1.1 - (k - 0.56) * 0.3;
        } else {
          up = Math.max(0, 1 - (k - 0.85) * 9);
        }
        b.sit(o, 0.3, 0.2, -0.3 + 0.5 * up);
        o.rotateY(1.2 + Math.sin(t * 2) * 0.9);
        o.rotateZ(0.12 * Math.sin(t * 4));
        o.scale.setScalar(1.25 * Math.max(0.001, Math.min(1, up * 4)));
        return;
      }
      // the others fly rounds and go through it
      const a = t * 1.1 + i * Math.PI,
        z = Math.sin(a) * b.L * 0.4,
        x = Math.cos(a) * (b.r + 0.22);
      o.position.set(x, b.c + 0.12 + 0.14 * Math.sin(t * 2.3 + i), b.m + z);
      o.rotation.set(0.5, Math.atan2(-Math.sin(a) * (b.r + 0.22), Math.cos(a) * b.L * 0.4), 0);
      o.scale.setScalar(0.9);
    },
    view: [0, 0, 0.6],
    // hoo-OOOO-oo through an empty house
    loud: [0.74, 0.65],
    sound({ take }, q, n) {
      const hoo = (p, l, d, v) => {
        p.say('uouu', l, d, v, { breath: 0.35, size: 1 });
        p.tone('sine', l[0], l[1], d * 0.5, v * 0.6, { a: d * 0.2, stay: 0.9, vib: [7, 16] });
        p.tone('sine', l[1], l.at(-1), d * 0.5, v * 0.6, { dl: d * 0.5, stay: 0.5, vib: [7, 16] });
      };
      if (q) {
        return n % 3
          ? 0
          : take(
              '*ghost ' + ((n / 3) % 2),
              0.3,
              (p) => hoo(p, n % 2 ? [620, 440, 330] : [360, 520, 600], 0.28, 1),
              0.9,
              { rv: 0.4 },
            );
      }
      take(
        '*ghost',
        1,
        (p) => {
          hoo(p, [310, 590, 480, 270], 0.68, 1);
          p.room('hall', 0.4);
        },
        1,
        { rv: 0.8 },
      );
    },
    hit({ take }) {
      take('*ghost hit', 0.12, (p) => p.say('uo', [520, 760], 0.11, 1, { breath: 0.4 }), 0.4, { rv: 0.5 });
    },
  },
  {
    name: 'Pirate',
    need: 215,
    rank: 22,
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
      if (!i) {
        b.sit(o, 0.06, 0, 0);
        o.rotation.set(0, 1.35 + 0.22 * Math.sin(t * 2.6), 0.07 * Math.sin(t * 1.9));
        o.scale.set(1 + 0.06 * Math.sin(t * 7), 1, 1 + 0.5 * Math.sin(t * 5));
        return;
      }
      // left and right fire in turns: a kick, then smoke
      const s = (i - 1) % 2,
        k = (t * 0.7 + s * 0.5) % 1,
        kick = k < 0.1 ? k * 10 : Math.max(0, 1 - (k - 0.1) * 3);
      b.sit(o, 0.4, s ? -0.75 : 0.75, 0.01);
      if (i < 3) {
        o.position.z -= kick * 0.1;
        o.rotateX(-0.2 * kick);
        return;
      }
      const late = i > 4 ? 0.1 : 0,
        q = Math.max(0, (k - 0.04 - late) * 1.5);
      o.position.z += 0.26 + q * (i > 4 ? 0.22 : 0.5);
      o.position.y += 0.1 + q * 0.35;
      o.rotateZ(q * 2 + i);
      o.scale.setScalar(Math.max(0.001, q ? Math.min(1, q * 7) * (1 - q) * 1.5 : 0));
    },
    view: [0, 0, 0.7],
    // a small cannon, and the whole old ship leans over: krrr-eeek
    loud: [2.5, 1.3],
    sound({ take }, q, n) {
      const creak = (p, t, d, v, a = 300, b = 520) => {
        for (let s = 0; s < d;) {
          const k = s / d,
            f = a + (b - a) * k;
          p.struck('log', f, v * (0.5 + k * 0.5), { dl: t + s, d: 0.25, hard: 2 });
          p.struck('wood', f * 2.9, v * 0.5, { dl: t + s, d: 0.12 });
          s += 0.024 - 0.012 * k;
        }
      };
      if (q) {
        return n % 4 > 2
          ? 0
          : take(
              '*ship ' + (n % 4 == 2),
              0.2,
              (p) => {
                if (n % 4 == 2) {
                  creak(p, 0, 0.13, 1);
                } else {
                  p.drop(78, 1, 0.13);
                  p.struck('log', 150, 0.6, { d: 0.5 });
                }
              },
              1,
              { wild: 0.08 },
            );
      }
      take('*ship', 0.72, (p) => {
        p.noise('highpass', 1900, 900, 0.012, 0.8, { a: 0.0004 });
        p.drop(56, 1, 0.24, { dirt: 4 });
        p.blast(1900, 0.26, 0.8);
        creak(p, 0.24, 0.3, 0.55);
        p.struck('log', 190, 0.5, { dl: 0.57, d: 0.6 });
      });
    },
    hit({ take }) {
      take(
        '*ship hit',
        0.1,
        (p) => {
          p.struck('log', 240, 1, { d: 0.5 });
          p.drops('wood', 1300, 3, 0.5, { dl: 0.02, gap: 0.025, d: 0.5 });
        },
        0.9,
      );
    },
  },
  {
    name: 'Samurai',
    need: 5900,
    rank: 73,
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
      if (!i) {
        b.sit(o, 0.24, 0, 0.17 + 0.03 * Math.sin(t * 2));
        o.rotation.set(
          0.08 * Math.sin(t * 1.7),
          0.55 * Math.sin(t * 0.9) + 1.2 * Math.max(0, Math.sin(t * 0.45)) ** 6,
          0,
        );
        o.scale.setScalar(1.05);
        return;
      }
      if (i == 1) {
        // the sword circles, then cuts once all the way round
        const k = (t * 0.3) % 1;
        let a;
        if (k < 0.7) {
          a = k * 2.2;
        } else if (k < 0.82) {
          a = 1.54 + ((k - 0.7) / 0.12) * 9.5;
        } else {
          a = 11.04 + (k - 0.82) * 8.5;
        }
        orbit(o, a, b.r + 0.3, b, b.m + 0.1 * Math.sin(t));
        o.rotation.set(0, -1.57, 0);
        o.rotateX(-a);
        o.rotateZ(0.12 * Math.sin(t * 2));
        o.scale.setScalar(1.15);
        return;
      }
      // shoulder guards open and close like wings
      const s = i % 2 ? -1 : 1,
        lift = 0.12 + 0.12 * Math.sin(t * 2.2 + (i > 3 ? 1.4 : 0));
      b.sit(o, i > 3 ? 0.58 : 0.34, s * 0.95, 0.01);
      if (s < 0) {
        o.rotateY(Math.PI);
      }
      o.rotateZ(lift);
      o.scale.setScalar(0.95);
    },
    view: [0, 0, 0.6],
    // SHHIIING out of the sheath, and steel meets steel over a big drum
    loud: [1.4, 0.89],
    sound({ take }, q, n) {
      const clang = (p, f, t, v, d) => {
        p.struck('steel', f, v, { dl: t, d, hard: 2 });
        p.struck('steel', f * 1.47, v * 0.7, { dl: t, d: d * 0.8, hard: 2 });
        p.noise('highpass', 5200, 3800, 0.01, v * 0.7, { dl: t });
      };
      if (q) {
        return n % 2
          ? take(
              '*blade cut',
              0.15,
              (p) => {
                p.noise('bandpass', 2600, 9000, 0.05, 1, { a: 0.09, q: 3, stay: 0.5 });
                p.struck('steel', 2600, 0.5, { rub: 0.1, d: 0.06 });
              },
              0.8,
              { wild: 0.08 },
            )
          : take('*blade q', 0.3, (p) => clang(p, 1180, 0, 1, 0.2), 0.8, {
              rate: [1, 1.34, 0.9][(n >> 1) % 3],
              wild: 0.03,
            });
      }
      take('*blade', 0.85, (p) => {
        p.noise('bandpass', 2600, 9400, 0.05, 1.8, { a: 0.17, q: 4 });
        p.struck('steel', 2300, 1.4, { rub: 0.2, d: 0.15 });
        clang(p, 1180, 0.24, 0.8, 0.45);
        p.struck('skin', 74, 0.7, { dl: 0.24, d: 0.8 });
        p.struck('log', 210, 0.4, { dl: 0.24 });
      });
    },
    hit({ take }) {
      take(
        '*blade hit',
        0.14,
        (p) => {
          p.air(4200, 0.05, 0.6, { at: 0.3, edge: 1 });
          p.struck('steel', 2400, 1, { d: 0.08, hard: 2 });
        },
        0.8,
      );
    },
  },
  {
    name: 'Robot',
    need: 875,
    rank: 42,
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
        const k = (t * 0.2 + 0.3) % 1;
        let up;
        if (k < 0.06) {
          up = k / 0.06;
        } else if (k > 0.9) {
          up = Math.max(0, 1 - (k - 0.9) / 0.05);
        } else {
          up = 1;
        }
        const st = Math.floor(t * 1.5);
        b.sit(o, 0.27, 0, -0.27 + 0.27 * up);
        o.rotation.set(
          0,
          1.1 * Math.sin(st * 2.4) + 0.05 * Math.sin(t * 40) * +((t * 1.5) % 1 < 0.2),
          0.08 * Math.sin(t * 9) * +(st % 3 == 0),
        );
        o.scale.setScalar(1.05);
        return;
      }
      if (i < 3) {
        const s = i == 1 ? 1 : -1,
          snap = (t * 1.3 + i * 0.5) % 1;
        b.sit(o, 0.4, s * 1.35, 0);
        o.rotateX(0.55 + 0.35 * Math.sin(t * 1.8 + i));
        o.rotateZ(0.2 * Math.sin(t * 2.6));
        o.rotateY(1.57);
        o.scale.set(snap < 0.12 || (snap > 0.2 && snap < 0.3) ? 0.7 : 1.3, 1.3, 1.3);
        return;
      }
      b.sit(o, i == 3 ? 0.04 : 0.7, i == 3 ? 0.3 : -0.3, 0);
      o.rotateY(t * 16);
    },
    view: [0, 0, 0.65],
    // it talks, in its own way: bee-boh-bap
    loud: [0.57, 0.76],
    sound({ take, semi }, q, n) {
      const word = (p, x, f, t, d) => {
        p.say(x + x, [f, f], d, 1, { dl: t, breath: 0, size: 1.2 });
        p.tone('square', f, f, d, 0.25, { dl: t, stay: 0.95, lp: 3000 });
      };
      if (q) {
        return n % 4 == 3
          ? 0
          : take(
              '*robot ' + (n % 4),
              0.13,
              (p) => {
                word(p, 'ioe'[n % 4], [330, 220, 277][n % 4], 0, 0.08);
                p.room('tin', 0.5);
              },
              0.9,
              { takes: 1, wild: 0, rate: semi([0, 5, -3, 2][(n >> 2) % 4]) },
            );
      }
      const k = n % 3,
        tune = [
          [330, 220, 440],
          [220, 330, 262],
          [392, 440, 196],
        ][k],
        x = ['ioa', 'aei', 'oia'][k];
      take(
        '*robot say ' + k,
        0.55,
        (p) => {
          word(p, x[0], tune[0], 0, 0.085);
          word(p, x[1], tune[1], 0.115, 0.085);
          word(p, x[2], tune[2], 0.23, 0.16);
          p.tone('sine', 2400, 2400, 0.05, 0.5, { dl: 0.42, stay: 0.9 });
          p.room('tin', 0.5);
        },
        1,
        { takes: 1, wild: 0 },
      );
    },
    hit({ take }) {
      take(
        '*robot hit',
        0.08,
        (p) => {
          p.tone('sine', 1320, 1320, 0.03, 1, { stay: 0.9 });
          p.tone('sine', 1980, 1980, 0.035, 1, { dl: 0.036, stay: 0.8 });
        },
        0.35,
        { takes: 1 },
      );
    },
  },
  {
    name: 'Steampunk',
    need: 3950,
    rank: 67,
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
      if (i < 3) {
        b.sit(o, 0.3, i < 2 ? 1.45 : -1.45, 0.035);
        const s = i < 2 ? 1 : -1;
        if (i == 1) {
          o.position.z -= 0.235;
          o.position.y += 0.15;
        }
        o.rotation.set(0, s * 1.57, 0);
        o.rotateZ(i == 1 ? -t * 1.8 : t * 1.2);
        return;
      }
      if (i == 3) {
        b.sit(o, 0.1, 0.25, 0);
        o.scale.y = 1 + 0.07 * Math.sin(t * 8) * +((t * 0.8) % 1 < 0.5);
        return;
      }
      if (i == 4) {
        b.sit(o, 0.56, -0.2, 0.02 + 0.06 * Math.sin(t * 5));
        return;
      }
      const k = turn(t, 0.55, i, 3);
      b.sit(o, 0.1, 0.25, 0.36 + k * 0.55);
      o.position.z -= 0.06 + k * k * 0.35;
      o.rotation.set(k * 2, i, t * 0.6);
      o.scale.setScalar(Math.max(0.001, k < 0.15 ? k * 4 : 0.6 + k * 0.6 - Math.max(0, k - 0.7) * 3.4));
    },
    view: [0, 0, 0.65],
    // clank, toot-TOOOT, pssshh: a small engine with a big whistle
    loud: [0.59, 0.95],
    sound({ take }, q, n) {
      const toot = (p, t, d, v) => {
        for (const f of [622, 740, 932]) {
          p.tone('triangle', f * 0.94, f, d, v * 0.6, { dl: t, a: 0.018, stay: 0.8, sw: 0.04, vib: [13, 7] });
        }
        p.noise('bandpass', 1900, 2100, d, v, { dl: t, a: 0.01, stay: 0.8, q: 3 });
      };
      if (q) {
        return n % 16 == 15
          ? take('*steam toot', 0.2, (p) => toot(p, 0, 0.17, 1), 0.8)
          : take(
              '*steam q' + !(n % 4),
              0.2,
              (p) => {
                const d = n % 4 ? 0.06 : 0.15;
                p.noise('bandpass', 520, 1000, d, 1, { a: 0.012, q: 1, stay: 0.4 });
                p.noise('highpass', 2600, 2200, d * 0.8, 0.3, { a: 0.012 });
                p.struck('log', 170, 0.4, { d: 0.4 });
              },
              n % 4 ? 0.6 : 1,
              { rate: n % 2 ? 1.2 : 1 },
            );
      }
      take('*steam', 0.8, (p) => {
        p.struck('steel', 310, 0.9, { d: 0.18 });
        p.struck('log', 160, 0.6);
        toot(p, 0.06, 0.09, 0.8);
        toot(p, 0.2, 0.26, 0.9);
        p.noise('highpass', 2600, 4600, 0.3, 0.55, { dl: 0.45, a: 0.02 });
      });
    },
    hit({ take }) {
      take(
        '*steam hit',
        0.14,
        (p) => {
          p.struck('steel', 720, 0.8, { d: 0.1 });
          p.noise('highpass', 3200, 5200, 0.1, 0.6, { dl: 0.015 });
        },
        0.9,
      );
    },
  },
  {
    name: 'Rusty junk',
    need: 125,
    rank: 15,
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
      if (!i || i == 7) {
        const q = (t * 1.1 + i * 0.07) % 1,
          s = 1 + 0.55 * Math.exp(-q * 4) * Math.cos(q * 30);
        b.sit(o, i ? 0.58 : 0.3, i ? -0.5 : 0.15, 0);
        o.rotateZ(0.35 * Math.exp(-q * 3) * Math.sin(q * 26));
        o.scale.set(1, s, 1);
        return;
      }
      // a sheet of metal hangs on one nail
      if (i < 3) {
        const s = i == 1 ? 1 : -1;
        b.sit(o, i == 1 ? 0.36 : 0.44, s * 1.4, 0.03);
        o.rotation.set(0, s * 1.57, 0);
        o.rotateZ(0.25 + 0.4 * Math.sin(t * 2.7 + i));
        o.scale.setScalar(1.15);
        return;
      }
      if (i == 3) {
        b.sit(o, 0.06, 0, 0);
        o.rotateY(1.57 + 0.05 * Math.sin(t * 30));
        return;
      }
      // nuts hop off
      const k = turn(t, 0.8, i, 3),
        s = i % 2 ? 1 : -1;
      b.sit(o, 0.15 + 0.2 * (i - 4), s * 0.7, 0);
      o.position.y += k * 1.5 - k * k * 2.6;
      o.position.x += s * k * 0.35;
      o.rotation.set(t * 7 + i, t * 5, 0);
      o.scale.setScalar(fade(k));
    },
    view: [0, 0, 0.65],
    // somebody kicks the toolbox and a spring gets away: krrsh, boioioing
    loud: [1.4, 1.1],
    sound({ take }, q, n) {
      const boing = (p, t, d, v) => {
        for (let i = 0, s = 0; s < d; i++) {
          const g = 0.075 * 0.9 ** i;
          p.tone('triangle', 210 + i * 14, 390 + i * 22, g, v * 0.84 ** i, { dl: t + s, a: g * 0.3, stay: 0.5 });
          p.tone('sawtooth', 420 + i * 28, 780 + i * 44, g, v * 0.25 * 0.8 ** i, {
            dl: t + s,
            a: g * 0.3,
            stay: 0.4,
            lp: 2600,
          });
          s += g;
        }
      };
      if (q) {
        return n % 5 == 4
          ? take('*junk boing', 0.34, (p) => boing(p, 0, 0.22, 1), 1)
          : take(
              '*junk q',
              0.15,
              (p) => {
                p.struck('tin', 370, 1, { d: 0.9 });
                p.struck('tin', 640, 0.5, { d: 0.4, dl: 0.02 });
              },
              0.9,
              { takes: 5, wild: 0.25 },
            );
      }
      take('*junk', 0.78, (p) => {
        p.struck('tin', 310, 1, { d: 1 });
        p.struck('tin', 520, 0.8, { dl: 0.035, d: 0.8 });
        p.drops('steel', 1700, 5, 0.4, { dl: 0.07, d: 0.06, gap: 0.05 });
        boing(p, 0.17, 0.5, 0.95);
      });
    },
    hit({ take }) {
      take(
        '*junk hit',
        0.1,
        (p) => {
          p.struck('tin', 820, 1, { d: 0.5 });
          p.struck('steel', 2100, 0.3, { dl: 0.025, d: 0.05 });
        },
        0.8,
        { wild: 0.15 },
      );
    },
  },
  {
    name: 'Circuit board',
    need: 1650,
    rank: 53,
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
      if (!i) {
        b.sit(o, 0.3, 0, 0);
        const k = (t * 0.6) % 1;
        o.position.y += k < 0.1 ? Math.sin(k * 31.4) * 0.05 : 0;
        o.scale.setScalar(1.15);
        return;
      }
      // lights go on one after the other
      if (i < 4) {
        b.sit(o, 0.46 + 0.09 * i, [0.3, -0.3, 0.3][i - 1], 0);
        o.scale.setScalar(Math.floor(t * 4) % 3 == i - 1 ? 1.3 : 0.8);
        return;
      }
      if (i < 6) {
        b.sit(o, 0.08, i == 4 ? 0.45 : -0.45, 0);
        o.scale.y = 1 + 0.12 * Math.max(0, Math.sin(t * 6 + i * 3));
        return;
      }
      // a packet of data takes square corners around the gun
      const k = ((t * 0.5 + (i - 6) * 0.5) % 1) * 4,
        s = Math.floor(k),
        f = Math.min(1, (k - s) * 1.6),
        r = b.r + 0.2,
        P = [
          [-1, 1],
          [1, 1],
          [1, -1],
          [-1, -1],
          [-1, 1],
        ];
      o.position.set(
        (P[s][0] + (P[s + 1][0] - P[s][0]) * f) * r,
        b.c + (P[s][1] + (P[s + 1][1] - P[s][1]) * f) * r,
        b.z0 + b.L * (i == 6 ? 0.2 + k * 0.12 : 0.68 - k * 0.12),
      );
      o.rotation.set(0, 0, s % 2 ? 1.57 : 0);
      o.scale.set(1 + (f < 1 ? 1.2 : 0), 1, 1);
    },
    view: [0, 0, 0.7],
    // two machines find each other on the phone: krr-eee-oo-kshhh
    loud: [0.38, 0.74],
    sound({ take }, q, n) {
      const bits = (p, t, m, v) => {
        for (let i = 0; i < m; i++) {
          const f = p.rr(0, 1) < 0.5 ? 1270 : 2225;
          p.tone('sine', f, f, 0.0155, v, { dl: t + i * 0.016, stay: 0.97 });
        }
      };
      if (q) {
        return n % 4 == 2 ? 0 : take('*modem q', 0.07, (p) => bits(p, 0, 4, 1), 0.6, { takes: 7, wild: 0.01 });
      }
      take(
        '*modem',
        0.66,
        (p) => {
          p.part('click', 0.5);
          p.tone('sine', 2100, 2100, 0.11, 0.6, { dl: 0.03, stay: 0.95 });
          bits(p, 0.15, 12, 0.8);
          p.noise('bandpass', 1900, 1900, 0.2, 1, { dl: 0.35, q: 1.2, stay: 0.9, flut: [75, 0.5] });
          p.tone('sine', 1650, 1650, 0.2, 0.5, { dl: 0.35, stay: 0.95, fm: [0.37, 0.5, 0.5] });
          p.part('click', 0.5, { dl: 0.58 });
        },
        1,
        { takes: 4, wild: 0 },
      );
    },
    hit({ take }) {
      take(
        '*modem hit',
        0.05,
        (p) => {
          p.tone('sine', 2225, 2225, 0.015, 1, { stay: 0.9 });
          p.tone('sine', 1270, 1270, 0.015, 1, { dl: 0.017, stay: 0.9 });
        },
        0.7,
        { takes: 1 },
      );
    },
  },
  {
    name: 'Rainbow',
    need: 450,
    rank: 32,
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
      if (i < 2) {
        b.sit(o, i ? 0.5 : 0.2, i ? -0.25 : 0.1, -0.02);
        o.rotation.set(0, 1.57, 0);
        const s = grow(turn(t, 0.17, i, 2));
        o.scale.set(s, s * (1 + 0.05 * Math.sin(t * 4 + i)), s);
        return;
      }
      // stars chase each other and draw a tail
      const a = -t * 2.1 - (i * TAU) / 3,
        r = b.r + 0.2;
      o.position.set(
        Math.cos(a) * r,
        b.c + 0.15 * Math.sin(a * 2 + i) + (b.r + 0.12) * (1 - Math.abs(Math.cos(a))),
        b.m + Math.sin(a) * b.L * 0.42,
      );
      o.rotation.set(0, Math.atan2(Math.cos(a) * b.L * 0.42, Math.sin(a) * r), 0, 'YXZ');
      o.rotation.z = -0.5 * Math.cos(a * 2 + i);
    },
    view: [0, 0, 0.7],
    // a hand runs over the harp, from red to violet
    loud: [0.67, 0.79],
    sound({ take, semi }, q, n) {
      const S = [0, 2, 4, 7, 9, 12, 14, 16, 19];
      if (q) {
        return take(
          '*harp q',
          0.22,
          (p) => {
            p.pluck(523, 0.2, 1, { soft: 0.75 });
            p.tone('sine', 523, 523, 0.14, 0.5);
          },
          1,
          { wild: 0, rate: semi(S[n % 16 < 9 ? n % 16 : 16 - (n % 16)]) },
        );
      }
      take(
        '*harp',
        0.95,
        (p) => {
          S.forEach((s, i) => {
            p.pluck(392 * semi(s), 0.4, 0.6 + i * 0.05, { dl: i * 0.046, soft: 0.7 });
            p.tone('sine', 392 * semi(s), 392 * semi(s), 0.3, 0.3, { dl: i * 0.046 });
          });
        },
        1,
        { rate: semi([0, 5, 7, -3][n % 4]), wild: 0, rv: 0.4 },
      );
    },
    hit({ take }) {
      take(
        '*harp hit',
        0.2,
        (p) => {
          p.pluck(1047, 0.12, 0.8, { soft: 0.7 });
          p.pluck(1568, 0.15, 1, { dl: 0.03, soft: 0.7 });
        },
        0.8,
      );
    },
  },
  {
    name: 'Sunset',
    need: 2350,
    rank: 59,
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
      if (!i) {
        b.sit(o, 0.42, 0, 0);
        const k = Math.sin(t * 0.55 + 0.4);
        o.position.y += 0.07 * k - 0.02;
        o.rotation.set(0, 1.57, 0);
        o.scale.setScalar(Math.max(0.001, Math.min(1.2, 0.75 + k)));
        return;
      }
      if (i < 3) {
        b.sit(o, i == 1 ? 0.1 : 0.7, i == 1 ? 0.25 : -0.3, -0.01);
        o.rotateY(i * 2.2);
        o.rotateX(0.1 * Math.sin(t * 1.3 + i));
        o.rotateZ((i == 1 ? 0.16 : -0.16) + 0.07 * Math.sin(t * 1.8 + i));
        o.scale.setScalar(i == 1 ? 1 : 0.75);
        return;
      }
      const a = t * 0.7 + i * 2.1,
        f = Math.sin(t * 9 + i * 2);
      o.position.set(
        Math.cos(a) * (b.r + 0.3),
        b.c + b.r + 0.22 + 0.1 * Math.sin(t * 1.7 + i * 2),
        b.m + Math.sin(a) * b.L * 0.36,
      );
      o.rotation.set(0, Math.atan2(-Math.sin(a) * (b.r + 0.3), Math.cos(a) * b.L * 0.36), 0.2);
      o.scale.set(1.15, f * 0.5 + 0.65, 1.15);
    },
    view: [0, 0, 0.55],
    // a steel drum on the beach, and a wave runs up the sand
    loud: [0.98, 0.84],
    sound({ take, semi }, q, n) {
      const pan = (p, f, t, v, d) => {
        p.tone('sine', f * 1.03, f, d, v, { dl: t, sw: 0.02, flut: [17, 0.25] });
        p.tone('sine', f * 2.01, f * 2.01, d * 0.7, v * 0.8, { dl: t, a: 0.012 });
        p.tone('sine', f * 3.02, f * 3, d * 0.4, v * 0.35, { dl: t, a: 0.008 });
        p.tone('triangle', f * 4.1, f * 4, d * 0.15, v * 0.25, { dl: t });
        p.struck('rubber', f * 0.8, v * 0.25, { dl: t });
      };
      if (q) {
        return n % 8 == 3 || n % 8 == 6
          ? 0
          : take('*pan q', 0.15, (p) => pan(p, 494, 0, 1, 0.13), 0.9, {
              wild: 0,
              takes: 2,
              rate: semi([0, 4, 7, 0, 9, 7, 0, 4][n % 8]),
            });
      }
      take(
        '*pan',
        0.85,
        (p) => {
          pan(p, 494, 0, 0.9, 0.16);
          pan(p, 622, 0.13, 0.8, 0.14);
          pan(p, 740, 0.2, 1, 0.3);
          pan(p, 494, 0.2, 0.5, 0.3);
          p.noise('lowpass', 500, 2600, 0.32, 0.55, { dl: 0.18, a: 0.2 });
        },
        1,
        { wild: 0, rate: semi([0, 5, 7, 2][n % 4]) },
      );
    },
    hit({ take }) {
      take(
        '*pan hit',
        0.14,
        (p) => {
          p.tone('sine', 1020, 988, 0.12, 1, { sw: 0.02 });
          p.tone('sine', 1976, 1976, 0.08, 0.7);
        },
        0.7,
      );
    },
  },
  {
    name: 'Aurora',
    need: 21000,
    rank: 94,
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
        const a = -t * 1.35 + i * 0.95,
          R = b.r + 0.3,
          Z = b.L * 0.36,
          x = Math.cos(a) * R,
          z = Math.sin(a) * Z,
          j = t * 7 - i * 2,
          g = i ? 0.7 : 1.2;
        o.position.set(
          x,
          b.c + b.r * 0.4 + (b.r * 0.7 + 0.1) * (1 - Math.abs(Math.cos(a))) + 0.09 * Math.abs(Math.sin(j)),
          b.m + z,
        );
        o.rotation.set(0, Math.atan2(Math.sin(a) * R, -Math.cos(a) * Z), 0);
        o.rotateX(-0.28 * Math.cos(j));
        o.scale.set(g, g, g * (1 + 0.14 * Math.sin(j)));
        return;
      }
      const k = turn(t, 0.5, i, 3);
      o.position.set(
        Math.sin(i * 2.4) * (b.r + 0.1),
        b.c + b.r + 0.25 + 0.1 * (i - 3),
        b.z0 + b.L * (0.05 + 0.3 * (i - 2)),
      );
      o.rotation.set(0, 1.2, k * 2);
      o.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) ** 3));
    },
    view: [0.2, 0, 0.6],
    // a choir, very far away: aaaah, with sparks of frost above it
    loud: [0.63, 0.59],
    sound({ take, semi }, q, n) {
      const choir = (p, l, d, v) => {
        l.forEach((f, i) => {
          p.say('ua', [f, f * 1.012, f], d - i * 0.035, v, { dl: i * 0.035, breath: 0.25, size: 1.12 });
          p.tone('sine', f * 2, f * 2, d * 0.5, v * 0.35, { dl: i * 0.035, a: d * 0.4, vib: [5, 6] });
        });
        for (let i = 0; i < 6; i++) {
          p.tone('sine', p.rr(4200, 7400), 4200, 0.05, 0.12, { dl: p.rr(0.05, d) });
        }
      };
      if (q) {
        return n % 4
          ? 0
          : take('*choir q', 0.5, (p) => choir(p, [440, 659], 0.46, 1), 0.9, {
              rate: semi([0, 3, 5, -2][(n >> 2) % 4]),
              wild: 0,
              takes: 2,
              rv: 0.5,
            });
      }
      take('*choir', 0.8, (p) => choir(p, [392, 587, 740], 0.76, 1), 1, {
        rate: semi([0, 3, 5, -2][n % 4]),
        wild: 0,
        rv: 0.9,
      });
    },
    hit({ take }) {
      take(
        '*choir hit',
        0.2,
        (p) => {
          p.tone('sine', 2349, 2349, 0.15, 1, { a: 0.01 });
          p.tone('sine', 3520, 3520, 0.12, 0.5, { a: 0.02, dl: 0.02 });
        },
        0.5,
        { rv: 0.8 },
      );
    },
  },
  {
    name: 'Storm cloud',
    need: 13000,
    rank: 86,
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
      if (!i) {
        b.sit(o, 0.2, 0, -0.04);
        o.rotation.set(0.16 * Math.sin(t * 1.9), t * 9, 0, 'XZY');
        o.rotation.z = 0.16 * Math.cos(t * 2.3);
        o.scale.setScalar(1.15 + 0.06 * Math.sin(t * 5));
        return;
      }
      if (i == 3 || i == 4) {
        // strikes down twice, quickly
        const k = (t * 0.75 + i * 0.5) % 1,
          n = Math.floor(t * 0.75 + i * 0.5),
          on = k < 0.09 || (k > 0.13 && k < 0.24);
        o.position.set(
          Math.sin(n * 5.3) * b.r * 0.5,
          b.c - b.r * 0.55,
          b.z0 + b.L * (0.12 + 0.5 * Math.abs(Math.sin(n * 3.7))),
        );
        o.rotation.set(0, 1.57, 0.1 * Math.sin(n * 2));
        o.scale.set(n % 2 ? 1.1 : -1.1, 1.15, 1.1);
        if (!on) {
          o.scale.setScalar(0.001);
        }
        return;
      }
      const a = t * 0.55 + i * 2.1;
      o.position.set(
        Math.cos(a) * (b.r + 0.16),
        b.c + b.r * 0.55 + 0.05 * Math.sin(t * 1.4 + i),
        b.m + Math.sin(a) * b.L * 0.38,
      );
      o.rotation.set(0, 1.57 + 0.2 * Math.sin(t + i), 0);
      o.scale.set(0.85 + 0.05 * Math.sin(t * 3 + i), 0.85 + 0.07 * Math.cos(t * 3 + i), 0.85);
    },
    view: [0, 0, 0.6],
    // the wind howls around the corner, rain on the roof, and far off it rolls
    loud: [0.69, 0.65],
    sound({ take }, q, n) {
      const howl = (p, t, d, v) => {
        p.noise('bandpass', 420, 1150, 0.03, v * 2, { dl: t, a: d * 0.5, q: 14, stay: 0.9 });
        p.noise('bandpass', 1150, 380, d * 0.5, v * 2, { dl: t + d * 0.5, q: 14, stay: 0.2 });
      };
      const rain = (p, t, d, v) =>
        p.noise('bandpass', 5200, 4200, d, v, { dl: t, grain: 420, a: 0.01, stay: 0.7, q: 0.9 });
      if (q) {
        return n % 4
          ? take('*storm rain', 0.12, (p) => rain(p, 0, 0.11, 1), 0.7, { takes: 5, wild: 0.1 })
          : take('*storm gust', 0.34, (p) => howl(p, 0, 0.32, 1), 1, { wild: 0.12 });
      }
      take('*storm', 1, (p) => {
        howl(p, 0, 0.5, 1.6);
        rain(p, 0, 0.85, 0.45);
        p.noise('lowpass', 210, 70, 0.6, 1.5, { dl: 0.3, a: 0.08, flut: [8, 0.7], stay: 0.3 });
      });
    },
    hit({ take }) {
      take('*storm hit', 0.1, (p) => p.noise('bandpass', 4600, 3600, 0.09, 1, { grain: 900 }), 0.9);
    },
  },
  {
    name: 'Black hole',
    need: 26500,
    rank: 98,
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
      b.sit(o, 0.5, 0, 0.42 + 0.02 * Math.sin(t * 1.6));
      o.rotation.set(0, 0, 0);
      // tipped well over towards whoever looks, so the ring never turns edge on
      if (!i) {
        o.rotation.set(-0.45, 0, 0.85 + 0.15 * Math.sin(t * 0.5));
        o.rotateY(-t * 2.6);
        o.scale.setScalar(1.35);
        return;
      }
      if (i == 1) {
        o.rotation.order = 'YXZ';
        o.rotation.set(-0.45, 1.2 + 0.2 * Math.sin(t * 0.6), 0);
        o.scale.setScalar(1.35 + 0.04 * Math.sin(t * 9));
        return;
      }
      // rocks fall in on a spiral, faster and longer the closer they get. The last flash is a star
      const k = i == 6 ? (t * 0.9) % 1 : turn(t, 0.28, i, 4),
        r = i == 6 ? 0.13 : 0.1 + 0.62 * (1 - k) ** 0.7,
        a = i * 1.57 - 1.9 / (r + 0.12) - t * 0.6;
      o.position.x += Math.cos(a) * r;
      o.position.z += Math.sin(a) * r;
      o.position.y += -Math.sin(a) * r * 0.33;
      if (i == 6) {
        o.rotation.set(0, 1.3, t * 3);
        o.scale.setScalar(Math.max(0.001, 1 - k * 2.5));
        return;
      }
      const s = Math.max(0.001, Math.min(1, k * 8, (1 - k) * 2.5)) * 1.1,
        long = 1 + 2.4 * k * k;
      o.rotation.set(0, -a, 0);
      o.scale.set(s / Math.sqrt(long), s / Math.sqrt(long), s * long);
    },
    view: [0.6, 0.25, 0.6],
    // everything is sucked in, sssshhhUP, nothing, and the bottom drops out
    loud: [1.7, 0.87],
    sound({ take }, q, n) {
      const suck = (p, d, v) => {
        p.noise('bandpass', 200, 4200, 0.006, v, { a: d, q: 2.5 });
        p.tone('sawtooth', 45, 700, 0.006, v * 0.5, { a: d, sw: d, lp: 1900 });
      };
      const gone = (p, t, d) => {
        p.tone('sine', 150, 27, d, 1, { dl: t, sw: d * 0.5, hard: 1, stay: 0.2 });
        p.tone('triangle', 300, 41, d * 0.8, 0.4, { dl: t, sw: d * 0.5 });
      };
      if (q) {
        if (n % 4 == 1) {
          return take('*void in', 0.28, (p) => suck(p, 0.26, 1), 0.8);
        } else if (n % 4) {
          return 0;
        } else {
          return take('*void out', 0.24, (p) => gone(p, 0, 0.22), 1);
        }
      }
      take(
        '*void',
        0.95,
        (p) => {
          suck(p, 0.24, 0.9);
          gone(p, 0.3, 0.6);
        },
        1,
        { rv: 0.2 },
      );
    },
    hit({ take }) {
      take(
        '*void hit',
        0.1,
        (p) => {
          p.noise('bandpass', 400, 3600, 0.004, 1, { a: 0.07, q: 2 });
        },
        0.5,
      );
    },
  },
  {
    name: 'Diamond',
    need: 30000,
    rank: 100,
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
      if (!i) {
        b.sit(o, 0.26, 0, 0.24 + 0.03 * Math.sin(t * 2));
        o.rotation.set(0.18, t * 1.3, 0.12 * Math.sin(t));
        o.scale.setScalar(1.45);
        return;
      }
      if (i < 4) {
        const a = t * 1.2 + (i * TAU) / 3;
        orbit(o, a, b.r + 0.22, b, b.m + (i - 2) * b.L * 0.27);
        o.rotation.set(0.16, t * 2.4 + i, 0.1);
        o.scale.setScalar(0.75);
        return;
      }
      // a glint jumps to a new place each time
      const k = turn(t, 0.8, i, 4),
        n = Math.floor(t * 0.8 + i / 4) * 7 + i,
        s = Math.sin(n * 12.9) * 0.5 + 0.5,
        a = Math.sin(n * 7.3) * 1.5;
      o.position.set(Math.sin(a) * (b.r + 0.08), b.c + Math.cos(a) * (b.r + 0.06), b.z0 + b.L * (0.05 + 0.65 * s));
      o.rotation.set(0, 1.3, k * 1.4);
      o.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) ** 2 * 1.35));
    },
    view: [0.5, 0.2, 0.6],
    // TIIING on the rim of a crystal glass, and the light runs off it
    loud: [0.92, 1.1],
    sound({ take, semi }, q, n) {
      const ting = (p, f, t, v, d) => {
        p.tone('sine', f, f, d, v, { dl: t, a: 0.001 });
        p.tone('sine', f * 1.003, f * 1.003, d, v * 0.5, { dl: t, a: 0.001 });
        p.struck('glass', f, v * 0.5, { dl: t, d, hard: 2 });
      };
      const rate = semi([0, 7, 4, 11][(q ? n >> 1 : n) % 4]);
      if (q) {
        return take('*gem ' + (n % 2), 0.2, (p) => ting(p, n % 2 ? 4186 : 2093, 0, 1, 0.17), n % 2 ? 0.35 : 0.7, {
          rate,
          wild: 0,
          takes: 2,
        });
      }
      take(
        '*gem',
        1,
        (p) => {
          ting(p, 2093, 0, 1, 0.8);
          [28, 24, 21, 19, 16, 12].forEach((s, i) => ting(p, 1047 * semi(s), 0.1 + i * 0.042, 0.34, 0.07));
        },
        1,
        { rate, wild: 0, rv: 0.6 },
      );
    },
    hit({ take }) {
      take(
        '*gem hit',
        0.25,
        (p) => {
          p.tone('sine', 4186, 4186, 0.2, 1, { a: 0.001 });
          p.struck('glass', 2093, 0.4, { d: 0.2 });
        },
        0.5,
        { rv: 0.4 },
      );
    },
  },
  {
    name: 'Chrome',
    need: 16500,
    rank: 90,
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
      if (i < 3) {
        const k = Math.max(0, Math.sin(t * 2.4 - i * 0.9));
        b.sit(o, 0.14 + 0.2 * i, [0.25, -0.3, 0.2][i], -0.02);
        o.rotateY(t);
        o.scale.set(1.15 - 0.25 * k, 0.12 + 1.05 * k ** 1.5, 1.15 - 0.25 * k);
        return;
      }
      // drops leave it, fly round in a wobble and melt back in
      const k = turn(t, 0.24, i - 3, 5),
        a = k * 5 + i * 1.9,
        out = Math.sin(k * Math.PI),
        q = 0.16 * Math.sin(t * 7 + i);
      orbit(
        o,
        a,
        b.r * 0.6 + out * (b.r * 0.4 + 0.24),
        b,
        b.z0 + b.L * (0.06 + 0.15 * (i - 3)) + 0.1 * Math.sin(k * 6),
      );
      o.scale.set(1 + q, 1 - q, 1 + q).multiplyScalar(0.45 + 0.65 * out);
    },
    view: [0, 0, 0.7],
    // a gong that bends while it rings: bwoooOOOwww
    loud: [2.5, 1.4],
    sound({ take }, q, n) {
      const gong = (p, f, g, t, d, v) =>
        [1, 1.48, 2.06, 3.1].forEach((k, i) =>
          p.tone('sine', f * k, g * k, d * (1 - i * 0.15), v * (1 - i * 0.18), {
            dl: t,
            sw: d * 0.45,
            fm: [1.41, 0.18, 0.02],
            vib: [9, f * k * 0.025],
          }),
        );
      if (q) {
        return n % 3
          ? 0
          : take(
              '*gong q',
              0.36,
              (p) => {
                gong(p, 190, 330, 0, 0.2, 1);
                gong(p, 330, 190, 0.13, 0.2, 0.9);
              },
              0.9,
              { rate: n % 2 ? 1.26 : 1, wild: 0.01, takes: 2 },
            );
      }
      take('*gong', 0.9, (p) => {
        p.struck('steel', 210, 0.5, { d: 0.3, hard: 0.6 });
        gong(p, 175, 262, 0, 0.8, 1);
        gong(p, 262, 196, 0.3, 0.45, 0.6);
        p.noise('bandpass', 3200, 5200, 0.25, 0.25, { a: 0.08, q: 6 });
      });
    },
    hit({ take }) {
      take(
        '*gong hit',
        0.16,
        (p) => {
          p.tone('sine', 660, 990, 0.14, 1, { sw: 0.06, fm: [1.41, 0.3, 0.05] });
          p.struck('steel', 1320, 0.4, { d: 0.08 });
        },
        0.8,
      );
    },
  },
];
