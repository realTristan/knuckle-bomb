// Horror: where everything and everybody is put. All of it comes out of D.seed and the map, so every screen works out the
// same places and nothing has to be sent.
// Called by rounds.ts at the start of a round (places, things, settle) and by events and guns when something is taken.
// Careful: use rng(D.seed + something), never Math.random, or screens disagree. settle() for a player of my own spawns him,
// for others it only forgets the old network track.
import { G, D, flat, FIRST, GUNS } from './state.ts';
import { V, rng, arr } from '../core.ts';

// ---------- places, worked out from the seed, so they are the same on every screen ----------
function stand(s) {
  const y = G.world.ground?.(s.x, s.z, s.y + 1);
  return V(s.x, isFinite(y) ? y : s.y, s.z);
}
function shuffle(l, r) {
  for (let i = l.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}
// Where everybody starts this round.
export function places() {
  const W = G.world,
    r = rng(D.seed),
    all = W.spawns?.length ? W.spawns : [V(0, 0, 12), V(0, 0, -12)],
    l = W.map?.lairs?.length ? W.map.lairs : all;
  const lair = l[(r() * l.length) | 0],
    far = shuffle(
      [...all].sort((a, b) => flat(b, lair) - flat(a, lair)).slice(0, Math.max(3, Math.ceil(all.length * 0.6))),
      r,
    );
  let i = 0;
  for (const id of [...D.ids].sort()) {
    const s = id === D.monster ? lair : far[i % far.length],
      again = id === D.monster ? 0 : Math.floor(i / far.length),
      a = i * 2.4;
    if (id !== D.monster) {
      i++;
    }
    const p = stand(again ? V(s.x + Math.cos(a) * 1.4, s.y, s.z + Math.sin(a) * 1.4) : s);
    D.spots[id] = { p: arr(p), yaw: s.yaw ?? Math.atan2(s.x, s.z) };
  }
}
// batteries and peels lie where the map says, or where crates, power ups and players come down on maps that say nothing
export function things() {
  const W = G.world,
    r = rng(D.seed + 7),
    own = W.map?.things,
    l = [];
  for (const s of own?.length ? own : [...(W.crates || []), ...(W.spots?.power || []), ...(W.spawns || [])]) {
    const p = stand(s);
    if (
      W.hazard?.(p.x, p.y, p.z) ||
      p.y - (W.map?.deep || -9) < 0 ||
      l.some((q) => flat(q, p) < 5) ||
      D.jobs.some((q) => flat(q.p, p) < 2.5)
    ) {
      continue;
    }
    l.push(p);
  }
  shuffle(l, r);
  D.items = l.slice(0, 12).map((p, i) => ({ p, k: i % 2 ? 'peel' : 'bat', back: 0 }));
  D.ground = l.length >= 18 ? l.slice(12) : l;
  if (l.length) {
    for (const s of FIRST) {
      const q = { k: 'gun', t: 0, back: D.at + s, up: false };
      place(q, D.items.length);
      D.items.push(q);
    }
  }
}
// which gun it is and where it lies the t-th time it turns up: the same on every page, and never twice in a row in one place
export function place(q, i) {
  const own = D.ground.filter((p, j) => j % 3 == i % 3),
    l = own.length ? own : D.ground,
    names = Object.keys(GUNS);
  let at = 0;
  for (let t = 0; t <= q.t; t++) {
    const r = rng(D.seed + i + t * 977),
      skip = t ? 1 : 0;
    q.w = names[(r() * names.length) | 0];
    at = (at + skip + ((r() * (l.length - skip)) | 0)) % l.length;
  }
  q.p = l[at];
  q.n = GUNS[q.w][0];
}
// Put a player at the start place of the round.
export function settle(p) {
  const s = D?.spots[p.id];
  if (p.net) {
    p.net.buf.length = 0;
    if (p.net.track) {
      p.net.track.ok = null;
    }
  }
  if (s) {
    return G.local('spawn', { id: p.id, ...s });
  }
  const l = G.world?.spawns || [],
    q = l.length ? stand(l[(Math.random() * l.length) | 0]) : V(0, 0, 8);
  G.local('spawn', { id: p.id, p: arr(q), yaw: Math.atan2(q.x, q.z) });
}
// out of the world: back to where the round began, a little dizzy. Falling catches nobody
export function putBack(p) {
  const s = D.spots[p.id]?.p || arr(stand(G.world.spawns[0]));
  if (p.id === G.me) {
    G.player.teleport(V(...s), p.yaw);
  } else {
    p.p.fromArray(s);
    p.v.set(0, 0, 0);
  }
  p.stun = 1;
}
