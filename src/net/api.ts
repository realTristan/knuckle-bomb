// G.net: what screens and other parts call (types in src/types/net.ts). Also status(), which tells the screens how
// joining goes through the local 'net' event.
// Careful: this object is built while the modules load. Do not read anything from another file of src/net/ directly in
// it (use a function or a getter), the files import each other in circles and the value may not exist yet.

import { G, clamp } from '../core.ts';
import type { Net } from '../types/net.ts';
import { MAX, CODE, isLocal, canPlay } from './transport.ts';
import { FULL, forMode } from '../options.ts';
import { ZOMBIES } from '../maps/list.ts';
import { EVENTS } from './schema.ts';
import {
  blocked,
  S,
  end,
  mark,
  queue,
  myRank,
  myPr,
  nameOf,
  look,
  alone,
  duel,
  horror,
  zombie,
  cup,
  seats,
  live,
  OWN,
  newWish,
  now,
  modeOf,
  hi,
} from './session.ts';
import { enter } from './join.ts';
import { KINDS } from '../variants/list.ts';
import { sidesFor } from '../variants/shared/sides.ts';
import { pump } from './move.ts';
import { myOpts, myLevel, mySize, lead, toLobby, tellLobby } from './room.ts';
import { block } from './peers.ts';
import { tick } from './tick.ts';
import { wasHost, settling } from './host.ts';

// Say how the connection stands. Screens listen to the local 'net' event.
export function status(s, why = '') {
  if (net.status === s && net.why === why) {
    return;
  }
  net.status = s;
  net.why = net.error = why;
  G.local('net', { status: s, why });
}

// quick, host and join give a promise: true once the room answers, false when it did not work (see net.why)
const gameOf = (k, own?) => (k === 'duel' || (own && (k === 'horror' || k === 'zombie' || k === 'den')) ? k : 'match');

// G.net.
export const net: Net = (G.net = {
  status: 'off',
  why: '',
  error: '',
  last: '',
  MAX,
  blocked,
  // join a room only to look on (src/watch.ts). offer: the code of a room that had no seat for me
  offer: '',
  get viewer() {
    return !!S?.view;
  },
  watch(code) {
    const c = String(code || '').toUpperCase();
    net.offer = '';
    if (!/^[A-Z]{5}$/.test(c)) {
      status('failed', 'not found');
      return Promise.resolve(false);
    }
    return enter('join', { code: c, view: true });
  },
  quick: (kind) => enter('quick', { game: gameOf(kind) }),
  host: (pub, kind) => enter(pub ? 'public' : 'private', { game: gameOf(kind, !pub) }),
  // link: from an invitation or the address bar, not typed
  async join(code, link) {
    const c = String(code || '').toUpperCase();
    net.offer = '';
    if (c.length !== 5 || [...c].some((x) => !CODE.includes(x))) {
      net.status = '';
      status('failed', 'not found');
      return false;
    }
    return enter('join', { code: c, link });
  },
  leave() {
    newWish();
    end();
    mark('');
    status('off');
  },
  // tell the room about a new rank
  ranked() {
    if (!S?.tr) {
      return;
    }
    queue('rank', { rank: myRank(), pr: myPr() });
    pump(true);
    if (!S.on) {
      G.local('lobby');
    }
  },
  // the lobby: who is in it, and what its host can do. null once the match runs
  get room() {
    if (!S?.tr || S.on || (!S.hold && !S.lobby)) {
      return null;
    }
    const host = S.tr.host,
      one = (id, h, me) => ({
        id,
        me,
        host: id === host,
        name: nameOf(h.n),
        look: h.look,
        rank: h.rank | 0,
        pr: clamp(h.pr | 0, 0, 10),
        side: me ? (S.side ?? -1) : (h.side ?? -1),
      });
    const people = [
        ...(S.view ? [] : [one(S.tr.id, { n: S.name, look: look(G.save.data), rank: myRank(), pr: myPr() }, true)]),
        ...[...S.peers.values()].filter((p) => p.hi && !p.hi.view).map((p) => one(p.id, p.hi, false)),
      ],
      had = [];
    for (const p of people) {
      had.push((p.name = alone(p.name, had)));
    }
    return {
      random: S.tr.pub,
      duel: duel(),
      horror: horror(),
      zombie: zombie(),
      cup: cup(),
      host: !!S.hold,
      bots: !S.nobots,
      opts: S.hold ? myOpts() : S.opts || FULL,
      level: S.hold ? myLevel() : S.level || 'medium',
      map: S.map || '',
      size: S.hold ? mySize() : S.size || 'l',
      full: people.length >= seats(),
      people: people.sort((a, b) => Number(b.host) - Number(a.host)),
    };
  },
  start() {
    if (!S?.hold || (duel() && !S.peers.size)) {
      return;
    }
    const size = KINDS[myOpts().kind]?.size;
    // the sides as the lobby showed them
    S.sides = size ? sidesFor(this.room.people, size) : undefined;
    S.go = true;
    lead();
  },
  // a private room with friends that is not a 1v1: it stays together, see src/party.ts
  get private() {
    return live() && !S.tr.pub && !duel();
  },
  toLobby() {
    if (!live() || !G.isHost || S.tr.pub || duel()) {
      return;
    }
    queue('back', {});
    pump(true);
    toLobby();
  },
  // another mode in the same room, picked by its host in the lobby. The relay does not know the difference
  setGame(g) {
    if (!S?.hold || S.tr.pub || duel() || !['match', 'horror', 'zombie', 'cup'].includes(g)) {
      return;
    }
    // a room that kept the rules of a host who left keeps them: only what was picked changes
    const k = S.kept;
    S.kept = k && {
      level: k.level,
      size: k.size,
      opts: g === 'match' && S.game === 'match' && k.opts ? forMode({ ...k.opts, kind: G.save.data.set.kind }, g) : null,
    };
    S.game = net.last = g;
    S.map = '';
    tellLobby();
    G.local('lobby');
  },
  get fillsBots() {
    return !!S && !S.nobots;
  },
  ready: (id) => !!S?.tr && (id === S.tr.id || id === G.me ? !!S.ready : !!S.peers.get(id)?.ready),
  setReady(r) {
    if (!S?.tr || S.view) {
      return;
    }
    S.ready = !!r;
    queue('ready', { r: !!r });
    pump(true);
    G.local('lobby');
  },
  // 2v2 and 3v3: which side somebody picked, -1 for nobody's pick. Everybody picks their own, in the lobby
  sideOf: (id) => S?.sides?.get(id) ?? (id === S?.tr?.id || id === G.me ? S?.side : S?.peers.get(id)?.hi?.side) ?? -1,
  setSide(t) {
    if (!S?.tr || S.view || S.on) {
      return;
    }
    S.side = t ? 1 : 0;
    hi();
    pump(true);
    G.local('lobby');
  },
  // '' is a new random one every time
  setSize() {
    if (S?.hold) {
      if (S.kept) {
        S.kept.size = null;
      }
      tellLobby();
      G.local('lobby');
    }
  },
  get size() {
    return S?.tr ? mySize() : '';
  },
  setMap(id) {
    if (S?.hold) {
      S.map = G.maps.known(id) && (!zombie() || ZOMBIES.includes(id)) ? id : '';
      tellLobby();
      G.local('lobby');
    }
  },
  get map() {
    return S?.map || '';
  },
  // how good the bots of the room are, as its host said. Empty for the host itself
  get level() {
    if (!S?.tr) {
      return '';
    }
    return S.tr.id !== S.tr.host ? S.level : S.kept?.level || '';
  },
  // the rules of this match, see src/options.ts. Without a room they are my own
  get opts() {
    if (G.variants?.id == 'adventure') {
      return FULL;
    }
    if (!S?.tr) {
      return forMode(G.save.data.set, G.mode);
    }
    return S.tr.id === S.tr.host ? myOpts() : S.opts || FULL;
  },
  // change: only what was picked. Careful: the kept rules were dropped whole, and one switch changed the mode
  setOpts(change) {
    if (S?.hold) {
      if (S.kept?.opts) {
        S.kept.opts = forMode({ ...S.kept.opts, ...change }, modeOf(S.game));
      }
      tellLobby();
      G.local('lobby');
    }
  },
  setBots(on) {
    if (S?.hold) {
      S.nobots = !on;
      tellLobby();
      G.local('lobby');
    }
  },
  // my choice of how good the bots are changed, see src/bots.ts
  setLevel() {
    if (S?.hold) {
      if (S.kept) {
        S.kept.level = null;
      }
      tellLobby();
      G.local('lobby');
    }
  },
  // people only looking on: no body and no seat, but they can be blocked
  get watchers() {
    return live() ? [...S.peers.values()].filter((p) => p.hi?.view).map((p) => ({ id: p.id, name: nameOf(p.hi.n) })) : [];
  },
  // nothing has come for a while: '', 'Weak signal' or 'Reconnecting'
  get weak() {
    if (net.status === 'again') {
      return 'Reconnecting';
    }
    if (!S?.tr || (!S.on && !net.room)) {
      return '';
    }
    if (S.trying) {
      return 'Reconnecting';
    }
    const host = S.tr.host === S.tr.id ? null : S.peers.get(S.tr.host);
    // the host hears the relay (a pong), a guest hears the host: a frame twice a second, every 2.5 s in a lobby
    let quiet = S.tr.heard ? (performance.now() - S.tr.heard) / 1000 : 0;
    if (host) {
      quiet = now() - host.last;
    }
    return quiet > (S.on ? 3 : 4.5) ? 'Weak signal' : '';
  },
  broadcast(t, d) {
    if (!live() || S.view || !OWN(EVENTS, t) || (t === 'hit' && d.by == null)) {
      return;
    } // each client works out harm from the world for itself
    if (isLocal && EVENTS[t](JSON.parse(JSON.stringify(d))) === undefined) {
      console.warn('event does not fit its schema: ' + t, JSON.stringify(d));
    }
    queue(t, d);
  },
  // all frames go to everybody, so this only says whom it is for
  to(id, t, d) {
    net.broadcast(t, d);
  },
  block,
  get busy() {
    return !!S?.tr;
  },
  tick,
  get had() {
    return S?.had;
  }, // hp I had before I loaded the page again
  get kind() {
    return S ? S.game : '';
  }, // 'match', 'duel', 'horror' or 'zombie'
  get waiting() {
    return live() && !!S.waiting;
  }, // a duel where one side just lost the connection, for ten seconds at most
  get code() {
    return live() || net.room ? S.tr.code : '';
  },
  get link() {
    return live() || net.room ? location.origin + location.pathname + '#room=' + S.tr.code : '';
  },
  // the host, or the last one a moment after the job changed hands. settling: I am new in it and decide nothing yet
  rules: (id) => live() && (id === S.tr.host || wasHost(id)),
  get settling() {
    return settling();
  },
  get hostId() {
    return live() ? S.tr.host : null;
  },
  get ping() {
    return live() ? Math.round(S.tr.rtt) : 0;
  },
  get peers() {
    return live()
      ? [...S.peers.keys()].filter((id) => G.players.has(id)).map((id) => ({ id, host: id === S.tr.host }))
      : [];
  },
});

G.noNet = !canPlay;

// the room shut on us, say it and go home
export const closed = () => {
  net.leave();
  status('failed', 'closed');
};
