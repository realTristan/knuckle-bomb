// What the looks of everybody add to a match: trails behind jetpacks, stamps on the floor, entrances and pets.
import { wornBy, EXTRA } from './list.js';
import { makeTrails, everyOf } from './trails.js';
import { makeStamps } from './stamps.js';
import { makeEntries } from './entries.js';
import { makePet } from './pets.js';

let G, trails, stamps, entries;
const pets = new Map(), spare = [], due = new Map();
const hidden = p => !!G.powers?.hidden(p);
const floorAt = (x, z, y) => G.world?.ground ? G.world.ground(x, z, y) : 0;
const sound = (n, p) => G.audio?.play?.(n, { p, vol: .6 });

function arrive(d) {
  const p = G.players.get(d.id);
  if (!p || p.dummy || !p.look?.entry || G.mode == 'horror' || !Array.isArray(d.p)) return;
  let [x, y, z] = d.p;
  const yaw = Number.isFinite(d.yaw) ? d.yaw : p.yaw;
  // mine plays out a few steps ahead of me, where I can see it
  if (p.id === G.me && !p.third) {
    const o = p.p.clone().set(x, y + 1.6, z), dir = o.clone().set(-Math.sin(yaw), 0, -Math.cos(yaw));
    const far = Math.min(5.5, (G.world?.ray?.(o, dir, 7)?.t ?? 7) - 1.4);
    if (far < 2.5) return;
    x += dir.x * far; z += dir.z * far;
    const f = floorAt(x, z, y + 1);
    if (y - f > 2) return;
    y = f;
    entries.play(p.look.entry, p.id, x, y, z, yaw, sound);
  } else if (!hidden(p)) entries.play(p.look.entry, p.id, x, y, z, yaw + Math.PI, sound);
}
function down(d) {
  const p = G.players.get(d.id), by = d.by !== d.id && G.players.get(d.by);
  if (!by) return;
  pets.get(by.id)?.cheer();
  const stamp = by.look?.stamp, at = d.p || (p && [p.p.x, p.p.y, p.p.z]);
  if (!stamp || !at) return;
  const y = floorAt(at[0], at[2], at[1] + .5);
  // nothing to mark high over the ground or on water
  if (at[1] - y > 8 || y < (G.world?.map?.deep ?? -1e9)) return;
  stamps.add(stamp, at[0], y, at[2], Math.random() * 6.28);
}
function part(id) {
  const q = pets.get(id);
  if (!q) return;
  G.scene.remove(q.g);
  (spare[q.kind] ||= []).push(q);
  pets.delete(id);
}
function follow(p, dt) {
  const kind = p.look.pet | 0;
  let q = pets.get(p.id);
  if (q && (q.kind != kind || G.mode == 'horror')) { part(p.id); q = null; }
  if (!kind || G.mode == 'horror') return;
  if (!q) {
    q = spare[kind]?.pop() || makePet(kind);
    q.reset(); pets.set(p.id, q); G.scene.add(q.g);
  }
  q.g.visible = p.alive && !hidden(p) && !G.vehicles?.of?.(p.id) && !G.replay?.on;
  if (!q.g.visible) { q.reset(); return; }
  // mine runs a little ahead and to the side, where I see it now and then. Others have theirs at the heel
  const mine = p.id === G.me && !p.third, ahead = mine ? 3.2 : -1, side = mine ? 2.1 : 1.1;
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw), still = Math.hypot(p.v.x, p.v.z) < .4 && Math.abs(p.v.y) < 1;
  let x = p.p.x - s * ahead + c * side, z = p.p.z - c * ahead - s * side, y = floorAt(x, z, p.p.y + 1.2);
  // no floor beside it, or a wall: stay with the friend
  if (p.p.y - y > 3 || G.world?.solid?.(x, p.p.y + .5, z)) { x = p.p.x + s; z = p.p.z + c; y = p.p.y; }
  q.update(dt, x, y, z, still, Math.atan2(-s, -c));
}
function smoke(p, dt) {
  const kind = p.look.trail | 0;
  if (!kind || !p.alive || p.move != 'jet' && !p.jet || hidden(p) || G.vehicles?.of?.(p.id)) return;
  let t = (due.get(p.id) || 0) - dt;
  if (t <= 0) {
    t = everyOf(kind);
    const sc = p.scale || 1, s = Math.sin(p.yaw), c = Math.cos(p.yaw), low = p.id === G.me && !p.third ? -.2 : 1.1;
    trails.emit(kind, p.p.x + s * .8 * sc, p.p.y + low * sc, p.p.z + c * .8 * sc, s * 1.5, c * 1.5, p.yaw, sc);
  }
  due.set(p.id, t);
}

export function init(g) {
  G = g;
  trails = makeTrails(G.scene); stamps = makeStamps(G.scene); entries = makeEntries(G.scene);
  // off(id): where monkes.js draws one who is just arriving, or null
  G.extras = { off: id => entries.off(id), worn: () => wornBy(G.save.data), kinds: EXTRA };
  G.on('spawn', arrive);
  G.on('die', down);
  G.on('gone', d => { part(d.id); due.delete(d.id); entries.drop(d.id); });
}
export function reset() {
  for (const id of [...pets.keys()]) part(id);
  // not the entrances: rules.js has already sent the first spawns. Those of the last match went with 'gone'
  due.clear(); trails.clear(); stamps.clear();
}
export function update(g, dt) {
  if (G.mode == 'menu' || !dt) return;
  for (const p of G.players.values()) {
    if (p.dummy || !p.look) continue;
    follow(p, dt);
    smoke(p, dt);
  }
  trails.update(dt);
  stamps.update(dt, floorAt);
  entries.update(dt);
}
