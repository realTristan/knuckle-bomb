// Host only: handing out karts, rescue, laps and prizes, item boxes, rocket and peel hits, the `ks` state message,
// and what guests do with it (onState, onFin).
import { X, S, P, G, GO, LAPS, car, BACK, PRIZE, LAP_PAY, num, ORD } from './state.ts';
import { gridSlot, place, order } from './race.ts';
import { fall } from './breaks.ts';

// ---------- the host ----------
// what a box hands out: the leader gets something to drop or a boost, the further back the more often a blast
function boxItem(leads, r, behind) {
  if (leads) {
    return r < 0.65 ? 'peel' : 'boost';
  }
  if (r < 0.25) {
    return 'boost';
  }
  if (r < 0.6) {
    return 'rocket';
  }
  return r < 0.65 + behind * 0.35 ? 'blast' : 'peel';
}
// The host's frame
export function lead(dt) {
  const people = X.people();
  for (const id of [...S.car.keys()]) {
    if (!P(id)) {
      for (const m of [S.car, S.prog, S.hold, S.lost, S.kart, S.boost, S.spun, S.bots]) {
        m.delete(id);
      }
    }
  }
  for (const p of people) {
    if (!S.car.has(p.id)) {
      const used = new Set(S.car.values());
      let k = 0;
      while (used.has(k)) {
        k++;
      }
      if (k > 7) {
        continue;
      }
      S.car.set(p.id, k);
      // somebody late starts where the last one is, and is not paid for the laps they did not drive
      const ahead = [...S.prog.values()].filter((n) => n >= 0),
        at = G.time < GO ? gridSlot(k).i - S.N : Math.min(...ahead, ahead.length ? LAPS * S.N - 1 : 0);
      S.prog.set(p.id, at);
      S.done.set(p.id, Math.max(0, Math.floor(at / S.N)));
      S.lost.set(p.id, 9);
    }
    const v = car(p.id),
      q = S.prog.get(p.id),
      s = S.seg[((q % S.N) + S.N) % S.N];
    // a kart that fell puts itself back (rescue). This is for one that is lost altogether
    const gone = !v || v.dead || v.p.y < s.mid.y - 14 || v.p.distanceTo(s.mid) > 30,
      out = !gone && v.driver !== p.id;
    if (!gone && !out) {
      S.lost.set(p.id, 0);
      continue;
    }
    const n = (S.lost.get(p.id) || 0) + dt;
    S.lost.set(p.id, n);
    if (n > (gone ? BACK : 0.6) && p.alive) {
      S.lost.set(p.id, 0);
      place(p.id);
    }
  }
  if (G.time < GO) {
    return;
  }
  let top = 0;
  for (const p of people) {
    const q = S.prog.get(p.id) ?? 0,
      lap = Math.floor(q / S.N);
    top = Math.max(top, lap);
    if (lap > (S.done.get(p.id) || 0) && !S.fin.includes(p.id)) {
      S.done.set(p.id, lap);
      if (lap >= LAPS) {
        X.add(p.id, PRIZE[S.fin.length] || 10);
        X.send('kfin', { a: p.id, n: S.fin.length });
      } else {
        X.add(p.id, LAP_PAY);
      }
    }
  }
  const level = Math.min(2, top);
  if (level > S.level) {
    X.send('kfall', { n: level });
  }
  // boxes
  for (let i = 0; i < S.boxes.length; i++) {
    const b = S.boxes[i];
    if (b.back > G.time) {
      continue;
    }
    for (const p of people) {
      const v = car(p.id);
      if (
        !v ||
        v.dead ||
        v.driver !== p.id ||
        S.fin.includes(p.id) ||
        S.hold.has(p.id) ||
        Math.hypot(v.p.x - b.p.x, v.p.z - b.p.z) > 2.8 ||
        Math.abs(v.p.y - b.p.y) > 4
      ) {
        continue;
      }
      const l = order(),
        behind = l.indexOf(p.id) / Math.max(1, l.length - 1),
        r = Math.random();
      // the leader gets things to defend with, the back of the field gets the big ones
      X.send('kbox', {
        i,
        a: p.id,
        k: boxItem(l[0] === p.id, r, behind),
      });
      break;
    }
  }
  // what flies and what lies about
  for (const m of S.rockets) {
    const v = car(m.b);
    if (v && !v.dead && m.p.distanceTo(v.p) < 3.2) {
      X.send('khit', { i: m.n, b: m.b, k: 'rocket' });
    }
  }
  for (const m of S.peels) {
    for (const p of people) {
      const v = car(p.id);
      if (!v || v.dead || (p.id === m.a && G.time - m.at < 1.5) || v.p.distanceTo(m.p) > 2.4) {
        continue;
      }
      X.send('khit', { i: m.n, b: p.id, k: 'peel' });
      break;
    }
  }
  if (G.online && (S.tick -= dt) <= 0) {
    S.tick = 0.5;
    const l = [...S.car.keys()].slice(0, 8),
      v = [];
    for (const id of l) {
      v.push(S.car.get(id), S.prog.get(id) ?? 0);
    }
    X.send('ks', { l, v, n: S.level });
  }
}
// Guests take over cars and progress (`ks`)
export function onState(d) {
  if (!S || X.host || !Array.isArray(d.l) || !Array.isArray(d.v)) {
    return;
  }
  S.car.clear();
  d.l.forEach((id, j) => {
    const k = d.v[j * 2],
      q = num(d.v[j * 2 + 1]);
    if (!Number.isInteger(k) || k < 0 || k > 7) {
      return;
    }
    S.car.set(id, k);
    if (Math.abs((S.prog.get(id) ?? 1e9) - q) > 4) {
      S.prog.set(id, q);
    }
    // should the host leave, laps already paid are not paid again
    S.done.set(id, Math.max(S.done.get(id) || 0, Math.floor(q / S.N)));
  });
  if (d.n > S.level) {
    fall(Math.min(2, d.n), true);
  }
}
// Somebody crossed the line for the last time
export function onFin(d) {
  if (!S || S.fin.includes(d.a) || !P(d.a)) {
    return;
  }
  if (!S.fin.length) {
    S.finAt = G.time;
  }
  S.fin.push(d.a);
  S.lastFin = G.time;
  G.fx?.confetti?.(S.seg[0].mid.clone().setY(S.seg[0].mid.y + 3), 60);
  G.fx?.explode?.(S.seg[0].mid.clone().setY(S.seg[0].mid.y + 9), 5);
  X.say(d.a === G.me ? 'You finished' : P(d.a).name + ' finished', ORD[S.fin.length - 1]);
  G.audio?.play?.('win', { own: true, vol: d.a === G.me ? 1 : 0.45 });
}
