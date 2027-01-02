// The room messages: hi, look, rank, lobby, back, ready, sync, init (shapes in schema/control.ts). One function each,
// picked from HANDLERS. init, sync, lobby and back count only from the host.
// Careful: a new control message needs CONTROL, a handler here, and HOST_CONTROL if only the host may say it.

import { G, clamp } from '../core.ts';
import { CONTROL } from './schema.ts';
import { who, admit } from './peers.ts';
import { S, now, live, duel } from './session.ts';
import { status, net } from './api.ts';
import { toLobby } from './room.ts';
import { kindOf, applySync, restore } from './sync.ts';
import { bad, soft, doubt } from './receive.ts';

// only the host of the room may say these
const HOST_CONTROL = new Set(['init', 'sync', 'lobby', 'back']);
// the lobby of somebody else is believed for this long before it counts as settled (who joined is said after that)
const LOBBY_SETTLE_MS = 1500;

/** hello: who they are, how they look, which version they run */
function onHi(p, d) {
  // Careful: one frame held 80 of them and each was answered with a frame, which got the host thrown off the relay
  if (!p.guard.rate('hi', '')) {
    return;
  }
  const fresh = !p.hi;
  p.hi ||= d;
  p.hi.rank = d.rank;
  p.hi.pr = d.pr;
  p.hi.side = d.side;
  if (fresh && S.lobbied && !S.on) {
    who(p, 'joined');
  }
  if (fresh && d.view) {
    G.local('who', { name: 'Somebody', what: 'is watching' });
  }
  if (live() && G.isHost) {
    admit(p);
  } else if (S.hold && !S.tr.pub) {
    S.tell = true; // tick() says the lobby, two a second at most
  }
  if (!S.on) {
    G.local('lobby');
  }
}
/** the host's lobby as it is now */
function onLobby(p, d) {
  // somebody who came to watch a match that has not begun has nothing to see
  if (S.view && !S.ran) {
    if (!S.on) {
      net.leave();
      status('failed', 'early');
    }
    return;
  }
  if (S.on || S.hold) {
    return;
  }
  // a lost line left me playing on with bots, and the room I got back into is waiting in its lobby
  if (G.mode !== 'menu') {
    S.starting = true;
    G.leave();
    S.starting = false;
  }
  S.lobby = true;
  S.nobots = !d.bots;
  S.opts = d.opts;
  S.level = d.level;
  S.map = d.map;
  S.size = d.size;
  kindOf(d);
  if (!S.lobbied) {
    setTimeout(
      (s) => {
        s.lobbied = true;
      },
      LOBBY_SETTLE_MS,
      S,
    );
  }
  status('lobby');
  G.local('lobby');
}
/** the host takes the whole room back to its lobby */
function onBack() {
  if (S.on && !S.tr.pub && !duel()) {
    toLobby();
  }
}
function onReady(p, d) {
  if (p.hi && p.guard.rate('ready', '')) {
    p.ready = d.r;
    G.local('lobby');
  }
}
/** new clothes from the locker */
function onLook(p, d) {
  if (!p.hi || !p.guard.rate('look', '')) {
    return;
  }
  p.hi.look = d;
  const o = G.players.get(p.id);
  if (o) {
    Object.assign(o.look, d);
    G.local('look', { id: p.id }, p.id);
  }
}
function onRank(p, d) {
  if (!p.hi || !p.guard.rate('rank', '')) {
    return;
  }
  p.hi.rank = d.rank;
  p.hi.pr = d.pr;
  const o = G.players.get(p.id);
  if (o) {
    o.rank = d.rank;
    o.pr = d.pr;
  }
  if (!S.on) {
    G.local('lobby');
  }
}

// after a late join a 1v1 must fit what I remember of it, or the host is not to be trusted
function duelFits() {
  if (!duel()) {
    return true;
  } // a duel with me starts at zero
  const back = S.returned;
  S.returned = false;
  if (back && !S.ref.back(G.rules?.duel)) {
    return false;
  }
  return back || S.ref.begun || !(G.rules?.duel?.n > 0);
}
/** the whole game as it stands, for somebody who just came (see collect() in ./sync.ts) */
function onInit(p, d) {
  // once from each host: it could otherwise start the nuke or rebuild the city again and again
  if (!live() || p.gotInit >= (S.moved || 0)) {
    return;
  }
  p.gotInit = now();
  const r = d.mods?.rules;
  if (r && typeof r === 'object') {
    r.time = G.time;
    r.endsAt = G.endsAt;
  }
  named(d.mods?.rules?.results?.ranks);
  restore(d.mods);
  // the guards must know these were fired, or their harm is turned away
  for (const [w, by] of G.weapons?.out?.() || []) {
    const o = G.players.get(by);
    if (o) {
      S.peers.get(o.owner)?.guard.credit(w, o.id);
    }
  }
  // last, a duel that moved on a round puts up new walls first
  if (d.world !== null) {
    G.world?.setState?.(d.world);
  }
  if (!duelFits()) {
    return doubt(3);
  }
  for (const o of G.players.values()) {
    for (const k of ['score', 'splats', 'deaths', 'streak']) {
      o[k] = clamp(o[k] | 0, 0, 10000);
    }
  }
}

/** our own words on a list of ranks that came from somebody else */
export const named = (l) => {
  if (Array.isArray(l)) {
    for (const r of l) {
      if (r && typeof r === 'object') {
        r.name = G.players.get(r.id)?.name || 'Monke';
      }
    }
  }
};

const HANDLERS: Record<string, (p: any, d: any) => void> = {
  hi: onHi,
  lobby: onLobby,
  back: onBack,
  ready: onReady,
  look: onLook,
  rank: onRank,
  sync: (_p, d) => applySync(d),
  init: onInit,
};

/** t is a key of CONTROL. raw is still unchecked */
export function control(p, t: string, raw: unknown, isHost: boolean) {
  const d = CONTROL[t](raw);
  if (d === undefined) {
    return bad(p, 2);
  }
  if (HOST_CONTROL.has(t) && !isHost) {
    return soft(p);
  }
  HANDLERS[t](p, d);
}
