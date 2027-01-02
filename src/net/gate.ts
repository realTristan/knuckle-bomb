// Game events from other pages ('shot', 'die', 'zs' ...) before they reach the game. In order: schema, am I in a match,
// does this kind of room have it (belongs), is the gun allowed, the guard, then the host's story against what I saw.
// Only what passes all of them is run with G.local, exactly like an event of my own.
// Careful: a new event that is silently missing on the other screen was usually dropped here or in guard.ts: check
// schema/rooms.ts (HOST_ONLY, ZOMBIE_ONLY, HORROR_*, MATCH_ONLY, DUEL_ONLY) and DEN_OK.

import { G, GUNS } from '../core.ts';
import { bring } from '../duel/loadout.ts';
import { EVENTS, HORROR_ONLY, HORROR_TOO, NOT_ZOMBIE, ZOMBIE_ONLY, MATCH_ONLY, DUEL_ONLY } from './schema.ts';
import { S, now, OWN, horror, zombie, duelish, cup } from './session.ts';
import { named } from './control.ts';
import { bad, soft, doubt, hitSeen } from './receive.ts';

// what can be done in somebody's hideout (js/hideout): walk about, dance, shoot the targets, play with the things
const DEN_OK = new Set(['den', 'denuse', 'shot', 'boom', 'emote', 'act', 'slap', 'slam', 'spawn', 'say', 'drone']);

// does this kind of room have such an event at all?
function belongs(t: string) {
  if (horror()) {
    return HORROR_ONLY.has(t) || HORROR_TOO.has(t);
  }
  if (HORROR_ONLY.has(t)) {
    return false;
  }
  if (zombie()) {
    return !NOT_ZOMBIE.has(t);
  }
  return !ZOMBIE_ONLY.has(t) && !(duelish() ? MATCH_ONLY : DUEL_ONLY).has(t);
}
// a gun nobody gave them: Horror only has the saw and what was found, a 1v1 only the three of the round
function unarmed(t: string, d) {
  if (horror()) {
    if (t === 'shot' && d.w !== 'chainsaw' && !G.horror.armed(d.id, d.w)) {
      return true;
    }
    if (t === 'boom' && !G.horror.armed(d.by, d.w)) {
      return true;
    }
  }
  const D = duelish() && t === 'shot' ? G.rules?.duel : null;
  // everybody's own guns: any that fits in a loadout, so no streak item
  if (D?.load.length && bring(D.rule)) {
    return !GUNS.includes(d.w);
  }
  const own = D?.load;
  return Array.isArray(own) && own.length > 0 && !own.includes(d.w);
}
// what has to be noted before the event runs. false: drop it
function note(t: string, d) {
  if (t === 'die') {
    const v = G.players.get(d.id);
    if (!v.alive) {
      return false;
    }
    v.diedAt = now();
    if (G.isHost) {
      d.by = S.watch.who(d);
    }
  }
  if (t === 'spawn') {
    const o = G.players.get(d.id);
    if (o.net) {
      o.net.track.ok = null;
    }
    o.fresh = false;
  }
  return true;
}
// the golden banana lies over there and the host gives it to somebody over here
function farGold(t: string, d) {
  return (
    t === 'golden' &&
    d.id &&
    G.rules?.golden?.state === 'ground' &&
    G.rules.golden.p.distanceTo(G.players.get(d.id).p) > 20
  );
}
// does what the host says fit what I saw? Gives how much it does not
function lie(t: string, d) {
  // in a tournament among friends the host's word counts: the book of ./referee.ts is for two
  if (!cup() && ((t === 'duelround' && !S.ref.start(d)) || (t === 'duelend' && !S.ref.end(d)))) {
    return 3;
  }
  if (HORROR_ONLY.has(t) && !S.watch.spook(t, d)) {
    return 1;
  }
  if (t === 'over' && G.phase === 'play' && !S.watch.fair(d.ranks)) {
    return 3;
  }
  return 0;
}
// what ./watch.ts has to hear of to judge scores and deaths later
function tellWatch(t: string, d) {
  if (t === 'chaosgo') {
    S.watch.chaos(d.k);
  }
  if (t === 'score') {
    S.watch.point(d);
  }
  if (t === 'veh' && d.k === 'hurt') {
    S.watch.car(d.by);
  }
  if (t === 'over') {
    named(d.ranks);
  }
}

// the event as checked data, or undefined when this room does not take it from this peer
function check(p, t: string, raw: unknown) {
  if (!OWN(EVENTS, t)) {
    return void bad(p, 2);
  }
  const d = EVENTS[t](raw);
  if (d === undefined) {
    return void bad(p, 2);
  }
  if (!S.on || !G.players.has(p.id) || (S.game === 'den' && !DEN_OK.has(t))) {
    return;
  }
  if (!belongs(t)) {
    return void soft(p);
  }
  return unarmed(t, d) ? undefined : d;
}

/**
 * A game event from somebody else. Runs it here (G.local) once it has passed the schema, the kind of room, the
 * guard (./guard.ts) and the checks on the host's story.
 * trusted: said by the host, or by the last host a moment after the job changed hands.
 */
export function gate(p, t: string, raw: unknown, trusted: boolean) {
  const d = check(p, t, raw);
  if (d === undefined) {
    return;
  }
  const ok = p.guard.event(t, d, p.id, trusted);
  if (ok === 'seen') {
    return hitSeen(d, p.id);
  }
  if (ok === 'bad') {
    return soft(p);
  }
  // a hidden tab draws no shots or dances. Horror counts shots, so there they still run
  if (!ok || (document.hidden && ((t === 'shot' && !horror()) || t === 'emote' || t === 'act'))) {
    return;
  }
  if (!note(t, d)) {
    return;
  }
  if (farGold(t, d)) {
    const s = S;
    doubt(1);
    if (S !== s) {
      return;
    }
  }
  const off = lie(t, d);
  if (off) {
    return doubt(off);
  }
  tellWatch(t, d);
  G.local(t, d, p.id);
}
