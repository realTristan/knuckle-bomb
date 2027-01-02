// The players: going down, lives, being lifted, who comes back, the end of the match, bots, and what late joiners get.
// Careful: restore() must set everything the host would need if this page became the host.
import { MOST } from '../list.ts';
import { V, clamp } from '../../core.ts';
import {
  S,
  P,
  G,
  C,
  down,
  play,
  X,
  FINALE,
  PAY_WIN,
  botGo,
  atks,
  minis,
  num,
  PARTS,
  phase,
  parts,
  MINIS,
} from './state.ts';
import { pos, setFires } from './attacks.ts';
import { r1 } from './brain.ts';

// ---------- going down and coming back ----------
export function onDie(d) {
  const p = S && P(d.id);
  if (!p || !pos(d.p)) {
    return;
  }
  // bots spend no lives, or a person is out through no fault of their own
  const out = S.lives <= 0;
  if (!out && !p.bot) {
    S.lives--;
  }
  const y = G.world.ground(d.p[0], d.p[2], d.p[1] + 0.5);
  if (p.id !== G.me && !p.bot && G.self()?.alive) {
    G.ui?.toast?.('Stand in the ring to lift ' + p.name, C.cyan);
  }
  down.set(p.id, { x: d.p[0], y: y > d.p[1] - 4 ? y : d.p[1], z: d.p[2], at: G.time, up: false, out, lift: 0 });
}
// somebody stood by long enough
export function onUp(d) {
  const p = S && P(d.a),
    q = p && down.get(p.id);
  if (!q || q.up || p.alive) {
    return;
  }
  q.up = true;
  if (!q.out && !p.bot) {
    S.lives++;
  }
  play('power', V(q.x, q.y, q.z));
  X.put(p, V(q.x, q.y + 0.05, q.z), p.yaw);
}
// on the ground but coming back by myself
export const soon = (p) => !!down.get(p.id) && (!down.get(p.id).out || down.get(p.id).up);
// A downed player's fire button calls strikes, so nothing else uses it
export const fireTaken = (p) => !!p && !p.alive && down.has(p.id);
// The line in the death box
export const deadText = (p) => (down.get(p.id)?.out && !down.get(p.id).up ? 'A friend can get you up' : '');
// Lifted players rise where they lay, out ones stay down
export function respawn(p) {
  const q = down.get(p.id);
  if (q?.up) {
    return { p: V(q.x, q.y + 0.05, q.z), yaw: p.yaw };
  }
  if (q?.out) {
    return false;
  }
}

// ---------- the end ----------
export function over(late) {
  if (!S) {
    return late ? { win: [] } : null;
  }
  if (S.deadAt) {
    if (!late && G.time - S.deadAt < FINALE + 2.5) {
      return null;
    }
    const win = X.people().map((p) => p.id);
    if (!S.paid) {
      S.paid = true;
      for (const id of win) {
        X.add(id, PAY_WIN);
      }
    }
    return { win };
  }
  if (late) {
    return { win: [] };
  }
  const all = X.people();
  if (G.time - S.began < 8 || !all.length || all.some((p) => p.alive || !down.get(p.id)?.out || down.get(p.id).up)) {
    return null;
  }
  return { win: [] };
}

// ---------- bots ----------
export function bot(b) {
  if (!S || S.deadAt) {
    return null;
  }
  let foe = null,
    near = 1e9;
  for (const q of G.extra) {
    if (!q.alive || q.dud) {
      continue;
    }
    const l = Math.hypot(q.p.x - b.p.x, q.p.z - b.p.z) - (q.ghost ? 0 : 12);
    if (l < near) {
      near = l;
      foe = q;
    }
  }
  let friend = null;
  for (const [id, d] of down) {
    if (!d.up && id !== b.id && Math.hypot(d.x - b.p.x, d.z - b.p.z) < 18 && P(id) && !P(id).alive) {
      friend = d;
      break;
    }
  }
  const bad = danger(b.p),
    w = G.world.bounds;
  if (bad) {
    const dx = b.p.x - bad.x,
      dz = b.p.z - bad.z,
      d = Math.hypot(dx, dz) || 1;
    botGo.set(
      clamp(b.p.x + (dx / d) * 7, -w.x + 2, w.x - 2),
      0,
      clamp(b.p.z + (d > 0.1 ? dz / d : 1) * 7, -w.z + 2, w.z - 2),
    );
    botGo.y = G.world.ground(botGo.x, botGo.z, b.p.y + 1);
  } else if (friend) {
    botGo.set(friend.x, friend.y, friend.z);
  } else {
    // round it, not under it, and not all the same way
    const n = b.id.charCodeAt(b.id.length - 1),
      a = Math.atan2(b.p.x - S.x, b.p.z - S.z) + (n % 2 ? 0.35 : -0.35),
      r = 10 + (n % 4) * 3;
    botGo.set(clamp(S.x + Math.sin(a) * r, -w.x + 2, w.x - 2), 0, clamp(S.z + Math.cos(a) * r, -w.z + 2, w.z - 2));
    botGo.y = G.world.ground(botGo.x, botGo.z, b.p.y + 1);
  }
  return { go: botGo.clone(), at: foe, fire: !!foe, run: !!bad };
}
// a warning on the floor near this place, the middle of it
function danger(p) {
  const near = (q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
  for (const a of atks) {
    if (a.k == 'leap' && near(a.q, 9)) {
      return a.q;
    }
    if (a.k == 'shot' && near(a.q, 3)) {
      return a.q;
    }
    if (a.k == 'rain') {
      const m = a.marks.find((q) => !q.hit && near(q, 3.2));
      if (m) {
        return m;
      }
    }
  }
  return S.fires.find((f) => near(f, 3.5)) || null;
}

// ---------- late joiners ----------
export function snapshot() {
  if (!S) {
    return null;
  }
  return {
    x: r1(S.x),
    z: r1(S.z),
    yaw: +S.yaw.toFixed(2),
    f: S.f.map((f) => +f.toFixed(3)),
    max: S.max,
    lives: S.lives,
    dead: S.deadAt ? 1 : 0,
    down: [...down].map(([id, d]) => [id, r1(d.x), r1(d.y), r1(d.z), d.out ? 1 : 0]),
    minis: minis.map((m) => [r1(m.x), r1(m.z), +m.hp.toFixed(2)]),
    fires: S.fires.flatMap((f) => [r1(f.x), r1(f.z)]),
  };
}
// A late joiner or new host takes over the fight as it is
export function restore(s) {
  if (!S || !s || typeof s !== 'object' || !Array.isArray(s.f)) {
    return;
  }
  S.x = S.tx = clamp(num(s.x), -60, 60);
  S.z = S.tz = clamp(num(s.z), -60, 60);
  S.yaw = S.tyaw = num(s.yaw);
  S.f = PARTS.map((_, i) => clamp(num(s.f[i], 1), 0, 1));
  S.max = clamp(num(s.max), 0, 1e6);
  S.lives = clamp(num(s.lives) | 0, 0, 99);
  S.phase = phase();
  S.began = G.time - 8;
  S.cd = 12;
  S.big = 18;
  S.sized = true;
  if (s.dead) {
    S.deadAt = G.time;
  }
  if (Array.isArray(s.fires)) {
    setFires(s.fires);
  }
  // what is gone already does not blow off again for me
  parts.forEach((q, i) => {
    if (!(S.f[i] > 0)) {
      q.off = 8;
      q.o.visible = false;
    }
  });
  down.clear();
  for (const e of Array.isArray(s.down) ? s.down.slice(0, MOST) : []) {
    if (Array.isArray(e) && P(e[0])) {
      down.set(e[0], { x: num(e[1]), y: num(e[2]), z: num(e[3]), at: G.time, up: false, out: !!e[4], lift: 0 });
    }
  }
  (Array.isArray(s.minis) ? s.minis : []).slice(0, MINIS).forEach((e, i) => {
    const m = minis[i];
    m.x = m.tx = num(e?.[0]);
    m.z = m.tz = num(e?.[1]);
    m.hp = clamp(num(e?.[2]), 0, 1);
  });
}
