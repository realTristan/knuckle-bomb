import { CROWD, KINDS } from '../variants/list.ts';
// The room this page is in, and the small helpers that every file in src/net/ uses.
// S is null when offline. A new one is made by enter() (join.ts) and dropped by end(). After every await compare
// S with the one you started with: the player may have left meanwhile.
// blocked and left outlive the room on purpose: who I blocked and which random rooms I walked out of.

import { Referee } from './referee.ts';
import { Guard } from './guard.ts';
import { Watch } from './watch.ts';
import { cleanName } from '../names.ts';
import { clamp, CHARS, FITS, skinOf, GUNS, G } from '../core.ts';
import { EXTRA, LISTS } from '../extras/list.ts';
import { rankOf } from '../ranks.ts';
import { PROTOCOL } from './schema.ts';
import { SEATS, MAX } from './transport.ts';

export const SETTLE = 0.7; // seconds a new host waits for what the last one said

// Short for "is this a key of that table", for tables indexed by something from the wire.
export const OWN = Object.hasOwn,
  now = () => performance.now() / 1000;

/** one connection to one room, from asking for it until leaving. Everything in it dies with the room */
export interface Session {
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
  /** 2v2 and 3v3: the side I picked in the lobby */
  side?: number;
  /** 2v2 and 3v3: everybody's side when the host pressed Start */
  sides?: Map<string, number>;
  nobots?: boolean;
  kept?: { level?: string; size?: string; opts?: any } | null;
  opts?: any;
  level?: string;
  size?: string;
  was?: string | null;
  moved?: number;
  /** what the relay last heard: busy or free */
  word?: string;
  syncAt?: number;
  onAt?: number;
  roundAt?: number;
  had?: number;
  shut?: number;
  hiAt?: number;
  ticked?: number;
  tell?: boolean;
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
export interface EnterOptions {
  game?: string;
  code?: string;
  link?: boolean;
  view?: boolean;
  quiet?: boolean;
  seat?: any;
  key?: string;
  not?: string;
}

// The room, or null.
export let S: Session = null;

export let wish = 0; // goes up when the player decides something, so an old try to get back in stops

export let turnAt = -99; // when the last duel round began, both are put back to their ends then

// Players I blocked, and random rooms I walked out of. Both last as long as the page.
export const blocked = new Set<string>(),
  left = new Set<string>(); // players, and public rooms I walked out of

// a look travels as numbers, a name as cleaned text that is only ever shown as text
export const nameOf = (n) => cleanName(n) || 'Monke';

// A look as it travels: numbers only, clamped to what exists here.
export const look = (l) => ({
  char: clamp(l.char | 0, 0, CHARS.length - 1),
  fit: clamp(l.fit | 0, 0, FITS.length - 1),
  tag: clamp(l.tag | 0, 0, 99),
  title: clamp(l.title | 0, 0, 99),
  // the creator level: my save has it in its creator record, a look has it as is
  cre: clamp((l.cre ?? l.creator?.level) | 0, 0, 4),
  skin: skinOf({ skin: l.skin }),
  skins: Object.fromEntries(GUNS.map((k) => [k, skinOf(l, k)]).filter((q) => q[1] !== l.skin)),
  ...Object.fromEntries(EXTRA.map((k) => [k, clamp(l[k] | 0, 0, LISTS[k].length - 1)])),
});

// Put a message into the next frame. Dropped when nobody else is there.
export const queue = (t, d) => {
  if (S.tr.ids.size && S.out.length < 400) {
    S.out.push([t, d]);
  }
};

// My rank and prestige as others are told.
export const myRank = () => rankOf(G.save.data.rank?.pts).i,
  myPr = () => clamp(G.save.data.rank?.pr | 0, 0, 10);

// Say hello (again): name, look, rank, version.
export const hi = () => {
  queue('hi', {
    v: PROTOCOL,
    n: S.name,
    look: look(G.save.data),
    rank: myRank(),
    pr: myPr(),
    ...(S.view && { view: true }),
    ...(S.side != null && { side: S.side }),
  });
  // Careful: 'ready' was said only when it changed, so whoever came later did not see who is
  if (S.ready) {
    queue('ready', { r: true });
  }
};

// somebody only watching (src/watch.ts) has no body, takes no seat and may say nothing but hello
export const playersLeft = () => [...S.peers.values()].some((p) => !p.hi?.view);

// Players that are not bots, on this page.
export const humans = () => [...G.players.values()].filter((p) => !p.bot);

export const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

// two can roll the same name
export const alone = (n, taken) => {
  let k = 1,
    m = n;
  while (taken.includes(m)) {
    m = n + ' ' + ++k;
  }
  return m;
};

// the room stays in the address bar, so loading the page again leads back in
export const mark = (c) => {
  const h = c ? '#room=' + c : '';
  if (location.hash !== h) {
    history.replaceState(null, '', location.pathname + location.search + h);
  }
};

// True while a match runs online.
export const live = () => !!S && S.on,
  // 2v2 and 3v3 have no more seats than their two sides
  seats = () => {
    const K = S.game === 'match' ? KINDS[G.net?.opts?.kind] : null;
    if (S.game === 'match' || S.game === 'horror') {
      return K?.size * 2 || K?.bots || CROWD[G.net?.size] || MAX;
    }
    return SEATS[S.game] || 8;
  },
  duel = () => S?.game === 'duel',
  horror = () => S?.game === 'horror',
  zombie = () => S?.game === 'zombie';

// Horror, Zombies and a tournament (src/cup.ts): for the relay a match like any other. A tournament plays like a 1v1
export const cup = () => S?.game === 'cup',
  duelish = () => duel() || cup(),
  modeOf = (g) => (g === 'cup' ? 'duel' : g);

// Kinds of game that the relay does not know: it is told "match" and the host says which it is.
export const guest = () => horror() || zombie() || cup() || S?.game === 'den';

// Leave the room and be offline again. Safe to call twice. Does not change G.net.status: the caller says why.
export function end() {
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

// Other files read S, wish and turnAt directly. Only these three write them.
export const setSession = (s: Session) => (S = s);
export const newWish = () => ++wish;
export const markTurn = () => {
  turnAt = now();
};
