// What the match asks: where to come back, the end, bots and late joiners.
import { clamp, arr, V } from '../../core.ts';
import { S, X, G, PARTY, WAIT, PRIZE, P, num, LAPS, ITEMS, GO, BOXBACK } from './state.ts';
import { back, order } from './race.ts';
import { fall } from './breaks.ts';

// ---------- the rules ----------
export function respawn(p) {
  if (!S) {
    return undefined;
  }
  const q = S.car.has(p.id) ? back(p.id) : { p: S.seg[S.N - 3].mid.clone(), yaw: S.seg[S.N - 3].yaw };
  q.p.y += 0.2;
  return { p: q.p, yaw: q.yaw };
}
// host: the first one home, once the others had a moment
export function end(late) {
  if (!S) {
    return late ? { win: [] } : null;
  }
  const racers = X.people(),
    all = racers.length && racers.every((p) => S.fin.includes(p.id));
  if (!late && !(S.fin.length && ((all && G.time - S.lastFin > PARTY) || G.time - S.finAt > WAIT))) {
    return null;
  }
  const l = order();
  if (!S.paid) {
    S.paid = true;
    l.forEach((id, i) => {
      if (!S.fin.includes(id)) {
        X.add(id, Math.ceil((PRIZE[i] || 10) / 2));
      }
    });
  }
  return { win: l.slice(0, 1) };
}
// Where a bot drives: a few pieces ahead
export function bot(p) {
  if (!S) {
    return null;
  }
  const q = S.prog.get(p.id) ?? 0,
    s = S.seg[(((q + 4) % S.N) + S.N) % S.N];
  return { go: s.mid.clone(), at: null, fire: false, run: true };
}

// ---------- late joiners ----------
export function snapshot() {
  if (!S) {
    return null;
  }
  return {
    car: [...S.car].slice(0, 8).map(([id, k]) => [id, k, S.prog.get(id) ?? 0, S.hold.get(id) ?? '']),
    fin: S.fin.slice(0, 8),
    finAt: +S.finAt.toFixed(1),
    level: S.level,
    // what lies and flies, and the boxes that are still away (seconds left)
    peels: S.peels.slice(-16).map((m) => [m.n, m.a, arr(m.p), +m.at.toFixed(1)]),
    rockets: S.rockets.slice(-8).map((m) => [m.n, m.a, m.b, arr(m.p), m.at, +m.t.toFixed(1), arr(m.d)]),
    boxes: S.boxes.map((b) => +Math.max(0, b.back - G.time).toFixed(1)),
  };
}
const spot = (a) => Array.isArray(a) && a.length == 3 && a.every(Number.isFinite);
function things(s) {
  S.peels = (Array.isArray(s.peels) ? s.peels : [])
    .filter((m) => Array.isArray(m) && spot(m[2]))
    .slice(-16)
    .map(([n, a, p, at]) => ({ n: num(n), a, p: V().fromArray(p), at: num(at) }));
  S.rockets = (Array.isArray(s.rockets) ? s.rockets : [])
    .filter((m) => Array.isArray(m) && spot(m[3]) && spot(m[6]))
    .slice(-8)
    .map(([n, a, b, p, at, t, d]) => ({
      n: num(n),
      a,
      b,
      p: V().fromArray(p),
      at: num(at) | 0,
      t: num(t),
      d: V().fromArray(d),
    }));
  S.shot = Math.max(S.shot, 0, ...S.peels.map((m) => m.n), ...S.rockets.map((m) => m.n));
  S.boxes.forEach((b, i) => {
    b.back = G.time + clamp(num(s.boxes?.[i]), 0, BOXBACK);
  });
}
// A late joiner takes over cars, progress and holes
export function restore(s) {
  if (!S || !s || typeof s !== 'object' || !Array.isArray(s.car)) {
    return;
  }
  S.car.clear();
  S.prog.clear();
  S.hold.clear();
  S.kart.clear();
  for (const e of s.car.slice(0, 8)) {
    if (!Array.isArray(e) || !P(e[0]) || !Number.isInteger(e[1]) || e[1] < 0 || e[1] > 7) {
      continue;
    }
    S.car.set(e[0], e[1]);
    S.prog.set(e[0], clamp(num(e[2]) | 0, -S.N, LAPS * S.N));
    if (ITEMS.includes(e[3])) {
      S.hold.set(e[0], e[3]);
    }
  }
  S.fin = (Array.isArray(s.fin) ? s.fin : []).filter(P).slice(0, 8);
  S.finAt = num(s.finAt);
  S.done = new Map([...S.prog].map(([id, q]) => [id, Math.floor(q / S.N)]));
  fall(clamp(num(s.level) | 0, 0, 2), true);
  S.went = G.time > GO;
  things(s);
}
