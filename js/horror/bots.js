// Computer players in Horror. js/bots.js walks, climbs and finds the way, here is what they want.
// The monster only knows what it sees and hears. Runners keep out of sight, hide, and use what they find.
import { V, clamp, rr, pick } from '../core.js';
let G, kit;
const mind = new Map();                      // id -> what it remembers
const SEE = 24, BACK = 6, HEAR = 20;
const A = V(), B = V(), AT = V();
const now = () => G.time, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const reach = (p, b) => flat(p.p, b.goalP) < 1.7 && Math.abs(p.p.y - b.goalP.y) < 2;
function mem(id) {
  const n = G.horror.s.n;
  let h = mind.get(id);
  if (h?.n !== n) mind.set(id, h = { n, prey: null, seenT: -99, seen: V(), act: now() + rr(.3, .7), shy: rr(0, 1), rest: 0, calm: 0, flash: 0, been: [], swing: 0, boo: now() + rr(4, 9), turn: rr(0, 6) });
  return h;
}
// how much of q is before the eyes of p, 1: straight ahead
const ahead = (p, q) => { const x = q.p.x - p.p.x, z = q.p.z - p.p.z; return (x * -Math.sin(p.yaw) + z * -Math.cos(p.yaw)) / (Math.hypot(x, z) || 1); };

export function think(p, b, k) {
  kit = k;
  const H = G.horror, D = H.s, h = mem(p.id);
  b.hid = 0;
  p.zoom = 0;
  if (D.phase == 'wait' || H.frozen(p)) { b.goal = ''; b.path.length = 0; b.at = -1; b.hid = now(); return; }
  if (H.role(p.id) == 'monster') hunt(p, b, h); else run(p, b, h);
}
function hunt(p, b, h) {
  const H = G.horror, D = H.s, t = now();
  let best = null, top = 99;
  for (const q of H.runners()) {
    if (!q.alive) continue;
    const d = q.p.distanceTo(p.p), a = ahead(p, q);
    if (D.hid[q.id] ? d < 2.6 : d < BACK || d < SEE && a > .3) {
      if (d < top && kit.sees(p, q)) { top = d; best = q; }
    } else if (!D.hid[q.id] && d < HEAR && t - h.seenT > 2 && (q.jet || Math.hypot(q.v.x, q.v.z) > 9)) {
      // it heard something over there, about
      h.seen.set(q.p.x + rr(-4, 4), q.p.y, q.p.z + rr(-4, 4)); h.seenT = t - 1;
    }
  }
  if (best) {
    if (h.prey !== best.id && t - h.seenT > 3) h.act = t + .35;
    h.prey = best.id; h.seenT = t;
    h.seen.copy(best.p).addScaledVector(best.v, .35);
    if (b.goal != 'run' || t > b.goalT || b.goalP.distanceTo(h.seen) > 3) kit.aimFor(p, b, 'run', h.seen.x, best.p.y, h.seen.z, 1);
    return;
  }
  h.prey = null;
  // where it was last
  if (t - h.seenT < 7) {
    if (flat(p.p, h.seen) < 2.5) { h.seenT = -99; h.rest = t + rr(.6, 1.2); b.goalT = 0; }
    else if (b.goal != 'flee' || b.goalP.distanceTo(h.seen) > 1) kit.aimFor(p, b, 'flee', h.seen.x, h.seen.y, h.seen.z, 7);
    return;
  }
  if (t < h.rest) { b.hid = t; b.goal = ''; b.path.length = 0; b.at = -1; return; }
  if (t < b.goalT && !reach(p, b) && b.goal == 'gold') return;
  h.been.push(p.p.clone()); if (h.been.length > 6) h.been.shift();
  // somewhere it has not been lately, hiding places now and then
  const l = G.world.map?.hides;
  if (l?.length && Math.random() < .35) { const q = l.filter(q => flat(q.p, p.p) < 30 && h.been.every(e => flat(e, q.p) > 7)); if (q.length) { const s = pick(q).p; return kit.aimFor(p, b, 'gold', s.x, s.y, s.z, 9); } }
  kit.wander(p, b, 'gold', n => Math.min(...h.been.map(q => flat(q, n)), 34) - Math.max(0, flat(p.p, n) - 40) * .6, 10);
}
function run(p, b, h) {
  const D = G.horror.s, t = now(), m = G.players.get(D.monster);
  if (!m) return;
  const d = m.p.distanceTo(p.p), close = D.phase == 'hunt' && (d < 8 || d < 17 && kit.sees(p, m));
  // quiet in the bush, until it almost steps on one
  if (D.hid[p.id] && d > 3.4 && !(t < h.calm && d < 7 && ahead(m, p) > .8)) { b.hid = t; b.goal = ''; b.path.length = 0; b.at = -1; h.scared = false; if (t > h.rest) h.rest = t + rr(6, 14); if (h.rest - t > .3 || d < 14) return; }
  if (close) {
    h.scared = true; h.calm = t + 3;
    if (t > b.goalT || reach(p, b) || b.goal != 'flee' || flat(b.goalP, m.p) < flat(b.goalP, p.p)) {
      const x = (m.p.x - p.p.x) / d, z = (m.p.z - p.p.z) / d;
      kit.wander(p, b, 'flee', n => {
        const l = flat(n, p.p) || 1, to = ((n.x - p.p.x) * x + (n.z - p.p.z) * z) / l;
        return Math.min(40, flat(n, m.p)) - to * 22 - Math.abs(l - 20) * .5 + Math.min(4, Math.abs(n.y - m.p.y)) * 1.5;
      }, 3);
    }
    return;
  }
  if (t < h.calm && b.goal == 'flee' && !reach(p, b)) return;
  h.scared = false;
  if (t < h.rest) { b.hid = t; b.goal = ''; b.path.length = 0; b.at = -1; return; }
  if (b.goal && t < b.goalT && !reach(p, b)) return;
  if (b.goal == 'gold' && reach(p, b) && Math.random() < .55) { b.goal = ''; h.rest = t + rr(2, 7); return; }
  const bag = D.bag[p.id], q = D.items.filter(q => t > q.back && (bag?.[q.k] ?? 2) < 2 && flat(q.p, p.p) < 28 && flat(q.p, m.p) > 12).sort((a, b) => flat(a.p, p.p) - flat(b.p, p.p))[0];
  if (q && Math.random() > h.shy * .6) return kit.aimFor(p, b, 'gold', q.p.x, q.p.y, q.p.z, 9);
  const others = G.horror.runners(), l = (G.world.map?.hides || []).filter(q => flat(q.p, p.p) < 32 && others.every(o => o === p || flat(o.p, q.p) > 3));
  if (l.length && Math.random() < .35 + h.shy * .5) { const s = pick(l).p; return kit.aimFor(p, b, 'hide', s.x, s.y, s.z, 12); }
  kit.wander(p, b, 'gold', n => Math.min(26, flat(n, m.p)) * .6 + Math.min(14, ...others.filter(o => o !== p).map(o => flat(o.p, n))) - Math.abs(flat(n, p.p) - 16) * .6, 9);
}

// every frame, after js/bots.js has set where the feet want to go (b.body)
export function act(p, b, dt) {
  const H = G.horror, D = H.s, h = mem(p.id), c = b.body, t = now(), r = H.role(p.id);
  p.firing = false;
  const still = () => { c.x = c.z = 0; c.jump = c.jet = c.slide = false; };
  if (D.phase == 'wait' || H.frozen(p) || p.stun > 0) { still(); return face(p, p.yaw, 0, dt); }
  let yaw = Math.hypot(c.x, c.z) > .2 ? Math.atan2(-c.x, -c.z) : p.yaw, pitch = 0, quick = 7;
  if (r == 'monster') {
    if (D.blind > t) { still(); return face(p, p.yaw + Math.sin(t * 5), .2, dt); }
    const q = G.players.get(h.prey), d = q ? q.p.distanceTo(p.p) : 99;
    if (q?.alive && H.role(q.id) == 'runner' && d < 13 && t - h.seenT < .5) {
      const x = q.p.x - p.p.x, z = q.p.z - p.p.z, l = Math.hypot(x, z) || 1;
      yaw = Math.atan2(-x, -z); pitch = Math.atan2(q.p.y - p.p.y - .5, l);
      // straight at it when nothing is in between
      if (Math.abs(q.p.y - p.p.y) < 1.6 && !G.world.ray(A.copy(p.p).setY(p.p.y + .6), B.set(x / l, 0, z / l), Math.min(l, 4))) { const s = l > 1.6 ? 1 : .2; c.x = x / l * s; c.z = z / l * s; c.slide = false; }
      else if (q.p.y - p.p.y > 2.2 && l < 5) c.jet = c.jump = true;
      const on = Math.abs(kit?.turn(p.yaw, yaw) ?? 1) < .35;
      if (on && d > 5 && d < 12 && t > h.act && Math.random() < dt * 2) H.use(p, 'lunge', dir(p));
      if (d < 4.4 && t > h.act) { p.firing = true; G.weapons.fire?.(p, dir(p)); }
    } else {
      // looks left and right while it walks
      yaw += Math.sin(t * 1.3 + h.turn) * .7;
      if (t > h.rest) { c.x *= .74; c.z *= .74; } else yaw = p.yaw + Math.sin(t * 2) * 1.2;
    }
    const w = Math.hypot(c.x, c.z);
    if (w > .3) H.bump(p, c.x / w, c.z / w);
    // stuck: cut the way out
    if (b.tries > 0) { p.firing = true; H.saw(p); }
    c.x *= .93; c.z *= .93;
  } else {
    const m = G.players.get(D.monster), d = m ? m.p.distanceTo(p.p) : 99;
    if (h.scared && m) {
      const sees = d < 12 && d > 2.2 && ahead(m, p) > .5;
      if (sees && H.able(p.id, 'bat') && !h.flash && Math.random() < dt * 1.4) h.flash = t + .55;
      if (h.flash) {
        // turn round, and into its eyes
        yaw = Math.atan2(p.p.x - m.p.x, p.p.z - m.p.z); pitch = Math.atan2(m.p.y - p.p.y - .4, flat(m.p, p.p)); quick = 15;
        if (t > h.flash) { h.flash = 0; if (d < 14) H.use(p, 'bat', dir(p)); }
      } else if (d > 3 && d < 9 && H.able(p.id, 'peel') && p.ground && ahead(p, m) < -.5 && Math.random() < dt * 1.6) H.use(p, 'peel', null, AT.set(p.p.x + Math.sin(p.yaw) * .9, p.p.y, p.p.z + Math.cos(p.yaw) * .9));
    } else {
      h.flash = 0;
      // slow feet make no noise
      c.slide = false;
      if (p.ground) { c.x *= .66; c.z *= .66; }
      if (Math.hypot(c.x, c.z) < .1) yaw = p.yaw + Math.sin(t * .9 + h.turn) * .5;
    }
  }
  face(p, yaw, pitch, dt, quick);
}
const dir = p => { const k = Math.cos(p.pitch); return V(-Math.sin(p.yaw) * k, Math.sin(p.pitch), -Math.cos(p.yaw) * k); };
function face(p, yaw, pitch, dt, quick = 7) {
  const k = 1 - Math.exp(-quick * dt), off = kit ? kit.turn(p.yaw, yaw) : 0;
  p.yaw = Math.atan2(Math.sin(p.yaw + off * k), Math.cos(p.yaw + off * k));
  p.pitch = clamp(p.pitch + (pitch - p.pitch) * k, -1.4, 1.4);
}
// caught ones float round the monster and say boo
export function ghosts(dt) {
  const H = G.horror, D = H.s, m = G.players.get(D.monster);
  if (!m || D.phase != 'hunt') return;
  for (const p of G.players.values()) {
    if (!p.bot || p.dummy || !G.mine(p) || H.role(p.id) != 'ghost' || now() - (D.free[p.id] ?? -9) < 1.5) continue;
    const h = mem(p.id), near = h.boo - now() < 1.5, a = now() * .4 + h.turn, d = near ? 4 : 13;
    A.set(m.p.x + Math.sin(a) * d, m.p.y + (near ? 1 : 3), m.p.z + Math.cos(a) * d).sub(p.p);
    const l = A.length();
    p.v.lerp(A.multiplyScalar(Math.min(11, l * 1.5) / (l || 1)), 1 - Math.exp(-2 * dt));
    H.drift(p, dt);
    if (Math.hypot(p.v.x, p.v.z) > 1) face(p, Math.atan2(-p.v.x, -p.v.z), 0, dt, 3);
    if (now() > h.boo && m.p.distanceTo(p.p) < 6) { h.boo = now() + rr(13, 24); H.use(p, 'boo'); }
  }
}
export function init(g) { G = g; }
export function reset() { mind.clear(); }
