// Moving a banana: taking posts away, dropping it, flying home, scattering when it falls. send() is the host's `hb`.
import { arr } from '../../core.ts';
import { made, wall, N, X, setMade, HOME, base, G, T, ban, FLY, DOWN } from './state.ts';

// Removes the posts a base added to the map
export function unpost() {
  const posts = made?.map?.posts;
  for (const w of wall) {
    for (let i = 0; i < N; i++) {
      const j = w.posts[i] && posts ? posts.indexOf(w.posts[i]) : -1;
      if (j >= 0) {
        posts.splice(j, 1);
      }
      w.posts[i] = null;
    }
  }
}
// Removes everything that was built, before a rebuild and in stop()
export function drop() {
  if (!made) {
    return;
  }
  unpost();
  for (const o of made.own) {
    o.dispose();
  }
  made.blocks.dispose();
  made.inks.dispose();
  X.layer.clear();
  setMade(null);
}

// ---------- the host ----------
export function send(t, s, id, at) {
  X.send('hb', { i: t, n: s, ...(id != null && { a: id }), p: arr(at) });
}
// Host: the banana returns to its base
export const goHome = (t) => send(t, HOME, null, base[t]);
// it pops out of their hands and lands a few steps away: a scramble for both sides
function scatter(at) {
  const W = G.world,
    B = W.bounds,
    start = Math.random() * Math.PI * 2;
  for (let i = 0; i < 8; i++) {
    const a = start + (i * Math.PI) / 4,
      r = 2.5 + Math.random() * 2.5,
      x = at.x + Math.cos(a) * r,
      z = at.z + Math.sin(a) * r;
    const y = W.float(x, z, at.y + 1.5);
    if (
      Math.abs(x) < B.x - 1 &&
      Math.abs(z) < B.z - 1 &&
      Math.abs(y - at.y) < 2.5 &&
      !W.hazard?.(x, y, z) &&
      W.free(T.set(x, y + 0.02, z), 0.6, 1.5)
    ) {
      return T.set(x, y, z);
    }
  }
  return T.set(at.x, W.float(at.x, at.z, at.y + 0.6), at.z);
}
// Host: the carrier lost it, it lands or flies home
export function fall(t, from) {
  const at = scatter(from);
  if (at.y < -5 || !isFinite(at.y) || G.world.hazard?.(at.x, at.y, at.z) || at.y < (G.world.map?.flood?.() || 0)) {
    return goHome(t);
  }
  ban[t].air = FLY;
  send(t, DOWN, null, at);
}
