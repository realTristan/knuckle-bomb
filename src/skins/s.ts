// Set S: the skins of the creator program (js/creators.js). cre is what opens it: a creator level, or 9 for a fan
// link. Nothing else does. The gear is modelled in tools/gear_s.js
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
];
