// Set B: skins 22 to 35. README.md says how to make one. The gear is modelled in tools/gear_b.js
const TAU = Math.PI * 2;
// 0 to 1 and round again, each piece at its own time
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
// in and out at the ends of its time
const ends = (k, f = 8) => Math.max(0.001, Math.min(1, k * f, (1 - k) * f));
const orbit = (o, a, r, b, z) => o.position.set(Math.cos(a) * r, b.c + Math.sin(a) * r, z);

export default [
  {
    name: 'Honeycomb',
    need: 1150,
    rank: 46,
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
      if (i == 3) {
        b.sit(o, 0.2, 0.3, 0);
        o.rotateZ(0.1 * Math.sin(t * 2));
        o.rotateY(t * 0.8);
        return;
      }
      if (i > 3) {
        const k = turn(t, 0.27, i, 2),
          s = k < 0.7 ? k / 0.7 : 1,
          f = Math.max(0, k - 0.76);
        b.sit(o, i == 4 ? 0.3 : 0.68, Math.PI, -0.02);
        o.rotation.set(0, 0, 0);
        o.scale.set(0.5 + 0.5 * s, 0.2 + 1.1 * s, 0.5 + 0.5 * s).multiplyScalar(k > 0.97 ? 0.001 : 1);
        o.position.y -= f * f * 12;
        return;
      }
      // out of its cell, a round through the air, back in again
      const k = turn(t, 0.16, i, 3);
      let out;
      if (k < 0.12) {
        out = k / 0.12;
      } else if (k > 0.88) {
        out = (1 - k) / 0.12;
      } else {
        out = 1;
      }
      const a = ((k - 0.12) / 0.76) * TAU * (i % 2 ? 1 : -1),
        fly = k > 0.2 && k < 0.8 ? 1 : 0;
      b.sit(o, [0.42, 0.72, 0.12][i], [0.5, -0.5, -0.35][i], -0.12 + 0.12 * out);
      const u = Math.sin(Math.min(1, Math.max(0, (k - 0.12) / 0.76)) * Math.PI);
      o.position.y += u * 0.3 + fly * 0.03 * Math.sin(t * 9 + i);
      o.position.x += Math.sin(a) * 0.2 * u;
      o.position.z += (1 - Math.cos(a)) * 0.09;
      o.rotateY(a + i * 2);
      o.scale.setScalar(1.35);
      o.rotateZ(fly * 0.22 * Math.sin(t * 46 + i) + (1 - fly) * 0.1 * Math.sin(t * 14));
    },
    view: [0, 0, 0.7],
    // a bee flies past your ear: bzzzZZZzzz
    loud: [0.74, 1.1],
    sound({ take }, q, n) {
      const wings = (p, f, g, o, d) => {
        p.tone('sawtooth', f, g, d, 1, { ...o, lp: 2600, vib: [41, f * 0.07] });
        p.tone('square', f * 2.01, g * 2.01, d, 0.35, { ...o, lp: 3800, vib: [33, f * 0.1] });
      };
      if (q) {
        return take(
          '*bee ' + (n % 2),
          0.11,
          (p) => wings(p, n % 2 ? 265 : 215, n % 2 ? 205 : 270, { a: 0.01, stay: 0.6 }, 0.09),
          0.9,
          { pan: Math.sin(n * 0.7) * 0.6, takes: 2 },
        );
      }
      take('*bee', 0.62, (p) => {
        wings(p, 245, 262, { a: 0.2, stay: 0.9 }, 0.05);
        wings(p, 262, 158, { dl: 0.245, a: 0.004, stay: 0.3 }, 0.34);
      });
    },
    hit({ take }) {
      take(
        '*bee hit',
        0.09,
        (p) => {
          p.tone('sawtooth', 330, 420, 0.07, 1, { lp: 3200, vib: [50, 40], stay: 0.5 });
        },
        0.7,
      );
    },
  },
  {
    name: 'Wood and rope',
    need: 55,
    rank: 9,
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
      const k = (t * 0.55) % 1,
        knock = k < 0.5 ? Math.abs(Math.sin(k * 8 * Math.PI)) ** 0.6 : 0;
      if (!i) {
        b.sit(o, 0.58, 0.3, -0.01);
        o.scale.setScalar(1.25);
        if (k > 0.55) {
          o.rotateY(Math.sin(((k - 0.55) / 0.45) * TAU) * 0.9);
        }
        o.rotateX(k < 0.5 ? 0.95 - 0.8 * knock : 0.05 * Math.sin(t * 7));
        return;
      }
      if (i == 1) {
        b.sit(o, 0.36, 1.45, 0.01);
        o.rotation.set(0.08 * Math.sin(t * 2.2), 1.57, 0.1 * Math.sin(t * 1.7));
        return;
      }
      if (i == 2) {
        b.sit(o, 0.2, Math.PI, -0.03);
        o.rotation.set(0.4 * Math.sin(t * 2.4), t * 0.3, 0.15 * Math.sin(t * 1.9));
        return;
      }
      const f = (t * 2.2 + i / 3) % 1;
      b.sit(o, 0.68, 0.3, 0);
      o.position.x += (i - 4) * 0.3 * f;
      o.position.y += 0.9 * f - 1.3 * f * f;
      o.position.z += 0.22 * f;
      o.rotation.set(t * 11 + i, t * 7, i);
      o.scale.setScalar(k < 0.6 ? 1.3 * ends(f, 5) : 0.001);
    },
    view: [0, 0, 0.7],
    // the woodpecker is at work: tok, trrrrrrrk
    loud: [1.9, 1.4],
    sound({ take }, q, n) {
      const peck = (p, t, v) => {
        p.struck('wood', 690, v, { dl: t, d: 0.6, hard: 2 });
        p.struck('log', 300, v * 0.6, { dl: t, d: 0.5 });
      };
      if (q) {
        return n % 6 > 3
          ? 0
          : take(
              '*peck q',
              0.13,
              (p) => {
                peck(p, 0, 1);
                if (n % 6 == 3) {
                  peck(p, 0.04, 0.8);
                }
              },
              0.9,
              { rate: n % 6 == 3 ? 0.8 : 1 },
            );
      }
      take('*peck', 0.62, (p) => {
        p.struck('log', 130, 1, { d: 0.8 });
        peck(p, 0, 0.6);
        for (let i = 0, t = 0.13; i < 12; i++) {
          peck(p, t, 0.85 - i * 0.055);
          t += 0.04 * 0.965 ** i;
        }
      });
    },
    hit({ take }) {
      take(
        '*peck hit',
        0.08,
        (p) => {
          p.struck('wood', 950, 1, { d: 0.6, hard: 2 });
          p.struck('wood', 950, 0.7, { dl: 0.035, d: 0.5 });
        },
        0.9,
      );
    },
  },
  {
    name: 'Cardboard',
    need: 20,
    rank: 3,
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
      if (i < 2) {
        b.sit(o, 0.74, 0, 0);
        if (i) {
          o.position.y += 0.3;
          o.position.z += 0.04;
          o.rotation.set(0, 0, t * 5 + 2 * Math.sin(t));
        }
        o.scale.setScalar(1.25);
        return;
      }
      if (i < 4) {
        b.sit(o, 0.09, i == 2 ? 0.75 : -0.75, 0);
        o.rotateY(-1.57);
        o.rotateX((i == 2 ? 1 : -1) * 0.07 * Math.sin(t * 6));
        return;
      }
      // the ends of the tape have come off and flap
      if (i < 7) {
        b.sit(o, [0.3, 0.52, 0.5][i - 4], [0.6, 1.5, -0.9][i - 4], 0);
        o.rotateY([0.5, 2.6, -2.2][i - 4]);
        o.rotateX(-0.28 - 0.32 * Math.sin(t * 9 + i * 2) - 0.12 * Math.sin(t * 23 + i));
        return;
      }
      b.sit(o, 0.46, 0.55, -0.01);
      o.rotateY(1.57);
      o.rotateX(0.5 + 0.28 * Math.sin(t * 2.6));
    },
    view: [0, 0, 0.7],
    // tape is torn off the roll, krrrrTSCH, and the empty box falls over
    loud: [1.6, 1.9],
    sound({ take }, q, n) {
      const rip = (p, d, v) => {
        p.noise('bandpass', 1500, 4300, d, v, { a: d * 0.6, stay: 0.9, q: 1, flut: [62, 0.95] });
        p.noise('highpass', 4200, 5600, d, v * 0.5, { a: d * 0.7, stay: 0.9, grain: 6000 });
      };
      const box = (p, t, v) => {
        p.struck('log', 105, v, { dl: t, d: 0.55, sag: 0.2 });
        p.noise('lowpass', 800, 250, 0.07, v, { dl: t });
      };
      if (q) {
        return take(
          '*box ' + (n % 4 == 3),
          0.18,
          (p) => {
            if (n % 4 == 3) {
              rip(p, 0.1, 1);
            } else {
              p.struck('log', 190, 0.8, { d: 0.5 });
              p.struck('log', 340, 0.6, { d: 0.4 });
              p.noise('bandpass', 1300, 600, 0.05, 1.2, { q: 1 });
              p.room('box', 0.3);
            }
          },
          n % 4 == 3 ? 0.5 : 1,
          { wild: 0.08, rate: (n % 4) % 2 ? 1.3 : 1 },
        );
      }
      take('*box', 0.55, (p) => {
        rip(p, 0.2, 0.8);
        p.noise('highpass', 3200, 2200, 0.02, 1, { dl: 0.3 });
        box(p, 0.34, 1.1);
        p.room('box', 0.35);
      });
    },
    hit({ take }) {
      take(
        '*box hit',
        0.1,
        (p) => {
          p.struck('log', 170, 1, { d: 0.4 });
          p.noise('bandpass', 1400, 700, 0.03, 0.8);
        },
        0.9,
      );
    },
  },
  {
    name: 'Toy bricks',
    need: 150,
    rank: 18,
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
      const k = turn(t, 0.3, i * 3, 5);
      let f;
      if (k < 0.15) {
        f = 0;
      } else if (k < 0.4) {
        f = 1 - (1 - (k - 0.15) * 4) ** 3;
      } else if (k < 0.78) {
        f = 1;
      } else if (k < 0.86) {
        f = 1 - ((k - 0.78) / 0.08) ** 2;
      } else {
        f = 0;
      }
      b.sit(o, [0.14, 0.36, 0.6, 0.84, 0.1][i], [0.45, -0.5, 0.3, -0.2, -1.1][i], 0.04 + 0.42 * f);
      o.rotateY(f * 5 + i);
      o.rotateX(f * TAU * (i % 2 ? 1 : -1));
      o.rotateZ(f * 0.5);
      const s = k > 0.86 && k < 0.95 ? Math.sin(((k - 0.86) / 0.09) * Math.PI) * 0.3 : 0;
      o.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
    },
    view: [0, 0, 0.65],
    // click, clack, and the whole box of them is poured out
    loud: [1.3, 1.2],
    sound({ take }, q, n) {
      const brick = (p, f, t, v) => {
        p.struck('plastic', f, v, { dl: t, hard: 2, d: 1.2 });
        p.noise('highpass', 3800, 3000, 0.004, v * 0.6, { dl: t, a: 0.0003 });
      };
      if (q) {
        return take('*brick q', 0.06, (p) => brick(p, 1250, 0, 1), 0.9, {
          takes: 4,
          rate: [1, 0.72, 1.3, 0.6, 1.1, 0.8][n % 6],
          wild: 0.03,
        });
      }
      take('*brick', 0.6, (p) => {
        brick(p, 1500, 0, 0.9);
        brick(p, 880, 0.075, 1);
        for (let i = 0, t = 0.18; i < 15; i++) {
          brick(p, p.rr(900, 2700), t, 0.6 * (1 - i / 17));
          t += p.rr(0.008, 0.042);
        }
      });
    },
    hit({ take }) {
      take(
        '*brick hit',
        0.08,
        (p) => {
          brick(1900, 0);
          brick(1300, 0.022);
          function brick(f, t) {
            p.struck('plastic', f, 1, { dl: t, hard: 2 });
          }
        },
        0.8,
        { wild: 0.1 },
      );
    },
  },
  {
    name: 'Balloon animal',
    need: 670,
    rank: 38,
    // twisted from long balloons. A puff of air wanders through it
    color: `float x=u.x*3.1+.35,s=fract(x)-.5,i=floor(x),k=mod(i,4.);vec3 m=k<1.?#ff3d7f:k<2.?#ffb400:k<3.?#19c3ff:#8f4dff;
      float b=sqrt(max(0.,.25-s*s)),e=(.5-abs(s))/3.1;relief=.1*b+.008*sin(u.y*70.)*(1.-smoothstep(.0,.05,e));
      vec3 o=mix(m*.82,m,smoothstep(0.,.35,hi));o=mix(o,mix(m,#ffffff,.5),smoothstep(.35,.9,rim)*.8);
      o=mix(o,INKC,cut(e-.0055));
      vec2 w=vec2((s+.12)/3.1,(hi-.74)*.3);o=mix(o,#ffffff,cut(box(w,vec2(.062,.014),.013)));o=mix(o,#ffffff,cut(length(w-vec2(.09,0.))-.013));
      shine=1.;return vec4(o,.14);`,
    move: `float x=p.z*3.1+.35;p+=n*w*(.05*sqrt(max(0.,.25-(fract(x)-.5)*(fract(x)-.5)))-.018+.012*sin(t*3.-p.z*5.));`,
    metal: `mix(base,#ffd9ea,.6)`,
    gear: ['b_hound', 'b_pom', 'b_float', 'b_float', 'b_float'],
    at(o, i, t, b) {
      if (!i) {
        b.sit(o, 0.6, 0, -0.01);
        o.rotateY(0.9 * Math.sin(t * 1.3));
        o.rotateZ(0.14 * Math.sin(t * 4));
        const s = 0.05 * Math.sin(t * 5);
        o.scale.set(1.35 - s, 1.35 + s, 1.35 - s);
        return;
      }
      if (i == 1) {
        b.sit(o, 0.07, 0, -0.01);
        o.rotateZ(0.5 * Math.sin(t * 9));
        return;
      }
      b.sit(o, [0.26, 0.3, 0.22][i - 2], [0, 0.45, -0.45][i - 2], 0);
      o.rotation.set(0.22 * Math.sin(t * 1.1 + i), 0, [0, -0.42, 0.42][i - 2] + 0.12 * Math.sin(t * 1.6 + i * 2));
      o.scale.setScalar(1.15);
    },
    view: [0, 0, 0.7],
    // eek-eek, twisted once more, and then the air gets out: pffrrrt
    loud: [0.65, 0.72],
    sound({ take }, q, n) {
      const eek = (p, f, g, t, d, v) => {
        p.tone('triangle', f, g, d, v, { dl: t, a: 0.008, stay: 0.5, vib: [73, f * 0.12], fm: [0.5, 0.25, 0.1] });
        p.noise('bandpass', f * 2, g * 2, d, v * 0.3, { dl: t, q: 5 });
      };
      if (q) {
        return n % 4 == 3
          ? 0
          : take(
              '*eek ' + (n % 2),
              0.08,
              (p) => (n % 2 ? eek(p, 1500, 1050, 0, 0.06, 1) : eek(p, 1000, 1600, 0, 0.07, 1)),
              0.7,
              { takes: 4, wild: 0.07 },
            );
      }
      take('*eek', 0.62, (p) => {
        eek(p, 980, 1500, 0, 0.07, 0.8);
        eek(p, 1300, 1950, 0.1, 0.06, 0.8);
        p.tone('sawtooth', 130, 330, 0.36, 1, { dl: 0.2, a: 0.01, stay: 0.5, lp: 1900, flut: [29, 0.9], vib: [6, 45] });
        p.noise('bandpass', 900, 2200, 0.36, 0.5, { dl: 0.2, stay: 0.5, flut: [29, 0.8] });
      });
    },
    hit({ take }) {
      take('*eek hit', 0.06, (p) => p.tone('triangle', 1700, 2400, 0.05, 1, { vib: [80, 250], stay: 0.4 }), 0.6, {
        wild: 0.1,
      });
    },
  },
  {
    name: 'Plush',
    need: 2100,
    rank: 57,
    // a monster sewn from scraps. Its seams breathe, and the zip is a mouth
    color: `vec2 g=u*vec2(1.9,3.1)+vec2(.15,.5);g.x+=.5*mod(floor(g.y),2.);vec2 c=floor(g),f=(fract(g)-.5)/vec2(1.9,3.1);float h=h1(c),e=box(f,vec2(.263,.161),.04);
      vec3 o=h<.34?#6a7bff:h<.58?mix(#ffcf5a,#ff8b3d,cut(length(fract(u*11.)-.5)-.27)):h<.8?mix(#2fb9a0,#8ff0d2,.5*step(.5,fract(u.x*9.))+.5*step(.5,fract(u.y*9.))):#ff6f7d;
      float w=ns(u*vec2(46.,30.)+vec2(0.,2.*ns(u*9.)));o=o*(.84+.3*step(.45,w));
      float b=.007+.011*ms(t*2.2+p.z*3.);relief=.05*(1.-smoothstep(-.09,-.004,e))+.004*w;
      o=mix(o,mix(#ffffff,#d9def2,step(.5,ns(u*30.))),cut(-e-b));o=inked(o,e+b,.008);
      float a=abs(f.x)*1.9>abs(f.y)*3.1?f.y:f.x,s=max(abs(fract(a*17.)-.5)/17.-.009,abs(e+.008)-.024);o=mix(o,#fff6df,cut(s));o=inked(o,s,.005);
      float z=(hi-.4)*.5,m=.014+.075*smoothstep(.45,1.,sin(u.x*3.2-t*1.3)),d=abs(z)-m,y=abs(fract(u.x*19.)-.5);
      vec3 n=mix(#2b1230,#ffffff,cut((abs(z)-m+.05*(1.-2.*y))*-1.)*step(.03,m));
      if(no.y<.8){o=mix(o,#3a2b55,cut(d-.022));o=mix(o,n,cut(d));o=mix(o,mix(#ffd84a,#c98a1f,step(.25,y)),cut(abs(d-.008)-.008));o=inked(o,d-.022,.007);}
      shine=.05;return vec4(o,.12);`,
    move: `p+=n*w*.013*sin(t*2.2+p.z*3.);`,
    gear: ['b_button', 'b_button', 'b_ear', 'b_ear', 'b_needle', 'b_fluff', 'b_fluff'],
    at(o, i, t, b) {
      if (i < 2) {
        b.sit(o, 0.58, i ? -0.95 : 0.95, 0);
        o.rotateY(0.5 * Math.sin(t * 1.4 + i));
        o.scale.setScalar(i ? 0.85 : 1.15);
        return;
      }
      if (i < 4) {
        b.sit(o, 0.5, i == 2 ? 0.6 : -0.6, -0.04);
        o.scale.setScalar(1.25);
        o.rotateZ((i == 2 ? -1 : 1) * (0.35 + 0.22 * Math.sin(t * 2.6 + i)));
        o.rotateX(0.18 * Math.sin(t * 3.7 + i));
        return;
      }
      // the needle dives in and comes out again, always sewing
      if (i == 4) {
        const k = t * 2.4;
        b.sit(o, 0.24, 0.9, 0.1 + 0.1 * Math.sin(k));
        o.position.z += 0.1 * Math.cos(k);
        o.rotateX(0.5 * Math.cos(k));
        return;
      }
      const k = turn(t, 0.25, i, 2);
      b.sit(o, 0.3 + 0.25 * (i - 5), 0.2, -0.05 + 0.5 * k);
      o.position.x += 0.12 * Math.sin(t * 2 + i) * k;
      o.rotation.set(t, t * 0.7, i);
      o.scale.setScalar(ends(k, 5));
    },
    view: [0, 0, 0.7],
    // fwump, a pillow in the face, and the zip goes up
    loud: [2.5, 1.3],
    sound({ take }, q, n) {
      const zip = (p, a, b, t, d, v) => {
        const m = (d / 0.0095) | 0;
        for (let i = 0; i < m; i++) {
          const f = a * (b / a) ** (i / m);
          p.noise('bandpass', f, f, 0.008, v, { dl: t + i * 0.0095, q: 4, a: 0.001 });
        }
      };
      if (q) {
        return take(
          '*zip ' + ((n % 4) % 3),
          0.12,
          (p) => {
            const k = (n % 4) % 3;
            if (k) {
              zip(p, k > 1 ? 3600 : 1100, k > 1 ? 1100 : 3600, 0, 0.085, 1);
            } else {
              p.struck('flesh', 95, 1);
              p.noise('lowpass', 520, 200, 0.08, 1);
            }
          },
          (n % 4) % 3 ? 0.65 : 1,
          { wild: 0.06 },
        );
      }
      take('*zip', 0.52, (p) => {
        p.struck('flesh', 72, 1, { d: 1.6 });
        p.noise('lowpass', 620, 150, 0.17, 1.2, { a: 0.006 });
        zip(p, 800, 4200, 0.19, 0.28, 1.7);
      });
    },
    hit({ take }) {
      take(
        '*zip hit',
        0.1,
        (p) => {
          p.noise('lowpass', 900, 260, 0.08, 1);
          p.struck('flesh', 140, 0.8);
        },
        1,
      );
    },
  },
  {
    name: 'Graffiti',
    need: 345,
    rank: 28,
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
      const n = i % 2,
        k = turn(t, 0.3, n, 2),
        s = n ? -1 : 1,
        on = k > 0.35 && k < 0.85,
        a = s * (1.15 + 0.3 * Math.sin(t * 0.9 + n));
      const z = b.m + b.L * (0.12 * s + 0.16 * Math.sin(t * 0.8 + n * 2)),
        sh = k < 0.3 ? Math.sin(t * 38) * 0.06 : 0;
      const out = b.r + (i < 2 ? 0.3 : 0.2),
        y = b.c + 0.16;
      o.position.set(Math.sin(a) * out, y + Math.cos(a) * out * 0.5 + sh, z);
      o.rotation.set(0, s * 1.57 + Math.PI, 0);
      o.scale.setScalar(1.4);
      if (i < 2) {
        if (k < 0.3) {
          o.rotation.z = 0.5 * Math.sin(t * 38);
        }
        return;
      }
      o.scale.setScalar(on ? 1.3 + 0.3 * Math.sin(t * 31 + n) : 0.001);
    },
    view: [0, 0, 0.6],
    // shake the can, tikka-tikka, psssht
    loud: [1.3, 1.4],
    sound({ take }, q, n) {
      const ball = (p, t, v) => {
        p.struck('tin', p.rr(1750, 2100), v, { dl: t, d: 0.3, hard: 2 });
        p.struck('tin', 620, v * 0.4, { dl: t, d: 0.25 });
      };
      const spray = (p, t, d, v) => {
        p.noise('highpass', 5200, 6000, d, v, { dl: t, a: 0.012, stay: 0.75 });
        p.noise('bandpass', 2900, 3300, d, v * 0.6, { dl: t, a: 0.008, stay: 0.7, q: 1.5 });
      };
      if (q) {
        return n % 4 == 3
          ? 0
          : take(
              '*spray ' + (n % 4 == 2),
              0.2,
              (p) => {
                if (n % 4 == 2) {
                  spray(p, 0, 0.19, 1);
                } else {
                  ball(p, 0, 1);
                  ball(p, 0.045, 0.6);
                }
              },
              0.7,
            );
      }
      take('*spray', 0.62, (p) => {
        ball(p, 0, 0.9);
        ball(p, 0.06, 0.6);
        ball(p, 0.115, 0.9);
        ball(p, 0.17, 0.6);
        spray(p, 0.235, 0.34, 0.8);
      });
    },
    hit({ take }) {
      take('*spray hit', 0.07, (p) => p.noise('highpass', 4800, 6400, 0.06, 1, { a: 0.006, stay: 0.5 }), 0.6);
    },
  },
  {
    name: 'Comic book',
    need: 515,
    rank: 34,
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
      const k = (t * 0.62 + i * 0.37) % 1,
        n = Math.floor(t * 0.62 + i * 0.37),
        s = i % 2 ? -1 : 1,
        a = s * (0.5 + 0.9 * Math.abs(Math.sin(n * 2.3 + i)));
      const z = b.z0 + b.L * (0.12 + 0.76 * Math.abs(Math.sin(n * 7.1 + i * 2.7)));
      let g;
      if (k < 0.1) {
        g = 0.01 + Math.sin(k * 10 * 2.2) * 1.3;
      } else if (k < 0.5) {
        g = 1.05 + 0.04 * Math.sin(t * 40);
      } else {
        g = Math.max(0.001, 1 - (k - 0.5) * 9);
      }
      o.position.set(Math.sin(a) * (b.r + 0.12), b.c + Math.cos(a) * (b.r + 0.12) + (i == 2 || i == 3 ? 0.12 : 0), z);
      o.rotation.set(0, s * 0.75, 0.25 * Math.sin(n * 5 + i));
      o.scale.setScalar(g);
    },
    view: [0, 0, 0.6],
    // the hero lands on the cover: POW, da-DAAA
    loud: [1.1, 1.2],
    sound({ take, semi }, q, n) {
      const brass = (p, f, g, t, d, v) => {
        for (const [k, w] of [
          [1, 1],
          [1.5, 0.6],
          [2, 0.7],
          [2.52, 0.45],
        ]) {
          p.tone('sawtooth', f * k, g * k, d, v * w, { dl: t, a: 0.014, stay: 0.6, lp: 3000, fm: [1, 0.5, 0.1] });
        }
      };
      if (q) {
        return (n % 8) % 3 == 2
          ? 0
          : take('*pow q', 0.12, (p) => brass(p, 233, 233, 0, 0.1, 1), 0.8, {
              takes: 2,
              wild: 0,
              rate: semi([0, 0, 0, 3, 3, 0, 5, 7][n % 8]),
            });
      }
      take('*pow', 0.66, (p) => {
        p.noise('bandpass', 1500, 500, 0.07, 2.4, { a: 0.0005 });
        p.drop(75, 2, 0.12);
        brass(p, 175, 175, 0.09, 0.07, 0.8);
        brass(p, 233, 233, 0.18, 0.3, 1);
        brass(p, 233, 150, 0.46, 0.12, 0.5);
      });
    },
    hit({ take }) {
      take(
        '*pow hit',
        0.09,
        (p) => {
          p.noise('bandpass', 1700, 700, 0.05, 1, { a: 0.0004 });
          p.tone('square', 330, 110, 0.05, 0.5, { lp: 2400 });
        },
        1,
      );
    },
  },
  {
    name: 'Origami',
    need: 2650,
    rank: 61,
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
      if (i > 5) {
        orbit(o, -t * 1.5 + i * Math.PI, b.r + 0.24, b, b.m + (i - 6.5) * b.L * 0.5);
        o.rotation.set(0, 1.57 + 0.5 * Math.sin(t + i), -t * 6);
        return;
      }
      // a crane is a body and two wings that hang on it
      const n = i < 3 ? 0 : 1,
        a = t * 0.8 + n * Math.PI,
        R = b.r + 0.34,
        f = 0.25 + 0.6 * Math.sin(t * 7 + n * 2),
        w = i % 3;
      o.position.set(
        Math.cos(a) * R * 0.8,
        b.c + b.r + 0.2 + 0.08 * Math.sin(t * 2 + n) - 0.035 * Math.sin(t * 7 + n * 2),
        b.z0 + b.L * 0.42 - Math.sin(a) * b.L * 0.32,
      );
      o.rotation.order = 'YXZ';
      o.rotation.y = Math.atan2(-Math.sin(a) * R * 0.8, -Math.cos(a) * b.L * 0.32);
      let picked;
      if (w == 1) {
        picked = f;
      } else if (w == 2) {
        picked = Math.PI - f;
      } else {
        picked = 0;
      }
      o.rotation.z = picked;
      o.scale.setScalar(1.55);
    },
    view: [0, 0, 0.5],
    // fold, fold, and the crane flaps away: fffrrrrt
    loud: [1.8, 1.7],
    sound({ take }, q, n) {
      const fold = (p, a, b, t, d, v) => {
        p.noise('bandpass', a, b, d, v, { dl: t, q: 1.6, a: d * 0.4, grain: 9000 });
        p.noise('highpass', 5600, 5600, 0.006, v, { dl: t + d });
      };
      const flap = (p, t, v) => p.noise('bandpass', 2600, 1400, 0.022, v, { dl: t, q: 2.2, a: 0.007 });
      if (q) {
        return n % 4 == 3
          ? take(
              '*fold flap',
              0.12,
              (p) => {
                flap(p, 0, 1);
                flap(p, 0.035, 0.8);
                flap(p, 0.07, 0.6);
              },
              0.7,
            )
          : take(
              '*fold ' + (n % 2),
              0.07,
              (p) => (n % 2 ? fold(p, 6400, 3000, 0, 0.04, 1) : fold(p, 2700, 6400, 0, 0.045, 1)),
              1,
              { takes: 4 },
            );
      }
      take('*fold', 0.68, (p) => {
        fold(p, 2600, 6600, 0, 0.07, 0.9);
        fold(p, 6400, 2800, 0.11, 0.06, 0.8);
        for (let i = 0, t = 0.24; i < 10; i++) {
          flap(p, t, 0.9 * (1 - i * 0.075));
          t += 0.034 + i * 0.0016;
        }
      });
    },
    hit({ take }) {
      take(
        '*fold hit',
        0.05,
        (p) => {
          p.noise('bandpass', 3600, 2400, 0.035, 1, { q: 1.3, grain: 7000 });
        },
        0.9,
      );
    },
  },
  {
    name: 'Stained glass',
    need: 14500,
    rank: 88,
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
      if (!i) {
        o.position.set(0, b.c, b.z0 + b.L * 0.04);
        o.rotation.z = t * 0.5;
        o.scale.setScalar((b.r + 0.24) * 2);
        return;
      }
      const n = i < 4 ? 0 : 1,
        w = (i - 1) % 3,
        a = t * 0.7 + n * Math.PI,
        f = 0.35 + 0.85 * Math.sin(t * 9 + n * 2);
      o.position.set(
        Math.sin(a) * (b.r + 0.25),
        b.c + b.r + 0.14 + 0.1 * Math.sin(t * 2.3 + n * 2),
        b.z0 + b.L * (0.5 + 0.24 * Math.sin(a * 2)),
      );
      o.rotation.order = 'YXZ';
      o.rotation.y = 0.7 * Math.sin(t * 1.1 + n * 3) + n * 2;
      o.rotation.x = -0.35;
      let picked2;
      if (w == 1) {
        picked2 = f;
      } else if (w == 2) {
        picked2 = Math.PI - f;
      } else {
        picked2 = 0;
      }
      o.rotation.z = picked2;
      o.scale.setScalar(1.5);
    },
    view: [0, 0, 0.5],
    // the big organ in the church: da-da-DAAA
    loud: [0.69, 0.65],
    sound({ take, semi }, q, n) {
      const pipe = (p, f, t, d, v, all = 7) => {
        for (const [k, w] of [
          [1, 1],
          [2, 0.7],
          [4, 0.4],
          [0.5, 0.5],
          [3, 0.35],
          [6, 0.15],
          [8, 0.18],
        ].slice(0, all)) {
          p.tone('sine', f * k, f * k, d, v * w, { dl: t, a: 0.012, stay: 0.85 });
        }
        p.noise('bandpass', f * 4, f * 4, 0.02, v * 0.4, { dl: t, q: 2 });
      };
      if (q) {
        return take('*organ q', 0.1, (p) => pipe(p, 392, 0, 0.09, 1), 0.8, {
          takes: 1,
          wild: 0,
          rate: semi([0, 12, 7, 12, 3, 12, 7, 12, -2, 10, 7, 10, 3, 10, 7, 10][n % 16]),
        });
      }
      take(
        '*organ',
        0.7,
        (p) => {
          pipe(p, 1175, 0, 0.06, 0.7);
          pipe(p, 1047, 0.075, 0.05, 0.7);
          for (const s of [0, 3, 7]) {
            pipe(p, 1175 * semi(s), 0.14, 0.4, 0.5, 3);
          }
          pipe(p, 147, 0.14, 0.42, 1.1);
        },
        1,
        { rate: semi([0, -2, 3, 5][n % 4]), wild: 0, takes: 1, rv: 1 },
      );
    },
    hit({ take }) {
      take(
        '*organ hit',
        0.16,
        (p) => {
          p.struck('glass', 2093, 1, { d: 0.2 });
          p.struck('glass', 3136, 0.6, { dl: 0.02, d: 0.15 });
        },
        0.8,
      );
    },
  },
  {
    name: 'Tiger stripe',
    need: 1450,
    rank: 50,
    // muscles roll under the stripes, and now and then three claws tear it open
    color: `float j=.05*abs(fract(u.y*23.)-.5)+.03*ns(u*19.),x=u.x*3.3+.28*sin(hi*5.+t*1.3+u.x*2.)+.3,i=floor(x),f=abs(fract(x)-.5),l=.3*h1(vec2(i,4.));
      vec3 o=mix(#ffb03a,#ff7414,smoothstep(.25,.95,hi+j));o=mix(o,#ffca6a,.55*smoothstep(.55,.9,ms(p.z*5.-t*2.4))*(1.-abs(hi-.5)));
      float b=(hi-.24+.05*sin(u.x*9.+t))*.5-j*.6;o=mix(o,#fff4e2,cut(b));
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
      if (i < 2) {
        b.sit(o, 0.5, 0.5 * s, 0.02);
        o.rotateY(0.3 * s + (Math.sin(t * 1.3 + i * 2) > 0.7 ? 0.5 * Math.sin(t * 30) : 0));
        o.scale.setScalar(1.3);
        return;
      }
      if (i < 4) {
        b.sit(o, 0.59, 0.85 * s, -0.01);
        o.rotateY(s * 0.25 * Math.sin(t * 0.9));
        const k = (t * 0.31) % 1;
        o.scale.set(1.25 * (k > 0.95 ? 0.15 : 1), 1.25, 1.25);
        return;
      }
      if (i == 4) {
        b.sit(o, 0.05, 0, -0.03);
        o.rotateX(-0.5 + 0.2 * Math.sin(t * 1.7));
        o.rotateZ(0.75 * Math.sin(t * 2.3));
        o.scale.setScalar(1.2);
        return;
      }
      // a paw strikes out of the fur
      const k = turn(t, 0.4, i, 2);
      let q;
      if (k < 0.2) {
        q = k / 0.2;
      } else if (k < 0.32) {
        q = 1;
      } else if (k < 0.5) {
        q = 1 - (k - 0.32) / 0.18;
      } else {
        q = 0;
      }
      b.sit(o, 0.46 - 0.16 * (k > 0.2 ? Math.min(1, (k - 0.2) * 8) : 0), 1.25 * s, -0.16 + 0.17 * q);
      o.rotateX(k < 0.2 ? 0.8 * q : 0.8 - 1.5 * Math.min(1, (k - 0.2) * 8));
      o.scale.setScalar(q > 0 ? 1.1 : 0.001);
    },
    view: [0, 0, 0.65],
    // RRAAAOW, and a paw with three claws
    loud: [0.69, 0.43],
    sound({ take }, q, n) {
      const claw = (p, t) => [0, 0.03, 0.06].forEach((s) => p.air(3400, 0.09, 0.5, { dl: t + s, at: 0.4, edge: 0.5 }));
      if (q) {
        if (n % 4) {
          if (n % 2) {
            return 0;
          } else {
            return take('*tiger claw', 0.1, (p) => p.air(3600, 0.09, 1, { at: 0.4, edge: 0.6 }), 0.7);
          }
        } else {
          return take(
            '*tiger q',
            0.3,
            (p) => {
              p.say('oao', [115, 190, 95], 0.28, 1, { rough: 0.9, breath: 0.6, size: 0.8 });
              p.drive(2);
            },
            1,
            { wild: 0.1 },
          );
        }
      }
      take('*tiger', 0.62, (p) => {
        p.say('uoaao', [105, 150, 215, 180, 80], 0.46, 1, { rough: 0.9, breath: 0.7, size: 0.78 });
        p.tone('sawtooth', 62, 48, 0.4, 0.35, { lp: 420, flut: [27, 0.8], a: 0.04, stay: 0.5 });
        p.drive(2.4);
        claw(p, 0.36);
      });
    },
    hit({ take }) {
      take(
        '*tiger hit',
        0.09,
        (p) => {
          p.air(3800, 0.05, 1, { at: 0.4, edge: 0.5 });
          p.air(3000, 0.05, 0.8, { dl: 0.025, at: 0.4, edge: 0.5 });
        },
        0.9,
      );
    },
  },
  {
    name: 'Shark',
    need: 4500,
    rank: 69,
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
      const sway = Math.sin(t * 3.2);
      if (i < 2) {
        // opens slowly and snaps shut twice
        const k = (t * 0.55) % 1;
        let a;
        if (k < 0.45) {
          a = k / 0.45;
        } else if (k < 0.5) {
          a = 1 - (k - 0.45) * 20;
        } else if (k < 0.62) {
          a = (k - 0.5) * 6;
        } else if (k < 0.66) {
          a = 0.72 - (k - 0.62) * 18;
        } else {
          a = 0;
        }
        o.position.set(0, b.c + 0.08, b.z1 - 0.2);
        o.rotation.x = i ? 0.12 + 0.62 * Math.max(0, a) : -0.04 - 0.42 * Math.max(0, a);
        o.scale.setScalar(Math.min(2.5, (b.r + 0.04) * 5));
        return;
      }
      if (i == 2) {
        b.sit(o, 0.56, 0, -0.05);
        o.rotateZ(0.14 * sway);
        o.scale.setScalar(1.3);
        return;
      }
      if (i < 5) {
        b.sit(o, 0.44, i == 3 ? -1.9 : 1.9, -0.05);
        o.rotateX(0.22 * Math.sin(t * 2.1 + i));
        o.scale.setScalar(1.1);
        return;
      }
      if (i == 5) {
        b.sit(o, 0.05, 0, -0.06);
        o.rotation.y = 0.6 * Math.sin(t * 3.2 - 1);
        o.scale.setScalar(1.15);
        return;
      }
      b.sit(o, 0.59, 1.1 * (i == 6 ? 1 : -1), -0.02);
      o.scale.setScalar(1.3);
    },
    view: [-0.3, 0, 0.6],
    // water parts, the jaws slam, KLACK, gulp
    loud: [1.4, 1.4],
    sound({ take }, q, n) {
      const jaws = (p, t, v) => {
        p.struck('stone', 620, v, { dl: t, d: 1.6, hard: 2 });
        p.struck('log', 230, v * 0.8, { dl: t, d: 0.4 });
        p.noise('bandpass', 2600, 1300, 0.018, v, { dl: t, a: 0.0004 });
      };
      const gulp = (p, t, v) => {
        p.tone('sine', 420, 130, 0.09, v, { dl: t, sw: 0.05 });
        p.tone('sine', 150, 290, 0.06, v * 0.7, { dl: t + 0.09 });
      };
      if (q) {
        return n % 4 == 3
          ? take('*shark gulp', 0.16, (p) => gulp(p, 0, 1), 0.9)
          : take('*shark q', 0.1, (p) => jaws(p, 0, 1), 1, { rate: [1, 0.8, 1][n % 4], wild: 0.04 });
      }
      take('*shark', 0.62, (p) => {
        p.noise('lowpass', 300, 2400, 0.03, 0.8, { a: 0.19, q: 1.5 });
        jaws(p, 0.21, 1.2);
        jaws(p, 0.25, 0.5);
        gulp(p, 0.38, 0.9);
      });
    },
    hit({ take }) {
      take(
        '*shark hit',
        0.06,
        (p) => {
          p.struck('stone', 760, 1, { hard: 2, d: 1.3 });
          p.struck('stone', 560, 0.7, { dl: 0.02 });
        },
        0.9,
      );
    },
  },
  {
    name: 'Dragon scales',
    need: 23500,
    rank: 96,
    // fire glows under the scales each time a breath runs along them
    color: `vec2 g=vec2(u.x*6.2,u.y*6.6);float n0=floor(g.x),fx=fract(g.x);vec3 o=#ffb41f;float rl=0.,fire=0.;shine=.9;
      for(int i=0;i<2;i++){float n=n0+float(i),l=float(i)+1.-fx,y=g.y+.5*mod(n,2.),c=floor(y),f=fract(y)-.5,wv=ms(n*.55-t*2.6);
        float d=length(vec2(max(0.,l-.72)*(1.+.25*wv),f))-.56+.1*max(0.,l-1.1),id=h1(vec2(n,c)),e=d/6.4+.02*wv*wv;
        vec3 m=mix(#067a70,#12b892,id);m=mix(m,#7b35ff,smoothstep(.55,1.,wv)*.85);m*=.5+.5*smoothstep(.1,.75,l);m=mix(m,mix(m,#ffffff,.4),cut((abs(f)-.05*(1.35-l))/6.4)*step(.45,l));
        vec3 h=mix(#ff2605,#ff7a10,wv);o=mix(o,mix(#14082a,h,smoothstep(.3,.9,wv)),cut(e-.034));fire=mix(fire,smoothstep(.3,.9,wv),cut(e-.034));
        o=mix(o,#ffcf4a,cut(e));o=mix(o,m,cut(e+.011));o=inked(o,e,.007);rl=mix(rl,.05*l-.03*f*f*4.,cut(e));fire=mix(fire,0.,cut(e));}
      float b=(hi-.2)*.5,bx=fract(u.x*5.-3.*u.y*sign(u.y)),z=abs(bx-.5);vec3 k=mix(#ffd873,#e8962a,smoothstep(.1,.5,bx));k=mix(k,INKC,cut((.5-z)/5.-.006));
      o=mix(o,k,cut(b));o=inked(o,b,.012);rl=mix(rl,.03*(1.-z),cut(b));relief=rl;fire*=1.-cut(b);return vec4(o,.14+.8*fire);`,
    move: `p+=n*w*.017*sin(p.z*3.41-t*2.6);`,
    metal: `mix(base,mix(#ffc93a,#a8641a,step(.5,fract(p.z*4.))),.6)`,
    gear: ['b_dwing', 'b_dwing', 'b_deye', 'b_deye', 'b_dhorn', 'b_dhorn', 'b_smoke', 'b_smoke'],
    at(o, i, t, b) {
      const s = i % 2 ? -1 : 1;
      if (i < 2) {
        // a slow beat, pulled in a little on the way up
        const f = Math.sin(t * 3.4);
        o.position.set(s * b.r * 0.55, b.c + b.r * 0.6, b.z0 + b.L * 0.36);
        o.rotation.order = 'ZYX';
        o.rotation.set(0, (i ? Math.PI : 0) + s * 0.35, s * (0.35 + 0.5 * f));
        o.scale.set(1.5 - 0.16 * f, 1.5, 1.5);
        return;
      }
      if (i < 4) {
        b.sit(o, 0.59, 0.95 * s, -0.03);
        const k = (t * 0.27) % 1;
        o.rotateY(0.35 * Math.sin(t * 0.8) * s);
        o.scale.set(1.3 * (k > 0.955 ? 0.12 : 1), 1.3, 1.3);
        return;
      }
      if (i < 6) {
        b.sit(o, 0.54, 0.42 * s, -0.04);
        o.rotateZ(-0.18 * s + 0.05 * Math.sin(t * 2.6));
        o.rotateY(0.2 * s);
        o.scale.setScalar(1.25);
        return;
      }
      const k = turn(t, 0.42, i, 2);
      b.sit(o, 0.86, 0.5 * s, 0.02 + 0.55 * k);
      o.position.z += 0.1 * k;
      o.position.x += 0.06 * s * Math.sin(k * 7);
      o.rotation.set(t, i + t * 0.8, 0);
      o.scale.setScalar(Math.max(0.001, k < 0.2 ? 0.5 + k * 5 : 1.5 * (1 - (k - 0.2) * 1.25)));
    },
    view: [-0.1, 0, 0.6],
    // it breathes in, and out comes FWOOOOSH
    loud: [1.5, 1.5],
    sound({ take }, q, n) {
      const fire = (p, t, a, d, v) => {
        p.noise('lowpass', 500, 2600, d, v, { dl: t, a, stay: 0.3, flut: [19, 0.45], q: 0.9 });
        p.noise('bandpass', 2400, 1200, d, v * 0.8, { dl: t, a, grain: 900, stay: 0.3 });
      };
      if (q) {
        return n % 3
          ? 0
          : take(
              '*dragon q',
              0.34,
              (p) => {
                fire(p, 0, 0.07, 0.24, 1);
                p.tone('sawtooth', 74, 52, 0.24, 0.7, { lp: 500, a: 0.03, stay: 0.4 });
                p.drive(1.6);
              },
              1,
              { wild: 0.1 },
            );
      }
      take('*dragon', 0.95, (p) => {
        p.air(900, 0.1, 0.25, { at: 0.8 });
        fire(p, 0.08, 0.1, 0.7, 1);
        p.say('ooa', [52, 88, 46], 0.62, 0.9, { dl: 0.08, rough: 1, breath: 0.3, size: 0.6 });
        p.tone('sawtooth', 44, 34, 0.6, 0.5, { dl: 0.08, a: 0.05, lp: 300, stay: 0.4 });
        p.drive(2);
      });
    },
    hit({ take }) {
      take(
        '*dragon hit',
        0.12,
        (p) => {
          p.noise('lowpass', 2600, 600, 0.1, 1, { a: 0.01, grain: 5000 });
          p.noise('lowpass', 1200, 300, 0.1, 0.8);
        },
        0.9,
      );
    },
  },
  {
    name: 'Skeleton',
    need: 6700,
    rank: 75,
    // ribs over a green ghost light. Every few seconds the whole lot rattles
    color: `float a=step(.72,fract(t*.45)),x=u.x*3.5+2.1*(hi-.42)*(hi-.42)-.3*hi+.03*a*sin(t*55.+floor(u.x*3.5)*2.),i=floor(x),f=fract(x)-.5,top=smoothstep(.62,.85,no.y);
      float pl=ms(t*3.+i*.4)*.5+ms(t*6.)*.2+a*.3,g=ns(vec2(u.x*5.+t*.4,hi*5.-t*1.3));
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
      const rattle = (t * 0.45) % 1 > 0.72 ? 1 : 0;
      if (i < 2) {
        // the jaw hangs on the same hinge as the skull and chatters
        b.sit(o, 0.6, 0, 0.02);
        o.position.y += 0.02 * rattle * Math.abs(Math.sin(t * 27));
        o.scale.setScalar(1.2);
        o.rotateY(2.6 * Math.sin(t * 0.7) + 0.25 * Math.sin(t * 2.7));
        o.rotateZ(0.1 * Math.sin(t * 2.2));
        if (i) {
          o.rotateX(rattle ? 0.28 * Math.abs(Math.sin(t * 27)) : 0.1 + 0.09 * Math.sin(t * 2));
        }
        return;
      }
      if (i < 4) {
        orbit(o, t * 1.3 + i * Math.PI, b.r + 0.25, b, b.m + (i - 2.5) * b.L * 0.4);
        o.rotation.set(t * 3 + i, t * 1.1, t * 2);
        return;
      }
      // a hand that crawls along on its fingers
      const s = i % 2 ? -1 : 1;
      b.sit(o, 0.24 + 0.18 * (i - 4), 1.05 * s, 0.005 + 0.018 * Math.abs(Math.sin(t * 6 + i)));
      o.rotateY(s * 0.4 + 0.3 * Math.sin(t * 3 + i * 2));
      o.rotateX(0.12 * Math.sin(t * 12 + i));
      o.scale.setScalar(1.15);
    },
    view: [0, 0, 0.6],
    // the teeth chatter and somebody runs a stick down the ribs
    loud: [0.72, 0.81],
    sound({ take, semi }, q, n) {
      const rib = (p, f, t, v) => {
        p.struck('wood', f, v, { dl: t, d: 1.6, hard: 2 });
        p.struck('china', f * 2.7, v * 0.25, { dl: t, d: 0.3 });
      };
      if (q) {
        return take('*bones q', 0.13, (p) => rib(p, 740, 0, 1), 0.9, {
          wild: 0,
          rate: semi([0, 3, 6, 9, 12, 9, 6, 3, -1, 3, 6, 9, 11, 9, 6, 3][n % 16]),
        });
      }
      take(
        '*bones',
        0.72,
        (p) => {
          for (let i = 0; i < 7; i++) {
            p.struck('china', i % 2 ? 1500 : 1900, 0.7, { dl: i * 0.032, d: 0.25, hard: 2 });
          }
          [12, 9, 6, 3, 0, -3].forEach((s, i) => rib(p, 740 * semi(s), 0.27 + i * 0.048, 0.9 - i * 0.06));
        },
        1,
        { rate: semi([0, 2, -1, 3][n % 4]), wild: 0 },
      );
    },
    hit({ take }) {
      take(
        '*bones hit',
        0.08,
        (p) => {
          p.struck('wood', 1480, 1, { hard: 2 });
          p.struck('china', 1900, 0.5, { d: 0.3 });
        },
        0.9,
      );
    },
  },
];
