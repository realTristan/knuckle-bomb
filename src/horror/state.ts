// Horror: the numbers of the mode, its whole state (D) and the small questions every other file of the mode asks it.
// Imports nothing of the mode but the table of monsters, so every file may import it.
//
// G and D are live: setGame and setState are called by horror.ts only (D is null in every other mode, so check on() first).
// D is the same on every screen. The host writes it through messages, never directly, so that all screens stay equal.
//
// Careful: D.bag, D.gun, D.in ... are records by player id. Ids change when somebody reconnects ('renamed' in horror.ts).
import * as monsters from './monsters.ts';
import { V } from '../core.ts';

export const REVEAL = 5,
  HUNT = 100,
  END = 4.5,
  MOST = 8,
  LEAST = 3;
export const PANIC = 30,
  SMELL = 5,
  RAGE = 1.12; // the last seconds of a hunt: how long, how often the monster smells everybody, how much faster it is
export const LIVES = 2,
  SAFE = 1.1; // cuts somebody can take, and how long nobody can cut them again
export const BLIND = 2,
  SLIP = 1.3,
  MARK = 4,
  BAG = 2,
  BACK = 25,
  NEAR = 1.7;
export const STAY = 15,
  REST = 6; // seconds inside a hiding place before a cough gives one away, and before going back in
export const REACH = 26; // how far a boo tells
export const STUN = 12; // between two boos that throw the monster, whoever says them
export const WAIT = {
  bat: 1,
  peel: 0.6,
  lunge: 5,
  boo: 10,
  smash: 0.3,
  lamp: 0.3,
  pick: 0,
  hide: 0.5,
  open: 2,
  work: 0.45,
  miss: 0.6,
  claw: 0.85,
  step: 11,
  scream: 14,
  string: 4,
  puppet: 12,
};
export const { MONSTERS, KINDS } = monsters,
  BEAT = 1.45,
  ZONE = 0.22,
  PULSE = 0.5,
  SNEAK = 0.55;
export const PAYS = { alive: 2, win: 5, out: 20, catch: 6, all: 10, boo: 1, hit: 1, last: 6 },
  PAYDAY = 10;
export const DASH = [27, 0.6]; // the lunge of the Sawman: speed, seconds. How fast each monster is: monsters.js
export const SAW = 'chainsaw',
  WINS = ['monster', 'runners', 'left', 'slain'];
// the guns: shots, and the most one shot can do to the monster
export const GUNS = {
  shotgun: [4, 100],
  rpg: [2, 90],
  minigun: [45, 12],
  handcannon: [3, 77],
  crossbow: [3, 80],
  railgun: [1, 120],
};
export const FIRST = [8, 22, 38],
  AGAIN = 28; // seconds into the hunt the guns turn up, and how long after one is taken the next one does
export const TOSS = 0.25,
  HAD = 4; // an empty gun is thrown away, and what it fired still counts for a while
export const HP = [120, 32],
  SORE = 0.6,
  TELL = 0.1,
  FAR = 170; // health of the monster: base and for each runner. Slowed after a hit. Seconds between reports, farthest shot

export let G,
  D = null;
// the two things every file of the mode reads. Only the front door (horror.ts) sets them
export const setGame = (g) => (G = g);
// Only horror.ts: a new D for a match, null outside Horror.
export const setState = (d) => (D = d);
// A number from the network, or d.
export const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
// Is a Horror match running: check before touching D.
export const on = () => !!D && G.mode == 'horror';
// A player by id.
export const P = (id) => G.players.get(id);
// Everybody who takes part, without the things that are only targets.
export const people = () => [...G.players.values()].filter((p) => !p.dummy);
// May this message be believed as a verdict.
export const fromHost = (from) => from === G.me || G.net?.hostId == null || G.net.rules(from);
// May this message speak for player p.
export const fromOwner = (p, from) => from === G.me || p.owner === from;
// True where the verdicts are made: the host, not while a new host is settling in.
export const rules = () => G.isHost && !G.net?.settling && G.phase == 'play';
// Distance on the ground, height left out.
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// A horror_ sound from sound.ts.
export const sound = (n, o) => G.audio?.play?.('horror_' + n, o);
// Where a sound of player p comes from.
export const near = (p) => (p.id === G.me ? { own: true } : { p: p.p });

// D at the start of a match.
export function fresh() {
  return {
    been: {},
    n: 0,
    of: LEAST,
    phase: 'wait',
    monster: null,
    seed: 0,
    at: 0,
    ids: [],
    win: null,
    endT: 0,
    waitT: 0,
    done: false,
    ...round(),
  };
}
// what starts again with every round. free: when somebody was caught, hid: who sits still in a hiding place
export const round = () => ({
  since: {},
  stunAt: 0,
  off: {},
  hits: {},
  safe: {},
  free: {},
  bag: {},
  used: {},
  burst: {},
  hid: {},
  still: {},
  peels: [],
  items: [],
  spots: {},
  blind: 0,
  mark: 0,
  dash: 0,
  paid: 0,
  close: 99,
  panic: false,
  smell: 0,
  tick: 0,
  ground: [],
  gun: {},
  had: {},
  pend: {},
  sent: {},
  paidHit: {},
  last: null,
  hp: HP[0],
  hpMax: HP[0],
  sore: 0,
  growl: 0,
  // in: who sits in which hiding place, out: who got away early, seen: runners the monster is shown
  kind: 'saw',
  side: 1,
  jobs: [],
  exit: null,
  need: 0,
  open: false,
  hides: [],
  in: {},
  out: {},
  strings: [],
  sn: 0,
  puppet: null,
  seen: {},
  slow: {},
  dazed: {},
  swipe: -9,
  watched: false,
  look: 0,
});

// monster, runner, or ghost: caught, got away, or came in the middle of a round
export const role = (id) => {
  if (id === D.monster) {
    return 'monster';
  }
  return D.ids.includes(id) && !(id in D.free) && !(id in D.out) ? 'runner' : 'ghost';
};
// The kind of monster of this round.
export const beast = () => MONSTERS[D.kind];
// Who is still in it and not a monster or ghost.
export const runners = () => people().filter((p) => role(p.id) == 'runner');
// Just cut: cannot be cut again yet.
export const saved = (id) => (D.safe[id] || 0) > G.time;
// cuts somebody can take. Bots against a person fall at the first, or one against seven never ends
export const lives = (id) => (P(id)?.bot && !P(D.monster)?.bot ? 1 : LIVES);
// Points of the round, host only.
export const pay = (id, why) => G.rules.addScore(id, PAYS[why], why);

// ---------- guns ----------
// the gun somebody has, or threw away a moment ago
export const gunOf = (id) => D.gun[id] || (D.had[id] && G.time - D.had[id].end < HAD ? D.had[id] : null);
// Does this player hold gun w, or did a moment ago (late shots count).
export const armed = (id, w) => on() && (D.gun[id]?.w === w || (D.had[id]?.w === w && G.time - D.had[id].end < HAD));
// Knock a body: mine through the player code, others directly.
export function push(p, v) {
  if (p.id === G.me) {
    G.player.knock(v);
  } else {
    p.v.add(v);
    if (v.y > 2) {
      p.ground = false;
    }
  }
}
// Where p looks from.
export const eye = (p) => V(p.p.x, p.p.y + p.eye, p.p.z);
// Nothing solid between two points.
export function clear(a, b) {
  const d = V().subVectors(b, a),
    l = d.length();
  return l < 1 || !G.world.ray(a, d.multiplyScalar(1 / l), l - 0.5);
}
// The id of who sits in hiding place i, if anybody.
export const inHide = (i) => Object.keys(D.in).find((id) => D.in[id] === i);
// Gives a player the weapon the mode says (saw, picked up gun, nothing).
export function dress(p) {
  const g = D.gun[p.id],
    own = p.id === D.monster,
    saw = D.kind == 'saw' ? SAW : null,
    held = own ? saw : (g?.w ?? null),
    w = D.phase == 'wait' ? null : held;
  if (p.w === w) {
    return;
  }
  p.w = w;
  p.load = w ? [w] : [];
  p.power = null;
  if (g && w) {
    p.ammo[w] = g.n;
  }
}
