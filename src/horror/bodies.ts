// Horror: every frame, for every player: what they are (monster, runner, ghost) and what follows from it for the body: how
// big, how fast, how tough, alive or not, hidden or not. Runs on every screen. Called by horror.ts update.
// Careful: player fields set here (thin, tall, loom, pace, tank, sneak) must be set back to 1 / false when the role ends.
import { D, RAGE, SNEAK, G, P, beast, people, role, dress, runners, SAW, flat } from './state.ts';
import * as monsters from './monsters.ts';
import { settle } from './places.ts';
import { hit } from './cuts.ts';

// ---------- every frame ----------
// the bins and wardrobes of the mode are no voxels: nobody walks through them
function solid(p, h) {
  const x = p.p.x - h.p.x,
    z = p.p.z - h.p.z,
    d = Math.hypot(x, z),
    r = h.k == 'bin' ? 1.05 : 1.2;
  if (d >= r || d < 0.01 || Math.abs(p.p.y - h.p.y) > 2) {
    return;
  }
  p.p.x = h.p.x + (x / d) * r;
  p.p.z = h.p.z + (z / d) * r;
}
// hurt: slower for a moment. The Stalker is slow while watched. Faster in the last half minute
function monsterPace(M, t) {
  const watched = D.kind == 'stalk' && D.watched ? 0.55 : M.pace;
  return (D.sore > t ? 1 : watched) * (D.panic ? RAGE : 1);
}
// slowed by a trap beats the burst after a cut beats sneaking
function runnerPace(p, t) {
  if ((D.slow[p.id] || 0) > t) {
    return 0.45;
  }
  if ((D.burst[p.id] || 0) > t) {
    return 1.38;
  }
  return p.sneak ? SNEAK : 1;
}
// Every frame: apply each player's role to the body.
export function roles(dt) {
  const t = G.time,
    m = P(D.monster),
    M = beast();
  D.close = 99;
  // the Stalker is slow while somebody looks at it. Asked a few times a second
  if (D.kind == 'stalk' && m && D.phase == 'hunt' && t > D.look) {
    D.look = t + 0.15;
    D.watched = monsters.watched(D, m);
  }
  for (const p of people()) {
    const r = D.phase == 'wait' ? 'runner' : role(p.id);
    dress(p);
    p.thin = p.tall = 1;
    if (r == 'ghost') {
      p.alive = false;
      delete D.hid[p.id];
      delete D.in[p.id];
      continue;
    }
    if (r == 'monster' && D.win == 'slain') {
      p.alive = false;
      continue;
    }
    if (!p.alive && D.phase != 'wait') {
      if (G.mine(p)) {
        settle(p);
      } else {
        p.alive = true;
      }
    }
    const it = r == 'monster' && D.phase != 'wait';
    p.loom = it ? 1.32 : 1; // how big it is drawn. The body stays the same, so it fits where others fit
    if (it) {
      p.thin = M.thin;
      p.tall = M.tall;
    }
    p.pace = it ? monsterPace(M, t) : runnerPace(p, t);
    p.tank = it ? 1 : 0.5;
    if (it) {
      // whoever is in the way of a lunge gets the saw
      if (D.dash > t && G.mine(p)) {
        for (const q of runners()) {
          if (q.p.distanceTo(p.p) < 2.5) {
            hit(q, 1, { w: SAW, by: p.id });
          }
        }
      }
      continue;
    }
    if (m && p.id === G.me) {
      D.close = m.p.distanceTo(p.p);
    }
    if (D.in[p.id] != null) {
      D.hid[p.id] = true;
      p.v.set(0, 0, 0);
      continue;
    }
    if (G.mine(p)) {
      for (const h of D.hides) {
        if (h.own) {
          solid(p, h);
        }
      }
    }
    // somebody who does not move in a bush is not there
    const in_ = (G.world.map?.hides || []).some((h) => flat(h.p, p.p) < h.r && Math.abs(h.p.y - p.p.y) < 2);
    D.still[p.id] = in_ && Math.hypot(p.v.x, p.v.y, p.v.z) < 1.6 ? (D.still[p.id] || 0) + dt : 0;
    if (D.still[p.id] > 0.5) {
      D.hid[p.id] = true;
    } else {
      delete D.hid[p.id];
    }
  }
}
