// The first eight skins. They have guns sculpted for them, so the baked weight aM.w says what moves (`own`).
// README.md explains every field.
export default [
  { name: 'Classic', need: 0, rank: 0 },
  {
    name: 'Bubblegum drip',
    need: 10,
    rank: 1,
    own: true,
    color: `vec2 g=q*9.,c=floor(g);vec2 o=.5+.25*(h2(c)-.5);float d=length(fract(g)-o);return vec4(mix(vec3(.2,.9,.78),h1(c)>.5?vec3(1.,.95,.6):vec3(1.),step(d,.16+.05*sin(t*3.+h1(c)*6.))),.2);`,
    move: `p.y-=w*(.05+.05*sin(t*2.4+floor(p.z*6.)*2.1));p.x+=w*.015*sin(t*3.+p.z*8.);`,
    // chewing, a bubble gets bigger and bigger, pop
    loud: [0.74, 0.98],
    sound({ take }, q, n) {
      if (q && n % 4 < 3) {
        return take(
          '*gum chew',
          0.1,
          (p) => {
            p.noise('lowpass', 420, 1500, 0.06, 1, { q: 7 });
            p.noise('lowpass', 1300, 500, 0.03, 0.5, { q: 6, dl: 0.05 });
          },
          0.8,
          { rate: [1, 0.8, 1.15][n % 4], wild: 0.06 },
        );
      }
      take(q ? '*gum pop' : '*gum', 0.36, (p) => {
        const t = q ? 0.045 : 0.2;
        p.tone('sine', 230, 690, t, 0.55, { a: t * 0.5, stay: 0.9, vib: [17, 30] });
        p.tone('triangle', 460, 1400, t, 0.1, { a: t * 0.6, stay: 0.9 });
        p.noise('highpass', 2600, 1500, 0.012, 1, { dl: t });
        p.tone('sine', 1150, 330, 0.05, 1, { dl: t });
        p.struck('rubber', 380, 0.5, { dl: t });
        if (!q) {
          p.noise('lowpass', 1300, 380, 0.07, 0.5, { q: 8, dl: 0.27 });
        }
      });
    },
    hit({ take }) {
      take('*gum hit', 0.06, (p) => {
        p.tone('sine', 620, 1500, 0.035, 1);
        p.noise('lowpass', 1500, 500, 0.05, 0.5, { q: 7 });
      });
    },
  },
  {
    name: 'Disco',
    need: 30,
    rank: 5,
    own: true,
    color: `vec2 g=vec2(p.z*7.,atan(p.y-.12,p.x)*3.2);vec2 c=floor(g),f=abs(fract(g)-.5);float k=h1(c+floor(t*3.+h1(c)*2.));vec3 o=hue(k+t*.1);o=mix(o,vec3(1.),step(.82,k)*.8);return vec4(mix(o*(.55+.6*k),vec3(.1,.05,.2),smoothstep(.41,.45,max(f.x,f.y))),.85);`,
    gear: ['ball', 'star', 'star'],
    at(o, i, t, b) {
      if (!i) {
        o.position.set(0, b.c + b.r + 0.42 + 0.03 * Math.sin(t * 3), b.z0 + b.L * 0.22);
        o.rotation.y = t * 2.2;
      } else {
        const a = t * 1.6 + i * 3.14;
        o.position.set(Math.cos(a) * (b.r + 0.3), b.c + Math.sin(a) * (b.r + 0.3), b.m + (i - 1.5) * b.L * 0.35);
        o.rotation.set(0, 1.57, t * 3);
      }
    },
    view: [0.75, 0.3, 0.6],
    // bom-tss: the bass jumps an octave and the hat opens
    loud: [2.5, 2.5],
    sound({ take, semi }, q, n) {
      const bass = (p, f, t, d) => {
        p.tone('sawtooth', f, f, d, 0.9, { dl: t, lp: 900, stay: 0.4 });
        p.tone('sine', f, f, d, 0.7, { dl: t, stay: 0.4 });
        p.noise('bandpass', 2400, 1600, 0.01, 0.5, { dl: t, q: 2 });
      };
      const hat = (p, t, d) => {
        p.noise('highpass', 8200, 7400, d, 0.55, { dl: t, a: 0.012, stay: 0.35 });
        p.noise('bandpass', 9800, 9600, d, 0.3, { dl: t, q: 6 });
      };
      const rate = semi([0, 0, 3, 5][(n >> (q ? 2 : 0)) % 4]);
      if (!q) {
        return take(
          '*disco',
          0.46,
          (p) => {
            bass(p, 98, 0, 0.1);
            hat(p, 0.12, 0.11);
            bass(p, 196, 0.12, 0.07);
            bass(p, 98, 0.25, 0.08);
            hat(p, 0.36, 0.09);
          },
          1,
          { rate, wild: 0 },
        );
      }
      if (n % 2) {
        take('*disco hat', 0.11, (p) => hat(p, 0, 0.1), 0.6);
      } else {
        take('*disco ' + (n % 4), 0.11, (p) => bass(p, n % 4 ? 196 : 98, 0, 0.1), 1, { rate, wild: 0 });
      }
    },
    hit({ take }) {
      take('*disco hit', 0.1, (p) =>
        [0, 0.012, 0.022].forEach((t) => p.noise('bandpass', 1500, 1100, t ? 0.05 : 0.01, 0.9, { dl: t, q: 1.4 })),
      );
    },
  },
  {
    name: 'Lava',
    need: 100,
    rank: 13,
    own: true,
    color: `vec2 m=q*4.+vec2(t*.22,sin(t*.3)*.2);vec4 v=vor(m,t*.5);float c=v.y+ns(m*3.)*.12;float w=.1+.12*heat+.03*sin(t*3.);vec3 hot=mix(vec3(1.,.16,.02),vec3(1.,.86,.25),smoothstep(w,w*.25,c));float e=smoothstep(w+.07,w,c);return vec4(mix(vec3(.13,.05,.1)+.05*h1(v.zw),hot,e),.35+.65*e);`,
    move: `p+=n*w*.018*(1.+sin(t*4.+p.z*6.));`,
    // blub, blorp: thick bubbles burst in the glow, and the crust crackles
    loud: [2.5, 1.7],
    sound({ take }, q, n) {
      const blub = (p, f, t, d) => {
        p.tone('sine', f, f * 3.1, d, 1, { dl: t, a: d * 0.5, stay: 0.6 });
        p.noise('lowpass', f * 2, f * 7, d, 0.7, { dl: t, q: 6, a: d * 0.6 });
        p.struck('flesh', f * 1.5, 0.7, { dl: t + d });
      };
      if (q) {
        return take(
          '*lava q',
          0.17,
          (p) => {
            blub(p, 78, 0, 0.06);
            p.noise('highpass', 2200, 1600, 0.07, 0.3, { dl: 0.03, grain: 500 });
          },
          1,
          { rate: [1, 1.35, 0.85, 1.6][n % 4], wild: 0.08, takes: 4 },
        );
      }
      take('*lava', 0.6, (p) => {
        blub(p, 58, 0, 0.1);
        blub(p, 86, 0.15, 0.07);
        blub(p, 70, 0.27, 0.09);
        p.noise('highpass', 1500, 2600, 0.5, 0.5, { a: 0.05, grain: 350 });
      });
    },
    hit({ take }) {
      take(
        '*lava hit',
        0.12,
        (p) => {
          p.noise('highpass', 3200, 5200, 0.1, 1, { grain: 2500 });
          p.struck('stone', 380, 0.6);
        },
        0.8,
      );
    },
  },
  {
    name: 'Aquarium',
    need: 300,
    rank: 26,
    own: true,
    help: `float fish(vec2 q,float w){float b=length(q*vec2(1.,1.9))-.115;vec2 k=q+vec2(.15,0.);k.y+=sin(w)*.02;float tl=max(abs(k.y)-(-k.x+.02)*.9,max(-k.x-.085,k.x-.02));return min(b,tl);}`,
    color: `vec3 o=mix(vec3(.02,.25,.62),vec3(.15,.8,.95),smoothstep(-.35,.45,q.y));float ca=vor(q*5.+t*.25,t).y;o+=.35*smoothstep(.09,.02,ca)*smoothstep(-.2,.4,q.y);for(int i=0;i<4;i++){float f=float(i),d=mod(f,2.)*2.-1.;vec2 c=vec2(mod(t*(.22+.06*f)+f*.83,3.4)-1.2,.12+.2*sin(f*2.3)+.05*sin(t*1.4+f));vec2 r=(q-vec2(c.x*d+ (d<0.?1.:0.),c.y))*vec2(d,1.);float k=fish(r,t*9.+f);vec3 fc=i==0?vec3(1.,.5,.08):i==1?vec3(1.,.85,.15):i==2?vec3(1.,.25,.55):vec3(.95);if(k<.016)o=vec3(.05,.06,.2);if(k<0.)o=mix(fc,vec3(1.),step(abs(r.x),.018));if(length(r-vec2(.065,.018))<.017)o=vec3(.03);}for(int i=0;i<7;i++){float f=float(i);vec2 b=vec2(fract(f*.37)*2.4-.8+.03*sin(t*3.+f),fract(t*.25+f*.29)*1.3-.6);float d=length(q-b);if(d<.03+.012*mod(f,3.))o=mix(o,vec3(.9,1.,1.),.75);}return vec4(o,.8);`,
    move: `p.x+=w*.08*sin(t*2.6+p.y*7.+p.z*3.);p.z+=w*.05*cos(t*2.1+p.y*6.);`,
    gear: ['fishA', 'fishB', 'fishA'],
    at(o, i, t, b) {
      const a = -t * (0.9 + 0.2 * i) + i * 2.1;
      o.position.set(
        Math.cos(a) * (b.r + 0.34),
        b.c + 0.12 + Math.sin(t * 2 + i * 2) * 0.16,
        b.m + Math.sin(a) * (b.L * 0.36),
      );
      o.rotation.y =
        Math.atan2(-Math.sin(a) * (b.r + 0.34), Math.cos(a) * b.L * 0.36) + 3.14 + Math.sin(t * 11 + i) * 0.22;
    },
    // a string of bubbles on its way up
    loud: [0.76, 0.61],
    sound({ take, semi }, q, n) {
      const bubble = (p, f, t, v) => p.tone('sine', f, f * 2, 0.042, v, { dl: t, a: 0.008, stay: 0.3 });
      if (q) {
        return n % 2
          ? 0
          : take(
              '*fish q',
              0.17,
              (p) => {
                bubble(p, 480, 0, 1);
                bubble(p, 640, 0.048, 0.8);
                bubble(p, 860, 0.088, 0.7);
              },
              0.9,
              { rate: semi([0, 4, 7, 2][(n >> 1) % 4]), takes: 4, wild: 0.06 },
            );
      }
      take(
        '*fish',
        0.5,
        (p) => {
          for (let i = 0, t = 0; i < 8; i++) {
            bubble(p, 390 * 1.19 ** i * p.rr(0.93, 1.07), t, 1 - i * 0.08);
            t += 0.075 * 0.88 ** i;
          }
          p.noise('bandpass', 500, 1400, 0.3, 0.35, { q: 2, a: 0.08 });
          p.room('tube', 0.5);
        },
        1,
        { rv: 0.3 },
      );
    },
    hit({ take }) {
      take('*fish hit', 0.08, (p) => {
        p.tone('sine', 700, 1500, 0.03, 1);
        p.tone('sine', 1000, 2100, 0.03, 0.7, { dl: 0.035 });
      });
    },
  },
  {
    name: 'Galaxy',
    need: 1000,
    rank: 44,
    own: true,
    color: `vec2 u=sc*1.4+p.zy*1.5;float a=ns(u*1.3+t*.08)*.6+ns(u*3.1-t*.1)*.4;vec3 o=mix(vec3(.06,.02,.2),vec3(.5,.1,.75),smoothstep(.3,.7,a));o=mix(o,vec3(1.,.3,.6),smoothstep(.6,.85,a));o=mix(o,vec3(.1,.6,.95),smoothstep(.55,.8,ns(u*1.7+9.-t*.06))*.7);for(int i=0;i<3;i++){float f=float(i)+1.;vec2 g=u*(3.+2.5*f)+vec2(t*.15*f,f*7.);vec2 c=floor(g);float r=h1(c);vec2 d=abs(fract(g)-.5);float st=(.06*r)/(d.x*d.y*40.+.25*length(d)+.02);o+=step(.55,r)*smoothstep(.16,.7,st)*(.9+.5*sin(t*4.+r*40.));}return vec4(o,.92);`,
    move: `p+=n*w*.016*sin(t*3.+p.z*9.);`,
    gear: ['planet', 'moon'],
    at(o, i, t, b) {
      const a = t * (i ? 2.6 : 0.9) + i * 2;
      if (!i) {
        o.position.set(-0.1, b.c + b.r + 0.42 + 0.05 * Math.sin(t * 1.7), b.z0 + b.L * 0.25);
      } else {
        o.position.set(
          -0.1 + Math.cos(a) * 0.46,
          b.c + b.r + 0.42 + Math.sin(a) * 0.2,
          b.z0 + b.L * 0.25 + Math.sin(a) * 0.46,
        );
      }
      o.rotation.set(0.35, t * 1.2, 0.25);
    },
    view: [0.75, 0.3, 0.6],
    // a flying saucer hovers by: wee-oo-wee-oo
    loud: [0.47, 0.52],
    sound({ take }, q, n) {
      if (q) {
        return take(
          '*ufo ' + (n % 2),
          0.1,
          (p) => {
            const [a, b] = n % 2 ? [1500, 820] : [820, 1500];
            p.tone('sine', a, b, 0.09, 1, { a: 0.012, stay: 0.6 });
            p.tone('triangle', a * 1.5, b * 1.5, 0.09, 0.25, { a: 0.012, stay: 0.6 });
          },
          0.8,
          { takes: 1, wild: 0.01 },
        );
      }
      take(
        '*ufo',
        0.62,
        (p) => {
          for (const [f, v] of [
            [860, 1],
            [1290, 0.4],
            [433, 0.5],
          ]) {
            p.tone('sine', f, f * 1.25, 0.58, v, { a: 0.09, stay: 0.5, vib: [9.5, f * 0.3] });
          }
        },
        1,
        { rv: 0.7 },
      );
    },
    hit({ take }) {
      take('*ufo hit', 0.1, (p) => p.tone('sine', 2600, 500, 0.09, 1, { vib: [45, 200] }), 0.7, { rv: 0.4 });
    },
  },
  {
    name: 'Thunder',
    need: 3000,
    rank: 63,
    own: true,
    color: `vec3 o=mix(vec3(.05,.07,.25),vec3(.14,.2,.55),ns(q*3.+t*.3));float fl=0.;for(int i=0;i<3;i++){float f=float(i),sd=floor(t*5.+f*.33);float y=(ns(vec2(q.x*4.+sd*3.1,sd+f*9.))-.5)*.7+(ns(vec2(q.x*14.,sd*2.+f))-.5)*.16+.1;float d=abs(q.y-y);float on=step(.35,h1(vec2(sd,f)));fl+=on*(smoothstep(.035,.012,d)*1.4+.02/(d+.05));}o+=vec3(.45,.75,1.)*fl;return vec4(o,.85);`,
    move: `p.x+=w*.02*sin(t*43.+p.z*9.)*step(.55,fract(t*1.7+p.z));`,
    gear: ['arc', 'arc', 'arc'],
    at(o, i, t, b) {
      const k = Math.floor(t * 9 + i * 0.37),
        h = Math.abs(Math.sin(k * 78.233 + i * 37.7) * 43758.5) % 1,
        a = h * 6.28;
      o.visible = h > 0.25;
      o.position.set(Math.cos(a) * (b.r + 0.1), b.c + Math.sin(a) * (b.r + 0.1), b.m + (i - 1) * b.L * 0.3);
      o.rotation.set(0, 0, a);
      o.scale.set(1, 1, 0.7 + h * 0.8);
    },
    // bzzt: the current jumps over, KRAK, and it rolls away
    loud: [1.4, 1.2],
    sound({ take }, q, n) {
      const arc = (p, t, d, v) => {
        p.noise('highpass', 3600, 2600, d, v, { dl: t, grain: 1500 });
        p.tone('sawtooth', 130, 190, d, v * 0.7, { dl: t, fm: [7.3, 5, 3], stay: 0.8 });
      };
      if (q) {
        if (n % 4 == 3) {
          return 0;
        } else if (n % 4 == 2) {
          return take(
            '*volt krak',
            0.22,
            (p) => {
              p.noise('highpass', 4200, 900, 0.05, 1.4, { a: 0.0004 });
              p.noise('bandpass', 1900, 300, 0.18, 1.2);
            },
            1,
          );
        } else {
          return take('*volt q', 0.07, (p) => arc(p, 0, p.rr(0.03, 0.065), 1), 0.8, { takes: 6, wild: 0.25 });
        }
      }
      take('*volt', 0.95, (p) => {
        arc(p, 0, 0.035, 0.5);
        arc(p, 0.055, 0.025, 0.6);
        p.noise('highpass', 4200, 900, 0.05, 1.6, { dl: 0.14, a: 0.0004 });
        p.noise('bandpass', 1900, 400, 0.09, 1.5, { dl: 0.14 });
        p.noise('lowpass', 460, 130, 0.7, 2.6, { dl: 0.17, flut: [11, 0.8], q: 1.2, stay: 0.25 });
      });
    },
    hit({ take }) {
      take(
        '*volt hit',
        0.07,
        (p) => {
          p.noise('highpass', 4200, 2600, 0.05, 1, { grain: 2200 });
          p.tone('square', 2100, 300, 0.03, 0.5);
        },
        0.9,
      );
    },
  },
  {
    name: 'Liquid gold',
    need: 10000,
    rank: 81,
    own: true,
    color: `float w=sin(q.x*7.+t*1.5+3.*ns(q*3.+t*.4))*.5+.5;vec3 o=mix(vec3(.86,.45,.05),vec3(1.,.83,.2),smoothstep(.25,.55,w));o=mix(o,vec3(1.,.98,.75),smoothstep(.78,.84,w));float sw=abs(fract(q.x*.35+q.y*.2-t*.35)-.5);o+=vec3(1.)*smoothstep(.04,.02,sw);return vec4(o,.5);`,
    move: `p.y-=w*(.03+.04*sin(t*1.8+floor(p.z*5.)*1.7));`,
    gear: ['wing', 'wing'],
    at(o, i, t, b) {
      const q = i ? -1 : 1,
        f = Math.sin(t * 5) * 0.38;
      o.position.set(q * (b.r * 0.62), b.c + b.r * 0.55, b.z0 + b.L * 0.42);
      o.scale.x = q;
      o.rotation.z = q * (0.45 + f);
    },
    view: [0, 0, 0.7],
    // a gold coin spins on the table, faster and faster, until it lies still
    loud: [0.95, 0.89],
    sound({ take, semi }, q, n) {
      const coin = (p, t, v, d) => {
        p.struck('brass', 2350, v, { dl: t, d, hard: 2 });
        p.struck('steel', 4100, v * 0.3, { dl: t, d: d * 0.5 });
      };
      if (q) {
        return take(
          '*coin q',
          0.16,
          (p) => {
            coin(p, 0, 1, 0.16);
            coin(p, 0.03, 0.5, 0.1);
          },
          0.8,
          { rate: semi([0, 5, 2, 7, 4][n % 5]), wild: 0.02 },
        );
      }
      take('*coin', 0.95, (p) => {
        coin(p, 0, 1, 0.5);
        for (let t = 0.17, g = 0.13, v = 0.75; g > 0.012; g *= 0.8, v *= 0.93) {
          coin(p, t, v, 0.1);
          t += g;
        }
      });
    },
    hit({ take }) {
      take(
        '*coin hit',
        0.25,
        (p) => {
          p.struck('brass', 2900, 1, { d: 0.2 });
          p.struck('brass', 3900, 0.7, { dl: 0.03, d: 0.2 });
        },
        0.7,
      );
    },
  },
];
