// Host only: where the next tower is (`tmark`). Also works on a flat map or when all is rubble.
import { V, arr } from '../../core.ts';
import { G, X, T, flatTo } from './state.ts';
import { padsFor } from './pads.ts';

// ---------- where the next one goes ----------
function sites() {
  const W = G.world,
    B = W.bounds,
    all = [];
  for (let x = 5 - B.x; x < B.x - 4; x += 2) {
    for (let z = 5 - B.z; z < B.z - 4; z += 2) {
      const y = W.ground(x, z, 40);
      if (
        y >= 3.5 &&
        y < 32 &&
        Math.abs(W.ground(x + 1.2, z, y + 0.6) - y) < 1.1 &&
        Math.abs(W.ground(x, z + 1.2, y + 0.6) - y) < 1.1
      ) {
        all.push(V(x, y, z));
      }
    }
  }
  all.sort((a, b) => b.y - a.y || a.x - b.x || a.z - b.z);
  const out = [];
  const small = [];
  for (const e of all) {
    if (out.length + small.length >= 10) {
      break;
    }
    if (![...out, ...small].every((o) => Math.hypot(o.x - e.x, o.z - e.z) > 14)) {
      continue;
    }
    const q = X.centre(e);
    // a post or a mast is no tower, unless there is nothing else, see next()
    if (out.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > 10)) {
      (q.room == 1 || q.room == 2 ? small : out).push(q);
    }
  }
  return [...out, ...small];
}
// Host: picks the next place and says it (`tmark`)
export function next() {
  let best = null,
    top = -1e9;
  for (const q of sites()) {
    const far = T.n ? flatTo(q.x, q.z) : 30 - Math.hypot(q.x, q.z);
    if (T.n && far < 10) {
      continue;
    }
    // several ways up count for more than height
    const s =
      Math.min(far, 30) +
      q.y * 0.5 +
      padsFor(q, q.y).length * 8 -
      (q.room == 1 || q.room == 2 ? 70 : 0) +
      Math.random() * 10;
    if (s > top) {
      top = s;
      best = q;
    }
  }
  // a flat map, or nothing left standing: any other good place on the ground
  if (!best) {
    const s = X.spot('mid').filter((q) => !T.n || flatTo(q.x, q.z) > 10);
    best = s[(Math.random() * Math.min(5, s.length)) | 0] || X.spot('mid')[0];
  }
  X.send('tmark', { p: arr(best), n: T.n + 1, v: [+G.time.toFixed(2)] });
}
