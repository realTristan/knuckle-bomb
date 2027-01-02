// Set R: skins 74 to 77, only for Zombies and Horror (src/trophies.ts). won is the goal that unlocks it, and nothing else does.
// README.md says how to make one. The gear is modelled in tools/gear_r.js
// uL of all four: x the trigger (smoothed), y a splat just now (1 falls to 0), z splats of this life, w a clock of its own
const { sin, cos, max, min, abs, floor, PI } = Math,
  TAU = PI * 2;
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
const size = (o, s) => o.scale.setScalar(max(0.001, s));
const near = (a, b, k) => a + (b - a) * min(1, k);
const L = 'uniform vec4 uL;';
const alive =
  (clock = (v) => 1 + v.x * 3) =>
  (v, s, dt) => {
    v.x = near(v.x, s.fire ? 1 : 0, dt * (s.fire ? 16 : 3));
    v.y = max(0, 1 - s.cheer * 0.7);
    v.z = near(v.z, min(8, s.life), dt * 5);
    v.w = (v.w + dt * clock(v) + 600) % 600;
  };
const IDLE = [0, 0, 0, 1.3],
  NONE = { x: 0, y: 0, z: 0, w: 1.3 };

export default [
  {
    name: 'Infected',
    won: 2,
    // the gun has caught it: sick green steel, and purple flesh with boils swelling out of it. The boils burst with a splat
    help: L,
    idle: IDLE,
    live: alive(),
    color: `vec2 w=u+.08*vec2(ns(u*7.),ns(u*7.+5.));vec4 c=vor(w*3.5,0.);float id=h1(c.zw),br=ms(t*2.4+id*9.);
      vec3 o=mix(#27382a,#4d6234,smoothstep(.35,.65,ns(u*8.)));shine=.5;relief=0.;
      float v=(abs(fract(u.y*2.6+.22*sin(u.x*9.)+.14*ns(u*14.))-.5))/2.6,beat=pow(ms(p.z*5.-t*4.),3.);
      float vd=v-.012-.014*beat;o=mix(o,mix(#6a1c7a,#b6ff2a,beat),cut(vd));o=inked(o,vd,.008);relief=.012*(1.-smoothstep(-.01,.01,vd));
      float gl=cut(vd+.012)*beat;
      if(h1(c.zw+3.)<.6+.05*uL.z){
        float d=(c.x-.5-.05*br-.06*uL.x)/3.5;float in_=cut(d),hump=sqrt(clamp(1.-c.x*c.x*3.2,0.,1.));
        o=inked(o,d,.02);
        vec3 f=mix(#561c68,#a83cbc,smoothstep(.1,.75,hump));f=mix(f,#d86ab8,smoothstep(.55,.62,ns(u*13.+id*7.))*.7);
        o=mix(o,f,in_);if(in_>.5){relief=.045*hump;shine=.85;gl=0.;}
        if(h1(c.zw+8.)<.65){float b=(c.x-.15-.04*br*step(.5,id))/3.5;
          if(uL.y>.15){float k=(1.-uL.y);o=mix(o,#3a0a3a,cut(b));o=inked(o,b,.012);float ring_=abs(c.x-.2-.35*k)/3.5-.008;o=mix(o,#c8ff2a,cut(ring_));gl=cut(ring_);if(c.x<.18)relief=.01;}
          else{o=inked(o,b-.006,.012);vec3 pus=mix(#7ccc14,#e6ff5a,smoothstep(.16,.02,c.x));o=mix(o,pus,cut(b));o=mix(o,#fbffd8,cut((c.x-.045)/3.5));if(b<0.){relief=.05+.02*(1.-c.x*6.);gl=.35*br;}}}}
      return vec4(o,.1+gl*.7);`,
    move: `p+=n*w*.014*sin(t*2.4+p.z*8.+p.y*6.);`,
    metal: `mix(#1e3022,mix(#8a2a9e,#b6ff2a,ms(p.z*8.-t*4.)),step(.72,fract(p.z*1.9+.06*sin(p.y*30.))))`,
    gear: ['r_isock', 'r_iball', 'r_ijaw', 'r_ijaw', 'r_ilump', 'r_ilump', 'r_ilump', 'r_ipus'],
    at(o, i, t, b) {
      const v = b.v || NONE;
      if (i < 2) {
        // the eye creeps along the side and never looks where you do
        const s = 1.85 + 0.25 * sin(PI * v.y);
        b.sit(o, 0.36 + 0.1 * sin(t * 0.43), 1.3 + 0.14 * sin(t * 0.71), 0.04);
        const yaw = 1.75;
        if (!i) {
          o.rotation.set(-0.15, yaw, 0, 'YXZ');
          return size(o, s);
        }
        const n = floor(t * 1.4),
          k = min(1, turn(t, 1.4, 0, 1) * 6),
          at = (m) => sin(m * 5.7) * 0.55,
          up = (m) => sin(m * 3.1) * 0.3;
        o.rotation.set(
          -0.15 - up(n - 1) - (up(n) - up(n - 1)) * k,
          yaw + (at(n - 1) + (at(n) - at(n - 1)) * k) * (1 - v.x),
          0,
          'YXZ',
        );
        return size(o, s);
      }
      if (i < 4 || i == 7) {
        const chat = v.x * abs(sin(t * 26)),
          gap = 0.05 + 0.012 * sin(t * 2.1) + 0.055 * chat + 0.05 * sin(PI * v.y);
        b.sit(o, 0.7, 1.75, 0.06);
        const y = o.position.y - 0.02;
        if (i == 7) {
          const k = turn(t, 0.8, 0, 1),
            fall = max(0, k - 0.5) * 2,
            g = min(1, k * 2) * (1.2 - fall * 0.4);
          o.position.y = y - gap - 0.05 - fall * fall * 0.55;
          o.position.z -= 0.08;
          o.rotation.set(0, 0, 0);
          return o.scale.set(max(0.001, g), max(0.001, g * (1 + fall * 0.6)), max(0.001, g));
        }
        o.position.y = y + (i == 2 ? gap : -gap);
        o.rotation.set(i == 2 ? -0.06 : PI + 0.06 + 0.2 * chat, 0, 0);
        return size(o, 1.9);
      }
      const j = i - 4,
        br = sin(t * 2.4 + j * 2.1);
      b.sit(o, [0.08, 0.52, 0.92][j], [1.1, -1.15, 0.95][j], -0.03);
      o.rotateY(j * 2 + 0.6);
      const s = [2.1, 1.9, 1.35][j] + 0.35 * sin(PI * v.y);
      o.scale.set(s * (1 - 0.05 * br), s * (1 + 0.16 * br + 0.1 * v.x * sin(t * 30 + j)), s * (1 - 0.05 * br));
    },
    view: [0.25, 0.1, 0.6],
    // it coughs something up and the teeth chatter: hurrk-BLUH chk chk chk
    loud: [1.25, 1.4],
    sound({ take, semi }, q, n) {
      const chk = (p, t, v) => {
        p.struck('china', 1700, v, { dl: t, d: 0.03, hard: 2 });
        p.struck('wood', 900, v * 0.6, { dl: t + 0.004, d: 0.03 });
      };
      const hurk = (p, t, f, d, v) => {
        p.say('ua', [f, f * 1.5, f * 0.6], d, v, { dl: t, rough: 1, breath: 0.4, size: 0.8 });
        p.noise('lowpass', 900, 250, d, v * 0.5, { dl: t, q: 5, flut: [26, 0.9] });
      };
      if (q) {
        return n % 6 == 5
          ? take('*infect hurk', 0.14, (p) => hurk(p, 0, 120, 0.11, 1.1), 0.9, { wild: 0.1 })
          : take('*infect chk', 0.07, (p) => chk(p, 0, 1), 0.75, { takes: 5, wild: 0.12 });
      }
      take(
        '*infect',
        0.75,
        (p) => {
          hurk(p, 0, 105, 0.24, 1.2);
          p.tone('sine', 150, 520, 0.07, 0.9, { dl: 0.24 });
          [0.36, 0.44, 0.51, 0.57, 0.62].forEach((t, i) => chk(p, t, 0.9 - i * 0.1));
        },
        1,
        { rate: semi([0, -2, 2][n % 3]) },
      );
    },
    hit({ take }) {
      take(
        '*infect hit',
        0.09,
        (p) => {
          p.noise('lowpass', 1500, 300, 0.08, 1, { q: 6 });
          p.tone('sine', 240, 620, 0.04, 0.6, { dl: 0.02 });
        },
        0.8,
        { wild: 0.15 },
      );
    },
  },
  {
    name: 'Last stand',
    won: 6,
    // nailed together in a garage at the last minute: boards, duct tape, sunset hazard paint and a scratched tally
    help: L,
    idle: IDLE,
    live: alive(),
    color: `float z=p.z*.95+.12+.05*p.y;float bd=(abs(fract(z)-.5)-.25)/.95;
      vec3 o=mix(#3c4438,#57604a,smoothstep(.4,.6,ns(u*6.)));shine=.55;relief=.006*ns(u*20.);
      float rust=smoothstep(.56,.62,ns(u*7.+3.)*.7+ns(u*19.)*.3);o=mix(o,mix(#8a3a14,#c8641c,ns(u*30.)),rust);
      float hz=(abs(hi-.72)-.13)*.34;if(hz<0.){vec3 s=mix(#ff8a14,#ffc21a,smoothstep(.62,.84,hi));s=mix(s,#1c1420,cut((abs(fract((p.z-p.y)*3.4)-.5)-.24)/5.));o=mix(s,o,rust*.8);}o=inked(o,hz,.012);
      if(bd<0.){float split=(abs(hi-.5)-.012)*.34,lane=step(.5,hi);
        float gr=sin(hi*95.+sin(p.z*7.+lane*3.)*2.6+ns(vec2(p.z*3.,hi*9.))*5.);
        vec3 wd=mix(#c8863c,#a4652a,smoothstep(.3,.6,gr));wd=mix(wd,#dca055,lane*.35);
        float kn=length(vec2(fract(p.z*2.3+lane*.5)-.5,(hi-.3-.4*lane)*.9))/2.3-.018;wd=mix(wd,#6a3a1c,cut(kn));
        o=mix(wd,#3a1e12,cut(split));shine=.12;relief=.028*smoothstep(0.,.035,min(-bd,split));
        float nz=(abs(bd)-.055),nl=length(vec2(nz,(abs(hi-.5)-.24)*.34))-.018;o=mix(o,#d8d4e0,cut(nl));o=mix(o,#57505e,cut(nl+.01));o=inked(o,nl,.008);if(nl<0.)relief=.04;}
      o=inked(o,bd,.022);
      float tp=(abs(fract(z*1.+.23+.07*sin(hi*5.))-.5)-.085)/.95;
      if(tp<0.){float cr=ns(vec2(p.z*26.+p.y*9.,p.y*5.));vec3 s=mix(#9297a6,#c9ced9,smoothstep(.3,.7,cr));s=mix(s,#eef2f8,step(.72,ns(vec2(p.z*8.-p.y*30.,3.))));o=s;shine=.9;relief=.016+.008*cr;}
      o=inked(o,tp,.014);
      vec2 m=vec2(u.x*15.,(hi-.31)*9.);float k=mod(floor(m.x),7.),f=fract(m.x)-.5;
      float mk=max(abs(f+.08*m.y+.06*ns(u*40.))-.1,abs(m.y)-.8);
      if(k>=5.)mk=9.;else if(k>=4.)mk=max(abs(m.y-(fract(m.x)+3.5)*.34+.75)-.13,abs(fract(m.x)-.5)-.5);
      float seen=step(k,uL.z+.6);o=inked(o,mk/15.+(1.-seen),.012);o=mix(o,#fff6e0,cut(mk/15.)*seen);
      float fl=uL.y*step(.5,ms(t*34.));o=mix(o,#ffd23a,fl*.35);
      return vec4(o,.1+fl*.3+cut(mk/15.)*seen*.4);`,
    metal: `mix(mix(#4a4652,#b8641e,step(.6,ns(vec2(p.z*13.,p.y*24.)))),#ffc21a,step(.76,fract(p.z*2.-uL.w*.4*uL.x)))`,
    gear: ['r_saw', 'r_wire', 'r_plank', 'r_batt', 'r_spark', 'r_tag4', 'r_tag2', 'r_tag1'],
    at(o, i, t, b) {
      const v = b.v || NONE;
      if (!i) {
        b.sit(o, 0.82, 1.95, 0.09);
        o.rotation.set(0, 1.57, 0);
        o.rotateZ(-(v.w * 5 + t * 2) % TAU);
        return size(o, 1.8 + 0.25 * sin(PI * v.y));
      }
      if (i == 1) {
        const s = (b.r + 0.04) / 0.3;
        o.position.set(0, b.c, b.z0 + b.L * 0.6);
        o.rotation.set(0, 0, 0.3);
        return o.scale.set(s, s, min(1.6, b.L * 0.3));
      }
      if (i == 2) {
        b.sit(o, 0.34, 0.95, 0.025);
        o.rotation.set(0.12, 0, -0.55);
        return size(o, 2);
      }
      if (i < 5) {
        b.sit(o, 0.2, 2.25, 0.065);
        o.rotation.set(0, 0.12, 0);
        if (i == 3) {
          o.position.x += 0.004 * sin(t * 60) * v.x;
          return size(o, 2);
        }
        const n = floor(t * 17),
          on = sin(n * 7.31) > 0.45 - v.x - v.y;
        o.position.y += 0.16;
        o.rotateY(n * 2.4);
        return size(o, on ? 2 + 0.6 * abs(sin(n * 3.1)) : 0.001);
      }
      // dog tags: one for you and one more for each splat, strung from 4, 2 and 1
      const n = 2 + min(5, floor(v.z + 0.4)),
        G = 2,
        count = [4, 2, 1][i - 5];
      if (!(n & count)) {
        return size(o, 0.001);
      }
      const before = n & ~(count * 2 - 1);
      b.sit(o, 0.42, 1.62, 0.09);
      o.position.y += 0.03 - 0.02 * sin((PI * before) / 6);
      o.position.z += (before - 3) * 0.062 * G;
      o.rotation.set(
        0,
        0,
        0.16 + 0.09 * sin(t * 2.7 + i) + 0.3 * v.x * sin(t * 23 + i * 2) + 0.5 * sin(PI * v.y) * sin(t * 13),
      );
      size(o, G);
    },
    view: [0.25, 0.1, 0.6],
    // the saw is yanked into life, and two hammer blows: rrRING-DZZT tok tok
    loud: [1.15, 1.35],
    sound({ take, semi }, q, n) {
      const tok = (p, t, v) => {
        p.struck('wood', 520, v, { dl: t, d: 0.07, hard: 2 });
        p.struck('steel', 2300, v * 0.4, { dl: t, d: 0.04, hard: 2 });
      };
      const zz = (p, t, d, v) => p.noise('highpass', 2600, 5200, d, v, { dl: t, a: 0.002, flut: [90, 1], grain: 2600 });
      const ring_ = (p, t, f0, f1, d, v) => {
        p.tone('sawtooth', f0, f1, d, v * 0.6, { dl: t, lp: 4200, flut: [55, 0.6], a: 0.02, stay: 0.7 });
        p.struck('steel', f1 * 3, v * 0.5, { dl: t + d * 0.8, d: 0.15 });
      };
      if (q) {
        return n % 6 == 5
          ? take('*stand zz', 0.1, (p) => zz(p, 0, 0.08, 1), 0.7, { takes: 4 })
          : take(
              '*stand q',
              0.09,
              (p) => {
                tok(p, 0, 1);
                p.tone('sawtooth', 300, 520, 0.06, 0.25, { lp: 3000, flut: [60, 0.7] });
              },
              0.8,
              { rate: semi([0, -3, 0, 2, 0, -5][n % 6]), wild: 0.05 },
            );
      }
      take(
        '*stand',
        0.75,
        (p) => {
          ring_(p, 0, 120, 620, 0.3, 1);
          zz(p, 0.28, 0.07, 0.9);
          tok(p, 0.42, 1);
          tok(p, 0.55, 0.8);
        },
        1,
        { rate: semi([0, 2, -2][n % 3]) },
      );
    },
    hit({ take }) {
      take(
        '*stand hit',
        0.07,
        (p) => {
          p.struck('tin', 900, 1, { d: 0.05, hard: 2 });
          p.struck('wood', 320, 0.7, { d: 0.05 });
        },
        0.8,
        { wild: 0.12 },
      );
    },
  },
  {
    name: 'Nightmare',
    won: 8,
    // a gun made of shadow. It has a mouth, something holds it from behind, and eyes open in it one by one
    help: L,
    idle: IDLE,
    live: alive(),
    color: `float s1=ns(u*3.+vec2(t*.16,-t*.1)),s2=ns(u*8.-vec2(t*.22,t*.3)+s1*2.);
      vec3 o=mix(#08050f,#181030,smoothstep(.35,.65,s1));o=mix(o,#2c2458,smoothstep(.56,.66,s2)*.8);shine=0.;relief=.008*s2;
      float sm=smoothstep(.3,.7,rim+(s2-.5)*1.1);o=mix(o,mix(#3a3c78,#8a9ad8,smoothstep(.55,.7,s2)),sm*.85);
      vec2 g=u*vec2(2.6,3.4);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),m=fract(g)-.5-.18*(h2(id+3.)-.5);
      float rank=floor(h1(id+7.)*10.),op=clamp(uL.z+3.2-rank,0.,1.),big=.75+.45*h1(id+2.);
      float blink=1.-step(.965,fract(t*.23+h1(id)*7.));
      float a=m.x/(.33*big),lid=.19*big*op*blink*max(0.,1.-a*a),e=(abs(m.y+.04*a*a*(h1(id)-.5))-lid)/3.9;
      float on=step(.02,lid);
      o=mix(o,#000004,(1.-smoothstep(.0,.03,e))*on);
      vec2 look=vec2(.05*sin(t*.8+id.x),.0);float pu=(length((m-look)*vec2(1.9,1.))-.065*big)/3.9;
      float eye=cut(e)*on;o=mix(o,#eef8ff,eye);o=mix(o,#08040f,eye*cut(pu));
      return vec4(o,.04+sm*.18+eye*.96);`,
    move: `p+=n*w*(.012*sin(t*3.1+p.z*14.+p.y*9.)+.006*sin(t*7.+p.y*23.));`,
    metal: `mix(#0c0818,mix(#3a2e70,#c8d8ff,uL.x),step(.8,fract(p.z*1.6+.2*sin(p.y*20.+t*2.)-uL.w*.25)))`,
    gear: ['r_nlip', 'r_nlip', 'r_npalm', 'r_npalm', 'r_nfin', 'r_nfin', 'r_nfin', 'r_nfin'],
    at(o, i, t, b) {
      const v = b.v || NONE;
      if (i < 2) {
        const gasp = max(0, sin(t * 1.3)) ** 4,
          gap = 0.045 + 0.045 * gasp + v.x * (0.05 + 0.05 * abs(sin(t * 19))) + 0.09 * sin(PI * v.y),
          side = i ? -1 : 1;
        b.sit(o, 0.73, 1.75, 0.055);
        o.position.y += side * gap - 0.02;
        o.rotation.set((i ? PI : 0) - side * (0.05 + 0.1 * v.x), 0, 0);
        return size(o, 2);
      }
      if (i < 4) {
        const side = i == 2 ? 1 : -1;
        b.sit(o, 0.14, side * 1.57, 0.075);
        o.rotation.set(0, 0, side > 0 ? 0 : PI);
        return size(o, 2.1);
      }
      // the fingers tap one after the other, and dig in when you fire
      const j = i - 4,
        side = j < 3 ? 1 : -1,
        row = j < 3 ? j - 1 : 0;
      b.sit(o, 0.14, side * 1.57, 0.125);
      o.position.y += row * 0.115;
      o.position.z += 0.095 - abs(row) * 0.03;
      const k = turn(t, 0.9, -j, 7),
        tap = (k < 0.22 ? sin((k / 0.22) * PI) : 0) * (1 - v.x),
        lift = 0.42 * tap - 0.1 * v.x + 0.25 * sin(PI * v.y);
      o.rotation.set(-row * 0.12, side * lift, side > 0 ? row * 0.1 : PI, 'YXZ');
      o.scale.set(1.75, 1.75, 2.15 - abs(row) * 0.2);
    },
    view: [0.25, 0.1, 0.62],
    // it breathes in, and its fingers tap: hhhHAH tik tik tik
    loud: [1.3, 1.4],
    sound({ take, semi }, q, n) {
      const tik = (p, t, f, v) => {
        p.struck('china', f, v, { dl: t, d: 0.025, hard: 2 });
        p.noise('highpass', 6000, 5000, 0.006, v * 0.4, { dl: t });
      };
      const gasp = (p, t, d, v) => {
        p.noise('bandpass', 500, 2600, d, v, { dl: t, a: d * 0.85, q: 2.5 });
        p.say('aa', [330, 660], d, v * 0.35, { dl: t, breath: 1, size: 1.2 });
      };
      if (q) {
        return n % 8 == 7
          ? take('*night gasp', 0.16, (p) => gasp(p, 0, 0.13, 1), 0.8, { wild: 0.08 })
          : take('*night tik', 0.06, (p) => tik(p, 0, 2100, 1), 0.7, {
              rate: semi([0, 3, 7, 3][n % 4] - (n & 4 ? 2 : 0)),
              wild: 0.04,
            });
      }
      take(
        '*night',
        0.85,
        (p) => {
          gasp(p, 0, 0.34, 1);
          p.say('a', [210, 90], 0.2, 0.9, { dl: 0.36, breath: 0.8, rough: 0.6, size: 0.7 });
          [0.6, 0.68, 0.76].forEach((t, i) => tik(p, t, 1900 + i * 280, 0.8));
          p.room('hall', 0.3);
        },
        1,
        { rate: semi([0, -3, 2][n % 3]) },
      );
    },
    hit({ take }) {
      take(
        '*night hit',
        0.08,
        (p) => {
          p.noise('bandpass', 2400, 700, 0.07, 1, { a: 0.005, q: 3 });
          p.tone('sine', 1300, 500, 0.05, 0.5);
        },
        0.7,
        { wild: 0.15 },
      );
    },
  },
  {
    name: 'Blood moon',
    won: 12,
    // black lacquered iron with silver work. A red moon turns in the window in its side and fills up with every splat
    help: L,
    idle: IDLE,
    live: alive((v) => 1 + v.x * 3 + v.z * 0.15),
    color: `float full=clamp(uL.z/6.,0.,1.);
      if(base.r>.5&&base.g<.02&&base.b<.02){float lv=-.028+.13*full+.007*sin(p.x*55.+t*3.)+.004*sin(p.z*90.-t*4.);
        float cr=ns(p.xz*38.+p.y*21.)*.65+ns(p.yx*80.)*.35;vec3 hot=mix(#ff1830,#ff6a2a,smoothstep(.55,.72,cr));hot=mix(hot,#a80820,step(cr,.36));
        vec3 dim=mix(#5a0c24,#80162e,step(.5,cr));float in_=cut(p.y-lv);vec3 o=mix(dim,hot,in_);o=mix(o,#ffd0a0,cut(abs(p.y-lv)-.0045));
        o=mix(o,#ff4a58,smoothstep(.6,.9,rim)*.7);return vec4(o,.25+in_*.75);}
      vec3 o=mix(#08050c,#1d1226,smoothstep(.45,.75,ns(u*vec2(2.,7.))));shine=1.;relief=0.;
      float gz=p.z*2.5,x=(fract(gz)-.5)/2.5,y=(hi-.5)*.5;
      float arch=max(length(vec2(x-.11,y-.005)),length(vec2(x+.11,y-.005)))-.245;arch=max(arch,-y-.11);
      float line=abs(arch)-.011,win=arch+.03;
      float lv=-.115+.25*full+.006*sin(p.z*30.+t*3.);
      if(win<0.){vec3 gl=mix(#240614,mix(#c80a28,#ff3a30,smoothstep(-.1,.1,y-lv+.1)),cut(y-lv));float lead=min(abs(x)-.005,abs(length(vec2(x,y-.03))-.035)-.005);gl=mix(gl,#150a1c,cut(lead));o=mix(o,gl,cut(win));relief=-.012;shine=.5;}
      float glow=cut(win)*cut(y-lv)*(.55+.3*ms(t*2.+floor(gz)*1.7));
      o=inked(o,win,.01);
      float sv=cut(line);o=mix(o,#cfd6ea,sv);o=mix(o,#ffffff,cut(line+.007)*step(.6,fract(p.z*1.3+hi-t*.35)));o=inked(o,line,.011);if(sv>.5){relief=.022;shine=1.;glow=.12;}
      vec2 q2=vec2((fract(gz+.5)-.5)/2.5,y+.035);float r=length(q2),a=atan(q2.y,q2.x);
      float curl=abs(r-.012-.0065*mod(a+6.283,6.283))-.0045;curl=max(curl,r-.052);
      float cu=cut(curl)*step(0.,arch-.012);o=mix(o,#b8c0da,cu);relief+=.012*cu;glow=max(glow,cu*.1);
      float rim_=abs(abs(y)-.15)-.008;o=mix(o,#cfd6ea,cut(rim_));o=inked(o,rim_,.009);
      o=mix(o,#ff2038,uL.y*.45*smoothstep(.4,.8,rim));
      return vec4(o,.06+glow*.9);`,
    metal: `mix(mix(#0e0814,#5a1028,step(.9,fract(p.z*5.))),mix(#b8c0da,#ff2038,uL.x),step(.9,fract(p.z*1.9)))`,
    gear: ['r_bframe', 'r_bmoon', 'r_bat', 'r_bat', 'r_bat', 'r_thorn', 'r_bwing', 'r_bwing'],
    at(o, i, t, b) {
      const v = b.v || NONE;
      if (i < 2) {
        b.sit(o, 0.42, 1.5, 0.09);
        const s = 2 + 0.2 * sin(PI * v.y);
        if (i) {
          o.position.x += 0.012;
          o.rotation.set(0, v.w * 0.7, 0.15);
          return size(o, s * (1 + 0.04 * sin(t * 5) * v.x));
        }
        o.rotation.set(0, 1.85, 0);
        return size(o, s);
      }
      if (i < 5) {
        // round and round the moon, faster while you fire
        const a = v.w * 1.6 + t * 1.3 + (i * TAU) / 3,
          flap = sin(t * (17 + 8 * v.x) + i * 2);
        o.position.set(
          b.r + 0.34 + 0.07 * sin(a * 2),
          b.c + 0.04 + sin(a) * (0.38 + 0.12 * sin(PI * v.y)),
          b.z0 + b.L * 0.42 + cos(a) * 0.62,
        );
        o.rotation.set(0, 2.3 - 0.4 * sin(a), -0.25 * cos(a));
        return o.scale.set(1.5, 0.9 + 0.9 * flap, 1.5);
      }
      if (i == 5) {
        const s = (b.r + 0.03) / 0.3;
        o.position.set(0, b.c, b.z0 + b.L * 0.74);
        o.rotation.set(0, 0, v.w * 0.25);
        return o.scale.set(s, s, min(1.4, b.L * 0.25));
      }
      const side = i == 6 ? 1 : -1;
      b.sit(o, 0.15, side * 1.15, 0.01);
      o.rotation.set(0.05 * sin(t * 2), side * 0.22, -side * 0.7);
      size(o, 1.75 + 0.15 * sin(PI * v.y));
    },
    view: [0.28, 0.12, 0.58],
    // an organ chord, and something howls at it: DAAAM awooo
    loud: [0.9, 1.2],
    sound({ take, semi }, q, n) {
      const pipe = (p, t, f, d, v) => {
        for (const [k, w] of [
          [1, 1],
          [2, 0.5],
          [3, 0.25],
        ]) {
          p.tone('square', f * k, f * k, d, v * w * 0.5, { dl: t, a: 0.008, stay: 0.8, lp: 3200 });
        }
      };
      const squeak = (p, t, v) => {
        p.tone('sine', 3400, 4600, 0.035, v, { dl: t });
        p.tone('sine', 3700, 4900, 0.03, v * 0.8, { dl: t + 0.045 });
      };
      if (q) {
        return n % 8 == 7
          ? take('*moon squeak', 0.11, (p) => squeak(p, 0, 1), 0.5, { wild: 0.1 })
          : take('*moon q', 0.09, (p) => pipe(p, 0, 220, 0.075, 1), 0.65, {
              rate: semi([0, 12, 7, 12, -1, 12, 3, 12][n % 8]),
              wild: 0,
              takes: 1,
            });
      }
      take(
        '*moon',
        0.9,
        (p) => {
          pipe(p, 0, 147, 0.22, 1);
          pipe(p, 0, 175, 0.22, 0.7);
          pipe(p, 0, 220, 0.22, 0.7);
          p.say('ouu', [260, 560, 500, 330], 0.48, 0.9, { dl: 0.3, size: 0.8, vib: [6, 10] });
          p.room('hall', 0.4);
        },
        1,
        { rate: semi([0, -2, 3][n % 3]) },
      );
    },
    hit({ take }) {
      take(
        '*moon hit',
        0.1,
        (p) => {
          p.struck('bell', 880, 1, { d: 0.09 });
          p.struck('steel', 2600, 0.4, { d: 0.04, hard: 2 });
        },
        0.7,
        { wild: 0.03 },
      );
    },
  },
];
