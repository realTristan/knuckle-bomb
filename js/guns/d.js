// Pack d, the gadgets: things that pull, lift, shrink, wait and nag. What every field means is in README.md
// Whoever a thing touches is moved by the client that simulates them, harm only comes from the owner's client.
import { kit as k } from './kit.js';
import { big } from '../core.js';
import { bump, ease, ramp, hinge, grow } from './kit.js';
const { sin, cos, abs, PI, max, min, hypot, atan2, exp } = Math;
const G = k.G, t1 = k.V(), t2 = k.V(), t3 = k.V(), UP = k.V(0, 1, 0), DOWN = k.V(0, -1, 0);

// ---- shared by the things that stand around
// somebody it may touch. Whoever just came back is left alone, so nothing can block a spawn
const fair = q => q.alive && !(q.safe > G.time) && !k.riding(q);
const crowd = f => { for (const q of G.targets()) if (fair(q)) f(q); };
// do I push it about: my own players, and zombies where they are run
const moves = q => G.mine(q) || q.zombie && G.isHost;
const flat = (q, s) => hypot(q.p.x - s.p.x, q.p.z - s.p.z);
const floor = (p, up = .4) => G.world?.ground?.(p.x, p.z, p.y + up) ?? 0;
const solid = (x, y, z) => !!G.world?.solid?.(x, y, z);
// a second one of this kind more than n: the oldest goes
function only(s, n) {
  const l = k.live.filter(q => q.type == s.type && q.by == s.by);
  for (let i = 0; i < l.length - n; i++) fizz(l[i]);
}
const fizz = s => { k.puff(s.p, { s: .5, c: '#fff6e8', c2: '#c9b199', life: .3 }); k.drop(s); };
// it was used up or shot: the others lose their copy too. The same message as for shooting something down
function vanish(s, w) {
  const o = k.owner(s);
  if (s.mine && o) G.send('shot', { id: s.by, w, o: k.arr(k.eyeOf(o, t3)), d: [0, 0, 1], s: s.seed, x: s.by });
  k.drop(s);
}
// falls when the floor under it goes away
function rest(s, dt) {
  const y = floor(s.p);
  if (s.p.y > y + .02) { s.v.y -= 25 * k.G.grav * dt; s.p.y = max(y, s.p.y + s.v.y * dt); } else { s.p.y = y; s.v.y = 0; }
}
const fling = (q, x, y, z) => { q.v.y = max(q.v.y, 0); q.ground = false; q.zombie ? q.v.add(t3.set(x, y, z)) : k.shove(q, t3.set(x, y, z)); };
const dust = (p, n = 6, c = '#fff6e8', c2 = '#c9b199') => k.burst(k.smoke, p, n, 3, 2, () => ({ s: k.rr(.16, .3), c, c2, life: k.rr(.25, .45) }));
const bits = (p, n, cols, s = .12, up = 7) => k.burst(k.cube, p, n, 5, up, i => ({ c: cols[i % cols.length], s: k.rr(s * .6, s * 1.4), life: k.rr(.4, .9) }));

// ---- looks
function part(g, key, size = 1, x = 0, y = 0, z = 0) {
  const m = G.assets.mesh(key); m.castShadow = m.receiveShadow = false;
  m.scale.setScalar(size); m.position.set(x * size, y * size, z * size); g.add(m); return m;
}
const mats = {};
const glass = (c, opacity) => mats[c + opacity] ||= new k.THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, depthWrite: false, side: k.THREE.DoubleSide });
const mesh = (g, geo, mat) => { const m = new k.THREE.Mesh(geo, mat); g.add(m); return m; };
// a strip between the gun and what flew off, see k.rope
function strip(g, c, w) {
  const r = new k.THREE.Group(), box = k.shared('strip', () => new k.THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5));
  mesh(r, box, k.EDGE).scale.set(w + .05, w * .6 + .05, 1); mesh(r, box, k.basic(c)).scale.set(w, w * .6, 1);
  g.rope = g.extra = r;
}
// other players' guns have no inspect
const show = m => m.inspect || 0;
const spinUp = (b, m, to, rate = 7) => { b.v = (b.v || 0) + (to - (b.v || 0)) * min(1, m.dt * rate); return b.q = (b.q || 0) + b.v * m.dt; };

export default {
  // ---- hold to hang on and swing, let go to fly. It bites
  tape: {
    cd: .58, kick: 8, shake: .08, punch: .2, range: 30, speed: 85, hit: 40, push: 26, stand: 'plunger',
    fire(p, o, d, s, mine) { k.toss('tape', p, o, d, s, mine); },
    shots: {
      tape: {
        make(g) { part(g, 'tape.head', .7); strip(g, '#ffe27a', .13); }, cap: 10,
        start(s) { s.v.copy(s.d).multiplyScalar(85); s.life = .46; s.r = .2; },
        step(s, dt) {
          const o = k.owner(s);
          if (!o?.alive || k.riding(o)) return k.drop(s);
          if (!s.state) {
            const h = k.sweep(s, dt); k.face(s, s.v);
            if (h?.pl) {
              // got one: the two of you meet in the middle
              s.state = 2; s.target = h.pl.id; k.centre(h.pl, t1); k.eyeOf(o, t2).sub(t1); const l = t2.length();
              t2.divideScalar(l || 1); t2.y += .25; t2.normalize();
              if (s.mine) { k.hurt(h.pl, 34, s.by, 'tape', t2, { knock: k.clamp(l * 1.1, 6, 20) }); k.shove(o, t1.copy(s.d).multiplyScalar(k.clamp(l * .6, 0, 9)).setY(3)); }
              k.sound('tape_bite', s.p); k.burst(k.spark, s.p, 6, 7, 6, () => ({ c: '#8ee03a' }));
            } else if (h?.veh) { k.strike(s, h, 34, 0); s.state = 1; s.len = 99; }
            else if (h?.wall) { s.state = 1; s.len = 99; k.sound('tape_bite', s.p, { pitch: .8 }); dust(s.p, 5); }
            else if (s.t > s.life) k.drop(s);
            return;
          }
          s.n += dt;
          if (s.state == 2) { const q = G.target(s.target); if (!q?.alive || s.n > .3) return k.drop(s); k.centre(q, s.p); return; }
          t2.copy(s.p).sub(k.eyeOf(o, t1)); const l = t2.length(); t2.divideScalar(l || 1);
          const held = s.mine ? k.state(o).want > G.time - .03 : o.firing;
          if (s.n > 2.6 || s.n > .25 && !held || l < 2) { if (s.mine && l < 5) o.v.y = max(o.v.y, 9); return k.drop(s); }
          if ((s.tick -= dt) < 0) { s.tick = .1; k.sound('tape_reel', o.p, { own: s.by === G.me, vol: .5, pitch: .9 + s.n * .25 }); }
          if (!s.mine) return;
          // a rope that only gets shorter, so it swings
          s.len = min(s.len, l) - 9 * dt; const v = o.v, to = v.dot(t2);
          v.addScaledVector(t2, 40 * dt); if (l > s.len && to < 13) v.addScaledVector(t2, (13 - to) * min(1, dt * 12));
          if (v.length() > 32) v.setLength(32);
          o.ground = false; k.state(o).cool = max(k.state(o).cool, .25);
          if (v.length() > 11) crowd(q => {
            if (q === o || s.hit.includes(q.id) || k.gap(k.centre(o, t1), q) > .9 * o.scale) return;
            s.hit.push(q.id); k.hurt(q, 40, s.by, 'tape', t3.copy(v).normalize().addScaledVector(UP, .4).normalize(), { knock: 24 });
            k.sound('tape_bite', t1, { pitch: .6 });
          });
        },
        draw(s) { if (s.state) k.face(s, t1.copy(s.p).sub(k.owner(s)?.p || s.p)); k.rope(s); },
      },
    },
    look: {
      s: .36, p: [.46, -.42, -.82], m: [-.05, .75], fl: 0,
      pose(v) { const out = v.fire && v.act > .12 && v.act < 2.8 ? 1 : 0; v.o.z -= .14 * bump(v.act, 0, .2) + .07 * out; v.o.rz += out * sin(v.t * 47) * .03; v.o.y += out * (.03 + .01 * sin(v.t * 61)); },
      // pulls a bit out and lets it snap back
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .1 * e; v.o.ry += (1.15 + .1 * sin(q * 15)) * e; v.lh.z += .5 * bump(q, .3, .62) * e; v.o.z += .1 * bump(q, .6, .68); v.o.rz += .25 * bump(q, .6, .75); },
    },
    hold: { p: [-.34, .95, .26], s: .74, k: 1 },
    move(b, m) {
      const out = m.act < .14 || m.fire && m.act < 2.8;
      const back = out ? 0 : ramp(m.act, .14, .34) * (1 + .25 * bump(m.act, .3, .5));
      grow(b.head, out ? .001 : back, 0, -.1, .56); b.head.position.z += .28 * bump(show(m), .3, .62);
      b.head.rotation.z = sin(m.t * 3) * .12; b.head.rotation.y = sin(m.t * 1.7) * .1;
      hinge(b.crank, 'x', spinUp(b, m, out ? 34 : m.act < .5 ? -50 : show(m) ? 9 : 0), 0, .18, -.08);
    },
    // zzzip, clack: a strip of steel runs out faster and faster and bites
    sound({ take }) {
      take('tape', .5, p => {
        p.part('click', 1); let t = .012; for (let i = 0; i < 17; i++) { p.struck('tin', 1250 * 1.045 ** i, .5 + i * .03, { dl: t, d: .22, hard: 2 }); t += .019 * .94 ** i; }
        p.noise('bandpass', 1600, 6400, .2, .8, { a: .05, stay: .5, q: 2 }); p.part('clack', 1.5, { dl: .235 }); p.struck('tin', 300, .9, { dl: .235, d: 1.1 });
        for (const f of [205, 411, 640]) p.tone('triangle', f, f * .9, .2, .3, { dl: .24, flut: [38, .9] });
      }, 1);
    },
    sounds: {
      hit({ struck }) { struck('tin', 1400, .14); },
      bite({ take }) { take('tape_bite', .35, p => { p.part('clack', 1.2); p.struck('steel', 980, .8, { d: .18, hard: 2 }); p.struck('tin', 430, 1, { dl: .05 }); p.pluck(175, .2, .6, { soft: .1, dl: .05 }); }, .29); },
      reel({ take }) { take('tape_reel', .14, p => { for (let i = 0; i < 4; i++) p.struck('tin', 1900, 1, { dl: i * .026, d: .15, hard: 2 }); p.noise('bandpass', 2600, 2900, .1, .5, { a: .02, q: 3 }); }, .17, { takes: 4 }); },
    },
    limits: { loud: .43, extra: 2.3 },
    duel: 1, puff: { c: '#ffe27a', d: '#8ee03a', v: 30, n: 2, s: .16, life: .3, star: 0 },
  },

  // ---- should have read the label
  hotwash: {
    cd: .36, clip: 9, rel: 1.35, kick: 8, shake: .09, punch: .16, range: 28, speed: 46, hit: 30, stand: 'toaster',
    fire(p, o, d, s, mine) {
      k.toss('hotwash', p, o, k.scatter(d, .006 * (mine ? k.tight(p) : 1), k.rng(s), t1), s, mine);
      k.burst(k.smoke, k.muzzle(p, t2), 3, 1.2, 2, () => ({ s: k.rr(.14, .24), c: '#f4feff', c2: '#a9dff2', life: .4 }));
    },
    shots: {
      hotwash: {
        look: ['hotwash.suds', 'scoop', .8], cap: 24, push: 1, size: .5,
        start(s) { s.v.copy(s.d).multiplyScalar(46); s.life = 1.1; s.r = .34; },
        step(s, dt) {
          const h = k.sweep(s, dt); k.face(s, s.v); s.g.rotateZ(s.t * 11 + s.seed % 6);
          s.g.scale.setScalar((.5 + min(.5, s.t * 3)) * (1 + .08 * sin(s.t * 40)));
          if ((s.tick -= dt) < 0) { s.tick = .05; k.smoke(s.g.position, { s: k.rr(.12, .2), c: '#f4feff', c2: '#a9dff2', op: .5, life: .4, v: t1.set(0, 1.5, 0) }); }
          // small ones fly, and it stings more
          if (h?.pl || h?.veh) { const tiny = h.pl && k.on(h.pl, 'shrink'); k.strike(s, h, tiny ? 30 : 20, tiny ? 17 : 5); }
          if (h || s.t > s.life) pop(s);
        },
        shot: pop,
      },
    },
    onHit(p, d, by) { if (d.by !== d.to) k.status(p, 'shrink', 4, by); },
    look: {
      s: .34, p: [.48, -.43, -.84], m: [.1, .9], fl: 0,
      // a good shake, then the spin cycle
      load(t, v) { const b = bump(t), q = bump(t, .35, 1); v.o.rx -= .35 * b; v.o.y += .05 * b + sin(t * 95) * .014 * q; v.o.x += sin(t * 83) * .012 * q; v.o.rz += sin(t * 71) * .05 * q; v.lh.y += .5 * bump(t, .05, .4); v.lh.x += .1 * bump(t, .05, .4); },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .1 * e; v.o.ry += (1.9 + .25 * sin(q * 8)) * e; v.o.rx -= .15 * e; v.lh.y -= .5 * e; },
      pose(v) { const w = bump(v.act, 0, .3); v.o.rz += sin(v.act * 60) * .05 * w; },
    },
    hold: { p: [-.36, .96, .3], s: .7, k: 1 },
    move(b, m) { hinge(b.drum, 'z', spinUp(b, m, m.k > .3 ? 40 : m.act < .4 ? 16 : 2.4, 4), 0, .1); },
    // slosh, swash, sss: once around in the drum
    sound({ take }) {
      take('hotwash', .5, p => {
        p.struck('tin', 145, .9, { d: 1.6 }); p.noise('lowpass', 500, 1900, .09, 1.2, { a: .03, q: 4 }); p.noise('lowpass', 3000, 480, .15, 1.6, { dl: .15, a: .025, q: 3 }); p.struck('tin', 190, .5, { dl: .16 });
        for (let i = 0; i < 4; i++) p.tone('sine', p.rr(380, 640), p.rr(900, 1400), .035, .35, { dl: p.rr(.03, .24), stay: .3 }); p.noise('highpass', 6200, 8200, .24, 1, { dl: .17, a: .04 });
      }, 1, { wild: .05 });
    },
    sounds: {
      // the door, water in, the knob, go
      reload({ take }) { take('hotwash_reload', 1.3, p => { p.struck('tin', 210, 1, { d: 1.2 }); p.noise('bandpass', 500, 1500, .6, .5, { dl: .12, a: .1, stay: .6, q: 2 }); for (let i = 0; i < 8; i++) p.tone('sine', 220 + i * 45, 420 + i * 80, .05, .5, { dl: .12 + i * .075, stay: .3 }); p.ticks(5, .05, 2300, .7, { dl: .8 }); p.struck('tin', 160, 1.2, { dl: 1.08, d: 1.4 }); p.part('clack', .6, { dl: 1.08, size: 1.6 }); }, .3); },
      hit({ take }) { take('hotwash_hit', .25, p => { for (const t of [0, .04, .07]) p.tone('sine', 900 + t * 9000, 2200 + t * 9000, .03, 1, { dl: t, stay: .3 }); }, .069); },
      pop({ take }) { take('hotwash_pop', .3, p => { p.crack(.8, 4200); p.tone('sine', 950, 1900, .03, .9, { stay: .3 }); p.noise('bandpass', 2600, 5200, .14, .4, { dl: .02 }); for (let i = 0; i < 4; i++) p.tone('sine', p.rr(1200, 1900), p.rr(2200, 3000), .025, .3, { dl: .05 + i * .03, stay: .3 }); }, .16, { wild: .08 }); },
    },
    limits: { loud: .41, extra: 2.4 },
    duel: 1, puff: { c: '#effcff', d: '#7fdcff', v: 12, n: 4, s: .26, life: .6, wide: 2, star: 0 },
  },

  // ---- going up. And then down
  lift: {
    cd: .85, clip: 3, rel: 1.6, kick: 13, shake: .14, punch: .3, range: 28, speed: 36, hit: 50, push: 30, stand: 'toaster',
    fire(p, o, d, s, mine) { k.toss('lift', p, o, d, s, mine); dust(k.muzzle(p, t2), 3, '#fff3a0', '#f0b429'); },
    shots: {
      lift: {
        look: ['lift.bell', 'scoop', .95], cap: 12, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(36); s.v.y += 1.5; s.life = 2; s.r = .24; },
        step(s, dt) {
          s.v.y -= 13 * k.G.grav * dt; const h = k.sweep(s, dt); s.g.rotation.set(s.t * 8, s.t * 5, 0);
          if (!h && s.t < s.life) return;
          if (h?.pl) s.p.copy(h.pl.p).y += .5; else if (h?.wall) s.p.addScaledVector(h.wall.n, .5);
          s.p.y = floor(s.p); k.add('lift_shaft', s.by, s.mine, s.p, UP, s.seed); k.drop(s);
        },
      },
      lift_shaft: {
        make(g) {
          const T = k.THREE;
          g.tube = mesh(g, k.shared('tube', () => new T.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, .5, 0)), glass('#ffe98a', .2));
          mesh(g, k.shared('tubeEnd', () => new T.RingGeometry(2.72, 3, 40).rotateX(-PI / 2).translate(0, .05, 0)), k.basic('#f0b429'));
          mesh(g, k.shared('tubeFloor', () => new T.CircleGeometry(2.72, 40).rotateX(-PI / 2).translate(0, .04, 0)), glass('#ff5a2e', .35));
          const arrow = k.shared('arrow', () => new T.ShapeGeometry(new T.Shape([[-.5, -.35], [0, -.05], [.5, -.35], [.5, .05], [0, .35], [-.5, .05]].map(a => new T.Vector2(...a)))));
          g.up = []; for (let i = 0; i < 12; i++) { const m = mesh(g, arrow, glass(i % 2 ? '#35c46a' : '#ffffff', .8)); m.rotation.y = i * PI / 2; g.up.push(m); }
        },
        cap: 10, stays: 1,
        start(s) {
          s.life = 1.4; s.top = 7.5; s.drop = 1; only(s, 3);
          const w = G.world?.ray?.(t1.copy(s.p).setY(s.p.y + .6), UP, 11); if (w && w.kind == 'block') s.top = k.clamp(w.t - 3, 1, 7.5);
          k.sound('lift_ding', s.p); G.fx?.ring?.(t1.copy(s.p).setY(s.p.y + .15), 3.6, .35, '#ffe98a', 1);
        },
        step(s, dt) {
          const down = s.t > s.drop;
          crowd(q => {
            const dy = q.p.y - s.p.y, own = q.id === s.by;
            if (flat(q, s) > 3 || dy < -1 || dy > s.top + 3) return;
            if (!down && moves(q) && !big(q) && !k.friend(s.by, q)) { q.ground = false; q.v.y += (k.clamp((s.top - dy) * 4, 0, 11) - q.v.y) * min(1, dt * 10); }
            // ground floor. The one who called it just hops on
            if (down && !s.state && s.mine && !own) k.hurt(q, 50, s.by, 'lift', DOWN, { knock: 30 });
          });
          if (down && !s.state) {
            s.state = 1; k.sound('lift_drop', s.p); t1.copy(s.p).y += .15; G.fx?.ring?.(t1, 4.4, .35, '#ff5a2e', 1);
            k.burst(k.smoke, t1, 9, 7, 1.5, () => ({ s: k.rr(.25, .45), drag: 4, c: '#fff6e8', c2: '#c9b199', life: .45 }));
            G.fx?.shake?.(.35 * k.clamp(1 - G.cam.position.distanceTo(s.p) / 22, 0, 1));
          }
          if (s.t > s.life) k.drop(s);
        },
        draw(s) {
          const g = s.g, a = min(1, s.t * 7) * (1 - ramp(s.t, 1.15, 1.4)), H = s.top + 3;
          g.tube.scale.set(3 * a || .01, H, 3 * a || .01);
          g.up.forEach((m, i) => {
            const w = ((s.state ? -(s.t - s.drop) * 4 : s.t * 1.1) + (i >> 2) / 3 + 9) % 1, r = m.rotation.y;
            m.position.set(sin(r) * 2.95 * a, .5 + w * (H - 1), cos(r) * 2.95 * a); m.scale.set(1, s.state ? -1.5 : 1, 1).multiplyScalar(sin(w * PI) * a || .01);
          });
        },
      },
    },
    look: {
      s: .32, p: [.5, -.42, -.88], m: [.1, .85], fl: 0,
      // wait for the lift, press the button a few times
      load(t, v) { const b = bump(t); v.o.ry += .55 * b; v.o.x -= .1 * b; v.o.rz += .1 * b; v.lh.x += .16 * b; v.lh.y += (.2 + .05 * abs(sin(t * 28))) * b; v.lh.z -= .16 * b; },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += (.1 + .05 * sin(q * 13)) * e; v.o.ry += (2.5 + .2 * sin(q * 9)) * e; v.lh.y -= .5 * e; },
      pose(v) { v.o.y += .05 * bump(v.act, .03, .3); },
    },
    hold: { p: [-.36, .98, .32], s: .68, k: 1.7 },
    move(b, m) {
      const open = m.k >= 0 ? bump(m.k, .7, 1) : max(1 - ramp(m.act, .3, .6), bump(show(m), .3, .8)) * ramp(m.act, -.05, .04);
      b.a.position.x = -.16 * open; b.b.position.x = .16 * open;
      hinge(b.arrow, 'z', m.k >= 0 ? 1.3 - 2.6 * ease(m.k) : m.act < .8 ? -1.3 + .6 * sin(m.act * 20) * exp(-m.act * 5) : -1.3 + .05 * sin(m.t * 3), 0, .67);
      hinge(b.wheel, 'x', spinUp(b, m, m.k >= 0 ? 13 : m.act < .5 ? -22 : show(m) ? 6 : 0), 0, .98, .36);
    },
    // bing, bonnng. Doors
    sound({ take, dip }) {
      take('lift', 1.15, p => {
        p.part('clack', 1.3, { size: .9 }); p.struck('bell', 1175, 1, { d: .26 }); p.tone('sine', 1175, 1175, .22, .5); p.struck('bell', 932, 1, { dl: .22, d: .42 }); p.tone('sine', 932, 932, .6, .6, { dl: .22 });
        p.drop(60, .5, .2, { dirt: 1 }); p.noise('bandpass', 520, 300, .3, .7, { dl: .04, a: .1, q: 1.5 }); p.struck('tin', 130, .35, { dl: .4, d: .8 });
      }, 1, { rv: .2, wild: .006 });
      dip(.6, .25);
    },
    sounds: {
      // three buttons, it hums, it stops
      reload({ take }) { take('lift_reload', 1.5, p => { [0, .15, .3].forEach((t, i) => { p.part('click', .8, { dl: t }); p.tone('sine', 660 * p.semi(i * 2), 660 * p.semi(i * 2), .07, .5, { dl: t, stay: .5 }); }); p.tone('sawtooth', 62, 110, .8, .5, { dl: .45, a: .15, stay: .6, lp: 700, fm: [2, .6, .6] }); p.struck('tin', 125, 1.2, { dl: 1.3, d: 1.4 }); p.struck('log', 90, .8, { dl: 1.3 }); }, .3); },
      hit({ struck }) { struck('bell', 1976, .11, { d: .1 }); },
      // the music, as much of it as anybody gets to hear
      ding({ take }) {
        take('lift_ding', 1.5, p => { p.struck('bell', 1047, .7, { d: .3 }); p.noise('bandpass', 420, 700, .5, .3, { a: .1, q: 2 }); [0, 4, 7, 11, 14, 11, 7].forEach((n, i) => { const f = 523 * p.semi(n); p.tone('sine', f, f, .3, .5, { dl: .12 + i * .13, flut: [6, .5] }); p.struck('wood', f * 2, .25, { dl: .12 + i * .13 }); }); for (let i = 0; i < 6; i++) p.noise('highpass', 7000, 6500, .03, .16, { dl: .12 + i * .13 }); p.pluck(87, .5, .5, { soft: .8, dl: .12 }); p.pluck(131, .4, .45, { soft: .8, dl: .51 }); }, .17, { takes: 1, wild: 0 });
      },
      // the cable gives up
      drop({ take, tail, dip }) {
        take('lift_drop', 1.4, p => { p.pluck(190, .25, .6, { soft: 0, bend: .5 }); p.air(1500, .2, .5, { at: .85 }); p.crack(1.2, 1800, { dl: .17 }); p.struck('tin', 118, 1.5, { dl: .17, d: 4, hard: 2 }); p.struck('log', 76, 1, { dl: .17 }); p.drop(36, 1, .5, { dl: .17, dirt: 6 }); p.blast(3000, .4, .9, { dl: .17, dirt: 4 }); p.drops('tin', 620, 6, .4, { dl: .32, gap: .1, d: .6 }); p.room('hall', .2); }, 1.3);
        tail(.5); dip(.4, .4);
      },
    },
    limits: { loud: .32, reach: 17, extra: 2.5, prio: 1.3, feel: 'heavy' },
    bot: { arc: [13, 1.5], feet: 1 }, puff: { c: '#fff3a0', d: '#f0b429', v: 15, n: 4, s: .24, g: 6, life: .5 },
  },

  // ---- come here. Now go away
  magnet: {
    cd: .12, clip: 36, rel: 1.3, kick: 1.4, shake: .03, punch: .02, range: 15, hit: 34, push: 28, reach: 19, stand: 'boombox',
    fire(p, o, d, s, mine) {
      const at = k.muzzle(p, k.V()), reach = k.rayWorld(o, d, 15).t, side = t1.crossVectors(d, UP).normalize();
      // field lines: bent sparks that fall into the mouth
      for (let i = 0; i < 4; i++) {
        const l = k.rr(4, max(5, reach)), w = (i % 2 ? 1 : -1) * k.rr(.4, 1) * l * .16;
        t2.copy(o).addScaledVector(d, l).addScaledVector(side, w).y += k.rr(-.5, .6);
        k.spark(t2, { v: t3.copy(at).sub(t2).multiplyScalar(4).addScaledVector(side, w * 2), c: i % 2 ? '#4be1ff' : '#ff6a5c', s: .9, line: 1.5, life: .22, g: 0 });
      }
      const ring = t2.copy(at).addScaledVector(d, 1.5 + (s >>> 3) % 5); if (s & 1) G.fx?.ring?.(ring, .7 + ring.distanceTo(at) * .2, .16, '#dfe6f5', 0);
      if (!mine) return;
      const st = k.state(p);
      crowd(q => {
        if (q === p) return;
        k.centre(q, t1).sub(o); const l = t1.length(), t = t1.dot(d);
        if (l > 15.5 || t < 0 || Math.sqrt(max(0, l * l - t * t)) > .9 + l * .15 + .5 * q.scale) return;
        t1.divideScalar(l || 1); if (k.rayWorld(o, t1, l).t < l - 1) return;
        if (l < 3.6 && !(st.snap > G.time)) {
          st.snap = G.time + .72; k.sound('magnet_clang', p.p, { own: p.id === G.me }); k.burst(k.spark, t2.copy(o).addScaledVector(t1, l - .6), 12, 10, 8, () => ({ s: 1.2, line: 1 }));
          t1.y = max(t1.y, 0) + .35; return k.hurt(q, 34, p.id, 'magnet', t1.normalize(), { knock: 25 });
        }
        if (l < 4 && st.snap > G.time + .5) return;      // on its way out
        t1.negate(); t1.y += .12; k.hurt(q, 4.5, p.id, 'magnet', t1.normalize(), { knock: k.clamp(1.5 + l * .35, 2, 5.2) });
      });
      // a car is heavier than you are
      const c = k.hitCar(o, d, reach, p.id);
      if (c) { k.hurtVehicle(c.v, 6, p.id, 'magnet'); k.shove(p, t1.copy(d).multiplyScalar(4.6)); }
    },
    look: {
      s: .33, p: [.48, -.44, -.8], m: [.2, 1.1], fl: 0,
      // chatter the teeth until the junk comes off
      load(t, v) { const b = bump(t); v.o.rx += .45 * b; v.o.rz -= .25 * b; v.o.y += (sin(t * 62) * .03) * bump(t, .15, .85); v.lh.y += .42 * bump(t, .1, .9); v.lh.x += .05 * b; },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .1 * e; v.o.ry += (2.2 + .3 * sin(q * 10)) * e; v.o.rz += .15 * sin(q * 18) * e; v.lh.y -= .5 * e; },
      pose(v) { if (v.fire && v.k < 0) { v.o.z -= .06; v.o.x += sin(v.t * 83) * .006; v.o.y += sin(v.t * 67) * .006; } },
    },
    hold: { p: [-.34, .96, .3], s: .7, k: .3 },
    move(b, m) {
      const talk = m.k >= 0 ? .28 * abs(sin(m.k * 34)) * bump(m.k) : max(0, sin(show(m) * 50)) * .25;
      b.v = (b.v || 0) + ((m.fire && m.k < 0 ? -.22 + .05 * sin(m.t * 50) : 0) - (b.v || 0)) * min(1, m.dt * 12);
      hinge(b.jaw, 'x', b.v + talk + .02 * sin(m.t * 2), 0, .2, -.2);
    },
    // vmmmm, tik: a hum that throbs, and every paper clip in the street
    sound({ take, whirr }) {
      whirr({ f: 311, v: .34, parts: [['triangle', 1, 1], ['triangle', 1.027, 1], ['sine', 2.01, .4], ['sine', 2.05, .4], ['sawtooth', .5, .2]], lp: 2400, hold: .2, down: .35, up: .05 });
      take('magnet', .16, p => { p.struck('steel', p.rr(2300, 3600), 1, { dl: p.rr(0, .05), d: .05, hard: 2 }); p.struck('steel', p.rr(1900, 2800), .6, { dl: p.rr(.05, .09), d: .05 }); }, .55, { takes: 6, wild: .08 });
    },
    sounds: {
      reload({ take }) { take('magnet_reload', 1.2, p => { p.tone('sawtooth', 70, 420, .8, .35, { a: .1, stay: .6, lp: 1600, vib: [25, 12] }); p.tone('sine', 400, 3200, .8, .12, { a: .2, stay: .6 }); p.drops('steel', 2500, 9, .7, { dl: .1, gap: .14, d: .06 }); p.part('clack', 1.3, { dl: .95, size: 1.8 }); }, .22); },
      hit({ tone }) { tone('triangle', 311, 620, .07, .7, { lp: 1400 }); },
      // everything arrives at once
      clang({ take, tail, dip }) {
        take('magnet_clang', 1.2, p => { p.crack(1, 2600); p.struck('tin', 142, 1.2, { d: 5, hard: 2 }); p.struck('steel', 690, .7, { d: .25 }); p.drop(52, .7, .2); p.drops('steel', 2500, 10, .9, { dl: .07, gap: .1, d: .08 }); p.room('tin', .15); }, .7);
        tail(.3); dip(.6, .25);
      },
    },
    limits: { loud: .42, lim: [.07, 4], extra: 1.3, feel: 'zap' },
    duel: 2, puff: { c: '#ff6a5c', d: '#4be1ff', v: 16, n: 1, s: .15, life: .35, wide: 2.5, star: 0 },
  },

  // ---- down one, out of the other
  flush: {
    cd: .62, clip: 6, rel: 1.6, kick: 10, shake: .12, punch: .25, range: 26, hit: 42, push: 15, stand: 'bubble',
    fire(p, o, d, s, mine) {
      const w = k.rayWorld(o, d, 30), h = k.rayPlayers(o, d, w.t, p.id, .15), c = k.hitCar(o, d, h ? h.t : w.t, p.id);
      const at = k.V().copy(o).addScaledVector(d, c ? c.t : h ? h.t : w.t), m = k.muzzle(p, k.V()), l = at.distanceTo(m);
      // a jet of water
      for (let i = 0, n = min(14, 4 + l * .5); i < n; i++) k.cube(t1.copy(m).lerp(at, i / n), { v: t2.copy(d).multiplyScalar(k.rr(3, 12)).setY(k.rr(0, 3)), s: k.rr(.1, .24), c: i % 3 ? '#7fe4ff' : '#ffffff', life: k.rr(.25, .5), g: 16 });
      G.fx?.tracer?.(m, at, '#7fe4ff', 1.3);
      splash(at);
      if (!h && !c && w.kind != 'none') door(p, w, s, mine);
      if (!mine) return;
      if (c) k.hurtVehicle(c.v, 42, p.id, 'flush');
      crowd(q => {
        const g = q === h?.pl ? 0 : k.gap(at, q); if (q === p || g > 2.2) return;
        k.centre(q, t1).sub(at).normalize(); t1.addScaledVector(d, .7).y += .5;
        k.hurt(q, 42 * (1 - g / 2.2 * .6), p.id, 'flush', t1.normalize(), { knock: 13 });
      });
    },
    shots: {
      flush: {
        make(g) { g.doors = [part(g, 'flush.a', 1.05), part(g, 'flush.b', 1.05)]; g.water = part(g, 'flush.water', 1.05); },
        cap: 16, stays: 1, size: .95,
        start(s) {
          only(s, 2); s.life = 16;
          const other = twin(s); s.n = other ? 1 - other.n : 0; if (other) k.sound('flush_open', s.p);
          s.g.doors.forEach((m, i) => { m.visible = i == s.n; });
        },
        step(s, dt) {
          if (s.t > s.life) { splash(s.p, 4); return k.drop(s); }
          if ((s.tick -= dt) < 0) {
            s.tick = .4;
            // the wall it hangs on is gone
            if (!solid(s.p.x - s.d.x * .3, s.p.y - s.d.y * .3, s.p.z - s.d.z * .3)) { splash(s.p, 4); return k.drop(s); }
            if (twin(s)) k.smoke(t1.copy(s.p).addScaledVector(s.d, .3), { v: t2.copy(s.d).multiplyScalar(1.2), s: .18, c: '#dff7ff', c2: '#8fdcf5', op: .5, life: .6 });
          }
          const to = twin(s); if (!to || s.t < .4 || to.t < .4) return;
          crowd(q => { if (inside(q, s)) travel(q, s, to); });
        },
        draw(s) {
          const open = twin(s) ? 1 : 0, g = s.g, a = min(1, s.t * 6);
          s.g.quaternion.setFromUnitVectors(t1.set(0, 0, 1), s.d);
          g.scale.setScalar(a * (1 + .3 * bump(s.t, .1, .35)) * (s.t > s.life - 1 ? 1 + .05 * sin(s.t * 40) : 1) || .01);
          g.water.rotation.z = -s.t * (open ? 5 : .6); g.water.scale.setScalar(open ? 1.05 : .8);
        },
        shot(s) { splash(s.p, 6); k.sound('flush_clog', s.p); vanish(s, 'flush'); },
      },
    },
    look: {
      s: .34, p: [.48, -.44, -.82], m: [.16, 1.05], fl: 0,
      // pull the chain, wait for the tank
      load(t, v) { const b = bump(t); v.o.rz -= .2 * b; v.o.rx -= .12 * b; v.o.y += sin(t * 70) * .01 * bump(t, .35, .9); v.lh.x -= .06 * b; v.lh.y += (.25 - .3 * bump(t, .2, .4)) * bump(t, 0, .6); v.lh.z += .24 * bump(t, 0, .6); },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .08 * e; v.o.ry += (1.1 + .3 * sin(q * 7)) * e; v.o.rx += .25 * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.34, .95, .3], s: .7, k: 1.4 },
    move(b, m) {
      // the lid flaps like a mouth and lies back otherwise
      const shut = m.k >= 0 ? bump(m.k, .1, .95) : max(0, sin(show(m) * 40)) * .7;
      hinge(b.lid, 'x', -1.25 + .5 * sin(m.act * 26) * exp(-m.act * 6) * (m.act < 1) + shut * 1.25 * .5, 0, .62, 1.02);
      hinge(b.water, 'z', spinUp(b, m, m.act < .5 ? -24 : m.k >= 0 ? -14 : -3, 5), 0, .16);
      hinge(b.chain, 'x', .5 * sin(m.act * 11) * exp(-m.act * 3) * (m.act < 2) + .06 * sin(m.t * 2), -.48, .62, -.44); b.chain.position.y -= .12 * bump(m.k, .2, .4);
      hinge(b.roll, 'x', b.q * .15, .47, .42, .06);
    },
    // clonk, gulp, gulp, gulp
    sound({ take, dip }) {
      take('flush', .6, p => {
        p.struck('china', 360, 1.3, { d: 3, hard: 1.5 }); p.struck('china', 610, .6, { d: 2 }); p.struck('log', 170, .4); p.room('box', .25);
        [[.12, 560], [.26, 440], [.41, 330]].forEach(([t, f]) => { p.tone('sine', f * .9, f * .42, .05, .8, { dl: t, stay: .4 }); p.tone('sine', f * .45, f * 1.15, .055, 1, { dl: t + .045, stay: .4 }); p.noise('lowpass', f * 3, f, .07, .7, { dl: t, q: 7 }); });
      }, 1);
      dip(.6, .3);
    },
    sounds: {
      // the tank fills up, the lid goes back on
      reload({ take }) { take('flush_reload', 1.5, p => { p.noise('highpass', 2600, 4200, 1, .35, { a: .1, stay: .7 }); p.noise('bandpass', 420, 1500, 1, 1, { a: .1, stay: .7, q: 6 }); p.tone('sine', 1900, 2300, .1, .2, { dl: 1, vib: [40, 200] }); p.struck('china', 330, 1.3, { dl: 1.2, d: 2.4 }); p.struck('china', 410, .7, { dl: 1.29, d: 1.6 }); }, .16); },
      hit({ take }) { take('flush_hit', .2, p => { p.tone('sine', 260, 760, .06, 1, { stay: .3 }); p.noise('lowpass', 1900, 500, .07, .6, { q: 6 }); }, .21); },
      open({ take }) { take('flush_open', .9, p => { p.struck('china', 440, .8, { d: 2 }); p.noise('bandpass', 380, 1500, .7, 1.5, { a: .25, stay: .4, q: 2.5, flut: [7, .7] }); p.noise('bandpass', 1100, 3600, .7, .6, { a: .3, stay: .4, q: 4, flut: [14, .8] }); p.tone('sine', 90, 210, .6, .5, { a: .2, flut: [7, .6] }); }, .3); },
      // in here, out there
      travel({ take, dip }) { take('flush_travel', .8, p => { p.noise('bandpass', 260, 3400, .24, 2, { a: .05, stay: .5, q: 2.5 }); p.tone('sine', 130, 1050, .2, .8, { stay: .6, vib: [26, 60] }); p.struck('skin', 330, 1, { dl: .25, d: .3 }); p.noise('lowpass', 3400, 350, .35, 1.4, { dl: .26, q: 1.5 }); for (let i = 0; i < 5; i++) p.tone('sine', p.rr(400, 800), p.rr(1000, 1700), .04, .3, { dl: p.rr(.3, .6), stay: .3 }); p.room('tube', .3); }, .3); dip(.6, .3); },
      // blocked. It burps
      clog({ take }) { take('flush_clog', .6, p => { for (const [t, f] of [[0, 260], [.1, 210]]) p.tone('sine', f * .7, f * 1.3, .07, .9, { dl: t, stay: .4 }); p.say('oaou', [105, 92, 70], .32, 1, { dl: .18, rough: .8, breath: .2, size: .8 }); }, .43); },
    },
    limits: { loud: .42, extra: 3.6, feel: 'wet' },
    duel: 1, puff: { c: '#ffffff', d: '#4bc8f5', v: 22, n: 5, s: .2, g: 14, life: .55, wide: 2, star: 0 },
  },

  // ---- good morning. What it does not hit it lands beside, and then it is a trampoline
  bed: {
    cd: .8, clip: 3, rel: 1.8, kick: 17, shake: .22, punch: .45, range: 26, speed: 31, hit: 40, total: 70, push: 30, stand: 'rpg',
    fire(p, o, d, s, mine) { k.toss('bed', p, o, d, s, mine); dust(k.muzzle(p, t2), 5, '#ffffff', '#dfe8ff'); if (mine) k.kickBack(p, d, p.ground ? 3 : 7); },
    shots: {
      bed: {
        make(g) { g.m = part(g, 'bed.mat', 1.3); }, cap: 18, stays: 1, size: 1, up: .4, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(31); s.v.y += 3; s.life = 5; s.r = .45; s.yaw = atan2(s.d.x, s.d.z); s.next = new Map(); s.sq = -9; },
        step(s, dt) {
          if (!s.state) {
            s.v.y -= 17 * k.G.grav * dt; const h = k.sweep(s, dt); s.g.rotation.set(s.t * 7, s.yaw, 0, 'YXZ');
            if (h?.pl || h?.veh) {
              t1.copy(s.v).normalize().y += .35; k.sound('bed_boing', s.p, { pitch: 1.2 });
              if (s.mine) h.pl ? k.hurt(h.pl, 40, s.by, 'bed', t1.normalize(), { knock: 27 }) : k.hurtVehicle(h.veh, 40, s.by, 'bed');
              feathers(s.p); s.hit.push(h.veh || h.pl.id); s.skip = h.pl?.id; s.v.set(-s.v.x * .12, 5, -s.v.z * .12);
            } else if (h?.wall) {
              if (h.wall.n.y > .5) { s.state = 1; s.t = 0; s.life = 12; s.v.set(0, 0, 0); s.p.y = floor(s.p); s.sq = G.time; only(s, 3); k.sound('bed_boing', s.p, { vol: .7 }); dust(s.p, 6); }
              else k.bounce(s, h.wall.n, .25, .5);
            } else if (s.t > s.life) fizz(s);
            return;
          }
          rest(s, dt);
          if (s.t > s.life) { feathers(s.p); return k.drop(s); }
          crowd(q => {
            const dy = q.p.y - s.p.y, ready = !(s.next.get(q.id) > G.time);
            if (!ready || flat(q, s) > 1.25 + q.r * q.scale * .5 || dy < -.3 || dy > .75 || q.v.y > 4) return;
            s.next.set(q.id, G.time + .45); s.sq = G.time; k.sound('bed_boing', s.p, { own: q.id === G.me }); feathers(s.p, 3);
            if (s.mine && q.id !== s.by && s.n < 3) { s.n++; k.hurt(q, 10, s.by, 'bed', UP, { knock: 1 }); }
            if (moves(q)) { q.fuel = 1; fling(q, 0, 19.5, 0); }
          });
        },
        draw(s) {
          if (!s.state) { s.g.m.scale.setScalar(1.3); return; }
          const a = G.time - s.sq, w = a < 1 ? sin(a * 26) * exp(-a * 6) * .45 : 0, k1 = s.t > s.life - 1.2 ? 1 + .05 * sin(s.t * 40) : 1;
          s.g.rotation.set(0, s.yaw, 0); s.g.position.y += .2; s.g.m.scale.set(1.3 * k1 * (1 + w * .3), 1.3 * (1 - w), 1.3 * k1 * (1 + w * .3));
        },
        shot(s) { feathers(s.p, 12); k.sound('bed_boing', s.p, { pitch: 1.6, vol: .7 }); vanish(s, 'bed'); },
      },
    },
    look: {
      s: .33, p: [.48, -.46, -.86], m: [.25, 1.1], fl: 0,
      // make the bed
      load(t, v) { const b = bump(t); v.o.rx -= .3 * b; v.o.rz += .12 * b; v.o.y -= .06 * b - .05 * bump(t, .7, .82); v.lh.y += .42 * bump(t, .1, .95); v.lh.x += (.05 + .1 * sin(t * 26)) * b; v.lh.z += .1 * b; },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .1 * e; v.o.ry += (1.0 + .2 * sin(q * 7)) * e; v.o.rx += .4 * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.36, .94, .3], s: .7, k: 2.2 },
    move(b, m) {
      const gone = m.k >= 0 ? ramp(m.k, .45, .7) : m.act < .09 ? 1 : ramp(m.act, .3, .55);
      grow(b.mat, m.act < .09 && m.k < 0 ? 1 : gone, 0, .2, .2); b.mat.position.z += m.act < .09 && m.k < 0 ? m.act * 12 : 0; b.mat.position.y += .15 * bump(gone, .5, 1);
      const out = m.act < .6 ? 1 + 1.9 * exp(-m.act * 9) * abs(cos(m.act * 24)) : 1; b.coil.scale.z = out; b.coil.position.z = .66 * (out - 1);
      const ring = (m.act < .5 ? 1 - m.act * 2 : 0) + (show(m) ? .6 : 0); hinge(b.clock, 'z', sin(m.t * 90) * .13 * ring, -.53, .13); b.clock.position.y += .025 * abs(sin(m.t * 70)) * ring;
    },
    // flumpf, eek a eek: a pillow, and two old springs under it
    sound({ take, dip }) {
      take('bed', .62, p => {
        p.noise('lowpass', 1800, 260, .17, 2, { a: .003 }); p.struck('flesh', 95, 1, { d: 2 }); p.struck('log', 170, .6);
        for (const [t, a, b] of [[.09, 560, 890], [.21, 930, 620], [.36, 640, 1010]]) for (const [k, v] of [[1, .75], [2.63, .5], [4.2, .2]]) p.tone('triangle', a * k, b * k, .1, v, { dl: t, a: .02, stay: .5, flut: [71, .8] });
        p.spring(160, .3, .25, { dl: .06 });
      }, 1);
      dip(.5, .3);
    },
    sounds: {
      // shaken up, and somebody is not awake yet
      reload({ take }) {
        take('bed_reload', 1.6, p => { for (const t of [0, .24]) { p.struck('flesh', 100, 1.2, { dl: t, d: 2 }); p.noise('lowpass', 1300, 250, .12, 1, { dl: t }); } p.say('aaoum', [165, 235, 190, 120, 95], .85, .6, { dl: .5, breath: .6 }); p.spring(190, .2, .3, { dl: 1.35 }); p.part('hinge', .5, { dl: 1.3, size: 1.5 }); }, .14);
      },
      hit({ take }) { take('bed_hit', .25, p => { p.noise('lowpass', 1000, 200, .14, 1); p.struck('flesh', 110, .8); }, .38); },
      boing({ take }) { take('bed_boing', .85, p => { p.struck('flesh', 105, 1.1, { d: 1.6 }); p.noise('lowpass', 900, 250, .08, .8); p.spring(128, .55, .8, { gap: .075 }); p.tone('triangle', 620, 1020, .1, .2, { dl: .1, a: .02, flut: [71, .8] }); }, .53); },
    },
    limits: { loud: .25, extra: 5.2, reach: 16, feel: 'blunt' },
    duel: 1, bot: { arc: [17, 3], min: 3 }, puff: { c: '#ffffff', d: '#dfe8ff', v: 18, n: 5, s: .26, g: 5, life: .6, wide: 2.5 },
  },

  // ---- sticks to shoes
  gum: {
    cd: .28, clip: 12, rel: 1.4, kick: 6, shake: .07, punch: .12, range: 24, speed: 37, hit: 21, total: 45, stand: 'bubble',
    fire(p, o, d, s, mine) {
      k.toss('gum', p, o, k.scatter(d, .012 * (mine ? k.tight(p) : 1), k.rng(s), t1), s, mine);
      k.smoke(t2.copy(k.muzzle(p, t2)).setY(t2.y + .3), { v: t1.set(k.rr(-.5, .5), 2.5, k.rr(-.5, .5)), s: .24, c: '#ffffff', c2: '#d9d2e6', op: .6, life: .5 });
    },
    shots: {
      gum: {
        look: ['gum.glob', 'scoop', .9], cap: 30, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(37); s.v.y += 1.6; s.life = 2; s.r = .24; },
        step(s, dt) {
          s.v.y -= 15 * k.G.grav * dt; const h = k.sweep(s, dt); k.face(s, s.v); s.g.scale.set(1 + .12 * sin(s.t * 38), 1 - .12 * sin(s.t * 38), 1.15);
          if (h?.pl || h?.veh) k.strike(s, h, 21, 3);
          if (!h && s.t < s.life) return;
          k.sound('gum_splat', s.p); bits(s.p, 5, ['#ff6fb5', '#ffc2e2'], .13, 4);
          if (h?.wall?.n.y > .6) k.add('gum_mess', s.by, s.mine, s.p.setY(floor(s.p)), UP, s.seed);
          k.drop(s);
        },
      },
      gum_mess: {
        look: ['gum.mess', 'scoop', 1.15], cap: 24, stays: 1,
        start(s) { only(s, 5); s.life = 6; s.yaw = s.f() * 6; s.next = new Map(); },
        step(s, dt) {
          rest(s, dt);
          crowd(q => {
            if (q.id === s.by || k.friend(s.by, q) || flat(q, s) > 1.35 || abs(q.p.y - s.p.y) > .5) return;
            // heavy legs, but a jump always gets you out
            if (moves(q) && q.ground) { const f = exp(-22 * dt); q.v.x *= f; q.v.z *= f; }
            const b = s.next.get(q.id) || { n: 0, t: G.time + .25 }; s.next.set(q.id, b);
            if (G.time < b.t || b.n > 5) return;
            b.n++; b.t = G.time + .5; k.sound('gum_splat', s.p, { vol: .5, pitch: 1.4 }); if (s.mine) k.hurt(q, 4, s.by, 'gum', UP, {});
          });
          if (s.t > s.life) k.drop(s);
        },
        draw(s) { const a = min(1, s.t * 8) * min(1, (s.life - s.t) * 3); s.g.rotation.y = s.yaw; s.g.scale.set(a || .01, (a * (1 + .5 * bump(s.t, 0, .3))) || .01, a || .01); },
      },
    },
    onHit(p) { k.slow(p, .9); },
    look: {
      s: .33, p: [.48, -.43, -.84], m: [.12, 1.2], fl: 0,
      // whistle stop: shake the jar, pull the cord
      load(t, v) { const b = bump(t); v.o.rz -= (.25 + .2 * sin(t * 44)) * bump(t, 0, .7); v.o.y += .04 * abs(sin(t * 40)) * bump(t, 0, .7); v.o.rx -= .2 * b; v.lh.y += .5 * bump(t, .55, .95); v.lh.z -= .2 * bump(t, .55, .95); v.o.y -= .05 * bump(t, .75, .88); },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += (.08 + .012 * sin(q * 70)) * e; v.o.ry += (1.35 + .2 * sin(q * 6)) * e; v.lh.y -= .5 * e; },
      pose(v) { v.o.y += .008 * sin(v.t * 32) * (v.act < .5); },
    },
    hold: { p: [-.34, .97, .26], s: .7, k: .9 },
    move(b, m) {
      const q = spinUp(b, m, m.act < .35 ? 24 : m.k >= 0 ? -10 : show(m) ? 12 : 0, 5);
      hinge(b.a, 'x', q, 0, -.2, -.34); hinge(b.b, 'x', q, 0, -.2, .14); hinge(b.c, 'x', q, 0, -.2, .6);
      b.rod.position.set(0, .1 * cos(q) - .1, .1 * sin(q));
    },
    // p, tchoo: spat out
    sound({ take }) {
      take('gum', .24, p => {
        p.struck('flesh', 330, .8, { hard: 2 }); p.tone('sine', 190, 620, .025, .8, { stay: .4 }); p.noise('bandpass', 4600, 2200, .085, 2, { dl: .018, a: .006, q: .9 });
        p.say('yu', [360, 225], .1, .55, { dl: .05, breath: .9 }); p.noise('lowpass', 1900, 500, .05, .5, { dl: .13, q: 9 });
      }, 1, { takes: 4, wild: .07 });
    },
    sounds: {
      // nyam, nyam, nyam, and a bubble that goes pop
      reload({ take }) {
        take('gum_reload', 1.3, p => { for (const [t, f] of [[0, 190], [.22, 165], [.44, 200]]) { p.say('mam', [f, f * .85], .15, .9, { dl: t, breath: .3 }); p.noise('lowpass', 900, 2400, .05, .9, { dl: t + .1, q: 9 }); } p.tone('sine', 260, 460, .3, .4, { dl: .7, a: .08, stay: .7 }); p.crack(1, 2200, { dl: 1.03 }); p.struck('skin', 420, 1, { dl: 1.03, d: .2 }); }, .11);
      },
      hit({ take }) { take('gum_hit', .15, p => p.noise('lowpass', 700, 2600, .07, 1, { q: 9 }), .15); },
      // it sticks, and lets go a little
      splat({ take }) { take('gum_splat', .3, p => { p.struck('flesh', 200, .9); p.noise('lowpass', 1700, 300, .08, 1.1, { q: 5 }); for (const t of [.1, .135, .16]) p.noise('bandpass', 1100, 2600, .018, .7, { dl: t, q: 5 }); p.tone('sine', 190, 520, .05, .5, { dl: .17 }); }, .52, { wild: .08 }); },
    },
    limits: { loud: .42, extra: 2.4 },
    bot: { arc: [15, 1.6] }, puff: { c: '#ff9ccb', d: '#ffffff', v: 20, n: 3, s: .2, g: 9, life: .5, star: 0 },
  },

  // ---- lets a small storm out of the box
  dryer: {
    cd: .75, clip: 3, rel: 1.8, kick: 12, shake: .16, punch: .3, range: 20, speed: 11, hit: 13, total: 78, push: 24, stand: 'flame',
    fire(p, o, d, s, mine) {
      const at = k.muzzle(p, k.V()); k.add('dryer', p.id, mine, k.V(p.p.x, p.p.y + .2, p.p.z), d, s).off.copy(at).sub(p.p).setY(0);
      for (let i = 0; i < 6; i++) k.smoke(at, { v: t1.copy(d).multiplyScalar(k.rr(5, 13)).add(t2.set(k.rr(-2, 2), k.rr(-1, 2), k.rr(-2, 2))), s: k.rr(.14, .28), c: '#e8f7fb', c2: '#9fc8d6', op: .5, life: .4, drag: 3 });
      if (mine) k.kickBack(p, d, p.ground ? 2 : 9);
    },
    shots: {
      dryer: {
        make(g) {
          const ring = k.shared('twist', () => new k.THREE.TorusGeometry(1, .24, 6, 22).rotateX(PI / 2)); g.rings = []; g.junk = [];
          for (let i = 0; i < 8; i++) g.rings.push(mesh(g, ring, glass(i % 2 ? '#ffffff' : '#9fd6e6', i % 2 ? .3 : .42)));
          const roll = k.shared('roll', () => new k.THREE.CylinderGeometry(.11, .11, .34, 10)), card = k.shared('card', () => new k.THREE.BoxGeometry(.4, .1, .05));
          ['#ee2f78', '#ffcb1f', '#ff8a1e', '#4be1ff', '#ee2f78'].forEach((c, i) => g.junk.push(mesh(g, i % 2 ? card : roll, k.basic(c))));
        },
        cap: 12, stays: 1,
        start(s) {
          s.life = 3.2; s.v.set(s.d.x, 0, s.d.z); if (s.v.lengthSq() < .01) s.v.set(1, 0, 0); s.v.normalize(); s.in = new Map(); only(s, 3);
          s.p.addScaledVector(s.v, 1.2); if (k.rayWorld(t1.copy(s.p).addScaledVector(s.v, -1.2).setY(s.p.y + 1), s.v, 1.6).t < 1.6) s.p.addScaledVector(s.v, -1.2);
        },
        step(s, dt) {
          let busy = false; const R = 2.1;
          crowd(q => {
            const own = q.id === s.by, dy = q.p.y - s.p.y, dx = q.p.x - s.p.x, dz = q.p.z - s.p.z, r = hypot(dx, dz) || .01;
            if (k.friend(s.by, q) || own && s.t < .6 || r > R + q.r * q.scale || dy < -1.5 || dy > 4.6) return;
            const b = s.in.get(q.id) || { t: 0, n: 0, at: G.time + .08 }; s.in.set(q.id, b); b.t += dt;
            if (b.t > (own ? .7 : 1.6) || b.n > 4) return;
            busy ||= !own; const x = -dz / r, z = dx / r;
            if (moves(q) && !big(q)) {
              const f = 1 - exp(-9 * dt), pull = r > .9 ? 6 : 0;
              q.ground = false; q.v.x += (x * 8 - dx / r * pull + s.v.x * 3 - q.v.x) * f; q.v.z += (z * 8 - dz / r * pull + s.v.z * 3 - q.v.z) * f;
              q.v.y += ((own ? 14 : k.clamp((2.4 - dy) * 5, -5, 9)) - q.v.y) * f;
            }
            if (!s.mine || own || G.time < b.at) return;
            b.at = G.time + .28; b.n++; const last = b.n > 4;
            k.hurt(q, 13, s.by, 'dryer', last ? t1.set(x, .8, z).normalize() : UP, { knock: last ? 22 : 0 });
          });
          const sp = busy ? 2.2 : 10.5, w = G.world?.ray?.(t1.copy(s.p).setY(s.p.y + 1.1), t2.set(s.v.x, 0, s.v.z).normalize(), sp * dt + .7);
          if (w && abs(w.n.y) < .5) { const into = s.v.x * w.n.x + s.v.z * w.n.z; s.v.x -= 2 * into * w.n.x; s.v.z -= 2 * into * w.n.z; } else s.p.addScaledVector(s.v, sp * dt);
          s.p.y += (floor(s.p, 1.2) - s.p.y) * min(1, dt * 9);
          for (const v of G.vehicles?.list || []) if (s.mine && !v.dead && v.hp > 0 && v.driver !== s.by && hypot(v.p.x - s.p.x, v.p.z - s.p.z) < 2.6 && abs(v.p.y - s.p.y) < 3 && !(s.car > G.time)) { s.car = G.time + .28; k.hurtVehicle(v, 13, s.by, 'dryer'); }
          if ((s.tick -= dt) < 0) {
            s.tick = .07; const a = k.rr(0, 6.28); t1.set(s.p.x + cos(a) * .9, s.p.y + .15, s.p.z + sin(a) * .9);
            k.smoke(t1, { v: t2.set(-sin(a) * 5, k.rr(2, 5), cos(a) * 5), s: k.rr(.15, .3), c: '#fff6e8', c2: '#c9b199', op: .5, life: .5 });
            if (++s.n % 6 == 1) k.sound('dryer_howl', s.p, { pitch: .9 + .12 * sin(s.t * 5) });
          }
          if (s.t > s.life) { dust(s.p, 8); k.drop(s); }
        },
        draw(s) {
          const a = ease(min(1, s.t * 3.2)) * (1 - ramp(s.t, s.life - .4, s.life)) || .01;
          s.g.rings.forEach((m, i) => { const q = s.t * 9 - i * .55, r = (.28 + i * .23) * a; m.position.set(cos(q) * .05 * (i + 1), .2 + i * .52 * a, sin(q) * .05 * (i + 1)); m.scale.set(r, a, r * .9); m.rotation.set(.12 * sin(q), q * 2, .12 * cos(q)); });
          s.g.junk.forEach((m, i) => { const q = s.t * (7 - i * .5) + i * 1.3, h = .7 + i * .7; m.position.set(cos(q) * (.6 + i * .3) * a, h * a + .2 * sin(s.t * 5 + i), sin(q) * (.6 + i * .3) * a); m.rotation.set(q * 2, q, i); });
        },
      },
    },
    look: {
      s: .34, p: [.46, -.42, -.82], m: [.2, 1.15], fl: 0,
      // blow on your own hand, comb it, ready
      load(t, v) { const b = bump(t); v.o.ry += .7 * b; v.o.rz -= .2 * b; v.o.x -= .08 * b; v.lh.x += .15 * b; v.lh.y += (.45 + .12 * sin(t * 24)) * b; v.lh.z += (.2 + .14 * cos(t * 24)) * b; },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .14 * e; v.o.ry += (2.6 + .3 * sin(q * 9)) * e; v.o.rx -= .25 * e; v.lh.y -= .5 * e; },
      pose(v) { const a = exp(-v.act * 4) * (v.act < 2); v.o.x += sin(v.t * 77) * .012 * a; v.o.rz += sin(v.t * 63) * .04 * a; },
    },
    hold: { p: [-.34, .97, .32], s: .7, k: 1.5 },
    move(b, m) {
      hinge(b.fan, 'z', spinUp(b, m, m.act < .7 ? 60 : m.k >= 0 ? 30 * bump(m.k) : show(m) ? 20 : 3, 5), 0, .22, -.47);
      const w = exp(-m.act * 3) * (m.act < 2); hinge(b.hair, 'x', .12 * sin(m.t * 2.3) + w * (.35 + .2 * sin(m.t * 38)) + .3 * (b.v > 15), 0, .38, .5); b.hair.scale.y = 1 + .3 * w;
    },
    // click, and a little motor that thinks it is a jet
    sound({ take, dip }) {
      take('dryer', .95, p => {
        p.part('click', 2, { size: 1.6 }); p.struck('plastic', 320, 2);
        p.tone('sawtooth', 190, 880, .72, .45, { a: .05, sw: .5, stay: .6, lp: 4200, flut: [57, .4] }); p.tone('sine', 760, 3520, .72, .4, { a: .1, sw: .5, stay: .6, vib: [57, 40] });
        p.noise('bandpass', 1400, 4600, .75, .4, { a: .2, stay: .5, q: .9 });
      }, 1);
      dip(.5, .5);
    },
    sounds: {
      // one, two, three: the knob, and a bit more air each time
      reload({ take }) { take('dryer_reload', 1.6, p => { [0, .45, .9].forEach((t, i) => { p.part('click', 1.2, { dl: t, size: 1.6 }); p.struck('plastic', 360, 1, { dl: t }); p.noise('bandpass', 700 + i * 600, 900 + i * 700, .36, .5 + i * .2, { dl: t + .03, a: .06, stay: .5 }); p.tone('sawtooth', 130 + i * 90, 150 + i * 110, .36, .2, { dl: t + .03, a: .06, stay: .5, lp: 1500 }); }); }, .084); },
      hit({ air }) { air(1500, .14, .075, { at: .2 }); },
      howl({ take }) { take('dryer_howl', .55, p => { p.noise('bandpass', 520, 900, .48, 1.2, { a: .18, q: 4 }); p.noise('bandpass', 1300, 1900, .48, .5, { a: .18, q: 9 }); p.noise('lowpass', 260, 200, .45, .9, { a: .15, flut: [9, .8] }); }, .12); },
    },
    limits: { loud: .2, extra: 6.5, reach: 16, feel: 'shot' },
    bot: { feet: 1 }, puff: { c: '#e8f7fb', d: '#9fc8d6', v: 24, n: 5, s: .28, life: .6, wide: 4, star: 0 },
  },

  // ---- they only want to help
  parents: {
    cd: .7, clip: 3, rel: 3, kick: 6, shake: .06, punch: .1, range: 18, hit: 8, total: 112, stand: 'boombox',
    fire(p, o, d, s, mine) { k.toss('parents', p, o, d, s, mine); dust(k.muzzle(p, t2), 4, '#ffffff', '#cfe3ef'); },
    shots: {
      parents: {
        make(g) { const h = new k.THREE.Group(); g.add(h); g.h = h; g.kinds = [part(h, 'parents.mum', .95), part(h, 'parents.dad', .95)]; g.rotor = part(h, 'parents.rotor', .95); },
        cap: 18, stays: 1, size: .5,
        start(s) {
          s.v.copy(s.d).multiplyScalar(15); s.v.y += 4; s.life = 9.5; s.aim = null; s.yaw = atan2(s.d.x, s.d.z); s.next = .6; only(s, 3);
          const used = k.live.filter(q => q !== s && q.type == s.type && q.by == s.by).map(q => q.slot); s.slot = [0, 1, 2].find(i => !used.includes(i)) ?? 0;
          s.g.kinds.forEach((m, i) => { m.visible = i == s.slot % 2; });
        },
        step(s, dt) {
          const o = k.owner(s);
          if (!o?.alive) return gone(s);
          // put the remote away and they soon go home
          if (o.w != 'parents') s.life = min(s.life, s.t + 3.5);
          if (s.t > s.life) return gone(s);
          const a = s.slot * 2.094 + s.t * .9, h = (3.5 + .2 * sin(s.t * 2.6 + s.slot)) * o.scale;
          t1.set(o.p.x + cos(a) * 1.9, o.p.y + h, o.p.z + sin(a) * 1.9);
          if (solid(t1.x, t1.y, t1.z) || solid(t1.x, t1.y - .5, t1.z)) t1.set(o.p.x, o.p.y + 2.4 * o.scale, o.p.z);
          t2.copy(t1).sub(s.p).multiplyScalar(5); if (t2.length() > 30) t2.setLength(30);
          s.v.lerp(t2, min(1, dt * (s.t < .3 ? 2 : 7))); s.p.addScaledVector(s.v, dt);
          if ((s.tick -= dt) < 0) { s.tick = .2; k.aimOf(o, t3); let q = k.prey(s.p, s.by, 19, t3); if (q && !sees(s, q)) q = null; if (!q) { q = k.prey(s.p, s.by, 17); if (q && !sees(s, q)) q = null; } s.aim = q?.id; }
          const q = G.target(s.aim), look = q?.alive ? atan2(q.p.x - s.p.x, q.p.z - s.p.z) : atan2(s.v.x, s.v.z);
          s.yaw += atan2(sin(look - s.yaw), cos(look - s.yaw)) * min(1, dt * 7);
          if ((s.next -= dt) > 0 || !q?.alive || !fair(q) || s.n > 15) return;
          s.next = .58; s.n++; s.bob = G.time; k.centre(q, t1); t1.y += .3;
          k.sound('parents_nag', s.p, { pitch: s.slot % 2 ? .62 : 1 }); G.fx?.tracer?.(s.p, t1, s.slot % 2 ? '#4be1ff' : '#ff7ac0', .9); k.puff(t1, { s: .26, heat: 1, life: .14 });
          if (s.mine && sees(s, q)) k.hurt(q, 7, s.by, 'parents', t2.copy(t1).sub(s.p).normalize(), { knock: 2 });
        },
        draw(s) {
          const g = s.g, a = G.time - (s.bob ?? -9); g.h.rotation.set(k.clamp(hypot(s.v.x, s.v.z) * .03, 0, .4) + .5 * bump(a, 0, .25), 0, .06 * sin(s.t * 4)); g.rotation.set(0, s.yaw, 0);
          g.rotor.rotation.y = s.t * 31; g.scale.setScalar(min(1, .4 + s.t * 3) * (s.t > s.life - 1 ? 1 + .06 * sin(s.t * 40) : 1));
        },
        shot(s) { bits(s.p, 9, ['#ff7ac0', '#3b82f6', '#ffcb1f']); gone(s, true); },
      },
    },
    look: {
      s: .32, p: [.46, -.45, -.84], m: [.5, .85], fl: 0,
      // two thumbs, three calls home
      load(t, v) { const b = bump(t); v.o.x -= .22 * b; v.o.rx -= .35 * b; v.o.y += .04 * b; v.lh.x += (.08 + .03 * sin(t * 40)) * b; v.lh.y += .16 * b; v.lh.z += .28 * b; v.o.rz += .05 * sin(t * 30) * b; },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .08 * e; v.o.ry += (1.9 + .3 * sin(q * 8)) * e; v.o.rx += .1 * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.34, .96, .3], s: .74, k: .8 },
    move(b, m) {
      const back = m.k >= 0 ? ramp(m.k, .7, .95) : m.act < .04 ? 1 : ramp(m.act, .42, .62), y = .12 * max(0, show(m) ? sin(show(m) * 20) : 0) + .4 * (1 - back);
      grow(b.heli, back, 0, .25, .72); grow(b.rotor, back, 0, .25, .72); b.heli.position.y += y;
      const q = spinUp(b, m, m.act < .7 || m.k > .6 ? 40 : show(m) ? 30 : 4); b.rotor.rotation.y = q;
      const x = 0, z = .72 - .04 * .86; b.rotor.position.set(x - sin(q) * z * b.rotor.scale.z, b.rotor.position.y + y, z * back + .72 * (1 - back) - cos(q) * z * b.rotor.scale.z);
      hinge(b.stick, 'x', .28 * sin(m.t * 9) * (m.act < 1 || m.k >= 0 ? 1 : .15), 0, .22, -.34);
    },
    // wah WAH wah: nobody has ever understood a word of it, and there are rotors
    sound({ take }) {
      take('parents', .75, p => {
        p.part('clack', 1.6, { size: .8 }); p.noise('lowpass', 1100, 700, .6, .5, { a: .01, stay: .5, flut: [26, 1] }); p.noise('bandpass', 2300, 1500, .5, .3, { stay: .5, flut: [26, 1] });
        for (const [t, f, d] of [[.04, 262, .12], [.23, 349, .17], [.47, 233, .25]]) p.say('uaau', [f * .96, f, f, f * .94], d, 1.2, { dl: t, breath: .02, size: .85 });
      }, 1);
    },
    sounds: {
      // they are phoning
      reload({ take }) { take('parents_reload', 2.2, p => { for (const [t, a, b] of [[0, 697, 1209], [.17, 852, 1336], [.34, 770, 1477], [.51, 941, 1336]]) { p.tone('sine', a, a, .1, .5, { dl: t, stay: .8 }); p.tone('sine', b, b, .1, .5, { dl: t, stay: .8 }); } for (const t of [.95, 1.25]) { p.tone('sine', 440, 440, .22, .6, { dl: t, stay: .9, flut: [20, 1] }); p.tone('sine', 480, 480, .22, .5, { dl: t, stay: .9, flut: [20, 1] }); } p.say('uau', [262, 220], .2, .9, { dl: 1.75, breath: .02, size: .85 }); }, .076, { takes: 1 }); },
      hit({ say }) { say('ua', [330, 262], .08, .13, { size: .85 }); },
      nag({ take, pick }) { const [n, w, l] = pick([['a', 'uau', [300, 340, 260]], ['b', 'uaua', [280, 260, 330, 300]], ['c', 'oau', [340, 300, 230]]]); take('parents_nag' + n, .2, p => { p.say(w, l, .17, 1, { breath: .02, size: .85 }); p.part('click', .5); }, .17, { takes: 2, wild: .1 }); },
    },
    limits: { loud: .29, extra: 3.4 },
    bot: { homing: 1 }, puff: { c: '#ffffff', d: '#cfe3ef', v: 9, n: 5, s: .24, life: .6, wide: 3, star: 0 },
  },

  // ---- put it somewhere with a view
  cuckoo: {
    cd: .9, clip: 2, rel: 2.8, kick: 6, shake: .05, punch: .1, range: 18, speed: 19, hit: 18, total: 150, push: 9, stand: 'jam',
    fire(p, o, d, s, mine) { k.toss('cuckoo', p, o, d, s, mine); },
    shots: {
      cuckoo: {
        make(g) { const h = new k.THREE.Group(); h.scale.setScalar(1.15); g.add(h); part(h, 'cuckoo', 1, 0, .56, -.5); g.tick = part(h, 'cuckoo_tick', 1, 0, .56, -.5); g.bird = part(h, 'cuckoo_bird', 1, 0, .56, -.5); g.h = h; },
        cap: 14, stays: 1, size: .75, up: .7, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(19); s.v.y += 4; s.life = 5; s.r = .4; s.yaw = atan2(s.d.x, s.d.z); s.n = 0; s.bob = -9; s.aim = null; },
        step(s, dt) {
          if (!s.state) {
            s.v.y -= 19 * k.G.grav * dt; const h = k.sweep(s, dt); s.g.rotation.set(s.t * 8, s.yaw, 0, 'YXZ');
            if (h?.pl || h?.veh) { k.strike(s, h, 18, 8); k.sound('cuckoo_land', s.p); s.hit.push(h.veh || h.pl.id); s.v.set(-s.v.x * .1, 3, -s.v.z * .1); }
            else if (h?.wall) {
              if (h.wall.n.y > .5) { s.state = 1; s.t = 0; s.life = 11; s.next = .6; s.v.set(0, 0, 0); s.p.y = floor(s.p); only(s, 2); k.sound('cuckoo_land', s.p); dust(s.p, 5); } else k.bounce(s, h.wall.n, .3, .6);
            } else if (s.t > s.life) fizz(s);
            return;
          }
          rest(s, dt);
          if (s.t > s.life || s.n > 12) { bits(s.p, 8, ['#a8602f', '#7a3f22', '#f0b429']); return fizz(s); }
          const eye = t3.copy(s.p).setY(s.p.y + 1.15);
          if ((s.tick -= dt) < 0) { s.tick = .2; const q = k.prey(eye, s.by, 17); s.aim = q && seen(eye, q) ? q.id : null; }
          const q = G.target(s.aim); s.next -= dt; if (!q?.alive || !fair(q)) { s.yaw += dt * .8 * sin(s.t * 2); return; }
          const a = atan2(q.p.x - s.p.x, q.p.z - s.p.z) - s.yaw, off = atan2(sin(a), cos(a)); s.yaw += k.clamp(off, -4 * dt, 4 * dt);
          if (s.next > 0 || abs(off) > .3) return;
          s.next = .5; s.n++; s.bob = G.time; t1.set(s.p.x + sin(s.yaw) * .7, s.p.y + 1.15, s.p.z + cos(s.yaw) * .7); k.centre(q, t2);
          // a runner is hard to hit for a bird
          const miss = s.f() < .45 && hypot(q.v.x, q.v.z) > 9; if (miss) t2.addScaledVector(q.v, -.12);
          k.sound('cuckoo_call', s.p); G.fx?.tracer?.(t1, t2, '#ffcb1f', 1); k.burst(k.spark, t1, 3, 3, 3, () => ({ c: '#ffcb1f', life: .14 })); if (!miss) k.puff(t2, { s: .28, heat: 1.2, life: .14 });
          if (s.mine && !miss && seen(eye, q)) k.hurt(q, 10, s.by, 'cuckoo', t2, { knock: 3 });
        },
        draw(s) {
          const a = G.time - s.bob, g = s.g; g.bird.position.z = -.5 + .3 * bump(a, -.03, .3); g.tick.rotation.z = .35 * sin(s.t * 7); g.tick.position.set(-sin(g.tick.rotation.z) * .1, .56 + .1 * (1 - cos(g.tick.rotation.z)) - .0, -.5);
          if (!s.state) { g.h.position.y = -.6; return; }
          const k1 = .9 + .1 * min(1, s.t * 5); g.h.position.y = .05 * abs(sin(a * 25)) * (a < .25); g.rotation.set(0, s.yaw, .05 * sin(s.t * 7) + (s.t > s.life - 1.2 ? .1 * sin(s.t * 45) : 0)); g.h.scale.set(1.15, 1.15 * (k1 + .14 * sin(s.t * 20) * exp(-s.t * 5)), 1.15);
        },
        shot(s) { t1.copy(s.p).y += .6; bits(t1, 14, ['#a8602f', '#7a3f22', '#f0b429', '#3aa7f0']); k.sound('cuckoo_land', s.p, { pitch: 1.5 }); k.sound('cuckoo_call', s.p, { pitch: .7 }); vanish(s, 'cuckoo'); },
      },
    },
    look: {
      s: .36, p: [.44, -.36, -1], m: [.1, .7], held: 1, turn: 2.75,
      inspect(v, q, e) { v.o.x -= .18 * e; v.o.y += .12 * e; v.o.ry += (.5 + .5 * sin(q * 7)) * e; v.o.rz += .12 * sin(q * 24) * e; },
    },
    hold: { p: [-.36, 1, .3], s: .72, k: .8, toss: 1 },
    move(b, m) {
      const out = max(bump(show(m), .3, .45), bump(show(m), .5, .65)); b.bird.position.z = .3 * out;
      hinge(b.tick, 'z', .35 * sin(m.t * 6), 0, -.1);
    },
    // tock, tick, tock, and the tall clock strikes
    sound({ take }) {
      take('cuckoo', 1.25, p => {
        p.struck('log', 205, 1.3, { d: 1.3, hard: 2 }); p.struck('wood', 760, 1); p.struck('wood', 1500, .8, { dl: .13 }); p.struck('wood', 1080, .9, { dl: .26 }); p.struck('log', 330, .5, { dl: .26 }); p.room('box', .4);
        p.struck('bell', 220, .9, { dl: .03, d: .32 }); p.struck('brass', 659, .25, { dl: .03, d: .5 });
      }, 1);
    },
    sounds: {
      // wound up with the big key
      reload({ take }) { take('cuckoo_reload', 2.1, p => { for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) p.struck('wood', 900 + j * 130, .7 + i * .06, { dl: j * .42 + i * .042, d: .6, hard: 2 }); p.part('click', 1, { dl: 1.7, size: 1.4 }); p.struck('bell', 440, .35, { dl: 1.72, d: .2 }); }, .13); },
      hit({ struck }) { struck('wood', 1100, .13); },
      call({ take }) {
        take('cuckoo_call', .55, p => {
          p.struck('log', 420, .7, { hard: 2 }); p.part('click', .6); for (const [t, f, d] of [[.02, 831, .1], [.17, 659, .16]]) { p.tone('sine', f, f * .985, d, 1, { dl: t, a: .012, stay: .6 }); p.tone('sine', f * 2, f * 1.97, d, .14, { dl: t, a: .012, stay: .6 }); p.noise('bandpass', f, f, d, .9, { dl: t, a: .008, stay: .6, q: 6 }); }
          p.room('box', .3);
        }, .12);
      },
      land({ take }) { take('cuckoo_land', .7, p => { p.struck('log', 150, 1.3, { hard: 2 }); p.struck('log', 240, .8, { dl: .08 }); p.spring(240, .2, .4, { dl: .09 }); p.drops('wood', 900, 4, .5, { dl: .1 }); p.struck('bell', 440, .2, { dl: .02, d: .2 }); }, .48); },
    },
    limits: { loud: .62, extra: 1.6 },
    bot: { arc: [19, 4], min: 3 }, puff: { c: '#ffcb1f', d: '#a8602f', v: 11, n: 4, s: .2, g: 8, life: .5, star: 0 },
  },

  // ---- has an appointment with your foot
  peel: {
    cd: .46, clip: 4, rel: 1.6, kick: 5, shake: .05, punch: .1, range: 20, speed: 25, hit: 36, push: 22, stand: 'jam',
    fire(p, o, d, s, mine) { k.toss('peel', p, o, d, s, mine); },
    shots: {
      peel: {
        make(g) { const h = new k.THREE.Group(); g.add(h); g.h = h; part(h, 'peel', .85, 0, .44, -.5); }, cap: 24, stays: 1, size: .45, up: .4, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(25); s.v.y += 3.6; s.life = 4; s.r = .28; s.yaw = atan2(s.d.x, s.d.z); },
        step(s, dt) {
          if (!s.state) {
            s.v.y -= 18 * k.G.grav * dt; const h = k.sweep(s, dt); s.g.rotation.set(s.t * 5, s.yaw + s.t * 13, 0, 'YXZ');
            if (h?.pl || h?.veh) { k.strike(s, h, 34, 9); return slip(s); }
            if (h?.wall) { if (h.wall.n.y > .5) { s.state = 1; s.t = 0; s.life = 13; s.v.set(0, 0, 0); s.p.y = floor(s.p); only(s, 4); k.sound('peel_land', s.p); } else k.bounce(s, h.wall.n, .2, .5); }
            else if (s.t > s.life) fizz(s);
            return;
          }
          rest(s, dt);
          if (s.t > s.life) return fizz(s);
          if (s.t < .3) return;
          for (const v of G.vehicles?.list || []) if (!v.dead && v.driver !== s.by && v.v.lengthSq() > 16 && hypot(v.p.x - s.p.x, v.p.z - s.p.z) < (v.r || 1.4) + .3 && abs(v.p.y - s.p.y) < 1) { if (s.mine) k.hurtVehicle(v, 45, s.by, 'peel'); return slip(s); }
          for (const q of G.targets()) {
            const was = slipped.get(q.id) - G.time;
            if (!fair(q) || q.id === s.by || k.friend(s.by, q) || was > 0 && was < 1.1 || flat(q, s) > .55 + q.r * q.scale || abs(q.p.y - s.p.y) > .6) continue;
            slipped.set(q.id, G.time + 1);
            if (s.mine) { t1.copy(q.v).setY(0); if (t1.lengthSq() < 4) t1.set(sin(s.yaw), 0, cos(s.yaw)); t1.normalize().y = .75; k.hurt(q, 36, s.by, 'peel', t1.normalize(), { knock: 19 }); }
            return slip(s);
          }
        },
        draw(s) {
          if (!s.state) { s.g.h.position.y = -.35; s.g.h.scale.setScalar(1); return; }
          // waves at whoever comes by
          const w = sin(s.t * 18) * exp(-s.t * 4) * .4 + .03 * sin(s.t * 3.5), e = s.t > s.life - 1 ? .05 * sin(s.t * 40) : 0;
          s.g.h.position.y = 0; s.g.rotation.set(0, s.yaw, .07 * sin(s.t * 1.8)); s.g.h.scale.set(1 + w * .5 + e, 1 - w, 1 + w * .5 + e);
        },
        shot(s) { k.sound('peel_slip', s.p, { pitch: 1.3, vol: .7 }); bits(s.p, 9, ['#ffcf1f', '#fff3c4', '#35294f']); vanish(s, 'peel'); },
      },
    },
    // feet in the air for a blink
    onHit(p) { p.stun = max(p.stun || 0, .28); },
    look: {
      s: .38, p: [.42, -.36, -.98], m: [.2, .6], held: 1, turn: 2.6,
      // tips its hat
      inspect(v, q, e) { v.o.x -= .18 * e; v.o.y += .12 * e; v.o.ry += .35 * e; v.o.rx += .5 * (bump(q, .2, .45) + bump(q, .55, .8)) * e; v.o.rz += .1 * sin(q * 9) * e; },
      pose(v) { v.o.rz += .03 * sin(v.t * 2.2); },
    },
    hold: { p: [-.36, 1, .34], s: .66, k: .8, toss: 1 },
    // shloop, weeep: a slide whistle that goes up. The way down comes later
    sound({ take }) {
      take('peel', .36, p => {
        p.crack(.8, 1600); p.tone('sine', 520, 210, .06, 1.1); p.noise('lowpass', 2100, 420, .07, 2, { q: 6 });
        p.tone('sine', 430, 2250, .25, .6, { dl: .05, a: .02, stay: .7, vib: [9, 26] }); p.noise('bandpass', 860, 4500, .25, .9, { dl: .05, a: .02, stay: .7, q: 5 });
      }, 1, { wild: .05 });
    },
    sounds: {
      // three strips come off
      reload({ take }) { take('peel_reload', 1.3, p => { [0, .32, .64].forEach((t, i) => { p.noise('bandpass', 900 + i * 300, 2600 + i * 500, .22, 1, { dl: t, a: .08, q: 1.4, grain: 1800 }); p.noise('lowpass', 1800, 500, .06, .8, { dl: t + .22, q: 7 }); }); p.struck('flesh', 200, 1, { dl: 1.05 }); }, .18); },
      hit({ take }) { take('peel_hit', .2, p => p.noise('lowpass', 2400, 400, .09, 1, { q: 8 }), .13); },
      land({ take }) { take('peel_land', .3, p => { for (const [t, v] of [[0, 1], [.09, .6], [.15, .35]]) { p.struck('flesh', 230, v, { dl: t }); p.noise('lowpass', 1600, 400, .05, v, { dl: t, q: 8 }); } }, .34); },
      // the same whistle down, and the floor
      slip({ take, dip }) {
        take('peel_slip', 1, p => {
          p.noise('lowpass', 900, 2600, .07, .5, { q: 9 }); p.tone('sine', 2300, 290, .38, .32, { dl: .03, stay: .8, vib: [10, 40] }); p.noise('bandpass', 4600, 600, .38, .4, { dl: .03, stay: .8, q: 5 });
          p.struck('skin', 64, 1.2, { dl: .43, d: 1.2 }); p.struck('flesh', 110, 1.2, { dl: .43, d: 1.5 }); p.struck('log', 210, .7, { dl: .44 }); p.drops('wood', 620, 4, .3, { dl: .55, gap: .07 });
        }, .42);
        dip(.7, .3);
      },
    },
    limits: { loud: .18, extra: 5.6, feel: 'blunt' },
    bot: { arc: [18, 3.6] }, puff: { c: '#ffe27a', d: '#fff3c4', v: 14, n: 3, s: .2, g: 10, life: .45, star: 0 },
  },
};

function pop(s) {
  k.sound('hotwash_pop', s.p); G.fx?.bubblepop?.(s.p, .6);
  k.burst(k.smoke, s.p, 5, 3, 3, () => ({ s: k.rr(.16, .3), c: '#f4feff', c2: '#a9dff2', life: .5 })); k.drop(s);
}
// one peel at a time, however many lie in a heap
const slipped = new Map();
function slip(s) { k.sound('peel_slip', s.p); dust(s.p, 4); k.burst(k.spark, s.p, 6, 6, 6, () => ({ c: '#ffcf1f' })); vanish(s, 'peel'); }
function gone(s, shot) { k.sound('parents_nag', s.p, { pitch: .5, vol: .7 }); k.puff(s.p, { s: .45, c: '#ffffff', c2: '#cfe3ef', life: .25 }); shot ? vanish(s, 'parents') : k.drop(s); }
const feathers = (p, n = 7) => k.burst(k.cube, p, n, 4, 6, () => ({ c: '#ffffff', s: k.rr(.08, .16), life: k.rr(.8, 1.5), g: 5, drag: 2.5 }));
const sees = (s, q) => seen(s.p, q);
// nothing between this place and somebody
function seen(p, q) { k.centre(q, t2).sub(p); const l = t2.length(); return k.rayWorld(p, t2.divideScalar(l || 1), l).t > l - .8; }

// ---- the two doors
function splash(p, n = 8) {
  k.burst(k.cube, p, n, 5, 6, i => ({ c: i % 3 ? '#7fe4ff' : '#ffffff', s: k.rr(.1, .26), life: k.rr(.35, .7) }));
  k.burst(k.smoke, p, 3, 2, 2, () => ({ s: k.rr(.2, .34), c: '#eafaff', c2: '#8fdcf5', life: .4 })); G.fx?.ring?.(p, 1.8, .25, '#7fe4ff', 0);
}
const twin = s => k.live.find(q => q !== s && q.type == 'flush' && q.by == s.by);
// room for a whole monke standing here, the walls and the edge of the map count as full
function roomy(x, y, z, s = 1) {
  for (const h of [.3, 1.5, 2.7]) for (const [a, b] of [[0, 0], [.55, 0], [-.55, 0], [0, .55], [0, -.55]]) if (solid(x + a * s, y + h * s, z + b * s)) return false;
  return true;
}
// where somebody of size z comes out
function exit(s, z, out) {
  if (s.d.y > .5) return out.copy(s.p).setY(s.p.y + .2);
  out.copy(s.p).addScaledVector(s.d, 1 + .5 * z); out.y = max(floor(out, .3), s.p.y - 1.25 * z); return out;
}
function door(p, w, seed, mine) {
  const at = k.V().copy(w.p), n = k.V(), up = w.n.y;
  if (up > .6) { n.set(0, 1, 0); at.y = floor(at) + .06; }
  else if (abs(up) < .3) { n.set(w.n.x, 0, w.n.z).normalize(); at.addScaledVector(n, .08); at.y = max(at.y, floor(t1.copy(at).addScaledVector(n, .8), .3) + 1.3); }
  // ceilings, edges, holes and corners are no place for it
  const back = up > .6 || [-.5, 0, .5].every(a => solid(at.x - n.x * .3 - n.z * a, at.y + a, at.z - n.z * .3 + n.x * a));
  const e = exit({ p: at, d: n }, 1, t2);
  if (!n.lengthSq() || !back || !roomy(e.x, e.y, e.z)) return k.sound('flush_clog', at);
  k.add('flush', p.id, mine, at, n, seed);
}
function inside(q, s) {
  k.centre(q, t1).sub(s.p); const z = q.scale;
  if (s.d.y > .5) return hypot(t1.x, t1.z) < .8 && abs(q.p.y - s.p.y) < .5 && q.v.y < 1;
  const t = t1.dot(s.d); return t > -.3 && t < .75 + .45 * z && t1.addScaledVector(s.d, -t).length() < 1.15 && (q.v.dot(s.d) < -.5 || t < .2);
}
// who went through lately, so nobody goes round and round. The clock may have started again since
const lately = new Map();
function travel(q, s, to) {
  const was = lately.get(q.id) - G.time; if (was > 0 && was < 1.2) return;
  const out = exit(to, q.scale, k.V());
  lately.set(q.id, G.time + 1.1);
  if (!roomy(out.x, out.y, out.z, q.scale)) return k.sound('flush_clog', s.p);
  splash(s.p, 6); splash(to.p, 9); k.sound('flush_travel', out, { own: q.id === G.me });
  if (!moves(q)) return;
  const sp = k.clamp(q.v.length(), 9, 20), n = to.d, turn = n.y > .5 ? q.yaw : atan2(-n.x, -n.z), fuel = q.fuel;
  if (q.id === G.me && G.player?.teleport) { G.player.teleport(out, turn); q.fuel = fuel; } else { q.p.copy(out); q.yaw = turn; }
  q.ground = false; q.v.copy(n).multiplyScalar(n.y > .5 ? max(13, sp * .9) : sp); if (n.y < .5) q.v.y = 4;
  // a little to the side, or somebody who does nothing would drop right back in
  else { q.v.x = -sin(turn) * 6; q.v.z = -cos(turn) * 6; }
}
