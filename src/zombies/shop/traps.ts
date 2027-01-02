// The traps that were bought: built from the list in the books on every page (syncTraps), run every frame. Only the host
// hurts and burns; the movement, sounds and the decoy's clock are the same everywhere. lure() draws zombies to a decoy.
// Careful: shapes of sculpted things are shared, drop() must not dispose them.
import * as THREE from 'three';
import { rr, V } from '../../core.ts';
import { Batch, thing, mats } from '../../world/build.ts';
import { KINDS } from '../kinds.ts';
import { gone } from '../moves.ts';
import { A, B, FUSE, G, LURE, TURBO, W, api, st } from './state.ts';
import { group } from '../shop.ts';

export const built = new Map();
// ---------- traps ----------
// sculpted in tools/things/shop.js
export function makeTrap(k, level = 0) {
  const o = new THREE.Group(),
    b = new Batch(),
    parts = [];
  const add = (name, x = 0, y = 0, z = 0, to: THREE.Object3D = o) => {
    const m = name ? thing('shop_' + name) : new THREE.Group();
    m.position.set(x, y, z);
    to.add(m);
    parts.push(m);
    return m;
  };
  if (k == 0) {
    b.thing('shop_spikes_bed', 0, 0, 0);
    add('spikes');
  } else if (k == 1) {
    b.thing('shop_saws_bed', 0, 0, 0);
    for (const [x, z] of [
      [-0.9, -1.2],
      [0.9, 0],
      [-0.6, 1.2],
    ]) {
      add('saw', x, 0.24, z);
    }
  } else if (k == 2) {
    for (const s of [-1, 1]) {
      b.thing('shop_burner', s * 2.7, 0, 0, (-s * Math.PI) / 2);
    }
    b.thing('shop_arch', 0, 0, 0).thing('shop_grill', 0, 0, 0);
  } else if (k == 4) {
    // it dances as a whole, and its arms on their own
    b.thing('shop_stage', 0, 0, 0);
    const m = add('', 0, 0.26);
    m.add(thing('shop_decoy'));
    for (const s of [1, -1]) {
      add('decoy_arm', s * 0.36, 1.8, 0.05, m).rotation.y = s < 0 ? Math.PI : 0;
    }
    swing(parts, Math.PI / 2);
  } else {
    b.thing('shop_turret_legs', 0, 0, 0);
    const h = add('turret', 0, 1.22);
    // turbo: more barrels and pipes, then a golden crest and fire
    for (let i = 1; i <= level; i++) {
      h.add(thing('shop_turbo' + i));
    }
  }
  o.add(b.mesh(mats.decor, true));
  o.userData = { parts, level, t: 0, shot: 0, hit: 0, snd: 0, lure: null };
  return o;
}
// one arm up, one down, and the other way round
const swing = (parts, s) =>
  parts.slice(1).forEach((a, i) => {
    a.rotation.z = -1.05 + Math.sin(s + i * Math.PI) * 1.05;
  });
/** Removes a trap model. */
export function drop(o) {
  o.removeFromParent();
  // the shapes of things are shared
  o.traverse((c) => {
    if (!c.geometry?.userData.thing) {
      c.geometry?.dispose();
    }
  });
}
// what stands on this screen follows from the list
export function syncTraps() {
  for (const [t, o] of built) {
    if (!st.S.traps.includes(t)) {
      drop(o);
      built.delete(t);
    }
  }
  for (const t of st.S.traps) {
    const q = st.slots[t.s],
      level = t.k == 3 ? st.S.team[TURBO] : 0,
      old = built.get(t);
    if (old && old.userData.level != level) {
      drop(old);
      built.delete(t);
    }
    if (built.has(t) || !q) {
      continue;
    }
    const o = makeTrap(t.k, level);
    o.position.copy(q);
    o.rotation.y = q.yaw + Math.PI;
    group.add(o);
    built.set(t, o);
  }
}
function harm(z, dmg, t) {
  const wave = api.D().wave;
  api.hit(z, dmg * (1 + 0.06 * wave) * (KINDS[z.k].boss ? 0.4 : 1), { by: t.by, w: null });
}
// per kind of trap (0 spikes, 1 saws, 2 flames): harm per bite, seconds between bites, between sounds, and the sound
const TRAP_HARM = [28, 16, 10];
const TRAP_EVERY = [0.6, 0.25, 0.4];
const TRAP_SOUND_EVERY = [0.6, 0.25, 0.5];
const TRAP_SOUND = ['zombie_tin', 'buzzsaw_wall', 'flame'];
// is a zombie of half width r outside a trap of kind k; x and y are in the trap's own space
function missedBy(k, x, y, r) {
  if (k == 0) {
    return Math.hypot(x, y) > 1.9 + r;
  }
  if (k == 1) {
    return Math.hypot(x, y) > 2.2 + r;
  }
  return Math.abs(x) > 2.8 || Math.abs(y) > 0.9 + r;
}
/** Every frame: traps move, hurt (host) and sound. */
export function runTraps(dt, raw) {
  for (const [t, o] of built) {
    const u = o.userData,
      q = o.position,
      on = dt > 0;
    u.t += on ? dt : 0;
    u.hit -= on ? dt : 0;
    if (t.k == 3) {
      turret(t, o, dt);
      continue;
    }
    if (t.k == 4) {
      decoy(t, o, dt);
      continue;
    }
    const c = Math.cos(o.rotation.y),
      s = Math.sin(o.rotation.y),
      zap = on && api.rules() && u.hit <= 0;
    let any = false;
    if (on) {
      for (const z of api.list) {
        if (!z.alive || gone(z) || Math.abs(z.p.y - q.y) > 1.6) {
          continue;
        }
        const dx = z.p.x - q.x,
          dz = z.p.z - q.z,
          x = dx * c - dz * s,
          y = dx * s + dz * c,
          r = z.r * z.scale * 0.5;
        if (missedBy(t.k, x, y, r)) {
          continue;
        }
        any = true;
        if (!zap) {
          continue;
        }
        harm(z, TRAP_HARM[t.k], t);
        if (t.k == 2) {
          api.status(z, 'burn', 2.5, G.players.get(t.by));
        }
      }
    }
    if (zap) {
      u.hit = TRAP_EVERY[t.k];
    }
    // every page hears it bite and sees what it does to them
    if (any && (u.snd -= dt) <= 0) {
      u.snd = TRAP_SOUND_EVERY[t.k];
      G.audio?.play?.(TRAP_SOUND[t.k], {
        p: q,
        vol: 0.5,
        pitch: t.k == 0 ? 0.7 : 1,
      });
      if (t.k != 2) {
        for (let i = 0; i < 4; i++) {
          G.fx?.spark?.({
            p: A.set(q.x + rr(-1.4, 1.4), q.y + 0.5, q.z + rr(-1.4, 1.4)),
            v: B.set(rr(-6, 6), rr(3, 9), rr(-6, 6)),
            c: '#fff3a0',
            s: rr(0.4, 0.8),
            life: 0.2,
            g: 18,
          });
        }
      }
    }
    if (t.k == 0) {
      u.parts[0].position.y += ((any ? 0.06 : -0.5) - u.parts[0].position.y) * Math.min(1, raw * (any ? 22 : 5));
    } else if (t.k == 1) {
      for (const p of u.parts) {
        p.rotation.y += raw * (any ? 22 : 5);
      }
    } else if (on && Math.random() < dt * 40) {
      const k = rr(-2.5, 2.5);
      G.fx?.puff?.({
        p: A.set(q.x + c * k, q.y + rr(0.2, 0.8), q.z - s * k),
        v: B.set(rr(-0.4, 0.4), rr(2, 4.5), rr(-0.4, 0.4)),
        s: rr(0.25, 0.6),
        life: rr(0.25, 0.5),
        heat: 1.4,
        grow: 0.1,
      });
    }
  }
}
function turret(t, o, dt) {
  const u = o.userData,
    head = u.parts[0],
    q = o.position;
  let best = null,
    top = 15 + u.level * 4;
  for (const z of api.list) {
    if (!z.alive || gone(z) || z.act == 'rise') {
      continue;
    }
    const d = Math.hypot(z.p.x - q.x, z.p.z - q.z);
    if (d < top && Math.abs(z.p.y - q.y) < 7) {
      top = d;
      best = z;
    }
  }
  if (!best) {
    head.rotation.y += (G.raw || 0) * 0.7;
    return;
  }
  A.set(q.x, q.y + 1.55, q.z);
  B.set(best.p.x, best.p.y + 1.6 * best.scale, best.p.z).sub(A);
  const l = B.length();
  B.divideScalar(l || 1);
  head.rotation.y = Math.atan2(B.x, B.z) - o.rotation.y;
  if (dt <= 0 || (u.shot -= dt) > 0) {
    return;
  }
  u.shot = 0.35 / (1 + u.level * 0.45);
  if (W().ray(A, B, l - 0.8)) {
    return;
  }
  const from = V().copy(A).addScaledVector(B, 1.3);
  G.fx?.tracer?.(from, V().copy(A).addScaledVector(B, l), '#fff3a0', 0.8);
  G.fx?.puff?.({ p: from, s: 0.25, life: 0.12, heat: 1.5 });
  G.audio?.play?.('minigun', { p: q, vol: 0.4 });
  if (api.rules()) {
    harm(best, 18, t);
  }
}
// it dances while a wave runs, draws them in, and goes off by the clock of the wave, the same on every page
function decoy(t, o, dt) {
  const u = o.userData,
    D = api.D(),
    q = o.position,
    m = u.parts[0],
    live = D.phase == 'wave';
  u.lure ||= { id: 'lure', p: q, v: V(), alive: false };
  u.lure.alive = live;
  const left = live ? Math.max(D.at, t.at) + FUSE - G.time : FUSE,
    s = (performance.now() / 1000) * (left < 3 ? 16 : 7);
  m.rotation.set(0, Math.sin(s * 0.5) * 1.2, live ? Math.sin(s) * 0.35 : 0);
  m.position.y = 0.26 + (live ? Math.abs(Math.sin(s)) * 0.35 : 0);
  swing(u.parts, live ? s : Math.PI / 2);
  m.scale.setScalar(left < 3 ? 1 + (3 - left) * 0.14 + Math.sin(s * 2) * 0.05 : 1);
  if (!live || dt <= 0) {
    return;
  }
  if ((u.snd -= dt) <= 0) {
    u.snd = 1.6;
    G.audio?.play?.('disco', { p: q, vol: 0.6 });
    G.fx?.confetti?.(V(q.x, q.y + 2.4, q.z), 8);
  }
  if (left > 0) {
    return;
  }
  u.lure.alive = false;
  const p = V(q.x, q.y + 1.2, q.z);
  G.fx?.explode?.(p, 6);
  G.fx?.confetti?.(p, 80);
  G.fx?.ring?.(p, 9, 0.5, '#ffcb1f', 0);
  G.fx?.shake?.(0.5);
  G.audio?.play?.('boom', { p: q });
  if (api.rules()) {
    for (const z of api.list) {
      if (z.alive && !gone(z) && z.p.distanceTo(q) < 7) {
        harm(z, 260, t);
      }
    }
  }
  st.S.traps = st.S.traps.filter((x) => x !== t);
}
// what a zombie goes for instead of people
export function lure(z) {
  for (const o of built.values()) {
    const l = o.userData.lure;
    if (l?.alive && Math.hypot(z.p.x - l.p.x, z.p.z - l.p.z) < LURE) {
      return l;
    }
  }
  return null;
}
