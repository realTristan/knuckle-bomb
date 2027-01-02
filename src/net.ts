// Online play. Every player simulates only itself. One of them, the host, also runs the clock, the scores,
// the bots and the chaos. Messages go through the relay in relay/, which only passes them on.
import type { Net } from './types/net.ts';
import { FULL, forMode } from './options.ts';
import { G, V, clamp, makePlayer, GUNS, CHARS, FITS, skinOf } from './core.ts';
import {
  PROTOCOL,
  EVENTS,
  CONTROL,
  MATCH_ONLY,
  DUEL_ONLY,
  HORROR_ONLY,
  HORROR_TOO,
  ZOMBIE_ONLY,
  NOT_ZOMBIE,
  STATE,
  WKEYS,
  MOVES,
  STATUS,
  LEVELS,
} from './net/schema.ts';
import { rankOf } from './ranks.ts';
import { ZOMBIES } from './maps/list.ts';
import { cleanName } from './names.ts';
import { LISTS, EXTRA } from './extras/list.ts';
import { Guard } from './net/guard.ts';
import { Watch } from './net/watch.ts';
import { Referee, WIN } from './net/referee.ts';
import { open, isLocal, canPlay, CODE, MAX, SEATS } from './net/transport.ts';
const SETTLE = 0.7; // seconds a new host waits for what the last one said
const FAST = 0.1,
  FAR = 0.19,
  SLOW = 0.5,
  LATE = 0.15; // seconds between frames: in a fight, with nobody near, and when still. Others are drawn LATE behind
const OWN = Object.hasOwn,
  now = () => performance.now() / 1000;
/** one connection to one room, from asking for it until leaving. Everything in it dies with the room */
interface Session {
  kind: string;
  tries: number;
  /** match, duel, horror, zombie, cup or den */
  game: string;
  ref: Referee;
  tr: any;
  on: boolean;
  round: number;
  peers: Map<string, Peer>;
  guards: Map<string, Guard>;
  out: [string, any][];
  past: Map<string, { score: number; splats: number; deaths: number; round: number; at: number }>;
  name: string;
  sentAt: number;
  last: string;
  watch: Watch;
  doubt: number;
  doubtAt: number;
  chief: string | null;
  view: boolean;
  on_?: any;
  map?: string;
  t0?: number;
  early?: boolean;
  seat?: any;
  returned?: boolean;
  said?: [string, string];
  waiting?: boolean;
  trying?: boolean;
  hold?: boolean;
  lobby?: boolean;
  lobbied?: boolean;
  starting?: boolean;
  go?: boolean;
  ran?: boolean;
  ready?: boolean;
  nobots?: boolean;
  kept?: { level?: string; size?: string; opts?: any } | null;
  opts?: any;
  level?: string;
  size?: string;
  was?: string | null;
  moved?: number;
  syncAt?: number;
  onAt?: number;
  roundAt?: number;
  had?: number;
  shut?: number;
  again?: boolean;
  hid?: number;
  dirty?: boolean;
}
/** somebody else in the room, as this page knows them */
interface Peer {
  id: string;
  hi: any;
  last: number;
  off: number | null;
  guard: Guard;
  initAt: number;
  ready?: boolean;
  gotInit?: number;
}
/** what to join and how. quiet: trying to get back in after the connection broke */
interface EnterOptions {
  game?: string;
  code?: string;
  link?: boolean;
  view?: boolean;
  quiet?: boolean;
  seat?: any;
  key?: string;
  not?: string;
}
let S: Session = null;
let wish = 0; // goes up when the player decides something, so an old try to get back in stops
let turnAt = -99; // when the last duel round began, both are put back to their ends then
const blocked = new Set<string>(),
  left = new Set<string>(); // players, and public rooms I walked out of

// a look travels as numbers, a name as cleaned text that is only ever shown as text
const nameOf = (n) => cleanName(n) || 'Monke';
const look = (l) => ({
  char: clamp(l.char | 0, 0, CHARS.length - 1),
  fit: clamp(l.fit | 0, 0, FITS.length - 1),
  tag: clamp(l.tag | 0, 0, 99),
  title: clamp(l.title | 0, 0, 99),
  skin: skinOf({ skin: l.skin }),
  skins: Object.fromEntries(GUNS.map((k) => [k, skinOf(l, k)]).filter((q) => q[1] !== l.skin)),
  ...Object.fromEntries(EXTRA.map((k) => [k, clamp(l[k] | 0, 0, LISTS[k].length - 1)])),
});

function status(s, why = '') {
  if (net.status === s && net.why === why) {
    return;
  }
  net.status = s;
  net.why = net.error = why;
  G.local('net', { status: s, why });
}
const queue = (t, d) => {
  if (S.tr.ids.size && S.out.length < 400) {
    S.out.push([t, d]);
  }
};
const myRank = () => rankOf(G.save.data.rank?.pts).i,
  myPr = () => clamp(G.save.data.rank?.pr | 0, 0, 10);
const hi = () =>
  queue('hi', {
    v: PROTOCOL,
    n: S.name,
    look: look(G.save.data),
    rank: myRank(),
    pr: myPr(),
    ...(S.view && { view: true }),
  });
// somebody only watching (js/watch.js) has no body, takes no seat and may say nothing but hello
const playersLeft = () => [...S.peers.values()].some((p) => !p.hi?.view),
  closed = () => {
    net.leave();
    status('failed', 'closed');
  };
const humans = () => [...G.players.values()].filter((p) => !p.bot);
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
// two can roll the same name
const alone = (n, taken) => {
  let k = 1,
    m = n;
  while (taken.includes(m)) {
    m = n + ' ' + ++k;
  }
  return m;
};
// the room stays in the address bar, so loading the page again leads back in
const mark = (c) => {
  const h = c ? '#room=' + c : '';
  if (location.hash !== h) {
    history.replaceState(null, '', location.pathname + location.search + h);
  }
};
// tell the player who came and went
const who = (p, what) =>
  p.hi?.view ||
  G.local('who', {
    name: (G.players.get(p.id) || net.room?.people.find((x) => x.id === p.id))?.name || nameOf(p.hi.n),
    what,
  });
const live = () => !!S && S.on,
  seats = () => SEATS[S.game] || MAX,
  duel = () => S?.game === 'duel',
  horror = () => S?.game === 'horror',
  zombie = () => S?.game === 'zombie';
// Horror, Zombies and a tournament (js/cup.js): for the relay a match like any other. A tournament plays like a 1v1
const cup = () => S?.game === 'cup',
  duelish = () => duel() || cup(),
  modeOf = (g) => (g === 'cup' ? 'duel' : g);
const guest = () => horror() || zombie() || cup() || S?.game === 'den';
// what can be done in somebody's hideout (js/hideout): walk about, dance, shoot the targets, play with the things
const DEN_OK = new Set(['den', 'denuse', 'shot', 'boom', 'emote', 'act', 'slap', 'slam', 'spawn', 'say', 'drone']);

// joining

// kind: quick, public, private or join. o.game: 'match', 'duel', 'horror' or 'zombie'. With a code the relay says which one it is.
// For the relay Horror and Zombies are a match like any other, the host tells the others (lobby, sync)
// quiet: trying to get back in after the connection broke
async function enter(kind: string, o: EnterOptions = {}, tries = 0): Promise<boolean | string> {
  if (!o.quiet) {
    wish++;
  }
  end();
  const s: Session = (S = {
    kind,
    tries,
    game: o.game || 'match',
    ref: new Referee(),
    tr: null,
    on: false,
    round: 0,
    peers: new Map(),
    guards: new Map(),
    out: [],
    past: new Map(),
    name: nameOf(G.save.data.name),
    sentAt: 0,
    last: '',
    watch: new Watch(),
    doubt: 0,
    doubtAt: 0,
    chief: null,
    view: !!o.view,
  });
  s.on_ = listeners(s);
  net.last = s.game;
  if (!o.quiet) {
    status({ quick: 'finding', join: 'joining' }[kind] || 'making');
  }
  try {
    const tr = await open(kind, { ...o, game: guest() ? 'match' : o.game }, s.on_);
    if (S !== s) {
      tr.close();
      return;
    }
    s.tr = tr;
    if (!guest() || tr.game === 'duel') {
      s.game = tr.game;
    } else {
      s.map = G.maps[s.game];
    }
    s.t0 = now();
    s.chief = tr.host;
    net.last = s.game;
    // a viewer stands last in line to run a room, and a 1v1 has no third seat
    if (s.view) {
      if (tr.game === 'duel' || tr.host === tr.id) {
        const why = tr.game === 'duel' ? 'no watching' : 'not found';
        end();
        status('failed', why);
        return false;
      }
      tr.tell('away');
    }
    // I loaded the page again in the middle of a 1v1. Keep the seat warm until the game is here, then hear how it stands
    if (o.seat && tr.id === o.seat.id) {
      s.early = true;
      let got = !o.seat.map;
      if (!got) {
        Promise.resolve(G.maps.load(o.seat.map))
          .catch(() => {})
          .then(() => {
            got = true;
          });
      }
      for (let i = 0; !G.ready || !got; i++) {
        if (i % 30 === 0) {
          tr.send(frame(null, []));
        }
        await sleep(0.05);
        if (S !== s) {
          return;
        }
      }
      s.early = false;
      s.t0 = now();
      s.chief = tr.host;
      if (o.seat.n) {
        s.seat = o.seat;
        s.returned = true;
      }
    }
    if (kind === 'quick' && left.has(tr.code)) {
      return another();
    }
    mark(s.view ? '' : tr.code); // loading the page again would join as a player
    for (const id of tr.ids) {
      peer(id);
    }
    if (s.said) {
      receive(s.said[0], s.said[1]);
      if (S !== s) {
        return;
      }
    } // who the other one is
    if (tr.host === tr.id) {
      lead();
    } else {
      if (!o.quiet) {
        status('joining');
      }
      hi();
      pump(true);
    }
    return true;
  } catch (e) {
    if (S !== s) {
      return;
    }
    S = null;
    const why = /^[a-z ]{1,20}$/.test(e.message) ? e.message : 'offline';
    if (o.quiet) {
      return why;
    }
    if (why !== 'offline') {
      mark('');
    } // or loading the page again is another try
    status('failed', o.link && why === 'not found' ? 'closed' : why);
    return false;
  }
}
// The line broke while others were in the room. They are still there, so go back to them
async function backIn(code) {
  const w = ++wish;
  status('again');
  for (const s of [1, 3, 6]) {
    await sleep(s);
    if (w !== wish) {
      return;
    }
    const r = await enter('join', { code, quiet: true });
    if (w !== wish || r === true) {
      return;
    }
    if (r && !['offline', 'full'].includes(r)) {
      break;
    }
  }
  status('failed', 'lost');
}
// alone in my own lobby when the line broke, say while sending the link from another app. That room is gone
async function remake(game) {
  const w = ++wish;
  status('again');
  for (const s of [1, 3, 6]) {
    await sleep(s);
    if (w !== wish) {
      return;
    }
    const r = await enter('private', { game, quiet: true });
    if (w !== wish) {
      return;
    }
    if (r === true) {
      return void G.ui?.toast?.('New code, send the link again');
    }
    if (r !== 'offline') {
      break;
    }
  }
  status('failed', 'lost');
}
// the page was closed or loaded again a moment ago, in a 1v1 with somebody
const SEAT = 'kb.seat';
function keepSeat() {
  if (!duel() || !S.tr?.key || !S.tr.ids.size || !S.tr.snap || net.status === 'off') {
    return;
  }
  const d = G.rules?.duel;
  if (d?.left || G.phase === 'results') {
    return;
  }
  try {
    sessionStorage.setItem(
      SEAT,
      JSON.stringify({
        code: S.tr.code,
        key: S.tr.key,
        id: S.tr.id,
        at: Date.now(),
        map: d?.n ? G.mapId : '',
        hp: d?.cut?.hp ?? G.self()?.hp ?? 100,
        ...S.ref.note(),
      }),
    );
  } catch {
    return;
  }
  S.tr.snap();
}
async function takeSeat() {
  let o = null;
  try {
    o = JSON.parse(sessionStorage.getItem(SEAT));
    sessionStorage.removeItem(SEAT);
  } catch {}
  if (
    !o ||
    !(Date.now() - o.at < 25000) ||
    typeof o.code !== 'string' ||
    !Array.isArray(o.wins) ||
    !Array.isArray(o.harm)
  ) {
    return false;
  }
  G.setScreen('duel');
  const w = ++wish;
  for (let i = 0; i < 9; i++) {
    status('again');
    const r = await enter('join', { code: o.code, key: o.key, game: 'duel', quiet: true, seat: o });
    if (w !== wish || r === true) {
      return true;
    }
    if (r && r !== 'offline') {
      break;
    }
    await sleep(1);
    if (w !== wish) {
      return true;
    }
  }
  mark('');
  status('failed', 'lost');
  return true;
}
function listeners(s) {
  const is =
    (f, any?) =>
    (...a) => {
      if (S === s && s.tr && (any || !s.early)) {
        f(...a);
      }
    };
  return {
    join: is((id) => {
      const p = peer(id);
      if (p) {
        p.initAt = -99;
        hi();
      }
      if (s.on) {
        return;
      }
      s.waiting = false;
      if (s.hold && s.tr.pub && p) {
        net.start();
      } else {
        pump(true);
      }
      G.local('lobby');
    }),
    leave: is(gone),
    host: is(newHost),
    data: (id, raw) => {
      if (S !== s || !s.tr) {
        return;
      }
      if (!s.early) {
        receive(id, raw);
      } else if (raw.includes('"hi"')) {
        s.said = [id, raw];
      }
    },
    lost: is(solo, true),
    broken: is(() => {
      s.waiting = true;
    }),
  };
}
// a duel is too good to lose to a bad connection. The relay keeps my seat for ten seconds once it notices, and it can take
// ten more to notice a line that died quietly. I know after four, so keep asking until the seat is gone for sure
async function comeBack() {
  const s = S,
    { key, id, code } = s.tr,
    t0 = now();
  s.trying = true;
  s.waiting = true;
  G.isHost = false;
  s.out.length = 0;
  G.ui?.toast?.('Connection lost, trying again');
  while (S === s && now() - t0 < 17) {
    let tr = null;
    try {
      tr = await open('join', { code, key, game: 'duel' }, s.on_);
    } catch (e) {
      if (['not found', 'removed', 'full'].includes(e.message)) {
        break;
      }
    }
    if (S !== s) {
      tr?.close();
      return;
    }
    if (tr && (tr.id !== id || !tr.ids.size)) {
      tr.close();
      break;
    }
    if (tr) {
      s.tr = tr;
      s.chief = tr.host;
      s.moved = s.syncAt = now();
      s.waiting = s.trying = false;
      s.returned = true;
      G.isHost = tr.host === id;
      for (const q of [...s.peers.keys()]) {
        if (!tr.ids.has(q)) {
          gone(q);
        }
      }
      for (const q of tr.ids) {
        const p = peer(q);
        if (p) {
          p.off = null;
        }
      }
      hi();
      pump(true);
      return;
    }
    await sleep(1);
  }
  if (S === s) {
    end();
    status('failed', 'lost');
  }
}
// this room does not work out, try another one
function another() {
  const { kind, tries, tr } = S,
    c = tr.code;
  if (kind === 'join' || tries > 2) {
    end();
    status('failed', 'offline');
    return false;
  }
  return enter('quick', { not: c, game: S.game }, tries + 1);
}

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
function peer(id) {
  if (blocked.has(id)) {
    return null;
  }
  let p = S.peers.get(id);
  if (!p) {
    S.peers.set(id, (p = { id, hi: null, last: now(), off: null, guard: guardOf(id), initAt: -99 }));
  }
  return p;
}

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
const myLevel = () => S.kept?.level || ownLevel();
// random rooms, 1v1s and Zombies are always played large
const ownSize = () => (S.tr.pub || duelish() || zombie() ? 'l' : G.save.data.set.size || 'l');
const mySize = () => S.kept?.size || ownSize();
// a random room has the full rules for everybody
const ownOpts = () => (S.tr.pub ? { ...FULL, ups: !duel() } : forMode(G.save.data.set, modeOf(S.game)));
const myOpts = () => S.kept?.opts || ownOpts();
// the whole room goes back to its lobby, with the same code and everybody in it
function toLobby() {
  const s = S,
    host = G.isHost;
  s.starting = true;
  s.on = s.go = false;
  s.round = 0;
  s.ref.clear();
  s.watch = new Watch();
  s.out.length = 0;
  s.ready = false;
  for (const p of s.peers.values()) {
    p.initAt = -99;
    p.gotInit = 0;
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
    s.tr.tell('free');
    return hold();
  }
  s.hold = false;
  s.lobby = s.lobbied = true;
  status('lobby');
  G.local('lobby');
}
function tellLobby() {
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
function regroup() {
  const s = S;
  s.starting = true;
  s.on = s.go = false;
  s.round = 0;
  s.ref.clear();
  s.watch = new Watch();
  s.nobots = false;
  G.online = false;
  G.isHost = true;
  G.leave();
  s.starting = false;
  G.me = 'me';
  s.tr.tell('back');
  s.tr.tell('free');
  hold();
}
function lead() {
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
function begin(host, map = G.maps.next(modeOf(S.game)), size = mySize()) {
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
function rename(id) {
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
function bots(owner) {
  for (const p of G.players.values()) {
    if (p.bot) {
      p.owner = owner;
      p.net = null;
    }
  }
}
function newHost(id) {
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
const wasHost = (id) => S.was === id && now() - S.moved < SETTLE * 2,
  settling = () => live() && G.isHost && S.was != null && S.tr.ids.has(S.was) && now() - S.moved < SETTLE;
// the relay is gone: everybody else leaves and the match goes on with bots
function solo(why) {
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
  S = null;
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
const fill = () => {
  if (G.isHost && (G.mode === 'match' || G.mode === 'horror' || G.mode === 'zombie')) {
    G.bots?.fill?.(
      S?.nobots && humans().length > 1 ? 0 : Math.max(0, (G.mode === 'zombie' ? 4 : MAX) - humans().length),
    );
  }
};
const busy = () => {
  if (G.isHost) {
    S.tr.tell(G.phase === 'results' ? 'busy' : 'free');
  }
};

// host: let somebody in
function admit(p) {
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
    S.tr.send(frame(null, [['init', { world: G.world?.state?.() ?? null, mods: collect() }]]), p.id);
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
  S.tr.send(frame(null, [['init', { world: G.world?.state?.() ?? null, mods: collect() }]]), p.id);
  S.waiting = false;
}
function add(p, say?) {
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
function drop(id) {
  if (G.players.has(id) && id !== G.me) {
    G.local('gone', { id });
    G.players.delete(id);
  }
}
function gone(id) {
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
function remember(p) {
  const o = G.players.get(p.id);
  if (o && p.hi && !p.hi.view && live() && !duelish()) {
    S.past.set(p.hi.n, { score: o.score, splats: o.splats, deaths: o.deaths, round: S.round, at: now() });
  }
}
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

// what other modules want a late joiner to know. rules and chaos first, they set the clock
const SNAP = ['cup', 'rules', 'chaos', 'vehicles', 'weapons', 'powers', 'props', 'den'];
function collect() {
  const o: Record<string, any> = {};
  for (const k of SNAP) {
    try {
      const v = G[k]?.snapshot?.();
      if (v != null) {
        o[k] = v;
      }
    } catch (e) {
      console.error('snapshot ' + k, e);
    }
  }
  return o;
}
function restore(o) {
  for (const k of SNAP) {
    if (o && OWN(o, k)) {
      try {
        G[k]?.restore?.(o[k]);
      } catch (e) {
        console.error('restore ' + k, e);
      }
    }
  }
}

function sync() {
  if (!live() || !G.isHost) {
    return;
  }
  const rows = [...G.players.values()]
    .slice(0, MAX)
    .map((p) => [
      p.id,
      !!p.bot,
      p.id === G.me ? S.name : S.peers.get(p.id)?.hi?.n || nameOf(p.name),
      look(p.look),
      clamp(p.score, -1000, 10000),
      p.splats | 0,
      p.deaths | 0,
    ]);
  const gold = [...G.players.values()].find((p) => p.golden);
  S.syncAt = now();
  S.dirty = false;
  queue('sync', {
    t: +clamp(G.time, 0, 1e5).toFixed(3),
    end: clamp(G.endsAt, 0, 1e5),
    phase: G.phase === 'results' ? 'results' : 'play',
    ...(G.variant && { vs: G.variants.seed }),
    rows,
    golden: gold ? gold.id : null,
    round: S.round,
    bots: !S.nobots,
    opts: myOpts(),
    level: myLevel(),
    map: G.mapId,
    want: S.map || '',
    size: G.mapSize,
    wx: G.weather?.now,
    ...(guest() && { game: S.game }),
  });
}

// a match, Horror or Zombies: its host knows
function kindOf(d) {
  if (!duel()) {
    net.last = S.game = d.game || 'match';
  }
}
function applySync(d) {
  const s = S; // S is another room once I walk out of this one
  if (!S.on && !S.view && !d.rows.some((r) => r[0] === S.tr.id)) {
    S.shut ||= now();
    return;
  } // not let in yet
  S.opts = d.opts;
  if (S.on) {
    G.goal = d.opts.goal;
  }
  if (d.round !== S.round || !S.on) {
    // starting over in the middle of a duel wipes out rounds I won
    if (S.on) {
      const lately = now() - S.roundAt < 8 ? 1 : 0;
      doubt(duel() && S.ref.begun && S.ref.top < WIN ? 3 : lately);
    }
    if (S !== s) {
      return;
    }
    S.ref.clear();
    if (S.seat) {
      S.ref.load(S.seat);
      S.had = S.seat.hp;
      S.seat = null;
    }
    S.round = d.round;
    S.roundAt = now();
    kindOf(d);
    if (d.vs) {
      G.variants.seed = d.vs;
    }
    S.watch.round();
    begin(false, d.map, d.size);
    if (S !== s) {
      return;
    }
  }
  // somebody I blocked still plays for the others, so I miss part of what happens
  if (![...blocked].some((id) => S.tr.ids.has(id))) {
    doubt(S.watch.check(duelish() ? [] : d.rows, d.t));
  }
  if (S !== s) {
    return;
  }
  if (d.wx) {
    G.weather?.set(d.wx);
  } // the host drew it
  S.syncAt = now();
  S.nobots = !d.bots;
  S.level = d.level;
  S.map = d.want;
  S.size = d.size;
  const want = clamp(d.t + Math.min(S.tr.rtt, 1000) / 1000 + 0.06, 0, 1e5),
    off = want - G.time;
  G.time = Math.abs(off) > 0.4 ? want : Math.max(0, G.time + off * 0.15);
  const keep = new Set([G.me]);
  for (const [id, bot, n, lk, score, splats, deaths] of d.rows) {
    let p = G.players.get(id);
    if (bot) {
      if (id === G.me || S.tr.ids.has(id) || (p && !p.bot)) {
        continue;
      }
      if (!p) {
        p = makePlayer({ id, name: nameOf(n), bot: true, owner: S.tr.host, look: lk, alive: false });
        p.p.set(0, -20, 0);
        p.fresh = true;
        G.players.set(id, p);
        G.local('join', { id });
      }
      p.owner = S.tr.host;
    } else if (id !== G.me) {
      const q = S.peers.get(id);
      if (!q?.hi) {
        continue;
      }
      if (!p) {
        add(q, true);
        p = G.players.get(id);
      }
    }
    if (!p) {
      continue;
    }
    keep.add(id);
    if (!duel()) {
      p.score = score;
    } // a duel counts rounds, see referee.js
    p.splats = splats;
    p.deaths = deaths;
    p.golden = d.golden === id;
  }
  for (const id of [...G.players.keys()]) {
    if (!keep.has(id)) {
      drop(id);
    }
  }
}

// our own words on a list of ranks that came from somebody else
const named = (l) => {
  if (Array.isArray(l)) {
    for (const r of l) {
      if (r && typeof r === 'object') {
        r.name = G.players.get(r.id)?.name || 'Monke';
      }
    }
  }
};

// reading. A frame is [sender clock in ms, states or null, [[type,data],...]]

const HOST_CONTROL = new Set(['init', 'sync', 'lobby', 'back']);
function receive(id, text) {
  const p = peer(id);
  if (!p) {
    return;
  }
  const isHost = id === S.tr.host,
    g = p.guard;
  g.wide(isHost);
  p.last = now();
  if (!g.pass(text.length)) {
    return judge(p);
  }
  if (text.length > (isHost ? 65536 : 12000)) {
    return bad(p, 8);
  }
  let m;
  try {
    m = JSON.parse(text);
  } catch {
    return bad(p, 4);
  }
  if (
    !Array.isArray(m) ||
    m.length !== 3 ||
    !Number.isInteger(m[0]) ||
    m[0] < 0 ||
    m[0] > 1e11 ||
    !Array.isArray(m[2]) ||
    m[2].length > (isHost ? 400 : 80)
  ) {
    return bad(p, 4);
  }
  // their clock against mine, by the quickest message so far. Lets go slowly, in case it drifts
  const gap = now() - m[0] / 1000;
  p.off = p.off === null || Math.abs(gap - p.off) > 2 || gap < p.off ? gap : p.off + Math.min(0.002, gap - p.off);
  const hits = [];
  for (const e of m[2]) {
    if (!S || !S.tr || blocked.has(id)) {
      return;
    }
    if (!Array.isArray(e) || e.length !== 2 || typeof e[0] !== 'string') {
      bad(p, 4);
      return;
    }
    if (!g.item()) {
      return judge(p);
    }
    if (e[0] === 'hit' || e[0] === 'zhit') {
      hits.push(e);
      continue;
    }
    item(p, e[0], e[1], id === S.tr.host, wasHost(id));
  }
  for (const e of hits) {
    if (!S?.tr || blocked.has(id)) {
      return;
    }
    item(p, e[0], e[1], id === S.tr.host, wasHost(id));
  } // a hit is said before the shot it came from
  if (!S?.tr) {
    return;
  }
  if (m[1] !== null && live() && !blocked.has(id) && !p.hi?.view) {
    states(p, m[1], m[0] / 1000 + p.off, id === S.tr.host);
  }
}
// the room belongs to a page of another version. Before the rest of its words, which may mean something else
function other(v) {
  const { code, pub } = S.tr;
  if (v < PROTOCOL && pub && !S.view) {
    return void another();
  }
  end();
  mark(code);
  status('failed', v > PROTOCOL ? 'version' : 'old host');
}
function item(p, t, raw, isHost, late) {
  if (p.hi?.view && t !== 'hi') {
    return bad(p, 2);
  } // a viewer says hello and nothing else
  if (t === 'hi' && raw && Number.isInteger(raw.v) && raw.v !== PROTOCOL) {
    if (isHost && !S.on && !S.hold) {
      other(raw.v);
    }
    return;
  }
  if (OWN(CONTROL, t)) {
    const d = CONTROL[t](raw);
    if (d === undefined) {
      return bad(p, 2);
    }
    if (HOST_CONTROL.has(t) && !isHost) {
      return soft(p);
    }
    if (t === 'hi') {
      const fresh = !p.hi;
      p.hi ||= d;
      p.hi.rank = d.rank;
      p.hi.pr = d.pr;
      if (fresh && S.lobbied && !S.on) {
        who(p, 'joined');
      }
      if (fresh && d.view) {
        G.local('who', { name: 'Somebody', what: 'is watching' });
      }
      if (live() && G.isHost) {
        admit(p);
      } else if (S.hold && !S.tr.pub) {
        tellLobby();
      }
      if (!S.on) {
        G.local('lobby');
      }
    } else if (t === 'lobby') {
      if (S.view && !S.ran) {
        if (!S.on) {
          net.leave();
          status('failed', 'early');
        }
        return;
      }
      if (!S.on && !S.hold) {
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
            1500,
            S,
          );
        }
        status('lobby');
        G.local('lobby');
      }
    } else if (t === 'back') {
      if (S.on && !S.tr.pub && !duel()) {
        toLobby();
      }
    } else if (t === 'ready') {
      if (p.hi && p.guard.rate('ready', '')) {
        p.ready = d.r;
        G.local('lobby');
      }
    } else if (t === 'look') {
      if (!p.hi || !p.guard.rate('look', '')) {
        return;
      }
      p.hi.look = d;
      const o = G.players.get(p.id);
      if (o) {
        Object.assign(o.look, d);
        G.local('look', { id: p.id }, p.id);
      }
    } else if (t === 'rank') {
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
    } else if (t === 'sync') {
      applySync(d);
    }
    // once from each host: it could otherwise start the nuke or rebuild the city again and again
    else if (live() && !(p.gotInit >= (S.moved || 0))) {
      p.gotInit = now();
      const r = d.mods?.rules;
      if (r && typeof r === 'object') {
        r.time = G.time;
        r.endsAt = G.endsAt;
      }
      named(d.mods?.rules?.results?.ranks);
      restore(d.mods);
      // the guards must know these were fired, or their harm is turned away
      for (const w of Array.isArray(d.mods?.weapons) ? d.mods.weapons.slice(0, 24) : []) {
        const o = G.players.get(w?.[1]);
        if (o) {
          S.peers.get(o.owner)?.guard.credit(w[0], o.id);
        }
      }
      if (d.world !== null) {
        G.world?.setState?.(d.world);
      } // last, a duel that moved on a round puts up new walls first
      if (duel()) {
        const back = S.returned;
        S.returned = false;
        if (back && !S.ref.back(G.rules?.duel)) {
          return doubt(3);
        }
        if (!back && !S.ref.begun && G.rules?.duel?.n > 0) {
          return doubt(3);
        }
      } // a duel with me starts at zero
      for (const o of G.players.values()) {
        for (const k of ['score', 'splats', 'deaths', 'streak']) {
          o[k] = clamp(o[k] | 0, 0, 10000);
        }
      }
    }
    return;
  }
  if (!OWN(EVENTS, t)) {
    return bad(p, 2);
  }
  const d = EVENTS[t](raw);
  if (d === undefined) {
    return bad(p, 2);
  }
  if (!S.on || !G.players.has(p.id)) {
    return;
  }
  if (S.game === 'den' && !DEN_OK.has(t)) {
    return;
  }
  if (
    horror()
      ? !HORROR_ONLY.has(t) && !HORROR_TOO.has(t)
      : HORROR_ONLY.has(t) ||
        (zombie() ? NOT_ZOMBIE.has(t) : ZOMBIE_ONLY.has(t) || (duelish() ? MATCH_ONLY : DUEL_ONLY).has(t))
  ) {
    return soft(p);
  }
  // in Horror only the saw, and the guns somebody there has found
  if (
    horror() &&
    ((t === 'shot' && d.w !== 'chainsaw' && !G.horror.armed(d.id, d.w)) || (t === 'boom' && !G.horror.armed(d.by, d.w)))
  ) {
    return;
  }
  const own = duelish() && t === 'shot' && G.rules?.duel?.load;
  if (Array.isArray(own) && own.length && !own.includes(d.w)) {
    return;
  } // not one of the three of this round
  const ok = p.guard.event(t, d, p.id, isHost || late);
  if (ok === 'seen') {
    return hitSeen(d, p.id);
  }
  if (ok === 'bad') {
    return soft(p);
  }
  if (!ok || (document.hidden && ((t === 'shot' && !horror()) || t === 'emote' || t === 'act'))) {
    return;
  } // Horror counts shots
  if (t === 'die') {
    const v = G.players.get(d.id);
    if (!v.alive) {
      return;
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
  if (
    t === 'golden' &&
    d.id &&
    G.rules?.golden?.state === 'ground' &&
    G.rules.golden.p.distanceTo(G.players.get(d.id).p) > 20
  ) {
    const s = S;
    doubt(1);
    if (S !== s) {
      return;
    }
  }
  // in a tournament among friends the host's word counts: the book of js/net/referee.js is for two
  if ((!cup() && t === 'duelround' && !S.ref.start(d)) || (!cup() && t === 'duelend' && !S.ref.end(d))) {
    return doubt(3);
  }
  if (HORROR_ONLY.has(t) && !S.watch.spook(t, d)) {
    return doubt(1);
  }
  if (t === 'over' && G.phase === 'play' && !S.watch.fair(d.ranks)) {
    return doubt(3);
  }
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
  G.local(t, d, p.id);
}
// a fair hit on somebody else. Whoever takes a lot of them and never falls is cheating
function hitSeen(d, owner) {
  const q = S.peers.get(d.to);
  if (!S.watch.hit(d, owner, !!q && now() - q.last < 1)) {
    return;
  }
  if (G.isHost || d.to === S.tr.host) {
    block(d.to);
  }
}
// the host's story does not fit. Small things can go wrong, so it takes a few
function doubt(n) {
  if (!n || !live() || G.isHost) {
    return;
  }
  const t = now();
  S.doubt = Math.max(0, S.doubt - (t - S.doubtAt) / 60) + n;
  S.doubtAt = t;
  if (S.doubt >= 2.5) {
    block(S.tr.host);
  }
}
function bad(p, k) {
  p.guard.bad(k);
  judge(p);
}
// an honest player can say these too, for a moment while the host changes
function soft(p) {
  if (now() - (S.moved || -99) > 4) {
    bad(p, 1);
  }
}
function judge(p) {
  if (p.guard.out) {
    block(p.id);
  }
}

// movement

const FLAG = { alive: 1, ground: 2, jet: 4, firing: 8, left: 16 };
const r2 = (x) => Math.round(x * 100) / 100,
  c2 = (x, m) => clamp(r2(x) || 0, -m, m),
  p3 = (p) => [c2(p.x, 100), clamp(r2(p.y) || 0, -30, 160), c2(p.z, 100)];
function pack(p) {
  let f =
    (p.alive ? 1 : 0) |
    (p.ground ? 2 : 0) |
    (p.jet ? 4 : 0) |
    (p.firing ? 8 : 0) |
    (p.grabHand === 'L' || p.grabHand === -1 || p.grabHand === 'left' || p.grabHand === 0 ? 16 : 0);
  STATUS.forEach((k, i) => {
    if (p.st[k] > G.time) {
      f |= 32 << i;
    }
  });
  const a = [
    p.id === G.me ? 0 : p.id,
    ...p3(p.p),
    c2(p.v.x, 90),
    c2(p.v.y, 90),
    c2(p.v.z, 90),
    r2(p.yaw % (Math.PI * 2)) || 0,
    c2(p.pitch, 2),
    clamp(Math.round(p.hp) || 0, -1000, 1000),
    Math.max(0, WKEYS.indexOf(p.w)),
    Math.max(0, MOVES.indexOf(p.move)),
    f,
  ];
  if (p.grab && Number.isFinite(p.grab.x + p.grab.y + p.grab.z)) {
    a.push(...p3(p.grab));
  }
  return a;
}
const frame = (st, ev) => JSON.stringify([Math.round(performance.now()), st, ev]);
// One frame holds everything: my players and all that happened since the last one. Messages to the relay are what costs,
// so none go out when nobody else is there, and few when I stand still or wait to respawn.
// somebody may look closely at me or at one of my bots
function close() {
  for (const p of G.players.values()) {
    if (!p.bot && p.owner !== G.me) {
      for (const q of G.players.values()) {
        if (q.owner === G.me && !q.dummy && q.p.distanceToSquared(p.p) < 1000) {
          return true;
        }
      }
    }
  }
  return false;
}
function pump(force?) {
  if (!S?.tr || S.trying || S.early) {
    return;
  }
  const t = now();
  if (!S.tr.ids.size) {
    S.out.length = 0;
    return;
  }
  const gap = force || S.out.length || close() ? FAST : FAR;
  if (!force && t - S.sentAt < gap) {
    return;
  }
  const mine = [];
  if (S.on) {
    for (const p of G.players.values()) {
      if (p.owner === G.me && !p.dummy) {
        mine.push(pack(p));
      }
    }
  }
  const s = JSON.stringify(mine),
    still = s === S.last || (mine.length === 1 && !G.self()?.alive && !horror()); // ghosts fly
  if (!force && still && !S.out.length && t - S.sentAt < SLOW) {
    return;
  }
  // keep a steady beat instead of sliding by a frame each time
  S.sentAt = force || t - S.sentAt > gap * 2 ? t : S.sentAt + gap;
  S.last = s;
  const ev = S.out.splice(0, G.isHost ? 400 : 80);
  S.tr.send(frame(mine.length ? mine : null, ev));
}

function states(from, raw, at, isHost) {
  const L = STATE(raw);
  if (!L || (L.length > 1 && !isHost && now() - (S.moved || -99) > 4)) {
    return bad(from, 2);
  }
  const t = now();
  at = clamp(at, t - 0.6, t);
  for (const [i, p, v, yaw, pitch, hp, w, move, f, grab] of L) {
    const o = G.players.get(i === 0 ? from.id : i);
    if (!o) {
      continue;
    }
    if (o.owner !== from.id) {
      soft(from);
      continue;
    }
    const n = o.net || (o.net = { track: { ok: null, at: 0 }, buf: [], deadAt: 0 }),
      b = n.buf;
    if (t - turnAt < 5) {
      n.track.ok = null;
    }
    if (!from.guard.move(n.track, p, t)) {
      continue;
    }
    if (b.length && at <= b[b.length - 1].t) {
      at = b[b.length - 1].t + 0.001;
    }
    b.push({ t: at, p, v, yaw, pitch });
    if (b.length > 12) {
      b.shift();
    }
    const alive = !!(f & FLAG.alive);
    // in Horror everybody works out alone who is alive and what they hold, see js/horror.js
    // In Zombies the events say who is down or out, only somebody new is taken at their word
    if (!horror()) {
      if (alive && !o.alive && (o.fresh || (!zombie() && t - (o.diedAt || 0) > 1.5))) {
        o.fresh = false;
        o.alive = true;
        b.splice(0, b.length - 1);
        o.p.set(...p);
      }
      if (!zombie() && !alive && o.alive) {
        if (!n.deadAt) {
          n.deadAt = t;
        } else if (t - n.deadAt > 1) {
          o.alive = false;
        }
      } else {
        n.deadAt = 0;
      }
      if (o.alive) {
        o.hp = clamp(hp, -1000, 500);
      }
      o.w = WKEYS[w];
    }
    o.move = MOVES[move];
    o.ground = !!(f & FLAG.ground);
    o.jet = !!(f & FLAG.jet);
    o.firing = !!(f & FLAG.firing) && o.alive;
    o.grabHand = f & FLAG.left ? 'L' : 'R';
    if (grab && Math.hypot(grab[0] - p[0], grab[1] - p[1], grab[2] - p[2]) < 8) {
      o.grab ||= V();
      o.grab.set(...grab);
    } else {
      o.grab = null;
    }
    STATUS.forEach((k, j) => {
      if (f & (32 << j)) {
        o.st[k] = Math.max(o.st[k] || 0, G.time + 0.8);
      } else if (o.st[k] > G.time + 0.2) {
        o.st[k] = G.time + 0.2;
      }
    });
  }
}

// draw others slightly in the past, between two known positions
function smooth() {
  const t = now() - LATE;
  for (const o of G.players.values()) {
    const b = o.net?.buf;
    if (!b?.length || o.owner === G.me) {
      continue;
    }
    let k = b.length - 1;
    while (k > 0 && b[k].t > t) {
      k--;
    }
    const a = b[k],
      c = b[k + 1];
    if (c) {
      const far = Math.hypot(c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]) > 14,
        x = far ? 1 : clamp((t - a.t) / (c.t - a.t || 1), 0, 1);
      o.p.set(a.p[0] + (c.p[0] - a.p[0]) * x, a.p[1] + (c.p[1] - a.p[1]) * x, a.p[2] + (c.p[2] - a.p[2]) * x);
      o.yaw = a.yaw + Math.atan2(Math.sin(c.yaw - a.yaw), Math.cos(c.yaw - a.yaw)) * x;
      o.pitch = a.pitch + (c.pitch - a.pitch) * x;
      o.v.set(...c.v);
    } else {
      // nothing newer yet: carry on a little
      const x = clamp(t - a.t, 0, 0.25);
      o.p.set(a.p[0] + a.v[0] * x, Math.max(a.p[1] + a.v[1] * x, Math.min(a.p[1], 0)), a.p[2] + a.v[2] * x);
      o.yaw = a.yaw;
      o.pitch = a.pitch;
      o.v.set(...a.v);
    }
  }
}

// twice a second, on a timer because frames stop in a hidden tab
function tick() {
  if (!S?.tr || S.trying || S.early) {
    return;
  }
  const t = now();
  if (!S.on) {
    if (S.hold || S.lobby) {
      if (t - S.sentAt > 2.5) {
        pump(true);
      }
      return;
    } // the relay drops who says nothing
    if (S.view && t - S.t0 > 6) {
      net.leave();
      return status('failed', 'early');
    }
    // the game goes on without me: every seat is taken, and watching is still open
    if (S.kind === 'join' && !S.view && S.shut && t - S.shut > 3) {
      net.offer = S.tr.code;
      end();
      return status('failed', 'full');
    }
    if (t - S.t0 > 6) {
      another();
    } else if (t - S.t0 > 2 && !S.again) {
      S.again = true;
      hi();
      pump(true);
    }
    return;
  }
  if (document.hidden) {
    S.hid ||= t;
    if (t - S.hid > (S.tr.pub ? 180 : 900)) {
      net.leave();
      return status('failed', 'away');
    }
    pump();
  } else {
    S.hid = 0;
  }
  if (duel() && !document.hidden) {
    S.tr.check?.();
  }
  if (!S?.tr || S.trying) {
    return;
  }
  if (G.isHost) {
    if (S.dirty || t - S.syncAt > 1.5) {
      sync();
    }
  }
  // a host that says nothing is no use. The relay drops the silent ones, this is for the stubborn
  else if (t - S.syncAt > 12) {
    if (S.tr.pub && !S.view) {
      another();
    } else {
      net.leave();
      status('failed', 'offline');
    }
  }
}

function end() {
  const s = S;
  if (!s) {
    return;
  }
  S = null;
  s.tr?.close();
  mark('');
  G.online = false;
  G.isHost = true;
  if (s.view) {
    G.watch?.joining(false);
  }
  if (G.me !== 'me') {
    if (G.mode !== 'menu') {
      G.leave();
    }
    G.me = 'me';
  }
}

function block(id) {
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

// quick, host and join give a promise: true once the room answers, false when it did not work (see net.why)
const gameOf = (k, own?) => (k === 'duel' || (own && (k === 'horror' || k === 'zombie' || k === 'den')) ? k : 'match');
const net: Net = (G.net = {
  status: 'off',
  why: '',
  error: '',
  last: '',
  MAX,
  blocked,
  // join a room only to look on (js/watch.js). offer: the code of a room that had no seat for me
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
    wish++;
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
    S.go = true;
    lead();
  },
  // a private room with friends that is not a 1v1: it stays together, see js/party.js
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
    S.game = net.last = g;
    S.map = '';
    S.kept = null;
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
  // the rules of this match, see js/options.js. Without a room they are my own
  get opts() {
    if (G.variants?.id == 'adventure') {
      return FULL;
    }
    if (!S?.tr) {
      return forMode(G.save.data.set, G.mode);
    }
    return S.tr.id === S.tr.host ? myOpts() : S.opts || FULL;
  },
  setOpts() {
    if (S?.hold) {
      if (S.kept) {
        S.kept.opts = null;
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
  // my choice of how good the bots are changed, see js/bots.js
  setLevel() {
    if (S?.hold) {
      if (S.kept) {
        S.kept.level = null;
      }
      tellLobby();
      G.local('lobby');
    }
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

export async function init() {
  setInterval(tick, 500);
  const dirty = () => {
    if (S) {
      S.dirty = true;
    }
  };
  G.on('join', dirty);
  G.on('gone', dirty);
  // what my own players do counts as seen too
  G.on('hit', (d, from) => {
    if (live() && from === G.me && d.by != null && !G.mine(G.players.get(d.to)) && G.mine(G.players.get(d.by))) {
      hitSeen(d, G.me);
    }
  });
  G.on('veh', (d, from) => {
    if (live() && from === G.me && d.k === 'hurt') {
      S.watch.car(d.by);
    }
  });
  G.on('die', (d) => {
    if (live()) {
      S.watch.died(d);
      S.ref.died(d.id);
    }
  });
  G.on('hurt', (d) => {
    if (live()) {
      S.ref.hurt(d);
    }
  });
  G.on('pow', (d) => {
    if (live() && (d.g === 'heal' || d.g === 'shield')) {
      S.watch.gift(d.id);
    }
  });
  // rounds I run myself go in the same book. Those of the other side were checked before they got here
  G.on('duelround', (d, from) => {
    turnAt = now();
    if (live()) {
      S.watch.hurts.clear();
      if (from === G.me) {
        S.ref.start(d, true);
      }
    }
  });
  G.on('hround', () => {
    turnAt = now();
  });
  G.on('duelend', (d, from) => {
    if (live() && from === G.me) {
      S.ref.end(d, true);
    }
  });
  G.on('gone', (d) => {
    if (S) {
      S.watch.gone(d.id);
    }
  });
  // new clothes from the locker
  G.on('look', ({ id }) => {
    if (live() && !S.view && id === G.me) {
      queue('look', look(G.self()?.look || G.save.data));
    }
  });
  G.on('over', () => {
    if (live()) {
      busy();
    }
  });
  G.on('left', () => {
    if (!S) {
      wish++;
    } else if (!S.starting) {
      net.leave();
    }
  });
  G.on('started', ({ mode }) => {
    if (!S) {
      wish++;
    } else {
      S.ready = false;
      for (const p of S.peers.values()) {
        p.ready = false;
      }
    }
    if (!live() || S.starting) {
      return;
    }
    if (mode !== modeOf(S.game)) {
      return net.leave();
    }
    // a rematch: the host began again and everybody follows at the next sync
    if (!G.isHost) {
      S.round = -1;
      return;
    }
    const s = S;
    if (duel() && !S.peers.size) {
      return setTimeout(() => {
        if (S === s && s.on && !s.peers.size) {
          regroup();
        }
      });
    }
    S.ref.clear();
    S.round++;
    for (const p of S.peers.values()) {
      if (p.hi) {
        add(p);
      }
    }
    fill();
    sync();
    busy();
  });
  document.addEventListener('visibilitychange', () => {
    if (S?.tr && S.on && !S.view) {
      S.tr.tell(document.hidden ? 'away' : 'back');
    }
  });
  const invited = () => {
    const c = /^#room=([A-Za-z]{5})$/.exec(location.hash)?.[1].toUpperCase();
    if (!c || S?.tr?.code === c) {
      return;
    }
    const go = () => {
      if (G.mode !== 'menu') {
        G.leave();
      }
      G.net.join(c, true);
    };
    if (G.ui?.ask) {
      G.ui.ask(go);
    } else {
      go();
    }
  };
  addEventListener('pagehide', keepSeat);
  G.on('shown', async () => {
    if (!(await takeSeat())) {
      invited();
    }
  });
  addEventListener('hashchange', invited);
}

export function update() {
  if (!live()) {
    return;
  }
  smooth();
  pump();
}
