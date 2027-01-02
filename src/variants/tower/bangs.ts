// Every page: timed explosions, a floor dropping, the whole tower, and the end of the map.
import { PAL } from '../../core.ts';
import { later, G, inZone, T, flying, A, R, X } from './state.ts';

// ---------- bangs ----------
function boom(x, y, z, r, seed, wait) {
  later.push({ at: G.time + wait, p: [x, Math.max(0, y), z], r, s: seed });
}
// Sets off the timed explosions that are due
export function runLater() {
  for (let i = later.length; i--;) {
    const q = later[i];
    if (G.time < q.at) {
      continue;
    }
    later.splice(i, 1);
    G.local('boom', { p: q.p, r: q.r, w: null, by: null, s: q.s });
  }
}
// whoever stands on it flies. It throws and stings, it never splats
function fling(wide) {
  for (const p of G.players.values()) {
    if (!p.alive || p.dummy || !G.mine(p) || !inZone(p.p, wide)) {
      continue;
    }
    const x = p.p.x - T.p.x,
      z = p.p.z - T.p.z,
      l = Math.hypot(x, z) || 1;
    flying.delete(p.id);
    if (p.hp > 25) {
      G.rules.hit(p, 20, { w: 'tower' });
    }
    A.set((x / l) * 11, 15, (z / l) * 11);
    if (p.id == G.me && G.player?.knock) {
      G.player.knock(A);
    } else {
      p.v.add(A);
      p.ground = false;
    }
  }
}
// one floor: the middle and four sides. All of it: the same again, all the way down
export function blow(all, seed) {
  const { x, z } = T.p,
    levels = all ? 3 : 1;
  for (let l = 0; l < levels; l++) {
    const y = T.top - 0.8 - l * 5;
    if (l && y < 0) {
      break;
    }
    boom(x, y, z, all ? 6 : 4.5, seed + l * 10, l * 0.22);
    for (let i = 0; i < 4; i++) {
      boom(
        x + Math.cos((i * Math.PI) / 2 + 0.5) * 3.8,
        y,
        z + Math.sin((i * Math.PI) / 2 + 0.5) * 3.8,
        all ? 5 : 4,
        seed + l * 10 + i + 1,
        l * 0.22 + 0.06 * (i + 1),
      );
    }
  }
  A.set(x, T.top + 0.5, z);
  G.fx?.ring?.(A, R * 3, 0.6, PAL.orange, 1);
  G.fx?.shake?.(0.5);
  G.audio?.play?.('bigboom', { p: A });
  fling(all ? 5 : 2.5);
}
// the end of the game takes everything with it
export function finale(seed) {
  const r = X.rng(seed),
    B = G.world.bounds;
  G.world.flatten?.(seed);
  for (let i = 0; i < 18; i++) {
    boom((r() * 2 - 1) * B.x * 0.6, r() * 9, (r() * 2 - 1) * B.z * 0.6, 4 + r() * 2, seed + i, 0.15 + i * 0.14);
  }
  if (T.n) {
    blow(true, seed + 99);
  }
  G.fx?.flash?.(PAL.cream, 0.5);
  G.fx?.shake?.(0.8);
  G.audio?.play?.('chaos', { own: 1 });
}
