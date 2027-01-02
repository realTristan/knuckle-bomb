// Set P: skins 64 to 68, prestige 1 to 5 (js/prestige.js). pres is the prestige that unlocks it, and nothing else does.
// README.md says how to make one. The gear is modelled in tools/gear_p.js
const TAU = Math.PI * 2, { sin, cos, max, min, abs, floor } = Math;
const turn = (t, speed, i, n) => (t * speed + i / n) % 1;
const size = (o, s) => o.scale.setScalar(max(.001, s));
const L = 'uniform vec4 uL;';
// what all of them know: x the trigger (up fast, down slow), y how far this life has got, z the flash of a splat, w a clock that runs faster with both
const idle = [0, .45, 0, 0];
const live = (v, s, dt) => {
  v.x = s.fire ? min(1, v.x + dt * 10) : max(0, v.x - dt * 2.5);
  v.y += (min(1, s.life / 6) - v.y) * min(1, dt * 3);
  v.z = max(0, 1 - s.cheer * .9);
  v.w = (v.w + dt * (1 + v.x * 4 + v.y * 2)) % (TAU * 100);
};
const NONE = { x: 0, y: .45, z: 0, w: 0 };

export default [
  {
    name: 'Biohazard', pres: 1,
    // a hazard yellow shell, split open, and what is inside glows. The tank fills up with every splat of this life
    help: L, idle, live,
    color: `vec2 w=u+.07*vec2(ns(u*8.),ns(u*8.+5.));vec4 c=vor(w*3.1,0.);float e=c.y/3.1,hot=uL.y,p1=ms(t*3.+c.z*9.);
      vec3 o=mix(#ffb800,#ffd814,smoothstep(.35,.7,ns(u*4.+2.)));shine=.45;relief=.02*smoothstep(0.,.05,e);
      float band=(abs(hi-.74)-.1)*.36;if(band<0.){o=mix(o,#231a2e,cut((abs(fract((p.z+p.y*1.2)*3.6)-.5)-.25)/6.));shine=.25;}o=inked(o,band,.012);
      float open=cut(.5+hot*.4+uL.z-h1(c.zw+3.)),wd=(.012+.018*hot+.012*uL.z)*open*(h1(c.zw)*.6+.6);
      vec3 goo=mix(#3fd000,#b6ff1a,smoothstep(.3,.75,ns(u*7.+vec2(t*.3,-t*.7))));
      float cr=cut(e-wd)*open;o=inked(o,e-wd,.017*open);o=mix(o,goo,cr);o=mix(o,#f1ff9a,cut(e-wd*.35)*open*(.4+.6*p1));if(cr>.5)relief=-.012;
      float lv=(hi-(.17+.22*hot+.025*sin(p.z*11.+uL.w*3.)+.012*sin(p.z*27.-t*4.)))*.36,in_=cut(lv);
      vec2 g=vec2(u.x*9.,u.y*9.-t*(1.2+uL.x*3.)),id=floor(g);float bub=(length(fract(g)-.5-.2*(h2(id)-.5))-.12-.2*h1(id+4.))/9.;
      vec3 liq=mix(goo,#2c8f00,smoothstep(0.,.07,-lv));liq=mix(liq,#e8ff7a,cut(abs(bub)-.004)*step(.5,h1(id)));
      o=mix(o,liq,in_);o=mix(o,#f4ffb8,cut(abs(lv)-.012)*in_);o=inked(o,lv,.014);if(in_>.5){shine=1.;relief=.006;}
      return vec4(o,.07+max(cr,in_)*(.72+.2*uL.z));`,
    metal: `mix(#2a2236,mix(#6fe000,#d8ff4a,ms(p.z*9.-t*4.)),step(.72,fract(p.z*1.7-t*.4)))`,
    gear: ['p_rat', 'p_meter', 'p_needle', 'p_drip', 'p_drip', 'p_drip', 'p_bub', 'p_bub'],
    at(o, i, t, b) {
      const v = b.v || NONE;
      if (!i) {
        // the rat sniffs, hangs on while you fire and jumps for joy
        b.sit(o, .46, .75, -.012 + .16 * sin(v.z * Math.PI)); o.rotateY(.75 + .25 * sin(t * .8)); o.rotateX(.07 * sin(t * 13) * (turn(t, .4, 0, 1) < .3) - .15 * v.x); o.rotateZ(.14 * sin(t * 47) * v.x);
        return size(o, 2.15);
      }
      if (i < 3) {
        b.sit(o, .12, 1.6, .06);
        const x = o.position.x, y = o.position.y, z = o.position.z;
        o.rotation.set(0, 1.57, 0);
        if (i == 1) return size(o, 1.75);
        o.position.set(x + .063, y + .084, z); o.rotateZ(.8 - .25 * sin(t * 2.3) - v.x * 1.4 + (.08 + .5 * v.x) * sin(t * 61) * sin(t * 23)); return size(o, 1.75);
      }
      if (i < 6) {
        const k = turn(t, .75 + v.y * .4, i, 3), j = i - 3;
        b.sit(o, .34 + .24 * j, j % 2 ? -2.5 : 2.5, 0); o.rotation.set(0, 0, 0);
        const fall = max(0, k - .5) * 2, grow = min(1, k * 2);
        o.position.y -= .03 + fall * fall * .6;
        const g = max(.001, grow * (1.1 - fall * .3) * 1.45);
        return o.scale.set(g, max(.001, grow * (1 + fall * .6) * 1.45), g);
      }
      const k = turn(t, .6 + v.x, i, 2);
      b.sit(o, i == 6 ? .6 : .82, i == 6 ? .5 : -.4, .01 + k * .28); o.position.x += sin(t * 5 + i) * .025; size(o, sin(k * Math.PI) * (.7 + .9 * v.y));
    },
    view: [0, 0, .65],
    // a geiger counter that wakes up, and one fat swamp bubble: krrk tk tk BLORP
    loud: [1.1, 1.45],
    sound({ take }, q, n) {
      const tk = (p, t, v) => { p.noise('highpass', 3200, 3000, .007, v, { dl: t, a: .0005 }); p.struck('plastic', 2100, v * .5, { dl: t, d: .03 }); };
      const blorp = (p, t, v, f) => { p.tone('sine', f, f * 3.2, .09, v, { dl: t, a: .03, stay: .7 }); p.noise('lowpass', 1300, 300, .07, v * .6, { dl: t + .07, q: 6 }); };
      if (q) return n % 8 == 7 ? take('*geiger blorp', .18, p => blorp(p, 0, 1, 150), .9) : take('*geiger tk', .06, p => { tk(p, 0, 1); if (p.rr(0, 1) > .5) tk(p, .025, .7); }, .75, { takes: 6, wild: .2 });
      take('*geiger', .7, p => { [0, .05, .085, .112, .132, .148].forEach((t, i) => tk(p, t, .6 + i * .07)); blorp(p, .2, 1, 85); blorp(p, .37, .7, 150); p.room('tin', .2); });
    },
    hit({ take }) { take('*geiger hit', .06, p => { p.noise('highpass', 3000, 2800, .008, 1, { a: .0005 }); p.tone('sine', 500, 1300, .04, .6, { dl: .01 }); }, .7, { wild: .15 }); },
  },
  {
    name: 'Viper', pres: 2,
    // emerald scales with a sheen that ripples along them, and the animal they belong to is wound round the gun
    help: L, idle, live,
    color: `bool sn=base.r<.02&&base.g>.45&&base.b<.3;float k=sn?17.:10.;vec2 g=u*vec2(k,k*1.15);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),f=fract(g)-.5;
      float d=length((f-vec2(0.,.12))*vec2(1.,.85))-.5,wv=sin(p.z*8.+p.y*3.-uL.w*3.+h1(id)*1.2),gl=smoothstep(.55,.95,wv);
      vec3 o=sn?mix(#00a050,#17e070,h1(id)):mix(#04402e,#0a6a45,h1(id));
      o=mix(o,sn?#5affd0:#0fae7a,smoothstep(-.1,.8,wv)*.75);o=mix(o,hue(.52+.22*sin(p.z*3.-t*1.4+p.y*4.))*.9+.1,gl*(sn?.6:.4));
      o=mix(o,o*.45,smoothstep(-.14,.06,d));o=mix(o,#eaffd0,cut((length(f-vec2(-.12,-.14))-.11)/k)*(.4+.6*gl));shine=.9;relief=.011*(1.-smoothstep(-.3,.05,d));
      if(sn){float q=abs(fract(u.x*4.2)-.5)+abs(fract(u.y*4.2)-.5)-.27;o=mix(o,mix(#ffb41a,#ffe666,gl),cut(q/8.));o=inked(o,q/6.,.006);}
      else{float s=abs(hi-.24)-.05;o=mix(o,mix(#d89a10,#ffe04a,ms(p.z*38.)),cut(s*.36));o=inked(o,s*.36,.01);}
      o+=vec3(.25,.35,.1)*uL.z;return vec4(o,(sn?.24:.12)+.3*gl);`,
    metal: `mix(#08301f,mix(#ffc21a,#fff08a,ms(p.z*11.-t*4.)),step(.7,fract(p.z*2.1-t*.3)))`,
    gear: ['p_coil', 'p_head', 'p_jaw', 'p_hood', 'p_tongue', 'p_tail', 'p_eye', 'p_eye'],
    at(o, i, t, b) {
      const v = b.v || NONE, R = b.r + .055, mid = b.m - b.L * .06, len = b.L * .62;
      if (i >= 6) { const blink = turn(t, .27, i, 2) < .05 ? .12 : 1, side = i == 6 ? 1 : -1; b.sit(o, .2, side * 1.35, -.005); o.rotation.set(0, side * 1.4, 0); return o.scale.set(1.5, 1.5 * blink, 1.4); }
      if (!i) { o.position.set(0, b.c, mid); o.rotation.set(0, 0, -1.4 + .05 * sin(t * 1.7)); return o.scale.set(R / .3, R / .3, len / .62); }
      if (i == 5) { o.position.set(cos(-1.4) * R, b.c + sin(-1.4) * R, mid - len / 2); o.rotation.set(0, .35 * sin(t * 3 + v.y * sin(t * 30)), 0); return size(o, 1.4); }
      // it rears at the front on the left, sways, and strikes while you fire
      const bite = v.x * max(0, sin(t * 17)) ** .5, s = 1.95 + .25 * v.y, yaw = .42 + .18 * sin(t * 1.3) * (1 - v.x), pitch = -.08 + .07 * sin(t * 2.1) + .12 * bite;
      const x = cos(.5) * R + .1 + .025 * sin(t * 1.7), y = b.c + sin(.5) * R + .1 + .02 * sin(t * 2.3), z = mid + len / 2 + .08 + .26 * bite;
      const hiss = max(v.x, v.z, max(0, sin(t * .9)) ** 6);
      o.rotation.set(pitch, yaw, 0, 'YXZ');
      const fx = sin(yaw), fz = cos(yaw);
      if (i == 1) { o.position.set(x, y, z); return size(o, s); }
      if (i == 2) { o.position.set(x, y - .012 * s, z); o.rotateX(.06 + .6 * bite + .3 * hiss + .35 * v.z); return size(o, s); }
      if (i == 3) { o.position.set(x - fx * .065 * s, y, z - fz * .065 * s); o.rotation.set(-.12, yaw * .7, .04 * sin(t * 9) * hiss, 'YXZ'); return o.scale.set(s * (.62 + .48 * hiss), s * (.82 + .25 * hiss), s); }
      const flick = turn(t, 1.1, 0, 1) < .35 ? sin(turn(t, 1.1, 0, 1) / .35 * Math.PI) : 0;
      o.position.set(x + fx * .17 * s, y - .018 * s, z + fz * .17 * s); o.rotation.set(pitch + .25 * sin(t * 45) * flick, yaw, 0, 'YXZ'); o.scale.set(s, s, max(.001, s * flick));
    },
    view: [0, 0, .9],
    // a long hiss and then the teeth: tsssSSS-CHAK
    loud: [1.45, 1.4],
    sound({ take }, q, n) {
      const hiss = (p, t, d, v) => p.noise('highpass', 4200, 7600, d, v, { dl: t, a: d * .7, stay: .6, grain: 6000 });
      const snap = (p, t, v) => { p.struck('wood', 1500, v, { dl: t, d: .06, hard: 2 }); p.noise('bandpass', 2600, 800, .035, v, { dl: t, a: .001 }); };
      if (q) return n % 4 == 0 ? take('*viper snap', .14, p => { snap(p, .02, 1); p.tone('sine', 520, 160, .07, .7); }, .9, { wild: .08 }) : n % 4 == 2 ? take('*viper tss', .12, p => hiss(p, 0, .09, 1), .8, { takes: 4 }) : 0;
      take('*viper', .65, p => { hiss(p, 0, .34, 1); snap(p, .38, 1.4); p.tone('sine', 700, 180, .1, .8, { dl: .38 }); p.spring(240, .14, .4, { dl: .41 }); });
    },
    hit({ take }) { take('*viper hit', .08, p => { p.noise('highpass', 5000, 7000, .07, 1, { grain: 5000 }); p.tone('sine', 900, 300, .04, .5); }, .7, { wild: .1 }); },
  },
  {
    name: 'Blackout', pres: 3,
    // nothing but black and the red lines that search it
    help: L, idle, live,
    color: `vec2 g=vec2(u.x*2.1+u.y*.9,u.y*2.6),m=fract(g)-.5;float h=h1(floor(g)),e=(.5-max(abs(m.x),abs(m.y)))/2.4;
      vec3 o=mix(#0b0910,#16131e,h);shine=0.;relief=.012*smoothstep(0.,.04,e);o=mix(o,#37324a,cut(e-.006));o=inked(o,e-.012,.005);
      o=mix(o,#55506c,smoothstep(.6,.86,rim));
      float z1=abs(fract(p.z*.55-uL.w*.22)-.5)/.55,z2=abs(fract(p.z*.55+uL.w*.16+.4)-.5)/.55,h3=abs(hi-.5-.34*sin(t*1.7+uL.w*.3))*.36;
      float d=min(min(z1,z2),uL.y>.3?h3:9.),on=cut(d-.006-.004*uL.z),halo=1.-smoothstep(0.,.05,d);
      o=mix(o,#8a0a20,halo*.65);o=mix(o,#ff1a38,on);o=mix(o,#ffc0c8,cut(d-.0022));
      float lamp=length(vec2(fract(p.z*2.4)-.5,(hi-.18)*.9))/2.4-.024;float lit=step(fract(p.z*.4+.1),.15+uL.y);o=mix(o,lit>.5?#ff2038:#3a1622,cut(lamp));o=inked(o,lamp,.009);
      float gl=abs(fract(u.x*.45+u.y*.3-t*.28)-.5);o=mix(o,#8f89ad,cut((gl-.008)*.4)*.7);o=mix(o,#ff2038,uL.z*smoothstep(.5,.8,rim));
      return vec4(o,max(max(on,halo*.4),cut(lamp)*lit)*.95);`,
    metal: `mix(#100d16,#ff1a38,step(.93,fract(p.z*1.6-uL.w*.3)))`,
    gear: ['p_supp', 'p_blade', 'p_blade', 'p_ring', 'p_pod', 'p_beam', 'p_beam', 'p_glint'],
    at(o, i, t, b) {
      const v = b.v || NONE;
      // a silencer of its own, slung under the front. It spins and kicks back with every shot
      if (!i) { b.sit(o, .8, 2.55, .07); o.position.z += .16 - .08 * v.x * max(0, sin(t * 40)); o.rotation.set(0, 0, v.w * .5); return size(o, 1.25); }
      if (i < 3) {
        // the blades snap out of the sides, downwards, when you splat somebody or open fire
        const side = i == 1 ? 1 : -1, out = max(v.x, min(1, v.z * 2), max(0, sin(t * .7) * 3 - 2));
        b.sit(o, .66, side * 1.75, .025); o.rotation.set(1.57 + .12 + .85 * out, side * 1.57, 0); return size(o, 1.9);
      }
      if (i == 3) { const k = turn(t, 1.2, 0, 1); o.position.set(0, b.c, b.z1 + .74 + .04 * sin(t * 2)); o.rotation.z = v.w * .7; return size(o, (b.r + .02) / .2 * (1.25 - .35 * v.x - .12 * k * v.x + .3 * v.z)); }
      const y = .34 * sin(t * 1.4), x = .1 * sin(t * 2.3);
      if (i == 4) { b.sit(o, .5, 1.25, .03); o.rotation.set(0, 0, -1.25); return size(o, 2); }
      if (i == 5) { b.sit(o, .5, 1.25, .09); o.position.z += .18; o.rotation.set(x, .12 + y * .5, 0); return o.scale.set(1, 1, .9 + .35 * sin(t * 3.1)); }
      if (i == 6) { b.sit(o, .62, -2.1, .04); o.rotation.set(.16 + x, -.25 - y * .6, 0); return o.scale.set(1, 1, .8 + .25 * sin(t * 2.2)); }
      const k = turn(t, .9, 0, 1), n = floor(t * .9);
      b.sit(o, .15 + .7 * (sin(n * 7.7) * .5 + .5), sin(n * 4.1) * 1.4, .02); o.rotation.set(0, 1.57, k * 1.5); size(o, sin(k * Math.PI) ** 6);
    },
    view: [0, 0, .55],
    // silenced: pfft tik, and the laser finds you: bip bip biiip
    loud: [1, 1.3],
    sound({ take }, q, n) {
      const pf = (p, t, v) => { p.noise('lowpass', 2200, 420, .07, v, { dl: t, a: .004 }); p.noise('bandpass', 900, 500, .04, v * .5, { dl: t, q: 2 }); };
      const bip = (p, t, f, d, v) => p.tone('sine', f, f, d, v, { dl: t, stay: .85 });
      if (q) return n % 8 == 7 ? take('*blackout bip', .1, p => bip(p, 0, 1760, .05, 1), .6, { wild: 0 }) : take('*blackout q', .09, p => { pf(p, 0, 1); p.struck('steel', 2600, .35, { dl: .035, d: .03 }); }, .8, { takes: 5, wild: .1 });
      take('*blackout', .75, p => { pf(p, 0, 1.3); p.struck('steel', 1900, .7, { dl: .09, d: .07, hard: 2 }); p.struck('steel', 2500, .6, { dl: .17, d: .05, hard: 2 }); bip(p, .36, 1480, .045, .4); bip(p, .47, 1480, .045, .4); bip(p, .56, 1976, .16, .45); }, 1, { wild: .02 });
    },
    hit({ take }) { take('*blackout hit', .06, p => p.tone('sine', 2960, 2960, .045, 1, { stay: .8 }), .5, { wild: 0 }); },
  },
  {
    name: 'Hellfire', pres: 4,
    // old charred bone, and the fire behind it breaks through. Every splat of this life opens it further
    help: L, idle, live,
    color: `float hot=clamp(uL.y*.8+uL.z+heat*.5,0.,1.);vec2 w=u+.09*vec2(ns(u*7.),ns(u*7.+3.));vec4 c=vor(w*3.4,0.);float e=c.y/3.4;
      vec3 o=mix(#140a0e,#2e161a,step(.5,h1(c.zw))*.6+.6*smoothstep(.4,.65,ns(u*13.)));shine=.2;relief=.03*smoothstep(0.,.06,e)+.006*ns(u*19.);
      o=mix(o,#6a4a50,cut((abs(ns(u*11.+2.)-.5)-.018)/11.)*step(.02,e));
      float wd=.004+.007*hot*(.6+h1(c.zw+2.))+.003*sin(t*3.+c.z*7.)*hot;
      vec3 lava=mix(#b81800,#ff6a0a,smoothstep(.3,.7,ns(u*7.+vec2(t*.4,-t*.9))));lava=mix(lava,#ffd83a,cut(e-wd*.5)*(.3+.7*hot));
      float gap=cut(e-wd);o=mix(o,#8a1c08,(1.-smoothstep(wd,wd+.018+.02*hot,e))*.7);o=mix(o,lava,gap);if(gap>.5)relief=-.008;
      float z=p.z*3.1+.35*abs(hi-.55)*3.,rb=(abs(fract(z)-.5)-.14)/3.1,rib=max(rb,abs(hi-.56)-.3-.05*h1(vec2(floor(z),2.)));
      vec3 bone=mix(#c9a87c,#f0e0bc,smoothstep(.35,.65,ns(u*14.)));bone=mix(bone,#5a2c20,smoothstep(.55,.66,ns(u*8.+7.)));
      float bn=cut(rib);o=mix(o,bone,bn);o=inked(o,rib,.017);if(rib<0.){relief=.03*smoothstep(0.,.05,-rib);gap=0.;}
      float eb=step(.9,h1(floor(vec2(u.x*22.,u.y*18.-t*5.))))*cut((length(fract(vec2(u.x*22.,u.y*18.-t*5.))-.5)-.2)/20.);o=mix(o,#ffc040,eb*hot);
      return vec4(o,max(gap,eb*hot)*.9+.05);`,
    metal: `mix(#241418,mix(#ff4a0a,#ffd23a,ms(p.z*9.-t*5.)),step(.68-.2*uL.y,fract(p.z*1.9-t*.45)))`,
    gear: ['p_skull', 'p_sjaw', 'p_horn', 'p_horn', 'p_chain', 'p_chain', 'p_flame', 'p_flame'],
    at(o, i, t, b) {
      const v = b.v || NONE;
      if (i < 2) {
        const yaw = .95 + .22 * sin(t * .9), s = 1.95 + .15 * v.y + .3 * sin(v.z * Math.PI), snap = v.x * abs(sin(t * 15)), laugh = v.z * abs(sin(t * 19));
        b.sit(o, .6, .85, .13 + .012 * sin(t * 2.2)); o.rotation.set(-.12 * laugh - .05 * snap, yaw, .04 * sin(t * 1.4), 'YXZ');
        if (i) { o.position.y -= (.016 + .02 * max(snap, laugh)) * s; o.rotateX(.08 + .05 * sin(t * 3) + .55 * max(snap, laugh)); }
        return size(o, s);
      }
      if (i < 4) { const side = i == 2 ? 1 : -1; b.sit(o, .3, side * .95, -.015); o.rotation.set(0, side * .35, -side * .75); return size(o, 1.6); }
      const j = i % 2, side = j ? -1 : 1, swing = sin(t * (3.1 + j) + j * 2) * (.22 + .35 * v.x) + .25 * sin(v.z * 9) * v.z;
      b.sit(o, j ? .42 : .74, side * 1.8, .03);
      const x = o.position.x, y = o.position.y, z = o.position.z;
      o.rotation.set(swing, 0, side * (.12 + .06 * sin(t * 2 + j)));
      if (i < 6) return size(o, 1.9);
      const len = .5;
      o.position.set(x + sin(o.rotation.z) * len, y - cos(o.rotation.z) * cos(swing) * len, z - sin(swing) * len);
      o.rotation.set(0, t * 4 + j, .1 * sin(t * 23 + j)); o.scale.set(1.15 + .35 * v.y, (1.15 + .45 * v.y + .3 * v.z) * (1 + .2 * sin(t * 31 + j * 4)), 1.15 + .35 * v.y);
    },
    view: [0, 0, .6],
    // chains are dragged over the floor, and something down there laughs: CHRRING heh heh HEHH
    loud: [1.2, 1.4],
    sound({ take }, q, n) {
      const link = (p, t, f, v) => p.struck('steel', f, v, { dl: t, d: .07, hard: 2 });
      const chains = (p, t, v) => { for (let i = 0; i < 6; i++) link(p, t + i * .022 + p.rr(0, .012), p.rr(900, 2300), v * (1 - i * .1)); };
      const ha = (p, t, f, d, v) => p.say('a', [f, f * .8], d, v, { dl: t, size: .6, rough: 1, breath: .35 });
      if (q) return n % 16 == 15 ? take('*hell heh', .2, p => { ha(p, 0, 120, .08, 1); ha(p, .09, 100, .09, .9); }, 1) : n % 2 ? 0 : take('*hell q', .11, p => { p.struck('wood', 380, .8, { d: .06, hard: 2 }); link(p, .01, p.rr(1100, 1900), 1); }, .75, { takes: 5, wild: .1 });
      take('*hell', .85, p => { chains(p, 0, 1); p.noise('lowpass', 500, 130, .35, .9, { a: .04, grain: 700 }); ha(p, .24, 140, .1, 1); ha(p, .37, 126, .1, 1); ha(p, .5, 106, .24, 1.2); p.room('hall', .25); });
    },
    hit({ take }) { take('*hell hit', .1, p => { p.struck('steel', 760, 1, { d: .09, hard: 2 }); p.noise('highpass', 2500, 5000, .07, .5, { grain: 900 }); }, .8, { wild: .12 }); },
  },
  {
    name: 'Kraken', pres: 5,
    // something from very far down holds your gun. It glows, it breathes, and it looks about
    help: L, idle, live,
    color: `bool tn=base.r<.02&&base.b>.5&&base.g<.2;float mott=ns(u*5.+vec2(t*.07,0.))*.7+ns(u*13.)*.3;
      vec3 o=mix(#08105a,#1a3cc8,smoothstep(.4,.6,mott));o=mix(o,#0d6aa8,smoothstep(.65,.72,ns(u*8.+4.)));shine=.9;
      float k=tn?13.:5.;vec2 g=u*k;g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),f=fract(g)-.5-.3*(h2(id)-.5);float h=h1(id+9.),pu=ms(uL.w*2.4-p.z*6.+h*2.);
      float d=(length(f)-(.06+.22*h*h+.06*pu+.08*uL.z))/k,on=step(.55,h);
      vec3 lit=mix(h>.82?#ff4fd0:#12e8d8,#e0fffa,smoothstep(.6,1.,pu));
      o=mix(o,#22d8ff,(1.-smoothstep(0.,.03,d))*on*(.25+.4*pu));o=inked(o,d-.005*on,.009*on);o=mix(o,lit,cut(d)*on);o=mix(o,#ffffff,cut(d+.022)*on*pu);
      relief=.012*mott+.014*(1.-smoothstep(-.015,.01,d))*on;
      if(!tn){vec2 s=vec2(fract(p.z*5.)-.5,(hi-.17)*1.6);float r=length(s)/5.-.048;o=mix(o,#ff8ac8,cut(r));o=mix(o,#3a0f52,cut(r+.024));o=inked(o,r,.01);if(r<0.)relief=.016-.02*(1.-smoothstep(.0,.02,r+.03));}
      return vec4(o,.14+cut(d)*on*(.4+.5*pu));`,
    move: `p+=n*w*(.012*sin(p.z*7.-t*2.6)+.005*sin(p.y*19.+t*3.4));`,
    metal: `mix(#0b1048,mix(#12c8d8,#b8fff4,ms(p.z*9.-t*3.)),step(.72,fract(p.z*1.8-t*.35)))`,
    gear: ['p_tent', 'p_tent', 'p_tent', 'p_tent', 'p_keye', 'p_iris', 'p_lid', 'i_bubble'],
    at(o, i, t, b) {
      const v = b.v || NONE, grip = max(v.x, v.z);
      if (i < 3) {
        // each comes up from under the gun and curls over it, and squeezes when you fire
        const side = i == 2 ? -1 : 1, s = 2.55 + 1.2 * (b.r - .28) + (i == 1 ? -.35 : 0), squeeze = .1 * sin(t * 1.9 + i * 2.2) + .28 * grip * (.7 + .3 * sin(t * 14 + i));
        o.position.set(side * (b.r + .13), b.c - b.r * .85, b.z0 + b.L * [.28, .76, .52][i]);
        o.rotation.set(0, -side * 1.57 + .16 * sin(t * 1.3 + i), 0, 'YXZ'); o.rotateX(-.28 + squeeze); return o.scale.set(s, s * (1 - .08 * squeeze), s * (.95 + squeeze * .5));
      }
      if (i == 3) { o.position.set(0, b.c - b.r * .8, b.z1 - .25); o.rotation.set(1.57 + .12 * sin(t * 2), 0, .45 * sin(t * 1.5)); return o.scale.set(2.2, 2.2 * (1 + .15 * v.x * sin(t * 22)), 2.2 * (1 + .35 * sin(t * 2.7))); }
      if (i == 7) { const k = turn(t, .5, 0, 1); b.sit(o, .12, .4, .02 + k * .35); o.position.x += .03 * sin(t * 5); return size(o, sin(k * Math.PI) * 1.1); }
      const s = 2 + .18 * v.z, yaw = 1.15;
      b.sit(o, .45, .95, .05); o.rotation.set(-.12, yaw, 0, 'YXZ');
      if (i == 5) {
        // it looks here, there, and straight at whoever you are shooting
        const n = floor(t * 1.1), k = min(1, turn(t, 1.1, 0, 1) * 5), at = m => sin(m * 5.7) * .42, up = m => sin(m * 3.1) * .22;
        o.rotation.set(-.12 + (up(n - 1) + (up(n) - up(n - 1)) * k) * (1 - v.x), yaw + (at(n - 1) + (at(n) - at(n - 1)) * k) * (1 - v.x) - .5 * v.x, 0, 'YXZ');
      }
      if (i == 6) { const blink = turn(t, .23, 0, 1) < .06 ? sin(turn(t, .23, 0, 1) / .06 * Math.PI) : 0; o.rotateX(-.62 + 1.35 * blink + .2 * v.x - .25 * v.z); }
      size(o, s);
    },
    view: [0, 0, .7],
    // a call from the deep and a sucker that lets go: bwooOOUM shlup-POK
    loud: [1.05, 1.35],
    sound({ take, semi }, q, n) {
      const pok = (p, t, f, v) => { p.noise('bandpass', 500, 2200, .05, v * .6, { dl: t, q: 5, a: .035, stay: .7 }); p.tone('sine', f * 2.6, f, .045, v, { dl: t + .05 }); };
      if (q) return n % 4 == 3 ? 0 : take('*kraken q', .12, p => pok(p, 0, 170, 1), .85, { rate: semi([0, 5, -2, 3][(n >> 2) % 4] + [0, 3, 7][n % 3]), wild: .06 });
      take('*kraken', .9, p => { p.tone('sine', 72, 190, .45, 1, { a: .2, stay: .8, vib: [7, 12] }); p.say('ouu', [70, 130, 95], .45, .8, { size: .55, rough: .2 }); p.drops('flesh', 420, 4, .35, { dl: .1, gap: .06 }); pok(p, .5, 240, 1.2); pok(p, .66, 330, .8); p.room('tube', .4); });
    },
    hit({ take }) { take('*kraken hit', .09, p => { p.tone('sine', 300, 900, .05, 1, { a: .01 }); p.noise('bandpass', 1400, 500, .06, .6, { q: 4 }); }, .7, { wild: .12 }); },
  },
];
