// What the looks of everybody add to a match: trails behind jetpacks, entrances, dance parties and pets.
//
// Called by main.ts. Runs on every page from what that page sees, nothing is sent and nobody is hurt.
// Careful: its maps are keyed by player id: clear them on 'gone' and in reset(). Nothing of it shows in Horror.
import { wornBy, EXTRA, DANCE_KEYS } from './list.ts';
import { makeTrails, everyOf } from './trails.ts';
import { makeEntries } from './entries.ts';
import { makePet } from './pets.ts';

let G, trails, entries;
const pets = new Map(),
  spare = [],
  due = new Map(),
  hunt = new Map(),
  parties = new Map();
// seconds a pet rests between two goes at somebody, and how near they have to be
const REST = 4,
  SNIFF = 11,
  DOLL = 11;
// trails that make a noise of their own: [sound, seconds between]
const NOISY = { 11: ['ex_guts', 0.7], 12: ['ex_shadow', 1.4] },
  hum = new Map();
const PARTY = ['#ff3d7f', '#ffcb1f', '#4be1ff', '#7cf08a', '#b58cff'];
const hidden = (p) => !!G.powers?.hidden(p);
const floorAt = (x, z, y) => (G.world?.ground ? G.world.ground(x, z, y) : 0);
const sound = (n, p) => G.audio?.play?.(n, { p, vol: 0.6 });

function arrive(d) {
  const p = G.players.get(d.id);
  if (!p || p.dummy || G.mode == 'horror' || !Array.isArray(d.p)) {
    return;
  }
  let [x, y, z] = d.p;
  // without an entrance there is still a hop up, for everybody who can see it
  if (!p.look?.entry) {
    if (p.id === G.me || !hidden(p)) {
      G.audio?.play?.('respawn', { p: { x, y, z }, own: p.id === G.me, vol: 0.8 });
    }
    if (p.id !== G.me && !hidden(p)) {
      G.fx?.ring?.({ x, y: y + 0.2, z }, 3, 0.35, '#fff6e6');
      G.fx?.confetti?.({ x, y: y + 1, z }, 14);
    }
    return;
  }
  const yaw = Number.isFinite(d.yaw) ? d.yaw : p.yaw;
  // mine plays out a few steps ahead of me, where I can see it
  if (p.id === G.me && !p.third) {
    const o = p.p.clone().set(x, y + 1.6, z),
      dir = o.clone().set(-Math.sin(yaw), 0, -Math.cos(yaw));
    const far = Math.min(5.5, (G.world?.ray?.(o, dir, 7)?.t ?? 7) - 1.4);
    if (far < 2.5) {
      return;
    }
    x += dir.x * far;
    z += dir.z * far;
    const f = floorAt(x, z, y + 1);
    if (y - f > 2) {
      return;
    }
    y = f;
    entries.play(p.look.entry, p.id, x, y, z, yaw, sound);
  } else if (!hidden(p)) {
    entries.play(p.look.entry, p.id, x, y, z, yaw + Math.PI, sound);
  }
}
function down(d) {
  const p = G.players.get(d.id),
    by = d.by !== d.id && G.players.get(d.by);
  if (!by) {
    return;
  }
  // their pet runs over to rub it in
  const pet = pets.get(by.id),
    fell = d.p || (p && [p.p.x, p.p.y, p.p.z]);
  if (pet && fell && Math.hypot(fell[0] - by.p.x, fell[2] - by.p.z) < SNIFF) {
    pet.attack({ p: { x: fell[0], y: floorAt(fell[0], fell[2], fell[1] + 0.5), z: fell[2] } });
  } else {
    pet?.cheer();
  }
}
// an earned dance throws its own party
function dance(d) {
  if (G.mode != 'horror' && DANCE_KEYS.includes(d.k) && G.players.get(d.id)) {
    parties.set(d.id, { left: 4, beat: 0, n: 0 });
  }
}
function party(p, dt) {
  const q = parties.get(p.id);
  if (!q) {
    return;
  }
  // moving or dying ends it, as the dance ends
  if ((q.left -= dt) <= 0 || !p.alive || hidden(p) || Math.hypot(p.v.x, p.v.z) > 2) {
    return void parties.delete(p.id);
  }
  if ((q.beat -= dt) > 0) {
    return;
  }
  q.beat = 0.5;
  const c = PARTY[q.n++ % PARTY.length];
  G.fx?.ring?.({ x: p.p.x, y: p.p.y + 0.15, z: p.p.z }, 3.4, 0.4, c);
  if (q.n % 2) {
    G.fx?.confetti?.({ x: p.p.x, y: p.p.y + 3, z: p.p.z }, 18);
  }
}
// a pet never gives away somebody behind a wall
const eye = { x: 0, y: 0, z: 0 };
function inSight(p, q) {
  if (!G.world?.ray) {
    return true;
  }
  eye.x = p.p.x;
  eye.y = p.p.y + 2.3;
  eye.z = p.p.z;
  const dir = p.p.clone().set(q.p.x - eye.x, q.p.y + 1.5 - eye.y, q.p.z - eye.z),
    far = dir.length();
  return !G.world.ray(eye, dir.divideScalar(far || 1), far);
}
// who its pet would go for: the nearest enemy in reach that can be seen
function foeOf(p) {
  let best = null,
    near = SNIFF;
  const coop = G.mode == 'zombie';
  for (const q of G.targets()) {
    if (
      q === p ||
      !q.alive ||
      (coop && !q.zombie) ||
      hidden(q) ||
      (!coop && G.variants?.foe && !G.variants.foe(p, q))
    ) {
      continue;
    }
    const d = Math.hypot(q.p.x - p.p.x, q.p.z - p.p.z);
    if (d < near && Math.abs(q.p.y - p.p.y) < 4 && inSight(p, q)) {
      near = d;
      best = q;
    }
  }
  return best;
}
function part(id) {
  const q = pets.get(id);
  if (!q) {
    return;
  }
  G.scene.remove(q.g);
  (spare[q.kind] ||= []).push(q);
  pets.delete(id);
}
function follow(p, dt) {
  const kind = p.look.pet | 0;
  let q = pets.get(p.id);
  if (q && (q.kind != kind || G.mode == 'horror')) {
    part(p.id);
    q = null;
  }
  if (!kind || G.mode == 'horror') {
    return;
  }
  if (!q) {
    q = spare[kind]?.pop() || makePet(kind);
    q.reset();
    pets.set(p.id, q);
    G.scene.add(q.g);
  }
  q.g.visible = p.alive && !hidden(p) && !G.vehicles?.of?.(p.id) && !G.replay?.on;
  if (!q.g.visible) {
    q.reset();
    return;
  }
  const wait = (hunt.get(p.id) ?? 2) - dt;
  hunt.set(p.id, wait);
  if (wait <= 0 && !q.busy) {
    const foe = foeOf(p);
    if (foe) {
      q.attack(foe);
    }
    hunt.set(p.id, foe ? REST + Math.random() * 3 : 0.5);
  }
  // mine runs a little ahead and to the side, where I see it now and then. Others have theirs at the heel
  const mine = p.id === G.me && !p.third,
    ahead = mine ? 3.2 : -1,
    side = mine ? 2.1 : 1.1;
  const s = Math.sin(p.yaw),
    c = Math.cos(p.yaw),
    still = Math.hypot(p.v.x, p.v.z) < 0.4 && Math.abs(p.v.y) < 1;
  let x = p.p.x - s * ahead + c * side,
    z = p.p.z - c * ahead - s * side,
    y = floorAt(x, z, p.p.y + 1.2);
  // no floor beside it, or a wall: stay with the friend
  if (p.p.y - y > 3 || G.world?.solid?.(x, p.p.y + 0.5, z)) {
    x = p.p.x + s;
    z = p.p.z + c;
    y = p.p.y;
  }
  // is its friend looking at it? The doll minds, and turns to face them
  const dx = q.g.position.x - p.p.x,
    dz = q.g.position.z - p.p.z,
    far = Math.hypot(dx, dz) || 1;
  q.seen = -(dx * s + dz * c) / far > 0.88;
  q.update(dt, x, y, z, still, kind == DOLL ? Math.atan2(-dx, -dz) : Math.atan2(-s, -c));
}
function smoke(p, dt) {
  const kind = p.look.trail | 0;
  if (
    G.mode == 'horror' ||
    !kind ||
    !p.alive ||
    (p.move != 'jet' && p.move != 'slide' && p.move != 'slam' && !p.jet) ||
    hidden(p) ||
    G.vehicles?.of?.(p.id)
  ) {
    return;
  }
  let t = (due.get(p.id) || 0) - dt;
  if (t <= 0) {
    t = everyOf(kind);
    const sc = p.scale || 1,
      s = Math.sin(p.yaw),
      c = Math.cos(p.yaw),
      low = p.id === G.me && !p.third ? -0.2 : 1.1;
    trails.emit(kind, p.p.x + s * 0.8 * sc, p.p.y + low * sc, p.p.z + c * 0.8 * sc, s * 1.5, c * 1.5, p.yaw, sc);
  }
  due.set(p.id, t);
  const n = NOISY[kind];
  if (n && G.time > (hum.get(p.id) || 0)) {
    hum.set(p.id, G.time + n[1]);
    G.audio?.play?.(n[0], { p: p.p, vol: p.id === G.me ? 0.2 : 0.4 });
  }
}

/** Wire events and G.extras. */
export function init(g) {
  G = g;
  trails = makeTrails(G.scene);
  entries = makeEntries(G.scene, () => G.fx);
  // off(id): where monkes.js draws one who is just arriving, or null
  G.extras = { off: (id) => entries.off(id), worn: () => wornBy(G.save.data), kinds: EXTRA };
  G.on('spawn', arrive);
  G.on('die', down);
  // pets count a zombie too
  G.on('zdie', down);
  G.on('emote', dance);
  G.on('gone', (d) => {
    part(d.id);
    due.delete(d.id);
    hunt.delete(d.id);
    parties.delete(d.id);
    entries.drop(d.id);
  });
}
/** New match: pets away, trails cleared. */
export function reset() {
  for (const id of [...pets.keys()]) {
    part(id);
  }
  // not the entrances: rules.js has already sent the first spawns. Those of the last match went with 'gone'
  due.clear();
  hunt.clear();
  parties.clear();
  trails.clear();
}
/** Every frame. */
export function update(g, dt) {
  if (G.mode == 'menu' || !dt) {
    return;
  }
  for (const p of G.players.values()) {
    if (p.dummy || !p.look) {
      continue;
    }
    follow(p, dt);
    smoke(p, dt);
    party(p, dt);
  }
  trails.update(dt);
  entries.update(dt);
}
