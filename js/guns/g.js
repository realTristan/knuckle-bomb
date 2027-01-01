// Pack g: the loud ones. Three streak items and the nuke launcher. What every field means is in README.md
import { kit as k } from './kit.js';
const { sin, sqrt, hypot, min, max, PI } = Math;

// the way it was thrown, flat on the ground
function ahead(s) { const l = hypot(s.d.x, s.d.z); s.ax = l > .01 ? s.d.x / l : 0; s.az = l > .01 ? s.d.z / l : 1; }
// what falls stays on the map, however big it is
const inside = (v, a) => { const e = (k.G.world?.bounds?.[a] || 35) - 1; return k.clamp(v, -e, e); };
const floor = (x, z, y) => k.G.world?.ground?.(x, z, y) ?? 0;
// a thrown marker: flies in an arc, slides off walls, and stays where it comes down
function thrown(s, speed, sound) {
  s.v.copy(s.d).multiplyScalar(speed); s.v.y += 5; s.life = 12; s.r = .25; ahead(s); k.sound(sound, s.p);
}
function landing(s, dt) {
  s.v.y -= 20 * k.G.grav * dt;
  const h = k.sweep(s, dt);
  s.g.rotation.x += dt * 9;
  if (h?.wall && h.wall.n.y < .5) return k.bounce(s, h.wall.n, .3, .4);
  if (!h && s.t < 1.8) return;
  s.state = 1; s.t0 = s.t; s.p.y = floor(s.p.x, s.p.z, s.p.y + .4); s.v.set(0, 0, 0); s.g.rotation.set(0, 0, 0); s.tick = 0;
}
// something that falls along a fixed line, the same on every page, and goes off at the end
function aim(s, from, to, secs) { s.from = from; s.to = to; s.secs = secs; s.v.copy(to).sub(from).divideScalar(secs); s.life = secs + .1; }
function fall(s, ease = 1) {
  const u = min(1, s.t / s.secs);
  s.p.lerpVectors(s.from, s.to, u); s.p.y = s.from.y + (s.to.y - s.from.y) * u ** ease;
  return u >= 1;
}

export default {
  // a smoke flare, then a banana drops the shopping
  airstrike: {
    cd: .9, kick: 6, shake: .08, punch: .2, range: 45, speed: 24, hit: 110, total: 330, boom: 4, power: true,
    fire(p, o, d, seed, mine) { k.toss('airstrike', p, o, d, seed, mine); },
    shots: {
      airstrike: {
        look: ['airstrike', 'jamjar', .6], cap: 6, stays: true,
        start(s) { thrown(s, 24, 'airstrike_flare'); k.G.assets.want('airstrike.plane'); k.G.assets.want('airstrike.bomb'); },
        step(s, dt) {
          if (!s.state) return landing(s, dt);
          const q = s.t - s.t0;
          if ((s.tick -= dt) < 0) { s.tick = .07; k.smoke(s.p, { v: k.V(k.rr(-.5, .5), k.rr(3, 5), k.rr(-.5, .5)), s: .3, grow: .4, c: '#ff5a4a', c2: '#a81f2a', op: .65, life: 1.3 }); }
          // the plane is over the flare 1.2 s after it landed
          if (!s.n && q > .33) {
            s.n = 1;
            const d = k.V(s.ax, 0, s.az), o = s.p.clone().addScaledVector(d, -28); o.y += 21;
            k.add('airstrike_plane', s.by, s.mine, o, d, s.seed);
            k.sound('airstrike_roar', s.p);
          }
          while (s.n && s.n <= 9 && q > 1.2 + (s.n - 1) * .14) {
            const i = s.n++ - 1, x = inside(s.p.x + s.ax * i * 4.5, 'x'), z = inside(s.p.z + s.az * i * 4.5, 'z');
            const to = k.V(x, floor(x, z, s.p.y + 18) + .3, z), from = k.V(x - s.ax * 6, s.p.y + 20, z - s.az * 6);
            const b = k.add('airstrike_bomb', s.by, s.mine, from, k.V(s.ax, 0, s.az), s.seed + i);
            aim(b, from, to, .5);
          }
          if (q > 2.5) k.drop(s);
        },
        draw(s) { if (s.state) s.g.position.y += .25; },
      },
      airstrike_plane: {
        look: ['airstrike.plane', 'slice', 1.4], cap: 6, stays: true,
        start(s) { s.v.copy(s.d).multiplyScalar(32); s.life = 2.6; },
        step(s, dt) {
          s.p.addScaledVector(s.v, dt); k.face(s, s.v); s.g.rotateZ(sin(s.t * 5) * .16);
          if ((s.tick -= dt) < 0) { s.tick = .05; k.smoke(s.p.clone().addScaledVector(s.d, -4), { s: .5, grow: .3, c: '#fff', c2: '#d8d2e6', op: .45, life: .8 }); }
          if (s.t > s.life) k.drop(s);
        },
      },
      airstrike_bomb: {
        look: ['airstrike.bomb', 'bomb', 1.2], cap: 20, stays: true,
        start(s) { s.life = 1; },
        step(s) {
          if (!s.to || !fall(s, 2)) return;
          if (s.mine) k.explode(s.p, 4, 110, s.by, 'airstrike', { knock: 1.2 });
          k.drop(s, true);
        },
        draw(s) { k.face(s, s.v); },
      },
    },
    look: { s: .3, p: [.44, -.42, -1.05], m: [0, .8], fl: 0, held: 1 }, hold: { toss: 1 },
    // a fizzing flare out of the hand
    sound({ take }) { take('airstrike', .6, p => { p.air(700, .18, .8, { at: .7 }); p.part('clack', .8); p.noise('highpass', 2600, 5200, .45, .6, { dl: .1, a: .05, grain: 3500 }); }, .5); },
    sounds: {
      flare({ take }) { take('airstrike_flare', .7, p => { p.noise('bandpass', 3200, 2400, .55, 1, { a: .1, stay: .6, grain: 2500, q: 1.4 }); p.tone('sine', 900, 1500, .2, .2); }, .2); },
      // two engines coming in low
      roar({ take, dip }) {
        take('airstrike_roar', 2.6, p => {
          for (const f of [62, 93]) p.tone('sawtooth', f * 1.5, f * .75, 2.4, .6, { a: .9, stay: .5, lp: 900, vib: [31, 9] });
          p.noise('bandpass', 300, 1500, 1.2, .7, { a: .8, q: 1 }); p.noise('bandpass', 1500, 200, 1.1, .6, { dl: 1.2, q: 1 });
          p.tone('square', 1900, 700, .9, .14, { dl: 1.1, a: .1, lp: 2800 });
        }, .5, { takes: 1 });
        dip(.4, 1.6);
      },
      boom({ take }) { take('airstrike_boom', .8, p => { p.drop(52, 1, .35, { dirt: 5 }); p.struck('tin', 160, .8, { d: 1.6 }); p.drops('stone', 700, 5, .4, { dl: .1, gap: .08 }); }, .3); },
      hit({ take }) { take('airstrike_hit', .2, p => p.struck('tin', 520, 1), .2); },
    },
    limits: { loud: .8, feel: 'heavy' },
    bot: { arc: [20, 5], min: 12 },
  },

  // burning rocks for five seconds, then the big one
  meteor: {
    cd: .9, kick: 7, shake: .1, punch: .25, range: 45, speed: 24, hit: 150, total: 400, boom: 7, power: true,
    fire(p, o, d, seed, mine) { k.toss('meteor', p, o, d, seed, mine); },
    shots: {
      meteor: {
        look: ['meteor', 'rock', .6], cap: 6, stays: true,
        start(s) { thrown(s, 24, 'meteor_call'); k.G.assets.want('meteor.rock'); },
        step(s, dt) {
          if (!s.state) return landing(s, dt);
          const q = s.t - s.t0;
          if ((s.tick -= dt) < 0) { s.tick = .8; k.G.fx?.ring?.(k.V(s.p.x, s.p.y + .15, s.p.z), 14, .7, '#ff7a1f'); }
          // thirteen small ones, seeded, then one on the mark
          while (s.n < 14 && q > (s.n < 13 ? .2 + s.n * .36 : 5)) {
            const big = s.n++ == 13, a = s.f() * 2 * PI, r = big ? 0 : 14 * sqrt(s.f()), way = s.f() * 2 * PI;
            const x = inside(s.p.x + Math.cos(a) * r, 'x'), z = inside(s.p.z + sin(a) * r, 'z'), to = k.V(x, floor(x, z, s.p.y + 18) + .3, z);
            const lean = big ? 6 : 10, from = k.V(x + Math.cos(way) * lean, to.y + (big ? 42 : 30), z + sin(way) * lean);
            const m = k.add('meteor_rock', s.by, s.mine, from, k.V(0, -1, 0), s.seed + s.n, { big });
            aim(m, from, to, big ? 1.3 : .75);
            k.sound(big ? 'meteor_giant' : 'meteor_fall', to);
          }
          if (s.n >= 14) k.drop(s);
        },
        draw(s) { if (s.state) s.g.position.y += .3; },
      },
      meteor_rock: {
        look: ['meteor.rock', 'rock', 1], cap: 20, stays: true,
        start(s) { s.life = 2; },
        step(s, dt) {
          if (!s.to) return;
          const done = fall(s);
          if ((s.tick -= dt) < 0) {
            s.tick = .03;
            const w = s.big ? 2.4 : 1;
            k.puff(s.p, { s: .45 * w, heat: 1.7, c: '#ff8a2a', c2: '#7a1f10', life: .28 });
            k.smoke(s.p, { s: .35 * w, grow: .2, c: '#8d7a86', c2: '#3a2d44', op: .5, life: .7 });
          }
          if (!done) return;
          if (s.mine) k.explode(s.p, s.big ? 7 : 3, s.big ? 150 : 70, s.by, 'meteor', { knock: s.big ? 1.7 : .9 });
          k.drop(s, true);
        },
        draw(s) { s.g.scale.setScalar(s.big ? 2.6 : .9); s.g.rotation.set(s.t * 7, s.seed % 6, s.t * 4); },
      },
    },
    look: { s: .3, p: [.44, -.42, -1.05], m: [0, .8], fl: 0, held: 1 }, hold: { toss: 1 },
    // a stone that hums to the sky
    sound({ take }) { take('meteor', .8, p => { p.air(500, .2, .8, { at: .7 }); p.struck('stone', 240, 1); p.tone('triangle', 220, 880, .5, .5, { dl: .08, vib: [13, 30], a: .1 }); }, .65); },
    sounds: {
      call({ take }) { take('meteor_call', 1.4, p => { [0, 6, 12, 18].forEach((n, i) => p.struck('bell', 330 * p.semi(n), .8, { dl: .4 + i * .14, d: .8 })); p.room('hall', .4); }, .25); },
      fall({ take }) { take('meteor_fall', .8, p => { p.noise('bandpass', 2600, 240, .72, 1, { a: .45, q: 1.6, grain: 1800 }); p.tone('sine', 760, 130, .7, .35, { a: .35 }); }, .2, { wild: .12 }); },
      giant({ take, dip }) { take('meteor_giant', 1.5, p => { p.noise('lowpass', 2800, 130, 1.3, 1, { a: .9, grain: 900 }); p.tone('sawtooth', 190, 38, 1.3, .6, { a: .7, lp: 700, vib: [17, 14] }); }, .5); dip(.3, 1.4); },
      boom({ take }) { take('meteor_boom', .9, p => { p.struck('stone', 95, 1.2, { d: 2 }); p.noise('highpass', 3000, 1800, .5, .4, { grain: 1200 }); p.drops('stone', 320, 7, .7, { dl: .08, gap: .1 }); }, .3); },
      hit({ take }) { take('meteor_hit', .2, p => p.struck('stone', 300, 1), .25); },
    },
    limits: { loud: .4, feel: 'heavy' },
    bot: { arc: [20, 5], min: 18 },
  },

  // bounce, boom. Bounce, BOOM. Bounce
  bigboy: {
    cd: .9, kick: 10, shake: .12, punch: .3, range: 30, speed: 19, hit: 140, total: 350, boom: 8, power: true,
    fire(p, o, d, seed, mine) { k.toss('bigboy', p, o, d, seed, mine); },
    shots: {
      bigboy: {
        look: ['bigboy', 'bomb', 1.15], cap: 6, stays: true,
        start(s) { s.v.copy(s.d).multiplyScalar(19); s.v.y += 5; s.life = 9; s.r = .6; s.fuse = 0; },
        step(s, dt) {
          s.v.y -= 20 * k.G.grav * dt; s.fuse += dt;
          const h = k.sweep(s, dt);
          if (!h && s.fuse < 2.2) return;
          const i = s.n++;
          if (s.mine) k.explode(k.V(s.p.x, s.p.y + .3, s.p.z), 4 + i * 2, [90, 110, 140][i], s.by, 'bigboy', { knock: 1 + i * .35, direct: h?.pl?.id });
          if (i == 2) return k.drop(s, true);
          if (h?.pl) s.hit.push(h.pl.id);
          if (h?.wall && h.wall.n.y < .5) { k.bounce(s, h.wall.n, .8, .9); s.v.y = max(s.v.y, 10); }
          else { s.v.x *= .8; s.v.z *= .8; s.v.y = 11; }
          s.fuse = 0; k.sound('bigboy_bounce', s.p, { pitch: 1 - i * .2 });
        },
        // fatter every time
        draw(s) { s.g.rotation.set(s.t * 5, s.seed % 6, 0); s.g.scale.setScalar(1 + s.n * .25 + .06 * sin(s.t * 24)); },
      },
    },
    look: { s: .34, p: [.46, -.42, -1.1], m: [0, 1], fl: 0, held: 1 }, hold: { toss: 1 },
    // oof, that one is heavy
    sound({ take }) { take('bigboy', .7, p => { p.air(300, .25, 1, { at: .6 }); p.say('uo', [140, 90], .3, .6, { size: .8 }); p.noise('highpass', 4000, 6000, .4, .35, { dl: .15, grain: 2500 }); }, .5); },
    sounds: {
      bounce({ take }) { take('bigboy_bounce', .6, p => { p.spring(130, .45, .8); p.struck('rubber', 70, 1.2, { d: 2 }); p.tone('sine', 120, 340, .25, .6, { dl: .06 }); }, .6, { takes: 1, wild: 0 }); },
      boom({ take }) { take('bigboy_boom', 1.1, p => { p.drop(40, 1, .5, { dirt: 3 }); p.struck('bell', 110, .8, { d: 1.5, hard: 1.5 }); p.struck('skin', 55, 1, { d: 2 }); }, .35); },
      hit({ take }) { take('bigboy_hit', .25, p => p.struck('rubber', 150, 1), .3); },
    },
    limits: { loud: .8, feel: 'heavy' },
    bot: { arc: [20, 5], min: 12 },
  },

  // the last thing on the road: a nuke of your own, a small one
  nukelauncher: {
    cd: 1, clip: 1, rel: 5, kick: 28, shake: .55, punch: 1, range: 55, speed: 26, hit: 150, boom: 7, fast: true, crate: false,
    fire(p, o, d, seed, mine) { k.toss('nukelauncher', p, o, d, seed, mine); if (mine) k.kickBack(p, d, 10); },
    // the big mushroom, at its size
    bang(p, d) { k.G.fx?.explode?.(p, d.r, { nuke: 1 }); },
    shots: {
      nukelauncher: {
        look: ['nukelauncher.bomb', 'bomb', 1], cap: 8, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(26); s.v.y += 4; s.life = 7; s.r = .55; s.beep = .1; },
        step(s, dt) {
          s.v.y -= 11 * k.G.grav * dt;
          const h = k.sweep(s, dt); k.face(s, s.v); s.g.rotateZ(s.t * 3);
          if ((s.tick -= dt) < 0) { s.tick = .05; k.smoke(s.p, { s: k.rr(.18, .3), grow: .15, c: '#fff', c2: '#b9a3ae', op: .5, life: .8 }); }
          if ((s.beep -= dt) < 0) { s.beep = max(.07, .42 - s.t * .2); k.sound('nukelauncher_beep', s.p, { pitch: 1 + min(.8, s.t * .4) }); }
          if (h || s.t > s.life) k.boom(s, 7, 150, { direct: h?.pl?.id, knock: 1.5 });
        },
      },
    },
    look: { s: .33, p: [.52, -.46, -.85], m: [.2, 2.2], fl: 3, load: 'feed' },
    // a very deep thunk and a winding siren
    sound({ take, tail, dip }) {
      take('nukelauncher', 1.2, p => { p.blast(900, .25, 1, { dirt: 4 }); p.drop(44, 1.1, .35, { dirt: 4 }); p.struck('steel', 140, 1, { d: 1.8 }); p.tone('triangle', 300, 900, .6, .4, { dl: .15, a: .1, stay: .6, vib: [8, 40] }); p.room('tube', .7); }, 1);
      tail(.3); dip(.45, .6);
    },
    sounds: {
      beep({ take }) { take('nukelauncher_beep', .15, p => p.tone('square', 1350, 1350, .07, .6, { stay: .8, lp: 3500 }), .25, { takes: 1, wild: 0 }); },
      reload({ take }) { take('nukelauncher_reload', 1.6, p => { p.part('hinge', .8, { size: 1.8 }); p.struck('steel', 200, .8, { dl: .4, rub: .4 }); p.struck('tin', 130, 1, { dl: .95, d: 1.4 }); p.part('clack', 1.2, { dl: 1.25, size: 2 }); p.room('tube', .4); }, .3); },
      boom({ take }) { take('nukelauncher_boom', 1.8, p => { p.tone('sawtooth', 340, 50, 1.3, .7, { lp: 900, vib: [9, 22] }); p.drop(34, 1, 1.3, { dirt: 5 }); p.room('hall', .35); }, 1, { takes: 1 }); },
      hit({ take }) { take('nukelauncher_hit', .25, p => p.struck('steel', 260, 1), .25); },
    },
    limits: { loud: .45, feel: 'heavy' },
    bot: { arc: [11, 4], min: 18 },
  },
};
