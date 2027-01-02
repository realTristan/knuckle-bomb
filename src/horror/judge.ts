// Horror: what only the host watches, every frame of a hunt: is the round over, who got out, who coughs, who picks
// something up, does the monster step on a peel. It changes nothing itself, it only sends.
// Careful: it runs again before its own message has arrived on a slow line, so what it sends must be safe to get twice.
import { P, D, runners, G, HUNT, flat, STAY, BAG, NEAR } from './state.ts';

// ---------- the host watches ----------
export function judge() {
  const m = P(D.monster),
    l = runners(),
    t = G.time;
  if (!m) {
    return G.send('hend', { n: D.n, win: 'left' });
  }
  if (D.phase != 'hunt') {
    return;
  }
  if (!l.length) {
    // caught them all, unless somebody got out before: or they all just left
    const caught = Object.keys(D.free).length ? 'monster' : 'left';
    return G.send('hend', { n: D.n, win: Object.keys(D.out).length ? 'runners' : caught });
  }
  if (t >= D.at + HUNT) {
    return G.send('hend', { n: D.n, win: 'runners' });
  }
  const e = D.open && D.exit?.p;
  if (e) {
    for (const p of l) {
      if (p.alive && D.in[p.id] == null && flat(e, p.p) < 1.6 && Math.abs(e.y - p.p.y) < 2.5) {
        G.send('hdo', { k: 'out', id: p.id });
      }
    }
  }
  for (const p of l) {
    if (D.in[p.id] != null && t > (D.since[p.id] || 0) + STAY) {
      G.send('hdo', { k: 'cough', id: p.id, i: D.in[p.id] });
    }
  }
  for (const p of l) {
    D.items.forEach((q, i) => {
      const free = q.k == 'gun' ? !D.gun[p.id] : (D.bag[p.id]?.[q.k] ?? BAG) < BAG;
      if (t > q.back && p.alive && free && flat(q.p, p.p) < NEAR && Math.abs(q.p.y - p.p.y) < 2.2) {
        G.send('hitem', { n: D.n, i, id: p.id });
      }
    });
  }
  if (m.stun <= 0) {
    for (const q of D.peels) {
      if (t - q.t > 0.5 && flat(q.p, m.p) < 1.1 && Math.abs(q.p.y - m.p.y) < 0.9) {
        return G.send('hdo', { k: 'slip', id: m.id });
      }
    }
  }
}
