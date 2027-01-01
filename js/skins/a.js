// Set A: skins 8 to 21. README.md says how to make one. Names, prices and their order stay as they are
export default [
  { name: 'Ice crystal', need: 3450, rank: 65 },
  { name: 'Neon', need: 7650, rank: 77 },
  { name: 'Pixel', need: 590, rank: 36 },
  { name: 'Hologram', need: 18500, rank: 92 },
  { name: 'Glitch', need: 11500, rank: 84 },
  { name: 'Candy cane', need: 180, rank: 20 },
  { name: 'Chocolate', need: 765, rank: 40 },
  {
    name: 'Donut', need: 255, rank: 24,
    // pink icing runs down over the dough, with sprinkles on it
    color: `float e=(hi-.42)*.5+.07*sin(p.z*9.+.5*sin(t))+.05*sin(p.z*23.+1.)*ms(t*1.3+p.z*3.)+.12*no.y;
      vec3 o=mix(#d98a3a,#f2b867,ns(u*14.)*.6+.3*no.y+.2);
      relief=.03*smoothstep(0.,.07,e);shine=e>0.?.8:.1;
      o=mix(o,#ff6fb5,cut(-e));o=inked(o,e,.012);
      vec2 g=u*5.5,c=floor(g);vec2 f=(fract(g)-.5-.35*(h2(c)-.5))*rot(h1(c)*6.3+sin(t*2.+h1(c)*9.)*.3);
      float d=box(f,vec2(.24,.09),.085);if(e>.05&&h1(c+3.)>.25){o=mix(o,h1(c+7.)<.33?#ffe14a:h1(c+7.)<.66?#4be1ff:#ffffff,cut(d));relief+=.012*smoothstep(.05,-.05,d);}
      return vec4(o,.1);`,
    move: `p+=n*w*.008*sin(t*2.+p.z*5.);`,
    gear: ['a_donut', 'a_donut', 'a_donut'],
    at(o, i, t, b) {
      const a = t * 1.1 + i * 2.1;
      o.position.set(Math.cos(a) * (b.r + .26), b.c + Math.sin(a) * (b.r + .26), b.m + (i - 1) * b.L * .28);
      o.rotation.set(t * 1.7 + i, t * 1.3, 0);
    },
    view: [0, 0, .7],
    // a soft bite, then a sugary ring
    loud: 1,
    sound({ tone, noise, notes }, q) {
      noise('lowpass', 1400, 400, q ? .04 : .09, .45, { q: 3 });
      tone('triangle', 523, 784, q ? .05 : .1, q ? .25 : .3);
      if (!q) notes('sine', 1047, [0, 4, 7], .07, .14, .16, { dl: .08 });
    },
  },
  { name: 'Watermelon', need: 40, rank: 7 },
  { name: 'Pizza', need: 75, rank: 11 },
  { name: 'Slime', need: 1300, rank: 48 },
  { name: 'Jungle vines', need: 1850, rank: 55 },
  { name: 'Cherry blossom', need: 5150, rank: 71 },
  { name: 'Bamboo', need: 395, rank: 30 },
];
