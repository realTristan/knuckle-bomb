// Set A: skins 8 to 21. README.md says how to make one. The gear is modelled in tools/gear_a.js
const TAU = Math.PI * 2;
// 0 to 1 and round again, each piece at its own time
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
// pops out with a bounce, stays, shrinks away
const grow = (k) => {
  if (k < 0.18) {
    return Math.sin((k / 0.18) * 2.1) * 1.16;
  } else if (k > 0.9) {
    return Math.max(0.001, (1 - k) * 10);
  } else {
    return 1;
  }
};
const orbit = (o, a, r, b, z) => o.position.set(Math.cos(a) * r, b.c + Math.sin(a) * r, z);
// a drop that swells under the gun, lets go and falls
const drip = (o, k, b, u, a = Math.PI) => {
  b.sit(o, u, a, -0.02);
  o.rotation.set(0, 0, 0);
  const s = k < 0.6 ? k / 0.6 : 1,
    f = Math.max(0, k - 0.7);
  o.scale.set(0.4 + 0.6 * s, 0.1 + 1.1 * s, 0.4 + 0.6 * s);
  o.position.y -= f * f * 9;
  if (k > 0.96) {
    o.scale.setScalar(0.001);
  }
};

export default [
  {
    name: 'Ice crystal',
    need: 3450,
    rank: 65,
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
      if (i < 3) {
        b.sit(o, 0.16 + 0.3 * i, [0.35, -0.5, 0.3][i], -0.03);
        o.scale.setScalar(grow(turn(t, 0.16, i, 3)) * (1 - i * 0.1));
        return;
      }
      const k = turn(t, 0.22, i, 3);
      o.position.set(
        Math.sin(i * 2 + t) * 0.2 + (i - 4) * 0.28,
        b.c + b.r + 0.5 - k * (b.r * 2 + 0.7),
        b.z0 + b.L * (0.2 + 0.25 * (i - 3)),
      );
      o.rotation.set(t * 0.9 + i, t * 0.7, t * 1.3);
      o.scale.setScalar(Math.max(0.001, Math.min(1, k * 8, (1 - k) * 8)));
    },
    view: [0, 0, 0.7],
    // a frozen lake cracks, and the crack runs off under the ice: tyoooo
    loud: [0.87, 0.92],
    sound({ take }, q, n) {
      const run = (p, t, v, d) => {
        p.tone('sine', 5200, 520, d, v, { dl: t, sw: d * 0.3 });
        p.tone('sine', 7400, 900, d * 0.6, v * 0.4, { dl: t, sw: d * 0.2 });
      };
      if (q) {
        if (n % 3 == 2) {
          return 0;
        } else if (n % 3) {
          return take(
            '*ice tick',
            0.08,
            (p) => {
              p.struck('glass', 2100, 1, { d: 0.1, hard: 2 });
              p.noise('highpass', 5200, 3800, 0.04, 0.8, { grain: 700 });
            },
            0.5,
          );
        } else {
          return take(
            '*ice q',
            0.24,
            (p) => {
              p.struck('glass', 2600, 0.5, { d: 0.1, hard: 2 });
              run(p, 0.004, 1, 0.2);
            },
            0.8,
            { rate: [1, 1.26, 0.84, 1.12][(n / 3) % 4], wild: 0.05 },
          );
        }
      }
      take(
        '*ice',
        0.7,
        (p) => {
          p.noise('highpass', 4800, 3000, 0.02, 1, { a: 0.0004 });
          p.struck('glass', 1500, 0.6, { d: 0.5, hard: 2 });
          run(p, 0.02, 1, 0.26);
          run(p, 0.17, 0.5, 0.24);
          run(p, 0.31, 0.22, 0.22);
          p.noise('highpass', 5200, 3800, 0.35, 0.6, { grain: 130 });
        },
        1,
        { rv: 0.5 },
      );
    },
    hit({ take }) {
      take(
        '*ice hit',
        0.14,
        (p) => {
          p.struck('glass', 2900, 1, { d: 0.15, hard: 2 });
          p.drops('glass', 3900, 3, 0.5, { dl: 0.03, d: 0.08, gap: 0.03 });
        },
        0.8,
      );
    },
  },
  {
    name: 'Neon',
    need: 7650,
    rank: 77,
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
      const a = 0.7 + i * 1.75;
      o.position.set(
        Math.sin(a) * (b.r + 0.2),
        b.c + Math.cos(a) * (b.r + 0.16) + 0.03 * Math.sin(t * 2 + i),
        b.z0 + b.L * (0.14 + 0.21 * i),
      );
      o.rotation.y = Math.sin(a) * 1.57 + 0.25 * Math.sin(t * 1.4 + i);
      // buzzes off for a moment now and then
      const dark = Math.sin(t * 1.7 + i * 2.3) > 0.88 && Math.sin(t * 50) > 0;
      o.scale.setScalar(dark ? 0.001 : 1 + 0.12 * Math.sin(t * 6 + i * 2));
    },
    view: [0, 0, 0.7],
    // a tube that will not start: tink, tink-tink, bzzzz
    loud: [1.2, 1.6],
    sound({ take }, q, n) {
      const tink = (p, t, v) => {
        p.struck('glass', 3300, v, { dl: t, d: 0.07, hard: 2 });
        p.noise('bandpass', 5200, 4200, 0.006, v, { dl: t, q: 2 });
      };
      const hum = (p, t, d) => {
        p.tone('sawtooth', 120, 120, d, 0.9, { dl: t, stay: 0.8, lp: 3400 });
        p.tone('square', 240, 240, d, 0.35, { dl: t, stay: 0.8, lp: 5200 });
        p.noise('bandpass', 6400, 6400, d, 0.3, { dl: t, q: 5, stay: 0.8, flut: [120, 1] });
      };
      if (q) {
        return take(
          '*neon ' + (n % 2),
          0.1,
          (p) => {
            if (n % 2) {
              hum(p, 0, 0.085);
            } else {
              tink(p, 0, 1);
            }
          },
          n % 2 ? 1 : 0.7,
        );
      }
      take('*neon', 0.55, (p) => {
        tink(p, 0, 0.8);
        hum(p, 0.005, 0.025);
        tink(p, 0.11, 0.7);
        tink(p, 0.16, 0.8);
        hum(p, 0.165, 0.03);
        tink(p, 0.23, 0.9);
        hum(p, 0.235, 0.28);
      });
    },
    hit({ take }) {
      take(
        '*neon hit',
        0.06,
        (p) => {
          p.tone('sawtooth', 240, 240, 0.05, 0.8, { stay: 0.7, lp: 5000 });
          p.struck('glass', 3600, 0.6, { d: 0.05 });
        },
        0.7,
      );
    },
  },
  {
    name: 'Pixel',
    need: 590,
    rank: 36,
    // slow colour waves in chunky dots, with shooting stars crossing them
    color: `vec2 g=vec2(u.x*14.,hi*10.),c=floor(g);float s=floor(t*6.);
      float wv=ns(c*.16+vec2(s*.05,-s*.03))*3.4+ns(c*.3-vec2(s*.06,0.))*1.5;
      wv=floor(wv+mod(c.x+c.y,2.)*.5);
      vec3 o=#25104f;if(wv>.5)o=#4b1fa8;if(wv>1.5)o=#a32bd6;if(wv>2.5)o=#ff4fa3;if(wv>3.5)o=#ffb13d;
      if(h1(c+floor(s*.2))>.965)o=#ffffff;
      float ln=mod(c.y,4.),xx=mod(c.x+s*(1.+h1(vec2(floor(c.y/4.),3.)))+c.y*7.,23.);
      if(ln<1.&&xx<5.){o=#1fa8c9;if(xx>1.)o=#5ff5e6;if(xx>3.)o=#ffffff;}
      vec2 f=abs(fract(g)-.5);float e=max(f.x,f.y);relief=-.02*smoothstep(.34,.5,e);shine=.1;
      return vec4(mix(o,o*.62,cut(.455-e)),.5);`,
    move: `vec3 k=floor(p/.05+.5)*.05;p=mix(p,k,w*.5);`,
    metal: `mix(base,mod(floor(p.z*13.)+floor(p.y*13.)+floor(p.x*13.),2.)<1.?#d8deee:#98a2bd,.8)`,
    gear: ['a_pnana', 'a_pstar', 'a_pstar', 'a_pstar'],
    at(o, i, t, b) {
      // everything moves in steps, like an old game
      const s = Math.floor(t * 10) / 10;
      if (!i) {
        o.position.set(0, b.c + b.r + 0.42 + (Math.floor(t * 3) % 2) * 0.06, b.z0 + b.L * 0.2);
        o.rotation.y = 1.57;
        o.scale.setScalar(Math.floor(t * 3) % 2 ? 1.15 : 1);
        return;
      }
      const k = (s * 0.7 + i / 3) % 1;
      o.position.set((i % 2 ? 1 : -1) * (b.r + 0.16), b.c + Math.sin(k * Math.PI) * 0.42, b.z0 + b.L * (0.1 + 0.8 * k));
      o.rotation.y = (Math.floor(t * 8 + i) * Math.PI) / 4;
    },
    view: [0.2, 0.1, 0.6],
    // an old console: daa da-da-daa, and a wall of dots falls down
    loud: [0.4, 0.76],
    sound({ take, semi }, q, n) {
      if (q) {
        return take('*pixel q', 0.06, (p) => p.tone('square', 523, 523, 0.05, 1, { stay: 0.7 }), 0.6, {
          takes: 1,
          wild: 0,
          rate: semi([0, 7, 12, 7, 3, 10, 15, 10, 5, 12, 17, 12, 7, 14, 19, 14][n % 16]),
        });
      }
      take(
        '*pixel',
        0.5,
        (p) => {
          [
            [0, 0, 0.05],
            [0, 0.06, 0.03],
            [7, 0.1, 0.03],
            [12, 0.14, 0.075],
          ].forEach(([s, t, d]) => p.tone('square', 523 * semi(s), 523 * semi(s), d, 0.6, { dl: t, stay: 0.95 }));
          for (let i = 0; i < 10; i++) {
            p.noise('lowpass', 5200 * 0.72 ** i, 5200 * 0.72 ** i, 0.024, 1.3, {
              dl: 0.225 + i * 0.024,
              stay: 0.95,
              grain: 9000 * 0.7 ** i,
            });
          }
        },
        1,
        { rate: semi([0, 3, 5, 7][n % 4]), wild: 0 },
      );
    },
    hit({ take }) {
      take(
        '*pixel hit',
        0.07,
        (p) => {
          p.tone('square', 988, 988, 0.025, 1, { stay: 0.9 });
          p.tone('square', 1319, 1319, 0.035, 1, { dl: 0.027, stay: 0.6 });
        },
        0.35,
        { takes: 1 },
      );
    },
  },
  {
    name: 'Hologram',
    need: 18500,
    rank: 92,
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
        const k = turn(t, 0.3, i, 2);
        o.position.set(0, b.c, b.z0 + b.L * k);
        o.rotation.z = t * 2 * (i ? -1 : 1);
        o.scale.setScalar((b.r + 0.14) * 2 * Math.max(0.001, Math.min(1, k * 7, (1 - k) * 7)));
        return;
      }
      o.position.set(0, b.c + b.r + 0.42, b.z0 + b.L * 0.25);
      o.rotation.set(t * 0.9, t * 1.3, 0);
      o.scale.setScalar(1 + 0.1 * Math.sin(t * 5));
    },
    view: [0.3, 0.1, 0.7],
    // the picture is pulled together out of light, all sounds run backwards: wuuuIP
    loud: [0.63, 0.69],
    sound({ take }, q, n) {
      const back = (p, d) => {
        for (const [f, v] of [
          [880, 1],
          [1319, 0.8],
          [1760, 0.5],
          [3320, 0.3],
        ]) {
          p.tone('sine', f * 0.8, f, 0.02, v, { a: d, sw: d, flut: [34, 0.6] });
        }
        p.noise('bandpass', 2400, 6800, 0.015, 0.5, { a: d, q: 3 });
      };
      if (q) {
        return n % 2
          ? 0
          : take('*holo q', 0.17, (p) => back(p, 0.15), 0.9, { rate: [1, 1.19, 1.5, 1.19][(n >> 1) % 4] });
      }
      take(
        '*holo',
        0.5,
        (p) => {
          back(p, 0.27);
          p.noise('highpass', 6800, 6800, 0.008, 0.6, { dl: 0.28 });
          p.tone('sine', 2349, 2349, 0.16, 0.35, { dl: 0.285, flut: [34, 0.8] });
        },
        1,
        { rv: 0.4 },
      );
    },
    hit({ take }) {
      take(
        '*holo hit',
        0.09,
        (p) => {
          p.tone('sine', 1100, 2300, 0.012, 1, { a: 0.06 });
          p.tone('sine', 1650, 3400, 0.012, 0.5, { a: 0.06 });
        },
        0.5,
      );
    },
  },
  {
    name: 'Glitch',
    need: 11500,
    rank: 84,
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
      const k = Math.floor(t * 8 + i * 0.31),
        h = (s) => Math.abs(Math.sin(k * 12.9898 + i * 78.233 + s) * 43758.5453) % 1,
        a = h(1) * TAU;
      o.position.set(Math.cos(a) * (b.r + 0.12), b.c + Math.sin(a) * (b.r + 0.12), b.z0 + b.L * (0.1 + 0.8 * h(2)));
      o.rotation.y = 1.57 * (h(3) > 0.4 ? 1 : 0);
      o.scale.set(0.5 + h(4) * 1.7, 0.6 + h(5), 1);
      if (h(6) < 0.3) {
        o.scale.setScalar(0.001);
      }
    },
    view: [0.2, 0.1, 0.7],
    // the sound hangs: d-d-d-d-dak, and then it falls down the stairs
    loud: [0.59, 0.72],
    sound({ take }, q, n) {
      if (q) {
        return n % 3 == 1
          ? 0
          : take(
              '*glitch q',
              0.07,
              (p) => {
                const f = p.rr(200, 900),
                  k = p.rr(1.2, 4);
                for (let i = 0; i < 3; i++) {
                  p.tone('square', f, f * (i == 2 ? k : 1), 0.014, 0.8, { dl: i * 0.02, stay: 0.9, fm: [k, 1, 1] });
                }
              },
              0.7,
              { takes: 7, wild: 0.25 },
            );
      }
      take(
        '*glitch',
        0.5,
        (p) => {
          const f = p.rr(160, 330),
            k = p.rr(1.3, 3.6),
            m = (4 + p.rr(0, 4)) | 0;
          for (let i = 0; i < m; i++) {
            p.tone('square', f, f, 0.017, 0.8, { dl: i * 0.034, stay: 0.95, fm: [k, 1.2, 1.2] });
            p.noise('bandpass', 2600, 2600, 0.008, 0.9, { dl: i * 0.034, q: 2 });
          }
          for (let i = 0; i < 6; i++) {
            p.tone('sawtooth', 2400 * 0.6 ** i, 2400 * 0.6 ** i, 0.025, 0.7, {
              dl: m * 0.034 + 0.03 + i * 0.03,
              stay: 0.95,
              lp: 6000,
            });
          }
        },
        1,
        { takes: 6, wild: 0.12 },
      );
    },
    hit({ take }) {
      take(
        '*glitch hit',
        0.06,
        (p) => {
          const f = p.rr(500, 2600);
          for (let i = 0; i < 3; i++) {
            p.tone('square', f, f, 0.007, 1, { dl: i * 0.016, stay: 0.9 });
          }
        },
        0.6,
        { takes: 6, wild: 0.2 },
      );
    },
  },
  {
    name: 'Candy cane',
    need: 180,
    rank: 20,
    // the stripes run round and round like on a barber's pole
    color: `float s=fract((p.z+(p.y+p.x)*.8)*2.3-t*.22),d=abs(s-.5)-.25,k=abs(s-.96)-.02;
      vec3 o=mix(#fff8f4,#f02345,cut(d/2.3));o=mix(o,#2fb457,cut(k/2.3));
      relief=.016*(1.-smoothstep(0.,.5,abs(d)*4.))*-1.;shine=1.;
      o=inked(o,d/2.3,.009);return vec4(o,.1);`,
    metal: `mix(#ffffff,#f02345,step(.5,fract((p.z+(p.y+p.x)*.8)*3.2-t*.3)))*(.7+.3*base)`,
    gear: ['a_cane', 'a_cane', 'a_mint', 'a_mint', 'a_mint'],
    at(o, i, t, b) {
      if (i < 2) {
        b.sit(o, 0.2 + i * 0.35, i ? -0.45 : 0.45, 0);
        o.rotateY(i ? 2.6 : 0.4);
        o.rotateZ(0.16 * Math.sin(t * 3 + i * 2));
        return;
      }
      const a = t * 1.3 + (i * TAU) / 3;
      orbit(o, a, b.r + 0.26, b, b.m + (i - 3) * b.L * 0.26);
      o.rotation.set(0, 1.57 + 0.3 * Math.sin(t), t * 4);
    },
    view: [0, 0, 0.7],
    // sleigh bells: ching, chi-ching, ching
    loud: [1.6, 1.2],
    sound({ take }, q, n) {
      const ching = (p, t, v) => {
        for (let i = 0; i < 7; i++) {
          p.struck('bell', p.rr(2700, 4900), v * 0.5, { dl: t + p.rr(0, 0.014), d: 0.035, hard: 2 });
        }
        p.noise('highpass', 7600, 6800, 0.035, v * 0.5, { dl: t });
      };
      if (q) {
        return n % 4 == 1 ? 0 : take('*sleigh q', 0.12, (p) => ching(p, 0, 1), [1, 0, 0.5, 0.8][n % 4], { takes: 4 });
      }
      take('*sleigh', 0.62, (p) => {
        ching(p, 0, 1);
        ching(p, 0.17, 0.5);
        ching(p, 0.25, 0.9);
        ching(p, 0.42, 0.6);
      });
    },
    hit({ take }) {
      take(
        '*sleigh hit',
        0.12,
        (p) => {
          p.struck('bell', 3520, 1, { d: 0.05 });
          p.struck('bell', 4700, 0.6, { d: 0.04, dl: 0.01 });
        },
        0.7,
      );
    },
  },
  {
    name: 'Chocolate',
    need: 765,
    rank: 40,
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
      if (i < 3) {
        return drip(o, turn(t, 0.33, i, 3), b, 0.2 + 0.27 * i);
      }
      const a = t * 1.1 + i * Math.PI;
      orbit(o, a, b.r + 0.28, b, b.m + (i - 3.5) * b.L * 0.4);
      o.rotation.set(Math.sin(t * 2) * 0.3, t * 2, 0.3);
    },
    view: [0, 0, 0.75],
    // KNACK: a piece breaks off, and the foil crinkles
    loud: [2.5, 1.6],
    sound({ take }, q, n) {
      const snap = (p, t, v) => {
        p.noise('highpass', 1900, 1200, 0.006, v, { dl: t, a: 0.0003 });
        p.struck('wood', 820, v, { dl: t, d: 0.5, hard: 2 });
        p.struck('china', 1250, v * 0.6, { dl: t, d: 0.4 });
        p.struck('log', 260, v * 0.6, { dl: t, d: 0.5 });
      };
      if (q) {
        return take(
          '*choc ' + (n % 4 == 3 ? 'foil' : 'q'),
          0.11,
          (p) => {
            if (n % 4 == 3) {
              p.noise('highpass', 4600, 5600, 0.1, 1, { a: 0.02, grain: 1300 });
            } else {
              snap(p, 0, 1);
            }
          },
          n % 4 == 3 ? 0.6 : 1,
          { rate: [1, 0.84, 1.12][n % 4] || 1, wild: 0.05 },
        );
      }
      take('*choc', 0.55, (p) => {
        snap(p, 0, 1);
        snap(p, 0.055, 0.45);
        p.drops('china', 1500, 3, 0.3, { dl: 0.12, d: 0.3, gap: 0.05 });
        p.noise('highpass', 4200, 6400, 0.3, 0.6, { dl: 0.17, a: 0.07, grain: 900, flut: [13, 0.8] });
      });
    },
    hit({ take }) {
      take(
        '*choc hit',
        0.05,
        (p) => {
          p.noise('highpass', 1900, 1200, 0.006, 1, { a: 0.0003 });
          p.struck('china', 1100, 1, { d: 0.4 });
        },
        0.8,
      );
    },
  },
  {
    name: 'Donut',
    need: 255,
    rank: 24,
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
      orbit(o, t * 1.1 + i * 2.1, b.r + 0.26, b, b.m + (i - 1) * b.L * 0.28);
      o.rotation.set(t * 1.7 + i, t * 1.3, 0);
    },
    view: [0, 0, 0.7],
    // nom, nom: somebody eats it with a full mouth
    loud: [1.2, 0.84],
    sound({ take }, q, n) {
      const nom = (p, t, f, d, v) => {
        p.noise('bandpass', 1500, 700, 0.04, v * 0.6, { dl: t, q: 1, grain: 3000 });
        p.say('mom', [f, f * 1.25, f * 0.85], d, v, { dl: t, rough: 0.2, size: 1.05 });
      };
      if (q) {
        return n % 2
          ? 0
          : take('*nom q', 0.13, (p) => nom(p, 0, 235, 0.125, 1), 1, { rate: [1, 0.85, 1.1, 0.8][(n >> 1) % 4] });
      }
      take('*nom', 0.6, (p) => {
        nom(p, 0, 240, 0.15, 1);
        nom(p, 0.18, 205, 0.15, 0.9);
        p.say('mmm', [190, 260, 180], 0.22, 0.7, { dl: 0.36 });
      });
    },
    hit({ take }) {
      take(
        '*nom hit',
        0.08,
        (p) => {
          p.noise('bandpass', 1700, 600, 0.05, 1, { q: 1, grain: 2600 });
          p.say('am', [260, 170], 0.07, 0.8);
        },
        0.9,
      );
    },
  },
  {
    name: 'Watermelon',
    need: 40,
    rank: 7,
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
      if (i < 2) {
        orbit(o, t * 1.2 + i * Math.PI, b.r + 0.28, b, b.m + (i - 0.5) * b.L * 0.45);
        o.rotation.set(0, 1.2 + 0.5 * Math.sin(t * 1.5 + i), 0.4 * Math.sin(t * 3 + i));
        return;
      }
      // seeds get spat out of the front in an arc
      const k = turn(t, 0.8, i, 3),
        s = i % 2 ? 1 : -1;
      o.position.set(s * (b.r * 0.7 + k * 0.35), b.c + 0.5 * k - 1.3 * k * k, b.z1 - 0.35 + k * 0.8);
      o.rotation.set(-0.4 + k * 2, s * 0.4, t * 9);
      o.scale.setScalar(1.6 * Math.max(0.001, Math.min(1, (1 - k) * 5)));
    },
    view: [0, 0, 0.7],
    // knocked on, split open, and then the seeds: pt, pt, pt
    loud: [2.5, 0.89],
    sound({ take }, q, n) {
      const pit = (p, t, v) => {
        p.noise('bandpass', 2700, 1500, 0.012, v, { dl: t, q: 1.4 });
        p.tone('sine', 1500, 520, 0.028, v * 0.8, { dl: t + 0.004 });
      };
      if (q && n % 4) {
        return take('*melon pit', 0.05, (p) => pit(p, 0, 1), 0.9, { takes: 4, wild: 0.16 });
      }
      take(q ? '*melon tok' : '*melon', 0.6, (p) => {
        p.struck('log', 205, 1, { d: 1.1, sag: 0.25 });
        p.struck('skin', 150, 0.6, { d: 0.4 });
        if (q) {
          return;
        }
        p.noise('bandpass', 1700, 600, 0.11, 0.9, { dl: 0.04, q: 1.3, grain: 2200, a: 0.01 });
        p.noise('lowpass', 900, 300, 0.1, 0.6, { dl: 0.06, q: 5 });
        [0.25, 0.32, 0.375, 0.46, 0.5].forEach((t, i) => pit(p, t, 0.75 - i * 0.08));
      });
    },
    hit({ take }) {
      take(
        '*melon hit',
        0.09,
        (p) => {
          p.noise('bandpass', 1900, 600, 0.07, 1, { q: 1.2, grain: 2600 });
          p.tone('sine', 420, 170, 0.05, 0.6);
        },
        0.9,
      );
    },
  },
  {
    name: 'Pizza',
    need: 75,
    rank: 11,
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
      if (i < 3) {
        const k = turn(t, 0.3, i, 3),
          s = k < 0.8 ? 0.3 + k * 1.5 : 1.5 - Math.sin((k - 0.8) * 5 * 1.57) * 1.2;
        b.sit(o, 0.18 + 0.28 * i, Math.PI, -0.03);
        o.rotation.set(0, 0, 0);
        o.scale.set(1.25 - s * 0.4, s, 1.25 - s * 0.4);
        return;
      }
      const a = t + i * Math.PI;
      orbit(o, a, b.r + 0.32, b, b.m + (i - 3.5) * b.L * 0.42);
      o.rotation.set(0.3 * Math.sin(t * 2), 1.57 + 0.5 * Math.sin(t * 1.3 + i), Math.sin(t * 2.4 + i) * 0.4);
    },
    view: [0, 0, 0.7],
    // a mandolin next to the oven: di-di-di-di-ding
    loud: [0.76, 1.1],
    sound({ take, semi }, q, n) {
      const pick = (p, f, t, v, d) => {
        p.pluck(f, d, v, { dl: t, soft: 0.1 });
        p.pluck(f * 1.006, d, v * 0.8, { dl: t + 0.004, soft: 0.1 });
      };
      if (q) {
        return take('*mando q', 0.15, (p) => pick(p, 659, 0, 1, 0.13), 0.9, {
          rate: semi([0, 3, 7, 8, 7, 3, 2, 5, 8, 7, 5, 2][n % 12]),
          wild: 0,
        });
      }
      take(
        '*mando',
        0.75,
        (p) => {
          for (let i = 0; i < 9; i++) {
            pick(p, 659, i * 0.047, 0.45 + 0.5 * Math.sin((i / 8) * 2.6), 0.12);
          }
          pick(p, 784, 0.43, 1, 0.3);
          p.noise('highpass', 5200, 6400, 0.5, 0.3, { a: 0.05, grain: 3500 });
        },
        1,
        { rate: semi([0, 5, 7, 3][n % 4]), wild: 0 },
      );
    },
    hit({ take }) {
      take('*mando hit', 0.1, (p) => p.pluck(1318, 0.09, 1, { soft: 0.1 }), 0.8);
    },
  },
  {
    name: 'Slime',
    need: 1300,
    rank: 48,
    // wobbly goo with bubbles rising in it. It looks back at you
    color: `vec3 o=mix(#1f9a1d,#8dff3a,hi*.75+.12*sin(p.z*5.+t*1.4)+.1);
      for(int i=0;i<2;i++){float k=3.5+2.5*float(i);vec2 g=vec2(u.x*k,u.y*k-t*(.45+.2*float(i))),c=floor(g),f=fract(g)-.5-.35*(h2(c+4.)-.5);float d=length(f)-.1-.16*h1(c);
        if(h1(c+1.)>.45){o=mix(o,#d4ff8a,cut(d/k)*.75);o=mix(o,#1b7d22,cut((abs(d)-.018)/k)*.7);o=mix(o,#ffffff,cut((length(f-vec2(-.06,.07))-.035)/k));relief+=.008*(1.-smoothstep(-.1,.04,d));}}
      float e=hi-.72+.06*sin(p.z*10.+t*.8)+.05*sin(p.z*23.-t)+.12*no.y;relief+=.035*smoothstep(0.,.1,e);o=mix(o,#c6ff5a,cut(-e)*.55);o=inked(o,e,.008);
      shine=1.;return vec4(o,.3);`,
    move: `p+=n*w*(.016*sin(t*3.2+p.z*7.)+.012*sin(t*2.3-p.y*11.));p.y-=w*.014*ms(t*1.7+p.z*9.);`,
    gear: ['a_eye', 'a_eye', 'a_eye', 'a_goo', 'a_goo', 'a_goo'],
    at(o, i, t, b) {
      if (i > 2) {
        return drip(o, turn(t, 0.36, i, 3), b, 0.16 + 0.28 * (i - 3));
      }
      b.sit(o, [0.12, 0.45, 0.78][i], [0.5, -0.35, 0.9][i], -0.02 + 0.02 * Math.sin(t * 3 + i));
      o.rotateY(Math.sin(t * 0.9 + i * 2) * 1.1);
      // each blinks in its own time
      const k = (t * 0.45 + i * 0.37) % 1,
        s = [1.1, 0.85, 0.7][i];
      o.scale.set(s, s * (k > 0.94 ? 0.25 : 1), s);
    },
    view: [0, 0, 0.8],
    // shhhLORP, blop
    loud: [0.76, 0.76],
    sound({ take }, q, n) {
      if (q) {
        return take(
          '*slime ' + (n % 2),
          0.12,
          (p) => {
            if (n % 2) {
              p.noise('lowpass', 1900, 260, 0.1, 1, { q: 11 });
            } else {
              p.noise('lowpass', 260, 1700, 0.09, 1, { q: 11, a: 0.02, stay: 0.5 });
            }
            p.tone('sine', n % 2 ? 330 : 120, n % 2 ? 110 : 330, 0.08, 0.5);
          },
          1,
          { takes: 4, wild: 0.1 },
        );
      }
      take('*slime', 0.55, (p) => {
        p.noise('lowpass', 300, 2300, 0.17, 1, { q: 12, a: 0.07, stay: 0.8 });
        p.noise('lowpass', 2100, 240, 0.17, 1.2, { dl: 0.17, q: 9, flut: [31, 0.75], stay: 0.6 });
        p.tone('sine', 110, 340, 0.16, 0.5, { a: 0.08, stay: 0.8 });
        p.tone('sine', 360, 120, 0.15, 0.5, { dl: 0.17 });
        p.tone('sine', 170, 620, 0.05, 0.9, { dl: 0.4 });
        p.struck('rubber', 260, 0.4, { dl: 0.44 });
      });
    },
    hit({ take }) {
      take(
        '*slime hit',
        0.1,
        (p) => {
          p.noise('lowpass', 1900, 400, 0.08, 1, { q: 11 });
        },
        0.9,
        { wild: 0.15 },
      );
    },
  },
  {
    name: 'Jungle vines',
    need: 1850,
    rank: 55,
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
      b.sit(o, [0.1, 0.42, 0.74, 0.26, 0.6, 0.3, 0.88][i], [0.3, -0.5, 0.55, -0.35, 0.25, 1.15, 0.1][i], 0);
      const k = turn(t, 0.13, i * 3, 7);
      let sBy;
      if (k < 0.3) {
        sBy = Math.sin((k / 0.3) * 2) * 1.09;
      } else if (k > 0.94) {
        sBy = (1 - k) * 16;
      } else {
        sBy = 1;
      }
      const s = Math.max(0.001, sBy);
      if (i > 4) {
        o.rotateX(-1.57);
        o.rotateZ(t * 0.6);
        o.scale.setScalar(s * (1 + 0.08 * Math.sin(t * 3 + i)));
        return;
      }
      o.rotateY(i * 1.3 + 0.3 * Math.sin(t * 1.3 + i));
      o.rotateX(0.35 + 0.15 * Math.sin(t * 2.1 + i * 2));
      o.scale.set(s, s * (1 + 0.05 * Math.sin(t * 2 + i)), s);
    },
    view: [0, 0, 0.7],
    // bo-ko-dom on two bongos, and somebody in the trees: oo-oo!
    loud: [1.3, 1.3],
    sound({ take }, q, n) {
      const drum = (p, f, t, v) => {
        p.struck('skin', f, v, { dl: t, d: 0.7, hard: 1.5 });
        p.struck('log', f * 2.2, v * 0.25, { dl: t, d: 0.4 });
      };
      if (q) {
        return take('*bongo q', 0.2, (p) => drum(p, 330, 0, 1), [1, 0.55, 1, 0.7][n % 4], {
          rate: [1, 1, 0.68, 1, 0.68, 1, 1, 0.5][n % 8],
        });
      }
      take('*bongo', 0.62, (p) => {
        drum(p, 320, 0, 0.9);
        drum(p, 320, 0.085, 0.6);
        drum(p, 190, 0.17, 1);
        p.say('uu', [430, 620, 560], 0.08, 0.6, { dl: 0.31, breath: 0.2 });
        p.say('uu', [480, 780, 520], 0.13, 0.7, { dl: 0.42, breath: 0.2 });
      });
    },
    hit({ take }) {
      take(
        '*bongo hit',
        0.14,
        (p) => {
          p.struck('skin', 400, 1, { d: 0.4, hard: 1.5 });
        },
        0.9,
      );
    },
  },
  {
    name: 'Cherry blossom',
    need: 5150,
    rank: 71,
    // dark branches over a pink evening sky. Petals drift past
    color: `vec3 o=mix(#ffc7a8,#ff6fb4,clamp(hi*1.1+.2*sin(p.z*2.+t*.3),0.,1.));shine=.3;
      for(int i=0;i<2;i++){float a=float(i),y=(a<1.?.1:-.1)+.1*sin(u.x*3.3+a*2.)+.03*sin(u.x*12.+a),d=abs(u.y-y)-.017-.008*sin(u.x*9.);o=mix(o,#5b2a33,cut(d));o=inked(o,d,.007);relief=max(relief,.02*(1.-smoothstep(-.02,0.,d)));}
      for(int i=0;i<2;i++){float k=3.4+1.5*float(i);vec2 g=u*k+float(i)*3.7,c=floor(g),f=fract(g)-.5-.24*(h2(c)-.5);
        float a=atan(f.y,f.x)+h1(c)*6.+.25*sin(t*1.2+h1(c)*9.),r=length(f)+step(h1(c+2.),.42),s=.22+.09*abs(cos(a*2.5))-.03*smoothstep(.93,1.,abs(cos(a*2.5))),d=(r-s*(.85+.15*ms(t*1.4+h1(c)*20.)))/k;
        o=mix(o,mix(#ff6fae,#fff2f8,smoothstep(.04,.24,r)),cut(d));o=inked(o,d,.008);o=mix(o,#ffd23a,cut((r-.06)/k));if(d<0.)relief=.03*(1.-smoothstep(-.03,0.,d))-.01*(1.-smoothstep(0.,.1,r));}
      vec2 g=vec2(u.x*5.+.4*sin(t*1.3+u.y*6.),u.y*5.+t*.9),c=floor(g),f=(fract(g)-.5)*rot(t*2.+h1(c)*6.);if(h1(c+5.)>.8)o=mix(o,#ff5f9c,cut((length(f*vec2(1.,1.7))-.14)/5.));
      return vec4(o,.18);`,
    gear: ['a_twig', 'a_twig', 'a_petal', 'a_petal', 'a_petal', 'a_petal', 'a_petal'],
    at(o, i, t, b) {
      if (i < 2) {
        b.sit(o, 0.2 + 0.42 * i, i ? -0.4 : 0.4, 0);
        o.rotateY(i ? 2.7 : 0.3);
        o.rotateZ(0.1 * Math.sin(t * 1.6 + i * 2));
        return;
      }
      const k = turn(t, 0.2, (i - 2) * 2, 5),
        a = i * 2.4;
      o.position.set(
        Math.cos(a) * (b.r + 0.2) + 0.12 * Math.sin(t * 2 + i),
        b.c + b.r + 0.5 - k * (b.r * 2 + 0.6),
        b.z0 + b.L * (0.1 + 0.17 * (i - 2)) + 0.3 * k,
      );
      o.rotation.set(t * 1.9 + i, t * 1.2 + i * 2, t * 1.4);
      o.scale.setScalar(Math.max(0.001, Math.min(1, k * 7, (1 - k) * 7)));
    },
    view: [0, 0, 0.75],
    // long silk strings: three notes fall like petals onto one that stays
    loud: [0.98, 0.92],
    sound({ take, semi }, q, n) {
      const rate = semi([0, 5, 7, 1, 8, 7, 5, 1][(q ? n >> 1 : n) % 8]);
      if (q) {
        return n % 2
          ? 0
          : take(
              '*koto q',
              0.38,
              (p) => {
                p.pluck(440, 0.34, 1, { soft: 0.5, bend: 0.05 });
                p.pluck(880, 0.1, 0.4, { dl: 0.035, soft: 0.4 });
              },
              0.9,
              { rate, wild: 0 },
            );
      }
      take(
        '*koto',
        0.95,
        (p) => {
          [20, 17, 13].forEach((s, i) => p.pluck(440 * semi(s), 0.25, 0.5, { dl: i * 0.055, soft: 0.4 }));
          p.pluck(440, 0.7, 1, { dl: 0.17, soft: 0.5, bend: 0.03 });
          p.pluck(220, 0.6, 0.5, { dl: 0.17, soft: 0.6 });
        },
        1,
        { rate, wild: 0, rv: 0.35 },
      );
    },
    hit({ take }) {
      take('*koto hit', 0.15, (p) => p.pluck(1175, 0.13, 1, { soft: 0.4, bend: 0.04 }), 0.8);
    },
  },
  {
    name: 'Bamboo',
    need: 395,
    rank: 30,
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
      if (i) {
        b.sit(o, [0, 0.1, 0.55, 0.86][i], [0, -0.4, 0.5, -0.3][i], 0);
        o.rotateY(i * 2 + 0.2 * Math.sin(t + i));
        o.rotateZ(0.14 * Math.sin(t * 1.9 + i));
        o.scale.setScalar(1.05 - i * 0.1);
        return;
      }
      // the panda hides, looks out, looks around
      const k = (t * 0.22) % 1;
      let up;
      if (k < 0.08) {
        up = k / 0.08;
      } else if (k > 0.8) {
        up = Math.max(0, 1 - (k - 0.8) / 0.06);
      } else {
        up = 1;
      }
      b.sit(o, 0.32, 0.35, -0.24 + 0.24 * up);
      o.rotateY(1.2 + Math.sin(t * 1.6) * 0.9 * up);
      o.rotateZ(0.12 * Math.sin(t * 5) * up);
    },
    view: [0, 0, 0.8],
    // tok, and the wind blows over the end of the pipe: tok-foo, foo
    loud: [0.52, 0.55],
    sound({ take, semi }, q, n) {
      const foo = (p, f, t, d, v) => {
        p.noise('bandpass', f * 2.2, f * 2, 0.035, v, { dl: t, q: 2 });
        p.noise('bandpass', f, f, d, v * 1.4, { dl: t, q: 16, a: 0.02, stay: 0.5 });
        p.tone('sine', f * 0.97, f, d, v, { dl: t, a: 0.02, stay: 0.5, sw: 0.04 });
        p.tone('sine', f * 3, f * 3, d, v * 0.12, { dl: t, a: 0.02 });
      };
      const rate = semi([0, 3, 7, 5, 10, 7][(q ? n >> 1 : n) % 6]);
      if (q) {
        return n % 2
          ? take('*pipe tok', 0.11, (p) => p.struck('log', 430, 1, { d: 0.6 }), 0.8)
          : take('*pipe q', 0.13, (p) => foo(p, 587, 0, 0.11, 1), 1, { rate, wild: 0 });
      }
      take(
        '*pipe',
        0.6,
        (p) => {
          p.struck('log', 330, 1, { d: 0.9 });
          foo(p, 523, 0.045, 0.17, 1);
          p.struck('log', 440, 0.5, { dl: 0.25, d: 0.7 });
          foo(p, 784, 0.27, 0.26, 0.8);
        },
        1,
        { rate, wild: 0, rv: 0.3 },
      );
    },
    hit({ take }) {
      take(
        '*pipe hit',
        0.1,
        (p) => {
          p.struck('log', 620, 1, { d: 0.7 });
        },
        0.9,
      );
    },
  },
];
