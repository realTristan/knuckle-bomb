// Where things stand: open ground for the machine, the trap places (and for the way out and the secret, which ask here).
// Every page works the same places out from the map at the start of a run; a late joiner takes the host's (restore).
// Careful: a spot must be free, under the sky, off train tracks and away from posts, props, gates and cars.
import { V } from '../../core.ts';
import { G, Place, UP, W, api, st } from './state.ts';

// ---------- places ----------
// open ground at the height of the start, under the sky, away from things. The same on every page at the start of a game
export function place(used, r0, r1, like) {
  const h = api.hold(),
    m = W().map,
    up = V(),
    posts = m.posts || [],
    cars = (G.vehicles?.list || []).map((v) => v.home);
  let best = null,
    top = -1;
  for (let r = r0; r <= r1; r += 1.5) {
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996 + r,
        x = h.x + Math.cos(a) * r,
        z = h.z + Math.sin(a) * r;
      if (Math.abs(x) > W().bounds.x - 3 || Math.abs(z) > W().bounds.z - 3 || m.shut?.(x, z)) {
        continue;
      }
      const y = W().ground(x, z, h.y + 1.5);
      if (
        Math.abs(y - h.y) > 0.7 ||
        used.some((u) => Math.hypot(u.x - x, u.z - z) < 5) ||
        cars.some((c) => Math.hypot(c.x - x, c.z - z) < 12)
      ) {
        continue;
      }
      if (
        ![
          [0, 0],
          [1.2, 0],
          [-1.2, 0],
          [0, 1.2],
          [0, -1.2],
        ].every(
          ([dx, dz]) =>
            W().free(up.set(x + dx, y + 0.05, z + dz)) && Math.abs(W().ground(x + dx, z + dz, y + 1) - y) < 0.5,
        )
      ) {
        continue;
      }
      if (
        posts.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 1.4) ||
        (m.props || []).some((q) => Math.hypot(q.x - x, q.z - z) < 2.2)
      ) {
        continue;
      }
      if ((m.gates || []).some((g) => Math.hypot(g.p.x - x, g.p.z - z) < 3.5) || W().ray(up.set(x, y + 1, z), UP, 25)) {
        continue;
      }
      if (m.trains && onTrack(m.trains, x, y, z)) {
        continue;
      }
      const v = V(x, y, z) as Place;
      v.yaw = Math.atan2(x - h.x, z - h.z);
      if (!like) {
        return v;
      }
      const s = like(v);
      if (s > top) {
        top = s;
        best = v;
      }
    }
  }
  return best;
}
// would a train run through something that stands here? Trains come by the clock, so ask over a long stretch of it
function onTrack(T, x, y, z) {
  for (let t = 0; t < 100; t += 0.4) {
    for (const dz of [-1.2, 0, 1.2]) {
      if (T.at(x, y, z + dz, t)) {
        return true;
      }
    }
  }
  return false;
}
// what a map gives: a Vector3 with .yaw, or { p, yaw }
export function spotOf(q): Place | null {
  const p = q?.isVector3 ? q : q?.p || q;
  if (!p || !Number.isFinite(p.x + p.y + p.z)) {
    return null;
  }
  const v = V(p.x, p.y, p.z) as Place;
  v.yaw = Number.isFinite(q.yaw) ? q.yaw : Math.atan2(p.x - api.hold().x, p.z - api.hold().z);
  return v;
}
// room to walk up, buy and leave. Turns the front to the side with the most of it, rather to the start than away
function room(v) {
  const h = api.hold(),
    up = V(),
    clear = Array.from({ length: 12 }, (_, i) => {
      let n = 0;
      for (const r of [2, 3.5, 5]) {
        const x = v.x + Math.sin((i * Math.PI) / 6) * r,
          z = v.z + Math.cos((i * Math.PI) / 6) * r,
          y = W().ground(x, z, v.y + 1);
        if (Math.abs(y - v.y) > 0.3 || !W().free(up.set(x, y + 0.05, z))) {
          break;
        }
        n++;
      }
      return n;
    });
  let top = -1;
  for (let i = 0; i < 12; i++) {
    const yaw = (i * Math.PI) / 6,
      s =
        [-2, -1, 0, 0, 1, 2].reduce((q, d) => q + clear[(i + d + 12) % 12], 0) * 2 +
        Math.cos(yaw - Math.atan2(h.x - v.x, h.z - v.z)) * 3;
    if (s > top) {
      top = s;
      v.yaw = yaw + Math.PI;
    }
  }
  return 60 + top * 2 + clear.reduce((a, b) => a + b) - Math.hypot(h.x - v.x, h.z - v.z) * 0.8;
}
/** Finds where the machine and the traps stand. */
export function places() {
  const m = W().map,
    h = api.hold();
  if (!st.at) {
    st.at = spotOf(m.shop) || place([h], 6, 22, room) || Object.assign(V(h.x, h.y, h.z + 6), { yaw: 0 });
  }
  st.slots = st.given || (m.traps || []).map(spotOf).filter(Boolean).slice(0, 12);
  // between the ways in and the start
  for (let i = 0; !st.given && st.slots.length < 6 && i < 6; i++) {
    const want = (i * Math.PI) / 3,
      p = place(
        [h, st.at, ...st.slots],
        7,
        20,
        (q) =>
          -Math.abs(
            Math.atan2(
              Math.sin(Math.atan2(q.z - h.z, q.x - h.x) - want),
              Math.cos(Math.atan2(q.z - h.z, q.x - h.x) - want),
            ),
          ) *
            6 -
          Math.hypot(q.x - h.x, q.z - h.z) * 0.2 +
          30,
      );
    if (p) {
      st.slots.push(p);
    }
  }
}
/** Where the machine is. */
export const spot = () => st.at;
/** Spots already used, so others keep away. */
export const taken = () => [api.hold(), st.at, ...st.slots].filter(Boolean);
