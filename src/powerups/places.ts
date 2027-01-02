// Where power ups appear and who gets them. Runs on the host only (except stand(), the practice row, and clearPlates).
// The host says 'pow' {i, id, g, k, p, t}: slot i now holds kind k at p in t seconds, and id picked up kind g.
// Owns: the list of places of the map (spots), the bag that kinds are dealt from, the practice pedestals.
// Careful: a new map is noticed by spotsOf; bag and spots are forgotten on reset.
import { G, V, rr } from '../core.ts';
import { A, items, arr, shared, MOST, P, BACK, REACH, STAYS } from './state.ts';
import { POWERS, KINDS } from '../powers.ts';
import { grant } from './grant.ts';
import { Batch, mats } from '../world/build.ts';

let plates;

let spots = null;

let spotsOf = null;

let bag = [];

// ---------- places ----------
// the map's own, or good standing places far from each other, every third one up in the air
function places() {
  const W = G.world;
  if (spots && spotsOf === W.map) {
    return spots;
  }
  const own = W.spots.power;
  if (own?.length >= 6) {
    spotsOf = W.map;
    return (spots = own);
  }
  const open = (G.bots?.nav?.nodes || []).filter((n) => W.free(A.set(n.x, n.y + 0.05, n.z)));
  if (!open.length) {
    return own?.length ? own : W.crates || [];
  }
  const out = [],
    far = new Array(open.length).fill(1e9);
  let at = (Math.random() * open.length) | 0;
  for (let n = 0; n < 15; n++) {
    const q = open[at],
      p = V(q.x, q.y, q.z);
    if (n % 3 == 2 && W.free(A.set(q.x, q.y + 3, q.z)) && W.free(A.set(q.x, q.y + 5, q.z))) {
      p.y += 4;
    }
    out.push(p);
    let best = -1;
    open.forEach((o, i) => {
      far[i] = Math.min(far[i], Math.hypot(o.x - q.x, (o.y - q.y) * 1.3, o.z - q.z));
      if (far[i] > best) {
        best = far[i];
        at = i;
      }
    });
  }
  spotsOf = W.map;
  return (spots = out);
}

function deal() {
  const may = G.powers.allowed().filter((k) => Object.hasOwn(POWERS, k)),
    out = new Set([...items.values()].map((o) => o.k));
  bag = bag.filter((k) => may.includes(k));
  if (!bag.length) {
    bag = [...may].sort(() => Math.random() - 0.5);
  }
  // not two of a kind at once while there is another
  return bag.splice(
    Math.max(
      0,
      bag.findIndex((k) => !out.has(k)),
    ),
    1,
  )[0];
}

// host: slot i gets something new somewhere else. id took what was there
function next(i, wait, id = null) {
  // not under the lava of a map
  const over = G.world.map?.flood?.() || 0,
    old = items.get(i),
    list = places().filter((s) => s.y >= over),
    k = deal();
  if (!k || !list.length) {
    return;
  }
  let best = null,
    top = -1;
  for (let n = 0; n < 5; n++) {
    const s = list[(Math.random() * list.length) | 0];
    let d = 99;
    for (const o of items.values()) {
      d = Math.min(d, o.p.distanceTo(s));
    }
    if (d > top) {
      top = d;
      best = s;
    }
  }
  G.send('pow', { i, id, g: id ? old.k : null, k, p: arr(best), t: +wait.toFixed(1) });
}

// host: a broken machine gives one out. It is one of the usual ones, moved here
export function drop(at) {
  if (!G.isHost || !shared() || G.phase != 'play') {
    return;
  }
  const k = deal();
  if (!k) {
    return;
  }
  let i = 0;
  while (i < MOST && items.has(i)) {
    i++;
  }
  if (i == MOST) {
    i = (Math.random() * MOST) | 0;
  }
  G.send('pow', { i, id: null, g: null, k, p: arr(at), t: 0.6 });
}

// host: item i goes to somebody who did not walk to it, a fetching monkey
export function give(i, id) {
  const o = items.get(i),
    q = P(id);
  if (!G.isHost || !o || !q?.alive || G.time < o.at) {
    return;
  }
  if (G.mode == 'match') {
    next(i, rr(...BACK), id);
    G.rules?.addScore?.(id, 1, 'power');
  } else {
    grant(q, o.k);
    o.at = G.time + 3;
    o.t = 0;
  }
}

const touches = (q, p) =>
  q.alive &&
  Math.hypot(q.p.x - p.x, q.p.z - p.z) < REACH + q.r * q.scale &&
  p.y > q.p.y - 1.9 &&
  p.y < q.p.y + q.h * q.scale + 0.9;

export function host() {
  const match = shared();
  if (match) {
    const n = Math.min(MOST, Math.ceil(places().length * 0.6));
    for (let i = 0; i < n; i++) {
      if (!items.has(i)) {
        next(i, 3 + i * 1.5);
      }
    }
  }
  for (const o of [...items.values()]) {
    if (G.time < o.at) {
      continue;
    }
    // nobody can get there or wants it
    if (
      match &&
      (G.time - o.at > STAYS + o.i * 3 || (G.world.map?.flood && G.world.hazard(o.p.x, o.p.y, o.p.z, G.time)))
    ) {
      next(o.i, 1);
      continue;
    }
    A.copy(o.p).y += 1.2;
    for (const q of G.players.values()) {
      // a car picks one up for whoever drives it. A heart nobody needs stays
      const car = G.vehicles?.of?.(q.id);
      if (
        q.dummy ||
        G.zombies?.isDown(q) ||
        !(car
          ? q.alive && Math.hypot(car.p.x - A.x, car.p.z - A.z) < car.r + 1 && Math.abs(car.p.y - o.p.y) < 3
          : touches(q, A))
      ) {
        continue;
      }
      if (o.k == 'heal' && q.hp >= q.maxHp && !q.st?.burn) {
        continue;
      }
      if (match) {
        next(o.i, rr(...BACK), q.id);
        G.rules?.addScore?.(q.id, 1, 'power');
      } else {
        grant(q, o.k);
        o.at = G.time + 3;
        o.t = 0;
      }
      break;
    }
  }
}

// practice: one of each in a row, on free ground near the start and out of the way of everything else there
export function stand() {
  const W = G.world,
    from = W.spawns[0] || V(),
    bx = W.bounds.x - 1.5,
    bz = W.bounds.z - 1.5,
    n = KINDS.length,
    GAP = 2.2,
    busy = [...W.spawns, ...W.crates, ...W.pads.map((p) => p.p)];
  for (const s of Object.values(W.spots)) {
    for (const q of Array.isArray(s) ? s : [s]) {
      busy.push(...(q.a ? [q.a, q.b] : [q.p || q]));
    }
  }
  const row = (x, z, dx, dz) => KINDS.map((_, i) => V(x + dx * GAP * i, 0, z + dz * GAP * i));
  const open = (p) =>
    Math.abs(p.x) > 7 &&
    Math.abs(p.x) < bx &&
    Math.abs(p.z) < bz &&
    W.free(A.set(p.x, 0.05, p.z), 1, 3) &&
    busy.every((q) => q.y > 3 || Math.hypot(q.x - p.x, q.z - p.z) > 3);
  let best = null,
    near = 1e9;
  for (let x = -bx; x < bx; x++) {
    for (let z = -bz; z < bz; z++) {
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
      ]) {
        const l = Math.hypot(x + (dx * GAP * n) / 2 - from.x, z + (dz * GAP * n) / 2 - from.z);
        if (l < near) {
          const r = row(x, z, dx, dz);
          if (r.every(open)) {
            near = l;
            best = r;
          }
        }
      }
    }
  }
  // each on a little pedestal in its colour, all of them one mesh
  const b = new Batch();
  clearPlates();
  (best || (W.spots.power || W.crates).slice(0, n)).forEach((p, i) => {
    items.set(i, { i, k: KINDS[i], p: p.clone(), at: 0, t: 0 });
    b.thing('match_plate', p.x, p.y, p.z, 0, 1, POWERS[KINDS[i]].c);
  });
  G.scene.add((plates = b.mesh(mats.decor)));
}

export function clearPlates() {
  if (!plates) {
    return;
  }
  plates.removeFromParent();
  plates.geometry.dispose();
  plates.children[0]?.geometry.dispose();
  plates = null;
}

// a new match: nothing of the places of the last one is kept
export function forgetPlaces() {
  bag = [];
  spots = spotsOf = null;
}
