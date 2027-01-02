// Set I: skins 57 to 63. Six that change during a match, and the gold one that weapon mastery gives (i.gold.js).
// README.md says how to make one. The gear is modelled in tools/gear_i.js.
// A live one has  idle: the four numbers in uL until somebody holds it (pictures), and  live(v, s, dt): writes them from
// s = { life: splats in this life, hp 0..1, fire, reload 0..1 or -1, count: splats with this weapon, cheer: seconds since a splat, won }.
// The gear reads them as b.v. Nobody sends any of it, every screen works it out (i.live.js)
const TAU = Math.PI * 2;
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
const near = (a, b, k) => a + (b - a) * Math.min(1, k);
const hide = (o) => o.scale.setScalar(0.001);
const size = (o, s) => o.scale.setScalar(Math.max(0.001, s));
const L = 'uniform vec4 uL;';
// one lit bar after the other makes a digit, p is -.5..5 wide and -1..1 high
const DIGITS = `${L}
float seg7(vec2 p,float n){int d=int(mod(n,10.));int m=d==0?63:d==1?6:d==2?91:d==3?79:d==4?102:d==5?109:d==6?125:d==7?7:d==8?127:111;float r=9.;
 for(int i=0;i<7;i++){if((m&(1<<i))==0)continue;vec2 c=i==0?vec2(0.,.72):i==1?vec2(.3,.36):i==2?vec2(.3,-.36):i==3?vec2(0.,-.72):i==4?vec2(-.3,-.36):i==5?vec2(-.3,.36):vec2(0.);
  r=min(r,box(p-c,i==0||i==3||i==6?vec2(.36,.13):vec2(.13,.4),.09));}
 return r;}`;

export default [
  {
    name: 'Molten',
    need: 1060,
    rank: 45,
    // cold rock. Every splat of this life opens its cracks a little more, until the whole thing is white hot
    help: L,
    idle: [0.7, 0, 0, 0],
    live(v, s, dt) {
      v.x = near(v.x, Math.min(1, s.life / 7), dt * 3);
    },
    color: `float hot=uL.x;vec4 c=vor(u*4.2,0.);float e=c.y;vec3 o=mix(#34303f,#5a5266,h1(c.zw))*(.82+.36*ns(u*15.));
      relief=.03*smoothstep(0.,.15,e);shine=.2;o=mix(o,#c8300c,smoothstep(.55,1.,hot)*(.45+.4*ns(u*5.+vec2(0.,t*.6))));
      float w=.035+.12*hot+.018*sin(t*3.+c.z*7.)*hot;vec3 lava=mix(#231a28,mix(#b81f0c,mix(#ff6a0a,#ffd23a,ns(u*6.+vec2(t*.2,t*.5))),smoothstep(.2,.8,hot)),smoothstep(0.,.2,hot));
      float k=cut(e-w);o=inked(o,e-w,.022);o=mix(o,lava,k);o=mix(o,#fff4b0,cut(e-w*.35)*smoothstep(.65,1.,hot));if(k>.5)relief=0.;
      return vec4(o,max(k*min(1.,hot*2.2),smoothstep(.6,1.,hot)*.35)+.06);`,
    metal: `mix(base*.55,mix(#ff4a0a,#ffd23a,ms(p.z*9.-t*3.)),smoothstep(.2,1.,uL.x))`,
    gear: ['i_ember', 'i_ember', 'i_ember', 'i_ember', 'i_ember'],
    at(o, i, t, b) {
      // cold: nothing. The hotter, the more of them fly up
      const hot = b.v?.x ?? 0.7,
        k = turn(t, 0.5 + hot * 0.5, i, 5);
      if (hot * 6 < i + 0.5) {
        return hide(o);
      }
      b.sit(o, 0.15 + 0.17 * i, Math.sin(i * 2.4) * 1.1, 0.02 + k * 0.35);
      o.position.x += Math.sin(t * 3 + i * 2) * 0.05;
      o.rotation.set(t * 3 + i, t * 2, 0);
      size(o, Math.sin(k * Math.PI) * (0.5 + hot * 0.7));
    },
    view: [0, 0, 0.65],
    // a crackle and a deep gulp of lava
    loud: [0.8, 0.8],
    sound({ take }, q, n) {
      const blub = (p, t, f, v) => {
        p.tone('sine', f, f * 2.6, 0.07, v, { dl: t, a: 0.03, stay: 0.6 });
        p.noise('bandpass', 900, 300, 0.05, v * 0.6, { dl: t, grain: 900 });
      };
      if (q) {
        return n % 3 ? 0 : take('*molten q', 0.14, (p) => blub(p, 0, [90, 130, 110][(n / 3) % 3], 1), 0.8);
      }
      take('*molten', 0.6, (p) => {
        blub(p, 0, 75, 1);
        blub(p, 0.14, 110, 0.8);
        p.noise('highpass', 2200, 3800, 0.35, 0.5, { dl: 0.12, grain: 260 });
      });
    },
    hit({ take }) {
      take('*molten hit', 0.1, (p) => p.noise('highpass', 2800, 5200, 0.08, 1, { grain: 1200 }), 0.8);
    },
  },
  {
    name: 'Trophy case',
    need: 5200,
    rank: 72,
    // red velvet, gold corners and a counter that really counts: splats with this weapon
    help: DIGITS,
    idle: [100, 0, 0, 0],
    live(v, s) {
      v.x = Math.min(9999, s.count);
      v.y = Math.max(0, 1 - s.cheer * 1.4);
    },
    color: `vec3 o=mix(#8a1230,#c11f45,smoothstep(0.,.8,hi))*(.9+.2*ns(u*26.));shine=.15;
      float q1=abs(fract(u.x*3.3+u.y*3.3)-.5),q2=abs(fract(u.x*3.3-u.y*3.3)-.5);o=mix(o,#6d0c26,cut((min(q1,q2)-.04)/6.));
      float rail=min(hi-.14,.86-hi);o=mix(o,#ffc21f,cut(rail));o=inked(o,rail,.014);if(rail<0.){shine=1.;relief=.018;}
      float z=(fract(p.z*1.5+.25)-.5)/1.5*(p.x>0.?-1.:1.),y=(hi-.5)*.4;float d=box(vec2(z,y),vec2(.25,.096),.028);
      if(d<.03){o=mix(o,#ffc21f,cut(d));o=inked(o,d,.012);float in_=box(vec2(z,y),vec2(.224,.072),.016);o=mix(o,#1c1230,cut(in_));relief=.02*(1.-smoothstep(-.01,.03,d));shine=.9;
        if(in_<0.){float x=z/.108+2.,k=clamp(floor(x),0.,3.);vec2 m=vec2((fract(x)-.5)*.108/.066,y/.058);
          float n=floor((uL.x+.5)/pow(10.,3.-k)),g=seg7(m,n);o=mix(#241a3a,mix(#fff6e0,#ffe23a,uL.y),cut(g*.06));o=mix(o,#1c1230,cut((abs(fract(x)-.5)-.47)*.108));shine=0.;relief=0.;return vec4(o,.9);}
        o=mix(o,#fff3b0,cut(length(vec2(abs(z)-.238,abs(y)-.084))-.009));}
      o=mix(o,#ffffff,cut(abs(fract(u.x*.7+u.y*.4-t*.3)-.5)-.015)*.6);
      return vec4(o,.14+uL.y*.25);`,
    metal: `mix(base*#ffd56a*1.35,#fff0a0,step(.9,fract(p.z*1.4-t*.5)))`,
    gear: ['i_cup', 'i_star', 'i_star', 'i_star'],
    at(o, i, t, b) {
      const flash = b.v?.y ?? 0;
      // the cup hops and spins for every new one
      if (!i) {
        b.sit(o, 0.68, 0, -0.01 + 0.13 * Math.sin(flash * Math.PI));
        o.rotation.set(0, 1.57 + flash * TAU + 0.25 * Math.sin(t * 1.4), 0);
        size(o, 2.2 + flash * 0.45);
        return;
      }
      const k = turn(t, 0.7, i, 3);
      b.sit(o, 0.2 + 0.27 * (i - 1), [0.9, -0.6, 1.4][i - 1], 0.05);
      o.rotation.set(0, 1.57, t);
      size(o, Math.sin(k * Math.PI) ** 4 * (0.6 + flash));
    },
    view: [0, 0, 0.65],
    // a till: ka-ching
    loud: [0.8, 0.8],
    sound({ take }, q, n) {
      const ding = (p, t, f, v) => {
        p.tone('sine', f, f, 0.18, v, { dl: t });
        p.tone('sine', f * 2.76, f * 2.76, 0.08, v * 0.4, { dl: t });
      };
      if (q) {
        return n % 4 ? 0 : take('*trophy q', 0.2, (p) => ding(p, 0, n % 8 ? 1568 : 1319, 1), 0.7);
      }
      take('*trophy', 0.55, (p) => {
        p.struck('tin', 420, 0.8, { d: 0.5 });
        ding(p, 0.09, 1319, 0.8);
        ding(p, 0.18, 1976, 1);
      });
    },
    hit({ take }) {
      take('*trophy hit', 0.15, (p) => p.tone('sine', 2093, 2093, 0.12, 1), 0.5);
    },
  },
  {
    name: 'Mood ring',
    need: 520,
    rank: 34,
    // one big stone that shows how its holder is doing: green and calm, blue, orange, red with a racing pulse
    help: L,
    idle: [0.85, 1, 0, 0],
    live(v, s, dt) {
      v.x = near(v.x, s.hp, dt * 4);
      v.y = (v.y + dt * (2 + (1 - v.x) * 9)) % TAU;
    },
    color: `float m=uL.x;vec3 a=m>.66?mix(#1fb4ff,#27d977,clamp((m-.66)*4.,0.,1.)):m>.33?mix(#ff8a1e,#1fb4ff,clamp((m-.33)*4.,0.,1.)):mix(#ff1440,#ff8a1e,clamp(m*3.6-.2,0.,1.));
      float s=ns(u*4.+vec2(t*.3,-t*.2)),s2=ns(u*6.5-vec2(t*.4,0.)+s*2.5),beat=pow(max(0.,sin(uL.y)),5.);
      vec3 o=mix(a*.35,a,smoothstep(.25,.55,s2));o=mix(o,mix(a,#ffffff,.65),cut((abs(s2-.72)-.035)*.2));o+=a*.4*beat;shine=1.;
      float e=(abs(fract(p.z*1.9)-.5)-.075)/1.9;o=mix(o,mix(#c7d0e6,#ffffff,step(.5,ns(vec2(u.x*2.,u.y*18.)))),cut(e));o=inked(o,e,.013);relief=.035*smoothstep(0.,.07,e)+(e<0.?.012:0.);
      return vec4(o,e<0.?.1:.35+.35*beat);`,
    metal: `mix(base*1.15,#dfe6f5,.4)`,
    gear: ['i_joy', 'i_meh', 'i_fear', 'i_joy'],
    at(o, i, t, b) {
      const hp = b.v?.x ?? 0.85;
      let mood;
      if (hp > 0.6) {
        mood = 0;
      } else if (hp > 0.3) {
        mood = 1;
      } else {
        mood = 2;
      }
      const k = Math.sin(b.v?.y ?? t);
      // one face on top that fits, and a small friend of it that only comes out when all is well
      if (i == 3) {
        if (hp < 0.9) {
          return hide(o);
        }
        b.sit(o, 0.66, 0.5, 0.05);
        o.rotation.set(0, 1.57, 0.2 * Math.sin(t * 3));
        return size(o, 0.55);
      }
      if (i != mood) {
        return hide(o);
      }
      b.sit(o, 0.3, 0.15, 0.07 + (mood ? 0 : 0.03 * Math.abs(Math.sin(t * 3))));
      o.rotation.set(0, 1.35, mood == 2 ? 0.16 * Math.sin(t * 26) : 0.1 * Math.sin(t * 2.2));
      size(o, 1.05 + Math.max(0, k) * 0.1);
    },
    view: [0, 0, 0.65],
    // a soft glass chime that wobbles
    loud: [0.75, 0.8],
    sound({ take, semi }, q, n) {
      const om = (p, f, d, v) => {
        p.tone('sine', f, f, d, v, { a: 0.02, vib: [6, 14] });
        p.tone('sine', f * 1.5, f * 1.5, d * 0.7, v * 0.5, { a: 0.03, vib: [6, 10] });
      };
      if (q) {
        return n % 4
          ? 0
          : take('*mood q', 0.25, (p) => om(p, 520, 0.22, 1), 0.8, { rate: semi([0, 3, 7, 5][(n >> 2) % 4]) });
      }
      take('*mood', 0.65, (p) => om(p, 440, 0.55, 1), 0.9, { rate: semi([0, 5, 3, 7][n % 4]), rv: 0.4 });
    },
    hit({ take }) {
      take('*mood hit', 0.12, (p) => p.tone('sine', 1174, 1245, 0.1, 1), 0.6);
    },
  },
  {
    name: 'Fish tank',
    need: 2800,
    rank: 62,
    // see through: water, sand, a plant and one fish. It minds its own business until you fire
    help: L,
    idle: [0, 0.9, 0, 0],
    live(v, s, dt) {
      v.x = s.fire ? Math.min(1, v.x + dt * 6) : Math.max(0, v.x - dt * 0.6);
      v.y = (v.y + dt * (1.3 + v.x * 8)) % (TAU * 10);
    },
    color: `float w=.018*sin(p.z*14.+t*3.)+.05*uL.x*sin(p.z*21.-uL.y*2.),e=hi-.74-w;vec3 o=mix(#1160c8,#3ed0f2,smoothstep(0.,.75,hi));shine=1.;see=.3;
      if(e>0.){o=#d4f6ff;see=.13;}
      vec2 g=vec2(u.x*6.,u.y*6.-t*(.5)),c=floor(g);float r=(length(fract(g)-.5)-.1-.12*h1(c+3.))/6.,on=step(.8-.35*uL.x,h1(c))*step(e,-.05);if(on>.5){o=mix(o,#eaffff,cut(abs(r)-.004));see=max(see,.75*cut(abs(r)-.004));}
      float surf=(abs(e)-.025)*.4;o=mix(o,#f4ffff,cut(surf));see=max(see,.95*cut(surf));
      float s=(abs(fract(u.x*1.3-u.y*.9)-.5)-.035)*.4;o=mix(o,#ffffff,cut(s));see=max(see,.55*cut(s));
      float sand=hi-.17-.05*ns(vec2(u.x*14.,u.y*14.));if(sand<0.){o=mix(#f2cd7a,#d99a4a,step(.6,ns(u*34.)));see=.95;shine=0.;}o=inked(o,sand*.4,.009);if(abs(sand)<.02)see=.95;
      float lid=min(hi-.055,.93-hi);if(lid<0.){o=#2c2450;see=1.;shine=.5;}o=inked(o,lid*.4,.008);
      float edge=smoothstep(.62,.8,rim);o=mix(o,#1a4f9a,edge*.7);see=max(see,edge*.7);
      return vec4(o,.55);`,
    metal: `mix(base,#3a3266,.55)`,
    gear: ['i_fish', 'i_weed', 'i_bubble', 'i_bubble', 'i_bubble', 'i_bubble'],
    under: [0, 1],
    at(o, i, t, b) {
      const panic = b.v?.x ?? 0,
        a = b.v?.y ?? t,
        s = Math.min(2.3, b.r / 0.17);
      if (!i) {
        // strolls up and down. In a panic it races, shakes and loops
        const dart = panic * Math.sin(a * 2.3);
        o.position.set(
          Math.sin(a * 3.1) * 0.03 * panic,
          b.c + Math.sin(a * 2) * b.r * (0.12 + 0.25 * panic),
          b.m + Math.sin(a) * b.L * 0.27,
        );
        o.rotation.set(dart * 0.8, Math.cos(a) >= 0 ? 0 : Math.PI, Math.sin(a * 7) * (0.08 + 0.3 * panic));
        o.rotateY(Math.sin(a * 9) * 0.22);
        o.scale.set(s, s, s * (1 + 0.15 * panic * Math.sin(a * 11)));
        return;
      }
      if (i == 1) {
        o.position.set(0, b.c - b.r * 0.75, b.z0 + b.L * 0.3);
        o.rotation.set(0.12 * Math.sin(t * 1.7), 0, 0.15 * Math.sin(t * 2.3));
        return size(o, s * 0.9);
      }
      // bubbles leave through the lid, many of them when it is scared
      const k = turn(t, 0.45 + panic * 0.9, i, 4);
      if (panic < 0.15 && i > 2) {
        return hide(o);
      }
      b.sit(o, 0.35 + 0.13 * (i - 2), 0.1 * Math.sin(i * 5), 0.01 + k * 0.4);
      o.position.x += Math.sin(t * 4 + i * 3) * 0.03;
      size(o, (0.35 + k * 0.7) * (k > 0.9 ? (1 - k) * 10 : 1));
    },
    view: [0, 0, 0.75],
    // blub blub, and a squeak when it gets too much
    loud: [0.76, 0.65],
    sound({ take, semi }, q, n) {
      const blub = (p, f, t, v) => p.tone('sine', f, f * 2.4, 0.05, v, { dl: t, a: 0.012, stay: 0.35 });
      if (q) {
        return n % 3
          ? 0
          : take(
              '*tank q',
              0.16,
              (p) => {
                blub(p, 300, 0, 1);
                blub(p, 430, 0.06, 0.7);
              },
              0.9,
              { rate: semi([0, 5, 2, 7][((n / 3) | 0) % 4]), wild: 0.08 },
            );
      }
      take('*tank', 0.55, (p) => {
        blub(p, 210, 0, 1);
        blub(p, 330, 0.08, 0.9);
        blub(p, 260, 0.17, 0.8);
        p.tone('triangle', 900, 1900, 0.12, 0.35, { dl: 0.27, a: 0.02 });
        p.room('tube', 0.5);
      });
    },
    hit({ take }) {
      take('*tank hit', 0.08, (p) => p.tone('sine', 480, 1300, 0.06, 1), 0.6);
    },
  },
  {
    name: 'Haunted',
    need: 9100,
    rank: 80,
    // old boards and cobwebs. Splat somebody and whoever lives in there climbs out to wave about it
    help: L,
    idle: [1, 0, 0, 0],
    live(v, s, dt) {
      v.x = s.won || s.cheer < 2.4 ? Math.min(1, v.x + dt * 2.8) : Math.max(0, v.x - dt * 1.8);
    },
    color: `float y=u.y*7.,r=floor(y),f=fract(y),x=u.x*2.3+h1(vec2(r,2.));vec3 o=mix(#3b3160,#574a7c,h1(vec2(r,floor(x))))*(.85+.3*step(.55,ns(vec2(u.x*6.,u.y*60.))));shine=.1;
      float gap=(.46-abs(f-.5))/7.,ed=(.5-abs(fract(x)-.5))/2.3-.004,d=min(gap,ed);relief=.018*smoothstep(0.,.025,d);
      float glow=.25+.75*uL.x;o=mix(o,mix(#140c28,#6dffb8,glow*(.6+.4*sin(t*4.+r*3.))),cut(d));
      o=mix(o,#b9b4d8,cut(length(vec2((fract(x)-.1)/2.3,(f-.5)/7.))-.012));
      vec2 w=vec2(fract(u.x*1.1+.15)-.5,(hi-1.02)*.9);float R=length(w),A=atan(w.y,w.x);float web=min(abs(fract(A*2.6)-.5)*R*.38,abs(fract(R*13.-.12*abs(sin(A*8.2)))-.5)/13.);
      if(R<.42&&hi>.35)o=mix(o,#d8d4f4,cut(web-.0035)*.85);
      vec2 g=vec2(fract(u.x*1.7+.6)-.5,0.)/1.7;float eh=(hi-.34)*.36,eye=length(vec2(abs(g.x)-.045,eh*(1.+step(.9,fract(t*.31))*5.)))-.024;
      o=mix(o,#140c28,cut(eye-.014));o=mix(o,#e8ff6a,cut(eye));o=mix(o,#140c28,cut(length(vec2(abs(g.x)-.045-.006*sin(t),eh))-.008));
      return vec4(o,.07+cut(d)*glow*.8+cut(eye)*.8);`,
    metal: `mix(base*.75,#6dffb8,step(.85,fract(p.z*1.3-t*.4))*(.3+uL.x))`,
    gear: ['i_tomb', 'i_ghost', 'i_hand', 'i_hand', 'i_bubble', 'i_bubble'],
    at(o, i, t, b) {
      const k = b.v?.x ?? 0,
        up = k * k * (3 - 2 * k),
        jump = up + Math.sin(k * Math.PI) * 0.35;
      if (!i) {
        b.sit(o, 0.1, 0, -0.005);
        o.rotation.set(0, 1.35, 0.04 * Math.sin(t * 2) + Math.sin(t * 30) * 0.12 * Math.sin(k * Math.PI));
        return;
      }
      if (i > 3) {
        const q = turn(t, 0.35, i, 2);
        b.sit(o, i == 4 ? 0.25 : 0.7, i == 4 ? 0.8 : -0.7, 0.03 + q * 0.25);
        return size(o, Math.sin(q * Math.PI) * 0.45 * (1 - up));
      }
      if (k < 0.02) {
        return hide(o);
      }
      const y = -0.14 + 0.42 * jump + 0.025 * Math.sin(t * 4) * up,
        grow = Math.min(1, k * 2.2) * 1.15;
      b.sit(o, 0.42, 0, y);
      if (i == 1) {
        o.rotation.set(0, 1.25 + 0.2 * Math.sin(t * 1.7), 0.08 * Math.sin(t * 3));
        return size(o, grow);
      }
      // one hand waves hard, the other holds on
      const s = i == 2 ? 1 : -1;
      o.position.z += s * 0.085 * grow;
      o.position.y -= 0.01;
      o.rotation.set(s > 0 ? 0.55 + 0.65 * Math.sin(t * 11) * up : -1.15, 0, 0);
      size(o, grow * 0.95);
    },
    view: [0, 0, 0.65],
    // a door that creaks, and a small wooo
    loud: [0.75, 0.7],
    sound({ take }, q, n) {
      const woo = (p, f, d, v) => {
        p.tone('sine', f, f * 1.6, d * 0.5, v, { a: d * 0.2, stay: 0.8, vib: [9, 22] });
        p.tone('sine', f * 1.6, f * 0.9, d * 0.5, v, { dl: d * 0.45, stay: 0.4, vib: [9, 22] });
      };
      if (q) {
        return n % 4 ? 0 : take('*haunt q', 0.3, (p) => woo(p, n % 8 ? 390 : 520, 0.28, 1), 0.7, { rv: 0.4 });
      }
      take(
        '*haunt',
        0.8,
        (p) => {
          for (let i = 0; i < 9; i++) {
            p.struck('wood', 520 + i * 45, 0.4, { dl: i * 0.022, d: 0.06 });
          }
          woo(p, 330, 0.55, 1);
        },
        1,
        { rv: 0.6 },
      );
    },
    hit({ take }) {
      take('*haunt hit', 0.12, (p) => p.tone('sine', 640, 980, 0.1, 1, { vib: [20, 40] }), 0.5, { rv: 0.5 });
    },
  },
  {
    name: 'Blueprint',
    need: 1580,
    rank: 52,
    // drawing paper. Every reload wipes it, and so do a few quiet seconds: the plan draws itself again line by line
    help: L,
    idle: [1, 0, 0, 0],
    live(v, s, dt) {
      v.y = v.x < 1 || s.reload >= 0 ? 0 : v.y + dt;
      if (v.y > 3) {
        v.x = v.y = 0;
      }
      v.x = s.reload >= 0 ? s.reload : Math.min(1, v.x + dt * 0.7);
    },
    color: `vec3 o=mix(#1c52c8,#163f9e,ns(u*3.5)*.7);shine=.05;
      vec2 f=abs(fract(u*13.)-.5);o=mix(o,#5f8cea,cut((.5-max(f.x,f.y))/13.-.002)*.7);
      vec2 c=floor(u*4.2),m=(fract(u*4.2)-.5);float h=h1(c+3.),k=clamp(uL.x*2.2-h*1.2,0.,1.),a=fract(atan(m.y,m.x)/6.2832+h),r=length(m),d;
      if(h<.3)d=min(abs(r-.34),max(abs(r-.13),-1.));
      else if(h<.55)d=abs(box(m,vec2(.33,.26),.02));
      else if(h<.78)d=abs(r-.27-.05*step(.5,fract(a*9.)));
      else d=min(seg(m,vec2(-.36,-.3),vec2(.36,.3)),min(seg(m,vec2(-.36,-.3),vec2(.36,-.3)),seg(m,vec2(.36,-.3),vec2(.36,.3))));
      float drawn=step(a,k)*step(.001,k),line=cut((d-.024)/4.2)*drawn,pen=cut((abs(a-k)-.035)*.3)*step(k,.99)*step(.01,k)*cut((d-.06)/4.2);
      o=mix(o,#f4f8ff,line);o=mix(o,#ffe23a,pen);
      float mid=step(fract(p.z*.9+.5),uL.x*1.01),l=min(abs(hi-.17),abs(hi-.86));float dash=step(.3,fract(p.z*14.-t*.5));o=mix(o,#f4f8ff,cut((l-.012)*.3)*mid);
      float cl=(abs(hi-.52)-.006)*.3;o=mix(o,#a8c4ff,cut(cl)*dash*mid);
      float tick=step(abs(hi-.17),.05)*cut((abs(fract(p.z*6.)-.5)-.04)/6.)*mid;o=mix(o,#f4f8ff,tick);
      return vec4(o,.35+max(line,pen)*.4);`,
    metal: `mix(mix(#1c52c8,base,.25),#f4f8ff,step(.88,fract(p.z*3.))*step(fract(p.z*.9+.5),uL.x*1.01))`,
    gear: ['i_pencil', 'i_ruler', 'i_star'],
    at(o, i, t, b) {
      const k = b.v?.x ?? 1,
        busy = k < 0.995;
      // the pencil scribbles its way to the front, then rests
      if (!i) {
        b.sit(
          o,
          busy ? 0.1 + 0.8 * k : 0.18,
          busy ? 0.55 + 0.35 * Math.sin(t * 23) : 0.3,
          busy ? 0.01 : 0.09 + 0.02 * Math.sin(t * 2),
        );
        if (busy) {
          o.rotateZ(0.25 * Math.sin(t * 31));
          o.rotateX(-0.4);
        } else {
          o.rotation.set(0, 0, 1.25 + 0.1 * Math.sin(t * 1.5));
        }
        return;
      }
      if (i == 1) {
        b.sit(o, 0.52, -1.5, 0.07 + 0.015 * Math.sin(t * 2.3));
        o.rotation.set(0.1 * Math.sin(t * 1.3), 0, 0);
        return;
      }
      // done
      if (busy) {
        return hide(o);
      }
      const q = turn(t, 0.5, 0, 1);
      b.sit(o, 0.75, 0.35, 0.08);
      o.rotation.set(0, 1.57, t * 2);
      size(o, Math.sin(q * Math.PI) ** 6 * 0.8);
    },
    view: [0, 0, 0.65],
    // a pencil on paper: skrt skrt, tick
    loud: [0.8, 0.8],
    sound({ take }, q, n) {
      const skrt = (p, t, d, v) => p.noise('bandpass', 2400, 4200, d, v, { dl: t, grain: 700, a: 0.01, q: 2 });
      if (q) {
        return n % 2 ? 0 : take('*plan q', 0.1, (p) => skrt(p, 0, 0.07, 1), 0.7, { takes: 5, wild: 0.12 });
      }
      take('*plan', 0.5, (p) => {
        skrt(p, 0, 0.12, 1);
        skrt(p, 0.16, 0.09, 0.8);
        p.struck('wood', 1400, 0.9, { dl: 0.32, d: 0.08 });
      });
    },
    hit({ take }) {
      take('*plan hit', 0.06, (p) => p.struck('wood', 1900, 1, { d: 0.05 }), 0.7);
    },
  },
  {
    name: 'Gold finish',
    mastery: true,
    // only on the one weapon that has a thousand splats: polished gold, an engraved band with a laurel, and it glitters
    color: `vec3 o=mix(#b9780a,#ffc91f,smoothstep(.05,.5,hi+.15*no.y));o=mix(o,#ffe884,smoothstep(.72,.95,hi+.12*no.y));shine=1.;
      float w=abs(fract(u.x*.75+u.y*.55-t*.3)-.5);o=mix(o,#fffbe0,cut((w-.045)*.3));o=mix(o,#fffbe0,cut((abs(w-.085)-.008)*.3));
      float e=(abs(hi-.47)-.13)*.36;if(e<.02){o=mix(o,#a86c00,cut(e));float x=fract(u.x*7.)-.5,y=(hi-.47)*.36,s=y>0.?1.:-1.;
        float leaf=length(vec2((x/7.+abs(y)*.5-.016)*.8,(abs(y)-.019)*1.7-x*.02))-.022;o=mix(o,#ffe884,cut(leaf));o=inked(o,leaf,.006);o=mix(o,#fff3b0,cut(abs(y)-.004));}
      relief=.02*smoothstep(-.006,.008,abs(e)-.004)-(e<0.?.012:0.);o=inked(o,e,.014);
      vec2 g=u*9.,c=floor(g),m=fract(g)-.5;float k=max(0.,sin(t*3.+h1(c)*40.)),st=(abs(m.x*m.y)*30.+length(m)*.8-.35*k)/9.;o=mix(o,#ffffff,cut(st)*step(.72,h1(c))*step(.3,k));
      return vec4(o,.16);`,
    metal: `mix(base*#ffd56a*1.5,#ffe884,step(.86,fract(p.z*1.5-t*.45)))`,
    gear: ['i_star', 'i_star', 'i_star'],
    at(o, i, t, b) {
      const k = turn(t, 0.6, i, 3),
        n = Math.floor(t * 0.6 + i / 3) * 3 + i;
      b.sit(o, 0.12 + 0.76 * (Math.sin(n * 7.7) * 0.5 + 0.5), Math.sin(n * 4.1) * 1.4, 0.03);
      o.rotation.set(0, 1.57, k * 2);
      size(o, Math.sin(k * Math.PI) ** 3 * 0.95);
    },
    view: [0, 0, 0.65],
    // a little fanfare
    loud: [0.85, 0.8],
    sound({ take, semi }, q, n) {
      const horn = (p, f, t, d, v) => {
        p.tone('sawtooth', f * 0.98, f, d, v * 0.4, { dl: t, a: 0.02, stay: 0.8, lp: 2600 });
        p.tone('triangle', f, f, d, v, { dl: t, a: 0.02, stay: 0.8 });
      };
      if (q) {
        return n % 4
          ? 0
          : take('*gold q', 0.2, (p) => horn(p, 784, 0, 0.16, 1), 0.7, { rate: semi([0, 4, 7, 12][(n >> 2) % 4]) });
      }
      take('*gold', 0.55, (p) => {
        horn(p, 523, 0, 0.09, 0.8);
        horn(p, 659, 0.09, 0.09, 0.9);
        horn(p, 784, 0.18, 0.28, 1);
      });
    },
    hit({ take }) {
      take('*gold hit', 0.12, (p) => p.tone('sine', 2637, 2637, 0.1, 1), 0.5);
    },
  },
];
