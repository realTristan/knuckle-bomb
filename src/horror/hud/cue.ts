// Horror HUD: how to play, shown and not told. A key (or mouse button) with the picture of what it does, under the
// crosshair at the moment it matters: a flash or a peel when the monster is close, my hands when a runner is in reach, and
// what I just picked up. The same pictures stand on the card before the hunt (news.ts) and on the tiles (tiles.ts).
//
// update() in ../hud.ts calls cue() every frame. guns.ts sets HUD.got when something is picked up.
// Careful: no sentences here, and never in the way of the use prompt (ask.ts), which has the same place.
import { HUD, hide, keyOf, ICON, LOOKS } from './shared.ts';
import { cap } from '../../ui.ts';
import { pic } from '../../locker.ts';
import { skinOf } from '../../core.ts';
import { MONSTERS } from '../monsters.ts';
import { clear, eye } from '../state.ts';
import { V } from '../../core.ts';

// a key with the picture of what it does. A finger has its own buttons, there the picture is enough
export const keyed = (k, icon) => `<span>${HUD.G.input?.touch ? '' : cap(keyOf(k) || '?')}${icon}</span>`;

// is q in front of me and nothing between us
function ahead(me, q, far, side = 0.75) {
  const x = q.p.x - me.p.x,
    z = q.p.z - me.p.z,
    l = Math.hypot(x, z);
  if (l > far || Math.abs(q.p.y - me.p.y) > 2.5) {
    return false;
  }
  return (l < 1.5 || x * -Math.sin(me.yaw) + z * -Math.cos(me.yaw) > l * side) && sees(me, q);
}
// a wall is asked for a few times a second, not every frame
function sees(me, q) {
  const t = HUD.G.time;
  if (t >= LOOKS.at || t < LOOKS.at - 1) {
    LOOKS.at = t + 0.2;
    LOOKS.clear = clear(eye(me), V(q.p.x, q.p.y + 1.6, q.p.z));
  }
  return LOOKS.clear;
}
// [action, picture] of what helps right now, or null
function now(D, r, t, me) {
  const id = HUD.G.me,
    got = HUD.got;
  if (got && t < got.till) {
    if (got.k == 'gun') {
      return D.gun[id] ? ['fire', 'gun:' + got.w] : null;
    }
    return D.bag[id]?.[got.k] ? [got.k == 'bat' ? 'fire' : 'zoom', ICON[got.k]] : null;
  }
  const m = HUD.G.players.get(D.monster);
  if (!m?.alive) {
    return null;
  }
  const can = (k) => HUD.G.horror.able(id, k);
  if (r == 'runner') {
    if (D.in[id] != null) {
      return null;
    }
    // a flash does nothing to a monster that cannot see yet
    if (!D.gun[id] && can('bat') && t > D.blind + 4 && ahead(me, m, 11, 0.85)) {
      return ['fire', ICON.bat];
    }
    return can('peel') && m.p.distanceTo(me.p) < 6 ? ['zoom', ICON.peel] : null;
  }
  // its hands, in the first two rounds of a match
  if (r != 'monster' || D.n > 2 || D.blind > t) {
    return null;
  }
  const claw = D.kind == 'puppet' ? 'claw' : MONSTERS[D.kind].tools[0][0],
    far = MONSTERS[D.kind].reach + 0.5;
  const near = HUD.G.horror.runners().some((q) => D.in[q.id] == null && ahead(me, q, far, 0.55));
  return near ? ['fire', ICON[D.kind == 'howl' ? 'bite' : claw]] : null;
}

// Every frame.
export function cue(D, r, t, play) {
  const me = HUD.G.self();
  const on = play && D.phase == 'hunt' && !!me?.alive && HUD.E.use.hidden && HUD.G.canPlay();
  const q = on ? now(D, r, t, me) : null;
  hide(HUD.E.cue, !q);
  if (!q) {
    return;
  }
  const [k, what] = q,
    sig = k + what + keyOf(k) + HUD.G.input?.touch;
  if (HUD.cueSig == sig) {
    return;
  }
  HUD.cueSig = sig;
  const gun = what.startsWith('gun:') ? what.slice(4) : '';
  HUD.E.cue.innerHTML = keyed(k, gun ? '' : what);
  if (gun) {
    HUD.E.cue.firstElementChild.append(pic(`gun:${gun}:${skinOf(me.look, gun)}`, 116, 1));
  }
}
