// Horror: what a player may do right now (able) and doing it (use sends huse). For my own players only: the keys
// (controls.ts), the computer players (bots.ts) and the touch buttons call these through G.horror.
// The host asks able() again, with some slack for a clock that is off (deeds.ts).
// Careful: a new thing to do needs an entry in WAIT (state.ts), a rule in able, a branch in deeds.ts and, if it is a tool of
// a monster, a place in MONSTERS (monsters.ts).
import { on, G, D, role, beast, P, REACH, DASH, push, runners, clear, eye } from './state.ts';
import { arr, V, clamp } from '../core.ts';
import * as monsters from './monsters.ts';
import { open } from './cuts.ts';

// ---------- what hands can do: flash, peel, hide, work, boo, and what the monsters do ----------
// slack: the host forgives a clock that is a little off
export function able(id, k, slack = 0) {
  if (!on() || G.phase != 'play') {
    return false;
  }
  // the monster picks what it is while it is announced
  if (k == 'pick') {
    return id === D.monster && (D.phase == 'reveal' || (D.phase == 'hunt' && G.time < D.at + slack));
  }
  if (D.phase != 'hunt' || G.time + slack < (D.used[id + k] || 0)) {
    return false;
  }
  const r = role(id),
    b = D.bag[id],
    inside = D.in[id] != null,
    dazed = !slack && D.dazed[id] > G.time;
  if (k == 'bat' || k == 'peel') {
    return r == 'runner' && !inside && b?.[k] > 0 && !(k == 'bat' && dazed);
  }
  if (k == 'lamp') {
    return r == 'runner' && !dazed;
  }
  if (k == 'hide') {
    return r == 'runner';
  }
  if (k == 'work' || k == 'miss') {
    return r == 'runner' && !inside;
  }
  if (k == 'boo') {
    return r == 'ghost' && !(id in D.out);
  }
  if (r != 'monster') {
    return false;
  }
  return (
    k == 'smash' ||
    (D.blind < G.time && (k == 'open' || (k == 'claw' && D.kind != 'saw') || beast().tools.some((q) => q[0] == k)))
  );
}
// called for my own players. d: where they look. more: { i, q }
export function use(p, k, d?, at = p.p, more?) {
  if (!able(p.id, k)) {
    return false;
  }
  const o = { id: p.id, k, p: arr(at), ...more };
  if (d) {
    o.d = arr(d);
  }
  if (k == 'smash') {
    o.s = (Math.random() * 1e6) | 0;
  }
  if (k == 'step') {
    const to =
      more?.q || monsters.aimStep(D, p, V(p.p.x - Math.sin(p.yaw) * 16, p.p.y, p.p.z - Math.cos(p.yaw) * 16), true);
    if (!to) {
      return false;
    }
    o.q = Array.isArray(to) ? to : arr(to);
  }
  G.send('huse', o);
  const m = P(D.monster);
  if (k == 'boo' && p.id === G.me && m && m.p.distanceTo(p.p) > REACH) {
    G.ui?.toast?.('Too far');
  }
  if (k == 'lunge') {
    const v = V(d.x, 0, d.z).normalize().multiplyScalar(DASH[0]);
    v.y = clamp(d.y * 11, 0, 8) + 5;
    p.v.set(0, 0, 0);
    push(p, v);
  }
  if (k == 'claw') {
    claw(p);
  }
  return true;
}
// my own button, and it did nothing: a sound. Words only for what its tile does not show
export function press(p, k, d?, at?, more?) {
  if (use(p, k, d, at, more) || D.phase != 'hunt') {
    return;
  }
  G.audio?.ui?.('error');
  const nowhere = k == 'step' && able(p.id, k) ? 'Nowhere to step' : '';
  const why = (k == 'bat' || k == 'lamp') && D.dazed[p.id] > G.time ? 'Hands shaking' : nowhere;
  if (why) {
    G.ui?.toast?.(why);
  }
}
// hands reach whoever is right in front
function claw(p) {
  const far = beast().reach;
  for (const q of runners()) {
    if (!open(q.id)) {
      continue;
    }
    const x = q.p.x - p.p.x,
      z = q.p.z - p.p.z,
      l = Math.hypot(x, z);
    if (
      l > far ||
      Math.abs(q.p.y - p.p.y) > 2.4 ||
      (l > 1.2 && x * -Math.sin(p.yaw) + z * -Math.cos(p.yaw) < l * 0.55) ||
      !clear(eye(p), V(q.p.x, q.p.y + 1.6, q.p.z))
    ) {
      continue;
    }
    return void G.send('hswing', { id: p.id, to: q.id });
  }
}
