// Pack b: bows, bombs, beams and sprays, all made of things from home. What every field means is in README.md
import { kit as k } from './kit.js';
import { bump, ease, ramp, hinge, grow } from './kit.js';
const { sin, cos, abs, PI, max, min, exp, hypot } = Math;

const SWEET = ['#ff3d6e', '#ffcb1f', '#35c46a', '#2f9bff', '#ff8a1e', '#b05cff'];
const PAINT = ['#ff3d6e', '#ffb01f', '#35c46a', '#2f9bff', '#a35cff'];
const any = (a, b) => k.V(k.rr(-a, a), k.rr(-b, b), k.rr(-a, a));
// how far a charged weapon was pulled. On other screens it comes from the network
const pulled = x => k.clamp(+x || .15, .15, 1);
// crumbs of colour
const bits = (at, n, cols, sp = 4, s = .1) => k.burst(k.cube, at, n, sp, sp * 1.5, i => ({ c: cols[i % cols.length], s: k.rr(s * .6, s * 1.4), life: k.rr(.35, .7) }));
// the clip is empty: the sound of filling it again
const refill = (p, mine, name) => { if (mine && p.ammo[p.w] === 0) k.after(p, .22, p => k.sound(name, p.p, { own: p.id === k.G.me })); };
// keeps turning on its own. to = wanted speed
const turning = (b, m, to, soft = 8) => { b.v = (b.v || 0) + (to - (b.v || 0)) * min(1, m.dt * soft); return b.q = (b.q || 0) + b.v * m.dt; };
// squash or stretch a part along z or y, seen from one spot
const along = (o, axis, s, at) => { o.scale[axis] = max(s, .001); o.position[axis] = at * (1 - s); };
// what flew stays in the wall for a moment and shivers
function pin(s, back, t = 2.4) {
  s.state = 1; s.life = s.t + t; s.t0 = s.t; s.v.normalize(); s.p.addScaledVector(s.v, .2 - back);
  k.face(s, s.v); s.rest = s.g.quaternion.clone();
}
function shiver(s) {
  const t = s.t - s.t0;
  s.g.quaternion.copy(s.rest); s.g.rotateX(sin(t * 62) * .16 * exp(-t * 6));
  s.g.scale.setScalar(min(1, (s.life - s.t) * 6));
  if (s.t > s.life) k.drop(s);
}

// ---------- static cling: a jagged line from a to b
function zap(a, b, n, jit, looks) {
  const at = a.clone(), to = k.V();
  for (let i = 1; i <= n; i++) {
    to.copy(a).lerp(b, i / n); if (i < n) to.add(any(jit, jit));
    for (const [c, w] of looks) k.G.fx?.tracer?.(at, to, c, w);
    at.copy(to);
  }
}
const clear = (o, q, l) => { const d = k.centre(q, k.V()).sub(o).normalize(); return k.rayWorld(o, d, l).t > l - 1.2; };
// closest monke to a spot that is not in the list yet. With d only those in front
function spark(o, max, skip, d) {
  let best = null, bs = 1e9;
  for (const q of k.G.targets()) {
    if (!q.alive || skip.includes(q.id) || k.friend(skip[0], q) || k.riding(q)) continue;
    const v = k.centre(q, k.V()).sub(o), l = v.length(), c = d ? v.dot(d) / (l || 1) : 1;
    // an unseen one is not sought out: only a straight aim up close finds it
    if ((!d || l > 8) && k.G.powers?.hidden(q)) continue;
    if (l > max || d && c < (l < 3 ? .6 : .9)) continue;
    const s = l * (4 - 3 * c);
    if (s < bs && clear(o, q, l)) { bs = s; best = q; }
  }
  return best;
}

// ---------- wet paint: blobs on my own screen that run down and fade. Never over the middle
let pane = null, blob = 0;
function smear() {
  if (!pane?.isConnected) { pane = document.createElement('div'); pane.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none'; document.getElementById('fx')?.after(pane); }
  const a = Math.random() * 6.28, s = k.rr(20, 34), o = pane.children[blob % 6] || pane.appendChild(document.createElement('div')), c = k.pick(PAINT); blob++;
  const pts = Array.from({ length: 14 }, (_, i) => { const q = i / 14 * 6.283, r = i % 2 ? k.rr(24, 31) : k.rr(34, 47); return [50 + cos(q) * r, 42 + sin(q) * r * .85]; });
  const path = pts.map((p, i) => { const n = pts[(i + 1) % 14]; return (i ? '' : 'M' + (pts[13][0] + p[0]) / 2 + ' ' + (pts[13][1] + p[1]) / 2) + 'Q' + p[0] + ' ' + p[1] + ' ' + (p[0] + n[0]) / 2 + ' ' + (p[1] + n[1]) / 2; }).join('');
  const x = k.rr(34, 44), drip = k.rr(12, 30);
  o.innerHTML = `<svg viewBox="0 0 100 130" width="100%" height="100%"><g fill="${c}" stroke="#1c1230" stroke-width="2.5" stroke-linejoin="round"><path d="M${x} 50v${40 + drip}a5 5 0 0 0 10 0V50zM${x + 20} 50v${30 + drip / 2}a4 4 0 0 0 8 0V50z"/><path d="${path}"/></g><path d="${path}" fill="${c}"/><ellipse cx="38" cy="30" rx="9" ry="5" fill="#fff" opacity=".6" transform="rotate(-25 38 30)"/></svg>`;
  o.style.cssText = `position:absolute;width:${s}vmin;height:${s * 1.3}vmin;left:${50 + cos(a) * k.rr(26, 42)}%;top:${46 + sin(a) * k.rr(30, 42)}%;opacity:0`;
  o.getAnimations?.().forEach(x => x.cancel());
  o.animate?.([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: .95 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: .95, offset: .06 }, { transform: 'translate(-50%,-42%) scale(1)', opacity: .8, offset: .6 }, { transform: 'translate(-50%,-30%) scale(1)', opacity: 0 }], { duration: 1500 });
}

let glow = null;

export default {
  // stretch, let go. A sock that hits a wall first flies on faster, and it can smell you
  slingshot: {
    cd: .28, charge: { full: .5, keep: .6 }, kick: 9, shake: .1, punch: .25, range: 30, speed: 52, hit: 84, push: 16,
    fire(p, o, d, seed, mine, x) {
      const s = k.toss('slingshot', p, o, d, seed, mine); s.x = pulled(x); s.v.copy(d).multiplyScalar(24 + 36 * s.x);
      k.burst(k.smoke, k.muzzle(p, k.V()), 3, 1, 1.5, () => ({ s: .13, c: '#fff', c2: '#d8d2e6', op: .5, life: .3 }));
    },
    shots: {
      slingshot: {
        look: ['slingshot.sock', 'scoop', .95], cap: 16, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(45); s.x = .6; s.life = 2.6; s.r = .2; },
        step(s, dt) {
          s.v.y -= 14 * k.G.grav * dt;
          const h = k.sweep(s, dt);
          s.g.rotation.set(s.t * 13, s.seed % 6, s.t * 5);
          // what it smells like
          if ((s.tick -= dt) < 0) { s.tick = .05; k.smoke(s.g.position, { v: k.V(0, .8, 0), s: .1 + s.n * .04, grow: .2, c: '#d6f58a', c2: '#7fae3a', op: .45, life: .4 }); }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 6 + 32 * s.x + 12 * min(s.n, 2), 8 + 4 * min(s.n, 2), 1.35); k.sound('slingshot_plop', s.p, { pitch: 1 + s.n * .15 });
            k.burst(k.smoke, s.p, 6, 2, 2, () => ({ s: k.rr(.25, .45), c: '#d6f58a', c2: '#7fae3a', op: .55, life: .7 })); return k.drop(s);
          }
          if (h?.wall) {
            k.sound('slingshot_plop', s.p, { vol: .7, pitch: 1.2 + s.n * .2 }); k.puff(s.p, { s: .25, c: '#fff', c2: '#35c46a', life: .2 });
            if (++s.n > 3) return k.drop(s);
            const sp = min(62, s.v.length() * 1.05);
            k.bounce(s, h.wall.n, .9, 1);
            const d = s.v.clone().normalize(), q = k.prey(s.p, s.by, 14, d);
            if (q) d.lerp(k.centre(q, k.V()).sub(s.p).normalize(), .5).normalize();
            s.v.copy(d).multiplyScalar(sp); s.v.y += 1.5;
          }
          if (s.t > s.life) { k.puff(s.p, { s: .25, c: '#35c46a' }); k.drop(s); }
        },
      },
    },
    look: {
      s: .36, p: [.32, -.4, -.72], m: [.55, 1.1], fl: 0, load: 'dip',
      pose(v) { const c = ease(v.charge), f = bump(v.act, 0, .2); v.rh.z += .135 * c; v.o.z -= .07 * c - .1 * f; v.o.rx -= .06 * c - .25 * f; if (v.charge >= 1) { v.o.x += sin(v.t * 71) * .004; v.o.y += sin(v.t * 57) * .003; } v.rh.z -= .16 * f; },
      draw(v, d) { v.o.y -= d * .6; v.o.rx += d * .6; v.o.rz += d * 1.4; },
      // ping, ping, ping
      inspect(v, q, e) { v.o.x -= .12 * e; v.o.y += .16 * e; v.o.ry += (.7 + .25 * sin(q * 11)) * e; v.rh.y -= .5 * e; v.o.rx += .1 * sin(q * 60) * exp(-(q * 4 % 1) * 5) * e; },
    },
    hold: { p: [-.2, 1.08, .42], s: .74, k: .9 },
    move(b, m) {
      const c = m.charge, wob = m.act < .6 ? sin(m.act * 46) * exp(-m.act * 9) : 0, s = 1 + .5 * ease(c) - .45 * wob - .12 * bump(m.act, 0, .1);
      along(b.pants, 'z', s, .9);
      grow(b.sock, c ? 1 : ramp(m.act, .1, .26), 0, .6, .34); b.sock.position.z -= .56 * (s - 1); b.sock.rotation.y = 0;
    },
    // somebody's underpants pulled all the way up and let go
    sound({ take }) {
      take('slingshot', .7, p => { p.pluck(170, .6, 1, { soft: .75, bend: 1.3 }); p.noise('bandpass', 1900, 900, .03, 1, { dl: .05, a: .0006 }); p.struck('flesh', 130, .8, { dl: .05 }); }, 1, { takes: 4, wild: .05 });
    },
    sounds: {
      // the elastic creaks, higher and higher
      charge({ take }) { take('slingshot_charge', .7, p => { p.tone('sawtooth', 90, 260, .55, .7, { lp: 1400, vib: [23, 14], a: .05, stay: .6, flut: [31, .7] }); for (let i = 0; i < 7; i++) p.noise('bandpass', 600 + i * 190, 900 + i * 230, .05, .7, { dl: i * .075, q: 5, a: .02, grain: 4000 }); }, .12); },
      plop({ take }) { take('slingshot_plop', .3, p => { p.noise('lowpass', 1500, 220, .1, 1, { q: 4 }); p.struck('flesh', 110, 1, { d: 1.5 }); p.tone('sine', 420, 120, .09, .5); }, .53, { wild: .06 }); },
      hit({ take }) { take('slingshot_hit', .2, p => p.noise('bandpass', 1900, 1100, .04, 1, { q: .8, a: .0005 }), .22); },
    },
    limits: { loud: .38, extra: 1.6, feel: 'blunt' },
    duel: 1, bot: { arc: [14, 0] }, puff: { c: '#eaffb0', d: '#7fae3a', v: 22, n: 2, s: .22, g: 8, life: .5, cd: .6 },
  },

  // up you go
  crossbow: {
    cd: .85, clip: 5, rel: 1.6, kick: 15, shake: .2, punch: .5, range: 55, speed: 78, hit: 80, push: 15, zoom: { fov: 1.9, spread: .1, move: .7 },
    fire(p, o, d, seed, mine) {
      k.toss('crossbow', p, o, k.scatter(d, .004 * (mine ? k.tight(p) : 1), k.rng(seed), k.V()), seed, mine);
      refill(p, mine, 'crossbow_lift');
    },
    shots: {
      crossbow: {
        look: ['crossbow.fork', 'plunge', .85], cap: 14,
        start(s) { s.v.copy(s.d).multiplyScalar(78); s.life = 1.6; s.r = .14; },
        step(s, dt) {
          if (s.state) return shiver(s);
          s.v.y -= 9 * k.G.grav * dt;
          const h = k.sweep(s, dt); k.face(s, s.v);
          if ((s.tick -= dt) < 0) { s.tick = .02; k.spark(s.g.position, { v: s.v.clone().multiplyScalar(-.06), s: .7, line: 1.4, c: '#e8f2ff', life: .14, g: 0 }); }
          if (h?.pl) {
            if (s.mine) k.hurt(h.pl, 54 * (h.head ? 1.48 : 1), s.by, 'crossbow', k.V(s.v.x / 78 * .4, 1, s.v.z / 78 * .4).normalize(), { head: h.head, knock: 14 });
            lifted(h.pl.p); return k.drop(s);
          }
          if (h?.veh) { k.strike(s, h, 54, 0); k.sound('crossbow_ting', s.p); return k.drop(s); }
          if (h?.wall) {
            if (s.mine && h.wall.raw && h.wall.kind == 'block') k.G.world?.chip?.(h.wall.raw, 30, true);
            k.sound('crossbow_ting', s.p); k.burst(k.spark, s.p, 6, 7, 6, () => ({})); return pin(s, .55);
          }
          if (s.t > s.life) k.drop(s);
        },
      },
    },
    look: {
      s: .33, p: [.42, -.42, -.84], m: [.3, 1.5], fl: 0,
      // lower the mast, load, lift
      load(t, v) { const b = ease(t / .2) * (1 - ease((t - .8) / .2)); v.o.rx += .5 * b - .75 * bump(t, .5, .95); v.o.y += .04 * b; v.o.x -= .08 * b; v.lh.y -= .5 * bump(t, .05, .6); v.lh.z += .35 * bump(t, .1, .6); v.o.y += .012 * sin(t * 90) * bump(t, .5, .9); },
      // vroom
      inspect(v, q, e) { v.o.x -= (.2 + .05 * sin(q * 12)) * e; v.o.y += .12 * e; v.o.ry += (.95 + .25 * sin(q * 12 + 1)) * e; v.o.rx -= .22 * e; v.o.z += .06 * sin(q * 24) * e; v.lh.y -= .55 * e; },
    },
    hold: { p: [-.34, .96, .24], s: .7, k: 1.6 },
    move(b, m) {
      const r = m.k >= 0 ? ramp(m.k, .55, .88) : ramp(m.act, .3, .68);
      along(b.string, 'z', .06 + .94 * r - .3 * bump(m.act, 0, .1) + .12 * sin(m.act * 90) * exp(-m.act * 12) * (m.act < .3), .3);
      grow(b.fork, min(1, r * 4), 0, .3, -.2); b.fork.position.y -= .36 * (1 - r);
      const q = turning(b, m, m.inspect ? 9 : m.k >= 0 ? -7 * bump(m.k, 0, .5) : m.act < .25 ? -16 : 0, 12);
      hinge(b.wheels, 'x', q, 0, -.14, .3); hinge(b.back, 'x', q, 0, -.14, -.5);
    },
    // a fork off a thick string: wood, wire, and the fork still sings. Mind the back, beep beep
    sound({ take, tone, dip }) {
      take('crossbow', 1, p => { p.struck('log', 205, 1, { d: .8 }); p.pluck(87, .3, .9, { soft: .2, bend: .2 }); p.crack(.6, 4000); p.struck('steel', 1240, .55, { dl: .012, d: 1.3 }); p.drop(70, .7, .14); p.room('room', .25); });
      dip(.6, .2); for (const t of [.46, .66]) tone('square', 1046, 1046, .1, .1, { dl: t, lp: 2400, stay: .7 });
    },
    sounds: {
      ting({ take }) { take('crossbow_ting', .8, p => { p.struck('steel', 1560, 1, { d: .8, hard: 2 }); p.struck('stone', 600, .9); }, .17); },
      lift({ take }) { take('crossbow_lift', 1.4, p => { p.tone('sawtooth', 70, 190, .8, .6, { lp: 800, a: .1, vib: [23, 6], stay: .6 }); p.struck('steel', 260, .7, { rub: .8, d: .2 }); p.part('clack', 1.3, { dl: .93, size: 1.4 }); p.struck('steel', 1240, .4, { dl: .96, d: .4 }); }, .16); },
      up({ take }) { take('crossbow_up', .4, p => { p.tone('sawtooth', 110, 420, .28, .6, { lp: 1500, stay: .5 }); p.struck('steel', 500, .8, { dl: .24, d: .3 }); }, .15); },
      hit({ take }) { take('crossbow_hit', .4, p => { p.struck('wood', 300, 1); p.struck('steel', 1560, .4, { d: .3 }); }, .21); },
    },
    limits: { reach: 18, extra: 3.5, loud: .37, feel: 'blade' },
    duel: 0, bot: { arc: [9, 0], long: 1 }, puff: { c: '#eef4ff', d: '#9aa2b8', v: 30, n: 2, s: .2, life: .3 },
  },

  // colours everything, your eyes too
  paintball: {
    cd: .13, clip: 28, rel: 1.3, kick: 3.4, shake: .05, punch: .07, range: 30, speed: 62, hit: 17.6,
    fire(p, o, d, seed, mine) {
      k.toss('paintball', p, o, k.scatter(d, .017 * (mine ? k.tight(p) : 1), k.rng(seed), k.V()), seed, mine);
      if (seed % 2) k.puff(k.muzzle(p, k.V()), { v: d.clone().multiplyScalar(4), s: .12, c: '#fff', c2: k.pick(PAINT), life: .16 });
      refill(p, mine, 'paintball_squeeze');
    },
    shots: {
      paintball: {
        cap: 30, push: 1,
        make(g) {
          const a = k.shared('blob', () => new k.THREE.SphereGeometry(.15, 12, 9)), b = k.shared('blobink', () => new k.THREE.SphereGeometry(.185, 12, 9)), w = k.shared('blobshine', () => new k.THREE.SphereGeometry(.05, 6, 5).translate(.05, .1, -.07));
          g.add(new k.THREE.Mesh(a, k.basic(PAINT[0])), new k.THREE.Mesh(b, k.EDGE), new k.THREE.Mesh(w, k.basic('#fff')));
        },
        start(s) { s.c = PAINT[s.f() * 5 | 0]; s.g.children[0].material = k.basic(s.c); s.v.copy(s.d).multiplyScalar(62); s.life = 1.3; s.r = .12; },
        step(s, dt) {
          s.v.y -= 13 * k.G.grav * dt;
          const h = k.sweep(s, dt); k.face(s, s.v); const w = .25 * sin(s.t * 40); s.g.scale.set(1 - w * .5, 1 - w * .5, 1.25 + w);
          if (!h && s.t < s.life) return;
          if (h?.pl || h?.veh) k.strike(s, h, 13, 2, 1.35);
          else if (h?.wall?.n.y > .5) k.G.fx?.splat?.(s.p, s.c, k.rr(1, 1.7));
          k.sound('paintball_splat', s.p, { vol: .5, pitch: k.rr(.85, 1.25) });
          k.puff(s.p, { s: k.rr(.3, .42), c: s.c, c2: s.c, life: .18 }); bits(s.p, 4, [s.c], 3.5, .11);
          k.drop(s);
        },
      },
    },
    onHit(p) { if (p.id === k.G.me) smear(); },
    look: {
      s: .36, p: [.46, -.42, -.82], m: [.08, 1.4], fl: .6,
      // roll it up from the end, squeeze
      load(t, v) { const b = bump(t, 0, .85), q = t * PI * 6; v.o.ry += .5 * b; v.o.rz += .25 * b; v.o.x -= .12 * b; v.lh.x += (.3 + .03 * cos(q)) * b; v.lh.y += (.12 + .07 * sin(q)) * b; v.lh.z += .5 * b; v.o.rx -= .35 * bump(t, .75, 1); },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .1 * e; v.o.ry += 1.05 * e; v.o.rz += .5 * sin(q * 9) * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.34, .95, .28], s: .7, k: .5 },
    move(b, m) { hinge(b.key, 'x', turning(b, m, m.fire ? 7 : m.k >= 0 ? 24 * bump(m.k, 0, .85) : m.inspect ? 3 : 0), 0, .08, -1); b.key.position.z += .05 * bump(m.act, 0, .12); },
    // thoop, splat
    sound({ take }) {
      take('paintball', .2, p => { const f = p.rr(.88, 1.14); p.tone('sine', 560 * f, 190, .05, 1, { a: .001 }); p.crack(.35, 1700); p.room('tube', .9); p.noise('lowpass', 1500 * f, 320, .08, .8, { q: 6, dl: .04 }); p.drop(75, .6, .07, { from: 2 }); }, 1, { takes: 6, wild: .06 });
    },
    sounds: {
      splat({ take }) { take('paintball_splat', .25, p => { p.noise('lowpass', 2100, 300, .1, 1, { q: 5 }); p.noise('bandpass', 1500, 900, .09, .5, { dl: .04, grain: 500, q: 2 }); }, .26, { wild: .1 }); },
      squeeze({ take }) { take('paintball_squeeze', .9, p => { for (let i = 0; i < 5; i++) p.noise('lowpass', 600 + i * 130, 260, .12, .9, { dl: i * .14, q: 8, a: .03 }); p.struck('steel', 1500, .8, { rub: .12, d: .1, dl: .7 }); p.part('click', .8, { dl: .78 }); }, .093); },
      hit({ take }) { take('paintball_hit', .15, p => p.noise('lowpass', 2300, 400, .09, 1, { q: 6 }), .15, { takes: 4 }); },
    },
    limits: { lim: [.06, 5], extra: 1.7, loud: .5 },
    duel: 1, bot: { arc: [13, 0], long: 1 }, puff: { c: '#ff5a8f', d: '#2f9bff', v: 26, n: 2, s: .2, g: 12, life: .4 },
  },

  // chew on this. Bounces until it meets somebody or has had enough
  grenade: {
    cd: .8, clip: 5, rel: 1.7, kick: 14, shake: .16, punch: .35, range: 32, speed: 30, hit: 72, boom: 3.1, stand: 'rpg',
    fire(p, o, d, seed, mine) {
      k.toss('grenade', p, o, d, seed, mine);
      const at = k.muzzle(p, k.V());
      k.burst(k.smoke, at, 4, 1.5, 1.5, () => ({ s: k.rr(.14, .24), c: '#fff', c2: '#ffb3d0', op: .6, life: .4, v: d.clone().multiplyScalar(k.rr(2, 5)).add(any(1, 1)) }));
      bits(at, 3, SWEET, 2, .07); refill(p, mine, 'grenade_coin');
    },
    shots: {
      grenade: {
        look: ['grenade.ball', 'ball8', .95], cap: 14, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(30); s.v.y += 4; s.life = 3; s.r = .24; s.fuse = 9; },
        step(s, dt) {
          s.v.y -= 22 * k.G.grav * dt; s.fuse -= dt;
          const h = k.sweep(s, dt), late = s.fuse < .45;
          s.g.rotation.set(s.t * 9, s.t * 4, 0); s.g.scale.setScalar(late ? 1 + .3 * abs(sin(s.fuse * 26)) : 1);
          if ((s.tick -= dt) < 0) { s.tick = .05; k.puff(s.g.position, { s: .09, c: SWEET[s.n++ % 6], c2: '#fff', life: .25 }); }
          if (h?.pl || h?.veh) return k.boom(s, 3.1, 72, { direct: h.pl?.id });
          if (h?.wall) { const v = abs(s.v.dot(h.wall.n)); k.bounce(s, h.wall.n, .66, .86); if (s.fuse > 5) s.fuse = 1.1; if (v > 3) k.sound('grenade_bonk', s.p, { vol: min(1, v / 18), pitch: k.rr(.9, 1.2) }); }
          if (s.fuse < 0 || s.t > s.life) k.boom(s, 3.1, 72);
        },
      },
    },
    bang(p, d) {
      k.G.fx?.explode?.(p, d.r, { c: '#ffd0e4', c2: '#d8408a' }); k.sound('grenade_crunch', p);
      bits(p, 16, SWEET, 9, .2);
    },
    look: {
      s: .34, p: [.46, -.46, -.84], m: [.04, 1.35], fl: 1.2,
      // a coin in the slot, a turn, a rattle
      load(t, v) { const b = ease(t / .15) * (1 - ease((t - .85) / .15)); v.o.ry += .55 * b; v.o.x -= .1 * b; v.lh.z += .42 * b; v.lh.x += .17 * b; v.lh.y += (.1 + .05 * sin(t * 30) * bump(t, .25, .6)) * b; const r = bump(t, .55, .95); v.o.y += .03 * sin(t * 70) * r; v.o.rz += .14 * sin(t * 50) * r; },
      // the teeth chatter
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .14 * e; v.o.ry += (1.9 + .2 * sin(q * 8)) * e; v.o.z -= .12 * e; v.lh.y -= .55 * e; v.o.y += .012 * sin(q * 90) * e; },
    },
    hold: { p: [-.36, .96, .28], s: .74, k: 1.7 },
    move(b, m) {
      const chat = m.k >= 0 ? bump(m.k, .55, .95) : m.inspect ? 1 : bump(m.act, .18, .6);
      hinge(b.jaw, 'x', .62 * bump(m.act, -.03, .24) + .22 * abs(sin(m.t * 24)) * chat, 0, .05, .95);
      hinge(b.crank, 'x', -2 * PI * (m.k >= 0 ? 2 * ramp(m.k, .2, .6) : ramp(m.act, .1, .6)), 0, 0, -.3);
    },
    // ptoo, and the teeth chatter after it
    sound({ take, dip }) {
      take('grenade', .7, p => { p.noise('bandpass', 2600, 1200, .03, .9, { q: .8, a: .0006 }); p.say('uo', [210, 330, 190], .13, 1.3, { breath: .5, size: .9, dl: .01 }); p.drop(66, 1, .16, { dirt: 4 }); for (let i = 0; i < 7; i++) p.struck('china', 1500 + i % 2 * 260, .8 - i * .07, { dl: .2 + i * .047, d: 1.1, hard: 2 }); });
      dip(.6, .2);
    },
    sounds: {
      bonk({ take }) { take('grenade_bonk', .2, p => { p.struck('china', 640, 1); p.struck('wood', 420, .8); }, .29, { wild: .08 }); },
      crunch({ take }) { take('grenade_crunch', .8, p => { for (let i = 0, t = .01; i < 9; i++, t += p.rr(.02, .06)) { p.struck('china', p.rr(700, 2200), .7, { dl: t, d: .6 }); p.noise('bandpass', p.rr(1500, 3600), 1000, .05, .8, { dl: t, grain: 3000, q: 1 }); } p.drops('glass', 2600, 6, .4, { dl: .15, d: .3 }); }, .15); },
      // a coin, a turn of the handle, and it rolls out
      coin({ take }) { take('grenade_coin', 1.3, p => { p.struck('brass', 2100, .6, { d: .4 }); p.noise('bandpass', 1900, 1500, .08, .5, { dl: .1, grain: 5000 }); for (let i = 0; i < 6; i++) p.struck('steel', 700, .6, { dl: .3 + i * .055, d: .06 }); p.drops('china', 620, 6, .9, { dl: .72, gap: .1 }); }, .098); },
      hit({ take }) { take('grenade_hit', .1, p => p.struck('china', 900, 1), .14); },
    },
    limits: { loud: .48, reach: 18, extra: 2.3 },
    duel: 1, bot: { arc: [22, 4], feet: 1, min: 4 }, puff: { c: '#ffd0e4', d: '#ff3d6e', v: 18, n: 4, s: .24, g: 6, life: .5 },
  },

  // soaks, shoves, puts out fires. In the air it pushes you too
  water: {
    cd: .075, clip: 60, rel: 1.6, kick: .9, shake: .018, punch: 0, range: 14, hit: 4.8, reach: 24,
    fire(p, o, d, seed, mine) {
      const at = k.muzzle(p, k.V()), w = k.rayWorld(o, d, 15.5), reach = w.t, K = k.state(p), end = k.V().copy(w.p), flat = w.kind != 'none' && w.n.y > .6;
      if (w.kind == 'none') end.copy(o).addScaledVector(d, reach);
      const go = end.clone().sub(at).normalize();
      for (let i = mine ? 1 : 2; i--;) {
        k.smoke(at, { v: go.clone().multiplyScalar(k.rr(25, 31)).add(any(.9, .9)), s: k.rr(.13, .2), grow: .32, g: 7, drag: .5, c: '#e6fbff', c2: '#35b8f5', op: .62, life: min(.55, reach / 28 + .05) });
        k.spark(at, { v: go.clone().multiplyScalar(k.rr(26, 34)).add(any(1.6, 1.6)), s: .55, line: 1, c: i ? '#8fe9ff' : '#fff', life: min(.5, reach / 30), g: 9 });
      }
      if (reach < 15 && k.G.time - (K.splash ?? -9) > .1) {
        K.splash = k.G.time; k.burst(k.smoke, end, 2, 2.5, 3, () => ({ s: k.rr(.2, .34), c: '#f2fdff', c2: '#7fd4f7', op: .55, life: .35 }));
        k.burst(k.cube, end, 2, 3, 5, () => ({ s: .07, c: '#8fe9ff', life: .45 }));
        if (flat && seed % 4 == 0) k.G.fx?.splat?.(end, '#4fc4f5', k.rr(1.2, 2));
      }
      if (!mine) return;
      if (!p.ground) k.kickBack(p, d, 1.45);
      for (const q of k.G.targets()) {
        if (!q.alive || q.id === p.id) continue;
        const v = k.centre(q, k.V()).sub(o), l = v.length(), t = v.dot(d);
        if (l > 15.5 || t < 0 || hypot(0, max(0, l * l - t * t) ** .5) > .55 + l * .06 + .45 * q.scale) continue;
        v.divideScalar(l || 1); if (k.rayWorld(o, v, l).t < l - 1) continue;
        v.y = max(v.y, 0) + .12; k.hurt(q, 4.8, p.id, 'water', v.normalize(), { knock: 1.8 * (1.3 - l / 24) });
      }
      const c = k.hitCar(o, d, reach, p.id); if (c) k.hurtVehicle(c.v, 4, p.id, 'water');
      const s = k.rayShots(o, d, reach, p.id); if (s) k.shootDown(s.s, p.id);
      refill(p, mine, 'water_flush');
    },
    onHit(p, d, by) { if (p.st.burn > k.G.time) { k.status(p, 'burn', 0, by); k.sound('water_hiss', p.p); } k.slow(p, .3); },
    look: {
      s: .34, p: [.48, -.44, -.8], m: [.02, 1.45], fl: 0,
      // pull the chain and wait for the water
      load(t, v) { v.lh.x += .1 * bump(t, 0, .45); v.lh.y += (.42 - .3 * bump(t, .18, .4)) * bump(t, 0, .45); v.lh.z += .28 * bump(t, 0, .45); v.o.y -= .05 * bump(t, .18, .4); const r = bump(t, .35, 1); v.o.x += .012 * sin(t * 90) * r; v.o.rz += .05 * sin(t * 61) * r; v.o.rx -= .25 * r; },
      // lift the crown
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .04 * e; v.o.ry += (.8 + .2 * sin(q * 7)) * e; v.o.rx += .25 * bump(q, .3, .7) * e; v.lh.y -= .5 * e; },
      pose(v) { if (v.fire && v.k < 0) { v.o.x += sin(v.t * 83) * .003; v.o.ry += sin(v.t * 31) * .008; v.o.z += .02; } },
    },
    hold: { p: [-.36, .94, .28], s: .7, k: .15 },
    move(b, m) {
      const q = turning(b, m, m.fire && m.k < 0 ? 15 : m.inspect ? 3 : 0, 5);
      hinge(b.roll, 'x', -q, 0, -.02, 0);
      const f = min(1, (b.v || 0) / 9); hinge(b.sheet, 'x', f * (.35 + .3 * sin(m.t * 23)) + .05 * sin(m.t * 2), 0, -.1, .125); b.sheet.scale.y = 1 + .7 * f; b.sheet.position.y += .07 * f;
      hinge(b.chain, 'x', .12 * sin(m.t * 3) + f * .2 * sin(m.t * 19), .31, .62, -.3); b.chain.position.y -= m.k >= 0 ? .2 * bump(m.k, .15, .4) : 0;
    },
    // a strong jet with a gurgle in it
    sound({ take }) {
      take('water', .3, p => { p.noise('bandpass', 1300, 1000, .2, .9, { a: .035, q: .9, stay: .3, flut: [p.rr(14, 24), .5] }); p.cut('highpass', 450); for (let i = 0; i < 3; i++) { const f = p.rr(220, 420); p.tone('sine', f, f * 1.8, .05, .6, { dl: p.rr(0, .15) }); } }, .8, { takes: 6, wild: .08 });
    },
    sounds: {
      // the chain, the rush, the last gulp
      flush({ take }) { take('water_flush', 1.6, p => { p.struck('steel', 800, .5, { d: .1 }); p.part('clack', .8, { dl: .06, size: 1.5 }); p.noise('bandpass', 700, 2100, .5, .9, { dl: .1, a: .12, q: .6, stay: .3 }); p.noise('lowpass', 1500, 180, .9, 1, { dl: .3, a: .1, q: 3, stay: .2, flut: [9, .6] }); for (let i = 0; i < 4; i++) p.tone('sine', 150 + i * 30, 420 + i * 60, .09, .9, { dl: 1.05 + i * .09 }); p.room('box', .3); }, .074); },
      hiss({ take }) { take('water_hiss', .6, p => p.noise('highpass', 3200, 5200, .5, 1, { a: .02, grain: 5000 }), .23, { rv: .3 }); },
      hit({ take }) { take('water_hit', .1, p => p.noise('bandpass', 1700, 900, .07, 1, { q: 1 }), .16); },
    },
    limits: { lim: [.12, 3], loud: .31, extra: 7.3 },
    duel: 2, puff: { c: '#e6fbff', d: '#35b8f5', v: 24, n: 2, s: .2, g: 14, life: .5, star: 0 },
  },

  // surprise. Take most of it and you have to dance
  confetti: {
    cd: .88, clip: 3, rel: 1.6, kick: 21, shake: .38, punch: .75, range: 11, hit: 62, push: 20,
    fire(p, o, d, seed, mine) {
      const f = k.rng(seed), dir = k.V(), s = .088 * (mine ? k.tight(p) : 1), at = k.muzzle(p, k.V());
      for (let i = 0; i < 9; i++) { k.scatter(d, s, f, dir); k.bullet(p, o, dir, { dmg: 6.2, head: 1.1, far: [6, .075], max: 26, mine, c: SWEET[i % 6], w: 1 }); }
      if (mine) { k.spill(p, 'confetti', d.clone().setY(max(d.y, 0) + .3).normalize(), 18); k.kickBack(p, d, p.ground ? 9 : 13); }
      for (let i = 0; i < 18; i++) k.cube(at, { v: d.clone().multiplyScalar(k.rr(5, 20)).add(any(3.5, 3)), s: k.rr(.08, .17), c: SWEET[i % 6], life: k.rr(.8, 1.5), g: 7, drag: 2.2, b: .2 });
      for (let i = 0; i < 5; i++) k.puff(at, { v: d.clone().multiplyScalar(k.rr(3, 9)).add(any(2, 2)), drag: 4, s: k.rr(.25, .45), c: '#fff', c2: SWEET[i], life: .35 });
      refill(p, mine, 'confetti_wrap');
    },
    onHit(p, d, by) { if (d.dmg >= 40) k.status(p, 'dance', .9, by); },
    look: {
      s: .34, p: [.46, -.46, -.86], m: [.12, 1.25], fl: 2.4,
      // lid off, fill up, lid on
      load(t, v) { const b = bump(t, 0, .9); v.o.rx -= .75 * b; v.o.y -= .04 * b; v.lh.y += (.3 - .22 * bump(t, .5, .75)) * b; v.lh.z += .22 * b; v.o.y -= .09 * bump(t, .55, .7); v.o.rz += .1 * sin(t * 48) * bump(t, .25, .6); },
      // rattle it, what is inside
      inspect(v, q, e) { v.o.x -= .18 * e; v.o.y += .14 * e; v.o.ry += .85 * e; const r = bump(q, .3, .6); v.o.y += .05 * sin(q * 90) * r * e; v.o.rz += .18 * sin(q * 70) * r * e; v.lh.y += .05 * e; },
    },
    hold: { p: [-.34, .96, .24], s: .74, k: 2.1 },
    move(b, m) {
      const u = m.inspect ? abs(sin(m.inspect * 14)) : ramp(m.act, 0, .07) * (1 - ramp(m.act, .28, .6));
      along(b.tongue, 'z', u + .15 * u * sin(m.t * 60), .42); b.tongue.visible = u > .04;
      const c = max(.001, 1 - u); b.curl.scale.set(1, c, c); b.curl.position.set(0, .13 * (1 - c), .47 * (1 - c));
    },
    // a cardboard tube goes off, and the blower unrolls: a goose at a birthday
    sound({ take, dip }) {
      take('confetti', 1, p => {
        p.crack(1, 3000); p.blast(3600, .16, 1, { dirt: 5 }); p.drop(56, 1, .2, { dirt: 5 }); p.struck('log', 230, .7); p.room('tube', .5);
        for (const [t, d, k] of [[.1, .12, .9], [.28, .3, 1]]) p.say('ena', [350 * k, 590 * k, 610 * k, 580 * k, 360 * k], d, 1.3, { dl: t, rough: .35, breath: .25, size: 1.15 });
        p.noise('highpass', 5200, 4200, .4, .4, { dl: .15, a: .1, grain: 120 });
      }, 1);
      dip(.4, .3);
    },
    sounds: {
      wrap({ take }) { take('confetti_wrap', 1.3, p => { for (let i = 0; i < 6; i++) p.noise('highpass', p.rr(2600, 4600), 3000, .1, .9, { dl: i * .12, a: .02, grain: 3500 }); p.struck('log', 260, 1, { dl: .88 }); p.say('e', [520, 700], .1, .6, { dl: .98, size: 1.3 }); }, .092); },
      hit({ take }) { take('confetti_hit', .2, p => p.noise('highpass', 3600, 3000, .14, 1, { grain: 1200 }), .68); },
    },
    limits: { reach: 18, extra: 1.7, loud: .39 },
    duel: 2, puff: { c: '#ffcb1f', d: '#ee2f78', v: 17, n: 7, s: .2, g: 7, life: .7, wide: 5 },
  },

  // hold to throw a few, they stick to anything. Let go and they all ring
  sticky: {
    cd: .42, clip: 4, rel: 1.5, kick: 6, shake: .05, punch: .1, range: 24, speed: 25, hit: 42, boom: 2.9, stand: 'disco',
    fire(p, o, d, seed, mine) { k.toss('sticky', p, o, d, seed, mine); refill(p, mine, 'sticky_wind'); },
    shots: {
      sticky: {
        look: ['sticky.bomb', 'ball8', .72], cap: 16, push: 1, size: .42,
        start(s) { s.v.copy(s.d).multiplyScalar(25); s.v.y += 3.5; s.life = 7; s.r = .26; s.fuse = 2.5; s.on = s.car = null; s.ring = 0; },
        step(s, dt) {
          if (!s.state) {
            s.v.y -= 20 * k.G.grav * dt;
            const h = k.sweep(s, dt), a = s.v.clone().setY(0);
            k.face(s, a.lengthSq() > 1 ? a : s.d); s.g.rotateX(s.t * 11);
            if (h?.pl || h?.veh) {
              const q = s.on = h.pl || h.veh, n = s.p.clone().sub(k.V(q.p.x, s.p.y, q.p.z)); s.car = h.veh;
              if (n.lengthSq() < .01) n.copy(s.v).negate().setY(0);
              s.at = s.p.clone().sub(q.p); if (h.pl) { n.normalize(); s.at.copy(n).multiplyScalar(.62 * q.scale).setY(k.clamp(s.p.y - q.p.y, .7 * q.scale, 2.5 * q.scale)); }
              s.yaw = q.yaw || 0; glued(s, n);
            } else if (h?.wall) { s.p.addScaledVector(h.wall.n, -.06); glued(s, h.wall.n.clone()); }
            else if (s.t > s.life) k.drop(s);
            return;
          }
          const q = s.on, left = q && (s.car ? q.dead || q.hp <= 0 : !q.alive || k.G.target(q.id) !== q);
          if (left) { s.on = null; s.fuse = min(s.fuse, .25); }
          else if (q) {
            const y = (q.yaw || 0) - s.yaw, up = k.V(0, 1, 0);
            s.p.copy(s.at).applyAxisAngle(up, y).add(q.p); k.face(s, s.nn.clone().applyAxisAngle(up, y));
          }
          s.fuse -= dt;
          // mine wait for the trigger, or for a newer one when there are too many
          if (s.mine && !s.ring) {
            const o = k.owner(s), more = k.live.filter(x => x.type == 'sticky' && x.by === s.by && x.t < s.t).length;
            if (!o?.alive || k.state(o).want < k.G.time - .02 || s.fuse <= 0 || more > 3) s.ring = .42;
          }
          if (!s.mine && s.t - s.t0 > 2) s.ring ||= 9; // the owner may hold it long: a slow tick until then
          if ((s.tick -= dt) < 0) { s.tick = s.ring ? .17 : .4; k.sound(s.ring ? 'sticky_ring' : 'sticky_tick', s.p); if (s.ring) k.G.fx?.ring?.(s.p, 1.5, .2, '#ffcb1f', 0); }
          if (s.ring) { s.g.rotateZ(sin(s.t * 75) * .22); s.g.scale.setScalar(1 + .14 * abs(sin(s.t * 38))); if ((s.ring -= dt) <= 0) return k.boom(s, 2.9, 42, { direct: s.car ? null : s.on?.id, knock: .8 }); }
          if (!s.mine && s.t - s.t0 > 4) k.drop(s);
        },
        // shoot one and it goes off
        shot(s) { k.boom(s, 2.9, 42, { knock: .8 }); },
      },
    },
    bang(p, d) {
      k.G.fx?.explode?.(p, d.r, { c: '#ffc0e2', c2: '#a8387c' }); k.sound('sticky_crash', p);
      bits(p, 8, ['#ffc21a', '#c3cbe0', '#ff4b3a'], 8, .13); k.burst(k.puff, p, 5, 6, 6, () => ({ s: k.rr(.14, .26), c: '#ff9ad2', c2: '#d8408a', g: 16, life: .6 }));
    },
    look: {
      s: .36, p: [.4, -.36, -1], m: [0, .6], fl: 0, held: 1, turn: 2.72,
      inspect(v, q, e) { v.o.x -= .16 * e; v.o.y += .12 * e; v.o.ry += .5 * sin(q * 8) * e; const r = bump(q, .35, .7); v.o.rz += .22 * sin(q * 110) * r * e; v.o.y += .02 * sin(q * 130) * r * e; },
      pose(v) { v.o.rz += .03 * sin(v.t * PI * 2) ** 15; },
    },
    hold: { toss: 1, p: [-.3, .98, .34], s: .7 },
    move(b, m) {
      b.q = (b.q || 0) + m.dt * (m.inspect ? 9 : m.act < 1 ? 14 : .5); hinge(b.hands, 'z', -b.q, 0, .05);
      hinge(b.hammer, 'z', m.inspect > .35 && m.inspect < .7 ? .3 * sin(m.t * 80) : 0, 0, .46);
    },
    // thrown ticking, with one small ring when it leaves the hand
    sound({ take }) {
      take('sticky', .6, p => { p.air(1100, .2, .8, { at: .4 }); for (let i = 0; i < 6; i++) p.struck(i % 2 ? 'steel' : 'plastic', i % 2 ? 1500 : 1150, .9, { dl: .03 + i * .065, d: .1, hard: 2 }); p.struck('brass', 2700, .8, { dl: .1, d: .35 }); p.struck('brass', 3050, .6, { dl: .16, d: .35 }); p.drop(95, .6, .08); });
    },
    sounds: {
      glue({ take }) { take('sticky_glue', .3, p => { p.noise('lowpass', 900, 200, .14, 1, { q: 7 }); p.struck('flesh', 150, .9); p.tone('sine', 140, 330, .09, .5, { dl: .09 }); }, .4); },
      tick({ take }) { take('sticky_tick', .1, p => p.struck('steel', 1700, 1, { d: .07, hard: 2 }), .19, { takes: 2 }); },
      ring({ take }) { take('sticky_ring', .3, p => { for (let i = 0; i < 5; i++) p.struck('brass', i % 2 ? 2093 : 1661, .8, { dl: i * .034, d: .3, hard: 2 }); }, .11); },
      // the bell, the spring and every little wheel
      crash({ take }) { take('sticky_crash', 1.2, p => { p.struck('brass', 1661, .9, { d: .5 }); p.struck('tin', 420, 1, { d: 1.5 }); p.spring(330, .4, .5, { dl: .06 }); p.drops('brass', 2900, 8, .6, { dl: .12, d: .2 }); }, .2); },
      wind({ take }) { take('sticky_wind', 1, p => { for (let i = 0; i < 12; i++) p.struck('steel', 900 + i % 4 * 120, .8, { dl: i * .045 + (i > 3) * .12 + (i > 7) * .12, d: .05, hard: 2 }); }, .13); },
      hit({ take }) { take('sticky_hit', .3, p => p.struck('brass', 1900, 1, { d: .25 }), .11); },
    },
    limits: { extra: 2.4, loud: .29, feel: 'blunt' },
    duel: 1, bot: { arc: [20, 3.5], min: 3.5 }, puff: { c: '#ff9ad2', d: '#ffc21a', v: 14, n: 4, s: .2, g: 10, life: .5, star: 0 },
  },

  // the longer you pull, the faster and harder it flies. Goes straight to the heart
  bow: {
    cd: .3, charge: { full: .75, keep: .9 }, clip: 6, rel: 1.4, kick: 12, shake: .14, punch: .45, range: 60, speed: 78, hit: 98, push: 15, zoom: { fov: 2, spread: .1, move: .7 },
    fire(p, o, d, seed, mine, x) {
      const s = k.toss('bow', p, o, d, seed, mine); s.x = pulled(x); s.v.copy(d).multiplyScalar(36 + 54 * s.x);
      if (s.x > .97) { k.sound('bow_chord', p.p, { own: p.id === k.G.me }); k.G.fx?.ring?.(k.muzzle(p, k.V()), 1.3, .25, '#ffe27a', 0); }
      refill(p, mine, 'bow_strum');
    },
    shots: {
      bow: {
        look: ['bow.arrow', 'plunge', .95], cap: 16, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(70); s.x = .6; s.life = 2.4; s.r = .13; },
        step(s, dt) {
          if (s.state) return shiver(s);
          s.v.y -= 11 * k.G.grav * dt;
          const h = k.sweep(s, dt); k.face(s, s.v); s.g.rotateZ(s.t * 12);
          if ((s.tick -= dt) < 0) { s.tick = .03; k.spark(s.g.position, { v: any(1, 1), s: .5 + s.x * .5, line: .5, c: s.n++ % 2 ? '#ff8fb4' : '#ffe27a', life: .3, g: 3 }); }
          if (h?.pl || h?.veh) {
            k.strike(s, h, 6 + 64 * s.x, 5 + 9 * s.x, 1.4); k.sound('bow_heart', s.p, { pitch: .8 + .4 * s.x });
            bits(s.p, 5 + 6 * s.x | 0, ['#ff2f5f', '#ff8fb4', '#fff'], 5, .13); k.G.fx?.ring?.(s.p, 1.8, .25, '#ff5a8f', 0); return k.drop(s);
          }
          if (h?.wall) { k.sound('bow_thock', s.p); k.burst(k.spark, s.p, 4, 5, 5, () => ({ c: '#ffe27a' })); return pin(s, .5); }
          if (s.t > s.life) k.drop(s);
        },
      },
    },
    look: {
      s: .36, p: [.3, -.34, -.74], m: [.04, 1.2], fl: 0, rl: 1.2,
      pose(v) { const c = ease(v.charge), f = bump(v.act, 0, .22); v.o.rz += .5 - .18 * c; v.rh.z += .2 * c - .1 * f; v.rh.y -= .03 * c; v.o.x -= .05 * c; v.o.z -= .05 * c - .12 * f; v.o.rx -= .18 * f; if (v.charge >= 1) { v.o.x += sin(v.t * 67) * .003; v.o.y += sin(v.t * 53) * .003; } },
      // run a hand over the strings
      load(t, v) { const b = bump(t); v.o.rz -= .75 * b; v.o.y += .08 * b; v.o.x -= .1 * b; v.rh.y += .3 * sin(t * PI * 5) * b; v.rh.x -= .05 * b; },
      draw(v, d) { v.o.y -= d * .8; v.o.rz += d * 1.6; },
      inspect(v, q, e) { v.o.x -= .1 * e; v.o.y += .1 * e; v.o.rz -= .45 * e; v.o.ry += (.9 * sin(q * 5)) * e; v.rh.y += .22 * sin(q * 20) * e; },
    },
    hold: { p: [-.18, 1.1, .36], s: .8, k: .8 },
    move(b, m) {
      const c = ease(m.charge), wob = m.act < .8 ? sin(m.act * 70) * exp(-m.act * 7) : 0, q = .1 + .9 * c - .16 * wob;
      along(b.string, 'z', q, .1);
      const on = c ? 1 : m.k >= 0 ? ramp(m.k, .85, 1) : ramp(m.act, .12, .28);
      grow(b.arrow, on, 0, .04, 0); b.arrow.position.z += .12 - .5 * q;
    },
    // a whole harp in one pull: the thick string first, the others ripple up after it
    sound({ take }) {
      take('bow', 1.1, p => { p.pluck(220, .6, 1, { soft: .7, bend: .04 }); [0, 4, 7, 11, 14, 16].forEach((n, i) => p.pluck(494 * p.semi(n), .7, 1, { dl: .08 + i * .06, soft: .6 })); }, 1, { wild: .006 });
    },
    sounds: {
      // wood bends, string by string
      charge({ take }) { take('bow_charge', 1, p => { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => p.pluck(196 * p.semi(n), .3, .6, { dl: i * .1, soft: .6 })); for (let i = 0; i < 6; i++) p.struck('log', 260 + i * 40, .5, { dl: .05 + i * .12, rub: .04, d: .5 }); }, .073, { wild: 0 }); },
      chord({ take }) { take('bow_chord', 1.2, p => [0, 4, 7, 12].forEach((n, i) => p.struck('glass', 1568 * p.semi(n), .7, { dl: i * .02, d: 1.5, hard: .5 })), .098, { rv: .8 }); },
      // bu bum
      heart({ take }) { take('bow_heart', .7, p => { p.drop(56, 1, .11, { dirt: 2, from: 2 }); p.drop(48, .9, .16, { dl: .15, dirt: 2, from: 2 }); p.pluck(660, .4, .5, { dl: .02 }); p.crack(.4, 2000); }, 1.5); },
      thock({ take }) { take('bow_thock', .5, p => { p.struck('wood', 300, 1); p.struck('log', 180, .8); p.pluck(150, .3, .6, { dl: .01, soft: .5, bend: .2 }); }, .4); },
      strum({ take }) { take('bow_strum', 1.6, p => { [0, 2, 4, 7, 9, 12, 14, 16, 19, 21].forEach((n, i) => p.pluck(294 * p.semi(n), .8, .6, { dl: i * .07, soft: .4 })); [0, -5, -8, -12].forEach((n, i) => p.pluck(1175 * p.semi(n), .5, .4, { dl: .8 + i * .05 })); p.room('room', .2); }, .059, { wild: 0, takes: 1 }); },
      hit({ take }) { take('bow_hit', .5, p => p.pluck(784, .4, 1, { soft: .3 }), .11); },
    },
    limits: { reach: 18, extra: 3.8, loud: .22, feel: 'blade' },
    duel: 0, bot: { arc: [11, 0], long: 1 }, puff: { c: '#ffe27a', d: '#ff5a8f', v: 30, n: 2, s: .18, life: .35, cd: .7 },
  },

  // no need to aim well. It jumps to whoever stands next to them
  lightning: {
    cd: .15, clip: 26, rel: 1.5, kick: 2.6, shake: .05, punch: .06, range: 14, reach: 38, hit: 12,
    fire(p, o, d, seed, mine) {
      const at = k.muzzle(p, k.V()), had = [p.id], on = k.V(), wall = k.rayWorld(o, d, 14), end = o.clone().addScaledVector(d, min(wall.t, 9)), reach = wall.t;
      let q = spark(o, 14, had, d), dmg = 12, from = at;
      if (!q) { const a = end.clone().add(any(1.1, 1.1)); zap(at, a, 4, .55, [['#7a5cff', 1.5], ['#e9fbff', 1]]); if (Math.random() < .6) k.burst(k.spark, a, 2, 6, 5, () => ({ c: '#8ff4ff', s: .6 })); }
      for (let n = 0; q && n < 4; n++) {
        k.centre(q, on).add(any(.25, .5));
        const l = from.distanceTo(on);
        zap(from, on, k.clamp(l / 1.7 | 0, 2, n ? 3 : 6), .22 + l * .035, n ? [['#8ff4ff', 1.1]] : [['#7a5cff', 1.6], ['#e9fbff', 1]]);
        k.burst(k.spark, on, 3, 8, 7, i => ({ c: i % 2 ? '#8ff4ff' : '#fff', s: .8, line: 1 })); k.puff(on, { s: .3, c: '#fff', c2: '#8ff4ff', life: .1 });
        if (mine) k.hurt(q, dmg, p.id, 'lightning', on.clone().sub(from).normalize(), { knock: 1.5 });
        if (n) k.sound('lightning_hop', on, { pitch: 1 + n * .2 });
        had.push(q.id); from = k.centre(q, k.V()); dmg = [8, 6, 5][n]; q = spark(from, 7, had);
      }
      if (!mine) return;
      const c = k.hitCar(o, d, reach, p.id); if (c) k.hurtVehicle(c.v, 10, p.id, 'lightning');
      const s = k.rayShots(o, d, reach, p.id); if (s) k.shootDown(s.s, p.id);
      refill(p, mine, 'lightning_rub');
    },
    onHit(p) { k.slow(p, .28); },
    look: {
      s: .35, p: [.46, -.44, -.8], m: [.22, 1.6], fl: .5,
      // rub it on the sleeve
      load(t, v) { const b = bump(t, 0, .9), q = sin(t * PI * 11); v.o.ry += .9 * b; v.o.x -= (.05 + .1 * q) * b; v.o.y += (.06 + .03 * q) * b; v.o.z += .1 * b; v.lh.x -= .2 * b; v.lh.y += .1 * b; v.lh.z -= .25 * b; v.o.rz += .12 * q * b; },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .1 * e; v.o.ry += (1 + .15 * sin(q * 10)) * e; v.o.rx += .15 * sin(q * 6) * e; v.lh.y += .32 * e; v.lh.z += .25 * e; },
      pose(v) { if (v.fire && v.k < 0) { v.o.x += sin(v.t * 97) * .004; v.o.rz += sin(v.t * 73) * .012; } },
    },
    hold: { p: [-.35, .94, .28], s: .72, k: .4 },
    move(b, m) {
      const busy = m.fire && m.k < 0 ? 1 : m.k >= 0 ? .6 * bump(m.k) : m.inspect ? .5 : 0;
      hinge(b.drum, 'x', turning(b, m, 24 * busy, 7), 0, .24, .24);
      b.up = (b.up || 0) + (busy - (b.up || 0)) * min(1, m.dt * 7);
      const s = .55 + .75 * b.up + .1 * sin(m.t * 47) * b.up; b.hair.scale.set(1 + .25 * b.up, s, 1 + .25 * b.up); b.hair.position.set(0, .2 * (1 - s), -.35 * -.25 * b.up);
    },
    // a jumper over the head in the dark: dry snaps in a row
    sound({ take }) {
      take('lightning', .25, p => { p.tone('sawtooth', 95, 120, .13, .55, { fm: [1.41, 2.2, 1], flut: [61, .6] }); for (let i = 0, t = 0; i < 6; i++, t += p.rr(.01, .03)) { p.noise('bandpass', p.rr(2200, 6200), 1800, p.rr(.008, .02), 1.2, { dl: t, q: 1, a: .0004 }); p.tone('square', p.rr(1800, 3600), 300, .018, .4, { dl: t, a: .0005 }); } p.drop(95, .4, .06, { from: 1 }); }, 1, { takes: 6, wild: .08 });
    },
    sounds: {
      hop({ take }) { take('lightning_hop', .15, p => { p.tone('square', 2400, 260, .06, .6, { a: .0006, fm: [1.41, 1] }); p.noise('highpass', 4800, 2600, .03, 1, { a: .0005 }); }, .23); },
      // the balloon is rubbed, it squeaks, it bites
      rub({ take }) { take('lightning_rub', 1.2, p => { for (let i = 0; i < 6; i++) p.struck('rubber', i % 2 ? 620 : 470, 1, { dl: i * .15, rub: .12, d: 1.5, sag: .3 }); for (let i = 0; i < 6; i++) p.tone('sawtooth', i % 2 ? 660 : 430, i % 2 ? 430 : 700, .11, .25, { dl: i * .15, lp: 2600, vib: [41, 50], a: .02 }); p.noise('highpass', 4200, 2600, .14, 1, { dl: 1, grain: 900 }); }, .16); },
      hit({ take }) { take('lightning_hit', .1, p => p.noise('highpass', 4600, 3000, .06, 1, { grain: 2000 }), 1); },
    },
    limits: { loud: .39, lim: [.08, 4], extra: 2.9, feel: 'zap' },
    duel: 2, puff: { c: '#e9fbff', d: '#7a5cff', v: 26, n: 2, s: .16, life: .22, wide: 3 },
  },

  // stay on them: it gets hotter the longer it shines on the same monke
  laser: {
    cd: .06, clip: 75, rel: 1.5, kick: .7, shake: .012, punch: 0, range: 34, hit: 5.6, zoom: { fov: 1.6, spread: 1, move: .7 },
    fire(p, o, d, seed, mine, x) {
      const G = k.G;
      let s = k.live.find(s => s.type == 'laser' && s.by === p.id);
      if (!s) { s = k.add('laser', p.id, mine, k.muzzle(p, k.V()), d, seed); k.sound('laser_click', p.p, { own: p.id === G.me }); }
      s.till = G.time + (mine ? .1 : .24);
      if (!mine) return;
      const w = k.rayWorld(o, d, 36), K = k.state(p), h = k.rayPlayers(o, d, w.t, p.id, .1), car = k.hitCar(o, d, h ? h.t : w.t, p.id), q = car ? null : h?.pl, far = car ? car.t : h ? h.t : w.t;
      if (q) { K.warm = K.hot === q.id && G.time - K.hotT < .35 ? min(1, (K.warm || 0) + .075) : 0; K.hot = q.id; K.hotT = G.time; k.hurt(q, 2.8 + 2.8 * K.warm, p.id, 'laser', d, { knock: .5 }); }
      else if (car) k.hurtVehicle(car.v, 4.5, p.id, 'laser');
      const t = k.rayShots(o, d, far, p.id); if (t) k.shootDown(t.s, p.id);
      else if (!q && !car && w.kind != 'none' && seed % 2) k.wallLook(w, 8, true);
      refill(p, mine, 'laser_cool');
    },
    shots: {
      // the beam itself, follows the aim of whoever holds it
      laser: {
        cap: 8,
        make(g) {
          const { Mesh, MeshBasicMaterial: M, CylinderGeometry, SphereGeometry } = k.THREE, rod = k.shared('beam', () => new CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(PI / 2).translate(0, 0, .5)), dot = k.shared('beamdot', () => new SphereGeometry(1, 12, 9));
          glow ||= [new M({ color: '#ffb01f', transparent: true, opacity: .32, depthWrite: false }), new M({ color: '#ffe45c', transparent: true, opacity: .7, depthWrite: false })];
          for (const m of [glow[0], glow[1], k.basic('#fffdf0')]) g.add(new Mesh(rod, m));
          for (const m of [glow[1], k.basic('#fffdf0')]) g.add(new Mesh(dot, m));
        },
        start(s) { s.till = k.G.time + .2; s.warm = s.since = s.zzt = 0; s.hot = null; },
        step(s, dt) {
          const o = k.owner(s); if (!o?.alive || k.G.time > s.till || o.w != 'laser') return k.drop(s);
          // heating up is heard: a sizzle that climbs
          if (s.warm > .15 && (s.zzt -= dt) < 0) { s.zzt = .16; k.sound('laser_hit', s.end, { pitch: .8 + s.warm, vol: .5 + .4 * s.warm, own: s.by === k.G.me }); }
          if ((s.tick -= dt) < 0 && s.end) { s.tick = .05; k.puff(s.end, { v: k.V(k.rr(-1, 1), k.rr(1, 2.5), k.rr(-1, 1)), s: k.rr(.12, .22), heat: 1.6, life: .2 }); if (s.n++ % 2) k.smoke(s.end, { v: k.V(0, 1.6, 0), s: .2, c: '#fff6e0', c2: '#a89a80', op: .4, life: .6 }); }
        },
        draw(s) {
          const o = k.owner(s); if (!o) return;
          const e = k.eyeOf(o, k.V()), d = k.aimOf(o, k.V()), w = k.rayWorld(e, d, 36).t, h = k.rayPlayers(e, d, w, s.by, .1), c = k.hitCar(e, d, h ? h.t : w, s.by);
          const end = s.end = e.addScaledVector(d, c ? c.t : h ? h.t : w), at = k.muzzle(o, k.V()), go = end.clone().sub(at), l = go.length(), t = k.G.time, q = s.g.children;
          // the longer on one monke the hotter, as the harm in fire: every screen works it out for itself. Wider, and orange to white
          const on = c ? null : h?.pl?.id ?? null;
          if (on !== s.hot) { s.hot = on; s.since = t; }
          s.warm = on === null ? 0 : min(1, (t - s.since) / .8);
          const r = min(1, .3 + s.t * 9) * (1 + .12 * sin(t * 70)) * (1 + .8 * s.warm);
          q[0].material = s.warm > .66 ? glow[1] : glow[0]; q[1].material = s.warm > .66 ? k.basic('#fffdf0') : glow[1];
          s.g.position.copy(at); k.face(s, go);
          q[0].scale.set(.17 * r, .17 * r, l); q[1].scale.set(.095 * r, .095 * r, l); q[2].scale.set(.045 * r, .045 * r, l);
          q[3].position.z = q[4].position.z = l; q[3].scale.setScalar(.3 * r * (1 + .2 * sin(t * 43))); q[4].scale.setScalar(.15 * r);
        },
      },
    },
    look: {
      s: .34, p: [.47, -.42, -.82], m: [.2, 1.5], fl: 0,
      // too hot: blow on the bulb, click, click, back on
      load(t, v) { const b = bump(t, 0, .9); v.o.ry += 1.1 * b; v.o.rx -= .3 * b; v.o.x -= .1 * b; v.o.z -= .05 * b; v.o.y += .02 * b + .012 * sin(t * 60) * bump(t, .2, .6); v.lh.x += .05 * b; v.lh.y -= .3 * bump(t, .1, .6); v.o.y -= .05 * (bump(t, .66, .74) + bump(t, .8, .88)); },
      // follow the moth
      inspect(v, q, e) { v.o.x -= .18 * e; v.o.y += (.1 + .05 * sin(q * 13)) * e; v.o.ry += (.9 + .35 * sin(q * 9)) * e; v.o.rx -= (.1 + .2 * sin(q * 15)) * e; v.lh.y -= .5 * e; },
      pose(v) { if (v.fire && v.k < 0) { v.o.x += sin(v.t * 61) * .0025; v.o.z += .03; } },
    },
    hold: { p: [-.34, .97, .28], s: .7, k: .1 },
    move(b, m) {
      const on = m.fire && m.k < 0, i = m.inspect;
      b.g = (b.g || 0) + ((on ? 1 : 0) - (b.g || 0)) * min(1, m.dt * 10);
      grow(b.bulb, m.k >= 0 ? .72 + .28 * ramp(m.k, .75, .9) : .9 + .16 * b.g + .05 * b.g * sin(m.t * 60), 0, .2, 1.3);
      hinge(b.chain, 'z', .2 * sin(m.t * 3.1) + .25 * sin(m.t * 17) * b.g + (m.k >= 0 ? .5 * sin(m.k * 40) * bump(m.k, .6, 1) : 0), .2, -.02); if (m.k >= 0) b.chain.position.y -= .1 * (bump(m.k, .66, .74) + bump(m.k, .8, .88));
      // the moth cannot help itself
      const f = max(b.g, i ? 1 : 0), a = m.t * 7; b.moth.scale.x = .62 + .38 * abs(sin(m.t * (f > .3 ? 38 : 4)));
      b.moth.position.set(f * .3 * sin(a), f * (.16 + .1 * sin(a * 1.7)), f * (.25 + .28 * cos(a)));
    },
    // one thick beam of light: a hum you feel, and a wet finger on a glass on top
    sound({ take }) {
      take('laser', .3, p => { for (const [h, v] of [[1, .6], [1.498, .35], [2.01, .3]]) p.tone('sawtooth', 110 * h, 110 * h, .24, v, { lp: 1300, a: .05, stay: .5 }); p.tone('sine', 1320, 1320, .24, .55, { a: .05, stay: .5, flut: [14, .5] }); p.tone('sine', 1988, 1988, .24, .3, { a: .05, stay: .5, flut: [21, .6] }); p.noise('bandpass', 5200, 5200, .22, .3, { a: .05, q: 2, grain: 700 }); }, .75, { takes: 2, wild: .004 });
    },
    sounds: {
      click({ take }) { take('laser_click', .4, p => { p.part('click', 1, { size: 1.2 }); p.part('clack', .8, { dl: .05 }); p.tone('sine', 330, 1320, .2, .7, { dl: .05, a: .02, stay: .4 }); p.drop(90, .5, .1, { dl: .05 }); }, .11); },
      // it ticks as it cools, then a new bulb
      cool({ take }) { take('laser_cool', 1.4, p => { p.noise('highpass', 3000, 6000, .6, .6, { a: .03 }); p.tone('sine', 1320, 110, .5, .5); for (const t of [.35, .5, .72]) p.struck('tin', 1500, .5, { dl: t, d: .3 }); p.struck('glass', 1500, .6, { rub: .2, d: .1, dl: .8 }); p.part('clack', 1, { dl: 1.1 }); }, .1); },
      hit({ take }) { take('laser_hit', .12, p => p.noise('highpass', 4200, 5600, .09, 1, { grain: 2500 }), .61); },
    },
    limits: { lim: [.13, 3], loud: .28, extra: 8.5, feel: 'zap' },
    duel: 0, bot: { long: 1 }, puff: { c: '#fffbe0', d: '#ffb01f', v: 40, n: 2, s: .13, life: .22, star: 0 },
  },

  // a full head of steam goes through everybody in the line
  railgun: {
    cd: .45, charge: { full: 1, keep: .7 }, clip: 3, rel: 1.9, kick: 25, shake: .45, punch: 1, range: 80, hit: 119, push: 20, zoom: { fov: 2.6, spread: .2, move: .55 }, stand: 'sniper',
    fire(p, o, d, seed, mine, x) {
      x = pulled(x);
      const end = k.bullet(p, o, d, { dmg: 10 + 75 * x, head: 1.4, pierce: true, max: 120, mine }).clone(), at = k.muzzle(p, k.V()), go = end.clone().sub(at), l = go.length(), side = k.V(d.z, 0, -d.x).normalize().multiplyScalar(.13);
      if (mine) { k.spill(p, 'railgun', d.clone().setY(max(d.y, 0) + .15).normalize(), 18); k.kickBack(p, d, (p.ground ? 6 : 11) * x); }
      // two rails and some sleepers, drawn by steam
      go.divideScalar(l || 1);
      for (const s of [1, -1]) k.G.fx?.tracer?.(at.clone().addScaledVector(side, s), end.clone().addScaledVector(side, s), s > 0 ? '#ffb01f' : '#fff3c0', 1 + x * .5);
      const n = min(14, 3 + l / 3 | 0);
      for (let i = 0; i < n; i++) k.smoke(at.clone().addScaledVector(go, l * (i + .5) / n), { v: k.V(k.rr(-.4, .4), k.rr(.6, 1.6), k.rr(-.4, .4)), s: k.rr(.22, .4) * (.6 + .4 * x), grow: .3, c: '#fff', c2: '#b9b0cc', op: .5, life: k.rr(.6, 1.1) });
      k.burst(k.smoke, at, 7, 3, 2, () => ({ s: k.rr(.25, .45), c: '#fff', c2: '#b9b0cc', op: .6, life: .7 })); k.burst(k.spark, end, 9, 12, 10, () => ({ s: 1.2, line: 1.1 })); k.puff(end, { s: .7, heat: 1.8, life: .2 });
      const s = k.toss('railgun', p, o, d, seed, mine); s.life = min(.6, l / 170); s.end = end;
      refill(p, mine, 'railgun_coal');
    },
    shots: {
      // only for the eyes, the harm is done
      railgun: {
        look: ['railgun.train', 'fist', .8], cap: 8,
        start(s) { s.v.copy(s.d).multiplyScalar(170); s.life = .3; },
        step(s, dt) {
          s.p.addScaledVector(s.v, dt); k.face(s, s.d);
          if (s.t > s.life) { if (s.end) k.sound('railgun_crash', s.end); k.drop(s); }
        },
      },
    },
    look: {
      s: .31, p: [.45, -.42, -.94], m: [.2, 2.05], fl: 2,
      pose(v) { const c = v.charge, r = bump(v.act, 0, .5); if (c) { v.o.z += .07 * c; v.o.x += sin(v.t * 47) * .006 * c; v.o.y += abs(sin(v.t * (8 + 26 * c))) * .012 * c; v.o.rz += sin(v.t * 39) * .012 * c; } v.o.rx -= .32 * r; v.o.y += .05 * r; },
      // shovel, shovel, shovel
      load(t, v) { const b = ease(t / .15) * (1 - ease((t - .85) / .15)), q = t * PI * 7; v.o.rz -= .22 * b; v.o.ry += .25 * b; v.o.x -= .06 * b; v.lh.z += (.55 - .18 * max(0, sin(q))) * b; v.lh.y += (-.1 + .22 * max(0, cos(q))) * b; v.lh.x -= .04 * b; v.o.y -= .015 * max(0, sin(q)) * b; },
      inspect(v, q, e) { v.o.x -= .24 * e; v.o.y += .12 * e; v.o.ry += 1.15 * e; v.o.rx -= (.12 + .05 * sin(q * 20)) * e; v.lh.y -= .5 * e; },
    },
    hold: { p: [-.34, 1, .2], s: .74, k: 2.2 },
    move(b, m) {
      const c = m.charge, a = m.act, out = a < .12, back = m.k >= 0 ? ramp(m.k, .8, 1) : ramp(a, .2, .42);
      b.train.visible = c > 0 || out || back > .02;
      grow(b.train, c || out ? 1 : max(.01, back), 0, .1, -.3);
      b.train.position.z += c ? -.06 * c + .025 * sin(m.t * 90) * c : out ? a * 17 : .2 * (1 - back);
      if (m.inspect) b.train.position.z += .55 * (1 - cos(m.inspect * PI * 2));
      // the signal says when it may go
      b.sig = (b.sig ?? -.75) + ((c >= 1 ? .55 : c ? -.5 + .6 * c : -.75) - (b.sig ?? -.75)) * min(1, m.dt * 16);
      hinge(b.signal, 'z', b.sig, -.3, .68);
    },
    // a whole train comes out of it: the boiler goes, the whistle screams past
    sound({ take, dip }) {
      take('railgun', 1.4, p => {
        p.noise('highpass', 4600, 1600, .09, 1, { a: .0006 }); p.drop(40, 1.1, .2, { dirt: 7 }); p.struck('steel', 190, .8, { d: .25 });
        for (const [n, v] of [[1, .42], [1.26, .36], [1.5, .32], [2.52, .15]]) p.tone('triangle', 640 * n, 500 * n, .85, v, { dl: .09, a: .03, stay: .5, sw: .5, vib: [11, 7] });
        for (let i = 0; i < 3; i++) p.noise('bandpass', 1100, 500, .09, .7, { dl: .5 + i * .14, a: .01 });
      }, 1);
      dip(.15, .6);
    },
    sounds: {
      // chuff, chuff, chuff chuff chuff
      charge({ take }) { take('railgun_charge', 1.4, p => { let t = 0; for (let i = 0; i < 9; i++) { p.noise('bandpass', 620 + i * 110, 300 + i * 60, .1, 1, { dl: t, q: .8, a: .01 }); p.drop(62 + i * 4, .6, .08, { dl: t, from: 2 }); p.struck('steel', 420 + i * 20, .25, { dl: t + .05, d: .1 }); t += .19 * .82 ** i + .035; } p.tone('triangle', 110, 440, 1, .25, { a: .2, vib: [19, 9] }); }, .15, { wild: 0 }); },
      crash({ take }) { take('railgun_crash', .9, p => { p.blast(2600, .3, 1); p.drop(40, .9, .3); p.drops('steel', 800, 6, .6, { dl: .05, d: .3 }); p.struck('stone', 300, 1); }, .39, { rv: .4 }); },
      // three shovels of coal, toot toot
      coal({ take }) { take('railgun_coal', 2, p => { for (let i = 0; i < 3; i++) { p.struck('steel', 700, .6, { dl: i * .42, rub: .12, d: .2 }); p.noise('bandpass', 2400, 1300, .13, .8, { dl: i * .42, q: .8, a: .02, grain: 2500 }); p.drops('stone', 700, 5, .9, { dl: i * .42 + .17, gap: .05 }); } for (const [t, d] of [[1.42, .1], [1.57, .24]]) for (const n of [1, 1.26, 1.5]) p.tone('triangle', 740 * n, 700 * n, d, .35, { dl: t, a: .02, stay: .5 }); }, .054); },
      hit({ take }) { take('railgun_hit', .4, p => p.struck('steel', 240, 1, { d: .4 }), .19); },
    },
    limits: { prio: 1.5, reach: 24, extra: 2.5, loud: .59, feel: 'heavy' },
    duel: 0, bot: { long: 1 }, puff: { c: '#ffffff', d: '#b9b0cc', v: 28, n: 7, s: .3, life: .6, cd: 1, wide: 2 },
  },
};
function glued(s, n) {
  s.state = 1; s.t0 = s.t; s.tick = 0; s.v.set(0, 0, 0); s.nn = n.normalize(); k.face(s, n); k.sound('sticky_glue', s.p);
  k.burst(k.puff, s.p, 4, 3, 3, () => ({ s: .14, c: '#ff9ad2', c2: '#d8408a', life: .3 }));
}
function lifted(at) {
  const p = k.V().copy(at); p.y += .2;
  k.sound('crossbow_ting', p); k.sound('crossbow_up', p); k.G.fx?.ring?.(p, 2.4, .3, '#ffcb1f', 1);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; k.spark(k.V(p.x + cos(a) * .9, p.y, p.z + sin(a) * .9), { v: k.V(0, 15, 0), s: 1.2, line: 1.6, c: i % 2 ? '#fff' : '#ffcb1f', life: .25, g: 0 }); }
}
