// Damage. G.rules.hit() is the one call every weapon and hazard uses, on the page of whoever did it. It sends 'hit' to
// the owner of the target, which applies armour and limits, then says 'hurt' and maybe 'die' to all.
// Careful: MAX_DMG caps what one hit may do whatever was claimed; a weapon missing from it gets DMG_DEFAULT.
// Horror and Zombies take hit() over at the top.

import * as duel from '../duel.ts';
import { MORE } from '../guns/index.ts';
import { GUNS, V, arr, big, clamp } from '../core.ts';
import type { HitInfo } from '../types/net.ts';
import type { Vector3 } from 'three';
import { toughOf } from '../upgrades.ts';
import { P, playing, G, inHorror, say, inZombie, isPos, num, knockV, CREDIT, fromOwner } from './common.ts';
import { addMeter } from './items.ts';

// most damage one hit may do, whatever a client claims
const MAX_DMG = {
  minigun: 60,
  rpg: 150,
  shotgun: 200,
  sniper: 250,
  glove: 150,
  boomerang: 120,
  jam: 150,
  bees: 50,
  flame: 50,
  freeze: 90,
  toaster: 120,
  bubble: 90,
  plunger: 100,
  boombox: 120,
  disco: 120,
  piano: 500,
  blackhole: 250,
  nuke: 999,
  fall: 999,
  lava: 60,
  shark: 30,
  magma: 30,
  void: 30,
  croc: 30,
  spike: 30,
  boulder: 50,
  icicle: 30,
  meteor: 200,
  fling: 120,
  slam: 120,
  train: 60,
  rails: 30,
  tunnel: 30,
};

const DMG_DEFAULT = 200;

for (const k in MORE) {
  MAX_DMG[k] = Math.max(MORE[k].most, MORE[k].total || 0);
}

// room for weapon upgrades
for (const k of GUNS) {
  MAX_DMG[k] *= 1.4;
}

// ---------- damage ----------
const TRICKS = ['freeze', 'bubble', 'disco', 'confetti', 'hotwash', 'clawhammer', 'shrinkray', 'upgun'];

let tooBig = 0;

// The one true damage call. o: {by, w, head, dir, knock}. by is a player or an id.
const dirV = V();

// Do harm to a player, zombie or boss. Call it on the page that caused it.
export function hit(target, dmg: number, o: HitInfo = {}) {
  const t = typeof target === 'string' ? P(target) : target;
  if (!t || !t.alive || !playing() || !duel.live() || G.mode == 'den') {
    return;
  } // nobody gets hurt in a hideout
  if (inHorror()) {
    return G.horror.hit(t, dmg, o);
  }
  if (t.zombie) {
    return G.zombies.hit(t, dmg, o);
  }
  // what ices, shrinks or lifts only stings a boss or a statue
  if (t.extra && TRICKS.includes(o.w) && G.variants.id == 'adventure' && G.time > tooBig) {
    tooBig = G.time + 2.5;
    say('Too big!', V(t.p.x, t.p.y + 2.5, t.p.z), 28, '#4be1ff', true);
  }
  // Rage counts against the boss and the ball too
  if (t.extra) {
    return t.hit(G.powers?.defend(t, P(o.by?.id ?? o.by), dmg)[0] ?? dmg, o);
  }
  const by: string | null = o.by && typeof o.by === 'object' ? o.by.id : ((o.by as string) ?? null);
  if (inZombie()) {
    if (o.w == 'fall') {
      if (G.mine(t)) {
        G.zombies.putBack(t);
      }
      return;
    }
    // friends can not hurt each other. Your own blast still throws you, which is half the fun
    if (G.zombies.isDown(t) || (by && by !== t.id)) {
      return;
    }
    if (by) {
      dmg = 0;
    }
  }
  const k: any = o.knock ?? 0;
  let dir = null;
  if ((o.dir as Vector3)?.isVector3) {
    dirV.copy(o.dir as Vector3);
  } else if (isPos(o.dir)) {
    dirV.fromArray(o.dir as number[]);
  } else {
    dirV.set(0, 0, 0);
  }
  if (dirV.lengthSq() > 1e-6 && isFinite(dirV.lengthSq())) {
    dir = arr(dirV.normalize());
  }
  const d = {
    to: t.id,
    by,
    dmg: +num(dmg).toFixed(1),
    w: o.w || null,
    head: !!o.head,
    dir,
    k: k.isVector3 ? arr(k) : plainKnock(k),
  };
  G.local('hit', d);
  if (!G.online || G.mine(t) || !by || by == t.id) {
    return;
  }
  d.dmg = Math.min(d.dmg, 400);
  G.net?.to?.(t.owner, 'hit', d);
}

const plainKnock = (k) => (isPos(k) ? k : num(k));

function applyKnock(t, d) {
  if (isPos(d.k)) {
    knockV.fromArray(d.k);
  } else if (isPos(d.dir) && num(d.k)) {
    knockV.fromArray(d.dir).setLength(d.k);
  } else {
    return 0;
  }
  knockV.clampLength(0, 45);
  if (big(t)) {
    knockV.multiplyScalar(0.25);
  }
  if (t.id == G.me && G.player?.knock) {
    G.player.knock(knockV.clone());
  } else {
    t.v.add(knockV);
  }
  return knockV.length();
}

// Runs on the target's owner only.
export function onHit(d, from) {
  const t = P(d.to);
  if (!t || !G.mine(t) || !t.alive || !playing() || !duel.live()) {
    return;
  }
  const by = d.by != null ? P(d.by) : null;
  // other clients may only speak for players they own
  if (from !== G.me && (!by || by.owner !== from)) {
    return;
  }
  if (G.time < t.safe && by !== t) {
    return;
  }
  const raw = Number(d.dmg);
  if (!isFinite(raw) || raw < 0) {
    return;
  }
  if (G.variant && !G.variants.allow(t, by, d)) {
    return;
  }
  // a vehicle takes most of it. The open buggy protects least
  const ride = G.vehicles?.of?.(t.id),
    full =
      Math.min(Math.max(0, num(d.dmg)), Object.hasOwn(MAX_DMG, d.w) ? MAX_DMG[d.w] : DMG_DEFAULT) *
      (ride ? G.vehicles.armor(t.id) : 1);
  const [dmg, soak] = G.powers?.defend(t, by, full * (by !== t ? toughOf(t) : 1)) || [
    full * (by !== t ? toughOf(t) : 1),
  ];
  const other = by && by !== t;
  if (other) {
    t.lastHit = by.id;
    t.lastHitT = G.time;
  }
  const force = ride ? 0 : applyKnock(t, d);
  if (!full) {
    return;
  }
  const hp = Math.max(0, t.hp - dmg);
  G.send('hurt', {
    id: t.id,
    by: by?.id ?? null,
    dmg: +dmg.toFixed(1),
    head: !!d.head,
    hp: +hp.toFixed(1),
    p: arr(t.p),
    w: d.w,
    s: soak,
  });
  if (hp > 0 || !t.alive || inZombie()) {
    return;
  }
  let credit = other ? by.id : null;
  if (!credit && t.lastHit && G.time - t.lastHitT <= CREDIT && P(t.lastHit)) {
    credit = t.lastHit;
  }
  G.send('die', {
    id: t.id,
    by: credit,
    w: d.w,
    head: !!d.head && other,
    p: arr(t.p),
    dir: isPos(d.dir) ? d.dir : null,
    f: +force.toFixed(1),
  });
}

// Everybody: the new health, the meter of who did it, assists.
export function onHurt(d, from) {
  const p = P(d.id);
  if (!p || !p.alive || !fromOwner(p, from)) {
    return;
  }
  p.hp = clamp(num(d.hp, p.hp), 0, p.maxHp);
  p.hurtT = G.time;
  const by = d.by !== d.id && P(d.by);
  if (!by) {
    return;
  }
  if (by.id === G.me && TRAPS[d.w] && big(p) && !(p.noT > G.time)) {
    p.noT = G.time + 1.5;
    G.fx?.pop?.('No effect', V(p.p.x, p.p.y + 3.2 * p.scale, p.p.z), 26, '#fff6e6', true);
  }
  addMeter(by, clamp(num(d.dmg), 0, 100) * 0.25);
  (p.harm ||= {})[by.id] = (p.harm[by.id] || 0) + clamp(num(d.dmg), 0, 100);
}

// guns that freeze, float or make dance: none of it works on the big ones
const TRAPS = { freeze: 1, bubble: 1, disco: 1, upgun: 1 };
