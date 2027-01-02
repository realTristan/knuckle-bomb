// Discs that crumble, grow back and break under shots. Host says which break (`lbreak`).
import { G, rr } from '../../core.ts';
import { tower, A, X, BACK, S, B } from './state.ts';
import { where, blowUp, standing } from './tower.ts';

// everything moves, takes along who stands on it, and goes off when the lava gets it
export function discs(dt, h) {
  for (const d of tower.discs) {
    const q = where(d, G.time, A),
      dx = q.x - d.x,
      dy = q.y - d.y,
      dz = q.z - d.z,
      gone = d.sunk || !!d.until;
    if (!gone) {
      for (const p of G.players.values()) {
        if (
          !p.alive ||
          !p.ground ||
          !G.mine(p) ||
          Math.abs(p.p.y - d.y) > 0.3 ||
          Math.hypot(p.p.x - d.x, p.p.z - d.z) > d.r + 0.35
        ) {
          continue;
        }
        p.p.x += dx;
        p.p.y += dy;
        p.p.z += dz;
      }
    }
    d.x = q.x;
    d.y = q.y;
    d.z = q.z;
    d.post.x = q.x;
    d.post.z = q.z;
    d.post.h = q.y;
    d.post.y = q.y - 0.55;
    d.pad?.p.copy(q);
    d.mesh.position.copy(q);
    if (d.sunk) {
      continue;
    }
    if (h > d.y + 0.15 && d.r < 4) {
      d.sunk = true;
      d.fuse = 0;
      // a late joiner does not get the whole tower at once
      if (!d.until && h - d.y < 1.5) {
        blowUp(d);
      } else {
        standing(d, false);
        d.mesh.visible = false;
      }
      continue;
    }
    if (d.until) {
      if (G.time >= d.until) {
        d.until = 0;
        d.hp = 2;
        standing(d, true);
        d.mesh.visible = true;
        d.mesh.scale.setScalar(0.05);
      }
    } else if (d.fuse) {
      // shaking: get off
      d.mesh.position.x += rr(-0.1, 0.1);
      d.mesh.position.z += rr(-0.1, 0.1);
      if (G.time >= d.fuse) {
        d.until = d.back;
        blowUp(d);
      }
    }
    if (d.mesh.scale.x < 1) {
      d.mesh.scale.setScalar(Math.min(1, d.mesh.scale.x + dt * 4));
    }
  }
}

// ---------- the host breaks them ----------
function wear(d, n) {
  if (d.until || d.sunk || d.fuse || (d.hp -= n) > 0) {
    return;
  }
  X.send('lbreak', { i: d.i, n: Math.round((G.time + BACK) * 10) });
}
const live = () => X && tower && X.host && G.phase == 'play' && S.phase == 'climb';
// Explosions wear discs, host only
export function onBoom(d) {
  if (!live() || !Array.isArray(d.p) || !(d.r > 0) || d.w == 'suck') {
    return;
  }
  A.fromArray(d.p);
  for (const q of tower.discs) {
    const flat = Math.max(0, Math.hypot(A.x - q.x, A.z - q.z) - q.r);
    if (Math.hypot(flat, A.y - q.y + 0.25) < Math.min(d.r, 8) * 0.65) {
      wear(q, 1);
    }
  }
}
// So do direct shots
export function onShot(d) {
  if (!live() || !Array.isArray(d.o) || !Array.isArray(d.d) || typeof d.x === 'string') {
    return;
  }
  const D = G.weapons?.defs?.[d.w];
  if (!D || (!D.melee && D.speed != Infinity)) {
    return;
  }
  A.fromArray(d.o);
  B.fromArray(d.d).normalize();
  const reach = D.melee ? 5 : Math.min(D.range || 40, 90);
  let best = null,
    near = reach;
  for (const q of tower.discs) {
    if (q.until || q.sunk || Math.abs(B.y) < 1e-4) {
      continue;
    }
    const t = (q.y - 0.25 - A.y) / B.y;
    if (t > 0 && t < near && Math.hypot(A.x + B.x * t - q.x, A.z + B.z * t - q.z) < q.r) {
      near = t;
      best = q;
    }
  }
  if (best) {
    wear(best, 0.15);
  }
}
