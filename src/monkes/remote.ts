// Players that somebody else simulates: snap() stores their snapshots, follow() plays them back DELAY seconds late with
// a short guess ahead, heard() makes their footsteps, jumps and landings (my own sounds come from player.ts).
// Only for players where G.mine(p) is false. The buffer is cleared on spawn and on a jump of more than 9 metres.
import { clamp } from '../core.ts';
import { G, now, KEEP, DELAY, EXTRA, play } from './common.ts';
import { get } from './body.ts';

// ---------- remote players ----------
const num = (x, d) => (Number.isFinite(x) ? x : d);
// one snapshot, from net.ts
export function snap(id, s) {
  const p = G.players.get(id);
  if (!p || G.mine(p) || !s) {
    return;
  }
  const m = get(p),
    b = m.buf,
    t0 = now(),
    t = num(s.t, t0),
    off = t0 - t;
  // somebody else simulates them now: his clock is another one, and old snapshots say nothing
  if (m.from !== p.owner) {
    m.from = p.owner;
    b.length = 0;
    m.off = null;
  }
  // the smallest delay seen is the real clock difference. It may creep up slowly if the route gets longer
  if (m.off == null || Math.abs(off - m.off) > 3) {
    b.length = 0;
    m.off = off;
  } else if (off < m.off) {
    m.off = off;
  } else {
    m.off += Math.min(0.002, (off - m.off) * 0.02);
  }
  const last = b[b.length - 1];
  if (last && t <= last.t) {
    return;
  }
  const P = Array.isArray(s.p) ? s.p : [],
    W = Array.isArray(s.v) ? s.v : [];
  const x = num(P[0], p.p.x),
    y = num(P[1], p.p.y),
    z = num(P[2], p.p.z);
  if (last && Math.hypot(x - last.x, y - last.y, z - last.z) > 9) {
    b.length = 0;
    m.fresh = true;
  }
  const o = b.length >= KEEP ? b.shift() : {};
  o.t = t;
  o.x = x;
  o.y = y;
  o.z = z;
  o.vx = num(W[0], 0);
  o.vy = num(W[1], 0);
  o.vz = num(W[2], 0);
  o.yaw = num(s.yaw, p.yaw);
  o.pitch = clamp(num(s.pitch, p.pitch), -1.57, 1.57);
  o.move = s.move;
  o.ground = s.ground;
  o.jet = s.jet;
  o.firing = s.firing;
  o.steer = s.steer;
  b.push(o);
}
const TAU = Math.PI * 2;
const turn = (a, b, k) => a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * k;
// every frame before drawing: writes the player position that aiming hits
export function follow(m, p) {
  const b = m.buf,
    t = now() - m.off - DELAY;
  while (b.length > 2 && b[1].t <= t) {
    b.shift();
  }
  const q = b[0],
    n = b[1] || q,
    late = t - n.t;
  let s = q;
  if (late > 0) {
    // nothing newer yet: keep gliding for a moment, then stop
    s = n;
    const k = Math.min(late, EXTRA);
    p.p.set(s.x + s.vx * k, s.y + s.vy * k, s.z + s.vz * k);
    if (late > 0.6) {
      p.v.set(0, 0, 0);
    } else {
      p.v.set(s.vx, s.vy, s.vz);
    }
    p.yaw = s.yaw;
    p.pitch = s.pitch;
  } else {
    const k = n === q ? 0 : clamp((t - q.t) / (n.t - q.t), 0, 1);
    p.p.set(q.x + (n.x - q.x) * k, q.y + (n.y - q.y) * k, q.z + (n.z - q.z) * k);
    p.v.set(q.vx + (n.vx - q.vx) * k, q.vy + (n.vy - q.vy) * k, q.vz + (n.vz - q.vz) * k);
    p.yaw = turn(q.yaw, n.yaw, k);
    p.pitch = q.pitch + (n.pitch - q.pitch) * k;
    if (k > 0.5) {
      s = n;
    }
  }
  if (s.move !== undefined) {
    p.move = s.move;
  }
  if (s.ground !== undefined) {
    p.ground = !!s.ground;
  }
  if (s.jet !== undefined) {
    p.jet = !!s.jet;
  }
  if (s.firing !== undefined) {
    p.firing = !!s.firing;
  }
  if (s.steer !== undefined) {
    p.steer = num(s.steer, 0);
  }
}
// what others hear of somebody moving. My own come from src/player.ts
export function heard(m, p, move, raw) {
  if (move == 'ride') {
    m.grounded = null;
    m.fall = 0;
    return;
  }
  const ground = move != 'jet' && !!p.ground;
  m.jetT = (m.jetT || 0) - raw;
  if ((move == 'jet' || move == 'slide') && m.jetT <= 0) {
    m.jetT = 0.16;
    play(move, { p: m.vis, vol: move == 'jet' ? 0.45 : 0.6 });
  }
  if (m.grounded === true && !ground && p.v.y > 3 && move != 'jet') {
    play('jump', { p: m.vis, vol: 0.5 });
  }
  if (m.grounded === false && ground && m.fall > 9 && move != 'slam') {
    play('land', { p: m.vis, vol: clamp(m.fall / 30, 0.2, 0.8) });
  }
  m.fall = ground ? 0 : Math.max(m.fall || 0, -p.v.y);
  m.grounded = ground;
}
