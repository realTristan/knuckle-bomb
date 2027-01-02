// Guests take over what the host says (`bs`, `bm`); the host side of the big attacks, the crumbling map and rocket strikes.
import { clamp, rr, V } from '../../core.ts';
import { levelNow } from '../../rules.ts';
import {
  S,
  X,
  num,
  PARTS,
  G,
  minis,
  HARD,
  down,
  standing,
  BIGS,
  PI,
  A,
  FIRES,
  P,
  STRIKE_EVERY,
  CORE,
  broken,
} from './state.ts';
import { r1, pick } from './brain.ts';

// Guests take over the host's `bs`
export function onState(d) {
  if (!S || X.host || !Array.isArray(d.v) || !Array.isArray(d.p)) {
    return;
  }
  S.tx = num(d.p[0], S.tx);
  S.tz = num(d.p[2], S.tz);
  S.tyaw = num(d.v[0], S.tyaw);
  for (let i = 0; i < PARTS.length; i++) {
    S.f[i] = clamp(num(d.v[1 + i], S.f[i]), 0, 1);
  }
  S.max = clamp(num(d.v[8]), 0, 1e6);
  S.moving = d.v[9] ? 1 : 0;
  S.stag = G.time + clamp(num(d.v[10]), 0, 5);
  S.lives = clamp(num(d.n), 0, 99);
  // measured by the host that said it: taking over must not measure again and hand out new lives
  if (S.max) {
    S.sized = true;
  }
}
// Guests take over the helpers (`bm`)
export function onMinis(d) {
  if (!S || X.host || !Array.isArray(d.v)) {
    return;
  }
  minis.forEach((m, i) => {
    const hp = clamp(num(d.v[i * 3 + 2]), 0, 1);
    m.tx = num(d.v[i * 3]);
    m.tz = num(d.v[i * 3 + 1]);
    if (!(m.hp > 0)) {
      m.x = m.tx;
      m.z = m.tz;
    }
    m.hp = hp;
  });
}

// Sets health and lives by how many play; host, shortly after the start
export function size() {
  let n = 0;
  for (const p of X.people()) {
    n += p.bot ? 0.6 : 1;
  }
  S.max = Math.round((2600 + 1900 * Math.max(1, n)) * HARD[levelNow()]);
  if (!S.deadAt && !down.size) {
    S.lives = 3 + 2 * Math.max(1, X.people().filter((p) => !p.bot).length);
  }
}
// kept on the map, `edge` metres in
export const inX = (x, edge = 1) => r1(clamp(x, edge - G.world.bounds.x, G.world.bounds.x - edge));
// A z kept on the map (inX is the same for x)
export const inZ = (z, edge = 1) => r1(clamp(z, edge - G.world.bounds.z, G.world.bounds.z - edge));
// the every ten seconds one
export function huge() {
  const up = [...G.players.values()].filter(standing);
  if (!up.length) {
    return;
  }
  const k = BIGS[S.bigs++ % BIGS.length],
    p = pick(up);
  if (k == 'leap') {
    S.busy = G.time + 3.2;
    X.send('batk', { k, p: [r1(S.x), S.floor, r1(S.z)], q: [inX(p.p.x, 5), S.floor, inZ(p.p.z, 5)] });
  } else if (k == 'carpet') {
    // a line of rockets that sweeps right through somebody
    const a = rr(0, PI),
      v = [];
    for (let i = -5; i <= 6; i++) {
      v.push(inX(p.p.x + Math.cos(a) * i * 3.5), inZ(p.p.z + Math.sin(a) * i * 3.5));
    }
    S.busy = G.time + 2.4;
    X.send('batk', { k: 'rain', v, n: (Math.random() * 1e6) | 0, i: 1 });
  } else {
    X.send('batk', { k });
  }
}
// buildings that go one after the other
export function demolish(dt) {
  if (!S.wreck.length || (S.wreckT -= dt) > 0) {
    return;
  }
  S.wreckT = 0.16;
  G.weapons?.explode?.(A.copy(S.wreck.shift()), 4.2, 0, null, 'mechwreck');
}
// Points on a circle, for explosions
export const ringOf = (x, z, y, r, n) =>
  Array.from({ length: n }, (_, i) => V(x + Math.cos((i / n) * PI * 2) * r, y, z + Math.sin((i / n) * PI * 2) * r));
// host: a new phase changes the place. First the high spots go, later the ground burns
export function rearrange(ph) {
  if (ph == 2) {
    S.wreck.push(
      ...X.spot('high')
        .slice(0, 10)
        .map((p) => p.clone().setY(p.y + 0.5)),
    );
  } else {
    S.wreck.push(...ringOf(S.x, S.z, S.floor + 1.5, 12, 10));
    const v = [];
    for (let i = 0; i < FIRES; i++) {
      const a = (i / FIRES) * PI * 2 + Math.random(),
        r = rr(8, 18);
      v.push(inX(S.x + Math.cos(a) * r), inZ(S.z + Math.sin(a) * r));
    }
    X.send('batk', { k: 'fire', v });
  }
}
// somebody who is down wants a rocket on it
export function strike(d, from) {
  const p = P(d.a);
  if (!X.host || !S || S.deadAt || !S.max || !p || p.owner !== from || p.alive || G.time < (S.strikes.get(p.id) || 0)) {
    return;
  }
  S.strikes.set(p.id, G.time + STRIKE_EVERY - 0.2);
  const live = PARTS.map((_, i) => i).filter((i) => S.f[i] > 0 && (i != CORE || broken() >= CORE));
  if (live.length) {
    X.send('batk', { k: 'strike', a: p.id, i: pick(live) });
  }
}
