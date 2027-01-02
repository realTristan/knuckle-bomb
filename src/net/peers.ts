// People coming and going. A Peer is a connection (S.peers), a player is a body in G.players; a viewer and somebody
// not yet let in have only the first. admit() (host) lets somebody in and sends them the game as it stands ('init').
// A dropped player's score is kept for KEPT seconds under their name. block() shuts somebody out for this page.

import { closed } from './api.ts';
import { G, makePlayer, clamp } from '../core.ts';
import { Guard } from './guard.ts';
import { CONTROL } from './schema.ts';
import { MAX } from './transport.ts';
import { net } from './api.ts';
import { nameOf, S, blocked, now, duel, humans, seats, alone, live, playersLeft, duelish, left } from './session.ts';
import { sync, collect } from './sync.ts';
import { pump, frame } from './move.ts';
import { fill } from './host.ts';
import { regroup } from './room.ts';
import { enter } from './join.ts';

// tell the player who came and went
export const who = (p, what) =>
  p.hi?.view ||
  G.local('who', {
    name: (G.players.get(p.id) || net.room?.people.find((x) => x.id === p.id))?.name || nameOf(p.hi.n),
    what,
  });

function guardOf(id) {
  // kept when a player drops off, so coming back does not wipe the slate
  let g = S.guards.get(id);
  if (!g) {
    if (S.guards.size >= 64) {
      S.guards.delete(S.guards.keys().next().value);
    }
    S.guards.set(id, (g = new Guard()));
  }
  return g;
}

// The entry for a sender, made on first word. null when blocked.
export function peer(id) {
  if (blocked.has(id)) {
    return null;
  }
  let p = S.peers.get(id);
  if (!p) {
    S.peers.set(id, (p = { id, hi: null, last: now(), off: null, guard: guardOf(id), initAt: -99 }));
  }
  return p;
}

// The game as it stands. Too big for its schema, it would be a broken message and the newcomer would get nothing,
// so the parts that matter least are left out
function whole() {
  const d = { world: G.world?.state?.() ?? null, mods: collect() },
    fits = (o) => CONTROL.init(JSON.parse(JSON.stringify(o))) !== undefined;
  if (fits(d)) {
    return d;
  }
  console.warn('init does not fit its schema: ' + JSON.stringify(d).length + ' characters');
  const less = { world: d.world, mods: { ...d.mods } };
  for (const k of ['den', 'party', 'props', 'weapons', 'powers', 'vehicles']) {
    delete less.mods[k];
    if (fits(less)) {
      return less;
    }
  }
  return d;
}

// host: let somebody in
export function admit(p) {
  if (!p.hi || blocked.has(p.id)) {
    return;
  }
  if (p.hi.view) {
    // no seat, no body: only the game as it stands
    if (now() - p.initAt < 4) {
      return;
    }
    p.initAt = now();
    sync();
    pump(true);
    S.tr.send(frame(null, [['init', whole()]]), p.id);
    return;
  }
  if (!G.players.has(p.id)) {
    if (!duel()) {
      for (const q of [...S.peers.values()]) {
        if (q !== p && q.hi && !q.hi.view && q.hi.n === p.hi.n && now() - q.last > 6) {
          gone(q.id);
        }
      }
    }
    if (humans().length >= seats()) {
      return;
    }
    if (duel() && S.ref.begun) {
      G.start('duel', { map: G.mapId });
    } // somebody new: from the start, this also lets them in
    if (!G.players.has(p.id)) {
      add(p, true);
    }
  }
  if (now() - p.initAt < 4) {
    return;
  }
  p.initAt = now();
  fill();
  sync();
  pump(true);
  // duel.js stops the round while I collect, if it did not see the break before. Only then is the wait over
  S.tr.send(frame(null, [['init', whole()]]), p.id);
  S.waiting = false;
}

// Make the body of another player. The host drops the weakest bot when the room is full.
export function add(p, say?) {
  if (p.hi.view) {
    return;
  }
  const o = makePlayer({
    id: p.id,
    name: alone(
      nameOf(p.hi.n),
      [...G.players.values()].filter((x) => !x.bot).map((x) => x.name),
    ),
    owner: p.id,
    look: { ...p.hi.look },
    rank: p.hi.rank | 0,
    pr: clamp(p.hi.pr | 0, 0, 10),
    alive: false,
  });
  o.p.set(0, -20, 0);
  o.fresh = true;
  if (G.isHost && G.players.size >= MAX) {
    // a bot gives up its seat
    const b = [...G.players.values()].filter((x) => x.bot).sort((a, b) => a.score - b.score)[0];
    if (b) {
      G.bots?.remove?.(b.id);
      drop(b.id);
    }
  }
  G.players.set(p.id, o);
  G.local('join', { id: p.id });
  giveBack(p, o); // after the join, which starts everybody at zero
  if (say && !duel() && now() - S.onAt > 2) {
    who(p, 'joined');
  }
}

// Take a body out of the game (never my own).
export function drop(id) {
  if (G.players.has(id) && id !== G.me) {
    G.local('gone', { id });
    G.players.delete(id);
  }
}

// A connection left for good.
export function gone(id) {
  const p = S.peers.get(id);
  if (!p) {
    return;
  }
  if (p.hi && !(duel() && live() && G.rules?.duel?.n)) {
    who(p, 'left');
  }
  remember(p);
  S.peers.delete(id);
  G.local('lobby');
  S.waiting = false;
  if (duel() && live() && !S.peers.size) {
    G.isHost = true;
  } // whoever stays runs the duel, and says that the other one left
  drop(id);
  if (S.view && !playersLeft()) {
    return closed();
  }
  if (!live() || !G.isHost) {
    return;
  }
  if (duel() && !S.peers.size && G.phase === 'play' && G.rules?.duel?.n === 0) {
    return regroup();
  } // it never began
  fill();
  sync();
}

// a dropped line or a reload keeps the score: whoever comes back by the same name in the same round gets it again
const KEPT = 90;

// Keep the score of who drops.
function remember(p) {
  const o = G.players.get(p.id);
  if (o && p.hi && !p.hi.view && live() && !duelish()) {
    S.past.set(p.hi.n, { score: o.score, splats: o.splats, deaths: o.deaths, round: S.round, at: now() });
  }
}

// And give it back.
function giveBack(p, o) {
  const q = S.past.get(p.hi.n);
  if (!q || q.round !== S.round || now() - q.at > KEPT) {
    return;
  }
  S.past.delete(p.hi.n);
  for (const k of ['score', 'splats', 'deaths']) {
    o[k] = q[k] | 0;
  }
}

// Shut somebody out. Their being host means I leave.
export function block(id) {
  if (!S?.tr || id === G.me || !S.peers.has(id)) {
    return false;
  }
  const host = id === S.tr.host,
    pub = S.tr.pub,
    code = S.tr.code,
    game = S.game;
  blocked.add(id);
  S.peers.delete(id);
  drop(id);
  if (host) {
    if (S.view) {
      net.leave();
    } else if (pub) {
      left.add(code);
      enter('quick', { not: code, game });
    } else {
      net.leave();
    }
    G.ui?.toast?.('You left that room');
  } else if (S.tr.host === S.tr.id) {
    S.tr.tell('kick ' + id);
    if (live()) {
      fill();
      sync();
    }
  } else {
    S.tr.tell('block ' + id);
  } // the relay keeps them quiet, also when they come back
  G.local('lobby');
  return true;
}
