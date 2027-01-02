// Things events do to a player: the King's stomp, a push, putting a weapon in his hands, and the test whether somebody
// stands in the open when the nuke goes off.
// Careful: shove and setWeapon are for players this page simulates.
import { sound, G, NUKE_R } from './state.ts';
import { V, PAL, big } from '../core.ts';
import { ring } from './props.ts';

// every step of the King shakes the street and flattens who stands close. His own page does the harm
export function stomp(a, p) {
  const moved = Math.hypot(p.p.x - a.last.x, p.p.z - a.last.z);
  a.last.copy(p.p);
  a.walk += Math.min(moved, 2);
  if (a.walk < 3.6 || !p.ground) {
    return;
  }
  a.walk = 0;
  sound('land', p.id === G.me ? null : p.p, 0.55);
  G.fx?.ring?.(V(p.p.x, p.p.y + 0.15, p.p.z), 4.5, 0.3, PAL.yel, true);
  const far = G.cam.position.distanceTo(p.p);
  if (far < 22) {
    G.fx?.shake?.(0.22 * (1 - far / 22));
  }
  if (!G.mine(p)) {
    return;
  }
  for (const q of G.targets?.() || []) {
    const dx = q.p.x - p.p.x,
      dz = q.p.z - p.p.z;
    if (q === p || !q.alive || Math.hypot(dx, dz) > 4.5 || Math.abs(q.p.y - p.p.y) > 3) {
      continue;
    }
    G.rules?.hit(q, 20, { by: p, w: 'slam', dir: V(dx, 0, dz).normalize().setY(0.9).normalize(), knock: 16 });
  }
}

// throws one of my own players, off the ground at once
export function shove(p, v) {
  if (big(p)) {
    v = v.clone().multiplyScalar(0.25);
  }
  if (p.id == G.me && G.player?.knock) {
    G.player.knock(v);
  } else {
    p.v.add(v);
    p.ground = false;
  }
}

export function setWeapon(p, k) {
  if (p.id == G.me && G.weapons?.select) {
    G.weapons.select(k);
  }
  p.w = k;
}

export function showRing(r, t) {
  ring.visible = true;
  ring.position.set(0, 0.12, 0);
  ring.scale.setScalar(r * (1 - 0.03 * Math.abs(Math.sin(t * 5))));
}

// inside the ring with no building between you and the blast. The tower in the middle is no cover, it goes first
export function inOpen(p, at) {
  if (Math.hypot(p.p.x, p.p.z) > NUKE_R) {
    return false;
  }
  const o = V(p.p.x, p.p.y + p.h * p.scale * 0.7, p.p.z),
    d = at.clone().sub(o),
    l = d.length();
  const h = G.world?.ray?.(o, d.normalize(), l);
  return !h || h.kind != 'block' || Math.hypot(o.x + d.x * h.t, o.z + d.z * h.t) < 8;
}
