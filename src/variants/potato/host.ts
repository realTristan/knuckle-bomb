// fuse(), give(), run(): host only, lighting, passing and blowing up. The rest (boom, shove, shrink, alarm, standing, win)
// runs on every page when told.
import { PAL, clamp } from '../../core.ts';
import {
  G,
  X,
  out,
  S,
  SLAP,
  TOUCH,
  live,
  inside,
  P,
  SURVIVE,
  B,
  A,
  BLAST,
  SHOVED,
  panic,
  setPanic,
  hot,
  wins,
  name,
  WIN,
} from './state.ts';

// ---------- host ----------
// short, shorter with fewer left, and never quite the same
const fuse = (n) => Math.min(12, 5 + n * 0.7) + Math.random() * 2;
function give(id, n, len, at = G.time + len) {
  // the last bomb of the match blows just before the time is up
  const left = G.endsAt - G.time - 1;
  if (left - len < 8) {
    len = Math.max(3, left);
    at = G.time + len;
  }
  X.send('pbomb', { a: id, i: n, v: [+at.toFixed(2), +len.toFixed(2)] });
}
const random = (l) => l[(Math.random() * l.length) | 0];
// Whether the holder can pass to somebody now
export function may(q, h) {
  return (
    q &&
    q !== h &&
    q.alive &&
    !q.dummy &&
    !out.has(q.id) &&
    !(q.id == S.back && G.time < S.backT) &&
    G.time - S.passT > 0.3
  );
}
// running into somebody is enough, pulling the trigger reaches a bit further
function slap(h) {
  if (!h.alive) {
    return;
  }
  const reach = h.firing ? SLAP : TOUCH;
  for (const q of G.players.values()) {
    if (!may(q, h)) {
      continue;
    }
    const x = q.p.x - h.p.x,
      z = q.p.z - h.p.z,
      l = Math.hypot(x, z);
    if (
      l > reach ||
      Math.abs(q.p.y - h.p.y) > 2.6 ||
      (l > TOUCH && (x * -Math.sin(h.yaw) + z * -Math.cos(h.yaw)) / l < 0.3)
    ) {
      continue;
    }
    return X.send('ppass', { a: h.id, b: q.id });
  }
}
// The host's frame
export function run() {
  if (!live()) {
    if (G.time < S.next || G.endsAt - G.time < 4) {
      return;
    }
    const l = inside();
    // between two bombs of one round, or a new round with everybody
    if (S.phase == 'gap' && l.length > 1) {
      return give(random(l).id, S.round, fuse(l.length));
    }
    const all = X.people();
    if (all.length > 1) {
      give(random(all).id, S.round + 1, fuse(all.length));
    }
    return;
  }
  const h = P(S.holder),
    l = inside();
  if (l.length < 2) {
    return end(l);
  }
  if (!h || out.has(h.id)) {
    return give(random(l).id, S.round, S.len, Math.max(S.at, G.time + 5));
  }
  if (G.time >= S.at) {
    X.send('pout', { a: h.id, i: (Math.random() * 1e6) | 0 });
    const rest = l.filter((p) => p !== h);
    for (const p of rest) {
      X.add(p.id, SURVIVE, p.p, 'potato');
    }
    if (rest.length < 2) {
      end(rest);
    }
    return;
  }
  slap(h);
}
// throws somebody I run away from a place
export function shove(p, from, power) {
  if (!G.mine(p) || !p.alive) {
    return;
  }
  B.set(p.p.x - from.x, 0, p.p.z - from.z);
  B.setLength(power).setY(power * 0.8);
  if (p.id == G.me) {
    G.player?.knock?.(B.clone());
  } else {
    p.v.copy(B);
    p.ground = false;
  }
}
// The bang on every page
export function boom(p, seed) {
  A.copy(p.p).y += 1.5;
  G.fx?.explode?.(A, BLAST);
  for (let i = 0; i < 4; i++) {
    G.fx?.explode?.(B.set(A.x + Math.sin(i * 1.6) * 3.4, A.y + (i % 2) * 2, A.z + Math.cos(i * 1.6) * 3.4), 3, {
      quiet: true,
    });
  }
  G.fx?.ring?.(A, 12, 0.5, PAL.orange, 0);
  G.fx?.confetti?.(A, 80);
  G.fx?.pop?.('Boom', A, 64, PAL.orange, true);
  const near = clamp(1 - G.cam.position.distanceTo(A) / 45, 0, 1);
  G.fx?.shake?.(0.3 + near * 0.7);
  if (near > 0.5) {
    G.fx?.flash?.('#ffd27a', near * 0.5);
  }
  G.audio?.play?.('bigboom', { p: A });
  G.world?.blast?.(A, 3.5, seed);
  for (const q of G.players.values()) {
    if (q !== p && q.p.distanceTo(p.p) < 10) {
      shove(q, p.p, SHOVED * 1.6);
    }
  }
}
// those who are out stay tiny, on every page
export function shrink() {
  for (const p of G.players.values()) {
    if (out.has(p.id) && p.alive) {
      p.st.shrink = G.time + 0.5;
    }
  }
}
// The ones who were out get their size back
export function grow() {
  for (const i of out) {
    delete P(i)?.st.shrink;
  }
  out.clear();
}
// red round the edge of my own screen while it is mine
export function alarm() {
  if (!panic) {
    setPanic(document.createElement('div'));
    panic.className = 'mo-po-panic';
    panic.hidden = true;
    document.getElementById('hud')?.prepend(panic);
  }
  const mine = G.phase == 'play' && live() && S.holder == G.me && !!G.self()?.alive;
  if (panic.hidden == mine) {
    panic.hidden = !mine;
  }
  const cls = hot() ? 'mo-po-panic hot' : 'mo-po-panic';
  if (panic.className != cls) {
    panic.className = cls;
  }
}
// rounds won, mine and the best of the others: what decides the match
export function standing() {
  let best = 0;
  for (const [id, n] of wins) {
    if (id != G.me && P(id)) {
      best = Math.max(best, n);
    }
  }
  const mine = wins.get(G.me) || 0;
  return mine || best ? 'Wins: you ' + mine + ', best ' + best : '';
}
// The fireworks for a round won
export function win(p) {
  A.copy(p.p).y += 3;
  G.fx?.confetti?.(A, 120);
  for (let i = 0; i < 5; i++) {
    G.fx?.explode?.(B.set(p.p.x + Math.sin(i * 1.25) * 5, p.p.y + 5 + (i % 3), p.p.z + Math.cos(i * 1.25) * 5), 2, {
      quiet: i > 1,
    });
  }
  X.say(name(p) + (p.id == G.me ? ' win the round' : ' wins the round'), standing());
  X.sound('crown');
}
function end(l) {
  const w = l[0];
  if (w) {
    X.add(w.id, WIN, w.p, 'potato');
  }
  X.send('pwin', w ? { a: w.id, i: (wins.get(w.id) || 0) + 1 } : {});
}
