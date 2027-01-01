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
      o=mix(o,mix(#a7b0c4,#dfe5f0,step(.5,fract(z*26.))*.5+.5*ms(u.y*7.+t*1.5)),cut(w));o=inked(o,w,.009);if(w<0.){relief=.012;shine=.8;}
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
      float T=t*.42+h1(c+2.)*7.,k=fract(T),go=step(.74,h1(c+floor(T))),s=1.-go*smoothstep(0.,.08,k)*(1.-smoothstep(.5,.58,k))+go*.1*exp(-abs(k-.6)*30.);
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
  {
    name: 'Plush', need: 2100, rank: 57,
    // a monster sewn from scraps. Its seams breathe, and the zip is a mouth
    color: `vec2 g=u*vec2(1.9,3.1)+vec2(.15,.5);g.x+=.5*mod(floor(g.y),2.);vec2 c=floor(g),f=(fract(g)-.5)/vec2(1.9,3.1);float h=h1(c),e=box(f,vec2(.263,.161),.04);
      vec3 o=h<.34?#6a7bff:h<.58?mix(#ffcf5a,#ff8b3d,cut(length(fract(u*11.)-.5)-.27)):h<.8?mix(#2fb9a0,#8ff0d2,.5*step(.5,fract(u.x*9.))+.5*step(.5,fract(u.y*9.))):#ff6f7d;
      float w=ns(u*vec2(46.,30.)+vec2(0.,2.*ns(u*9.)));o=o*(.84+.3*step(.45,w));
      float b=.007+.011*ms(t*2.2+p.z*3.);relief=.05*(1.-smoothstep(-.09,-.004,e))+.004*w;
      o=mix(o,mix(#ffffff,#d9def2,step(.5,ns(u*30.))),cut(-e-b));o=inked(o,e+b,.008);
      float a=abs(f.x)*1.9>abs(f.y)*3.1?f.y:f.x,s=max(abs(fract(a*17.)-.5)/17.-.009,abs(e+.008)-.024);o=mix(o,#fff6df,cut(s));o=inked(o,s,.005);
      float z=(hi-.4)*.5,m=.014+.075*smoothstep(.45,1.,sin(p.z*3.2-t*1.3)),d=abs(z)-m,y=abs(fract(p.z*19.)-.5);
      vec3 n=mix(#2b1230,#ffffff,cut((abs(z)-m+.05*(1.-2.*y))*-1.)*step(.03,m));
      if(no.y<.8){o=mix(o,#3a2b55,cut(d-.022));o=mix(o,n,cut(d));o=mix(o,mix(#ffd84a,#c98a1f,step(.25,y)),cut(abs(d-.008)-.008));o=inked(o,d-.022,.007);}
      shine=.05;return vec4(o,.12);`,
    move: `p+=n*w*.013*sin(t*2.2+p.z*3.);`,
    gear: ['b_button', 'b_button', 'b_ear', 'b_ear', 'b_needle', 'b_fluff', 'b_fluff'],
    at(o, i, t, b) {
      if (i < 2) { b.sit(o, .58, i ? -.95 : .95, 0); o.rotateY(.5 * Math.sin(t * 1.4 + i)); o.scale.setScalar(i ? .85 : 1.15); return; }
      if (i < 4) { b.sit(o, .5, i == 2 ? .6 : -.6, -.04); o.scale.setScalar(1.25); o.rotateZ((i == 2 ? -1 : 1) * (.35 + .22 * Math.sin(t * 2.6 + i))); o.rotateX(.18 * Math.sin(t * 3.7 + i)); return; }
      // the needle dives in and comes out again, always sewing
      if (i == 4) { const k = t * 2.4; b.sit(o, .24, .9, .1 + .1 * Math.sin(k)); o.position.z += .1 * Math.cos(k); o.rotateX(.5 * Math.cos(k)); return; }
      const k = turn(t, .25, i, 2); b.sit(o, .3 + .25 * (i - 5), .2, -.05 + .5 * k); o.position.x += .12 * Math.sin(t * 2 + i) * k;
      o.rotation.set(t, t * .7, i); o.scale.setScalar(ends(k, 5));
    },
    view: [0, 0, .7],
    // a pillow in the face, then the zip
    loud: 1.1,
    sound({ tone, noise }, q) {
      tone('sine', 135, 62, q ? .06 : .16, q ? .5 : .75); noise('lowpass', 480, 170, q ? .05 : .13, q ? .4 : .7, { q: 1 });
      if (!q) for (let i = 0; i < 9; i++) noise('bandpass', 1500 + i * 330, 1700 + i * 330, .012, .3, { q: 5, dl: .09 + i * .016 });
    },
  },
  {
    name: 'Graffiti', need: 345, rank: 28,
    // a brick wall at night. New pictures are sprayed on all the time, and the paint runs
    help: `float tag(vec2 f,float k){float r=length(f),a=atan(f.x,f.y);
      if(k<.28)return (r-.1-.105*abs(fract(a*.7958+.5)-.5)*2.)*.75;
      if(k<.54)return min(min(seg(f,vec2(.09,.19),vec2(-.07,.02)),seg(f,vec2(-.07,.02),vec2(.07,.0))),seg(f,vec2(.07,0.),vec2(-.08,-.19)))-.038;
      if(k<.78)return min(seg(f,vec2(-.19,-.1),vec2(.13,.09)),min(seg(f,vec2(.15,.1),vec2(-.01,.15)),seg(f,vec2(.15,.1),vec2(.13,-.06))))-.036;
      vec2 e=vec2(abs(f.x)-.075,f.y-.04);return max(r-.19,-min(min(max(abs(e.x+e.y),abs(e.x-e.y)*.25)-.011,max(abs(e.x-e.y),abs(e.x+e.y)*.25)-.011),max(abs(length(f-vec2(0.,.03))-.13)-.014,f.y+.035)));}`,
    color: `vec2 w=u*vec2(4.2,8.);w.x+=.5*mod(floor(w.y),2.);vec2 m=abs(fract(w)-.5)/vec2(4.2,8.);float j=min(.119-m.x,.0625-m.y);
      vec3 o=mix(#3f3c5c,#5d5a7c,h1(floor(w)));o=mix(o,#262240,cut(j-.005));relief=-.014*(1.-smoothstep(0.,.016,j));shine=.1;
      for(int i=0;i<2;i++){float n=float(i);vec2 g=u*1.75+vec2(n*.5+.1,n*.5+.55),c=floor(g),f=(fract(g)-.5)/1.75;float T=t*.2+n*.5+h1(c+n)*.35,k=fract(T);vec2 id=c+floor(T)*3.7+n*9.;
        float s=smoothstep(0.,.1,k),h=h1(id),e=(1.-smoothstep(.94,1.,k))*step(.22+.1*n,h1(id+7.));f=f*rot((h1(id+2.)-.5)*.5)/1.05;
        vec3 a=h<.25?#ff2f92:h<.5?#22e6d0:h<.75?#ffe11f:#ff7a1a,b=h<.25?#ffe11f:h<.5?#7a3cff:h<.75?#ff2f92:#22c8ff;
        float x=f.x*17.,l=floor(x),q2=h1(vec2(l,id.x+id.y)),len=.3*smoothstep(.06,.75,k)*q2*q2+.04,dr=max(length(vec2((fract(x)-.5)/17.,max(0.,-f.y-len-.02)))-.013,f.y)+step(.19,abs(f.x));
        float bl=length(f*vec2(.78,1.2))-.15*s-.045*ns(f*16.+h*30.);bl=min(bl,dr+step(s,.9));o=mix(o,b,cut(bl)*e);o=mix(o,b,step(.74,ns(f*60.+h*9.))*cut(bl-.035)*e);
        float d=tag(f/max(.25,s),h1(id+5.))*max(.25,s)+step(s,.04);o=mix(o,INKC,cut(d-.03)*e);o=mix(o,#ffffff,cut(d-.017)*e);o=mix(o,mix(a,#ffffff,.5*cut(abs(f.y-.055-.02*sin(f.x*40.))-.014)),cut(d)*e);
        relief=mix(relief,.007,cut(bl)*e);shine=mix(shine,.9*(1.-k),cut(bl)*e);}
      return vec4(o,.22);`,
    metal: `mix(base,mix(#ff2f92,#22e6d0,ms(p.z*5.)),step(.45,ns(vec2(p.z*7.,p.y*9.)))*.8)`,
    gear: ['b_can', 'b_can2', 'b_mist', 'b_mist'],
    at(o, i, t, b) {
      // shaken, then it sprays at the wall. The mist belongs to its can
      const n = i % 2, k = turn(t, .3, n, 2), s = n ? -1 : 1, on = k > .35 && k < .85, a = s * (1.15 + .3 * Math.sin(t * .9 + n));
      const z = b.m + b.L * (.12 * s + .16 * Math.sin(t * .8 + n * 2)), sh = k < .3 ? Math.sin(t * 38) * .06 : 0;
      const out = b.r + (i < 2 ? .3 : .2), y = b.c + .16;
      o.position.set(Math.sin(a) * out, y + Math.cos(a) * out * .5 + sh, z);
      o.rotation.set(0, s * 1.57 + Math.PI, 0); o.scale.setScalar(1.4);
      if (i < 2) { if (k < .3) o.rotation.z = .5 * Math.sin(t * 38); return; }
      o.scale.setScalar(on ? 1.3 + .3 * Math.sin(t * 31 + n) : .001);
    },
    view: [0, 0, .6],
    // the little ball in the can, then a long hiss
    loud: 1.1,
    sound({ tone, noise, rr }, q) {
      noise('bandpass', 5200, 6800, q ? .04 : .24, q ? .4 : .5, { q: .9, a: .006 });
      if (q) return tone('sine', 2900, 2700, .02, .2);
      for (let i = 0; i < 4; i++) { const f = rr(2500, 3300); tone('sine', f, f * .96, .028, .34, { dl: i * .05 }); tone('triangle', f * .5, f * .48, .02, .22, { dl: i * .05 }); }
    },
  },
  {
    name: 'Comic book', need: 515, rank: 34,
    // a page full of action. Every picture changes to another one on its own beat
    color: `vec2 g=vec2(u.x*1.9-u.y*.45,u.y*2.9+.5);g.x+=.37*floor(g.y);vec2 c=floor(g),f=(fract(g)-.5)/vec2(1.9,2.9);float T=t*.55+h1(c)*9.,k=fract(T),h=h1(c+floor(T)*1.7),e=min(.263-abs(f.x),.172-abs(f.y));
      float a=atan(f.y,f.x),r=length(f),z=abs(fract(a*1.7507+t*.35)-.5),sh=.05*sin(floor(t*9.)*2.)*(1.-smoothstep(.0,.35,k));
      vec2 d=(u+vec2(sh,0.))*rot(.6)*23.;float dt=length(fract(d)-.5);vec3 o;
      if(h<.3){o=mix(#ffdf1f,#ff8a1a,cut(z-.25));o=mix(o,#ffb01a,cut(dt-.18-.3*r));float b=r-.085-.045*abs(fract(a*1.5915+.2)-.5)*2.-.02*ms(t*9.);o=mix(o,#ffffff,cut(b));o=inked(o,b,.011);o=mix(o,#ff2b3a,cut(r-.045));}
      else if(h<.52){o=mix(#1fb6ff,#ffffff,cut(dt-.52*smoothstep(-.17,.17,-f.y)));float b=abs(f.y-.055*(abs(fract(f.x*6.-t*.9)-.5)*4.-1.))-.026;o=mix(o,#ffe11f,cut(b));o=inked(o,b,.011);}
      else if(h<.76){float l=fract(f.y*17.+h1(vec2(floor(f.y*17.),c.x))),m=h1(vec2(floor(f.y*34.),c.y)),q2=fract(f.x*1.3-t*(1.2+m)+m*7.);o=mix(#ff2b3a,#ffffff,step(q2,.42)*step(l,.5));o=mix(o,#8a0f2e,step(.62,q2)*step(.55,l));}
      else{o=mix(#ffffff,INKC,cut(abs(fract((f.x+f.y)*13.-t*.6)-.5)-.5*smoothstep(-.22,.2,f.x)));float b=r-.07-.015*ms(t*7.);o=mix(o,#ff3fa0,cut(b));o=mix(o,#ffffff,cut(length(f-vec2(-.02,.025))-.016));o=inked(o,b,.012);}
      o=mix(o,#ffffff,1.-smoothstep(.0,.09,k));
      o=mix(o,INKC,cut(e-.02));o=mix(o,#ffffff,cut(e-.0095));relief=.01*smoothstep(.01,.024,e);shine=.1;
      return vec4(o,.5);`,
    move: `p+=n*w*.011*sin(floor(t*9.)*2.4+floor(p.z*3.)*1.9);`,
    metal: `mix(#ffffff,INKC,cut(length(fract(p.zy*16.)-.5)-.67+.62*smoothstep(-.1,.45,p.y)))`,
    gear: ['b_pow', 'b_pow2', 'b_bang', 'b_bubble', 'b_pow', 'b_pow2'],
    at(o, i, t, b) {
      // they burst out with a bounce, hold, and are gone
      const k = (t * .62 + i * .37) % 1, n = Math.floor(t * .62 + i * .37), s = i % 2 ? -1 : 1, a = s * (.5 + .9 * Math.abs(Math.sin(n * 2.3 + i)));
      const z = b.z0 + b.L * (.12 + .76 * Math.abs(Math.sin(n * 7.1 + i * 2.7))), g = k < .1 ? Math.sin(k * 10 * 2.2) * 1.3 : k < .5 ? 1.05 + .04 * Math.sin(t * 40) : Math.max(.001, 1 - (k - .5) * 9);
      o.position.set(Math.sin(a) * (b.r + .12), b.c + Math.cos(a) * (b.r + .12) + (i == 2 || i == 3 ? .12 : 0), z);
      o.rotation.set(0, s * 1.1, .25 * Math.sin(n * 5 + i)); o.scale.setScalar(g);
    },
    view: [0, 0, .6],
    // one huge fist, and the page turns
    loud: 1,
    sound({ tone, noise }, q) {
      noise('bandpass', 1250, 420, q ? .04 : .09, q ? .6 : .9, { q: 1.1 }); tone('square', 310, 58, q ? .05 : .13, q ? .2 : .34, { lp: 1200 });
      if (q) return;
      tone('sine', 110, 44, .2, .7); noise('highpass', 3000, 5600, .13, .26, { dl: .15, a: .05 }); noise('highpass', 6800, 5200, .02, .3, { dl: .3 });
    },
  },
  {
    name: 'Origami', need: 2650, rank: 61,
    // folded from printed paper. A crease walks over each square and turns it into another sheet
    help: `vec3 sheet(vec2 x,float h,float on){
      if(h<.4){vec2 g=x*vec2(7.,14.);float r=9.,y=floor(g.y);for(int i=0;i<2;i++){float n=y-float(i),d=length(vec2(fract(g.x+.5*mod(n,2.))-.5,(g.y-n)*.5));r=d<.5?d:r;}return mix(#e8203a,#fff1e0,on*cut(abs(fract(r*3.+.2)-.5)/21.-.006)*step(r,.52));}
      if(h<.6){vec2 f=abs(fract(x*5.5)-.5);return mix(#25308c,#ffc94a,on*cut(min(abs(f.x-f.y),.5-max(f.x,f.y))/5.5-.005));}
      return h<.8?#fffaf0:#ff8f1f;}`,
    color: `vec2 g=u*2.05+vec2(.1,.5),c=floor(g),f=fract(g)-.5;float T=t*.3+h1(c)*9.,n=floor(T),m=clamp((fract(T)-.4)*1.9,0.,1.);m=m*m*(3.-2.*m);f=f*rot(1.5708*floor(h1(c+2.)*4.));vec2 w=f/2.05;
      float d=(f.x+f.y)*.7071-mix(-.95,.95,m),fl=.38*sin(m*3.1416),x=abs(f.x-f.y)*.7071,k=max(-d,d-fl+x*.3);
      float X=f.x+f.y,Y=f.x-f.y,pr=step(0.,X*Y),e=.5-max(abs(f.x),abs(f.y)),z=min(abs(X),abs(Y))*.7071;
      vec3 a=sheet(w,h1(c+n*3.1),pr),b=sheet(w,h1(c+(n+1.)*3.1),pr),o=d<0.?b:a;
      o*=X>0.?(Y>0.?1.06:.66):(Y>0.?.84:.46);relief=.05*(X>0.?(Y>0.?f.x:-f.y):(Y>0.?f.y:-f.x));
      o=mix(o,o*.45,step(0.,d)*step(.02,fl)*cut((d-fl-.09)/2.05));
      float on=cut(k/2.05)*step(.02,fl);o=mix(o,mix(#fffdf6,#cfc6e6,cut((d-fl*.4)/2.05)),on);relief=mix(relief,.05*d,on);
      o=mix(o,INKC,cut(z/2.05-.0025)*(1.-on)*.75);o=inked(o,k/2.05+step(fl,.02),.011);o=mix(o,INKC,cut(e/2.05-.0055));shine=0.;
      return vec4(o,.2);`,
    move: `vec2 k=abs(fract(p.zy*2.05+.25)-.5);p+=n*w*(.03*(k.x+k.y-.5)+.006*sin(t*2.+p.z*4.));`,
    metal: `mix(base,#fff1e0,.55)`,
    gear: ['b_crane', 'b_cwing', 'b_cwing', 'b_crane', 'b_cwing', 'b_cwing', 'b_pstar', 'b_pstar'],
    at(o, i, t, b) {
      if (i > 5) { orbit(o, -t * 1.5 + i * Math.PI, b.r + .24, b, b.m + (i - 6.5) * b.L * .5); o.rotation.set(0, 1.57 + .5 * Math.sin(t + i), -t * 6); return; }
      // a crane is a body and two wings that hang on it
      const n = i < 3 ? 0 : 1, a = t * .8 + n * Math.PI, R = b.r + .34, f = .25 + .6 * Math.sin(t * 7 + n * 2), w = i % 3;
      o.position.set(Math.cos(a) * R * .8, b.c + b.r + .2 + .08 * Math.sin(t * 2 + n) - .035 * Math.sin(t * 7 + n * 2), b.z0 + b.L * .42 - Math.sin(a) * b.L * .32);
      o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(-Math.sin(a) * R * .8, -Math.cos(a) * b.L * .32); o.rotation.z = w == 1 ? f : w == 2 ? Math.PI - f : 0;
      o.scale.setScalar(1.55);
    },
    view: [0, 0, .5],
    // paper creased with a nail, and wings of paper
    loud: 1.2,
    sound({ tone, noise, notes, semi }, q, n) {
      noise('bandpass', 3400, 6200, q ? .03 : .06, q ? .4 : .55, { q: 2.2 });
      if (q) return tone('triangle', 740, 700, .03, .2);
      for (let i = 0; i < 4; i++) noise('bandpass', 2300 - i * 180, 1200, .045, .4, { q: 1.4, a: .012, dl: .09 + i * .07 });
      notes('triangle', 740 * semi([0, 2, 7, 9, 5][n % 5]), [0, 5], .09, .16, .2, { rv: .6, dl: .03 });
    },
  },
  {
    name: 'Stained glass', need: 14500, rank: 88,
    // a cathedral window with the sun walking past behind it
    color: `vec2 g=u*vec2(1.75,1.75)+vec2(.2,.52),c=floor(g),f=(fract(g)-.5)/1.75;float r=length(f),a=atan(f.y,f.x)/6.2832+.5+t*.015*(mod(c.x,2.)*2.-1.),k8=abs(fract(a*8.)-.5),n=floor(a*8.);
      vec4 v=vor(u*6.2+3.,1.);float e=v.y/6.2*.62,id=h1(v.zw);vec3 o=id<.26?#1540e8:id<.48?#0aa57a:id<.68?#7a1fe0:id<.86?#14a4f0:#e3123f;
      float R=.25,w=fract(a*16.),j=floor(a*16.),q2=.5-abs(w-.5),in1=step(r,.165);
      vec3 z=r<.055?#fff3b0:in1>.5?(mod(n,2.)<1.?#ff1f4d:#ffb31a):(mod(j,2.)<1.?#7a1fe0:#14c4f0);
      float arch=in1>.5?min((.5-k8)*r*.785,.165-.03*(1.-sqrt(max(0.,1.-4.*k8*k8)))-r):min(q2*r*.39,R-r);if(in1>.5&&arch<0.)z=#1232b8;
      float y=min(min(abs(r-.055),abs(r-.165)),r<.055?1.:abs(arch));e=r<R?min(y,R-r):min(e,r-R);o=r<R?z:o;
      float s=abs(fract(u.x*.42+u.y*.3-t*.16)-.5),l=.95+.45*ns(u*7.+t*.25)+.75*(1.-smoothstep(.02,.2,s));o*=l;o+=.25*(1.-smoothstep(.01,.07,s));
      o=mix(o,#ffffff,cut((length((fract(u*3.1)-.5-.3*(h2(floor(u*3.1))-.5))*vec2(1.,2.2))-.05)/3.1)*.7*ms(t*3.+h1(floor(u*3.1))*20.));
      relief=.022*(1.-smoothstep(.008,.02,e));shine=.9;o=mix(o,INKC,cut(e-.012));o=mix(o,#6d70a0,cut(e-.0015)*step(.0,no.y));
      return vec4(o,mix(.82,.1,cut(e-.012)));`,
    metal: `mix(#33284f,mix(#ff1f4d,#1540e8,step(.5,fract(p.z*2.-t*.1))),step(.16,fract(p.z*4.-t*.2)))`,
    gear: ['b_rose', 'b_gbody', 'b_gwing', 'b_gwing', 'b_gbody', 'b_gwing', 'b_gwing'],
    at(o, i, t, b) {
      if (!i) { o.position.set(0, b.c, b.z0 + b.L * .04); o.rotation.z = t * .5; o.scale.setScalar((b.r + .24) * 2); return; }
      const n = i < 4 ? 0 : 1, w = (i - 1) % 3, a = t * .7 + n * Math.PI, f = .35 + .85 * Math.sin(t * 9 + n * 2);
      o.position.set(Math.sin(a) * (b.r + .25), b.c + b.r + .14 + .1 * Math.sin(t * 2.3 + n * 2), b.z0 + b.L * (.5 + .24 * Math.sin(a * 2)));
      o.rotation.order = 'YXZ'; o.rotation.y = .7 * Math.sin(t * 1.1 + n * 3) + n * 2; o.rotation.x = -.35; o.rotation.z = w == 1 ? f : w == 2 ? Math.PI - f : 0;
      o.scale.setScalar(1.5);
    },
    view: [0, 0, .5],
    // a glass organ: a chord that rings in a big church
    loud: 1,
    sound({ tone, noise, semi }, q, n) {
      const f = 392 * semi([0, 5, 3, 7][n % 4]);
      if (q) { tone('sine', f * 2, f * 2, .07, .26); return tone('sine', f * 3, f * 3, .04, .12); }
      for (const [k, v] of [[1, .26], [1.498, .2], [2, .17], [2.52, .11]]) tone('sine', f * k, f * k, .5, v, { rv: 1.1, a: .008, vib: [5.5, 3] });
      noise('highpass', 7600, 5600, .05, .34); for (let i = 0; i < 3; i++) tone('sine', f * (5 + i * 1.3), f * (5 + i * 1.3), .09, .1, { dl: .05 + i * .035, rv: .8 });
    },
  },
  {
    name: 'Tiger stripe', need: 1450, rank: 50,
    // muscles roll under the stripes, and now and then three claws tear it open
    color: `float j=.05*abs(fract(u.y*23.)-.5)+.03*ns(u*19.),x=p.z*3.3+.28*sin(hi*5.+t*1.3+p.z*2.)+.3,i=floor(x),f=abs(fract(x)-.5),l=.3*h1(vec2(i,4.));
      vec3 o=mix(#ffb03a,#ff7414,smoothstep(.25,.95,hi+j));o=mix(o,#ffca6a,.55*smoothstep(.55,.9,ms(p.z*5.-t*2.4))*(1.-abs(hi-.5)));
      float b=(hi-.24+.05*sin(p.z*9.+t))*.5-j*.6;o=mix(o,#fff4e2,cut(b));
      float y=abs(fract(x+.5)-.5),d=min((f-.34*smoothstep(.16+l,1.05,hi))/3.3,(y-.2*(1.-smoothstep(.1,.62-l,hi)))/3.3)+j*.35;o=mix(o,#221428,cut(d));
      o=mix(o,o*.86,step(.6,ns(vec2(u.x*20.,u.y*70.))));relief=.022*ms(p.z*5.-t*2.4)+.006*(1.-smoothstep(-.01,.012,d));
      float X=u.x*.8+.2,n=floor(X),T=t*.33+h1(vec2(n,1.)),k=fract(T);vec2 g=vec2((fract(X)-.5)/.8+(h1(vec2(n,floor(T)))-.5)*.4,u.y)*rot(-.95);
      float s=clamp((g.x+.3)/.6,0.,1.),c=floor(g.y/.1+.5),w=abs(g.y-c*.1-.05*(s-.5)*(s-.5))-.036*sqrt(max(0.,s*(1.-s)*4.))*(1.-smoothstep(.55,.8,k))+step(1.5,abs(c))+step(.5,abs(s-.5)+.001)+step(smoothstep(0.,.1,k),s)+step(.78,k);
      o=inked(o,w,.014);o=mix(o,mix(#ffe94a,#ff2a12,smoothstep(.2,.45,k)),cut(w));relief-=.02*cut(w);shine=.15;
      return vec4(o,.1+.85*cut(w));`,
    move: `p+=n*w*.014*sin(p.z*5.-t*2.4);`,
    metal: `mix(base,#ffb03a,.35)`,
    gear: ['b_tear', 'b_tear', 'b_teye', 'b_teye', 'b_ttail', 'b_paw', 'b_paw'],
    at(o, i, t, b) {
      const s = i % 2 ? -1 : 1;
      // the ears twitch at flies
      if (i < 2) { b.sit(o, .5, .5 * s, .02); o.rotateY(.3 * s + (Math.sin(t * 1.3 + i * 2) > .7 ? .5 * Math.sin(t * 30) : 0)); o.scale.setScalar(1.3); return; }
      if (i < 4) { b.sit(o, .59, .85 * s, -.01); o.rotateY(s * .25 * Math.sin(t * .9)); const k = (t * .31) % 1; o.scale.set(1.25 * (k > .95 ? .15 : 1), 1.25, 1.25); return; }
      if (i == 4) { b.sit(o, .05, 0, -.03); o.rotateX(-.5 + .2 * Math.sin(t * 1.7)); o.rotateZ(.75 * Math.sin(t * 2.3)); o.scale.setScalar(1.2); return; }
      // a paw strikes out of the fur
      const k = turn(t, .4, i, 2), q = k < .2 ? k / .2 : k < .32 ? 1 : k < .5 ? 1 - (k - .32) / .18 : 0;
      b.sit(o, .46 - .16 * (k > .2 ? Math.min(1, (k - .2) * 8) : 0), 1.25 * s, -.16 + .17 * q); o.rotateX(k < .2 ? .8 * q : .8 - 1.5 * Math.min(1, (k - .2) * 8)); o.scale.setScalar(q > 0 ? 1.1 : .001);
    },
    view: [0, 0, .65],
    // a growl from deep down and a swipe through the air
    loud: 1.2,
    sound({ tone, noise, rr }, q) {
      tone('sawtooth', rr(95, 115), 64, q ? .07 : .34, q ? .4 : .55, { lp: 720, vib: [27, 30], a: .008 });
      if (q) return;
      tone('sawtooth', 190, 118, .26, .24, { lp: 1300, vib: [34, 42], a: .03 }); noise('bandpass', 700, 380, .3, .5, { q: 2, a: .04 });
      noise('bandpass', 2100, 5200, .07, .55, { q: 1.6, dl: .04, a: .025 });
    },
  },
  {
    name: 'Shark', need: 4500, rank: 69,
    // wet hide with gills that breathe. The jaws are hungry
    color: `float b=(hi-.36)*.5+.022*sin(p.z*7.+.6*sin(t*.9))+.012*sin(p.z*17.),j=.5*ns(u*vec2(26.,40.));
      vec3 o=mix(#5f8fb5,#23405f,smoothstep(.4,1.,hi));o=mix(o,o*1.18,step(.36,j));
      o=mix(o,#8fd3ea,.55*smoothstep(.0,.25,b)*cut(abs(ns(u*4.2+vec2(t*.35,t*.2))-.5+.18*sin(u.x*9.+t))/5.-.006));
      o=mix(o,#f4f8ff,cut(b));o=mix(o,#c3d3e6,cut(b)*step(.37,j));o=inked(o,b,.011);
      float X=u.x*.78+.38,n=floor(X);vec2 g=vec2((fract(X)-.5)/.78,u.y-.0);
      float c=clamp(floor(g.x/.062+.5),-2.,2.),op=.0055+.015*ms(t*2.4-c*.5),l=.155-.02*abs(c),gx=g.x-c*.062+.9*g.y*g.y,d=abs(gx)-op*sqrt(max(0.,1.-g.y*g.y/l/l))+step(l,abs(g.y)),on=step(no.y,.75);
      o=mix(o,#c2203f,cut(d)*on);o=mix(o,#5c0f2c,cut(d+.007)*on);o=inked(o,d+step(l-.01,abs(g.y)),.01*on);relief=.016*on*(1.-smoothstep(0.,.04,abs(gx-.018)))*step(abs(g.y),l)*step(abs(g.x),.17);
      vec2 s=fract(u*1.3+vec2(.1,.3))-.5;s=s*rot(.5);float z=max(abs(s.y+.035*sign(fract(s.x*12.)-.5)*0.)-.006,abs(s.x)-.13);z=min(z,max(abs(fract(s.x*17.)-.5)/17.-.005,max(abs(s.y)-.034,abs(s.x)-.11)));
      o=mix(o,#a9c6da,cut(z)*step(.02,b)*step(.45,h1(floor(u*1.3+vec2(.1,.3)))));relief+=.02*smoothstep(0.,.03,b);shine=.95;
      return vec4(o,.1);`,
    move: `p.x+=w*.022*sin(t*3.-p.z*3.5);`,
    metal: `mix(base,#9fc4de,.35)`,
    gear: ['b_jawup', 'b_jawlo', 'b_dorsal', 'b_sfin', 'b_sfin', 'b_stail', 'b_seye', 'b_seye'],
    at(o, i, t, b) {
      const s = i % 2 ? -1 : 1, sway = Math.sin(t * 3.2);
      if (i < 2) {
        // opens slowly and snaps shut twice
        const k = (t * .55) % 1, a = k < .45 ? k / .45 : k < .5 ? 1 - (k - .45) * 20 : k < .62 ? (k - .5) * 6 : k < .66 ? .72 - (k - .62) * 18 : 0;
        o.position.set(0, b.c + .08, b.z1 - .2); o.rotation.x = (i ? .12 + .62 * Math.max(0, a) : -.04 - .42 * Math.max(0, a)); o.scale.setScalar(Math.min(2.5, (b.r + .04) * 5)); return;
      }
      if (i == 2) { b.sit(o, .56, 0, -.05); o.rotateZ(.14 * sway); o.scale.setScalar(1.3); return; }
      if (i < 5) { b.sit(o, .44, i == 3 ? -1.9 : 1.9, -.05); o.rotateX(.22 * Math.sin(t * 2.1 + i)); o.scale.setScalar(1.1); return; }
      if (i == 5) { b.sit(o, .05, 0, -.06); o.rotation.y = .6 * Math.sin(t * 3.2 - 1); o.scale.setScalar(1.15); return; }
      b.sit(o, .59, 1.1 * (i == 6 ? 1 : -1), -.02); o.scale.setScalar(1.3);
    },
    view: [-.3, 0, .6],
    // two low notes that come closer, and the snap
    loud: 1,
    sound({ tone, noise }, q, n) {
      if (q) { tone('triangle', n % 4 < 2 ? 82 : 87, 80, .06, .6); return noise('bandpass', 2600, 1700, .018, .3, { q: 3 }); }
      tone('sawtooth', 82, 82, .09, .5, { lp: 620 }); tone('sawtooth', 87, 87, .12, .55, { lp: 700, dl: .11 });
      noise('bandpass', 3000, 1500, .022, .8, { q: 2.4, dl: .22 }); tone('triangle', 720, 210, .035, .5, { dl: .22 }); noise('lowpass', 900, 300, .2, .4, { dl: .24, q: 2 });
    },
  },
  {
    name: 'Dragon scales', need: 23500, rank: 96,
    // fire glows under the scales each time a breath runs along them
    color: `vec2 g=vec2(u.x*6.2,u.y*6.6);float n0=floor(g.x),fx=fract(g.x);vec3 o=#ffb41f;float rl=0.,fire=0.;shine=.9;
      for(int i=0;i<2;i++){float n=n0+float(i),l=float(i)+1.-fx,y=g.y+.5*mod(n,2.),c=floor(y),f=fract(y)-.5,wv=ms(n*.55-t*2.6);
        float d=length(vec2(max(0.,l-.72)*(1.+.25*wv),f))-.56+.1*max(0.,l-1.1),id=h1(vec2(n,c)),e=d/6.4+.02*wv*wv;
        vec3 m=mix(#067a70,#12b892,id);m=mix(m,#7b35ff,smoothstep(.55,1.,wv)*.85);m*=.5+.5*smoothstep(.1,.75,l);m=mix(m,mix(m,#ffffff,.4),cut((abs(f)-.05*(1.35-l))/6.4)*step(.45,l));
        vec3 h=mix(#ff2605,#ff7a10,wv);o=mix(o,mix(#14082a,h,smoothstep(.3,.9,wv)),cut(e-.034));fire=mix(fire,smoothstep(.3,.9,wv),cut(e-.034));
        o=mix(o,#ffcf4a,cut(e));o=mix(o,m,cut(e+.011));o=inked(o,e,.007);rl=mix(rl,.05*l-.03*f*f*4.,cut(e));fire=mix(fire,0.,cut(e));}
      float b=(hi-.2)*.5,z=abs(fract(p.z*5.-.6*abs(p.x)*5.)-.5);vec3 k=mix(#ffd873,#e8962a,smoothstep(.1,.5,fract(p.z*5.-.6*abs(p.x)*5.)));k=mix(k,INKC,cut((.5-z)/5.-.006));
      o=mix(o,k,cut(b));o=inked(o,b,.012);rl=mix(rl,.03*(1.-z),cut(b));relief=rl;fire*=1.-cut(b);return vec4(o,.14+.8*fire);`,
    move: `p+=n*w*.017*sin(p.z*3.41-t*2.6);`,
    metal: `mix(base,mix(#ffc93a,#a8641a,step(.5,fract(p.z*4.))),.6)`,
    gear: ['b_dwing', 'b_dwing', 'b_deye', 'b_deye', 'b_dhorn', 'b_dhorn', 'b_smoke', 'b_smoke'],
    at(o, i, t, b) {
      const s = i % 2 ? -1 : 1;
      if (i < 2) {
        // a slow beat, pulled in a little on the way up
        const f = Math.sin(t * 3.4); o.position.set(s * b.r * .55, b.c + b.r * .6, b.z0 + b.L * .36);
        o.rotation.order = 'ZYX'; o.rotation.set(0, (i ? Math.PI : 0) + s * .35, s * (.35 + .5 * f)); o.scale.set(1.5 - .16 * f, 1.5, 1.5); return;
      }
      if (i < 4) { b.sit(o, .59, .95 * s, -.03); const k = (t * .27) % 1; o.rotateY(.35 * Math.sin(t * .8) * s); o.scale.set(1.3 * (k > .955 ? .12 : 1), 1.3, 1.3); return; }
      if (i < 6) { b.sit(o, .54, .42 * s, -.04); o.rotateZ(-.18 * s + .05 * Math.sin(t * 2.6)); o.rotateY(.2 * s); o.scale.setScalar(1.25); return; }
      const k = turn(t, .42, i, 2); b.sit(o, .86, .5 * s, .02 + .55 * k); o.position.z += .1 * k; o.position.x += .06 * s * Math.sin(k * 7);
      o.rotation.set(t, i + t * .8, 0); o.scale.setScalar(Math.max(.001, k < .2 ? .5 + k * 5 : 1.5 * (1 - (k - .2) * 1.25)));
    },
    view: [-.1, 0, .6],
    // a throat full of fire, and leather wings
    loud: 1,
    sound({ tone, noise, rr }, q) {
      tone('sawtooth', rr(74, 84), 38, q ? .07 : .5, q ? .4 : .6, { lp: 900, vib: [19, 20], a: .01 });
      noise('lowpass', 2600, 420, q ? .06 : .48, q ? .35 : .65, { q: 1.3, a: .02 });
      if (q) return;
      tone('sawtooth', 148, 312, .17, .3, { lp: 1900, vib: [41, 55] }); tone('sawtooth', 312, 92, .33, .26, { lp: 1700, vib: [37, 48], dl: .17, rv: .6 });
      for (let i = 0; i < 2; i++) noise('lowpass', 560, 190, .09, .6, { q: 2, a: .03, dl: .2 + i * .17 });
    },
  },
  {
    name: 'Skeleton', need: 6700, rank: 75,
    // ribs over a green ghost light. Every few seconds the whole lot rattles
    color: `float a=step(.72,fract(t*.45)),x=p.z*3.5+2.1*(hi-.42)*(hi-.42)-.3*hi+.03*a*sin(t*55.+floor(p.z*3.5)*2.),i=floor(x),f=fract(x)-.5,top=smoothstep(.62,.85,no.y);
      float pl=ms(t*3.+i*.4)*.5+ms(t*6.)*.2+a*.3,g=ns(vec2(p.z*5.+t*.4,hi*5.-t*1.3));
      vec3 o=mix(#170d2b,#2c1a4d,g);o=mix(o,#0cff8c,smoothstep(.45,.72,g)*(.45+.55*pl)*(1.-abs(hi-.45)*1.2));o=mix(o,#c8ffd8,smoothstep(.72,.85,g)*pl);
      float w=.155+.06*smoothstep(.55,.95,hi)+.05*(1.-smoothstep(.0,.16,hi-.13-.07*h1(vec2(i,2.))))+.018*sin(hi*15.+i*3.),e0=(.13+.07*h1(vec2(i,2.))-hi)*.9;
      float d=length(max(vec2(abs(f)-w+.1,e0*3.5+.1),0.))-.1;d=max(d,min(max(abs(f)-w,e0*3.5),0.)+step(abs(f)-w+.1,0.)*(e0*3.5))/3.5;
      float v=box(vec2(f/3.5,p.x),vec2(.098,.078+.02*cos(f*9.)),.04),on=step(.7,no.y);v=on>.5?v:box(vec2(f/3.5,(hi-.9)*.5),vec2(.108,.05+.012*cos(f*9.)),.035);d=min(d,v);
      float r=.045*sqrt(clamp(-d/.07,0.,1.));relief=r+.03*(1.-smoothstep(-.035,.0,v));
      vec3 b=mix(#d6b98e,#fff4dc,smoothstep(.0,.032,-d));b=mix(b,#8a6a55,cut(abs(f*.28+.04*sin(hi*31.+i*5.))-.0022)*step(.62,h1(vec2(i,7.)))*step(hi,.7)*step(.3,hi));
      o=mix(o,o*.35,cut(d-.022));o=mix(o,b,cut(d));o=inked(o,d,.011);o=mix(o,INKC,cut(abs(v)-.004)*cut(d)*.9);shine=.35*cut(d);
      return vec4(o,mix(.75+.25*pl,.1,cut(d)));`,
    move: `float a=step(.72,fract(t*.45)),i=floor(p.z*3.5);p.y+=w*a*.016*sin(t*55.+i*2.);p.z+=w*a*.012*sin(t*47.+i*3.);p+=n*w*.006*sin(t*2.);`,
    metal: `mix(#fff0d2,#c9a87e,smoothstep(.3,.5,abs(fract(p.z*2.6)-.5)))`,
    gear: ['b_skull', 'b_skjaw', 'b_bone', 'b_bone', 'b_hand', 'b_hand'],
    at(o, i, t, b) {
      const rattle = (t * .45) % 1 > .72 ? 1 : 0;
      if (i < 2) {
        // the jaw hangs on the same hinge as the skull and chatters
        b.sit(o, .6, 0, .02); o.position.y += .02 * rattle * Math.abs(Math.sin(t * 27)); o.scale.setScalar(1.2);
        o.rotateY(.95 * Math.sin(t * 1.1) + .25 * Math.sin(t * 2.7)); o.rotateZ(.1 * Math.sin(t * 2.2));
        if (i) o.rotateX(rattle ? .28 * Math.abs(Math.sin(t * 27)) : .1 + .09 * Math.sin(t * 2)); return;
      }
      if (i < 4) { orbit(o, t * 1.3 + i * Math.PI, b.r + .25, b, b.m + (i - 2.5) * b.L * .4); o.rotation.set(t * 3 + i, t * 1.1, t * 2); return; }
      // a hand that crawls along on its fingers
      const s = i % 2 ? -1 : 1; b.sit(o, .24 + .18 * (i - 4), 1.05 * s, .005 + .018 * Math.abs(Math.sin(t * 6 + i))); o.rotateY(s * .4 + .3 * Math.sin(t * 3 + i * 2)); o.rotateX(.12 * Math.sin(t * 12 + i)); o.scale.setScalar(1.15);
    },
    view: [0, 0, .6],
    // somebody plays the ribs like a xylophone
    loud: 1.3,
    sound({ tone, noise, semi }, q, n) {
      const bone = (f, dl, v) => { tone('triangle', f, f * .97, .045, v, { dl }); tone('sine', f * 3.9, f * 3.8, .016, v * .5, { dl }); };
      const f = 622 * semi([0, 3, 6, 9, 7, 3][n % 6]);
      if (q) return bone(f, 0, .42);
      [0, 3, 7, 6, 12].forEach((k, i) => bone(f * semi(k), i * .042, .5 - i * .06)); noise('bandpass', 2700, 2300, .018, .5, { q: 6 }); noise('bandpass', 480, 900, .3, .22, { q: 7, a: .1, dl: .1, rv: .9 });
    },
  },
];
