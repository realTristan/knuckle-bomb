// Set S: the skins of the creator program (src/creators.ts) and of the beta testers. cre is what opens it: a creator level,
// or 9 for a fan link. beta is for whoever has the mark of beta.ts. Nothing else opens them. Gear: tools/gear_s.js
const { sin, cos } = Math;

export default [
  {
    name: 'On air',
    cre: 1,
    // a broadcast studio: night blue desk paint, a red stripe, equaliser bars that jump and a red lamp that blinks
    color: `vec2 g=vec2(p.z*13.,0.);float id=floor(g.x),bx=abs(fract(g.x)-.5);
      float lvl=.16+.5*(.5+.5*sin(t*(5.+h1(vec2(id,3.))*6.)+id*1.7))*(.55+.45*ns(vec2(id*.7,t*3.)))+heat*.2;
      vec3 o=mix(#14102e,#2a1f5c,smoothstep(.3,.9,hi));shine=.7;
      float bar=cut((bx-.34)/13.)*cut((hi-lvl)*.3)*step(.08,hi);
      vec3 bc=mix(#35f0ff,#ff3dc8,smoothstep(.22,.6,hi));bc=mix(bc,#ffffff,cut(abs(hi-lvl+.035)*.3-.008));
      bar*=.35+.65*step(.18,fract(hi*14.));o=mix(o,bc,bar);
      float st=(abs(hi-.8)-.09)*.3;o=mix(o,#ff2338,cut(st));o=inked(o,st,.014);
      float on=.45+.55*step(.5,fract(t*.9));vec2 d=vec2((fract(p.z*2.6)-.5)/2.6,(hi-.8)*.3);
      float dot_=length(d)-.028;o=mix(o,#ffffff,cut(dot_));o=inked(o,dot_,.01);
      return vec4(o,.08+max(bar*.8,cut(st)*.5*on));`,
    metal: `mix(#c9ccda,#ff2338,step(.8,fract(p.z*2.2-t*.5)))`,
    gear: ['s_lamp', 's_mic'],
    at(o, i, t, b) {
      if (!i) {
        b.sit(o, 0.3, 0, 0.005);
        const s = 1.25 + 0.08 * sin(t * 5.6);
        return o.scale.set(s, s, s);
      }
      b.sit(o, 0.62, 1.5, 0.03 + 0.008 * cos(t * 3));
      o.rotateY(1.57);
      o.scale.setScalar(1.4);
    },
    view: [0.2, 0.06, 0.6],
    // a studio jingle: ba-ding
    loud: [0.8, 1],
    sound({ take, semi }, q, n) {
      const ding = (p, t, f, v) => p.struck('bell', f, v, { dl: t, d: 0.18 });
      if (q) {
        return take('*onair q', 0.08, (p) => ding(p, 0, 880, 0.8), 0.6, { rate: semi([0, 4, 7, 12][n % 4]) });
      }
      take('*onair', 0.5, (p) => {
        ding(p, 0, 660, 1);
        ding(p, 0.14, 990, 0.9);
      });
    },
  },
  {
    name: 'Fan club',
    cre: 9,
    // cheerful and simple: a pink foam finger look, yellow hearts in rows
    color: `vec2 g=u*6.+vec2(0.,t*.25);g.x+=.5*mod(floor(g.y),2.);vec2 h=(fract(g)-.5)*2.;h.x=abs(h.x);
      float d=(length(h-vec2(.22,.1))-.28);d=min(d,max(h.x*.72+(-h.y)*.7-.34,h.y-.14));d/=12.;
      vec3 o=mix(#ff5fa8,#ff8cc4,smoothstep(.3,.8,hi));o=mix(o,#ffe14a,cut(d));o=inked(o,d,.009);shine=.4;
      return vec4(o,.14);`,
    metal: `#4be1ff`,
    // yay
    loud: [0.8, 1],
    sound({ take, semi }, q, n) {
      take('*fan', 0.09, (p) => p.tone('triangle', 620, 930, 0.07, 0.9), q ? 0.6 : 1, {
        rate: semi([0, 5, 7, 5][n % 4]),
      });
    },
  },
  {
    name: 'Prototype',
    beta: true,
    // the first one ever built: bare brushed steel with rivets, blueprint lines that glow with a light running along
    // them, hazard stripes, grey tape holding it together and a label somebody wrote by hand
    color: `vec3 o=mix(#737b8c,#b4bccd,smoothstep(.15,.85,hi));shine=.9;
      o*=.93+.1*ns(vec2(q.x*4.,q.y*70.));
      float sx=(abs(fract(q.x*1.55+.2)-.5))/1.55;o=mix(o,#3a4056,cut(sx-.006));o=mix(o,#d6dcea,cut(abs(sx-.012)-.003));
      float rv=length(vec2(sx-.04,(fract(q.y*8.+.25)-.5)/8.))-.015;o=mix(o,#4d5468,cut(rv));
      o=mix(o,#e4eaf6,cut(length(vec2(sx-.036,(fract(q.y*8.+.25)-.5)/8.-.004))-.006));
      vec2 c=vec2((fract(q.x*.85+.1)-.5)/.85,q.y-.02);float r=length(c);
      float ln=min(abs(r-.13)-.0055,abs(r-.062)-.0045);
      ln=min(ln,max(min(abs(c.x),abs(c.y))-.0035,r-.175));
      float long_=min(abs(q.y-.115)-.0045,abs(q.y+.105)-.004);
      ln=min(ln,max(long_,.22-abs(fract(q.x*7.)-.5)));
      ln=min(ln,max((abs(fract(q.x*9.)-.5))/9.-.004,abs(q.y+.127)-.022));
      float run=pow(ms(q.x*5.-t*4.),4.),glow=cut(ln);
      o=mix(o,mix(#15b8ff,#e8feff,run),glow);
      float hz=(abs(fract(q.x*.62+.72)-.5))/.62-.085;
      float st=(abs(fract((q.x+q.y)*9.)-.5)-.25)/12.7;
      o=mix(o,mix(#ffc414,#221c30,cut(st)),cut(hz));o=inked(o,hz,.012);glow*=1.-cut(hz);
      float zig=.007*abs(fract(q.y*34.)-.5);
      float tp=(abs(fract(q.x*.8-q.y*.75+.33)-.5))/.8-.05+zig;
      vec3 tape=mix(#9aa0ad,#c9ced9,ns(vec2((q.x+q.y)*50.,(q.x-q.y)*6.)))*(.9+.1*step(.5,fract((q.x+q.y)*38.)));
      o=mix(o,tape,cut(tp));o=inked(o,tp,.008);glow*=1.-cut(tp);
      vec2 l=vec2((fract(q.x*.74+.43)-.5)/.74,q.y-.005);l=rot(.09)*l;
      float lab=box(l,vec2(.15,.062),.006)+.006*abs(fract(l.y*38.)-.5)*step(.12,abs(l.x));
      o=mix(o,#fff3cf,cut(lab));o=inked(o,lab,.009);
      float w1=abs(l.y-.019-.014*sin(l.x*96.)*(.6+.4*sin(l.x*37.)))-.0048;w1=max(w1,abs(l.x+.01)-.105);
      float w2=abs(l.y+.022-.007*sin(l.x*130.+1.))-.0042;w2=max(w2,abs(l.x-.015)-.07);
      float ink_=cut(min(w1,w2))*cut(lab+.004);o=mix(o,#2a2348,ink_);glow*=1.-cut(lab);
      return vec4(o,.06+glow*(.35+.55*run));`,
    metal: `mix(mix(#8d95a8,#aab2c4,ns(vec2(p.z*30.,p.y*4.))),mix(#ffc414,#221c30,step(.5,fract((p.z+p.y)*8.))),step(.8,fract(p.z*.9+.3)))`,
    gear: ['s_pack', 's_gauge', 's_needle', 's_aerial'],
    at(o, i, t, b) {
      if (!i) {
        // a battery taped to the side, humming
        b.sit(o, 0.42, -1.5, 0.012);
        return o.scale.setScalar(1.25 + 0.012 * sin(t * 31));
      }
      if (i < 3) {
        b.sit(o, 0.33, 0.55, 0.004);
        o.scale.setScalar(1.3);
        if (i == 2) {
          // the needle is never sure
          o.rotateX(0.55 * sin(t * 2.3) + 0.25 * sin(t * 7.1) - 0.1);
        }
        return;
      }
      b.sit(o, 0.17, 0.25, 0);
      o.rotation.set(0.07 * sin(t * 5.3), 0, 0.5 + 0.1 * sin(t * 3.7));
      o.scale.setScalar(1.2);
    },
    view: [0.15, 0.08, 0.6],
    // a workshop: a ratchet click and a little beep
    loud: [0.8, 1],
    sound({ take, semi }, q, n) {
      if (q) {
        return take('*proto q', 0.08, (p) => p.tone('square', 1180, 1180, 0.04, 0.35), 0.6, {
          rate: semi([0, 3, 0, 7][n % 4]),
        });
      }
      take('*proto', 0.5, (p) => {
        for (let i = 0; i < 4; i++) {
          p.struck('wood', 1500 + i * 130, 0.6, { dl: i * 0.045, d: 0.025, hard: 2 });
        }
        p.tone('square', 880, 880, 0.06, 0.45, { dl: 0.2 });
        p.tone('square', 1320, 1320, 0.09, 0.45, { dl: 0.28 });
      });
    },
  },
];
