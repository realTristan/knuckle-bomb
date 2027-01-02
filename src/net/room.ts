// The life of a room: lobby, match, back to lobby. lead() runs on the page that becomes host, begin() on every page.
// A private room waits for Start, a random one for a second player, a hideout not at all.
// The kept* rules are those of a host who left: the room keeps them.
// Careful: G.leave() and G.start() raise 'left' and 'started', which net.ts listens to. S.starting is set around them
// so that they are not taken for the player leaving.

import { G } from '../core.ts';
import { LEVELS } from './schema.ts';
import { FULL, forMode } from '../options.ts';
import { Watch } from './watch.ts';
import { S, duelish, zombie, duel, modeOf, hi, queue, guest, now } from './session.ts';
import { status, net } from './api.ts';
import { pump } from './move.ts';
import { admit } from './peers.ts';
import { sync } from './sync.ts';
import { fill } from './host.ts';

// nobody plays yet: a lobby waits for its host to press Start, a random match for the first other player
function hold() {
  const pub = S.tr.pub;
  S.hold = S.lobbied = true;
  S.lobby = false;
  if (!pub) {
    tellLobby();
  }
  status(pub ? 'alone' : 'lobby');
  G.local('lobby');
}

// a room keeps its rules when its host leaves
const ownLevel = () => (LEVELS.includes(G.save.data.set.bots) ? G.save.data.set.bots : 'medium');

// The rules, map size and bot level of the room as its host has them.
export const myLevel = () => S.kept?.level || ownLevel();

// random rooms, 1v1s and Zombies are always played large
const ownSize = () => (S.tr.pub || duelish() || zombie() ? 'l' : G.save.data.set.size || 'l');

export const mySize = () => S.kept?.size || ownSize();

// a random room has the full rules for everybody
const ownOpts = () => (S.tr.pub ? { ...FULL, ups: !duel() } : forMode(G.save.data.set, modeOf(S.game)));

export const myOpts = () => S.kept?.opts || ownOpts();

// the whole room goes back to its lobby, with the same code and everybody in it
export function toLobby() {
  const s = S,
    host = G.isHost;
  s.starting = true;
  s.on = s.go = false;
  s.round = 0;
  s.ref.clear();
  s.past.clear(); // the scores of the last game are nobody's in the next
  s.watch = new Watch();
  s.out.length = 0;
  s.ready = false;
  for (const p of s.peers.values()) {
    p.initAt = -99;
    // not 0: control.ts compares with S.moved, which is 0 too, and then nobody gets an init in the next game
    delete p.gotInit;
    p.ready = false;
  }
  G.online = false;
  G.isHost = true;
  G.leave();
  s.starting = false;
  if (S !== s) {
    return;
  }
  G.me = 'me';
  if (host) {
    s.tr.tell('back');
    s.tr.tell((s.word = 'free'));
    return hold();
  }
  s.hold = false;
  s.lobby = s.lobbied = true;
  status('lobby');
  G.local('lobby');
}

// Host: say how the lobby stands now (after every change in it).
export function tellLobby() {
  hi();
  queue('lobby', {
    bots: !S.nobots,
    opts: myOpts(),
    level: myLevel(),
    map: S.map || '',
    size: mySize(),
    ...(guest() && { game: S.game }),
  });
  pump(true);
}

// alone in a duel: back to waiting for somebody, in the same room
export function regroup() {
  const s = S;
  s.starting = true;
  s.on = s.go = false;
  s.round = 0;
  s.ref.clear();
  s.past.clear(); // the scores of the last game are nobody's in the next
  s.watch = new Watch();
  s.nobots = false;
  G.online = false;
  G.isHost = true;
  G.leave();
  s.starting = false;
  G.me = 'me';
  s.tr.tell('back');
  s.tr.tell((s.word = 'free'));
  hold();
}

// Take over the room as its host: into the lobby, or straight into the match.
export function lead() {
  if (!S.go && S.game !== 'den' && (!S.tr.pub || (S.kind === 'quick' && !S.peers.size))) {
    return hold();
  } // a hideout has no lobby
  S.hold = S.lobby = false;
  begin(true);
  S.round = 1;
  for (const p of S.peers.values()) {
    admit(p);
  }
  hi();
  sync();
}

// Start the match on this page. host: I run it. map and size come from the host.
export function begin(host, map = G.maps.next(modeOf(S.game)), size = mySize()) {
  if (!G.maps.has(map) || !G.variants.has(net.opts.kind)) {
    net.leave();
    return status('failed', 'offline');
  } // its file never came
  const s = S,
    first = !S.on,
    keep = first && host && S.kind === 'public' && !duel() && G.mode === 'match';
  S.on = S.ran = true;
  S.onAt = now();
  G.online = true;
  G.isHost = host;
  if (keep) {
    rename(S.tr.id);
  } else {
    S.starting = true;
    G.me = S.tr.id;
    if (S.view) {
      G.watch?.joining(true);
    }
    G.start(modeOf(S.game), { map, size });
    S.starting = false;
    if (s.view) {
      G.watch?.ghost();
    }
  }
  // not at once: whoever takes over must have heard first that it began
  if (document.hidden) {
    setTimeout(() => {
      if (S === s && S.on && document.hidden) {
        S.tr.tell('away');
      }
    }, 2000);
  }
  if (host) {
    fill();
  }
  status('on');
}

// the same match goes on, but I have another id
export function rename(id) {
  const old = G.me,
    me = G.self();
  G.me = id;
  if (me) {
    G.players.delete(old);
    me.id = id;
    G.players.set(id, me);
  }
  for (const p of G.players.values()) {
    for (const k of ['owner', 'lastHit', 'nemesis', 'burnBy']) {
      if (p[k] === old) {
        p[k] = id;
      }
    }
  }
  if (G.rules?.golden?.id === old) {
    G.rules.golden.id = id;
  }
  G.local('renamed', { from: old, to: id });
}
