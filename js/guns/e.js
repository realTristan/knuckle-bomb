// Pack e: blades and saws. What every field means is in README.md
import { kit as k } from './kit.js';
import { bump, ease, ramp, hinge } from './kit.js';
import { bits, fog, pose, mix, inHand, others, land, feel, say, stars, back, streak, sweep, chain, bite, bitten } from './melee.js';
const { sin, cos, PI, min, max, exp } = Math;

// Like k.swing, but f(who, direction, metres) decides what happens to each one in the way
const cut = (p, mine, { dmg, reach, wide, lag, f }) => k.after(p, lag, p => {
  const o = k.eyeOf(p, k.V()), d = k.aimOf(p, k.V()), w = k.rayWorld(o, d, reach), c = k.V();
  if (w.kind != 'none') k.wallLook(w, dmg, mine);
  if (!mine) return;
  for (const q of k.G.targets()) {
    if (!q.alive || q.id === p.id || k.friend(p.id, q)) continue;
    const l = k.centre(q, c).sub(o).length(), near = l - .6 * q.scale;
    if (near > reach || c.dot(d) < l * (near < 1 ? .1 : wide)) continue;
    c.divideScalar(l || 1); if (k.rayWorld(o, c, l).t < l - 1.2) continue;
    k.hitLook(k.V().copy(o).addScaledVector(c, near), true, false); f(q, c, l);
  }
  const car = k.hitCar(o, d, reach + .5, p.id); if (car) k.hurtVehicle(car.v, dmg, p.id, p.w);
});
// quick lines in the direction of a stab
const poke = (p, c, n = 4) => {
  const d = k.aimOf(p, k.V()), at = k.muzzle(p, k.V());
  for (let i = 0; i < n; i++) k.spark(at, { v: k.V(k.rr(-2, 2), k.rr(-2, 2), k.rr(-2, 2)).addScaledVector(d, k.rr(14, 26)), s: 1.1, line: 1.5, c: i % 2 ? '#ffffff' : c, life: .11, g: 0 });
};
// does p stand behind q?
const behind = (p, q) => { const x = q.p.x - p.p.x, z = q.p.z - p.p.z; return (-sin(q.yaw) * x - cos(q.yaw) * z) / (Math.hypot(x, z) || 1) > .45; };
// whose hands these parts are in, and the thing that is out of them right now
const holder = (b, m) => {
  if (m.first) return k.G.me;
  if (k.G.monkes?.get(b.who)?.gun?.parts !== b) { b.who = null; for (const q of k.G.players.values()) if (k.G.monkes?.get(q.id)?.gun?.parts === b) b.who = q.id; }
  return b.who;
};
const away = (type, id) => id && k.live.find(s => s.type == type && s.by === id);
// a charm on a string: sways by itself and is thrown about by every swing
const sway = (o, m, x, y, z, n = 1) => { const w = exp(-m.act * 2.1); hinge(o, 'x', n * (.12 * sin(m.t * 2.3) + .95 * w * sin(m.act * 13)), x, y, z); o.rotation.z = n * (.1 * sin(m.t * 1.7) + .5 * w * sin(m.act * 9 + 1)); };
// thrown things on their way home. True when the hand has them
const home = (s, dt) => {
  const o = k.owner(s), to = k.eyeOf(o, k.V()); to.y -= .4; const l = to.sub(s.p).length();
  if (l < 1.4 + dt * 20) return true;
  s.v.lerp(to.multiplyScalar((30 + s.t * 10) / l), min(1, dt * (7 + s.t * 6)));
};
// while it is out the hand waits for it, however long that takes. Another weapon may be used meanwhile
const wait = (s, o) => { if (s.mine && o.w == s.type) { const q = k.state(o); q.cool = max(q.cool, .1); } };
const caught = s => s.got && k.owner(s);

// ---------- moves: [seconds, x, y, z, rx, ry, rz]. The edge looks down, so rz 1.5 cuts to the left and -1.5 to the right
const FLY = [0, .02, 0, -.35, .18, .25];
const STAB = chain([
  { rows: [[0, ...FLY], [.03, .06, .02, .14, -.2, -.1, .5], [.075, -.24, .1, -.4, -.06, .06, .9], [.12, -.24, .1, -.36, -.06, .1, .9], [.3, ...FLY]], dmg: 13 },
  { rows: [[0, ...FLY], [.03, .1, -.08, .12, -.5, -.3, -.4], [.075, -.2, .16, -.38, -.35, .2, -1.1], [.12, -.22, .18, -.34, -.45, .25, -1.2], [.3, ...FLY]], dmg: 13 },
  // around the back of the hand and in
  { rows: [[0, ...FLY], [.05, .12, .14, .2, -1.1, -.5, 2], [.1, -.3, .08, -.5, .02, .1, 3.6], [.17, -.3, .08, -.46, .02, .12, 3.5], [.42, .0, .02, 0, -.35, .18, .25 + PI * 2]], dmg: 21 }], .6);
const SLASH = [[0, 0, 0, 0, 0, 0, 0], [.035, .12, .1, .1, -.45, -.75, .1], [.085, -.34, 0, -.34, .25, .6, .9], [.15, -.42, -.05, -.22, .45, 1, 1.2], [.34, 0, 0, 0, 0, 0, 0]];
const KEN = [0, .02, 0, -.72, .15, .3];
const CUTS = chain([
  { rows: [[0, ...KEN], [.07, .12, .24, .1, -1.3, -.6, .5], [.1, -.1, .24, -.3, -.5, .15, .8], [.14, -.36, .12, -.34, .05, .8, 1.1], [.24, -.46, .02, -.2, .3, 1.15, 1.2], [.5, ...KEN]], lag: .1, tilt: -.6, dir: 1, dmg: 30 },
  { rows: [[0, ...KEN], [.06, -.46, .02, 0, .2, 1.1, -1.5], [.1, -.2, .14, -.34, -.15, .4, -1.7], [.14, .06, .24, -.34, -.45, -.4, -1.9], [.24, .18, .28, -.16, -.75, -.85, -2.1], [.5, ...KEN]], lag: .1, tilt: -.55, dir: -1, dmg: 30 },
  // all the way around: gone on the left, back again on the right
  { rows: [[0, ...KEN], [.07, .3, .05, .14, 0, -1, 1.4], [.14, -.9, -.05, -.1, .1, 1.7, 1.5], [.15, -1, -1, 0, .1, 1.7, 1.5], [.165, 1.1, -1, 0, .1, -1.6, 1.5], [.18, .5, .1, -.1, -.1, -1.1, 1.5], [.23, .0, .16, -.45, -.1, 0, 1.5], [.28, -.4, .14, -.4, -.05, .95, 1.5], [.42, -.5, .08, -.28, 0, 1.25, 1.5], [.72, ...KEN]],
    far: [[0, ...KEN], [.07, .3, .05, .1, 0, -1, 1.4], [.16, -.5, .05, -.2, .05, 1.8, 1.5], [.28, .1, .05, .1, .05, 5.2, 1.5], [.36, -.4, .05, -.3, .05, 7.4, 1.5], [.5, -.45, .05, -.25, .05, 7.7, 1.5], [.74, 0, .02, 0, -.72, .15 + PI * 2, .3]], lag: .22, tilt: 0, dir: 1, dmg: 44 }], 1);
const CHEF = [0, .02, 0, -.65, .1, .12], WOUND = [.0, .24, .06, -1.95, -.25, .25];
const CHOP = [[0, ...WOUND], [.03, .02, .3, .1, -1.8, -.05, .1], [.06, -.12, .28, -.25, -.7, .1, 0], [.09, -.18, .16, -.34, .1, .16, 0], [.16, -.18, .11, -.32, .22, .16, .04], [.2, -.18, .15, -.3, .1, .16, .03], [.4, ...CHEF]];
const CAST = [[0, ...WOUND], [.07, -.16, .02, -.42, .5, .12, 0], [.2, -.2, -.14, -.25, .9, .2, 0], [.5, 0, -.02, 0, -.2, .1, .1]];
const SAWS = chain([
  { rows: [[0, .02, .02, .02, -.3, .1, .2], [.04, .1, .05, .2, -.2, -.35, .9], [.1, -.2, .06, -.42, -.05, .5, 1.25], [.17, -.26, .04, -.3, 0, .75, 1.3], [.5, .02, .02, .02, -.3, .1, .2]], dir: 1 },
  { rows: [[0, -.26, .04, -.3, 0, .75, 1.3], [.04, -.3, .03, -.1, 0, .8, 1], [.1, .08, .08, -.36, -.1, -.45, -1.1], [.17, .14, .08, -.2, -.1, -.7, -1.2], [.42, .02, .02, .02, -.3, .1, .2]], dir: -1 }], .7);
const MOW = [-.02, .04, .06, -.5, .05, -1.25];
// out wide, around the far side, and a tug home
const REAP = [[0, ...MOW], [.16, .18, .18, .2, -.25, -.75, -1.1], [.21, .2, .18, .18, -.2, -.8, -1.2], [.29, .02, .05, -.5, .1, -.05, -1.5], [.36, -.3, 0, -.4, .12, .75, -1.6], [.5, -.2, -.1, .3, -.15, .5, -1.3], [.6, -.16, -.08, .26, -.2, .45, -1.1], [.92, ...MOW]];
const afar = C => others((o, fresh, was) => { if (fresh) o.n = was < 1 ? ((o.n || 0) + 1) % C.moves.length : 0; const m = C.moves[o.n || 0]; return m.far || m.rows; });

// ---------- the butterfly knife. [seconds, blade, other handle]: 0 0 is open, -PI PI is closed
const OPEN = [[0, -PI, PI], [.13, .3, 2.6], [.22, 0, -.15], [.3, -.3, .5], [.42, -PI, 2.9], [.5, -PI * 1.55, 1.1], [.6, -PI * 2 + .2, -.2], [.68, -PI * 2, 0]], SNAPS = [.2, .4, .62];
const TRICKS = [[0, 0, 0], [.07, -2.9, 2.9], [.14, .2, 2.4], [.19, 0, 0], [.27, -PI, -.5], [.34, -PI * 2 - .2, -2.8], [.4, -PI * 2, -PI * 2], [.47, -PI * 3, -PI], [.53, -PI * 1.95, -PI * 1.4], [.58, -PI * 2, -PI * 2], [.66, -PI * 3, -PI * 2.9], [.74, -PI * 4, -PI * 3.2], [.8, -PI * 5, -PI * 3], [.88, -PI * 6 + .2, -PI * 3.9], [.94, -PI * 6, -PI * 4], [1, -PI * 6, -PI * 4]];
const TWIDDLE = [[0, 0, 0], [.72, 0, 0], [.78, -.5, 2.2], [.84, .1, 2.6], [.89, 0, -.1], [.92, 0, .35], [.95, 0, 0], [1, 0, 0]];
function flip(b, a, c) {
  // the blade turns on the pin of the handle in the hand, the other handle on its own pin in the blade
  const y = .07, z = .28, w = -2 * y; hinge(b.blade, 'x', a, 0, y, z);
  b.bite.rotation.set(a + c, 0, 0); b.bite.position.set(0, y + w * cos(a), z + w * sin(a)).sub(k.V(0, -y, z).applyEuler(b.bite.rotation));
}
const clack = (m, v) => { if (m.first) k.sound('butterfly_clack', null, { own: 1, vol: v }); };

// ---------- the musical saw: where its four keys meet
const KEYS = [.12, .58, 1.04, 1.5];
function bend(b, f) {
  let y = 0, x = 0, z = KEYS[0];
  ['a', 'b', 'c', 'd'].forEach((n, i) => {
    y += f(i); const o = b[n]; o.rotation.set(0, y, 0); o.position.set(x - sin(y) * KEYS[i], 0, z - cos(y) * KEYS[i]);
    x += sin(y) * .46; z += cos(y) * .46;
  });
}
const PITCH = PI * .19 / 4;          // from tooth to tooth on the chain
const QUICK = ['#ff7a10', '#ffffff', '#6f8cff'], LEMON = ['#ffd21f', '#ffffff', '#fff6b0'], HAY = ['#f0c658', '#ff8a1e', '#b9a2ff'], TONES = ['#ee2f78', '#ffb31f', '#35c46a', '#2f8bf0'];
let hurled = false, purr = 0;

export default {
  // three stabs in a row. Whoever shows their back to it is in trouble
  butterfly: {
    cd: .2, kick: 2, shake: 0, punch: 0, range: 3.4, reach: 12, hit: 50, melee: 1, fast: 1, stand: 'glove',
    fire(p, o, d, s, mine) {
      const m = STAB.step(p), last = m.dmg > 13; poke(p, '#ff9a2e', last ? 6 : 3);
      cut(p, mine, { dmg: m.dmg, reach: 3.2, wide: .6, lag: .06, f(q, c) {
        const b = behind(p, q); c.y = max(c.y, 0) + (last || b ? .35 : .1);
        k.hurt(q, b ? 50 : m.dmg, p.id, 'butterfly', c.normalize(), { knock: b ? 12 : last ? 13 : 2 });
        if (b) k.state(p).cool = .5;
      } });
      land(p, .06, 3.2, .6, (at, who) => {
        const b = who && behind(p, who);
        say(p, b ? 'butterfly_back' : who ? 'butterfly_flesh' : 'butterfly_wall', at, { pitch: last ? .85 : 1 }); feel(p, who, b ? .5 : last ? .22 : .1); bite(p, b ? .1 : .035);
        stars(at, b ? 16 : last ? 8 : 4, QUICK, b ? 14 : 8); k.puff(at, { s: last ? .32 : .2, c2: '#ff7a10', life: .12 });
        if (b) { k.G.fx?.ring?.(at, 2.6, .3, '#ff7a10', 0); k.G.fx?.ring?.(at, 1.6, .2, '#ffffff', 0); }
        if (b && p.id === k.G.me) k.G.fx?.pop?.('Backstab', at, 30, '#ff7a10', true);
        // the scales come off its wings
        bits(at, b ? 9 : 2, ['#ff7a10', '#ffb31f', '#1c1230'], .07, 4, 5);
      });
    },
    look: {
      s: .38, p: [.44, -.4, -.8], m: [0, 1.7], fl: 0, one: 1,
      pose(v) { bitten(v); if (!v.inspect) STAB.pose(v); else inHand(v, FLY); },
      draw(v, d) { v.o.y -= d * .3; v.o.rx -= d * .9; },
      inspect(v, q, e) {
        const up = bump(q, .6, .78);
        v.o.x -= .2 * e; v.o.y += .06 * e + .3 * up; v.o.rx -= .25 * e + .18 * sin(q * 40) * e; v.o.ry += (.75 + .35 * sin(q * 12)) * e; v.o.rz += .5 * sin(q * 17) * e;
        // it leaves the hand for a moment
        v.rh.y -= .3 * up;
      },
    },
    hold: { p: [-.34, 1, .36], s: .8, k: .2, one: 1, act: STAB.act },
    move(b, m) {
      b.t0 ??= m.t; const t = m.t - b.t0, i = m.inspect || 0;
      let q, now = 0;
      if (i) { q = pose(TRICKS, i); now = 10 + [.12, .19, .33, .4, .46, .57, .65, .73, .8, .88, .94].filter(x => x < i).length; }
      else if (t < .7 && m.act > t) { q = pose(OPEN, t); now = 1 + SNAPS.filter(x => x < t).length; }
      else if (m.act > 1.6 && !m.fire) { const u = m.t % 3.1 / 3.1; q = pose(TWIDDLE, u); now = 30 + [.78, .9].filter(x => x < u).length; }
      // one flip more on the last stab of a row
      else q = [0, -PI * 2 * ramp(m.act, .12, .3)];
      if (now > (b.n ?? 99)) clack(m, now < 20 ? .7 : .25);
      b.n = now; flip(b, q[0], q[1]);
    },
    sound({ take, streak }) {
      const n = streak(.6) % 3;
      take('butterfly', .24, p => { p.struck('steel', 2100, .7, { d: .07, hard: 2 }); p.struck('plastic', 1250, .5, { dl: .03 }); p.air(3600, .13, 1, { dl: .02, at: .75, edge: .9 }); p.struck('steel', 3300, .35, { dl: .1, d: .1 }); }, .8, { rate: [1, 1.14, .84][n], takes: 4 });
    },
    sounds: {
      clack({ take }) { take('butterfly clack', .16, p => { p.struck('steel', 1750, 1, { d: .07, hard: 2 }); p.struck('plastic', 760, .8); p.struck('steel', 2700, .4, { dl: .028, d: .08 }); }, .5, { takes: 5, wild: .08 }); },
      // a cork
      flesh({ take }) { take('butterfly flesh', .25, p => { p.crack(.8, 4200); p.tone('sine', 420, 1500, .1, 1, { stay: .4 }); p.struck('flesh', 210, .8); for (const t of [.09, .13, .17]) p.struck('plastic', 1500, .45, { dl: t }); }, 1.1, { takes: 4 }, .75); },
      wall({ take }) { take('butterfly wall', .5, p => { p.struck('glass', 2100, 1, { d: 1.2, hard: 2 }); p.struck('glass', 2800, .7, { dl: .05, d: 1 }); p.noise('highpass', 5200, 3500, .07, .5, { grain: 2500 }); }, .45); },
      // that was not fair at all
      back({ take, dip }) { take('butterfly back', .8, p => { p.air(4200, .12, .7, { at: .9, edge: 1 }); p.struck('steel', 980, .8, { dl: .1, d: .5, hard: 2 }); p.drop(66, 1, .25, { dl: .1 }); p.say('oau', [520, 980, 300], .3, .7, { dl: .15, size: 1.3 }); p.room('box', .25); }, .65); dip(.45, .3); },
    },
    limits: { loud: .54, lim: [.06, 5], extra: 1, feel: 'blade' },
    duel: 2, puff: { c: '#ff7a10', d: '#6f8cff', v: 15, n: 4, s: .16, life: .25, wide: 4, cd: .2 },
  },

  // left, right, left. Elbows off the table
  knives: {
    cd: .17, kick: 1.5, shake: 0, punch: 0, range: 3.5, reach: 12, hit: 19, melee: 1, stand: 'glove',
    fire(p, o, d, s, mine) {
      const q = k.state(p), t = k.G.time, n = q.dine = t >= q.dineT && t - q.dineT < .5 ? (q.dine + 1) % 3 : 0, left = !!p.side, last = n == 2; q.dineT = t;
      k.add('knives_arc', p.id, mine, o, d, s, { lag: .02, tilt: left ? .45 : -.45, dir: left ? -1 : 1 });
      // every third one is a step forward
      if (mine && last && Math.hypot(p.v.x, p.v.z) < 13) k.shove(p, k.V(d.x, 0, d.z).setLength(3.5));
      k.swing(p, mine, { dmg: last ? 19 : 12, knock: last ? 11 : 1.5, up: last ? .35 : .05, reach: 3.2, wide: .5, lag: .06 });
      land(p, .06, 3.2, .5, (at, who) => {
        say(p, who ? 'knives_flesh' : 'knives_wall', at, { pitch: left ? .88 : 1.05 }); feel(p, who, last ? .22 : .09);
        stars(at, last ? 9 : 4, left ? ['#1fa89c', '#ffffff'] : ['#ff5a6a', '#ffffff'], last ? 11 : 7);
        if (last) { k.puff(at, { s: .4, c2: '#ffb01f', life: .14 }); bits(at, 4, ['#ffc21f', '#8fb4ff', '#ffffff'], .09, 4, 5); }
      });
    },
    shots: { knives_arc: streak('#bfe8ff', 1.9) },
    look: {
      s: .36, p: [.4, -.37, -.78], m: [0, 1.5], fl: 0,
      // tips up and a little crossed, never quite still
      pose(v) { v.o.rx -= .42; v.o.ry += .32; v.o.rz += .15; v.o.y += .012 * sin(v.t * 6); v.o.x += .012 * sin(v.t * 3); },
      draw(v, d) { v.o.y -= d * .5; v.o.ry -= d * 1.2; v.o.rx += d * .6; },
      // whet them on each other
      inspect(v, q, e) { const w = sin(q * PI * 10) * e; v.o.x -= .2 * e; v.o.y += .14 * e; v.o.ry += .55 * e; v.o.rx += .2 * e - .14 * w; v.o.z -= .1 * w; if (w > .6 && v.whet < .6) k.sound('knives_whet', null, { own: 1, vol: .5 }); v.whet = w; },
    },
    hold: { p: [-.34, 1.02, .48], s: .7, k: .2, act(t, out) { out.rx = -.3 + .25 * bump(t, 0, .2); out.ry = .25; out.z = .1 * bump(t, 0, .2); } },
    move(b, m) {
      const g = b.rag.parent, [x, y, z, rx, ry, rz] = pose(SLASH, m.act);
      if (m.first) {
        // each hand does its own half of it
        const h = g.parent, s = h.position.x < 0 ? -1 : 1;
        h.position.x += s * x; h.position.y += y; h.position.z += z; h.rotation.x += rx; h.rotation.y += s * ry; h.rotation.z += s * rz; h.updateMatrix();
      } else {
        // who it belongs to decides the side: the left one is not in the same group
        const s = g.body ? 1 : -1; g.rotation.set(rx * 1.3, s * ry * 1.5, s * rz); g.position.set(s * -x, y, -z * 1.8);
      }
      const w = exp(-m.act * 4); hinge(b.rag, 'z', .12 * sin(m.t * 3.1) + .5 * w * sin(m.act * 26), 0, 0, 0); b.rag.rotation.x = .06 * sin(m.t * 2.3) + .35 * w * sin(m.act * 19);
    },
    sound({ take, streak }) { take('knives', .22, p => { p.struck('steel', 2700, 1, { rub: .05, d: .3 }); p.air(2600, .12, .9, { at: .6, edge: .5 }); p.struck('china', 2100, .25, { dl: .05 }); }, .8, { rate: streak(.5) % 2 ? .82 : 1.1, takes: 4 }); },
    sounds: {
      // dinner is served on a plate
      flesh({ take }) { take('knives flesh', .45, p => { p.struck('china', 1000, 1, { d: 3 }); p.struck('flesh', 240, .8); p.struck('brass', 2640, .6, { dl: .06, d: .25 }); }, 1, { takes: 4, wild: .05 }, .55); },
      // stuck in the wood, still shaking
      wall({ take }) { take('knives wall', .6, p => { p.struck('log', 330, .7, { hard: 2 }); p.tone('sawtooth', 587, 554, .55, 1, { flut: [22, 1], lp: 3600, stay: .3 }); }, .5); },
      whet({ take }) { take('knives whet', .4, p => { p.struck('steel', 2300, 1, { rub: .16, d: .35 }); p.noise('highpass', 5200, 7800, .17, .4, { a: .1 }); }, .8, { takes: 4, wild: .07 }); },
    },
    limits: { loud: .37, lim: [.06, 5], extra: 1.2, feel: 'blade' },
    duel: 2, puff: { c: '#ffffff', d: '#8fb4ff', v: 12, n: 3, s: .18, life: .22, wide: 4, cd: .17 },
  },

  // three clean cuts, the last one all the way round. What flies at it flies back
  katana: {
    cd: .42, kick: 3, shake: 0, punch: 0, range: 4.3, reach: 13, hit: 44, melee: 1, stand: 'plunger',
    fire(p, o, d, s, mine) {
      const m = CUTS.step(p), spin = m.dmg > 30;
      sweep(p, o, d, s, mine, m.lag - .07, m.tilt, m.dir);
      if (spin) for (let i = 0; i < 2; i++) k.add('katana_ring', p.id, mine, o, d, s, { lag: .1 + i * .06, turn: i * 2.4 });
      k.swing(p, mine, { dmg: m.dmg, knock: spin ? 22 : 6, up: spin ? .45 : .2, reach: spin ? 4 : 4.1, wide: spin ? -1 : .42, lag: m.lag });
      land(p, m.lag, 4.1, .42, (at, who) => {
        say(p, who ? 'katana_flesh' : 'katana_wall', at, { pitch: spin ? .8 : 1 }); feel(p, who, spin ? .4 : .2); bite(p, spin ? .05 : .04);
        stars(at, spin ? 16 : 9, LEMON, spin ? 16 : 12); if (spin) k.G.fx?.ring?.(at, 2.6, .26, '#ffd21f', 0);
        // a drop of lemon in the eye
        k.burst(k.puff, at, spin ? 9 : 4, 5, 6, i => ({ s: k.rr(.06, .15), c: i % 2 ? '#ffe98a' : '#ffffff', c2: '#ffc400', g: 16, life: .4 }));
      });
      back(p, [0, .05, .1, .15, .2], 4.6, spin ? 0 : .3, 1.3, s => { say(p, 'katana_back', s.p); feel(p, null, .25); k.G.fx?.ring?.(s.p, 1.8, .22, '#ffffff', 0); stars(s.p, 10, LEMON, 14); });
    },
    shots: {
      katana_arc: streak('#ffe14a', 3.1),
      // the same streak, but around everybody's ears
      katana_ring: { ...streak('#ffe14a', 2.9), draw(s) {
        const o = k.owner(s), q = (s.t - s.lag) / .22; if (!(s.g.visible = q > 0) || !o) return;
        s.g.rotation.set(0, o.yaw + PI + s.turn + 5 * ease(q), 0); s.g.m.forEach((m, i) => { m.material.opacity = (i ? .5 : .35) * (1 - q * q); });
      } },
    },
    look: {
      s: .34, p: [.42, -.43, -.86], m: [.1, 2.3], fl: 0,
      pose(v) { bitten(v); CUTS.pose(v); },
      // out of a sheath nobody sees
      draw(v, d) { v.o.x -= d * .7; v.o.y -= d * .35; v.o.ry -= d * 1.5; v.o.rz -= d * 1.4; },
      // look along the edge, then flick the juice off
      inspect(v, q, e) { const f = bump(q, .62, .78); v.o.x -= .22 * e; v.o.y += .14 * e; v.o.ry += (1.05 - 1.5 * f) * e; v.o.rx += (.55 + .9 * f) * e; v.o.rz += (1.1 * sin(q * 6) - .6 * f) * e; v.lh.x -= .1 * f; },
    },
    hold: { p: [-.28, 1, .34], s: .8, k: .1, act: afar(CUTS) },
    move(b, m) { sway(b.charm, m, 0, -.12, -.85); },
    sound({ take, streak }) {
      const n = streak(1) % 3;
      if (n == 2) take('katana spin', .7, p => { p.air(1900, .5, 1, { at: .6, edge: .8, turns: 2 }); p.struck('brass', 620, .5, { dl: .08, d: .35 }); p.pluck(440, .5, .8, { dl: .2, soft: .1 }); });
      else take('katana', .55, p => { p.struck('steel', 1800, 1, { rub: .13, d: .9 }); p.tone('sine', 3600, 3560, .5, .35, { dl: .1, vib: [6, 24] }); p.air(5200, .16, .6, { dl: .04, at: .7, edge: 1 }); p.pluck(880, .45, .5, { dl: .15, soft: .1 }); }, 1, { rate: n ? 1.16 : 1 });
    },
    sounds: {
      // nothing, nothing, and then a string and a big drum
      flesh({ take }) { take('katana flesh', .8, p => { p.noise('highpass', 6500, 3200, .035, .7); p.pluck(294, .7, 1.4, { dl: .05, soft: .1, bend: .06 }); p.pluck(440, .6, .8, { dl: .09, soft: .1 }); p.struck('skin', 82, .7, { dl: .05, d: .6 }); p.struck('wood', 880, .7, { dl: .05 }); }, 1.9); },
      wall({ take }) { take('katana wall', .8, p => { p.struck('steel', 1480, 1, { d: 1, hard: 2 }); p.noise('highpass', 4400, 7000, .35, 1, { grain: 1100, stay: .3 }); p.struck('stone', 760, .6); }, .6); },
      back({ take }) { take('katana back', .9, p => { p.struck('bell', 1400, 1, { d: .35, hard: 2 }); p.struck('steel', 2300, .6, { d: .4 }); p.air(3000, .25, .6, { dl: .04, at: .2, edge: 1 }); }, .6); },
    },
    limits: { loud: .41, lim: [.1, 4], prio: 1.6, extra: 1.3, feel: 'blade' },
    duel: 2, puff: { c: '#ffe98a', d: '#ffffff', v: 14, n: 5, s: .18, life: .3, wide: 6, cd: .45 },
  },

  // a tap chops. Held for longer it goes for a walk and comes back
  cleaver: {
    cd: .32, charge: { full: .55, keep: .35 }, kick: 4, shake: .04, punch: 0, range: 4, reach: 22, hit: 52, total: 80, melee: 1, stand: 'plunger',
    fire(p, o, d, s, mine, x) {
      const far = x > .7; if (p.id === k.G.me) hurled = far;
      if (far) { const q = k.toss('cleaver', p, o, d, s, mine); q.v.copy(d).multiplyScalar(33); q.v.y += 1.5; poke(p, '#c3cbe0', 5); return; }
      sweep(p, o, d, s, mine, .03, -1.25, 1);
      k.swing(p, mine, { dmg: 40, knock: 9, up: -.2, reach: 3.3, wide: .5, lag: .08 });
      land(p, .08, 3.3, .5, (at, who) => {
        say(p, who ? 'cleaver_flesh' : 'cleaver_wall', at); feel(p, who, .32); bite(p, .07); stars(at, 10, ['#ffffff', '#c3cbe0', '#ff8fb4'], 11);
        k.G.fx?.ring?.(at, 1.8, .2, '#ffffff', 0); k.puff(at, { s: .45, c2: '#ff8fb4', life: .13 });
        // soup greens
        bits(at, 6, ['#ff8a1e', '#4cc23f', '#ffe98a'], .12, 4, 7);
      });
    },
    shots: {
      cleaver_arc: streak('#dfe6ff', 2.5),
      cleaver: {
        look: ['cleaver.blade', 'slice', .8], cap: 10,
        start(s) { s.r = .3; s.life = 1.7; s.v.copy(s.d).multiplyScalar(33); },
        step(s, dt) {
          const o = k.owner(s); if (!o?.alive || s.t > s.life) return k.drop(s);
          wait(s, o); if (s.state && home(s, dt)) { s.got = 1; return k.drop(s); }
          if (!s.state) s.v.y -= 9 * k.G.grav * dt;
          const h = k.sweep(s, dt, { ghost: !!s.state });
          if (h?.pl || h?.veh) { k.strike(s, h, s.state ? 26 : 52, s.state ? 5 : 11); s.hit.push(h.veh || h.pl.id); say(o, 'cleaver_flesh', s.p); stars(s.p, 10, ['#ffffff', '#c3cbe0', '#ff8fb4'], 11); bits(s.p, 6, ['#ff8a1e', '#4cc23f', '#ffe98a'], .12, 4, 7); }
          if (!s.state && (h || s.t > .42)) {
            if (h?.wall) { say(o, 'cleaver_wall', s.p); stars(s.p, 8, ['#ffcb1f', '#ffffff'], 10); s.v.multiplyScalar(-.4); }
            s.state = 1; s.hit.length = 0; if (h?.pl) s.hit.push(h.pl.id); s.far = s.t;
          }
          // whoever was hit on the way out is fair game again once it has turned
          if (s.state && s.hit.length && s.t - s.far > .12 && !s.again) { s.again = 1; s.hit.length = 0; }
          if ((s.tick -= dt) < 0) { s.tick = .09; k.sound('cleaver_whup', s.p, { vol: .7 }); k.smoke(s.g.position, { s: .09, op: .35, life: .2 }); }
        },
        draw(s) { s.g.rotation.set(0, Math.atan2(s.d.x, s.d.z), 0); s.g.rotateX(s.t * 26); },
        end(s) { const o = caught(s); if (o) { say(o, 'cleaver_catch', o.p); if (o.id === k.G.me && o.w == 'cleaver') feel(o, null, .12); } },
      },
    },
    look: {
      s: .35, p: [.45, -.41, -.84], m: [0, 1.4], fl: 0, one: 1,
      pose(v) {
        bitten(v);
        if (away('cleaver', k.G.me)) v.size = .001;
        if (v.charge > 0) { const c = ease(v.charge * 2.2); inHand(v, mix(CHEF, WOUND, c)); v.o.rz += .05 * sin(v.t * 21) * c; v.o.y += .01 * sin(v.t * 47) * v.charge; }
        else inHand(v, pose(hurled ? CAST : CHOP, v.act));
      },
      draw(v, d) { v.o.y -= d * .6; v.o.rx -= d * 1.4; v.o.rz += d * .8; },
      // hello. A polite nod
      inspect(v, q, e) { v.o.x -= .25 * e; v.o.y += .08 * e; v.o.ry += (1.35 + .12 * sin(q * 9)) * e; v.o.rx += (.6 + .35 * (bump(q, .35, .48) + bump(q, .5, .63))) * e; },
    },
    hold: { p: [-.36, .98, .34], s: .84, k: .1, one: 1, act: others(() => CHOP) },
    move(b, m) {
      sway(b.links, m, 0, -.14, -.63, 1.2);
      // not in the hand while it flies
      const g = b.links.parent; if (!m.first) g.visible = !away('cleaver', holder(b, m));
    },
    sound({ take, rr }) { take('cleaver', .4, p => { p.say('ua', [170, 340, 210], .2, 1, { rough: .5, breath: .3, size: .8 }); p.air(420, .34, .6, { at: .7, q: 1, turns: 3 }); p.struck('steel', 1500, .35, { dl: .3, d: .2 }); p.struck('tin', 300, .7, { dl: .16, d: 1.2 }); }, 1, { takes: 4, wild: .06 }); },
    sounds: {
      charge({ take }) { take('cleaver charge', .5, p => { p.struck('steel', 760, .8, { rub: .22, d: .6 }); p.tone('triangle', 120, 210, .4, .3, { a: .2 }); }, .5); },
      // the board, a stick of celery and the steel
      flesh({ take }) { take('cleaver flesh', .6, p => { p.struck('log', 190, 1.1, { d: 1.2 }); p.noise('bandpass', 2100, 800, .1, 1, { grain: 1500, q: .8 }); p.struck('steel', 620, .5, { d: .25, hard: 2 }); p.drops('wood', 620, 4, .6, { dl: .12, gap: .07 }); }, 1.5); },
      wall({ take }) { take('cleaver wall', .7, p => { p.struck('stone', 420, 1); p.struck('steel', 1300, .5, { d: .1 }); p.tone('sine', 150, 480, .5, 1, { a: .02, stay: .4, flut: [16, .95], fm: [.5, .6] }); }, 1.3); },
      whup({ take }) { take('cleaver whup', .12, p => p.air(620, .11, 1, { at: .5, q: 1.6 }), .7, { takes: 4, wild: .08 }); },
      catch({ take }) { take('cleaver catch', .4, p => { p.struck('flesh', 250, 1, { hard: 2 }); p.noise('bandpass', 1500, 800, .03, .9); p.tone('triangle', 620, 1240, .07, .5, { dl: .08 }); p.struck('steel', 1860, .5, { dl: .14, d: .25 }); }, .9); },
    },
    limits: { loud: .5, lim: [.1, 4], prio: 1.6, extra: 1.2, feel: 'blade' },
    duel: 2, puff: { c: '#ffffff', d: '#ff8fb4', v: 10, n: 5, s: .22, life: .32, wide: 5, cd: .5 },
  },

  // it only wants to get close to you
  chainsaw: {
    cd: .1, batch: 1, spin: .28, kick: .5, shake: .035, punch: 0, range: 4, reach: 13, hit: 10, melee: 1, stand: 'minigun',
    fire(p, o, d, s, mine) {
      if (mine) {
        const q = k.prey(o, p.id, 10, d), far = q && q.p.distanceTo(p.p);
        // it pulls, you come along
        if (q && far > 2.1 && Math.hypot(p.v.x, p.v.z) < 11) k.shove(p, k.V(q.p.x - p.p.x, 0, q.p.z - p.p.z).setLength(p.ground ? 2.2 : .8));
      }
      cut(p, mine, { dmg: 10, reach: 3.5, wide: .62, lag: 0, f(q, c) { c.y = max(c.y, 0) + .15; k.hurt(q, 10, p.id, 'chainsaw', c.normalize(), { knock: 1.4 }); } });
      const at = k.muzzle(p, k.V()); k.smoke(k.V(-.5 * cos(p.yaw), 0, .5 * sin(p.yaw)).add(at).addScaledVector(d, -.9), { v: k.V(k.rr(-1, 1), 2, k.rr(-1, 1)), s: .13, c: '#d9d4e8', c2: '#8f8aa6', op: .5, life: .5 });
      land(p, 0, 3.5, .62, (at, who) => {
        say(p, who ? 'chainsaw_flesh' : 'chainsaw_wall', at); feel(p, who, .1);
        const v = k.V(cos(p.yaw), 0, -sin(p.yaw));
        for (let i = 0; i < 4; i++) k.spark(at, { v: k.V(k.rr(-3, 3), k.rr(3, 11), k.rr(-3, 3)).addScaledVector(v, k.rr(-5, 5)).addScaledVector(d, -4), s: 1.2, line: 1, c: i % 2 ? '#ffcb1f' : '#ffffff', life: k.rr(.15, .3) });
        // shavings on a wall, and out of a monke comes its stuffing
        bits(at, 3, who ? ['#ffffff', '#ee2f78', '#ffe9f2'] : ['#e9b84c', '#c9813a', '#ffe0a0'], .11, 4, 8);
      });
    },
    look: {
      s: .36, p: [.42, -.47, -.8], m: [.05, 1.7], fl: 0,
      pose(v) {
        const r = v.saw = (v.saw || 0) + ((v.fire ? 1 : 0) - (v.saw || 0)) * (1 - exp(-10 * v.dt)), t = v.t, idle = .25 + .75 * r;
        v.o.rx += .02 + .06 * r; v.o.ry += .5 - .06 * r; v.o.rz += .42 - .12 * r; v.o.z -= .03 * r; v.o.x -= .03 * r; v.o.y += .02 * r;
        v.lh.x -= .3; v.lh.y -= .3; v.lh.z += .12; // the left hand low, or it hides the bar
        v.o.x += sin(t * 131) * .0055 * idle; v.o.y += sin(t * 113) * .007 * idle; v.o.rz += sin(t * 97) * .014 * idle; v.o.rx += sin(t * 9) * .035 * r; v.o.ry += sin(t * 6.3) * .06 * r;
        // putt, putt
        if (t - purr > .27 || t < purr) { purr = t; if (!v.fire && r < .3) { k.sound('chainsaw_idle', null, { own: 1, vol: .3 }); v.o.y += .012; } }
      },
      draw(v, d) { v.o.y -= d * .8; v.o.rx -= d * .7; if (d > .97) k.sound('chainsaw_rev', null, { own: 1, vol: .6 }); },
      // pull the cord twice, then listen to it
      inspect(v, q, e) { const c = bump(q, .18, .34) + bump(q, .38, .54); v.o.x -= .22 * e; v.o.y += .1 * e; v.o.ry += .8 * e; v.o.rx -= .25 * e; v.o.rz -= .1 * c; v.lh.x -= .25 * e + .2 * c; v.lh.y -= .2 * e - .18 * c; v.lh.z += .2 * c; if (q > .52 && !(v.yank > .52)) k.sound('chainsaw_rev', null, { own: 1, vol: .8 }); v.yank = q; },
    },
    hold: { p: [-.36, .86, .3], s: .8, k: .2, act(t, out) { if (t > .3) return; const f = k.G.time * 60; out.z = .14; out.y = .02 * sin(f); out.x = .015 * sin(f * 1.3); out.rx = .07 * sin(f * .16); out.ry = .12 * sin(f * .11); } },
    move(b, m) {
      b.rev = (b.rev || 0) + ((m.fire || m.inspect > .52 && m.inspect < .8 ? 1 : 0) - (b.rev || 0)) * min(1, m.dt * 9);
      // the teeth go one place further and jump back: it looks like a chain that never ends
      b.q = ((b.q || 0) + m.dt * (3 + 26 * b.rev)) % 1;
      b.top.position.z = b.q * PITCH; b.low.position.z = -b.q * PITCH; hinge(b.nose, 'x', b.q * PI / 4, 0, .04, 1.66);
      const w = .05 + .2 * b.rev; hinge(b.leaf, 'z', w * sin(m.t * 37) + .08 * sin(m.t * 2), 0, .46, -.02); b.leaf.rotation.x = -.35 * b.rev + w * sin(m.t * 29);
      if (!m.fire && (b.puff = (b.puff || 0) - m.dt) < 0) { b.puff = .5; k.smoke(b.leaf.getWorldPosition(k.V()), { v: k.V(0, .7, 0), s: m.first ? .03 : .1, c: '#d9d4e8', c2: '#8f8aa6', op: .4, life: .6 }); }
    },
    sound({ take, whirr, streak }) {
      whirr({ f: 290, v: .075, parts: [['sawtooth', 1, 1], ['square', .5, .9], ['sawtooth', 3.02, .6], ['noise', 9, .25, 3]], lp: 5200, hold: .26, down: .5, up: .05 });
      take('chainsaw', .11, p => { p.tone('sawtooth', 760, 380, .06, 1, { fm: [.5, .5], a: .002, lp: 2600 }); p.struck('tin', 1050, .7, { d: .4 }); p.noise('bandpass', 1500, 2300, .03, .5, { grain: 3000, q: 2 }); }, streak(.2) % 2 ? .6 : 1.9, { takes: 5, wild: .06 });
    },
    sounds: {
      idle({ take }) { take('chainsaw idle', .14, p => { p.struck('log', 105, 1); p.noise('lowpass', 420, 180, .05, .8); p.struck('tin', 480, .25); }, .7, { takes: 5, wild: .07 }); },
      rev({ take }) { take('chainsaw rev', .8, p => { p.tone('sawtooth', 70, 210, .6, .7, { fm: [.5, .7, .4], sw: .25, stay: .4, lp: 2200 }); p.noise('bandpass', 1100, 2300, .55, .5, { grain: 3000, a: .1, stay: .3 }); p.struck('log', 110, .8); }, 1.4); },
      flesh({ take }) { take('chainsaw flesh', .18, p => { p.tone('square', 98, 84, .16, 1, { flut: [36, 1], lp: 900, stay: .6 }); p.noise('bandpass', 560, 420, .14, .8, { q: 3, flut: [36, 1], stay: .5 }); }, 1, { takes: 5, wild: .1 }, 1.7); },
      wall({ take }) { take('chainsaw wall', .18, p => { p.tone('sawtooth', 1250, 1500, .15, 1, { fm: [1.41, .5], stay: .5, flut: [50, .8] }); p.noise('highpass', 5200, 7200, .15, .7, { grain: 2200, stay: .3 }); p.struck('log', 280, .8, { rub: .12 }); }, .8, { takes: 5, wild: .08 }, .4); },
    },
    limits: { loud: .36, lim: [.07, 4], prio: 1.4, extra: 4.5, feel: 'blade' },
    duel: 2, puff: { c: '#d9d4e8', d: '#8f8aa6', v: 6, n: 2, s: .18, life: .4, wide: 2, star: 0 },
  },

  // spin it up, let it go, and mind it on the way back
  buzzsaw: {
    cd: .5, charge: { full: .65, keep: .6 }, kick: 10, shake: .12, punch: .2, range: 18, speed: 34, hit: 54, total: 84, stand: 'minigun',
    fire(p, o, d, s, mine, x) {
      x = k.clamp(+x || .15, .15, 1); const q = k.toss('buzzsaw', p, o, d, s, mine);
      q.x = x; q.v.copy(d).multiplyScalar(20 + 17 * x);
      stars(k.muzzle(p, k.V()), 6, ['#ffcb1f', '#ffffff'], 9); fog(k.muzzle(p, k.V()), 3, '#ffffff', '#9a90ae', .16, 2);
      if (mine) k.kickBack(p, d, 3);
    },
    shots: {
      buzzsaw: {
        look: ['buzzsaw.blade', 'slice', .95], cap: 12, size: .55,
        start(s) { s.r = .34; s.life = 2.5; s.x = .15; s.down = 0; s.v.copy(s.d).multiplyScalar(30); s.at = k.V().copy(s.d); },
        step(s, dt) {
          const o = k.owner(s); if (!o?.alive || s.t > s.life) return k.drop(s);
          wait(s, o); if (s.state && home(s, dt)) { s.got = 1; return k.drop(s); }
          if (!s.state) s.v.y -= 15 * k.G.grav * dt;
          const h = k.sweep(s, dt, { ghost: !!s.state });
          if (h?.pl || h?.veh) { k.strike(s, h, s.state ? 24 : 24 + 30 * s.x, s.state ? 4 : 6 + 8 * s.x); s.hit.push(h.veh || h.pl.id); say(o, 'buzzsaw_flesh', s.p); stars(s.p, 11, ['#ff2f63', '#ffffff', '#ffcb1f'], 12); bits(s.p, 4, ['#ffffff', '#ff8fb4'], .1, 4, 7); }
          else if (h?.wall) {
            const n = h.wall.n, flat = n.y > .6;
            // along floors it rolls, off walls it bounces
            k.bounce(s, n, flat ? 0 : .95, 1); if (flat) s.v.y = max(s.v.y, .4);
            if (!flat || s.t > s.down) { s.n += !flat; say(o, 'buzzsaw_wall', s.p, { pitch: 1 + .09 * s.n, vol: flat ? .5 : 1 }); stars(s.p, 8, ['#ffcb1f', '#ffffff'], 11); if (!flat) k.G.fx?.ring?.(s.p, 1.3, .18, '#ffcb1f', 0); }
            s.down = s.t + .25;
            if (flat) k.spark(s.p, { v: k.V(k.rr(-2, 2), k.rr(2, 6), k.rr(-2, 2)).addScaledVector(s.v, -.25), s: 1, line: 1, c: '#ffcb1f', life: .2 });
          }
          if (!s.state && (s.t > .45 + .4 * s.x || s.n > 4)) { s.state = 1; s.hit.length = 0; }
          if ((s.tick -= dt) < 0) { s.tick = .12; k.sound('buzzsaw_fly', s.p, { vol: .55, pitch: s.state ? 1.25 : 1 }); }
          if (Math.hypot(s.v.x, s.v.z) > 2) s.at.set(s.v.x, 0, s.v.z);
        },
        draw(s) { s.g.rotation.set(0, Math.atan2(s.at.x, s.at.z), 0); s.g.rotateX(s.t * 38); },
        shot(s) { k.sound('buzzsaw_wall', s.p); stars(s.p, 10, ['#ffcb1f', '#ffffff'], 12); k.drop(s); },
        end(s) { const o = caught(s); if (o) { say(o, 'buzzsaw_back', o.p); if (o.id === k.G.me && o.w == 'buzzsaw') feel(o, null, .14); } },
      },
    },
    look: {
      s: .33, p: [.45, -.42, -.84], m: [0, 1.5], fl: 0,
      pose(v) { const c = v.charge || 0; v.o.ry += .42; v.o.rz += .55; v.o.rx += .1; v.o.y += .05; v.o.z += .1 * c; v.o.rx -= .06 * c; v.o.x += sin(v.t * 117) * .009 * c; v.o.y += sin(v.t * 101) * .009 * c; v.o.rz += .08 * c + sin(v.t * 83) * .02 * c; v.o.rx -= .35 * bump(v.act, 0, .3); v.o.z += .08 * bump(v.act, 0, .25); },
      inspect(v, q, e) { v.o.x -= .2 * e; v.o.y += .1 * e; v.o.ry += (1 + .2 * sin(q * 8)) * e; v.o.rx -= .1 * e; v.o.rz += .15 * sin(q * 15) * e; },
    },
    hold: { p: [-.38, .98, .24], s: .76, k: 1.4 },
    move(b, m) {
      const out = away('buzzsaw', holder(b, m)), v = m.charge ? 8 + 50 * m.charge : m.inspect ? 16 : 1.2;
      b.rev = (b.rev || 0) + (v - (b.rev || 0)) * min(1, m.dt * (v > (b.rev || 0) ? 12 : 2.5)); b.q = (b.q || 0) + b.rev * m.dt;
      // a new one grows when it was lost, the old one only has to click in
      b.g = out ? 0 : min(1, (b.g ?? 1) + m.dt * 7); const s = max(.001, ease(b.g) * (1 + .25 * bump(b.g, .5, 1)));
      b.blade.rotation.set(b.q, 0, 0); b.blade.scale.setScalar(s); b.blade.position.set(0, 0, 1.2).sub(k.V(0, 0, 1.2 * s).applyEuler(b.blade.rotation));
    },
    sound({ take, dip }) {
      take('buzzsaw', .7, p => { p.part('clack', .8); p.spring(300, .16, .8, { gap: .04 }); p.tone('sawtooth', 3400, 1250, .55, .8, { dl: .08, fm: [1.41, .6, .2], a: .03, stay: .3, flut: [27, .85] }); p.struck('steel', 2900, .5, { dl: .08, d: .5 }); });
      dip(.6, .25);
    },
    sounds: {
      charge({ take }) { take('buzzsaw charge', 1, p => { p.tone('sawtooth', 130, 1050, .8, .7, { sw: .6, a: .08, stay: .75, fm: [.5, .35], lp: 3800 }); p.noise('bandpass', 900, 5200, .8, .5, { a: .25, stay: .6, grain: 6000 }); p.part('click', .6); }, .55, { takes: 2 }, .22); },
      fly({ take }) { take('buzzsaw fly', .16, p => { p.tone('sawtooth', 980, 940, .14, .5, { a: .04, fm: [1.5, .3], flut: [38, .7] }); p.air(3000, .15, .7, { edge: .6 }); }, .4, { takes: 4, wild: .04 }); },
      flesh({ take }) { take('buzzsaw flesh', .4, p => { p.tone('sawtooth', 2400, 260, .3, 1, { fm: [2.7, .6, .2], a: .002, flut: [48, .6] }); p.struck('rubber', 200, 1, { d: 1.4 }); p.struck('rubber', 300, .7, { dl: .13 }); }, 1); },
      wall({ take }) { take('buzzsaw wall', .6, p => { p.struck('steel', 1120, .6, { d: .3, hard: 2 }); p.tone('sine', 380, 2300, .34, 1, { dl: .01, vib: [30, 90] }); p.noise('highpass', 5000, 6800, .1, .6, { grain: 1500 }); }, .9, { takes: 4 }, .58); },
      back({ take }) { take('buzzsaw back', .45, p => { p.tone('sawtooth', 1500, 240, .2, .7, { fm: [.5, .4], a: .05 }); p.part('clack', 1, { size: 1.3, dl: .17 }); p.struck('tin', 700, .7, { dl: .17, d: 1.5 }); }, .8); },
    },
    limits: { loud: .36, lim: [.1, 4], prio: 2, reach: 20, extra: 1.45, feel: 'blade' },
    duel: 1, bot: { min: 3 }, puff: { c: '#ffcb1f', d: '#ffffff', v: 20, n: 5, s: .16, life: .3, wide: 4, cd: .8 },
  },

  // there and back again, and it hums while it works
  handsaw: {
    cd: .42, burst: [2, .16], kick: 2, shake: 0, punch: 0, range: 4, reach: 12, hit: 20, melee: 1, stand: 'plunger',
    fire(p, o, d, s, mine) {
      const m = SAWS.step(p), there = m.dir > 0;
      sweep(p, o, d, s, mine, .02, there ? .12 : -.12, m.dir);
      k.swing(p, mine, { dmg: 20, knock: there ? 2 : 11, up: there ? .05 : .35, reach: 3.6, wide: .45, lag: .07 });
      land(p, .07, 3.6, .45, (at, who) => {
        say(p, who ? 'handsaw_flesh' : 'handsaw_wall', at, { pitch: there ? 1.12 : .9 }); feel(p, who, there ? .12 : .24); bite(p, .03);
        stars(at, there ? 4 : 8, TONES, 9); fog(at, 2, '#ffe9c0', '#d9a45c', .16, 2); bits(at, there ? 3 : 6, who ? TONES : ['#e9b84c', '#c9813a', '#ffe0a0'], .09, 4, 7);
        if (!there) k.G.fx?.ring?.(at, 1.7, .22, k.pick(TONES), 0);
      });
    },
    shots: { handsaw_arc: streak('#ffb31f', 2.5) },
    look: {
      s: .36, p: [.44, -.41, -.84], m: [0, 1.9], fl: 0, one: 1,
      pose(v) { bitten(v); SAWS.pose(v); },
      draw(v, d) { v.o.y -= d * .5; v.o.rx += d * .9; v.o.rz -= d * 1; },
      // held up like a fiddle, and bent until it sings
      inspect(v, q, e) { v.o.x -= .24 * e; v.o.y += .12 * e; v.o.ry += .95 * e; v.o.rx -= (.35 + .12 * sin(q * 13)) * e; v.o.rz += .25 * sin(q * 9) * e; if (q > .12 && !(v.sung > .12)) k.sound('handsaw_sing', null, { own: 1, vol: .4 }); v.sung = q; },
    },
    hold: { p: [-.36, .98, .34], s: .82, k: .1, one: 1, act: SAWS.act },
    move(b, m) {
      const a = m.act, w = exp(-a * 3.2), i = m.inspect || 0, e = bump(i, .05, .95);
      // it lags behind the hand, then whips, then shivers for a while
      bend(b, n => .016 * sin(m.t * 2.6 - n * .7) + .17 * w * sin(a * 31 - n * .9) + e * (.17 * sin(i * 11) + .035 * sin(m.t * 42 - n)));
    },
    sound({ take, streak }) {
      const n = streak(.7) % 2;
      take(n ? 'handsaw b' : 'handsaw a', .6, p => {
        p.noise('bandpass', n ? 1900 : 1200, n ? 1100 : 2000, .12, 1, { q: 1.3, flut: [n ? 62 : 74, .95], a: .01 }); p.struck('tin', n ? 300 : 360, .4, { rub: .08 });
        p.tone('sine', n ? 700 : 440, n ? 466 : 660, .5, .42, { dl: .05, a: .05, sw: .16, vib: [7.5, 24] });
      });
    },
    sounds: {
      flesh({ take }) { take('handsaw flesh', .6, p => { p.struck('wood', 420, 1); p.struck('flesh', 180, 1); p.tone('sine', 880, 330, .5, 1, { dl: .01, vib: [11, 120], stay: .2 }); p.tone('sine', 1760, 660, .3, .3, { dl: .01, vib: [11, 240] }); }, .4, { takes: 4 }, .3); },
      wall({ take }) { take('handsaw wall', .45, p => { for (const t of [0, .11, .2]) p.noise('bandpass', 1700, 3600, .09, 1, { dl: t, q: 2, a: .03, flut: [90, .9] }); p.struck('log', 340, .7); }, 1.6); },
      // not bad for a saw
      sing({ take }) { take('handsaw sing', 2, p => { [[523, 587], [659, 784], [784, 740], [587, 523]].forEach(([a, b], i) => p.tone('sine', a, b, [.5, .5, .42, .75][i], .6, { dl: i * .4, a: .08, sw: .2, stay: .3, vib: [6.5, 13] })); p.room('room', .25); }, .5, { takes: 1 }, .2); },
    },
    limits: { loud: .21, lim: [.08, 4], prio: 1.5, extra: 2.2, feel: 'blade' },
    duel: 2, puff: { c: '#ffb31f', d: '#35c46a', v: 11, n: 4, s: .2, life: .3, wide: 5, cd: .29 },
  },

  // come in, we are open
  scythe: {
    cd: .95, kick: 4, shake: 0, punch: 0, range: 6.8, reach: 16, hit: 46, melee: 1, stand: 'plunger',
    fire(p, o, d, s, mine) {
      sweep(p, o, d, s, mine, .2, -.08, 1);
      cut(p, mine, { dmg: 46, reach: 6.4, wide: .4, lag: .28, f(q, c, l) {
        // the further away, the harder the tug
        k.hurt(q, 46, p.id, 'scythe', k.V(-c.x, 0, -c.z).normalize().setY(.34).normalize(), { knock: k.clamp(l * 3.1 - 3, 3, 19) });
      } });
      land(p, .28, 6.4, .4, (at, who) => {
        say(p, who ? 'scythe_flesh' : 'scythe_wall', at); feel(p, who, .42); bite(p, who ? .08 : .05); stars(at, 13, HAY, 13);
        k.G.fx?.ring?.(at, 2.4, .28, '#b9a2ff', 0); bits(at, 10, ['#f0c658', '#e9b84c', '#fff0b0'], .1, 4, 8);
        // a line of straw shows which way it goes
        if (who) { const v = k.eyeOf(p, k.V()).sub(at).setLength(13); for (let i = 0; i < 6; i++) k.spark(at, { v: k.V(k.rr(-2, 2), k.rr(0, 3), k.rr(-2, 2)).add(v), s: 1.3, line: 1.5, c: HAY[i % 3], life: .3, g: 2 }); }
      });
    },
    shots: { scythe_arc: streak('#b9a2ff', 5.6) },
    look: {
      s: .31, p: [.4, -.46, -.9], m: [.1, 1.8], fl: 0,
      pose(v) { bitten(v); inHand(v, pose(REAP, v.act)); },
      draw(v, d) { v.o.y -= d * .7; v.o.rx -= d * 1; v.o.rz -= d * 2.6; },
      // lean on it and say hello to the lantern
      inspect(v, q, e) { v.o.x -= .12 * e; v.o.rx -= .55 * e; v.o.y -= .05 * e; v.o.ry += .5 * e; v.o.rz += (1 + 1.1 * sin(q * 7)) * e; },
    },
    hold: { p: [-.28, 1, .36], s: .86, k: .1, act: others(() => REAP) },
    move(b, m) { sway(b.lamp, m, 0, -.08, 1.66, .8); },
    sound({ take }) { take('scythe', .9, p => { p.say('uouu', [330, 560, 420, 250], .7, 1, { breath: .35, size: 1.1 }); p.say('uouu', [392, 660, 500, 290], .6, .5, { dl: .1, breath: .5, size: 1.2 }); p.struck('bell', 1900, .35, { dl: .03, d: .15 }); p.air(3600, .14, .5, { dl: .24, at: .8, edge: .7 }); }, 1, { takes: 3, wild: .05 }); },
    sounds: {
      // the bell for dinner
      flesh({ take, dip }) { take('scythe flesh', 1.2, p => { p.struck('bell', 262, 1, { d: .45 }); p.drop(56, .9, .3); p.struck('log', 240, .6); p.air(1700, .3, .7, { dl: .06, at: .85 }); }, 1.1); dip(.5, .3); },
      wall({ take }) { take('scythe wall', .9, p => { p.struck('tin', 180, .8, { d: 1.5 }); p.struck('stone', 420, .9); p.drops('steel', 1300, 6, .8, { dl: .12, gap: .12, d: .12 }); }); },
    },
    limits: { loud: .2, lim: [.12, 3], prio: 2, reach: 20, extra: 2.4, feel: 'blade' },
    duel: 2, puff: { c: '#b9a2ff', d: '#f0c658', v: 12, n: 8, s: .24, life: .45, wide: 7, cd: .95 },
  },
};
