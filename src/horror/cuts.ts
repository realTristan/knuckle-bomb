// Horror: the monster against the runners. Every hit of the whole game comes through hit() in this mode (rules.ts sends
// them here): the saw and the hands cut a runner, guns go to the monster (guns.ts), a fall puts a player back.
// The way of a cut: hit or claw (the monster's own screen) -> hswing -> the host checks (onSwing) -> hhit -> onHit on every
// screen. How many cuts somebody can take: lives() in state.ts.
import { on, D, role, P, saved, G, SAW, rules, fromOwner, lives, fromHost, SAFE, push, sound, pay } from './state.ts';
import { putBack } from './places.ts';
import { shotAt, drop } from './guns.ts';
import { V, arr } from '../core.ts';
import * as look from './look.ts';
import * as hud from './hud.ts';

// ---------- the saw ----------
export const open = (id) =>
  on() && D.phase == 'hunt' && role(id) == 'runner' && !!P(id)?.alive && !saved(id) && D.in[id] == null;
// Every hit in the game comes through here instead (src/rules.ts). Only the saw of the monster and the guns against it count,
// nothing else hurts or pushes anybody
export function hit(t, dmg, o) {
  if (o.w == 'fall') {
    if (G.mine(t)) {
      putBack(t);
    }
    return;
  }
  const by = o.by?.id ?? o.by;
  if (t.id === D.monster) {
    return shotAt(by, dmg, o.w);
  }
  if (
    o.w != SAW ||
    by !== D.monster ||
    !G.mine(P(by)) ||
    !open(t.id) ||
    D.blind > G.time ||
    G.time < (D.used.swing || 0)
  ) {
    return;
  }
  D.used.swing = G.time + 0.2;
  G.send('hswing', { id: by, to: t.id });
}
// Host: a claimed cut, checked.
export function onSwing(d, from) {
  const m = P(d.id),
    t = P(d.to);
  if (
    !on() ||
    !rules() ||
    !m ||
    !t ||
    d.id !== D.monster ||
    !fromOwner(m, from) ||
    !open(t.id) ||
    D.blind > G.time ||
    m.p.distanceTo(t.p) > 7
  ) {
    return;
  }
  const v = V().subVectors(t.p, m.p).setY(0).normalize();
  G.send('hhit', { id: t.id, left: Math.max(0, lives(t.id) - 1 - (D.hits[t.id] || 0)), p: arr(t.p), d: arr(v) });
}
// A cut that counts: hurt, thrown, or out of the round.
export function onHit(d, from) {
  const t = P(d.id),
    m = P(D?.monster);
  if (!on() || !fromHost(from) || !t || role(t.id) != 'runner' || D.phase == 'reveal') {
    return;
  }
  const w = {
    id: t.id,
    by: D.monster,
    head: false,
    p: d.p,
    w: { saw: SAW, stalk: 'claws', howl: 'bite', puppet: 'strings' }[D.kind],
  };
  // what got them shows on them. The saw makes its own noise, except at the end of a lunge
  if (D.kind != 'saw') {
    look.clawed(t, D.kind);
  } else if (D.dash > G.time) {
    G.audio?.play?.('chainsaw_flesh', { p: t.p });
  }
  D.hits[t.id] = lives(t.id) - d.left;
  D.safe[t.id] = G.time + SAFE;
  if (d.left > 0) {
    D.burst[t.id] = G.time + 2.4;
    G.local('hurt', { ...w, dmg: 50, hp: 50 });
    if (G.mine(t)) {
      push(t, V(d.d[0] * 9, 5, d.d[2] * 9));
    }
    return;
  }
  D.free[t.id] = G.time;
  drop(t.id);
  G.local('die', { ...w, dir: d.d, f: 14 });
  if (t.id === G.me || m?.id === G.me) {
    sound('fright', { own: true, vol: t.id === G.me ? 1 : 0.5 });
  }
  if (t.id === G.me) {
    hud.fright();
  }
  if (rules()) {
    pay(D.monster, 'catch');
  }
}
