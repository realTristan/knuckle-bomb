// Patterns for the fur outfits. core.js says who wears which (FITS). A pattern is a weapon skin's `color` (README.md here) that
// only ever lands on the fur: the clothes, gloves, shoes, hat, jetpack and moustache take the four plain colours of `wear`
// (main, dark, light, accent, marked in tools/bodies.js). All of it is worked out from the place in metres, so there is no seam
// anywhere. Nobody can pick these for a weapon, and their number is not sent, so this list can change freely.
import { SEASON_FURS } from '../season.ts';

// noise and cells in 3D. cells gives: how far to the nearest point, how far from the border, its number, and cellAt the way to it
const help = `float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 cellAt;
vec3 cells(vec3 x){vec3 n=floor(x-.5);float a=8.,b=8.,id=0.;for(int k=0;k<8;k++){vec3 g=n+vec3(k&1,(k>>1)&1,(k>>2)&1),o=g+.5+.5*(vec3(h3(g),h3(g+19.1),h3(g+47.3))-.5);float d=length(o-x);if(d<a){b=a;a=d;id=h3(g+7.7);cellAt=x-o;}else if(d<b)b=d;}return vec3(a,b-a,id);}
`;
const fur = (name, wear, color) => ({ name, wear, help, color });

export const FURS = [
  // black rock, split into big plates with fire between them
  fur(
    'Lava',
    ['#d93a14', '#2a1420', '#ffd24a', '#ffb01f'],
    `vec3 v=cells(p*3.1+.12*n3(p*7.));float w=.11+.03*sin(t*1.6+v.z*20.),e=cut((v.y-w)/6.2);
      vec3 hot=v.y<w*.3?#ffe97a:v.y<w*.65?#ffa018:#ff4308,o=mix(mix(#2c1622,#46222c,step(.5,v.z)),hot,e);
      relief=.03*smoothstep(w,w+.2,v.y);return vec4(o,.05+.9*e);`,
  ),
  // wide stripes that meet in the middle, and every few seconds a pink shiver runs up them
  fur(
    'Zebra',
    ['#ff5fb0', '#201830', '#fffaf0', '#7c2cff'],
    `float v=(p.y+abs(p.x)*.55-abs(p.z)*.2+.2*n3(p*2.6))*3.7,d=(abs(fract(v)-.5)-.23)/3.7;
      vec3 o=mix(#fffaf0,#201830,cut(d));
      float s=fract(t*.13)*6.-1.5,k=cut(abs(p.y-s)-.12)*cut(d);o=mix(o,#ff5fb0,k);
      return vec4(o,.14+.4*k);`,
  ),
  // broad red twists with a thin green one between them
  fur(
    'Candy cane',
    ['#2fb457', '#16693a', '#fff8f4', '#f02345'],
    `float s=fract((p.y+p.x*.6+p.z*.6)*1.9-t*.12),d=(abs(s-.28)-.24)/1.9,g=(abs(s-.76)-.06)/1.9;
      vec3 o=mix(#fff8f4,#f02345,cut(d));o=mix(o,#2fb457,cut(g));shine=.9;return vec4(o,.12);`,
  ),
  // one big spiral from the chest, white where the string was
  fur(
    'Tie dye',
    ['#fffdf5', '#9a55ff', '#ffe14a', '#ff3d7f'],
    `vec2 d=vec2(p.x+.08,p.y-1.9);float r=length(d),v=atan(d.y,d.x)*.9549+log(r+.25)*4.2-t*.3+.5*n3(p*3.),k=mod(v,6.),i=floor(k),f=fract(k);
      vec3 o=i<1.?#ff3d7f:i<2.?#ff9a2e:i<3.?#ffe14a:i<4.?#3fd67a:i<5.?#38b6ff:#9a55ff;
      o=mix(o,#fffdf5,cut((min(f,1.-f)-.07-.08*(n3(p*9.)-.5))/3.));return vec4(o,.18);`,
  ),
  // black claws of stripes that thin to a point
  fur(
    'Tiger stripe',
    ['#2b2440', '#171024', '#fff4e2', '#ff3b2a'],
    `float v=(p.y+.1*sin(p.x*6.+1.)+.2*n3(p*2.4))*3.9,w=.04+.42*smoothstep(.25,.75,n3(vec3(p.x*2.6,floor(v)*5.3,p.z*2.6))),d=(abs(fract(v)-.5)-w*.62)/3.9;
      vec3 o=mix(#ff6a0e,#ffa62a,smoothstep(.5,2.6,p.y));o=mix(o,#221428,cut(d));relief=.008*(1.-cut(d));return vec4(o,.1);`,
  ),
  // a printed page: big red dots that swell towards the feet, and white bursts
  fur(
    'Comic book',
    ['#2a5fe0', '#1c1230', '#ffffff', '#ff2b3a'],
    `vec3 g=p*7.5;g.xz=rot(.6)*g.xz;float dt=length(fract(g)-.5)-(.52-.16*smoothstep(.6,2.8,p.y));
      vec3 o=mix(#ffdf1f,#ff3a2e,cut(dt/7.5));
      vec3 v=cells(p*1.55+3.1),e=cellAt-no*dot(cellAt,no);float r=length(e),a=atan(e.y,e.x+e.z),b=r-.2-.12*abs(fract(a*1.4324+v.z*3.)-.5)*2.-.012*sin(t*4.+v.z*30.);
      if(v.z>.35&&v.x<.55){o=mix(o,#1c1230,cut((b-.06)/1.55));o=mix(o,#ffffff,cut(b/1.55));o=mix(o,#1fa8ff,cut((r-.1)/1.55));}
      return vec4(o,.35);`,
  ),
  // six broad bands that roll slowly down
  fur(
    'Rainbow',
    ['#fffdf5', '#4a36c8', '#ffffff', '#ffd23a'],
    `float v=(p.y+.09*sin(p.x*4.+t*.8)+.07*sin(p.z*4.5))*3.1+t*.22,k=mod(v,6.),i=floor(k),f=fract(k);
      vec3 o=i<1.?#8d4dff:i<2.?#2fb0ff:i<3.?#35d85a:i<4.?#ffe03a:i<5.?#ff922e:#ff3350;
      o=mix(o,#ffffff,cut((abs(f-.5)-.05)/3.1)*.45);shine=.8;return vec4(o,.22);`,
  ),
  // open rings with a darker middle, and small dots in the room between
  fur(
    'Leopard',
    ['#2b1830', '#2b1830', '#ffd27a', '#c9641b'],
    `vec3 v=cells(p*3.2);float r=v.x+.09*(n3(p*8.)-.5),R=.34+.07*(v.z-.5),gap=step(.64,n3(p*5.5+11.));
      vec3 o=mix(#f59a25,#ffd27a,smoothstep(1.6,2.9,p.y)*.7);o=mix(o,#c9641b,cut((r-R)/3.2));
      o=mix(o,#2b1830,cut((abs(r-R)-.09)/3.2)*(1.-gap));
      o=mix(o,#2b1830,cut((length(fract(p*6.+.3)-.5)-.24)/6.)*step(R+.18,r));return vec4(o,.12);`,
  ),
  // big cut facets with white edges, snow on whatever is on top
  fur(
    'Ice crystal',
    ['#1d58b8', '#12306e', '#f6fdff', '#7fe8ff'],
    `vec3 v=cells(p*3.4);float r=v.z;vec3 o=r<.33?#1f7ad8:r<.66?#3fa8f4:#86dcff;
      o=mix(o,#f6fdff,cut((v.y-.07)/6.8));o=mix(o,#ffffff,cut((v.x-.16)/3.4)*step(.7,fract(r*7.+t*.25)));
      float e=2.5+.1*sin(p.x*9.)+.08*sin(p.z*13.)-p.y;o=mix(o,#f6fdff,cut(e));shine=1.;relief=.02*v.y;return vec4(o,.22);`,
  ),
  // green goo: fat bubbles that rise, and a lighter lot poured over the head
  fur(
    'Slime',
    ['#5a2aa0', '#2e1660', '#d4ff8a', '#ff8a1e'],
    `vec3 o=mix(#1f9a1d,#6fe02a,smoothstep(.2,2.,p.y));
      vec3 v=cells(p*3.-vec3(0.,t*.25,0.));float d=v.x-.18-.16*v.z;
      o=mix(o,#145c1c,cut((d-.045)/3.));o=mix(o,#a8f53c,cut(d/3.));o=mix(o,#ffffff,cut((length(cellAt-vec3(-.09,.1,.12))-.09)/3.));
      float e=2.25+.16*sin(p.x*8.+1.)*sin(p.z*6.)+.06*sin(p.x*19.+t)-p.y;o=mix(o,#145c1c,cut(e-.035));o=mix(o,#d4ff8a,cut(e));
      relief=.02*(1.-cut(e));shine=1.;return vec4(o,.28);`,
  ),
  // dark fur with tubes of light bent round it, pink and blue in turn
  fur(
    'Neon',
    ['#ff2fc0', '#1b0f38', '#25eaff', '#ffe93a'],
    `float v=(p.y+.28*n3(p*2.2))*3.6,i=floor(v),d=(abs(fract(v)-.5)-.1)/3.6,core=(abs(fract(v)-.5)-.035)/3.6;
      vec3 a=mod(i,2.)<.5?#ff2fc0:#25eaff,o=mix(#1a0c36,a*.4,1.-smoothstep(0.,.07,d));
      float pu=.75+.25*sin(p.x*3.+p.z*3.-t*3.+i);o=mix(o,a*pu,cut(d));o=mix(o,#ffffff,cut(core)*.7);
      return vec4(o,.4+.55*cut(d));`,
  ),
  // broken picture lines that jump to a new place twice a second
  fur(
    'Glitch',
    ['#2c2752', '#14102a', '#1ff4ff', '#ff2fd0'],
    `float row=floor(p.y*8.),f=floor(t*2.+h1(vec2(row,3.))),sh=h1(vec2(row,f));vec3 c=floor(vec3((p.x+sh)*2.6,row,(p.z+sh)*2.6));float r=h3(c+f*7.);
      vec3 o=mod(row,2.)<.5?#4a2f9a:#3a2280;if(r>.62)o=#ff2fd0;if(r>.76)o=#1ff4ff;if(r>.9)o=#f4ff3a;if(r>.96)o=#ffffff;
      return vec4(o,.55);`,
  ),
  // clouds of colour, fat stars that twinkle and a few ringed planets
  fur(
    'Galaxy',
    ['#f4f1ff', '#2a1760', '#ffffff', '#ff8fd0'],
    `float a=n3(p*1.7+vec3(0.,t*.06,0.))*.75+.25*n3(p*4.5);
      vec3 o=a<.4?#190c4a:a<.52?#36167e:a<.64?#7a26b8:a<.74?#e044a8:#38b6ff;
      vec3 s=cells(p*6.);o=mix(o,#ffffff,cut((s.x-.13-.07*sin(t*2.+s.z*40.))/6.)*step(.62,s.z));
      vec3 v=cells(p*1.6+5.),e=cellAt-no*dot(cellAt,no);if(v.z>.5){float body=length(e)-.2,ring=abs(length(vec2(length(e.xz)*sign(e.x+e.z),(e.y+(e.x-e.z)*.3)*2.8))-.34)-.05;if(e.y+(e.x-e.z)*.3>0.&&body<0.)ring=1.;
        o=mix(o,#1c1230,cut((min(body,ring)-.035)/1.6));o=mix(o,mix(#ff8a3a,#ffd27a,step(.5,fract(e.y*9.))),cut(body/1.6));o=mix(o,#fff1a0,cut(ring/1.6));}
      return vec4(o,.8);`,
  ),
  // polished gold: broad soft waves, a few bright glints
  fur(
    'Liquid gold',
    ['#6a1236', '#33081c', '#fff0b0', '#ffc83d'],
    `float w=sin(p.y*7.+p.x*3.5+p.z*2.+2.6*n3(p*2.)-t*.7);
      vec3 o=w<-.45?#c46a06:w<.35?#f5a60c:w<.86?#ffc92a:#fff0a0;
      vec3 s=cells(p*4.);float k=max(0.,sin(t*1.8+s.z*40.)),a=length(cellAt)+14.*min(abs(cellAt.y),abs(cellAt.x+cellAt.z))*length(cellAt);
      o=mix(o,#fffdf0,cut((a-.4*k)/4.)*step(.6,s.z)*step(.1,k));shine=1.;relief=.014*w;return vec4(o,.28);`,
  ),
  // a night sky with two curtains of light hung round it
  fur(
    'Aurora',
    ['#24347e', '#0c1238', '#dff2ff', '#3dff95'],
    `float X=p.x*1.3+p.z;vec3 o=#101a52;vec3 s=cells(p*6.);o=mix(o,#ffffff,cut((s.x-.1)/6.)*step(.75,s.z));
      for(int i=0;i<5;i++){float a=float(i),v=p.y-(.35+a*.75)-.16*sin(X*3.4+t*(.6-a*.15)+a*2.)-.06*sin(X*8.-t),l=.45+.3*n3(vec3(X*7.,a*9.,t*.5));
        if(v>0.&&v<l){float k=v/l;o=k<.14?#eaffd8:k<.42?#3dff95:k<.7?#1fb8d8:#8a3ff0;}}
      return vec4(o,.85);`,
  ),
  // holes in the dark, each with a burning ring and rings of light falling in
  fur(
    'Black hole',
    ['#ff8a22', '#1a0c34', '#fff3b0', '#e044b0'],
    `vec3 v=cells(p*1.75+1.3);float r=v.x;vec3 o=#221048;
      o=mix(o,#7a2cc0,cut((abs(fract(r*5.+t*.35)-.5)-.17)/8.75)*(1.-smoothstep(.45,.75,r)));
      o=mix(o,#f0365a,cut((r-.36)/1.75));o=mix(o,#ff9a1e,cut((r-.31)/1.75));o=mix(o,#fff3b0,cut((r-.26)/1.75));o=mix(o,#04020a,cut((r-.22)/1.75));
      relief=-.03*(1.-smoothstep(.1,.4,r));return vec4(o,.8);`,
  ),
  // a liquid mirror: sky above, a dark horizon, violet ground below
  fur(
    'Chrome',
    ['#2a3052', '#141830', '#d4eeff', '#3f8dff'],
    `float v=no.y*.8+1.1*(n3(p*2.1+vec3(0.,t*.2,0.))-.5)+.22*sin(p.y*5.-t*.6)+.16;
      vec3 o=v>.62?#ffffff:v>.36?#d4eeff:v>.14?#8cc6ff:v>.01?#3f78d0:v>-.13?#111633:v>-.34?#6a4fb0:v>-.6?#b8a8f0:#f2eeff;
      shine=1.;return vec4(o,.5);`,
  ),
];

// the furs of the seasons: one of those above in other colours
const OWN = {
  Zebra: ['#fffaf0', '#201830', '#ff5fb0', '#7c2cff'],
  Leopard: ['#ffd27a', '#f59a25', '#c9641b', '#2b1830'],
  'Tie dye': ['#ff3d7f', '#ff9a2e', '#ffe14a', '#3fd67a', '#38b6ff', '#9a55ff', '#fffdf5'],
};
for (const [name, base, to] of SEASON_FURS) {
  const s = FURS.find((x) => x.name == base),
    swap = (h) => to[OWN[base as string].indexOf(h)] || h;
  FURS.push({ ...s, name, wear: s.wear.map(swap), color: s.color.replace(/#[0-9a-f]{6}/g, swap) });
}
