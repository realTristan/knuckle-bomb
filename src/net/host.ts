// Who runs the room. The relay picks the host; newHost() moves the job, with the clock and the scores everybody
// already keeps. For SETTLE seconds what the old host said still counts (wasHost, settling).
// solo(): the relay is gone, the others disappear and my match goes on with bots (a 1v1 asks for its seat instead).
// Careful: bots() clears p.net, or the new owner keeps drawing them from old positions.

import { closed } from './api.ts';
import { G } from '../core.ts';
import { FULL } from '../options.ts';
import { MAX } from './transport.ts';
import { S, now, playersLeft, hi, SETTLE, live, end, duel, mark, humans, seats, setSession } from './session.ts';
import { lead, rename } from './room.ts';
import { admit, drop } from './peers.ts';
import { sync } from './sync.ts';
import { status } from './api.ts';
import { remake, backIn, comeBack } from './reconnect.ts';

// All bots now belong to owner.
function bots(owner) {
  for (const p of G.players.values()) {
    if (p.bot) {
      p.owner = owner;
      p.net = null;
    }
  }
}

// The relay gives the job to id.
export function newHost(id) {
  const s = S,
    me = id === S.tr.id,
    was = S.chief,
    here = S.tr.ids.has(was);
  S.chief = id;
  S.was = here ? was : null;
  const t = (S.moved = S.syncAt = now());
  if (s.view && (me || !s.on)) {
    if (me && !playersLeft()) {
      closed();
    }
    return;
  } // a viewer never runs a room
  if (!S.on) {
    if (!me) {
      S.hold = false;
      hi();
      return G.local('lobby');
    }
    if (S.hold) {
      return;
    }
    // somebody who still is here only gives this job away in a match that runs
    if (here) {
      S.go = true;
    }
    if (S.opts) {
      S.kept = { level: S.level || 'medium', size: S.size || 'l', opts: S.opts };
    }
    const lobby = S.lobby;
    lead();
    if (lobby && S?.hold) {
      G.local('who', { name: '', what: 'host' });
    }
    return;
  }
  G.isHost = id === G.me;
  S.watch.host();
  bots(id);
  G.local('host', { id });
  // whatever already stands in the world may go on hurting under its new page: the guards must not turn that away
  for (const [w, by] of G.weapons?.out?.() || []) {
    S.peers.get(G.players.get(by)?.owner)?.guard.credit(w, by);
  }
  if (!G.isHost) {
    return;
  }
  if (S.level) {
    S.kept = { level: S.level, size: S.size || 'l', opts: S.opts || FULL };
  }
  const take = () => {
    if (S !== s || !G.isHost || S.moved !== t) {
      return;
    }
    if (!S.waiting) {
      for (const p of S.peers.values()) {
        p.initAt = -99;
        admit(p);
      }
    }
    fill();
    sync();
    busy();
  };
  if (here) {
    setTimeout(take, SETTLE * 1000);
  } else {
    take();
  }
}

// What the last host decided can still be on its way, and counts
export const wasHost = (id) => S.was === id && now() - S.moved < SETTLE * 2,
  settling = () => live() && G.isHost && S.was != null && S.tr.ids.has(S.was) && now() - S.moved < SETTLE;

// the relay is gone: everybody else leaves and the match goes on with bots
export function solo(why) {
  const code = S.tr.code,
    broke = why === 'offline' || why === 'idle',
    others = S.peers.size > 0;
  if (S.view) {
    end();
    return status('failed', why === 'offline' || why === 'idle' ? 'lost' : why);
  }
  if (!S.on) {
    const again = broke && !others && S.hold && !S.tr.pub && S.game !== 'den' ? S.game : null;
    end();
    if (again) {
      return void remake(again);
    }
    if (broke && others) {
      return void backIn(code);
    }
    const lost = broke ? 'lost' : why;
    return status('failed', why === 'idle' ? 'nobody' : lost);
  }
  // Careful: a tournament played on offline was left by duel.ts the next frame, which also called off the way back
  if (S.game === 'cup') {
    end();
    return broke && others ? void backIn(code) : status('failed', broke ? 'lost' : why);
  }
  if (duel()) {
    if (broke && S.tr.key && others) {
      return void comeBack();
    }
    end();
    return status('failed', broke ? 'lost' : why);
  }
  for (const id of [...S.peers.keys()]) {
    drop(id);
  }
  setSession(null);
  mark('');
  G.online = false;
  G.isHost = true;
  bots(G.me);
  rename('me');
  G.local('host', { id: 'me' });
  fill();
  if (broke && others) {
    backIn(code);
  } else {
    status('failed', broke ? 'lost' : why);
  }
}

// in Zombies bots only fill up to four in all
export const fill = () => {
  busy();
  if (G.isHost && (G.mode === 'match' || G.mode === 'horror' || G.mode === 'zombie')) {
    G.bots?.fill?.(
      S?.nobots && humans().length > 1 ? 0 : Math.max(0, (G.mode === 'zombie' ? 4 : MAX) - humans().length),
    );
  }
};

// Host: tell the relay whether a random player may be sent here.
export const busy = () => {
  const word = G.phase === 'results' || humans().length >= seats() ? 'busy' : 'free';
  if (G.isHost && S?.tr && S.word !== word) {
    S.word = word;
    S.tr.tell(word);
  }
};
