// Goo on whoever was hit and on whoever stands near the camera, monkes and zombies. Listens are set up in fx.init,
// forgotten on respawn and in fx.reset.

import { G, clamp, rr, pick } from '../core.ts';
import { GORE } from '../toon.ts';
import { surface } from '../world/water.ts';
import { A, budget, floorAt, some } from './base.ts';
import { now, soft } from '../fx.ts';
import { A2 } from './pieces.ts';
import { fx } from './effects.ts';

// Only with the switch in the settings, and only on this screen: round red drops that fly off and a flat splat on the floor.
// k: 0 to 1 for a hit, 2 for a knock out. Quick guns leave some now and then, not with every bullet
export const bled = new Map(),
  RED = ['#ff2d4a', '#e0193a', '#b80f30'];
// and it sticks: to whoever was hit, and to whoever did it from close by, with all they wear and hold. It wears off, and water washes it away
export const stained = new Map(),
  smear = (id, n) => {
    if (G.players.has(id)) {
      stained.set(id, Math.min(0.8, (stained.get(id) || 0) + n));
    }
  };
/** Each frame: goo on bodies fades. */
export function dry(dt) {
  for (const [id, n] of stained) {
    const p = G.players.get(id),
      left = n - dt * (p?.p.y < surface() - 0.6 ? 0.5 : 0.022);
    if (p && left > 0 && G.save.data.set.blood) {
      stained.set(id, left);
    } else {
      stained.delete(id);
    }
  }
}
// the six nearest, seen from the camera that is about to draw the world
export function showBlood(cam) {
  const l = [];
  for (const [id, n] of stained) {
    const p = G.players.get(id);
    if (p?.alive && id !== G.me) {
      l.push([
        A.copy(p.p)
          .setY(p.p.y + 0.9 * p.scale)
          .applyMatrix4(cam.matrixWorldInverse)
          .toArray(),
        n,
      ]);
    }
  }
  l.sort((a, b) => b[0][2] - a[0][2]);
  l.slice(0, 6).forEach(([v, n], i) => GORE.at.value[i].set(...(v as [number, number, number]), n));
  GORE.mine.value = stained.get(G.me) || 0;
  GORE.n.value = Math.min(6, Math.max(l.length, GORE.mine.value ? 1 : 0));
  if (!l.length) {
    GORE.at.value[0].w = 0;
  }
}
/** A monke was hit: puffs and goo, k is how hard. */
export function blood(d, k) {
  const p = G.players.get(d.id),
    old = bled.get(d.id);
  if (!G.save.data.set.blood || !p || p.dummy || (k < 2 && now - old < 0.12)) {
    return;
  }
  bled.set(d.id, now);
  // only from close by: a shot across the street leaves both clean
  const near = G.players.get(d.by),
    more = k > 1 ? 0.45 : 0.1 + k * 0.25;
  if (near && near !== p && near.p.distanceTo(p.p) < 5) {
    smear(d.id, more);
    smear(d.by, more * 0.6);
  }
  const at = A2.copy(p.p);
  at.y += 1.5 * p.scale;
  const by = G.players.get(d.by),
    x = by ? clamp(at.x - by.p.x, -4, 4) : 0,
    z = by ? clamp(at.z - by.p.z, -4, 4) : 0,
    f = budget(at);
  // right before my own eyes drops would only be in the way
  if (d.id !== G.me) {
    for (let i = some(2 + k * 7, f); i--;) {
      const q = soft.add(
        at.x,
        at.y,
        at.z,
        rr(-4, 4) * (0.6 + k * 0.5) + x,
        rr(2, 6 + k * 3),
        rr(-4, 4) * (0.6 + k * 0.5) + z,
        rr(0.1, 0.17 + k * 0.06),
        rr(0.4, 0.75),
        pick(RED),
        RED[2],
      );
      q.g = 24;
      q.op = 1;
      q.fl = floorAt(at.x, at.z, at.y) + 0.08;
    }
  }
  for (let i = k > 1 ? 4 : 1; i--;) {
    fx.splat(
      A.set(p.p.x + x * 0.25 + rr(-1, 1) * k, p.p.y + 0.4, p.p.z + z * 0.25 + rr(-1, 1) * k),
      pick(RED),
      i || k < 2 ? 0.6 + k * 0.9 : 3.4,
    );
  }
}

/** The same for a zombie. */
export function gore(d, k) {
  const z = G.zombies?.get(d.id),
    p = G.players.get(d.by),
    at = z?.p || (d.p && A2.fromArray(d.p));
  if (!G.save.data.set.blood || !at || !p || (k < 2 && now - (bled.get(d.by) || -9) < 0.12)) {
    return;
  }
  bled.set(d.by, now);
  const far = Math.hypot(at.x - p.p.x, at.z - p.p.z);
  if (far < 6) {
    smear(d.by, k > 1 ? 0.22 : 0.06 + k * 0.16);
  }
  if (k > 1) {
    return;
  } // the splash is its own, see zombies/look.js
  const x = at.x,
    y = at.y + 1.3,
    w = at.z;
  for (let i = some(2 + k * 5, budget(A2.set(x, y, w))); i--;) {
    const q = soft.add(x, y, w, rr(-4, 4), rr(2, 6), rr(-4, 4), rr(0.1, 0.18), rr(0.4, 0.75), pick(RED), RED[2]);
    q.g = 24;
    q.op = 1;
    q.fl = floorAt(x, w, y) + 0.08;
  }
}
