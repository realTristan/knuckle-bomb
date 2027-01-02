// What an honest player can have done, one check per kind of event. Each gives a Verdict to stop there, or nothing to
// go on. The numbers are in ./limits.ts, the state (buckets, what was fired) in the Guard of the sender (../guard.ts).
import { G, WEAPONS } from '../../core.ts';
import { HOST_ONLY, ACTOR } from '../schema.ts';
import { CAR, BOOM, GUN, BATCH, USE, BODY, WHACK } from './limits.ts';
import type { Guard } from '../guard.ts';

/** true: run it. false: quietly ignore. 'bad': ignore and count against the sender. 'seen': a fair hit on somebody else */
export type Verdict = boolean | 'bad' | 'seen';
interface Ctx {
  g: Guard;
  d: any;
  from: string;
  isHost: boolean;
  /** the id the sender speaks as (ACTOR in ../schema.ts) and that player */
  who: any;
  me: any;
}
type Check = (c: Ctx) => Verdict | void;

const now = () => performance.now() / 1000;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
  far = (o: number[], p, m: number) => Math.hypot(o[0] - p.x, o[1] - p.y, o[2] - p.z) > m;
// how long ago the sender fired (key: weapon + player, or the player alone)
const since = (g: Guard, key: string) => now() - (g.fired.get(key) ?? -1e9);

function boom({ g, d, isHost, who }: Ctx): Verdict | void {
  if (who == null) {
    // its own bucket: 'boom' alone is the one of the general rate below. A mech falls through buildings
    if (!isHost || d.r > 6 || !g.some('boom*', 8, 32)) {
      return false;
    }
    return;
  }
  const B = Object.hasOwn(BOOM, d.w) && BOOM[d.w];
  if (!B || d.r > B[0] || !g.some('boom ' + d.w + who, B[1], B[2])) {
    return false;
  }
  if (!Object.hasOwn(CAR, d.w) && !(since(g, (B[3] || d.w) + who) < 22)) {
    return false;
  }
}
function horrorUse({ g, d, who, me }: Ctx): Verdict | void {
  if (far(d.p, me.p, 9) || !g.some(d.k + who, ...USE[d.k])) {
    return false;
  }
}
function horrorShot({ d, me }: Ctx): Verdict | void {
  if (far(d.p, me.p, 14)) {
    return false;
  }
}
// only a thing that is there, and no further off than a gun reaches
function propHit({ g, d, who, me }: Ctx): Verdict | void {
  const q = G.props?.list[d.i];
  if (
    !q ||
    Math.hypot(q.x - me.p.x, q.z - me.p.z) > 90 ||
    (now() - (g.fired.get(who) ?? -99) > 15 && !G.vehicles?.of?.(who))
  ) {
    return false;
  }
}
// wall gun (guns/h.js): a block only near somebody who just fired one
function wallPut({ g, d, who, me }: Ctx): Verdict | void {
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
    now() - (g.fired.get('wallgun' + who) ?? -99) > 3 ||
    !(Math.hypot(c.x - me.p.x, c.y - me.p.y, c.z - me.p.z) < 14)
  ) {
    return false;
  }
}
// and only a gun breaks it
function wallBreak({ g, who }: Ctx): Verdict | void {
  if (now() - (g.fired.get(who) ?? -99) > 15 && !G.vehicles?.of?.(who)) {
    return false;
  }
}
// blocks fall only to somebody who just fired or drives, and no further off than a gun reaches. Any of the sender's
// players counts: the message has no name on it
const REACH = 130; // metres
function broke({ g, d, from }: Ctx): Verdict | void {
  const armed = [...G.players.values()].filter(
    (p) => p.owner === from && (since(g, p.id) < 15 || G.vehicles?.of?.(p.id)),
  );
  if (!armed.length || !g.some('blocks' + from, 150, 300, d.i.length)) {
    return false;
  }
  const at = d.i.map((i) => G.world?.where?.(i)).filter(Boolean);
  if (at.some((q) => armed.every((p) => Math.hypot(q.x - p.p.x, q.z - p.p.z) > REACH))) {
    return false;
  }
}
// it breaks where it stands, a loose bottle a little way off, and comes back after a while
function prop({ d }: Ctx): Verdict | void {
  const q = G.props?.list[d.i];
  if (
    !q ||
    (d.e === 0 && (q.s !== 2 || G.time - q.t < 35)) ||
    (d.p && far(d.p, { x: q.x, y: q.y, z: q.z }, q.k === 'gas' ? 26 : 4))
  ) {
    return false;
  }
}
function swing({ d, from, isHost }: Ctx): Verdict | void {
  if (far(d.p, G.players.get(from).p, 16) && !isHost) {
    return false;
  }
}
function spawn({ isHost, me }: Ctx): Verdict | void {
  if (me.bot && !isHost) {
    return 'bad';
  }
  // no fresh health without falling first
  if (!G.variant && (me.alive || now() - (me.diedAt || -99) < 1.5)) {
    return false;
  }
}
// looked at before the players named in the event and before the rate
const BEFORE: Record<string, Check> = {
  boom,
  huse: horrorUse,
  hshot: horrorShot,
  phit: propHit,
  hput: wallPut,
  hbrk: wallBreak,
  brk: broke,
  prop,
  slap: swing,
  slam: swing,
  spawn,
};

// events whose id is a player who must be here
const NAMES_A_PLAYER = new Set(['score', 'take', 'nana', 'hhit', 'hitem', 'hdo', 'zdown', 'zup', 'zbite']);
function playersKnown(t: string, d) {
  const P = G.players;
  for (const k of ['by', 'to']) {
    if (d[k] != null && !P.has(d[k])) {
      return false;
    }
  }
  if (NAMES_A_PLAYER.has(t)) {
    return P.has(d.id);
  }
  return !((t === 'golden' || t === 'pow') && d.id && !P.has(d.id));
}

// a host may not hand out power ups from nowhere: one in eight seconds for each player, near where it was
function power({ g, d }: Ctx): Verdict | void {
  if (!d.id) {
    return;
  }
  const o = G.powers?.items.get(d.i);
  if (
    !d.g ||
    !o ||
    o.k !== d.g ||
    G.time < o.at - 2 ||
    dist(o.p, G.players.get(d.id).p) > 20 ||
    !g.some('pow' + d.id, 0.125, 4)
  ) {
    d.id = d.g = null;
  }
}
// a body far from where I have it falls where I have it
function death({ d, me }: Ctx): Verdict | void {
  if (d.p && far(d.p, me.p, 45)) {
    d.p = [me.p.x, me.p.y, me.p.z];
  }
}
// only a duck that was sent off a moment ago, and it drives, it does not jump
function drone({ g, d, who }: Ctx): Verdict {
  if (!(since(g, 'duck' + who) < 15)) {
    return false;
  }
  let c = g.cars.get('duck' + who);
  if (!c) {
    g.cars.set('duck' + who, (c = { ok: null, at: 0 }));
  }
  return g.move(c, d.p, now());
}
// notes what was fired, which is what later hits are paid from
function shot({ g, d, who, me }: Ctx): Verdict | void {
  const gun = GUN[d.w],
    k = d.w + who;
  if (!gun || (!me.alive && !me.fresh) || !g.some('shot ' + k, gun[0], gun[0] * 1.5 + 1.6) || far(d.o, me.p, 14)) {
    return false;
  }
  // a crate or the banana meter gives one now and then, nobody has them one after the other
  if (WEAPONS[d.w]?.power && !g.some('item' + who, 0.1, 3)) {
    return false;
  }
  const q = BATCH[d.w],
    n = q?.[0] ? Math.max(1, Math.min(4, d.x | 0)) : 1;
  if (n === 1 || g.some('bullets' + k, q[0], q[1], n)) {
    g.fuel.set(k, (g.fuel.get(k) || 0) + gun[1] * n);
  }
  g.fired.set(k, now());
  g.fired.set(who, now());
}

// where harm can come from: a gun, a vehicle, or the body itself
function source(c: Ctx) {
  const { d, isHost, me } = c,
    w = d.w || '';
  const gun = Object.hasOwn(GUN, w) && GUN[w],
    car = Object.hasOwn(CAR, w) && CAR[w];
  // Prop hide: the host's bot hunters whack with their bare hands
  const body =
    w === 'spike' ? isHost && me.bot && G.variants?.id === 'props' && WHACK : Object.hasOwn(BODY, w) && BODY[w];
  return { w, gun, car, body };
}
function hit(c: Ctx): Verdict {
  const { g, d, who, me } = c;
  if (d.by === d.to) {
    return 'bad';
  }
  const to = G.players.get(d.to),
    { w, gun, car, body } = source(c);
  // a push costs as much as harm, or people could be thrown about for free
  const push = Array.isArray(d.k) ? Math.hypot(...d.k) : Math.abs(d.k || 0),
    cost = Math.max(d.dmg, push);
  if ((!gun && !car && !body) || (gun && cost > gun[1])) {
    return 'bad';
  }
  // a big monke's ground slam reaches further
  const slam = body ? body[2] * (body === BODY.slam ? Math.max(1, me.scale || 1) : 1) : 0;
  const reach = gun ? gun[3] : slam;
  if (reach && dist(me.p, to.p) > reach) {
    return false;
  }
  if (car && !g.drives(who, w)) {
    return false;
  }
  // fast guns report their shots a moment after the hits
  if (
    gun
      ? !g.pay(w + who, d.to, cost, gun[2], BATCH[w]?.[2] || 0)
      : !g.some(w + who + '>' + d.to, (car || body)[0], (car || body)[1], cost)
  ) {
    return false;
  }
  if (!g.some('harm' + d.to, 450, 900, d.dmg)) {
    return false;
  }
  return to.owner === G.me ? true : 'seen';
}
// the same rules as a hit on a player, against the zombie where I have it
function zombieHit(c: Ctx): Verdict {
  const { g, d, who, me } = c;
  const z = G.zombies?.get(d.z),
    w = d.w || '',
    gun = Object.hasOwn(GUN, w) && GUN[w],
    car = Object.hasOwn(CAR, w) && CAR[w],
    body = Object.hasOwn(BODY, w) && BODY[w];
  if (!z?.alive) {
    return false;
  }
  if ((!gun && !car && !body) || (gun && d.dmg > gun[1])) {
    return 'bad';
  }
  const close = body ? body[2] : 0;
  const reach = gun ? gun[3] : close;
  if ((reach && dist(me.p, z.p) > reach + 4) || (car && !g.drives(who, w))) {
    return false;
  }
  if (
    gun
      ? !g.pay(w + who, d.z, d.dmg, gun[2], BATCH[w]?.[2] || 0)
      : !g.some(w + who + '>' + d.z, (car || body)[0], (car || body)[1], d.dmg)
  ) {
    return false;
  }
  return g.some('zharm' + who, 6000, 30000, d.dmg);
}
// a vehicle: who may speak for whom in it, and that it drives rather than jumps
function vehicle({ g, d, from, isHost }: Ctx): Verdict {
  const P = G.players,
    v = G.vehicles?.list?.find?.((q) => q.i === d.i);
  // a made up name would fill the rate table
  if ((d.id != null && !P.has(d.id)) || (d.k === 's' && G.vehicles?.list && !v)) {
    return false;
  }
  if (d.id != null && P.has(d.id) && P.get(d.id).owner !== from && (!isHost || d.k === 'exit')) {
    return 'bad';
  }
  if (d.k === 'hurt' && (d.by == null ? !isHost : P.get(d.by).owner !== from)) {
    return 'bad';
  }
  if (Object.hasOwn(CAR, d.k || '')) {
    return g.rate('place', '');
  }
  // a wreck takes a weapon or a car, near enough. Its own rider (water, lava) is left alone
  if (d.k === 'hurt' && d.by != null && v && v.driver !== d.by) {
    const p = P.get(d.by);
    if (!(since(g, d.by) < 15 || g.rode.has(d.by) || G.vehicles?.of?.(d.by)) || dist(p.p, v.p) > REACH) {
      return false;
    }
  }
  if (d.k === 'hurt' && !g.some('wreck' + (d.by || ''), 450, d.by == null ? 1500 : 800, d.hp || 0)) {
    return false;
  }
  if (d.k === 'exit' && d.p && v && far(d.p, v.p, 14)) {
    return false;
  }
  if (!g.rate(d.k === 'smash' || d.k === 'gun' ? d.k : 'veh', d.id || '')) {
    return false;
  }
  if (v && d.id != null && v.driver === d.id) {
    g.rode.set(d.id, { kind: v.kind, t: now() });
  }
  if (d.k === 's' && d.p) {
    let c = g.cars.get(d.i);
    if (!c) {
      g.cars.set(d.i, (c = { ok: null, at: 0 }));
    }
    return g.move(c, d.p, now());
  }
  return true;
}
// looked at after the rate
const AFTER: Record<string, Check> = {
  pow: power,
  die: death,
  drone,
  shot,
  hit,
  zhit: zombieHit,
  veh: vehicle,
};

/** the whole check of one event, in the order that matters: may they say it, is it likely, how often */
export function judgeEvent(g: Guard, t: string, d: any, from: string, isHost: boolean): Verdict {
  if (HOST_ONLY.has(t) && !isHost) {
    return 'bad';
  }
  const who = ACTOR[t] && d[ACTOR[t]],
    me = who == null ? null : G.players.get(who);
  if (who != null) {
    if (!me) {
      return false;
    }
    if (me.owner !== from) {
      return 'bad';
    }
  }
  const c: Ctx = { g, d, from, isHost, who, me };
  const early = Object.hasOwn(BEFORE, t) ? BEFORE[t](c) : undefined;
  if (early !== undefined) {
    return early as Verdict;
  }
  if (!playersKnown(t, d)) {
    return false;
  }
  // shoots something down, which is not a shot of that weapon
  if (t === 'shot' && typeof d.x === 'string') {
    return g.rate('pop', who);
  }
  if (t !== 'veh' && !g.rate(t, who || '')) {
    return false;
  }
  const late = Object.hasOwn(AFTER, t) ? AFTER[t](c) : undefined;
  return late === undefined ? true : (late as Verdict);
}
