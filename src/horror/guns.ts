// Horror: the guns that turn up during a hunt, the only thing that hurts the monster, and picking things up.
// A hit on the monster goes: cuts.ts hit() -> shotAt (my own player, adds to D.pend) -> report says hshot a few times a
// second -> the host checks in onShot and says hdo 'hurt' -> hurt() on every screen takes the health off.
// Items lie in D.items (places.ts). The host hands them out (judge.ts says hitem), onItem runs everywhere.
//
// Careful: what a gun can do at most is GUNS in state.ts. An emptied gun still counts for HAD seconds (gunOf).
import {
  D,
  G,
  P,
  dress,
  on,
  TELL,
  gunOf,
  rules,
  fromOwner,
  FAR,
  GUNS,
  sound,
  TOSS,
  SORE,
  near,
  pay,
  fromHost,
  AGAIN,
  BACK,
  BAG,
} from './state.ts';
import { clamp, arr } from '../core.ts';
import { place } from './places.ts';
import { HUD } from './hud/shared.ts';

// The gun is gone (empty, caught, got out, another picked up).
export function drop(id) {
  const g = D.gun[id];
  if (!g) {
    return;
  }
  g.end = G.time;
  D.had[id] = g;
  delete D.gun[id];
  if (P(id)) {
    dress(P(id));
  }
}
// every page counts the shots along, so all agree when it is empty. Fast guns tell several at once
export function onFired(d) {
  const g = on() && D.gun[d.id];
  if (g && d.w === g.w && typeof d.x !== 'string') {
    g.n = Math.max(0, g.n - (G.weapons?.defs[d.w].batch ? clamp(d.x | 0, 1, 4) : 1));
  }
}
// harm done by my own players, said a few times a second at most
function report() {
  for (const id in D.pend) {
    if (G.time < (D.sent[id] || 0)) {
      continue;
    }
    const p = P(id),
      dmg = +D.pend[id].toFixed(1);
    delete D.pend[id];
    D.sent[id] = G.time + TELL;
    if (p) {
      G.send('hshot', { id, dmg, p: arr(p.p) });
    }
  }
}
// Host: my own harm report (hshot) of a player, checked.
export function onShot(d, from) {
  const p = P(d.id),
    m = P(D?.monster),
    g = p && D && gunOf(p.id);
  if (
    !on() ||
    !rules() ||
    D.phase != 'hunt' ||
    !g ||
    !m?.alive ||
    p === m ||
    !fromOwner(p, from) ||
    m.p.distanceTo(p.p) > FAR
  ) {
    return;
  }
  // one pickup never does more than all its shots could
  const dmg = Math.min(d.dmg, GUNS[g.w][0] * GUNS[g.w][1] - g.dmg);
  if (!(dmg > 0)) {
    return;
  }
  const hp = Math.max(0, +(D.hp - dmg).toFixed(1));
  G.send('hdo', { k: 'hurt', id: m.id, by: p.id, hp });
  if (!hp) {
    G.send('hend', { n: D.n, win: 'slain' });
  }
}
// Every frame: guns turn up, empty ones are thrown away, harm is reported.
export function guns() {
  if (D.phase == 'hunt') {
    for (const q of D.items) {
      if (q.k == 'gun' && !q.up && G.time >= q.back) {
        q.up = true;
        sound('gun', { p: q.p });
      }
    }
  }
  for (const id in D.gun) {
    const g = D.gun[id];
    if (g.n <= 0 && G.time >= (g.toss ??= G.time + TOSS)) {
      drop(id);
    }
  }
  report();
}
// A shot of one of my players hit the monster.
export function shotAt(by, dmg, w) {
  const p = P(by);
  if (D.phase != 'hunt' || !(dmg > 0) || !p || !G.mine(p) || gunOf(by)?.w !== w) {
    return;
  }
  D.pend[by] = Math.min(400, (D.pend[by] || 0) + dmg);
  report();
}
// a shot that hit it. Its own bar, in hundredths, is what hurt() of everybody shows
export function hurt(m, d) {
  const dmg = D.hp - d.hp,
    g = gunOf(d.by);
  if (!(dmg > 0)) {
    return;
  }
  D.hp = d.hp;
  D.last = d.by;
  D.sore = G.time + SORE;
  if (g) {
    g.dmg += dmg;
  }
  G.local('hurt', {
    id: m.id,
    by: d.by,
    dmg,
    head: false,
    hp: (100 * D.hp) / D.hpMax,
    p: arr(m.p),
    w: g?.w ?? null,
    s: 0,
  });
  if (G.time > D.growl) {
    D.growl = G.time + 1;
    sound('growl', near(m));
  }
  if (rules() && G.time > (D.paidHit[d.by] || 0)) {
    D.paidHit[d.by] = G.time + 1;
    pay(d.by, 'hit');
  }
}
// the first time in a match that I pick a thing up, its button is shown with its picture (hud/cue.ts)
const learnt = new Set();
// Before every match: the next player at this computer has not seen them.
export const forget = () => learnt.clear();
function learn(p, k, w?) {
  if (p.id !== G.me || learnt.has(k)) {
    return;
  }
  learnt.add(k);
  HUD.got = { k, w, till: G.time + 5 };
}
// Somebody picked something up (hitem).
export function onItem(d, from) {
  const q = D?.items[d.i],
    p = P(d.id);
  if (!on() || !fromHost(from) || d.n !== D.n || !q || !p) {
    return;
  }
  const heard = p.id === G.me ? { own: true } : { p: q.p, vol: 0.5 };
  if (q.k == 'gun') {
    drop(p.id);
    D.gun[p.id] = { w: q.w, n: q.n, dmg: 0 };
    learn(p, 'gun', q.w);
    dress(p);
    sound('pick', heard);
    q.t++;
    place(q, d.i);
    q.back = G.time + AGAIN;
    q.up = false;
    return;
  }
  q.back = G.time + BACK;
  const b = (D.bag[p.id] ||= { bat: 0, peel: 0 });
  b[q.k] = Math.min(BAG, b[q.k] + 1);
  learn(p, q.k);
  sound('pick', heard);
}
