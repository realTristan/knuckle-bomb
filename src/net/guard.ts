// Limits what one connected stranger can do: how much they send, for whom, and how far fetched it may be.
import { G, WEAPONS } from '../core.ts';
import { HOST_ONLY, ACTOR } from './schema.ts';
import { MORE } from '../guns/index.ts';
const now = () => performance.now() / 1000;
export class Bucket {
  /** tokens a second, most that can be saved up, tokens now, when last counted */
  declare rate: number;
  declare max: number;
  declare n: number;
  declare t: number;
  constructor(rate, burst) {
    this.rate = rate;
    this.max = this.n = burst;
    this.t = now();
  }
  take(k = 1) {
    const t = now();
    this.n = Math.min(this.max, this.n + (t - this.t) * this.rate);
    this.t = t;
    if (this.n < k) {
      return false;
    }
    this.n -= k;
    return true;
  }
}

// events a second and burst, for each player the sender controls
const RATE: Record<string, [number, number]> = {
  den: [3, 8],
  denuse: [5, 10],
  drone: [14, 20],
  shot: [32, 40],
  hit: [60, 80],
  hurt: [60, 80],
  die: [0.42, 2],
  spawn: [0.5, 3],
  boom: [14, 30],
  status: [12, 24],
  take: [3, 6],
  pow: [0.5, 12],
  brings: [0.5, 10],
  emote: [1.5, 4],
  act: [5, 12],
  veh: [45, 60],
  vteam: [2, 10],
  rank: [0.2, 3],
  zstock: [8, 20],
  zneed: [4, 8],
  vpoint: [10, 30],
  vx: [60, 140],
  vq: [25, 50],
  score: [25, 60],
  rebuild: [30, 200],
  chaos: [0.06, 3],
  chaosgo: [0.03, 2],
  chaosend: [0.06, 3],
  crate: [0.1, 5],
  golden: [1, 6],
  brk: [20, 40],
  nana: [20, 60],
  slap: [6, 10],
  slam: [2, 4],
  zhit: [120, 240],
  zbreak: [0.3, 3],
  zwave: [0.3, 3],
  zover: [0.05, 2],
  zdown: [2, 16],
  zup: [2, 16],
  zdie: [30, 60],
  zbite: [24, 48],
  zs: [12, 24],
  zspit: [8, 24],
  zpop: [8, 16],
  zstomp: [2, 6],
  zbag: [10, 30],
  zpull: [8, 20],
  zzap: [8, 20],
  zlob: [14, 40],
  zfx: [30, 80],
  zbuy: [3, 8],
  zbought: [6, 16],
  zuse: [2, 5],
  zride: [6, 10],
  zesc: [10, 30],
  zsec: [8, 20],
  zboss: [8, 20],
  pop: [12, 20],
  over: [0.05, 2],
  rematch: [0.2, 2],
  duelround: [0.3, 3],
  duelend: [0.3, 3],
  dagain: [0.5, 4],
  hround: [0.3, 3],
  hend: [0.3, 3],
  hhit: [2, 8],
  hitem: [3, 12],
  hdo: [40, 60],
  hshot: [14, 20],
  hswing: [6, 8],
  look: [0.5, 4],
  say: [0.7, 3],
  vote: [2, 6],
  ballot: [0.2, 3],
  cup: [1, 6],
  ready: [2, 6],
  shopgun: [2, 10],
  hput: [10, 14],
  hbrk: [20, 40],
  hpop: [3, 6],
  place: [1, 14],
  smash: [6, 12],
  gun: [4, 8],
  phit: [30, 45],
  prop: [40, 300],
  wagon: [3, 12],
};
// each weapon: shots a second, the most one shot can do to one player, how much of that can be saved up, and its reach in metres
const GUN = {
  minigun: [10, 24, 240],
  flame: [10, 40, 300, 32],
  shotgun: [4.3, 185, 370, 45],
  sniper: [1.25, 200, 400],
  rpg: [1.8, 180, 540],
  glove: [2.1, 90, 180, 22],
  boomerang: [3, 200, 400],
  jam: [1.8, 150, 450],
  bees: [3.1, 90, 450],
  freeze: [8.7, 60, 300],
  toaster: [2.7, 90, 360],
  bubble: [3.8, 60, 300],
  plunger: [2.2, 90, 270],
  boombox: [3.6, 90, 180, 25],
  disco: [1.9, 100, 300],
  piano: [0.2, 420, 840],
  blackhole: [0.2, 250, 500],
  nuke: [0.2, 400, 800],
};
// harm without a gun: damage a second and at once, and reach. The cars only count for somebody who was just driving one
const CAR: Record<string, number[]> = { buggy: [130, 240], tank: [130, 300], chopper: [160, 240], boat: [140, 240] },
  BODY = { slam: [45, 80, 14] },
  WHACK = [20, 40, 8];
// explosions: how wide, how many a second and at once, and the gun they come from
const BOOM: Record<string, any[]> = {
  rpg: [3.6, 1.8, 5],
  jam: [3.3, 1.8, 6],
  disco: [6.1, 1.9, 5],
  piano: [7.1, 0.2, 3],
  blackhole: [7.6, 0.2, 3],
  suck: [5.3, 2.2, 7, 'blackhole'],
  nuke: [9.6, 0.2, 3],
  tank: [5.1, 2, 4],
  chopper: [4.3, 2, 4],
};
// the packs say what one shot can do, the rest follows from how fast they fire
for (const k in MORE) {
  const { rate: r, most, total = 0, reach, batch, boom } = MORE[k],
    all = Math.max(most, total);
  GUN[k] = [batch ? 10 : r * 1.08, all, all * Math.max(2, Math.ceil(r)), reach];
  if (boom) {
    BOOM[k] = [boom + 0.1, r * 1.08, Math.max(3, r * 3)];
  }
}
// used once or slow to load, and a streak item does its harm in many blasts: shots and harm a second, blasts
Object.assign(GUN, {
  bigboy: [0.2, 350, 700],
  airstrike: [0.2, 330, 660],
  meteor: [0.2, 400, 800],
  nukelauncher: [0.3, 226, 452],
});
Object.assign(BOOM, {
  bigboy: [8.1, 1.8, 4],
  airstrike: [4.1, 8, 10],
  meteor: [7.1, 4, 8],
  nukelauncher: [7.1, 0.3, 3],
});
// pack j: each lasts a while and does its harm many times over
Object.assign(GUN, {
  orbital: [0.2, 520, 1040],
  giant: [0.2, 600, 1200],
  ghosttrain: [0.2, 340, 680],
  tornado: [0.2, 420, 840],
  mechdrop: [0.2, 160, 320],
});
Object.assign(BOOM, {
  orbital: [7.1, 14, 34],
  giant: [9.1, 6, 14],
  ghosttrain: [8.6, 9, 24],
  tornado: [8.1, 4, 12],
  mechdrop: [5.1, 0.5, 3],
});
CAR.mech = [420, 760];
BOOM.mech = [8.6, 16, 40];
// room for weapon upgrades: harder hits, quicker swings and every tenth shot a blast, or a bigger one
for (const k in GUN) {
  if (WEAPONS[k]?.power) {
    continue;
  }
  const g = GUN[k],
    b = BOOM[k];
  g[0] *= 1.18;
  g[1] *= 1.4;
  g[2] *= 1.4;
  if (b) {
    b[0] *= 1.36;
  } else {
    BOOM[k] = [2.7, Math.max(0.5, g[0] * 0.2), 3];
  }
}
// for the tests: shots a second and harm a shot that an honest player can have
export const fair = (k) => GUN[k];
// guns that bundle their shots: how many a second, how many at once, and how much harm may be reported before its shot
const BATCH = { minigun: [17, 14, 100], flame: [0, 0, 56] };
for (const k in MORE) {
  if (MORE[k].batch) {
    BATCH[k] = [MORE[k].rate * 1.08, 14, Math.ceil(MORE[k].rate * 0.11 + 1) * MORE[k].most * 1.4];
  }
}
for (const k in BATCH) {
  BATCH[k][0] *= 1.18;
} // the faster trigger of a weapon upgrade
// Horror: how often somebody can flash, drop a peel, lunge, say boo and break a wall
const USE: Record<string, [number, number]> = {
  lamp: [4, 5],
  bat: [1, 2],
  peel: [1.5, 2],
  lunge: [0.25, 2],
  boo: [0.12, 2],
  smash: [4, 6],
  pick: [3, 4],
  hide: [2, 3],
  open: [0.8, 2],
  work: [2.5, 3],
  miss: [1.6, 2],
  claw: [1.5, 2],
  step: [0.12, 2],
  scream: [0.1, 2],
  string: [0.4, 2],
  puppet: [0.12, 2],
};
const SPEED = 95,
  SLACK = 9; // metres a second, and metres, before a move looks like a teleport

export class Guard {
  declare heat: number;
  declare muted: number;
  declare seen: number;
  declare over: boolean;
  declare strikes: number;
  declare badT: number;
  declare isHost: boolean;
  declare b: Map<string, Bucket>;
  declare fired: Map<string, number>;
  declare rode: Map<string, { kind: string; t: number }>;
  declare fuel: Map<string, number>;
  declare used: Map<string, number>;
  declare cars: Map<string | number, { ok: number[] | null; at: number; free?: number }>;
  declare frames: Bucket;
  declare msgs: Bucket;
  declare bytes: Bucket;

  constructor() {
    this.heat = 0;
    this.muted = 0;
    this.seen = -1;
    this.over = false;
    this.strikes = 0;
    this.b = new Map();
    this.fired = new Map();
    this.rode = new Map();
    this.fuel = new Map();
    this.used = new Map();
    this.cars = new Map();
    this.frames = new Bucket(20, 150);
    this.msgs = new Bucket(200, 500);
    this.bytes = new Bucket(4e4, 3e5);
  }
  // host runs up to seven bots, so it may say more
  wide(host) {
    if (this.isHost === host) {
      return;
    }
    this.isHost = host;
    this.msgs.rate = host ? 900 : 200;
    this.msgs.max = host ? 1500 : 500;
    this.bytes.rate = host ? 12e4 : 4e4;
  }
  // a flood only counts once for each second it lasts, so a page waking from sleep is forgiven
  flood(k = 1) {
    const s = Math.floor(now());
    if (s !== this.seen) {
      this.heat = Math.max(0, this.heat - (s - this.seen - 1) * 0.25) + k;
      this.seen = s;
      if (this.heat >= 3) {
        this.muted = now() + 10;
      }
    }
  }
  bad(k = 1) {
    const t = now();
    this.strikes = Math.max(0, this.strikes - (t - (this.badT ?? t)) * 0.5) + k;
    this.badT = t;
    if (this.strikes >= 25) {
      this.muted = t + 10;
    }
  }
  // drop for good: kept flooding, or kept sending broken messages
  get out() {
    return this.heat >= 7 || this.strikes >= 60;
  }
  pass(len) {
    if (!this.bytes.take(len) || !this.frames.take()) {
      this.flood();
      return false;
    }
    return now() >= this.muted;
  }
  item() {
    if (this.msgs.take()) {
      return true;
    }
    this.flood();
    return false;
  }
  // something that was fired before I came and is still going on
  credit(w, who) {
    if (!Object.hasOwn(GUN, w)) {
      return;
    }
    this.fired.set(w + who, now());
    this.fired.set(who, now());
    this.fuel.set(w + who, (this.fuel.get(w + who) || 0) + GUN[w][1]);
  }
  rate(type, who) {
    const r = RATE[type];
    if (!r) {
      return true;
    }
    const k = type + who;
    let b = this.b.get(k);
    if (!b) {
      if (this.b.size > 2000) {
        this.b.clear();
      }
      this.b.set(k, (b = new Bucket(...r)));
    }
    return b.take();
  }
  some(k, rate, burst, n = 1) {
    let b = this.b.get(k);
    if (!b) {
      this.b.set(k, (b = new Bucket(rate, burst)));
    }
    return b.take(n);
  }
  // Every shot we see pays for the harm it can do. Nobody can hurt more than they fired.
  pay(k, to, cost, cap, debt) {
    const t = this.fuel.get(k) || 0,
      u = Math.max(this.used.get(k + '>' + to) || 0, t - cap);
    if (u + cost > t + debt) {
      return false;
    }
    this.used.set(k + '>' + to, u + cost);
    return true;
  }
  drives(who, kind) {
    const r = this.rode.get(who);
    return G.vehicles?.of?.(who)?.kind === kind || (!!r && r.kind === kind && now() - r.t < 8);
  }
  // true: run it. false: quietly ignore. 'bad': ignore and count against the sender. 'seen': a fair hit on somebody else
  event(t, d, from, isHost) {
    if (HOST_ONLY.has(t) && !isHost) {
      return 'bad';
    }
    const who = ACTOR[t] && d[ACTOR[t]],
      P = G.players,
      me = who == null ? null : P.get(who);
    if (who != null) {
      if (!me) {
        return false;
      }
      if (me.owner !== from) {
        return 'bad';
      }
    }
    if (t === 'boom') {
      if (who == null) {
        // its own bucket: 'boom' alone is the one of the general rate below. A mech falls through buildings
        if (!isHost || d.r > 6 || !this.some('boom*', 8, 32)) {
          return false;
        }
      } else {
        const B = Object.hasOwn(BOOM, d.w) && BOOM[d.w];
        if (!B || d.r > B[0] || !this.some('boom ' + d.w + who, B[1], B[2])) {
          return false;
        }
        if (!Object.hasOwn(CAR, d.w) && !(now() - (this.fired.get((B[3] || d.w) + who) ?? -1e9) < 22)) {
          return false;
        }
      }
    }
    if (t === 'huse' && (far(d.p, me.p, 9) || !this.some(d.k + who, ...USE[d.k]))) {
      return false;
    }
    if (t === 'hshot' && far(d.p, me.p, 14)) {
      return false;
    }
    // only a thing that is there, and no further off than a gun reaches
    if (t === 'phit') {
      const q = G.props?.list[d.i];
      if (
        !q ||
        Math.hypot(q.x - me.p.x, q.z - me.p.z) > 90 ||
        (now() - (this.fired.get(who) ?? -99) > 15 && !G.vehicles?.of?.(who))
      ) {
        return false;
      }
    }
    // wall gun (guns/h.js): a block only near somebody who just fired one, and only a gun breaks it
    if (t === 'hput') {
      const c = {
        x: 0,
        y: 0,
        z: 0,
        set(x, y, z) {
          this.x = x;
          this.y = y;
          this.z = z;
          return this;
        },
      };
      G.world?.cellPos?.(d.c, c);
      if (
        now() - (this.fired.get('wallgun' + who) ?? -99) > 3 ||
        !(Math.hypot(c.x - me.p.x, c.y - me.p.y, c.z - me.p.z) < 14)
      ) {
        return false;
      }
    }
    if (t === 'hbrk' && now() - (this.fired.get(who) ?? -99) > 15 && !G.vehicles?.of?.(who)) {
      return false;
    }
    // it breaks where it stands, a loose bottle a little way off, and comes back after a while
    if (t === 'prop') {
      const q = G.props?.list[d.i];
      if (
        !q ||
        (d.e === 0 && (q.s !== 2 || G.time - q.t < 35)) ||
        (d.p && far(d.p, { x: q.x, y: q.y, z: q.z }, q.k === 'gas' ? 26 : 4))
      ) {
        return false;
      }
    }
    if ((t === 'slap' || t === 'slam') && far(d.p, P.get(from).p, 16) && !isHost) {
      return false;
    }
    if (t === 'spawn') {
      if (me.bot && !isHost) {
        return 'bad';
      }
      if (!G.variant && (me.alive || now() - (me.diedAt || -99) < 1.5)) {
        return false;
      }
    } // no fresh health without falling first
    for (const k of ['by', 'to']) {
      if (d[k] != null && !P.has(d[k])) {
        return false;
      }
    }
    if (
      ((t === 'score' ||
        t === 'take' ||
        t === 'nana' ||
        t === 'hhit' ||
        t === 'hitem' ||
        t === 'hdo' ||
        t === 'zdown' ||
        t === 'zup' ||
        t === 'zbite') &&
        !P.has(d.id)) ||
      ((t === 'golden' || t === 'pow') && d.id && !P.has(d.id))
    ) {
      return false;
    }
    if (t === 'shot' && typeof d.x === 'string') {
      return this.rate('pop', who);
    } // shoots something down, which is not a shot of that weapon
    if (t !== 'veh' && !this.rate(t, who || '')) {
      return false;
    }
    // a host may not hand out power ups from nowhere: one in eight seconds for each player, near where it was
    if (t === 'pow' && d.id) {
      const o = G.powers?.items.get(d.i);
      if (
        !d.g ||
        !o ||
        o.k !== d.g ||
        G.time < o.at - 2 ||
        dist(o.p, P.get(d.id).p) > 20 ||
        !this.some('pow' + d.id, 0.125, 4)
      ) {
        d.id = d.g = null;
      }
    }
    if (t === 'die' && d.p && far(d.p, me.p, 45)) {
      d.p = [me.p.x, me.p.y, me.p.z];
    }
    // only a duck that was sent off a moment ago, and it drives, it does not jump
    if (t === 'drone') {
      if (!(now() - (this.fired.get('duck' + who) ?? -1e9) < 15)) {
        return false;
      }
      let c = this.cars.get('duck' + who);
      if (!c) {
        this.cars.set('duck' + who, (c = { ok: null, at: 0 }));
      }
      return this.move(c, d.p, now());
    }
    if (t === 'shot') {
      const g = GUN[d.w],
        k = d.w + who;
      if (!g || (!me.alive && !me.fresh) || !this.some('shot ' + k, g[0], g[0] * 1.5 + 1.6) || far(d.o, me.p, 14)) {
        return false;
      }
      const q = BATCH[d.w],
        n = q?.[0] ? Math.max(1, Math.min(4, d.x | 0)) : 1;
      if (n === 1 || this.some('bullets' + k, q[0], q[1], n)) {
        this.fuel.set(k, (this.fuel.get(k) || 0) + g[1] * n);
      }
      this.fired.set(k, now());
      this.fired.set(who, now());
    }
    if (t === 'hit') {
      if (d.by === d.to) {
        return 'bad';
      }
      const to = P.get(d.to),
        w = d.w || '',
        g = Object.hasOwn(GUN, w) && GUN[w],
        c = Object.hasOwn(CAR, w) && CAR[w];
      // Prop hide: the host's bot hunters whack with their bare hands
      const b =
        w === 'spike' ? isHost && me.bot && G.variants?.id === 'props' && WHACK : Object.hasOwn(BODY, w) && BODY[w];
      // a push costs as much as harm, or people could be thrown about for free
      const push = Array.isArray(d.k) ? Math.hypot(...d.k) : Math.abs(d.k || 0),
        cost = Math.max(d.dmg, push);
      if ((!g && !c && !b) || (g && cost > g[1])) {
        return 'bad';
      }
      // a big monke's ground slam reaches further
      const slam = b ? b[2] * (b === BODY.slam ? Math.max(1, me.scale || 1) : 1) : 0;
      const reach = g ? g[3] : slam;
      if (reach && dist(me.p, to.p) > reach) {
        return false;
      }
      if (c && !this.drives(who, w)) {
        return false;
      }
      // fast guns report their shots a moment after the hits
      if (
        g
          ? !this.pay(w + who, d.to, cost, g[2], BATCH[w]?.[2] || 0)
          : !this.some(w + who + '>' + d.to, (c || b)[0], (c || b)[1], cost)
      ) {
        return false;
      }
      if (!this.some('harm' + d.to, 450, 900, d.dmg)) {
        return false;
      }
      return to.owner === G.me ? true : 'seen';
    }
    // the same rules as a hit on a player, against the zombie where I have it
    if (t === 'zhit') {
      const z = G.zombies?.get(d.z),
        w = d.w || '',
        g = Object.hasOwn(GUN, w) && GUN[w],
        c = Object.hasOwn(CAR, w) && CAR[w],
        b = Object.hasOwn(BODY, w) && BODY[w];
      if (!z?.alive) {
        return false;
      }
      if ((!g && !c && !b) || (g && d.dmg > g[1])) {
        return 'bad';
      }
      const close = b ? b[2] : 0;
      const reach = g ? g[3] : close;
      if ((reach && dist(me.p, z.p) > reach + 4) || (c && !this.drives(who, w))) {
        return false;
      }
      if (
        g
          ? !this.pay(w + who, d.z, d.dmg, g[2], BATCH[w]?.[2] || 0)
          : !this.some(w + who + '>' + d.z, (c || b)[0], (c || b)[1], d.dmg)
      ) {
        return false;
      }
      return this.some('zharm' + who, 6000, 30000, d.dmg);
    }
    if (t === 'veh') {
      const v = G.vehicles?.list?.find?.((q) => q.i === d.i);
      if (d.id != null && P.has(d.id) && P.get(d.id).owner !== from && (!isHost || d.k === 'exit')) {
        return 'bad';
      }
      if (d.k === 'hurt' && (d.by == null ? !isHost : P.get(d.by).owner !== from)) {
        return 'bad';
      }
      if (Object.hasOwn(CAR, d.k || '')) {
        return this.rate('place', '');
      }
      if (d.k === 'hurt' && !this.some('wreck' + (d.by || ''), 450, d.by == null ? 1500 : 800, d.hp || 0)) {
        return false;
      }
      if (d.k === 'exit' && d.p && v && far(d.p, v.p, 14)) {
        return false;
      }
      if (!this.rate(d.k === 'smash' || d.k === 'gun' ? d.k : t, d.id || '')) {
        return false;
      }
      if (v && d.id != null && v.driver === d.id) {
        this.rode.set(d.id, { kind: v.kind, t: now() });
      }
      if (d.k === 's' && d.p) {
        let c = this.cars.get(d.i);
        if (!c) {
          this.cars.set(d.i, (c = { ok: null, at: 0 }));
        }
        return this.move(c, d.p, now());
      }
    }
    return true;
  }
  // is this new position reachable since the last one we accepted?
  move(track, p, t) {
    if (!track.ok || t < track.free) {
      track.ok = p;
      track.at = t;
      return true;
    }
    const [a, b, c] = track.ok,
      d = Math.hypot(p[0] - a, p[1] - b, p[2] - c);
    if (d > SLACK + SPEED * Math.min(3, t - track.at)) {
      return false;
    }
    track.ok = p;
    track.at = t;
    return true;
  }
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
  far = (o, p, m) => Math.hypot(o[0] - p.x, o[1] - p.y, o[2] - p.z) > m;
