// Set B: skins 22 to 35. README.md says how to make one. The gear is modelled in tools/gear_b.js
const TAU = Math.PI * 2;
// 0 to 1 and round again, each piece at its own time
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
// in and out at the ends of its time
const ends = (k, f = 8) => Math.max(.001, Math.min(1, k * f, (1 - k) * f));
const orbit = (o, a, r, b, z) => o.position.set(Math.cos(a) * r, b.c + Math.sin(a) * r, z);

export default [
  {
    name: 'Honeycomb', need: 1150, rank: 46,
    // honey slops about in cells of wax. In the dark ones lives a bee that looks out
    help: `vec4 hex(vec2 p){vec2 s=vec2(1.,1.732),a=mod(p,s)-s*.5,b=mod(p-s*.5,s)-s*.5,g=dot(a,a)<dot(b,b)?a:b,k=abs(g);return vec4(g.x,g.y,.5-max(dot(k,s*.5),k.x),h1(floor((p-g)*2.+.5)));}`,
    color: `vec4 c=hex(u*4.6+vec2(0.,.3));vec2 g=c.xy;float e=c.z,r=c.w,l=g.y-.16*sin(t*.9+r*30.)-.05*sin(t*3.+g.x*7.+r*9.);
      vec3 o=mix(#e87700,#ffb21c,smoothstep(-.5,.1,g.y));shine=1.;
      o=mix(o,#ffe27a,cut(abs(l-.02)-.03));o=mix(o,#8a3c08,cut(-l+.02));
      o=mix(o,#fff6c8,cut(length((g-vec2(-.17,-.1))*vec2(1.,.6))-.05));
      float home=step(.66,r),k=smoothstep(.1,.7,ms(t*1.1+r*50.));vec2 f=g+vec2(.05*sin(t*2.3+r*9.),.62*(1.-k));
      vec3 h=mix(#3b1606,#ffc81f,cut(length(f)-.27));h=mix(h,#2b1420,cut(abs(f.y-.19)-.045)*cut(length(f)-.27));h=inked(h,length(f)-.27,.05);
      vec2 y=vec2(abs(f.x)-.11,f.y+.01);h=mix(h,#2b1420,cut(length(y)-.085));h=mix(h,#ffffff,cut(length(y-vec2(.02,.03))-.03));
      o=mix(o,h,home);relief=.03*(1.-smoothstep(.05,.14,e));
      o=mix(o,mix(#ffd75e,#fff0a8,ms(u.x*5.-t*2.5)),cut(e-.085));o=inked(o,e-.095,.035);
      return vec4(o,.18);`,
    metal: `mix(base,#ffb62e,.6)`,
    gear: ['b_bee', 'b_bee', 'b_bee', 'b_dipper', 'b_hdrip', 'b_hdrip'],
    at(o, i, t, b) {
      if (i == 3) { b.sit(o, .2, .3, 0); o.rotateZ(.1 * Math.sin(t * 2)); o.rotateY(t * .8); return; }
      if (i > 3) {
        const k = turn(t, .27, i, 2), s = k < .7 ? k / .7 : 1, f = Math.max(0, k - .76);
        b.sit(o, i == 4 ? .3 : .68, Math.PI, -.02); o.rotation.set(0, 0, 0);
        o.scale.set(.5 + .5 * s, .2 + 1.1 * s, .5 + .5 * s).multiplyScalar(k > .97 ? .001 : 1); o.position.y -= f * f * 12;
        return;
      }
      // out of its cell, a round through the air, back in again
      const k = turn(t, .16, i, 3), out = k < .12 ? k / .12 : k > .88 ? (1 - k) / .12 : 1, a = (k - .12) / .76 * TAU * (i % 2 ? 1 : -1), fly = k > .2 && k < .8 ? 1 : 0;
      b.sit(o, [.42, .72, .12][i], [.5, -.5, -.35][i], -.12 + .12 * out);
      const u = Math.sin(Math.min(1, Math.max(0, (k - .12) / .76)) * Math.PI);
      o.position.y += u * .3 + fly * .03 * Math.sin(t * 9 + i); o.position.x += Math.sin(a) * .2 * u; o.position.z += (1 - Math.cos(a)) * .09;
      o.rotateY(a + i * 2); o.scale.setScalar(1.35); o.rotateZ(fly * .22 * Math.sin(t * 46 + i) + (1 - fly) * .1 * Math.sin(t * 14));
    },
    view: [0, 0, .7],
    // wings that buzz, and a thick plop
    loud: 1,
    sound({ tone, noise, rr }, q) {
      tone('sawtooth', rr(215, 250), 190, q ? .06 : .3, q ? .3 : .34, { lp: 1500, vib: [38, 46] });
      if (q) return;
      tone('sawtooth', 330, 262, .22, .16, { lp: 2200, vib: [31, 60], dl: .06, a: .03 });
      tone('sine', 120, 300, .09, .5, { dl: .02 }); noise('lowpass', 900, 260, .1, .4, { q: 7, dl: .09 });
    },
  },
  {
    name: 'Wood and rope', need: 55, rank: 9,
    // old planks lashed together. Two knots in the wood are eyes, and they are tired of the woodpecker
    color: `float y=u.y*4.8+.2,c=floor(y),f=fract(y)-.5,x=u.x*1.15+h1(vec2(c,3.)),n=floor(x),fx=(fract(x)-.5)/1.15,fy=f/4.8,id=h1(vec2(c,n));
      vec2 k=vec2(fx+(id-.5)*.3,fy);float kn=length(k*vec2(.62,1.)),eye=step(.35,id);
      float w=k.y*(1.-.75*exp(-kn*kn*130.))*8.+.1*sin(u.x*9.+id*20.)+.05*sin(u.x*23.+t*.4);
      vec3 o=mix(#a5622a,#dc9a4e,id);o=mix(o,o*.66,cut(abs(fract(w*3.4+id)-.5)/20.-.006));
      float open=smoothstep(.0,.3,sin(t*1.7+id*30.)+.75),d=length(k*vec2(.75,1.))-.068;
      vec2 v=k-vec2(.022*sin(t*.9+id*9.),0.);vec3 i=mix(#fff0c0,#ff9a1f,cut(length(v)-.036));i=mix(i,INKC,cut(length(v)-.019));i=mix(i,#ffffff,cut(length(v-vec2(.011,.011))-.008));
      i=mix(#7a4218,i,cut(k.y-.07*open+.018)*cut(-k.y-.055));
      o=mix(o,#7a4218,eye*cut(d-.016));o=mix(o,i,eye*cut(d));o=inked(o,d+(1.-eye),.01);
      float j=min((.5-abs(f))/4.8,(.5-abs(fract(x)-.5))/1.15);relief=-.03*(1.-smoothstep(0.,.022,j));o=mix(o,INKC,cut(j-.0045));
      o=mix(o,#5d6378,cut(length(vec2(abs(fx)-.4,fy))-.014));shine=.15;
      float r=min(abs(fract((u.x+u.y*.45)*.9+.3)-.5),abs(fract((u.x-u.y*.45)*.9+.3)-.5))/.9-.042,s=fract((u.x*.4+u.y)*15.-t*.25);
      if(r<0.)relief=.03+.012*sin(s*6.28);
      vec3 p2=mix(#f6d28c,#c98d42,smoothstep(.45,.8,s));p2=mix(p2,#6e4318,cut(abs(s-.9)/15.-.0025));o=mix(o,p2,cut(r));o=inked(o,r,.011);
      return vec4(o,.06);`,
    gear: ['b_pecker', 'b_bow', 'b_lamp', 'b_chip', 'b_chip', 'b_chip'],
    at(o, i, t, b) {
      // four quick knocks, then it looks around
      const k = (t * .55) % 1, knock = k < .5 ? Math.abs(Math.sin(k * 8 * Math.PI)) ** .6 : 0;
      if (!i) { b.sit(o, .58, .3, -.01); o.scale.setScalar(1.25); if (k > .55) o.rotateY(Math.sin((k - .55) / .45 * TAU) * .9); o.rotateX(k < .5 ? .95 - .8 * knock : .05 * Math.sin(t * 7)); return; }
      if (i == 1) { b.sit(o, .36, 1.45, .01); o.rotation.set(.08 * Math.sin(t * 2.2), 1.57, .1 * Math.sin(t * 1.7)); return; }
      if (i == 2) { b.sit(o, .2, Math.PI, -.03); o.rotation.set(.4 * Math.sin(t * 2.4), t * .3, .15 * Math.sin(t * 1.9)); return; }
      const f = (t * 2.2 + i / 3) % 1;
      b.sit(o, .68, .3, 0); o.position.x += (i - 4) * .3 * f; o.position.y += .9 * f - 1.3 * f * f; o.position.z += .22 * f;
      o.rotation.set(t * 11 + i, t * 7, i); o.scale.setScalar(k < .6 ? 1.3 * ends(f, 5) : .001);
    },
    view: [0, 0, .7],
    // knuckles on a heavy door, and a rope that creaks
    loud: 1,
    sound({ tone, noise, rr }, q) {
      tone('triangle', 230, 128, q ? .05 : .1, q ? .45 : .6); noise('bandpass', 820, 560, .025, q ? .4 : .6, { q: 4 });
      if (q) return;
      for (let i = 1; i < 4; i++) { tone('triangle', 560, 430, .035, .34, { dl: .05 + i * .045 }); noise('bandpass', 1500, 1200, .014, .34, { q: 5, dl: .05 + i * .045 }); }
      tone('sawtooth', rr(70, 84), 118, .16, .2, { dl: .22, lp: 900, vib: [23, 16], a: .03 });
    },
  },
  {
    name: 'Cardboard', need: 20, rank: 3,
    // cut from a box, held by tape, and the drawings on it will not sit still
    help: `float bolt(vec2 p){return min(min(seg(p,vec2(.1,.3),vec2(-.13,.0)),seg(p,vec2(-.13,0.),vec2(.12,.02))),seg(p,vec2(.12,.02),vec2(-.1,-.3)));}`,
    color: `float s=floor(t*5.);vec2 g=u*2.5+vec2(.2,.45),c=floor(g),f=(fract(g)-.5)*1.1,j=h2(c+s*.37)-.5;f+=j*.05+.018*sin(f.yx*22.+s*2.);f=f*rot(j.x*.16+(h1(c)-.5)*.7);
      vec3 o=mix(#c8945a,#dcae74,step(.5,fract(u.x*16.)));o=mix(o,#b8814a,cut(ns(u*3.)-.34)*.5);
      float r=length(f),a=atan(f.y,f.x),k=h1(c+4.),d=abs(r-.27+.05*cos(a*5.));
      if(k<.28)d=bolt(f);else if(k<.5)d=abs(fract(r*6.5-a/6.2832+.5)-.5)/6.5+step(.33,r);else if(k<.72)d=min(min(abs(r-.27),seg(f,vec2(0.),vec2(.2*sin(s*.7),.2*cos(s*.7)))),abs(r-.02));
      vec3 m=k<.28?#2b2a4a:k<.5?#1d6fe0:k<.72?#e0261f:#2b2a4a;o=mix(o,m,cut(d/2.5-.0125));
      float x=u.x*.62+.12,n=floor(x),z=(fract(x)-.5)/.62+u.y*(h1(vec2(n,2.))-.5)*1.3,w=abs(z)-.055;
      o=mix(o,mix(#c3cad8,#eef1f8,step(.5,fract(z*26.))*.5+.5*ms(u.y*7.+t*1.5)),cut(w));o=inked(o,w,.009);if(w<0.){relief=.012;shine=.8;}
      float q2=abs(hi-.5)*-1.+.41+.012*sin(p.z*60.);o=mix(o,mix(#8f5f2c,#f0cd96,step(.5,fract(p.z*22.))),cut(q2));o=inked(o,q2,.008);
      return vec4(o,.1);`,
    metal: `mix(base,mix(#c8945a,#dcae74,step(.5,fract(p.z*9.))),.85)`,
    gear: ['b_fan', 'b_blades', 'b_cfin', 'b_cfin', 'b_tape', 'b_tape', 'b_tape', 'b_flap'],
    at(o, i, t, b) {
      if (i < 2) { b.sit(o, .74, 0, 0); if (i) { o.position.y += .3; o.position.z += .04; o.rotation.set(0, 0, t * 5 + 2 * Math.sin(t)); } o.scale.setScalar(1.25); return; }
      if (i < 4) { b.sit(o, .09, i == 2 ? .75 : -.75, 0); o.rotateY(-1.57); o.rotateX((i == 2 ? 1 : -1) * .07 * Math.sin(t * 6)); return; }
      // the ends of the tape have come off and flap
      if (i < 7) { b.sit(o, [.3, .52, .5][i - 4], [.6, 1.5, -.9][i - 4], 0); o.rotateY([.5, 2.6, -2.2][i - 4]); o.rotateX(-.28 - .32 * Math.sin(t * 9 + i * 2) - .12 * Math.sin(t * 23 + i)); return; }
      b.sit(o, .46, .55, -.01); o.rotateY(1.57); o.rotateX(.5 + .28 * Math.sin(t * 2.6));
    },
    view: [0, 0, .7],
    // tape torn off a roll, then the thump of an empty box
    loud: 1,
    sound({ tone, noise }, q) {
      if (q) { noise('bandpass', 2900, 4200, .035, .4, { q: 1.2 }); return tone('sine', 170, 110, .04, .35); }
      for (let i = 0; i < 6; i++) noise('bandpass', 1900 + i * 480, 2500 + i * 520, .02, .42, { q: 1.3, dl: i * .021 });
      tone('sine', 165, 82, .13, .6, { dl: .13 }); noise('lowpass', 620, 260, .09, .55, { q: 3, dl: .13 });
    },
  },
  {
    name: 'Toy bricks', need: 150, rank: 18,
    // soft cornered blocks with one knob each. They jump out, leave a hole and click back
    color: `vec2 g=vec2(u.x*3.6,u.y*5.4+.1);float y=floor(g.y);g.x+=h1(vec2(y,2.))*2.;vec2 c=vec2(floor(g.x),y),f=fract(g)-.5;float big=step(.5,h1(floor(c/vec2(2.,1.))+5.)),two=mod(c.x,2.);
      if(big>.5){f.x=(f.x+two-.5)*.5;c.x-=two;}vec2 sz=vec2((1.+big)/3.6,1./5.4),q2=f*sz;
      float T=t*.42+h1(c+2.)*7.,k=fract(T),go=step(.62,h1(c+floor(T))),s=1.-go*smoothstep(0.,.08,k)*(1.-smoothstep(.5,.58,k))+go*.1*exp(-abs(k-.6)*30.);
      float h=h1(c+8.);vec3 m=h<.2?#ff8a1f:h<.4?#19c2b2:h<.6?#8f4dff:h<.8?#ffd22e:#ff5d8f;
      vec2 v=abs(q2);vec3 o=mix(#241a3c,#3d2f60,cut(min(abs(v.x-.03),v.y)-.007));
      float e=box(q2,sz*.5*s-.0035,.022)+step(s,.2);o=mix(o,m,cut(e));relief=.02*(1.-smoothstep(-.03,-.004,e))*step(e,0.);
      vec2 p2=vec2(big>.5?abs(q2.x)-.13:q2.x,q2.y)/max(s,.2);float r=max(abs(p2.x)+abs(p2.y)-.064,max(abs(p2.x),abs(p2.y))-.05);o=mix(o,mix(m,#ffffff,.45),cut(r)*cut(e));o=inked(o,r+step(-.004,e),.007);relief+=.02*(1.-smoothstep(-.012,.006,r))*cut(e);
      o=inked(o,e,.011);shine=1.;return vec4(o,.1);`,
    move: `p+=n*w*.014*max(0.,sin(t*3.4-p.z*5.)-.55)*2.2;`,
    metal: `mix(mix(base,#dfe6f5,.5),mod(floor(p.z*4.),2.)<1.?#ffd22e:#19c2b2,.55)`,
    gear: ['b_bka', 'b_bkb', 'b_bkc', 'b_bka', 'b_bkb'],
    at(o, i, t, b) {
      // flies off with a spin, hangs in the air and snaps back on
      const k = turn(t, .3, i * 3, 5), f = k < .15 ? 0 : k < .4 ? 1 - (1 - (k - .15) * 4) ** 3 : k < .78 ? 1 : k < .86 ? 1 - ((k - .78) / .08) ** 2 : 0;
      b.sit(o, [.14, .36, .6, .84, .1][i], [.45, -.5, .3, -.2, -1.1][i], .04 + .42 * f);
      o.rotateY(f * 5 + i); o.rotateX(f * TAU * (i % 2 ? 1 : -1)); o.rotateZ(f * .5);
      const s = k > .86 && k < .95 ? Math.sin((k - .86) / .09 * Math.PI) * .3 : 0; o.scale.set(1 + s * .5, 1 - s, 1 + s * .5);
    },
    view: [0, 0, .65],
    // click, clack: two blocks snap together, a few more tumble
    loud: 1.2,
    sound({ tone, noise, rr }, q) {
      const click = (f, dl, v) => { tone('square', f, f * .8, .012, v * .4, { dl, lp: 5200 }); noise('bandpass', f * 1.6, f * 1.3, .016, v, { q: 3, dl }); tone('triangle', f * .32, f * .26, .03, v, { dl }); };
      click(1500, 0, q ? .4 : .6); if (q) return;
      click(2250, .07, .6); for (let i = 0; i < 4; i++) click(rr(1300, 2900), .17 + i * .038, .3 - i * .05);
    },
  },
  {
    name: 'Balloon animal', need: 670, rank: 38,
    // twisted from long balloons. A puff of air wanders through it
    color: `float x=p.z*3.1+.35,s=fract(x)-.5,i=floor(x),k=mod(i,4.);vec3 m=k<1.?#ff3d7f:k<2.?#ffb400:k<3.?#19c3ff:#8f4dff;
      float b=sqrt(max(0.,.25-s*s)),e=(.5-abs(s))/3.1;relief=.1*b+.008*sin(u.y*70.)*(1.-smoothstep(.0,.05,e));
      vec3 o=mix(m*.82,m,smoothstep(0.,.35,hi));o=mix(o,mix(m,#ffffff,.5),smoothstep(.35,.9,rim)*.8);
      o=mix(o,INKC,cut(e-.0055));
      vec2 w=vec2((s+.12)/3.1,(hi-.74)*.3);o=mix(o,#ffffff,cut(box(w,vec2(.062,.014),.013)));o=mix(o,#ffffff,cut(length(w-vec2(.09,0.))-.013));
      shine=1.;return vec4(o,.14);`,
    move: `float x=p.z*3.1+.35;p+=n*w*(.05*sqrt(max(0.,.25-(fract(x)-.5)*(fract(x)-.5)))-.018+.012*sin(t*3.-p.z*5.));`,
    metal: `mix(base,#ffd9ea,.6)`,
    gear: ['b_hound', 'b_pom', 'b_float', 'b_float', 'b_float'],
    at(o, i, t, b) {
      if (!i) { b.sit(o, .6, 0, -.01); o.rotateY(.9 * Math.sin(t * 1.3)); o.rotateZ(.14 * Math.sin(t * 4)); const s = .05 * Math.sin(t * 5); o.scale.set(1.35 - s, 1.35 + s, 1.35 - s); return; }
      if (i == 1) { b.sit(o, .07, 0, -.01); o.rotateZ(.5 * Math.sin(t * 9)); return; }
      b.sit(o, [.26, .3, .22][i - 2], [0, .45, -.45][i - 2], 0);
      o.rotation.set(.22 * Math.sin(t * 1.1 + i), 0, [0, -.42, .42][i - 2] + .12 * Math.sin(t * 1.6 + i * 2)); o.scale.setScalar(1.15);
    },
    view: [0, 0, .7],
    // fingers squeaking over rubber, then it nearly pops
    loud: .7,
    sound({ tone, noise, rr }, q) {
      const f = rr(880, 1100);
      tone('triangle', f, f * 1.7, q ? .045 : .1, q ? .34 : .4, { vib: [64, 130] });
      if (q) return;
      tone('triangle', f * 1.9, f * 1.2, .09, .36, { dl: .11, vib: [52, 180] }); noise('bandpass', 1500, 700, .02, .6, { dl: .22, q: 1.5 }); tone('sine', 260, 90, .07, .5, { dl: .22 });
    },
  },
  { name: 'Plush', need: 2100, rank: 57 },
  { name: 'Graffiti', need: 345, rank: 28 },
  { name: 'Comic book', need: 515, rank: 34 },
  { name: 'Origami', need: 2650, rank: 61 },
  { name: 'Stained glass', need: 14500, rank: 88 },
  { name: 'Tiger stripe', need: 1450, rank: 50 },
  { name: 'Shark', need: 4500, rank: 69 },
  { name: 'Dragon scales', need: 23500, rank: 96 },
  { name: 'Skeleton', need: 6700, rank: 75 },
];
