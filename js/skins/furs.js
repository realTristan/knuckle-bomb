// Patterns a monke wears instead of an outfit: they run over the fur and the clothes of every monke. core.js says who wears
// which (FITS). Most are weapon skins (README.md here has the fields), some are changed a little so they sit right on a body.
// hi is 0 at the feet and 1 at the top of a tall hat, u lies flat on the side that is looked at.
// Nobody can pick these for a weapon, and their number is not sent, so this list can change freely.
import first from './first.js';
import b from './b.js';
import c from './c.js';
import a from './a.js';
import { SEASON_FURS } from '../season.js';

const from = (name, o) => ({ ...[...first, ...a, ...b, ...c].find(s => s.name == name), ...o });
// the same code with a few pieces of it exchanged
const but = (name, pairs, o) => { const s = from(name); for (const [x, y] of pairs) s.color = s.color.replace(x, y); return { ...s, ...o }; };
// shapes made for a gun are small on somebody three metres tall
const grow = (k, s) => ({ ...s, color: `p*=${k.toFixed(2)};q*=${k.toFixed(2)};${s.own ? '' : `u*=${k.toFixed(2)};`}` + s.color });

export const FURS = [
  // laid flat on the body instead of along a barrel, and always as hot as a gun that has been firing
  but('Lava', [['q*4.', 'u*3.2'], ['.12*heat', '.07']], { own: 0 }),
  grow(.6, from('Candy cane')),
  {
    // wide and narrow stripes wander, and every few seconds a pink shiver runs up from the feet
    name: 'Zebra',
    color: `float w=ns(u*2.3+vec2(0.,t*.1))*1.5+.5*ns(u*6.),v=(p.y*1.25+abs(p.x)*.9+w*.42)*3.1,f=abs(fract(v)-.5),d=f-.24-.09*sin(floor(v)*2.3);
      vec3 o=mix(#fffaf0,#201830,cut(d/3.1));
      float s=fract(t*.22)*1.7-.3,k=1.-smoothstep(0.,.16,abs(hi-s-.05*w));o=mix(o,mix(#ff5fb0,#7c2cff,step(d,0.)),k*.9);
      relief=.012*smoothstep(-.05,.05,d);return vec4(o,.12+.5*k);`,
  },
  {
    // rings fill and open like they breathe. Two shades of warm fur underneath
    name: 'Leopard',
    color: `vec2 g=u*4.3+.12*vec2(sin(u.y*9.+t),cos(u.x*8.-t));vec4 v=vor(g,0.);vec2 c=v.zw,f=g-c-.5-.4*sin(6.28*h2(c));
      vec3 o=mix(#ffd27a,#f59a25,smoothstep(.15,.8,hi+.15*ns(u*7.)));
      float r=length(f)+.07*(ns(g*3.)-.5)*2.,a=atan(f.y,f.x),R=.24+.05*sin(t*1.6+h1(c)*20.),gap=step(.72,fract(a*.318+h1(c)+.25*ns(c+3.)));
      o=mix(o,#c9641b,cut((r-R+.07)*.25));o=mix(o,#2b1830,cut((abs(r-R)-.07)*.25)*(1.-gap));
      vec2 m=fract(g*2.3)-.5;o=mix(o,#2b1830,step(.8,h1(floor(g*2.3)))*cut((length(m)-.2)*.1)*step(R+.14,r));
      relief=.008*cut((abs(r-R)-.06)*.25);return vec4(o,.12);`,
  },
  {
    // six colours turn round the belly, with the folds of the cloth still in them
    name: 'Tie dye',
    color: `vec2 d=vec2(p.x,p.y-1.15);float r=length(d)+.05*ns(u*9.),a=atan(d.y,d.x),v=a*.9549+log(max(r,.06))*2.1-t*.45+.55*ns(u*3.5),k=fract(v/6.)*6.,i=floor(k),f=fract(k);
      vec3 A=i<1.?#ff3d7f:i<2.?#ff9a2e:i<3.?#ffe14a:i<4.?#3fd67a:i<5.?#38b6ff:#9a55ff,B=i<1.?#ff9a2e:i<2.?#ffe14a:i<3.?#3fd67a:i<4.?#38b6ff:i<5.?#9a55ff:#ff3d7f;
      vec3 o=mix(A,B,smoothstep(.55,1.,f+.25*(ns(u*12.)-.5)));float w=abs(f-.12+.16*(ns(u*15.+4.)-.5));o=mix(#fffdf5,o,smoothstep(.02,.13,w));
      relief=.02*sin(r*38.+3.*ns(u*5.))*smoothstep(.9,.1,r);return vec4(o,.16);`,
  },
  grow(.7, from('Tiger stripe')),
  grow(.8, from('Comic book')),
  grow(.62, from('Rainbow')),
  grow(.7, from('Ice crystal')),
  grow(.75, from('Slime')),
  grow(.7, from('Neon')),
  // the jumps of the gun version would throw the fur over the face
  grow(.75, from('Glitch', { move: 'float y=floor(p.y*9.),f=floor(t*9.),r=h1(vec2(y,f));p.x+=w*step(.86,r)*(h1(vec2(f,y+2.))-.5)*.07;' })),
  but('Galaxy', [['vec2 u=sc*1.4+p.zy*1.5;', 'u=sc*.7+u*1.1;']], { own: 0 }),
  but('Liquid gold', [['q.x*7.', 'u.x*3.+u.y*5.'], ['q*3.', 'u*2.'], ['q.x*.35+q.y*.2', 'u.x*.2+u.y*.35'], ['vec3(.86,.45,.05),vec3(1.,.83,.2)', '#b8600a,#ffb51a'], ['vec3(1.,.98,.75)', '#ffe37a'], ['o,.5', 'o,.25']], { own: 0, move: '' }),
  grow(.7, from('Aurora')),
  {
    // holes all over, each with its burning ring, and what is left of the light going round and in
    name: 'Black hole',
    color: `vec2 g=u*1.18+vec2(.5,.35);g.x+=.5*mod(floor(g.y),2.);vec2 c=floor(g),d=rot(.35)*(fract(g)-.5);float r=length(d),a=atan(d.y,d.x),k=log(max(r,.02));
      float s=a/6.2832+k*.5-t*.12+h1(c),arm=abs(fract(s*3.)-.5);
      vec3 o=#241052;o=mix(o,#6a2ab8,cut((arm-.2)*.07)*(1.-smoothstep(.3,.62,r)));o=mix(o,#e044b0,cut((arm-.07)*.07)*(1.-smoothstep(.28,.55,r)));
      vec2 st=vec2(s*15.,k*4.+t*.9),sc2=floor(st),sf=fract(st)-.5;o=mix(o,#ffe9b0,step(.8,h1(vec2(mod(sc2.x,15.),sc2.y)))*cut((length(sf*vec2(1.,.45))-.14)*.04));
      vec2 e=vec2(d.x,d.y*2.7);float w=length(e),disc=max(w-.44,.21-w);vec3 m=w<.28?#fff0a0:w<.36?#ffa21f:#f0365a;
      if(d.y>=0.)o=mix(o,m,cut(disc*.5));
      o=mix(o,#ff8a22,cut((r-.225)*.5));o=mix(o,#fff3b0,cut((r-.19)*.5));o=mix(o,#04020a,cut((r-.16)*.5));
      if(d.y<0.)o=mix(o,m,cut(disc*.5));
      relief=-.03*(1.-smoothstep(0.,.3,r));return vec4(o,.9);`,
  },
  grow(.75, from('Chrome')),
];

// Some furs get a drawing of their own over the pattern, big enough to read from across a yard, and something for the hat
// (hi is near 1 up there). It is a block of code ahead of the skin's own, which leaves early where it draws
const over = (name, code) => { const s = FURS.find(x => x.name == name); s.color = `{${code}}\n` + s.color; };
// the top of every hat is a crater that has boiled over
over('Lava', `float d=hi-.875-.035*sin(p.x*13.+1.)-.022*sin(p.z*19.)+.05*pow(ms(p.x*23.+p.z*17.),6.);
  if(d>0.){float c=ns(vec2(p.x*9.+t*.6,p.z*9.-t*.4));vec3 o=mix(#ff3a08,#ffb21f,step(.42,c));o=mix(o,#fff3a8,step(.68,c));o=mix(#2a0c14,o,cut(-d+.014));return vec4(o,.95);}`);
// ringed planets and fat twinkling stars
over('Galaxy', `vec2 g=u*1.75+vec2(.2,.35);g.x+=.5*mod(floor(g.y),2.);vec2 c=floor(g),d=fract(g)-.5;float h=h1(c+2.);
  if(h>.55){float body=length(d)-.19;vec2 e=rot(.4)*d;float ring=abs(length(vec2(e.x,e.y*3.))-.33)-.05;bool nf=e.y<0.;
    if(ring<0.&&(nf||body>0.))return vec4(#fff1a0,.92);
    if(body<0.)return vec4(mix(#ff8fd0,#ffd27a,step(.5,fract(e.y*8.+h*5.))),.75);}
  else if(h>.2){vec2 a=abs(d);float s=sqrt(a.x)+sqrt(a.y)-.5-.08*sin(t*3.+h*40.);if(s<0.)return vec4(mix(#ffffff,#8ffaff,step(.38,h)),.95);}`);

// the furs of the seasons: one of those above in other colours
const OWN = { Zebra: ['#fffaf0', '#201830', '#ff5fb0', '#7c2cff'], Leopard: ['#ffd27a', '#f59a25', '#c9641b', '#2b1830'], 'Tie dye': ['#ff3d7f', '#ff9a2e', '#ffe14a', '#3fd67a', '#38b6ff', '#9a55ff', '#fffdf5'] };
for (const [name, base, to] of SEASON_FURS) {
  const s = FURS.find(x => x.name == base);
  FURS.push({ ...s, name, color: s.color.replace(/#[0-9a-f]{6}/g, h => to[OWN[base].indexOf(h)] || h) });
}
