// Set H: skins 50 to 56, one for each rank from Bronze up. tier is the rank that unlocks it, and nothing else does.
// README.md says how to make one. The gear is modelled in tools/gear_h.js
const TAU = Math.PI * 2;
// 0 to 1 and round again, each piece at its own time
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
const orbit = (o, a, r, b, z) => o.position.set(Math.cos(a) * r, b.c + Math.sin(a) * r, z);
// there for the middle of its time, gone at both ends
const fade = (k, s = 7) => Math.max(0.001, Math.min(1, k * s, (1 - k) * s));

export default [
  {
    name: 'Scrapyard',
    tier: 1,
    // hammered bronze plates, riveted on, green where the rain sits. Sparks jump from the seams
    color: `vec2 g=vec2(u.x*2.2,u.y*2.7);g.x+=h1(vec2(floor(g.y),3.));vec2 c=floor(g),m=(fract(g)-.5)/vec2(2.2,2.7);float h=h1(c),d=box(m,vec2(.222,.18),.03),dent=ns(u*13.+h*7.);
      vec3 o=mix(#a9601f,#d98f3a,h)*(.82+.36*smoothstep(.3,.7,dent));shine=.55;relief=.018*(1.-smoothstep(-.02,.004,d))+.008*dent;
      float w=ns(u*4.+3.)*.7+ns(u*11.)*.3+smoothstep(-.07,0.,d)*.28-hi*.1;o=mix(o,mix(#2f9c7e,#7fd0a8,step(.5,ns(u*24.))),cut((.66-w)*.2));
      float r=length(abs(m)-vec2(.18,.14))-.019;o=mix(o,#ffd58a,cut(r));o=inked(o,r,.008);if(r<0.)relief=.03;
      o=mix(o,#3a1c14,cut(-d));o=inked(o,d,.012);
      vec2 s=u*15.;float on=step(.9,h1(floor(s)+floor(t*9.)*7.3))*step(-.025,d)*cut((length(fract(s)-.5)-.24)/15.);o=mix(o,#ffe27a,on);
      // the light of the forge wanders along it
      float gl=sin(p.z*3.2+p.y*1.4-t*2.1);o=mix(o,#ffb54a,.55*smoothstep(.72,.8,gl)*step(-.03,d)+.35*smoothstep(.9,.93,gl));
      return vec4(o,.08+on*.9);`,
    metal: `mix(base*#e0a060*1.2,#3fa886,step(.62,ns(vec2(p.z*9.,p.y*13.))))`,
    gear: ['h_plate', 'h_scrap', 'h_spark', 'h_spark'],
    at(o, i, t, b) {
      // a loose plate rattles, a little cog turns
      if (!i) {
        b.sit(o, 0.2, 0.55, 0.005);
        o.rotateZ(0.07 * Math.sin(t * 23) * +((t * 0.6) % 1 < 0.25));
        return;
      }
      if (i == 1) {
        b.sit(o, 0.5, 1.45, 0.03);
        o.rotation.set(0, 1.57, 0);
        o.rotateZ(t * 1.3);
        return;
      }
      const k = turn(t, 1.4, i, 2),
        n = Math.floor(t * 1.4 + i / 2) * 2 + i;
      b.sit(o, 0.15 + 0.6 * (Math.sin(n * 7.7) * 0.5 + 0.5), Math.sin(n * 4.1) * 1.3, 0.03 + k * 0.1);
      o.rotation.set(0, 1.4, k * 3);
      o.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) * 0.9));
    },
    view: [0, 0, 0.65],
    // the smith at work: TANK, tink tink
    loud: [1, 0.9],
    sound({ take }, q, n) {
      const anvil = (p, t, f, v, d) => {
        p.struck('steel', f, v, { dl: t, d, hard: 2 });
        p.struck('tin', f * 0.52, v * 0.4, { dl: t });
        p.noise('highpass', 4200, 3000, 0.012, v * 0.6, { dl: t });
      };
      if (q) {
        return n % 4 == 3
          ? 0
          : take('*scrap q', 0.13, (p) => anvil(p, 0, n % 4 ? 1500 : 890, 1, n % 4 ? 0.1 : 0.2), 0.8, { wild: 0.06 });
      }
      take('*scrap', 0.6, (p) => {
        anvil(p, 0, 690, 1, 0.5);
        anvil(p, 0.2, 1520, 0.55, 0.12);
        anvil(p, 0.33, 1640, 0.65, 0.2);
      });
    },
    hit({ take }) {
      take('*scrap hit', 0.1, (p) => p.struck('steel', 980, 1, { d: 0.12, hard: 2 }), 0.8, { wild: 0.1 });
    },
  },
  {
    name: 'Quicksilver',
    tier: 2,
    // liquid metal: it runs in slow waves, and drops that are not there make rings on it
    color: `vec2 w=u+.14*(vec2(ns(u*3.+vec2(t*.5,0.)),ns(u*3.+vec2(5.,-t*.4)))-.5),g=w*2.1,c=floor(g),f=fract(g)-.5-.4*(h2(c)-.5);
      float k=fract(t*.55+h1(c)),d=length(f)-k*.75,ring=sin(d*38.)*exp(-abs(d)*11.)*(1.-k),wv=w.x*8.+w.y*6.-t*1.9+3.5*ns(w*2.4);
      float v=.48*sin(wv)+ring*1.3+no.y*.45+(hi-.5)*.5;
      vec3 o=v>.72?#ffffff:v>.28?#dde6f2:v>-.08?#a6b4c9:v>-.48?#5f6d87:#27304a;
      o=mix(o,#ffffff,cut((abs(v-.08)-.035)*.1));o=mix(o,#c9fff4,cut((abs(ring)-.28)*-.03)*.35);
      relief=.022*ring+.012*sin(wv);shine=1.;return vec4(o,.42);`,
    move: `p+=n*w*(.014*sin(p.z*11.-t*3.)+.009*sin(p.y*17.+t*2.));`,
    metal: `mix(#5f6d87,#f2f7ff,ms(p.z*11.-t*3.+2.*sin(p.y*19.+t)))`,
    gear: ['h_ring', 'h_blob', 'h_drop', 'h_drop', 'h_drop', 'h_drop'],
    at(o, i, t, b) {
      // a ring of it runs along the gun, a blob wobbles on top, drops swim round
      if (!i) {
        const k = turn(t, 0.3, 0, 1),
          s = ((b.r + 0.09) / 0.2) * fade(k, 5),
          q = 0.08 * Math.sin(t * 9);
        o.position.set(0, b.c, b.z0 + b.L * (0.05 + 0.75 * k));
        o.scale.set(s * (1 + q), s * (1 - q), s);
        return;
      }
      if (i == 1) {
        const q = 0.18 * Math.sin(t * 5);
        b.sit(o, 0.25, 0, 0.11 + 0.04 * Math.sin(t * 2));
        o.rotation.set(0, t, 0);
        o.scale.set(1 + q, 1 - q, 1 + q);
        return;
      }
      const a = t * 2.2 + (i * TAU) / 4;
      orbit(o, a, b.r + 0.18, b, b.m + (i - 3.5) * b.L * 0.17);
      o.rotation.set(0, 0, a);
      o.rotateX(1.57);
      o.scale.setScalar(0.8 + 0.25 * Math.sin(t * 3 + i));
    },
    view: [0, 0, 0.65],
    // a drop falls into a silver bowl: ploi-yoiing
    loud: [0.8, 0.8],
    sound({ take, semi }, q, n) {
      const drip = (p, t, f, v, d) => {
        p.tone('sine', f, f * 2.6, 0.05, v, { dl: t });
        p.tone('sine', f * 2.2, f * 2.2, d, v * 0.5, { dl: t + 0.04, vib: [11, f * 0.12] });
        p.struck('bell', f * 2.2, v * 0.2, { dl: t + 0.04, d: d * 0.6 });
      };
      if (q) {
        return n % 3 == 2
          ? 0
          : take('*mercury q', 0.14, (p) => drip(p, 0, 420, 1, 0.08), 0.8, { rate: semi([0, 3, 7, 5][(n >> 1) % 4]) });
      }
      take(
        '*mercury',
        0.65,
        (p) => {
          drip(p, 0, 300, 1, 0.25);
          drip(p, 0.17, 450, 0.7, 0.4);
        },
        1,
        { rate: semi([0, 4, -3][n % 3]), rv: 0.25 },
      );
    },
    hit({ take }) {
      take('*mercury hit', 0.08, (p) => p.tone('sine', 700, 1900, 0.06, 1), 0.7, { wild: 0.1 });
    },
  },
  {
    name: 'Royal flush',
    tier: 3,
    // red velvet in gold frames, a suit stitched on each, and a crown that walks around
    color: `vec2 g=vec2(u.x*2.3,u.y*2.7);g.y+=mod(floor(g.x),2.)*.5;vec2 c=floor(g),m=(fract(g)-.5)/vec2(2.3,2.7);float d=box(m,vec2(.172,.143),.06),k=mod(c.x+c.y,2.);
      float gl=abs(fract(u.x*.5+u.y*.35-t*.33)-.5);
      vec3 o=mix(#e8a012,#ffd24a,step(.45,ns(u*5.+2.)));o=mix(o,#fff6c0,cut(gl-.05));shine=1.;relief=.02;
      float bead=length(vec2(fract(u.x*22.)-.5,fract(u.y*22.)-.5))/22.-.015;o=mix(o,#fff0a0,cut(bead)*step(.012,d)*step(d,.04));
      if(d<.01){vec3 v=mix(#5a0520,#b30f36,smoothstep(-.14,.04,m.y-m.x*.4))*(.85+.3*ns(u*38.));o=mix(o,v,cut(d));shine=d<0.?0.:1.;relief=.02-.034*(1.-smoothstep(-.012,.006,d))+.022*smoothstep(0.,.09,-d);
        float s=k<.5?(abs(m.x)*1.35+abs(m.y))-.072:min(length(vec2(abs(m.x)-.024,m.y-.018))-.031,max(abs(m.x)*.9+abs(m.y+.012)*.7-.046,m.y-.018));
        o=mix(o,#ffcf3a,cut(s));o=inked(o,s,.007);o=inked(o,d,.012);}
      return vec4(o,.14);`,
    metal: `mix(base*#ffd060*1.35,#fff6c0,step(.9,fract(p.z*.8+p.y-t*.4)))`,
    gear: ['h_crown', 'h_cards', 'h_coin', 'h_coin', 'h_coin', 'h_coin', 'h_glint'],
    at(o, i, t, b) {
      // the crown circles the gun, tipping its hat
      if (!i) {
        const a = t * 0.9;
        o.position.set(
          Math.sin(a) * (b.r + 0.24),
          b.c + b.r + 0.08 + 0.05 * Math.sin(t * 2.4),
          b.m + Math.cos(a) * b.L * 0.3,
        );
        o.rotation.set(0.12 * Math.sin(t * 1.7), t * 1.4, 0.16 * Math.sin(t * 2.1));
        o.scale.setScalar(0.95);
        return;
      }
      // a hand of five fans open on the side
      if (i == 1) {
        b.sit(o, 0.22, 1.2, 0.01);
        o.rotation.set(0, 1.75, 0);
        const s = 0.35 + 0.65 * Math.min(1, Math.max(0, Math.sin(t * 0.8) * 2.5 + 1.4));
        o.scale.set(s, 1, 1);
        return;
      }
      if (i < 6) {
        const a = t * 1.7 + (i * TAU) / 4;
        orbit(o, a, b.r + 0.22, b, b.z0 + b.L * (0.3 + 0.13 * (i - 2)));
        o.rotation.set(0, t * 5 + i * 1.3, 0);
        return;
      }
      const k = turn(t, 0.7, 0, 1),
        n = Math.floor(t * 0.7);
      b.sit(o, 0.15 + 0.6 * (Math.sin(n * 9.1) * 0.5 + 0.5), Math.sin(n * 5.3), 0.04);
      o.rotation.set(0, 1.4, k * 2);
      o.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) ** 4 * 0.9));
    },
    view: [0, 0, 0.6],
    // the jackpot: prrrt go the cards, ding ding, and coins rain
    loud: [0.8, 0.85],
    sound({ take, semi }, q, n) {
      const ding = (p, t, f, v, d) => {
        p.struck('bell', f, v, { dl: t, d });
        p.tone('sine', f, f, d * 0.25, v * 0.5, { dl: t });
      };
      if (q) {
        return n % 8 == 7
          ? take('*royal chink', 0.2, (p) => p.drops('brass', 2400, 4, 1, { gap: 0.03, d: 0.15 }), 0.8)
          : take('*royal q', 0.12, (p) => ding(p, 0, 1320, 1, 0.1), 0.7, { wild: 0, rate: semi([0, 4, 7, 12][n % 4]) });
      }
      take(
        '*royal',
        0.8,
        (p) => {
          for (let i = 0; i < 6; i++) {
            p.noise('bandpass', 2800 + i * 200, 2200, 0.012, 0.6, { dl: i * 0.022 });
          }
          ding(p, 0.16, 1047, 0.8, 0.2);
          ding(p, 0.27, 1568, 1, 0.6);
          p.drops('brass', 2300, 8, 0.5, { dl: 0.34, gap: 0.05, d: 0.2 });
        },
        1,
        { wild: 0, rate: semi([0, 2, 4, -3][n % 4]) },
      );
    },
    hit({ take }) {
      take('*royal hit', 0.1, (p) => p.struck('brass', 2600, 1, { d: 0.12 }), 0.7, { wild: 0.08 });
    },
  },
  {
    name: 'Frostforge',
    tier: 4,
    // white metal, split open by cold blue light. It breathes frost and ice circles it
    color: `vec4 v=vor(u*3.1+.15*vec2(ns(u*9.),ns(u*9.+4.)),0.);float e=v.y/3.1,id=h1(v.zw),glow=ms(t*2.-u.x*5.+id*2.),w=.014+.016*glow;
      vec3 o=mix(#c4d2e8,#f7faff,step(.4,id)*.7+.3*step(.5,ns(u*vec2(30.,6.))));o=mix(o,#8f9fc0,cut(e-w-.022));shine=.8;relief=.03*smoothstep(0.,.07,e)+.006*ns(u*16.);
      float cr=cut(e-w);o=mix(o,#1a58d0,cr);o=mix(o,#48d8ff,cut(e-w*.65));o=mix(o,#f2ffff,cut(e-w*.28*(.5+glow)));o=inked(o,e-w,.01);
      float fr=ns(u*24.)*.5+ns(u*7.)*.5+(.35-hi)*.8;o=mix(o,#eaffff,step(.78,fr)*(1.-cr));
      vec2 s=u*11.;o=mix(o,#ffffff,step(.9,h1(floor(s)))*cut((length(fract(s)-.5)-.2*ms(t*3.+h1(floor(s))*40.))/11.));
      return vec4(o,.08+.9*cr);`,
    metal: `mix(base*1.25,#48d8ff,step(.82,fract(p.z*1.6-t*.35)))`,
    gear: ['h_crest', 'h_ice', 'h_ice', 'h_ice', 'h_ice', 'h_puff', 'h_puff', 'h_puff'],
    at(o, i, t, b) {
      if (!i) {
        b.sit(o, 0.22, 0, 0.02 + 0.015 * Math.sin(t * 2));
        o.scale.setScalar(1.15);
        return;
      }
      if (i < 5) {
        const a = t * 1.15 + (i * TAU) / 4;
        orbit(o, a, b.r + 0.27, b, b.m + Math.sin(a * 2 + i) * 0.08 + (i - 2.5) * b.L * 0.2);
        o.rotation.set(0.25 * Math.sin(t + i), t * 2 + i, 0.3);
        o.scale.setScalar(0.85 + 0.15 * (i % 2));
        return;
      }
      // it breathes out at the front, three clouds and a rest
      const k = ((t * 0.55) % 1) * 1.5 - (i - 5) * 0.14,
        q = Math.max(0, Math.min(1, k));
      o.position.set(
        Math.sin(i * 2.4 + t) * 0.08 * q,
        b.c + 0.06 * q + Math.cos(i * 2.4) * 0.06 * q,
        b.z1 + 0.06 + q * 0.6,
      );
      o.rotation.set(0, i, q * 2);
      o.scale.setScalar(k > 0 && k < 1 ? fade(q, 5) * (0.5 + 1.2 * q) : 0.001);
    },
    view: [0, 0, 0.6],
    // hot steel goes into the snow: TSSSHHH, and a cold breath: haaah
    loud: [1, 0.9],
    sound({ take }, q, n) {
      const tss = (p, t, d, v) => {
        p.noise('highpass', 6800, 2600, d, v, { dl: t, a: 0.005, grain: 6000 });
        p.noise('bandpass', 3200, 900, d * 0.8, v * 0.5, { dl: t, q: 2 });
      };
      if (q) {
        return n % 4
          ? take(
              '*quench q',
              0.1,
              (p) => {
                tss(p, 0, 0.07, 0.7);
                p.struck('glass', 1800, 0.6, { d: 0.08 });
              },
              0.7,
              { wild: 0.1 },
            )
          : take(
              '*quench ting',
              0.22,
              (p) => {
                p.struck('steel', 1240, 1, { d: 0.18, hard: 2 });
                tss(p, 0.02, 0.15, 0.8);
              },
              0.9,
            );
      }
      take('*quench', 0.75, (p) => {
        p.struck('steel', 620, 1, { d: 0.3, hard: 2 });
        p.struck('glass', 1860, 0.5, { d: 0.35 });
        tss(p, 0.08, 0.35, 0.9);
        p.say('aa', [210, 150], 0.3, 0.6, { dl: 0.4, breath: 1, size: 0.9 });
      });
    },
    hit({ take }) {
      take(
        '*quench hit',
        0.1,
        (p) => {
          p.struck('glass', 2700, 1, { d: 0.1 });
          p.noise('highpass', 6000, 4000, 0.06, 0.5, { grain: 4000 });
        },
        0.7,
        { wild: 0.08 },
      );
    },
  },
  {
    name: 'Prism',
    tier: 5,
    // cut facets of clear crystal, and a rainbow that bends through them as it moves
    line: '#2c1f73',
    color: `vec2 g=u*3.7;g.x+=g.y*.5;vec2 c=floor(g),f=fract(g);float up=step(f.x,f.y),id=h1(c+up*13.);vec2 k=h2(c+up*7.)-.5;
      float e=min(min(min(f.x,f.y),min(1.-f.x,1.-f.y)),abs(f.x-f.y)*.7)/3.7,ph=u.x*1.25+u.y*.85+dot(f-.5,k)*.75+id*.22-t*.34+sc.x*.5;
      vec3 o=id<.33?#eaf8ff:id<.66?#a9d6ff:#7f8cf5;o=mix(o,#ffffff,step(.72,ms(dot(f,k)*6.+t*1.3+id*20.))*.8);
      float band=smoothstep(.2,.48,ms(ph*TAU2));o=mix(o,hue(ph*1.5)*.88+.12,band);o=mix(o,#ffffff,cut((abs(fract(ph)-.25)-.012)*.4));
      o=mix(o,#ffffff,cut(e-.007));o=inked(o,e-.012,.004);relief=.04*smoothstep(0.,.07,e)+.025*dot(f-.5,k);shine=1.;
      float s=max(0.,sin(t*2.4+id*50.)),Q=(abs(f.x-.5)*abs(f.y-.5)*40.+length(f-.5)-.4*s)/6.;o=mix(o,#ffffff,cut(Q)*step(.6,s)*step(.6,h1(c+3.)));
      return vec4(o,.5);`,
    help: `#define TAU2 6.2832`,
    metal: `mix(base*1.3,hue(p.z*.7+p.y*.6-t*.34)*.8+.2,.7)`,
    gear: ['h_prism', 'h_rays', 'h_jewel', 'h_jewel', 'h_jewel', 'h_jewel', 'h_glint', 'h_glint'],
    at(o, i, t, b) {
      // white light goes into the big prism above, and comes out as a fan
      if (i < 2) {
        b.sit(o, 0.24, 0, 0.2 + 0.025 * Math.sin(t * 2));
        o.rotation.set(0, 1.57 + 0.35 * Math.sin(t * 0.8), 0);
        if (!i) {
          o.scale.setScalar(1.2);
          return;
        }
        o.rotateX(1.57 + 0.25 * Math.sin(t * 1.6));
        o.position.x += 0.1 * Math.sin(o.rotation.y);
        o.scale.setScalar(0.8 + 0.2 * Math.sin(t * 5));
        return;
      }
      if (i < 6) {
        const a = t * 1.35 + (i * TAU) / 4;
        orbit(o, a, b.r + 0.26, b, b.m + Math.cos(a * 2) * 0.06 + (i - 3.5) * b.L * 0.2);
        o.rotation.set(0.3, t * 2.6 + i, 0.25);
        return;
      }
      const k = turn(t, 1, i, 2),
        n = Math.floor(t + i / 2) * 2 + i,
        a = Math.sin(n * 7.3) * 1.5;
      o.position.set(
        Math.sin(a) * (b.r + 0.09),
        b.c + Math.cos(a) * (b.r + 0.08),
        b.z0 + b.L * (0.4 + 0.35 * Math.sin(n * 12.9)),
      );
      o.rotation.set(0, 1.3, k * 1.6);
      o.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) ** 2 * 1.2));
    },
    view: [0.4, 0.15, 0.55],
    // light runs up through the crystal: fwee-li-li-LING
    loud: [0.8, 0.85],
    sound({ take, semi }, q, n) {
      const li = (p, t, f, v, d) => {
        p.tone('sine', f, f, d, v, { dl: t, fm: [2.01, 0.25, 0] });
        p.tone('triangle', f * 2.005, f * 2, d * 0.6, v * 0.3, { dl: t });
      };
      if (q) {
        return n % 4 == 3
          ? 0
          : take(
              '*prism q',
              0.14,
              (p) => {
                p.tone('sine', 900, 2700, 0.045, 0.8);
                li(p, 0.03, 1760, 0.7, 0.09);
              },
              0.8,
              { wild: 0, rate: semi([0, 2, 4, 7, 9, 7, 4, 2][n % 8]) },
            );
      }
      take(
        '*prism',
        0.85,
        (p) => {
          p.tone('sine', 300, 2400, 0.18, 0.8, { a: 0.12 });
          [0, 4, 7, 11, 14, 19].forEach((s, i) => li(p, 0.14 + i * 0.045, 880 * semi(s), 0.6, 0.12));
          li(p, 0.43, 2637, 0.9, 0.4);
          p.room('hall', 0.3);
        },
        1,
        { wild: 0, rate: semi([0, 3, -2, 5][n % 4]), rv: 0.4 },
      );
    },
    hit({ take }) {
      take(
        '*prism hit',
        0.16,
        (p) => {
          p.tone('sine', 2637, 3520, 0.12, 1, { fm: [2.01, 0.2, 0] });
        },
        0.6,
        { rv: 0.3 },
      );
    },
  },
  {
    name: 'Stormcaller',
    tier: 6,
    // black clouds race over it, and forked lightning splits them
    line: '#1a1250',
    color: `float n1=ns(u*vec2(4.,6.)+vec2(t*.9,0.)),cl=n1*.65+ns(u*vec2(10.,13.)+vec2(t*1.7,3.))*.35;
      vec3 o=mix(#100c2c,#2d2870,smoothstep(.35,.42,cl));o=mix(o,#5650a8,cut((.6-cl)*.08));o=inked(o,(cl-.6)*.08,.006);shine=.2;relief=.03*cl;
      float beat=floor(t*6.),x=u.x+h1(vec2(beat,2.))*.07,jag=.15*(ns(vec2(x*9.,beat*3.1))-.5)+.06*(ns(vec2(x*31.,beat*7.7))-.5),y=(u.y+jag)*3.,row=floor(y),on=step(.42,h1(vec2(row,beat)));
      float d=abs(fract(y)-.5)/3.,fx=fract(x*2.6+h1(vec2(row,4.))),y2=fract(y)-.5-(fx-.3)*.95,br=max(abs(y2)/4.1,max(.3-fx,fx-.75)*.3);
      float w=mix(.0025,.011,on),b=min(d-w,br-w*.55);
      o=mix(o,#6a4cff,(1.-smoothstep(0.,.05,b))*on*.85);o=mix(o,mix(#5a58c8,#7fd8ff,on),cut(b-.007));o=mix(o,mix(#8fa8ff,#ffffff,on),cut(b));
      float flash=step(.86,h1(vec2(beat,9.)))*(1.-fract(t*6.));o=mix(o,#c8d0ff,flash*smoothstep(.4,.7,n1)*.7);
      return vec4(o,max(cut(b-.007)*(.5+.5*on),flash*.5));`,
    move: `p+=n*w*.016*sin(p.z*14.+t*2.)*sin(p.y*17.-t*1.6);`,
    metal: `mix(#2d2870,mix(#7fd8ff,#ffffff,step(.6,h1(vec2(floor(t*11.),2.)))),step(.74,fract(p.z*2.3+3.*h1(vec2(floor(t*6.),floor(p.y*20.)))*.1)))`,
    gear: ['h_horns', 'h_storm', 'h_storm', 'h_bolt', 'h_bolt', 'h_bolt', 'h_orb', 'h_orb'],
    at(o, i, t, b) {
      // the crest with its wings that beat, two clouds that circle, bolts that hit the gun out of them
      if (!i) {
        b.sit(o, 0.2, 0, 0.015 + 0.02 * Math.sin(t * 3));
        o.scale.set(1.2 + 0.18 * Math.sin(t * 3), 1.2, 1.2);
        return;
      }
      if (i < 3) {
        const a = t * 0.8 + i * Math.PI;
        o.position.set(
          Math.cos(a) * (b.r + 0.2),
          b.c + b.r + 0.3 + 0.04 * Math.sin(t * 2.3 + i),
          b.m + Math.sin(a) * b.L * 0.36,
        );
        o.rotation.set(0, 1.57, 0);
        o.scale.setScalar(1.15 + 0.1 * Math.sin(t * 7 + i));
        return;
      }
      if (i < 6) {
        const s = i - 3,
          k = (t * 1.1 + s / 3) % 1,
          n = Math.floor(t * 1.1 + s / 3) + s * 5,
          a = Math.sin(n * 6.1) * 2.2;
        o.position.set(
          Math.sin(a) * (b.r + 0.13),
          b.c + Math.cos(a) * (b.r + 0.13),
          b.z0 + b.L * (0.1 + 0.7 * (Math.sin(n * 3.3) * 0.5 + 0.5)),
        );
        o.rotation.set(0, 1.57, -a);
        o.scale.setScalar(k < 0.1 || (k > 0.15 && k < 0.27) ? 1.15 : 0.001);
        return;
      }
      const a = t * 3.4 + i * Math.PI;
      orbit(o, a, b.r + 0.19, b, i == 6 ? b.z1 - 0.1 : b.z0 + b.L * 0.3);
      o.rotation.set(t * 5, t * 7, 0);
    },
    view: [0.35, 0.15, 0.55],
    // a war horn on a mountain: hoooOOORN, and the sky answers KRAKA-doom
    loud: [1.1, 0.9],
    sound({ take }, q, n) {
      const horn = (p, t, d, v, f) => {
        for (const k of [1, 1.5, 2.01]) {
          p.tone('sawtooth', f * k * 0.88, f * k, d, (v / k) * 0.6, {
            dl: t,
            sw: d * 0.35,
            a: 0.04,
            stay: 0.8,
            lp: 1500,
          });
        }
      };
      const krak = (p, t, v) => {
        p.noise('highpass', 2600, 1400, 0.03, v, { dl: t, a: 0.001 });
        p.noise('bandpass', 1700, 500, 0.09, v * 0.8, { dl: t + 0.035, grain: 1100 });
      };
      if (q) {
        return n % 4 == 0
          ? take(
              '*warhorn krak',
              0.22,
              (p) => {
                krak(p, 0, 1);
                p.drop(60, 0.7, 0.14, { dl: 0.02 });
              },
              1,
              { wild: 0.12 },
            )
          : take(
              '*warhorn zap',
              0.09,
              (p) => {
                p.noise('bandpass', 3800, 2400, 0.05, 1, { grain: 700 });
                p.tone('sawtooth', 190, 90, 0.06, 0.4, { lp: 2200 });
              },
              0.65,
              { takes: 5, wild: 0.18 },
            );
      }
      take('*warhorn', 1, (p) => {
        horn(p, 0, 0.36, 0.9, 147);
        krak(p, 0.4, 1);
        p.drop(48, 1.3, 0.32, { dl: 0.42, dirt: 3 });
        p.noise('lowpass', 320, 80, 0.45, 1, { dl: 0.5, a: 0.05, flut: [9, 0.7] });
        p.room('hall', 0.25);
      });
    },
    hit({ take }) {
      take(
        '*warhorn hit',
        0.09,
        (p) => {
          p.noise('highpass', 3000, 1800, 0.02, 1, { a: 0.001 });
          p.noise('bandpass', 2000, 900, 0.06, 0.7, { grain: 800 });
        },
        0.8,
        { wild: 0.15 },
      );
    },
  },
  {
    name: 'Kong',
    tier: 7,
    // black glass rock with the marks of very big knuckles in it, still molten. The ape on top wakes when you fire
    color: `float hot=clamp(heat,0.,1.);
      if(base.r>.9&&base.g>.9&&base.b<.02)return vec4(mix(#b0400c,mix(#ffd21f,#ffffff,.5*ms(t*17.)),.25+.75*hot),1.);
      if(base.r>.9&&base.g<.02&&base.b<.02)return vec4(mix(#3a0610,mix(#ff5a14,#ffd23a,ms(t*13.+p.z*40.)),hot),.4+.6*hot);
      vec2 s=u*vec2(7.,6.);s.x+=ns(s*.7)*.8;float sh=ns(s),vein=abs(ns(u*5.+vec2(0.,t*.12))-.5)-.022-.012*hot;
      vec3 o=mix(#0d0913,#2b1f3a,step(.5,sh));o=mix(o,#6a5590,cut((abs(sh-.7)-.014)*.1));shine=.9;relief=.022*sh;
      o=mix(o,#ff3a0a,cut(vein*.2));o=mix(o,#ffb02e,cut((vein+.012)*.2));float lit=cut(vein*.2);
      vec2 g=vec2(u.x*2.4,u.y*2.9);g.x+=mod(floor(g.y),2.)*.5;vec2 c=floor(g),m=(fract(g)-.5)/vec2(2.4,2.9);m=rot((h1(c)-.5)*1.1)*m;
      vec2 k=vec2(abs(abs(m.x)-.062)-.031,m.y-.035+m.x*m.x*2.4);
      float d=min(box(k,vec2(.026,.037),.024),box(m-vec2(-.012,-.052+m.x*m.x),vec2(.095,.03),.028));
      float pu=ms(t*2.6-h1(c)*6.),heatp=clamp(pu*.65+hot*.7,0.,1.);
      o=mix(o,#c81e08,(1.-smoothstep(0.,.028,d))*(.35+.65*heatp));o=mix(o,mix(#ff4a0a,#ffd23a,heatp),cut(d));o=mix(o,#fff3a8,cut(d+.014)*heatp);o=inked(o,d,.009);
      if(d<0.)relief=-.022;lit=max(lit,cut(d)*(.5+.5*heatp));
      vec2 w=vec2(u.x*15.,u.y*12.-t*3.);w.x+=.35*sin(w.y*1.3);vec2 id=floor(w);float em=step(.88,h1(id))*cut((length(fract(w)-.5)-.17)/14.);o=mix(o,#ffd25a,em);
      return vec4(o,max(lit,em)*.92);`,
    move: `p+=n*w*.011*sin(t*3.+p.z*5.);`,
    metal: `mix(#15101f,mix(#ff4a0a,#ffd23a,ms(p.z*9.-t*4.)),step(.68,fract(p.z*1.8-t*.5)))`,
    gear: ['h_ape', 'h_jaw', 'h_fist', 'h_fist', 'h_ember', 'h_ember', 'h_ember', 'h_ember'],
    at(o, i, t, b) {
      if (i < 2) {
        // the head looks back over your shoulder, and roars every few seconds
        const k = (t * 0.4) % 1,
          roar = k < 0.3 ? Math.sin((k / 0.3) * Math.PI) : 0,
          yaw = 2.05 + 0.25 * Math.sin(t * 0.9),
          s = 1.85 + 0.2 * roar;
        b.sit(o, 0.52, 0.3, 0.11 + 0.015 * Math.sin(t * 2.2));
        o.rotation.set(-0.22 * roar, yaw, 0.05 * roar * Math.sin(t * 45));
        o.scale.setScalar(s);
        if (i) {
          o.position.x += Math.sin(yaw) * 0.025 * s;
          o.position.z += Math.cos(yaw) * 0.025 * s;
          o.position.y -= 0.045 * s;
          o.rotateX(0.07 + 0.55 * roar + 0.06 * Math.sin(t * 5));
        }
        return;
      }
      if (i < 4) {
        // two fists of rock take turns to pound
        const s = i == 2 ? 1 : -1,
          k = (t * 0.9 + i * 0.5) % 1,
          up = k < 0.72 ? Math.sin(((k / 0.72) * Math.PI) / 2) : 1 - ((k - 0.72) / 0.1) ** 2,
          h = Math.max(0, up);
        o.position.set(s * (b.r + 0.17 + 0.08 * h), b.c - 0.04 + 0.24 * h, b.z0 + b.L * 0.58);
        o.rotation.set(0.5 - 0.9 * h, 0, -s * (0.4 + 0.4 * h));
        o.scale.setScalar(1.15);
        return;
      }
      const k = turn(t, 0.6, i, 4),
        a = i * 2.3 + t * 0.8;
      o.position.set(
        Math.cos(a) * (b.r + 0.1 + 0.12 * k),
        b.c - b.r * 0.5 + k * (b.r * 2 + 0.45),
        b.z0 + b.L * (0.1 + 0.2 * (i - 4)),
      );
      o.rotation.set(t * 4 + i, t * 3, 0);
      o.scale.setScalar(fade(k, 4) * 1.1);
    },
    view: [0.3, 0.18, 0.52],
    // doom doom doom on the chest, and then HOO-RAAAH
    loud: [1.6, 1.2],
    sound({ take, semi }, q, n) {
      const chest = (p, t, v, f) => {
        p.struck('skin', f, v, { dl: t, d: 0.6, hard: 0.7 });
        p.struck('flesh', f * 2.1, v * 0.6, { dl: t });
        p.drop(f * 0.6, v * 0.6, 0.09, { dl: t });
      };
      if (q) {
        if (n % 16 == 15) {
          return take('*kong hoo', 0.24, (p) => p.say('ou', [180, 300, 240], 0.2, 1, { size: 0.65, rough: 0.6 }), 1);
        } else if (n % 4 == 3) {
          return 0;
        } else {
          return take('*kong q', 0.13, (p) => chest(p, 0, 1, 92), n % 4 ? 0.75 : 1, {
            rate: semi([0, 5, 3][n % 4]),
            wild: 0.04,
          });
        }
      }
      take('*kong', 1, (p) => {
        chest(p, 0, 1, 88);
        chest(p, 0.11, 0.9, 108);
        chest(p, 0.22, 1, 82);
        p.say('uaaa', [150, 330, 290, 110], 0.58, 1.3, { dl: 0.36, size: 0.62, rough: 1, breath: 0.3 });
        p.noise('bandpass', 700, 300, 0.45, 0.4, { dl: 0.42, grain: 1600 });
        p.drive(1.6);
      });
    },
    hit({ take }) {
      take(
        '*kong hit',
        0.11,
        (p) => {
          p.struck('skin', 130, 1, { d: 0.3 });
          p.struck('stone', 420, 0.5, { d: 0.2 });
        },
        1,
        { wild: 0.08 },
      );
    },
  },
];
