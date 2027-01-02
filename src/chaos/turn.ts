// Order and timing. The host picks the order from a seed and sends 'chaos' (warning, k 'plan' only brings the seed),
// 'chaosgo' (start) and 'chaosend'. Guests accept them only from the host.
// Careful: late joiners get the running event through snapshot/restore; state an event keeps on itself that cannot be
// worked out from its seed and age has to be added there. A map can rule events out with map.without.
import { G, C, MAIN, EXTRA, SLOTS, NUKE_AT, fromHost, num, WARN, sound, ui, topAt } from './state.ts';
import { rng, V, clamp } from '../core.ts';
import { LONG } from '../options.ts';
import { KINDS } from '../variants/list.ts';
import { EV } from '../chaos.ts';

// ---------- order and timing ----------
function shuffle(a, r) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const fits = (k) => !G.world?.map?.without?.includes(k);

export function plan(seed) {
  C.seed = seed;
  const r = rng(seed);
  const order = shuffle(
    [...shuffle(MAIN.filter(fits), r).slice(0, 3), ...shuffle(EXTRA.filter(fits), r).slice(0, 2)],
    r,
  );
  // a short match has them closer together, so the nuke still comes. A kind of match with its own length (Team match:
  // 420 s) has them spread over that, whatever its goal is
  const len = G.mode == 'match' && KINDS[G.variants?.id]?.time;
  let fit = Math.min(1, LONG[G.goal] / LONG[150] || 1),
    last = fit < 1 ? LONG[G.goal] - 30 : NUKE_AT;
  if (len) {
    fit = (len - 45) / NUKE_AT;
    last = len - 45;
  }
  C.order = order.map((k, i) => ({ k, n: EV[k].n, at: SLOTS[i] * fit }));
  C.order.push({ k: 'nuke', n: EV.nuke.n, at: last });
  // a long match has them twice
  if (!len && G.goal > 150) {
    C.order.push(...C.order.map((o) => ({ ...o, at: o.at + 300 })));
  }
  C.slot = 0;
  C.told = false;
  C.next = C.order[0];
}

export function stop() {
  const a = C.active,
    w = C.warn;
  C.active = C.warn = null;
  for (const e of [a, w]) {
    if (!e) {
      continue;
    }
    try {
      EV[e.k].end?.(e);
    } catch (err) {
      console.error('chaos end ' + e.k, err);
    }
  }
}

function advance(at) {
  while (C.slot < C.order.length && C.order[C.slot].at <= at + 0.01) {
    C.slot++;
  }
  C.next = C.order[C.slot] || null;
}

export function lastPlace() {
  const l = G.rules?.ranks() || [],
    up = l.filter((p) => p.alive);
  return (up.length ? up : l).pop()?.id ?? null;
}

export const playing = () => !['menu', 'duel', 'horror', 'zombie', 'den'].includes(G.mode) && G.phase == 'play';

export function onWarn(d, from) {
  if (!fromHost(from) || !playing()) {
    return;
  }
  // "plan" only brings the seed, so every HUD knows what is next
  if (d.k != 'plan' && !Object.hasOwn(EV, d.k)) {
    return;
  }
  if (G.mode == 'match' && G.net?.opts.wild !== false && num(d.s) != C.seed) {
    plan(num(d.s));
    advance(G.time - 1);
  }
  if (d.k == 'plan') {
    return;
  }
  stop();
  const e = EV[d.k];
  C.warn = { k: d.k, n: e.n, at: num(d.at, G.time + WARN), s: num(d.s), t: 0 };
  e.warn?.(C.warn);
  sound('siren');
  if (d.k != 'nuke') {
    ui(e.n, e.sub);
  }
}

export function onGo(d, from) {
  if (!Object.hasOwn(EV, d.k) || !fromHost(from) || !playing()) {
    return;
  }
  const keep = C.warn?.k == d.k;
  if (!keep || C.active) {
    stop();
  }
  C.warn = null;
  begin({ k: d.k, s: num(d.s), id: d.id ?? null, t: 0 });
  if (G.mode == 'match') {
    advance(G.time + 0.5);
  }
  sound('chaos');
}

function begin(a) {
  const e = EV[a.k];
  C.active = Object.assign(a, { n: e.n, end: G.time + e.dur - a.t });
  e.go?.(a);
}

export function onEnd(d, from) {
  if (fromHost(from) && C.active?.k == d.k) {
    stop();
  }
}

// host: one banana of the rain, fetched for somebody
export function grab(i, id) {
  const a = C.active;
  if (!G.isHost || a?.k != 'banana' || !a.items?.[i] || a.taken[i]) {
    return;
  }
  const b = a.items[i],
    at = V(b.x, topAt(b.x, b.z) + 1, b.z);
  a.taken[i] = true;
  if (G.mode == 'match') {
    G.rules?.addScore(id, 1, 'banana', at);
  } else {
    G.fx?.banana?.(at, 1, id);
    sound('coin');
  }
}

// practice: try any event now, with a short warning
export function start(k) {
  if (!G.isHost || !playing() || !Object.hasOwn(EV, k)) {
    return;
  }
  G.send('chaos', { k, at: G.time + 3, s: G.mode == 'match' ? C.seed : (Math.random() * 1e9) | 0 });
}

export function snapshot() {
  const a = C.active,
    w = C.warn;
  return {
    seed: C.seed,
    slot: C.slot,
    warn: w && { k: w.k, s: w.s, left: w.at - G.time },
    // paid, was, by: King Knuckle pays once, also over a host change
    active: a && { k: a.k, s: a.s, t: a.t, id: a.id, taken: a.taken?.map((x) => !!x), paid: a.paid, was: a.was, by: a.by },
  };
}

export function restore(s) {
  if (!s || typeof s !== 'object' || G.isHost) {
    return;
  }
  stop();
  if (G.mode == 'match' && G.net?.opts.wild !== false) {
    plan(num(s.seed));
    C.slot = clamp(num(s.slot) | 0, 0, C.order.length);
    C.next = C.order[C.slot] || null;
  }
  if (!playing()) {
    return;
  }
  if (s.warn && Object.hasOwn(EV, s.warn.k)) {
    C.warn = { k: s.warn.k, n: EV[s.warn.k].n, s: num(s.warn.s), at: G.time + clamp(num(s.warn.left), 0, WARN), t: 0 };
    EV[s.warn.k].warn?.(C.warn);
  }
  const a = s.active;
  if (a && Object.hasOwn(EV, a.k)) {
    const taken = Array.isArray(a.taken) ? a.taken.slice(0, 30) : undefined;
    const king = { paid: !!a.paid, was: !!a.was, by: typeof a.by === 'string' ? a.by : undefined };
    begin({ k: a.k, s: num(a.s), id: a.id ?? null, t: Math.max(0, num(a.t)), taken, late: true, ...king });
  }
}
