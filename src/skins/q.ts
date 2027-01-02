// Set Q: skins 69 to 73, prestige 6 to 10 (src/prestige.ts). pres is the prestige that unlocks it, and nothing else does.
// README.md says how to make one. The gear is modelled in tools/gear_q.js
// uL of all five: x the trigger (smoothed), y a splat just now (1 falls to 0), z splats of this life, w a clock of its own
const TAU = Math.PI * 2;
const near = (a, b, k) => a + (b - a) * Math.min(1, k);
const size = (o, s) => o.scale.setScalar(Math.max(0.001, s));
const L = 'uniform vec4 uL;';
const alive =
  (clock = (v) => 1 + v.x * 3) =>
  (v, s, dt) => {
    v.x = near(v.x, s.fire ? 1 : 0, dt * (s.fire ? 16 : 3));
    v.y = Math.max(0, 1 - s.cheer * 0.7);
    v.z = near(v.z, Math.min(8, s.life), dt * 5);
    v.w = (v.w + dt * clock(v) + 600) % 600;
  };
const IDLE = [0, 0, 0, 1.3];
// a clock does not run smoothly: it jumps, and settles
const tick = (x, n = 4) => {
  const k = x * n,
    f = k % 1;
  return (Math.floor(k) + Math.min(1, f * 3)) / n;
};

export default [
  {
    name: 'Clockwork',
    pres: 6,
    // brass that has burst open: dials with hands that spin, and holes with the wheels still turning in them
    help: L,
    idle: IDLE,
    live: alive((v) => (v.y > 0.25 ? -7 : 1 + v.x * 3)),
    color: `vec2 g=u*2.7;g.x+=mod(floor(g.y),2.)*.5;vec2 c=floor(g),m=(fract(g)-.5)/2.7;float h=h1(c+2.),r=length(m),a=atan(m.y,m.x);
      float T=uL.w*4.,tk=(floor(T)+min(1.,fract(T)*3.))/4.;
      vec3 o=mix(#a85e1c,#e6a83a,smoothstep(.25,.8,ns(u*vec2(3.,9.))*.5+hi*.7));shine=.9;
      float seam=.5/2.7-max(abs(m.x),abs(m.y));o=mix(o,#4a2410,cut(seam-.008));o=inked(o,seam-.012,.004);relief=.014*smoothstep(0.,.03,seam);
      o=mix(o,#ffe9a0,cut(length(abs(m)-.148)-.012));
      float R=.15;
      if(h<.34){float f=r-R*.86;o=mix(o,#ffd25a,cut(r-R));o=inked(o,r-R,.011);o=mix(o,#fff2d2,cut(f));o=inked(o,f,.007);
        float tw=(abs(fract(a*1.9099)-.5)-.5)*r/1.9099;o=mix(o,#3a1c24,cut(f)*cut(max(.5*r/1.9099-abs(tw)-.006,abs(r-R*.68)-.018)));
        float A=-tk*2.2-h*30.,B=-tk*.19-h*11.;float d=min(seg(m,vec2(0.),vec2(cos(A),sin(A))*R*.7)-.006,seg(m,vec2(0.),vec2(cos(B),sin(B))*R*.46)-.009);
        o=mix(o,#2a1020,cut(min(d,r-.018)));o=mix(o,#ff3a52,cut(r-.008));if(r<R)relief=.02*step(R*.86,r);}
      else if(h<.68){float j=.022*ns(u*30.),f=r-R+j;if(f<0.){float dir=h<.5?1.:-1.;
          float w=r-R*.66-.016*step(0.,sin(a*9.+tk*5.*dir)),sp=max(w,min(R*.36-r,abs(sin(a*2.5+tk*2.5*dir))*r-.011));
          o=mix(#1c0c14,#3a1c18,smoothstep(0.,R,r));o=mix(o,#ffc24a,cut(sp));o=inked(o,sp,.008);
          vec2 q2=m-vec2(.075,-.07);float a2=atan(q2.y,q2.x),w2=length(q2)-.052-.012*step(0.,sin(a2*7.-tk*7.*dir));
          o=mix(o,#d8702a,cut(w2));o=inked(o,w2,.007);o=mix(o,#1c0c14,cut(length(q2)-.016));o=mix(o,#ff3a52,cut(r-.022));shine=.5;relief=-.02;}
        o=mix(o,#ffe27a,cut(abs(f)-.012));o=inked(o,abs(f)-.012,.006);}
      float gl=abs(fract(u.x*.6+u.y*.3-uL.w*.12)-.5);o=mix(o,#fff6d0,cut((gl-.02)*.4)*.7);
      o=mix(o,#9ff4ff,uL.y*.5*step(.5,fract(hi*6.+t*5.)));
      return vec4(o,.14+uL.y*.4);`,
    metal: `mix(base*#ffc766*1.25,#ffe9a0,step(.8,fract(p.z*3.-uL.w*.5)))`,
    gear: ['q_cdial', 'q_chand', 'q_chand', 'q_cbig', 'q_csmall', 'q_csmall', 'q_cpend', 'q_ckey'],
    at(o, i, t, b) {
      const w = b.v?.w ?? t,
        out = Math.sin(Math.PI * (b.v?.y ?? 0)) * 0.16,
        z = b.z0 + b.L * 0.26,
        x = b.r + 0.15 + out,
        y = b.c + 0.15 + 0.015 * Math.sin(t * 2);
      if (i < 3) {
        // the face, and its two hands
        o.position.set(x + i * 0.036, y, z - out);
        o.rotation.set(0, 1.5, 0);
        if (!i) {
          return size(o, 2.1);
        }
        o.rotateZ(i == 1 ? -tick(w) * 3.4 : -tick(w) * 0.29 + 4.4);
        return o.scale.set(2, i == 1 ? 2 : 1.35, 2);
      }
      if (i < 6) {
        // three wheels in the air that really mesh
        const a = tick(w, 5) * 1.6,
          Z = b.z0 + b.L * 0.62,
          Y = b.c + 0.02,
          X = b.r + 0.14 + out,
          G = 1.75;
        size(o, G);
        if (i == 3) {
          o.position.set(X, Y, Z);
          o.rotation.set(0, 1.57, 0);
          o.rotateZ(a);
          return;
        }
        if (i == 4) {
          o.position.set(X, Y - 0.036 * G - out, Z + 0.148 * G + out);
          o.rotation.set(0, 1.57, 0);
          o.rotateZ(-a * 1.5 + 0.39);
          return;
        }
        o.position.set(X - 0.03, Y + 0.143 * G + out, Z - 0.045 * G - out);
        o.rotation.set(0, 1.57, 0);
        o.rotateZ(-a * 1.5 + 0.2);
        return;
      }
      if (i == 6) {
        o.position.set(0.02, b.c - b.r * 0.85, b.m);
        o.rotation.set(0, 1.57, 0);
        o.rotateZ(Math.sin(w * 4.2) * (0.5 + 0.35 * (b.v?.x ?? 0)));
        return size(o, 1.7);
      }
      b.sit(o, 0.06, 0.75, -0.01);
      o.rotateY(tick(w, 2) * 2.4);
      size(o, 1.8);
    },
    view: [0.3, 0.14, 0.55],
    // wound up and struck: krrrik, tick, tock, DONG
    loud: [1, 0.9],
    sound({ take, semi }, q, n) {
      const ratch = (p, t, m, v) => {
        for (let i = 0; i < m; i++) {
          p.struck('tin', 1500 + i * 90, v, { dl: t + i * 0.019, d: 0.03 });
        }
      };
      const tk = (p, t, f, v) => {
        p.struck('wood', f, v, { dl: t, d: 0.05, hard: 2 });
        p.noise('highpass', 5000, 4000, 0.008, v * 0.5, { dl: t });
      };
      const dong = (p, t, f, v, d) => {
        p.struck('bell', f, v, { dl: t, d });
        p.tone('sine', f * 0.5, f * 0.5, d * 0.5, v * 0.6, { dl: t });
      };
      if (q) {
        return n % 8 == 7
          ? take('*clock ding', 0.3, (p) => dong(p, 0, 988, 1, 0.25), 0.8)
          : take(
              '*clock q' + (n % 2),
              0.08,
              (p) => {
                tk(p, 0, n % 2 ? 950 : 1500, 1);
                ratch(p, 0.02, 2, 0.35);
              },
              0.8,
              { wild: 0.03 },
            );
      }
      take(
        '*clock',
        0.8,
        (p) => {
          ratch(p, 0, 7, 0.6);
          tk(p, 0.17, 1500, 0.9);
          tk(p, 0.28, 900, 0.9);
          dong(p, 0.39, 294, 1, 0.45);
          p.room('hall', 0.2);
        },
        1,
        { rate: semi([0, -2, 3][n % 3]) },
      );
    },
    hit({ take }) {
      take(
        '*clock hit',
        0.1,
        (p) => {
          p.struck('wood', 2100, 1, { d: 0.04, hard: 2 });
          p.struck('bell', 1976, 0.5, { d: 0.08 });
        },
        0.7,
        { wild: 0.04 },
      );
    },
  },
  {
    name: 'Warlord',
    pres: 7,
    // bone plates bound in black iron and slapped with war paint, which burns hotter with every splat
    help: L,
    idle: [0, 0, 3, 1.3],
    live: alive(),
    color: `float fury=clamp(uL.z/5.,0.,1.),beat=pow(ms(uL.w*6.),4.);
      if(base.g<.02&&base.b<.02&&base.r>.1){float tr=abs(fract(p.z*9.+p.y*4.)-.5);vec3 c=mix(#b0101c,#e8202c,step(.4,ns(vec2(p.z*30.,p.y*22.))));
        float mark=min(abs(length(vec2(p.z+.1,p.y-.22))-.045)-.012,seg(vec2(p.z,p.y),vec2(-.16,.16),vec2(-.04,.28))-.011);c=mix(c,#f4e4bc,cut(mark));return vec4(c,.2+fury*beat*.4);}
      if(base.r>.9&&base.g>.9&&base.b<.02)return vec4(mix(#ff8a10,#ffee60,ms(t*9.)),1.);
      float n1=ns(u*6.),n2=ns(u*19.);
      vec3 o=mix(#c8ac78,#f2e2b4,smoothstep(.2,.75,n1*.6+hi*.6));shine=.15;relief=.012*n1;
      float cr=(abs(ns(u*vec2(5.,9.)+3.)-.5)-.014)*.14;o=mix(o,#6a4a34,cut(cr)*step(.45,ns(u*2.5)));
      vec2 s=vec2(u.x*2.6+u.y*1.1,u.y*2.6-u.x*1.1),sc2=floor(s),sm=(fract(s)-.5)/2.8;float pick_=h1(sc2+7.);
      float st=9.;for(int i=-1;i<2;i++){float y=sm.y-float(i)*.062+.05*sm.x+.012*ns(u*24.+float(i));st=min(st,max(abs(y)-.022*(1.-abs(sm.x)*5.),abs(sm.x+.012*float(i))-.16));}
      if(pick_<.7){o=mix(o,mix(#c01420,#ff3426,fury*beat),cut(st));o=inked(o,st,.006);}
      float ir=max((abs(fract(p.z*1.25+.2)-.5)-.37)/1.25,(.2-hi)*.3);
      if(ir>-.006){float f=cut(-ir);vec3 k=mix(#17131f,#3c3550,step(.55,ns(u*vec2(8.,22.))));o=mix(o,k,f);o=inked(o,ir,.012);shine=.8;relief=.03*smoothstep(0.,.03,ir);
        float riv=length(vec2((fract(u.x*9.)-.5)/9.,ir-.028))-.013;o=mix(o,#d8a044,cut(riv));o=inked(o,riv,.005);
        float edge=abs(ir-.006)-.005;o=mix(o,#ff5a1e,cut(edge)*fury*(.4+.6*beat));return vec4(o,.08+cut(edge)*fury*.8);}
      o=mix(o,#ff5a1e,uL.y*.45*step(.5,ms(t*30.)));
      return vec4(o,.1+(pick_<.7?cut(st)*fury*beat*.7:0.));`,
    move: `p+=n*0.;p.x+=w*.045*sin(p.z*26.+t*9.)+w*.015*sin(p.y*31.-t*13.);`,
    metal: `mix(#241f30,mix(#6a6080,#ff5a1e,uL.x),step(.72,fract(p.z*2.4)))`,
    gear: ['q_wskull', 'q_wspikes', 'q_wspikes', 'q_wbanner', 'q_wtrophy', 'q_wtrophy', 'q_wdrum'],
    at(o, i, t, b) {
      const fire = b.v?.x ?? 0,
        glad = b.v?.y ?? 0;
      if (!i) {
        b.sit(o, 0.7, 0.95, 0.11);
        o.rotation.set(
          0.12 * Math.sin(t * 38) * fire - 0.3 * Math.sin(glad * Math.PI),
          0.95,
          -0.18 + 0.05 * Math.sin(t * 2),
        );
        return size(o, 2);
      }
      if (i < 3) {
        b.sit(o, i == 1 ? 0.36 : 0.34, i == 1 ? 0.95 : -0.95, -0.012);
        return size(o, 1.7 + 0.2 * Math.sin(Math.PI * glad));
      }
      if (i == 3) {
        o.position.set(b.r * 0.8, b.c + 0.03 + 0.12 * Math.sin(glad * Math.PI), b.z0 + b.L * 0.12);
        o.rotation.set(-0.15 - 0.25 * fire, 0, -0.5 + 0.06 * Math.sin(t * 3));
        return size(o, 2);
      }
      if (i < 6) {
        // heads of the other side, they rattle on their chains
        const s = i - 4;
        o.position.set(s ? -b.r - 0.09 : b.r + 0.11, b.c, b.z0 + b.L * (s ? 0.5 : 0.52));
        o.rotation.set(
          Math.sin(t * 5.3 + s) * 0.12 + Math.sin(t * 41 + s * 2) * 0.3 * fire,
          0.9 * (s ? -1 : 1) + 0.2 * Math.sin(t * 2 + s),
          Math.sin(t * 4.1 + s * 3) * 0.2 + Math.sin(t * 47 + s) * 0.35 * (fire + glad),
        );
        return size(o, 1.75);
      }
      // the war drum: it jumps with every beat
      const k = Math.pow(Math.abs(Math.sin((b.v?.w ?? t) * 5)), 6) * (0.25 + fire);
      b.sit(o, 0.36, 1.8, 0.07);
      o.rotateX(0.25);
      o.scale.set(1.5 + 0.18 * k, 1.5 - 0.33 * k, 1.5 + 0.18 * k);
    },
    view: [0.35, 0.16, 0.52],
    // war drums: BOM, bom-bom, BOM
    loud: [1.5, 1.2],
    sound({ take, semi }, q, n) {
      const bom = (p, t, f, v, d = 0.4) => {
        p.struck('skin', f, v, { dl: t, d, hard: 1.4 });
        p.drop(f * 0.7, v * 0.7, 0.1, { dl: t });
        p.noise('bandpass', 900, 400, 0.03, v * 0.6, { dl: t, grain: 700 });
      };
      const clack = (p, t, v) => {
        p.struck('wood', 820, v, { dl: t, d: 0.08, hard: 2 });
        p.struck('wood', 1130, v * 0.5, { dl: t + 0.012, d: 0.06 });
      };
      if (q) {
        return n % 4 == 2
          ? take('*war clack', 0.1, (p) => clack(p, 0, 1), 0.7, { wild: 0.08 })
          : take('*war q', 0.16, (p) => bom(p, 0, 100, 1, 0.18), n % 4 ? 0.8 : 1, {
              rate: semi([0, -2, 0, 5][n % 4]),
              wild: 0.04,
            });
      }
      take(
        '*war',
        0.8,
        (p) => {
          bom(p, 0, 82, 1);
          bom(p, 0.17, 124, 0.7, 0.2);
          bom(p, 0.27, 124, 0.75, 0.2);
          bom(p, 0.42, 70, 1.1, 0.35);
          clack(p, 0.42, 0.6);
          p.room('hall', 0.2);
        },
        1,
        { rate: semi([0, -3, 2][n % 3]) },
      );
    },
    hit({ take }) {
      take(
        '*war hit',
        0.12,
        (p) => {
          p.struck('wood', 300, 1, { d: 0.2, hard: 2 });
          p.struck('skin', 180, 0.7, { d: 0.15 });
        },
        1,
        { wild: 0.1 },
      );
    },
  },
  {
    name: 'Supernova',
    pres: 8,
    // a star held shut in a dark shell that cracks. The more splats, the whiter it burns
    help: L,
    idle: [0, 0, 1, 1.3],
    live: alive((v) => 1 + v.x * 4 + v.z * 0.15),
    color: `float white=clamp(uL.z/6.,0.,1.),flow=ns(u*5.+vec2(uL.w*.7,-uL.w*.4))*.65+ns(u*13.-vec2(uL.w*1.1,0.))*.35;
      vec3 sun=mix(#ff1f8a,#ff8a14,smoothstep(.3,.48,flow));sun=mix(sun,#ffe95a,smoothstep(.52,.62,flow));sun=mix(sun,#fffbe8,smoothstep(.66,.74,flow));
      sun=mix(sun,mix(#bfe4ff,#ffffff,smoothstep(.4,.6,flow)),white*.8);
      if(base.r>.9&&base.g>.9&&base.b<.02){float f2=ns(vec2(p.z+p.x,p.y)*34.+vec2(t*1.4,t*.9));vec3 s2=mix(#ff6a10,#ffd23a,smoothstep(.35,.55,f2));s2=mix(s2,#fffbe0,smoothstep(.5,.66,f2));s2=mix(s2,#eaf6ff,white*.75);s2=mix(s2,#ff5a14,smoothstep(.7,.95,rim));return vec4(s2,1.);}
      vec4 v=vor(u*3.2+.22*vec2(ns(u*8.),ns(u*8.+4.)),0.);float e=v.y/3.2,id=h1(v.zw);
      float open_=.016+.014*ms(uL.w*2.+id*6.)+.022*uL.x+.018*white+.04*uL.y+(id>.86?.035:0.);
      float cr=cut(e-open_);
      vec3 o=mix(#140a34,#33185e,step(.5,ns(u*9.+id*3.)));o=mix(o,#5a2a8c,cut((e-open_-.03)*.6)*.8);
      vec2 s=u*17.;o=mix(o,#ffffff,step(.88,h1(floor(s)))*cut((length(fract(s)-.5)-.17*ms(t*2.+h1(floor(s))*30.))/17.));
      o=mix(o,#ff3da5,(1.-smoothstep(open_,open_+.035,e))*.85);
      o=inked(o,e-open_-.006,.009);o=mix(o,sun,cr);shine=cr>.5?0.:.85;relief=.035*smoothstep(open_,open_+.08,e);
      float ring_=abs(fract(p.z*.55-uL.w*.22)-.5);o=mix(o,#ffffff,cut((ring_-.012)*1.6)*uL.x);
      o=mix(o,#fff6e0,white*.18+uL.y*.5*(1.-cr));
      return vec4(o,max(cr,(1.-smoothstep(open_,open_+.035,e))*.6)*.95+.06+white*.15);`,
    metal: `mix(mix(#2a1458,#8a5ac8,step(.5,ns(vec2(p.z*7.,p.y*9.)))),mix(#ffd23a,#ffffff,clamp(uL.z/6.,0.,1.)),step(.74,fract(p.z*2.1-uL.w*.7)))`,
    gear: ['q_nsun', 'q_nshell', 'q_nshell', 'q_nplanet', 'q_nmoon', 'q_ncomet', 'q_nflare', 'q_norbit'],
    at(o, i, t, b) {
      const fire = b.v?.x ?? 0,
        w = b.v?.w ?? t,
        glad = b.v?.y ?? 0,
        hot = (b.v?.z ?? 1) / 8;
      const x = b.r + 0.24,
        y = b.c + 0.2,
        z = b.z0 + b.L * 0.35,
        S = 2.15 + 0.45 * hot + 0.35 * Math.sin(glad * Math.PI);
      if (!i) {
        o.position.set(x, y, z);
        o.rotation.set(t * 0.4, t * 0.7, 0);
        return size(o, S * (1 + 0.06 * Math.sin(t * 7) + 0.1 * fire));
      }
      if (i < 3) {
        // two halves of its shell, torn apart further while it fires
        const s = i == 1 ? 1 : -1,
          gap = 0.02 + 0.045 * fire + 0.018 * Math.sin(t * 2.2) ** 2;
        o.position.set(x, y + s * gap * S, z);
        o.rotation.set(0, w * 0.5 * s, s * 1.57);
        o.rotateZ(-0.25);
        return size(o, S);
      }
      if (i < 5 || i == 7) {
        // both planets run on one bright ring around it, tipped so one looks into it
        const R = (0.19 * 1.7 * S) / 1.75,
          F = 0.35,
          T = -1;
        if (i == 7) {
          o.position.set(x, y, z);
          o.rotation.set(F, 0, T);
          return size(o, R / 0.19);
        }
        const a = w * 1.3 + (i == 3 ? 0 : Math.PI),
          px = Math.cos(a) * R,
          pz = Math.sin(a) * R,
          py = px * Math.sin(T);
        o.position.set(
          x + px * Math.cos(T),
          y + py * Math.cos(F) - pz * Math.sin(F),
          z + py * Math.sin(F) + pz * Math.cos(F),
        );
        o.rotation.set(0.45, t * 2, i == 3 ? -0.4 : 0.2);
        return size(o, i == 3 ? 1.9 : 1.8);
      }
      if (i == 5) {
        const a = w * 2.4;
        o.position.set(
          Math.cos(a) * (b.r + 0.26),
          b.c + Math.sin(a) * (b.r + 0.26),
          b.m + b.L * 0.2 + Math.sin(a * 0.5) * b.L * 0.15,
        );
        o.rotation.set(0, 0, a);
        o.rotateX(-1.57);
        return size(o, 1.7);
      }
      const k = (w * 0.55) % 1,
        n = Math.floor(w * 0.55),
        a = n * 2.4;
      o.position.set(x, y + Math.cos(a) * 0.085 * S, z - Math.sin(a) * 0.085 * S);
      o.rotation.set(-a * 0.6, 1.57, Math.sin(a) * 0.5);
      size(o, Math.sin(k * Math.PI) * (0.65 + 0.75 * fire + 0.5 * glad) * S);
    },
    view: [0.35, 0.17, 0.5],
    // it swallows the air and goes off: fwoooOM, and glass singing after
    loud: [0.9, 0.85],
    sound({ take, semi }, q, n) {
      const boom = (p, t, v) => {
        p.drop(62, v, 0.25, { dl: t });
        p.noise('lowpass', 2400, 160, 0.3, v * 0.8, { dl: t, grain: 2500 });
      };
      const sing = (p, t, f, v, d) => {
        for (const k of [1, 1.26, 1.5, 2.02]) {
          p.tone('sine', f * k, f * k * 1.01, d, (v / k) * 0.4, { dl: t, a: 0.02, vib: [7, f * 0.008] });
        }
      };
      if (q) {
        return n % 4
          ? take(
              '*nova q',
              0.09,
              (p) => {
                p.tone('sine', 1500, 320, 0.07, 1);
                p.noise('bandpass', 3500, 900, 0.05, 0.5, { q: 1.5 });
              },
              0.7,
              { rate: semi([0, 2, 4][(n % 4) - 1]), wild: 0.03 },
            )
          : take(
              '*nova q big',
              0.25,
              (p) => {
                boom(p, 0, 0.8);
                sing(p, 0, 880, 0.8, 0.18);
              },
              0.95,
            );
      }
      take(
        '*nova',
        0.85,
        (p) => {
          p.tone('sawtooth', 110, 900, 0.2, 0.45, { a: 0.15, lp: 3200 });
          p.noise('bandpass', 500, 5000, 0.2, 0.6, { a: 0.16, q: 2 });
          boom(p, 0.21, 1);
          sing(p, 0.24, 660, 1, 0.55);
          p.drops('glass', 3400, 7, 0.35, { dl: 0.4, gap: 0.055, d: 0.12 });
          p.room('hall', 0.3);
        },
        1,
        { rate: semi([0, -2, 3, 1][n % 4]) },
      );
    },
    hit({ take }) {
      take(
        '*nova hit',
        0.11,
        (p) => {
          p.tone('sine', 2400, 600, 0.06, 1);
          p.struck('glass', 3300, 0.5, { d: 0.08 });
        },
        0.7,
        { wild: 0.08 },
      );
    },
  },
  {
    name: 'Reaper',
    pres: 9,
    // black smoke you can half see through, pale faces that drift up in it. One more soul circles for every splat
    see: true,
    line: '#0b0d1c',
    help: L,
    idle: [0, 0, 3, 1.3],
    live: alive((v) => 1 + v.x * 2.5),
    color: `if(base.g>.9&&base.r<.02&&base.b<.02){see=1.;return vec4(mix(#3affa0,#eafff4,ms(t*8.)),1.);}
      vec2 w=u*vec2(3.4,3.)+vec2(ns(u*2.6+vec2(uL.w*.25,0.))*1.2,-uL.w*.55);float a=ns(w*1.5),b2=ns(w*3.7+vec2(uL.w*.2,0.)),s=a*.68+b2*.32;
      vec3 o=mix(#020308,#0e1026,smoothstep(.4,.52,s));o=mix(o,#262c52,cut((.6-s)*.12));
      float wisp=(abs(s-.6)-.011)*.13;o=mix(o,#7affc4,cut(wisp));
      vec2 g=vec2(u.x*2.3,u.y*2.6-uL.w*.3),c=floor(g),m=(fract(g)-.5)/vec2(2.3,2.6);m.x+=.018*sin(m.y*30.+t*3.+h1(c)*9.);
      float face=0.;if(h1(c+5.)>.62){float d=length(m*vec2(1.25,.95))-.085;d=max(d,-.09-m.y);float eyes=length(vec2(abs(m.x)-.028,m.y-.012))-.017,mo=length((m-vec2(0.,-.042))*vec2(1.4,.8))-.019;
        face=cut(d)*(.55+.45*ms(t*1.7+h1(c)*20.));o=mix(o,#b8ffe0,face*.9);o=mix(o,#05060f,cut(min(eyes,mo))*step(d,0.));}
      float edge=smoothstep(.64,.82,rim);o=mix(o,mix(#3ab890,#d8fff0,uL.y),edge*.9);
      see=clamp(.66+.2*smoothstep(.4,.6,s)+edge*.4+cut(wisp)*.4+face*.35,0.,1.);shine=0.;
      float low=smoothstep(.16,0.,hi-.07*ns(vec2(u.x*11.,uL.w)));see*=1.-low*.6;
      return vec4(o,.35+cut(wisp)*.6+face*.6+edge*.3);`,
    move: `p+=n*w*(.017*sin(p.z*13.-t*3.2)*sin(p.y*19.+t*2.)+.01*sin(p.z*27.+t*5.));`,
    metal: `mix(#0d0f1e,#8affc8,step(.86,fract(p.z*1.4+p.y-uL.w*.4)))`,
    gear: ['q_rskull', 'q_rscythe', 'q_rscythe', 'q_rsoul', 'q_rsoul', 'q_rsoul', 'q_rsoul', 'q_rsoul'],
    at(o, i, t, b) {
      const fire = b.v?.x ?? 0,
        w = b.v?.w ?? t,
        many = 1 + (b.v?.z ?? 3);
      if (!i) {
        b.sit(o, 0.22, 1.0, 0.16 + 0.02 * Math.sin(t * 2.1));
        o.rotation.set(0.08 * Math.sin(t * 1.3), 0.85 + 0.15 * Math.sin(t * 0.9), -0.15);
        return size(o, 1.8);
      }
      if (i < 3) {
        // two blades, they part and swing when it fires
        const s = i == 1 ? 1 : -1;
        o.position.set(s * (b.r + 0.12 + 0.04 * fire), b.c + 0.03 + 0.012 * Math.sin(t * 2 + i), b.z0 + b.L * 0.66);
        o.rotation.set(0, -1.57 + s * 0.14, 0);
        o.rotateZ(0.12 * Math.sin(t * 1.6 + i) + fire * (0.35 * Math.sin(t * 19 + i * 3) - 0.15));
        return size(o, 1.9);
      }
      const k = i - 3,
        seen = Math.min(1, Math.max(0, many - k));
      const a = w * 1.5 + (k * TAU) / 5,
        R = b.r + 0.3 + 0.03 * Math.sin(w * 3 + k),
        Z = b.m + Math.sin(a * 0.5 + k) * b.L * 0.24 + (k - 2) * b.L * 0.09;
      o.position.set(Math.cos(a) * R, b.c + Math.sin(a) * R, Z);
      o.rotation.set(0, 0, a);
      o.rotateX(-1.57);
      o.rotateY(Math.sin(w * 5 + k) * 0.18);
      size(o, seen * (1.7 + 0.15 * Math.sin(t * 6 + k)));
    },
    view: [0.35, 0.16, 0.52],
    // the scythe: shwiiff, then one deep toll and a sigh
    loud: [0.9, 0.85],
    sound({ take, semi }, q, n) {
      const swish = (p, t, d, v) => {
        p.noise('bandpass', 900, 5200, d, v, { dl: t, a: d * 0.7, q: 3 });
        p.struck('steel', 2300, v * 0.35, { dl: t + d * 0.8, d: 0.2, rub: 0.3 });
      };
      const toll = (p, t, f, v, d) => {
        p.struck('bell', f, v, { dl: t, d });
        p.struck('bell', f * 1.19, v * 0.4, { dl: t, d: d * 0.6 });
        p.tone('sine', f * 0.5, f * 0.49, d * 0.7, v * 0.7, { dl: t, a: 0.01 });
      };
      const sigh = (p, t, d, v) => p.say('aaou', [260, 210, 130], d, v, { dl: t, breath: 1, size: 1.25 });
      if (q) {
        if (n % 8 == 4) {
          return take('*reap toll', 0.4, (p) => toll(p, 0, 196, 1, 0.35), 0.9);
        } else if (n % 8 == 6) {
          return take('*reap sigh', 0.2, (p) => sigh(p, 0, 0.18, 1), 0.7);
        } else {
          return take('*reap q' + (n % 2), 0.1, (p) => swish(p, 0, n % 2 ? 0.06 : 0.085, 1), 0.65, { wild: 0.08 });
        }
      }
      take(
        '*reap',
        0.85,
        (p) => {
          swish(p, 0, 0.14, 1);
          toll(p, 0.18, 147, 1, 0.6);
          sigh(p, 0.32, 0.45, 0.5);
          p.room('hall', 0.45);
        },
        1,
        { rate: semi([0, -2, -4, 1][n % 4]) },
      );
    },
    hit({ take }) {
      take(
        '*reap hit',
        0.12,
        (p) => {
          p.struck('steel', 1500, 1, { d: 0.1, hard: 2 });
          p.noise('bandpass', 2000, 6000, 0.05, 0.6, { a: 0.03, q: 3 });
        },
        0.7,
        { wild: 0.06 },
      );
    },
  },
  {
    name: 'Ape god',
    pres: 10,
    // polished white marble in thick gold armour, light burning in its seams, wings of light and rings of gold round the barrel
    line: '#4a1e0a',
    help: L,
    idle: [0, 0, 2, 1.3],
    live: alive(),
    color: `float pw=clamp(uL.z/6.,0.,1.),beat=ms(uL.w*2.6);
      if(base.r>.9&&base.g>.9&&base.b<.02)return vec4(mix(mix(#8ff4ff,#ffffff,ms(t*5.)),#ff4fd0,max(uL.x,uL.y)*.75),1.);
      float vein=abs(ns(u*vec2(2.6,4.2)+ns(u*5.)*.9)-.5),vein2=abs(ns(u*7.+4.)-.5);
      vec3 o=mix(#d8d4e4,#fffdf8,smoothstep(0.,.75,hi+.2*no.y));o=mix(o,#a49cba,(1.-smoothstep(.006,.035,vein))*.75);o=mix(o,#c4bed4,(1.-smoothstep(.004,.02,vein2))*.5);shine=1.;
      // chevrons of gold and a rail above and below
      float z=p.z*1.55+abs(hi-.5)*.85,ch=(abs(fract(z)-.5)-.4)/1.55,rail=(.06-min(abs(hi-.14),abs(hi-.86)))*.34,g=max(ch,rail);
      float seam=abs(g+.017)-.008;vec3 li=mix(#ff8a14,#ff3d9a,smoothstep(.25,.75,ms(p.z*5.-uL.w*3.)));li=mix(li,#fff2b0,max(cut((abs(fract(p.z*.9-uL.w*.6)-.5)-.07)*1.1),uL.y)*.8);
      float sm=cut(seam);o=mix(o,li,sm);o=inked(o,seam,.004);
      float gm=cut(-g);if(g>-.008){float bev=clamp(g/.035,0.,1.);vec3 au=mix(#a85a04,#ffb812,smoothstep(0.,.35,bev));au=mix(au,#ffe46a,smoothstep(.4,.75,bev+.25*no.y));au=mix(au,#fffbd0,cut((abs(fract(u.x*.8+u.y*.5-uL.w*.18)-.5)-.035)*.4));
        o=mix(o,au,gm);relief=.04*smoothstep(0.,.03,g);}
      o=inked(o,g,.01);
      // a gem in the point of each chevron
      vec2 m=vec2((fract(p.z*1.55)-.5)/1.55,(hi-.5)*.38);m.x=(fract(p.z*1.55+.5)-.5)/1.55;float ge=abs(m.x)*.9+abs(m.y)-.058,gi=abs(m.x)*.9+abs(m.y)-.036;
      if(ge<.01){o=mix(o,mix(#c87a08,#ffe46a,step(0.,m.y+m.x)),cut(ge));o=inked(o,ge,.008);relief=.04;vec3 je=mix(#ff2f8a,#ff9a1e,step(0.,m.y-m.x*.6));o=mix(o,je,cut(gi));o=inked(o,gi,.006);o=mix(o,#ffffff,cut(length(m-vec2(-.01,.012))-.008));sm=max(sm,cut(gi));}
      vec2 s=u*7.,sc2=floor(s),q2=fract(s)-.5;float k=max(0.,sin(t*3.+h1(sc2)*40.)),star=(abs(q2.x*q2.y)*30.+length(q2)*.8-.35*k)/7.;o=mix(o,#ffffff,cut(star)*step(.8,h1(sc2))*step(.3,k));
      float edge=smoothstep(.66,.84,rim);o=mix(o,#ffd25a,edge*(.5+.5*pw));
      return vec4(o,.14+sm*(.65+.2*beat)+edge*.5+uL.y*.35);`,
    metal: `mix(base*#ffc21f*1.5,#fff6c0,step(.8,fract(p.z*1.5-t*.45)))`,
    gear: ['q_amask', 'q_ajaw', 'q_ahalo', 'q_ahalo', 'q_awing', 'q_awing', 'q_aplate', 'q_aplate'],
    at(o, i, t, b) {
      const fire = b.v?.x ?? 0,
        glad = b.v?.y ?? 0;
      // it roars for a splat, and every few seconds just because
      const k = (t * 0.33) % 1,
        roar = Math.max(
          glad > 0.05 ? Math.min(1, Math.sin(glad * Math.PI) * 1.6) : 0,
          k < 0.22 ? Math.sin((k / 0.22) * Math.PI) : 0,
          fire * 0.7,
        );
      const yaw = 1.15 + 0.12 * Math.sin(t * 0.8),
        S = 2.7 + 0.25 * roar;
      if (i < 2) {
        o.position.set(b.r + 0.24, b.c + b.r + 0.2 + 0.025 * Math.sin(t * 2), b.z0 + b.L * 0.38);
        o.rotation.set(-0.18 * roar, yaw, 0.04 * Math.sin(t * 40) * roar - 0.08);
        size(o, S);
        if (i) {
          o.position.x += Math.sin(yaw) * 0.03 * S;
          o.position.z += Math.cos(yaw) * 0.03 * S;
          o.position.y -= 0.052 * S;
          o.rotateX(0.05 + 0.5 * roar);
        }
        return;
      }
      if (i < 4) {
        // two rings of gold round the barrel, turning against each other
        const s = i == 2 ? 1 : -1;
        o.position.set(0, b.c, b.z0 + b.L * (i == 2 ? 0.7 : 0.9));
        o.rotation.set(0.14 * Math.sin(t * 1.7 + i), 0.16 * Math.sin(t * 1.3 + i), s * (b.v?.w ?? t) * 0.9);
        return size(o, ((b.r * 0.6 + 0.2) / 0.2) * (i == 2 ? 1.15 : 0.85) * (1 + 0.12 * roar));
      }
      if (i < 6) {
        // wings beat slowly, and fast while it fires
        const s = i == 4 ? 1 : -1,
          beat = Math.sin((b.v?.w ?? t) * 3.2);
        o.position.set(s * (b.r * 0.75 + 0.04), b.c + 0.06, b.z0 + b.L * 0.16);
        o.rotation.set(0, s > 0 ? 0.95 : Math.PI - 0.95, 0.12 + 0.2 * beat + 0.15 * glad);
        return size(o, 2.5 + 0.35 * glad);
      }
      // its armour floats apart, and slams shut to fire
      const n = i - 6,
        open = (1 - fire) * (0.12 + 0.03 * Math.sin(t * 2.6 + n * 2)) + 0.012;
      b.sit(o, [0.58, 0.62][n], [-0.85, 1.9][n], open);
      o.rotateY(Math.sin(t * 1.3 + n * 2) * 0.3 * (1 - fire));
      size(o, 1.7);
    },
    view: [0.3, 0.12, 0.46],
    // a choir and a golden gong: AAAH-ha
    loud: [0.9, 0.85],
    sound({ take, semi }, q, n) {
      const choir = (p, t, f, d, v, vow = 'aaaa') => {
        for (const [k, w] of [
          [1, 1],
          [1.26, 0.7],
          [1.5, 0.6],
          [2, 0.35],
        ]) {
          p.say(vow, [f * k, f * k * 1.01], d, v * w * 0.6, { dl: t, size: 0.85, vib: [5.5, f * k * 0.012] });
        }
      };
      const gong = (p, t, f, v, d) => {
        p.struck('brass', f, v, { dl: t, d, hard: 0.8 });
        p.drop(f * 0.5, v * 0.6, 0.2, { dl: t });
      };
      if (q) {
        return n % 8 == 7
          ? take(
              '*god gong',
              0.35,
              (p) => {
                gong(p, 0, 262, 1, 0.3);
                p.drops('brass', 2800, 4, 0.4, { gap: 0.03, d: 0.15 });
              },
              0.9,
            )
          : take(
              '*god q',
              0.12,
              (p) => {
                choir(p, 0, 262, 0.09, 1, 'ya');
                p.struck('bell', 2093, 0.3, { d: 0.08 });
              },
              0.75,
              { wild: 0.01, rate: semi([0, 0, 4, 0, 7, 4, 12][n % 8]) },
            );
      }
      take(
        '*god',
        1,
        (p) => {
          gong(p, 0, 131, 1, 0.8);
          choir(p, 0.06, 262, 0.22, 0.8, 'aa');
          choir(p, 0.34, 392, 0.55, 1);
          p.drops('brass', 2600, 9, 0.35, { dl: 0.45, gap: 0.05, d: 0.2 });
          p.room('hall', 0.4);
        },
        1,
        { wild: 0, rate: semi([0, 2, -3][n % 3]) },
      );
    },
    hit({ take }) {
      take(
        '*god hit',
        0.14,
        (p) => {
          p.struck('brass', 1568, 1, { d: 0.14 });
          p.struck('bell', 3136, 0.4, { d: 0.1 });
        },
        0.7,
        { wild: 0.02 },
      );
    },
  },
];
