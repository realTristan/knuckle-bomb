// Adventure, the moving parts of a mission: the state S, where things are, when it is over, the big monkes, the mid way twist,
// the race buggy, where bots go and what gets saved at the end. Offline only, one player, so no host and guest here.
// Careful: S is made anew by start() in ../adventure.ts and dropped in stop(). Anything changed on players or on G
// (size, name, gravity) has to be put back in stop().
import { HEAVY_HP } from '../../status/traits.ts';
import * as story from '../../adventure/progress.ts';
import { V, G, arr } from '../../core.ts';
import { heat, late, TWISTS } from '../../adventure/goals.ts';
import { state } from '../../adventure/state.ts';
import { earn } from '../../road.ts';

export const LIVES = 5,
  BOMB_EVERY = 2.8;
export const ONLY = { bat: 'Bats only', sniper: 'Snipers only', rpg: 'Rockets only' };
export let S = null,
  hud = null,
  heard = false;
export const setSState = (v: any) => (S = v);
export const setHeard = (v: any) => (heard = v);
export const setHud = (v: any) => (hud = v);
const botGo = V();

// how far it is clear from p at height up, looking along angle a (0 is -z, as player yaw)
const room = (p, a, up, max) => G.world.ray(V(p.x, p.y + up, p.z), V(-Math.sin(a), 0, -Math.cos(a)), max)?.t ?? max;
const TURNS = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, Math.PI];
// Where to look at the start: at q, or as near to it as nothing stands right in front. behind: how much room the chase
// camera of a car needs at the back. score: 1 when all of it is clear
export function facing(p, q, behind = 0) {
  const want = q ? Math.atan2(p.x - q.x, p.z - q.z) : Math.atan2(p.x, p.z),
    ahead = behind ? 14 : 7;
  let best = { yaw: want, score: -1 };
  for (const turn of TURNS) {
    const yaw = want + turn,
      front = room(p, yaw, 1.6, ahead) / ahead,
      back = behind ? room(p, yaw + Math.PI, 3, behind) / behind : 1,
      score = Math.min(front, back);
    if (score > best.score) {
      best = { yaw, score };
    }
    if (score >= 1) {
      break;
    }
  }
  return best;
}
// places to stand, from the map the bots walk on
export function places(X) {
  const open = G.bots.map?.()?.open || [],
    dry = [],
    wet = [];
  for (const n of open) {
    if (n.to.length > 1) {
      (n.wet ? wet : dry).push(V(n.x, n.y, n.z));
    }
  }
  if (dry.length < 20) {
    dry.push(...X.spot('open'));
  }
  const ground = dry.filter((p) => p.y < 7),
    high = dry.filter((p) => p.y >= 7);
  return { ground: ground.length >= 20 ? ground : dry, high, wet };
}
// The mission is decided; over() in ../adventure.ts ends the match a moment later
export function finish(won, why?) {
  if (S.end) {
    return;
  }
  // a boss takes a moment longer to blow up
  const winWait = S.bosses ? 3.6 : 2.2;
  S.end = { won, why, at: G.time + (won ? winWait : 1.6) };
  S.time = G.time;
  G.ui?.banner?.(won ? 'Mission complete' : 'Mission failed');
  G.audio?.play?.(won ? 'win' : 'lose', { own: 1 });
  if (won) {
    const me = G.self();
    if (me) {
      G.fx?.confetti?.(V(me.p.x, me.p.y + 3, me.p.z), 80);
    }
  }
}
// how many monkes are out: one fewer at the start, one more near the end
export function crowd() {
  // in a boss fight the helpers only come when he is hurt
  if (S.bosses) {
    return S.bosses[0].hp < S.bosses[0].maxHp * 0.66 ? 2 : 0;
  }
  if (!S.m.on) {
    return S.more;
  }
  const k = heat(S);
  return Math.max(1, S.m.on - (k < 0.3 ? 1 : 0) + (k > 0.6 ? 1 : 0)) + S.more;
}
// a monke that just came in may be one of the big ones
export function dress(p) {
  if (p.advAt === p.safe) {
    return;
  }
  p.advAt = p.safe;
  let big = 0;
  for (const q of G.players.values()) {
    if (q !== p && q.bot && q.alive && q.advBig) {
      big++;
    }
  }
  plain(p);
  p.advBig = big < S.heavies;
  if (!p.advBig) {
    return;
  }
  // a big one is told apart by size and a hot name, and lands with a thud. src/rules.ts keeps the size
  p.scale = 1.35;
  p.hp = p.maxHp = HEAVY_HP;
  p.advWas = [p.name, p.look];
  p.name = 'Heavy';
  p.look = { ...p.look, tag: 7 };
  G.audio?.play?.('boom', { p: p.p, vol: 0.7, pitch: 0.6 });
  G.fx?.ring?.(V(p.p.x, p.p.y + 0.15, p.p.z), 3, 0.5, '#ff4b5f', true);
}
// Gives a big monke its own name and look back, before reuse and in stop()
export function plain(p) {
  if (p.advWas) {
    [p.name, p.look] = p.advWas;
  }
  p.advWas = null;
}
// The surprise late in a mission, once, checked every frame
export function twist() {
  const t = S.m.twist;
  if (!t || S.twisted || S.end || !late(S)) {
    return;
  }
  S.twisted = true;
  TWISTS[t[0]](S);
  G.ui?.banner?.(t[1], t[2]);
  G.audio?.play?.('siren', { own: 1, vol: 0.5 });
  G.fx?.shake?.(0.4);
}
// a race needs wheels, also after a crash or a splat
export function wheels(me, dt) {
  if (G.vehicles?.of?.(me.id)) {
    S.onFoot = 0;
    return;
  }
  // got out next to it on purpose: a while longer
  const car = G.vehicles?.list?.find((v) => v.i === S.car);
  if ((S.onFoot += dt) < (car && !car.dead && car.p.distanceTo(me.p) < 8 ? 6 : 2)) {
    return;
  }
  S.onFoot = 0;
  const q = S.list[S.n]?.p,
    yaw = q ? Math.atan2(me.p.x - q.x, me.p.z - q.z) : me.yaw;
  // always the same buggy, brought to me
  if (car) {
    G.send('veh', { i: car.i, k: 'buggy', p: arr(me.p), yaw });
  } else {
    S.car = G.vehicles?.spawn?.('buggy', me.p, yaw);
  }
  G.vehicles?.enter?.(me);
}
// not all of them do the same: one rushes, one keeps away and shoots, one comes round the side
export function hunt(p, me) {
  // with a bat there is nothing to keep away for
  if (S.m.foe == 'bat') {
    return me.p;
  }
  const role = p.advBig ? 0 : p.id.charCodeAt(p.id.length - 1) % 3;
  if (!role) {
    return me.p;
  }
  const a = Math.atan2(p.p.x - me.p.x, p.p.z - me.p.z) + (role == 2 ? 1.2 : 0),
    r = role == 2 ? 7 : 15,
    B = G.world.bounds;
  botGo.set(
    Math.max(2 - B.x, Math.min(B.x - 2, me.p.x + Math.sin(a) * r)),
    0,
    Math.max(2 - B.z, Math.min(B.z - 2, me.p.z + Math.cos(a) * r)),
  );
  const y = G.world.ground(botGo.x, botGo.z, Math.max(p.p.y, me.p.y) + 2);
  if (!isFinite(y)) {
    return me.p;
  }
  botGo.y = y;
  return botGo;
}
// stars: done, quick (or the banana, or few splats), never splatted
export function record() {
  const d = G.save.data,
    n = S.n0,
    won = S.end.won,
    type = S.m.goal.type,
    replay = story.stars(d, n) > 0; // asked by played.ts: no second win for the same mission
  if (!won) {
    state.result = { n, won, replay, why: S.end.why };
    return;
  }
  let second = S.time <= S.m.par;
  if (type == 'protect') {
    second = S.gold.hp >= 0.5;
  } else if (type == 'survive') {
    second = S.splats <= 1;
  }
  const got = [true, second, !S.splats],
    stars = got.filter(Boolean).length,
    gain = story.gain(d, n, stars, S.m.boss);
  d.story = story.clean(d.story);
  d.story[n] = Math.max(d.story[n] || 0, stars);
  if (gain) {
    earn(gain);
  }
  G.save.write();
  state.result = { n, won, replay, stars, got, gain };
}
