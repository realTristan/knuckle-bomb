// Hideout: every frame, what bodies and bullets do with the furniture: standing on it, being thrown by it, hitting it.
import { V, G } from '../../core.ts';
import { R, OWN } from './air.ts';
import { objs, TAU, levelOf, DANCE, REST } from '../room.ts';
import { ITEMS } from '../items.ts';
import { use } from './use.ts';
import { RANGE } from '../../maps/den.ts';

// a ray against a ball: how far along, or -1
const ro = V(),
  rd = V(),
  to = V();
function along(x, y, z, r) {
  to.set(x, y, z).sub(ro);
  const t = to.dot(rd);
  return t > 0 && to.lengthSq() - t * t < r * r ? t : -1;
}
// everybody sees the same shot, so everybody's room does the same
export function shot(d) {
  if (!R.map || !G.den.on || !Array.isArray(d.o) || !Array.isArray(d.d)) {
    return;
  }
  ro.fromArray(d.o);
  rd.fromArray(d.d).normalize();
  for (const t of R.map.targets) {
    if (along(t.x, t.y, t.z, t.r) < 0 || G.time <= t.down) {
      continue;
    }
    t.down = G.time + 2.2;
    const p = V(t.x, t.y, t.z);
    G.audio?.play?.('hit', { p, pitch: 1.3 });
    G.fx?.confetti?.(p, 14);
    // all three lie flat at once
    if (R.map.targets.every((q) => G.time < q.down)) {
      G.audio?.play?.('win', { p });
      G.fx?.confetti?.(p, 70);
      G.fx?.pop?.('All three!', p, 30, '#ffcb1f', true);
    }
  }
  let best = -1,
    near = 40;
  objs.forEach((o, i) => {
    const it = ITEMS[o.userData.p[0]],
      p = o.position;
    const drop = it.at == 'hang' ? -it.h * 0.7 : 0;
    const t = along(
      p.x,
      p.y + (it.at == 'floor' ? it.h / 2 : drop),
      p.z,
      it.at == 'rug' ? it.w * 0.3 : Math.min(it.w, it.h) * 0.45,
    );
    if (t >= 0 && t < near) {
      near = t;
      best = i;
    }
  });
  if (best >= 0) {
    use(best);
  }
}

// ---------- every frame ----------
export function move(o, dt) {
  const u = o.userData,
    P = u.parts,
    t = G.time,
    age = t - u.t,
    part = (n) => P[n]?.[0];
  if (!OWN.has(u.k)) {
    // squash and stretch, and back to rest
    const b = age >= 0 && age < 0.6 ? Math.sin(age * 22) * 0.16 * (1 - age / 0.6) : 0;
    o.scale.set(1 - b * 0.5, 1 + b, 1 - b * 0.5);
  }
  switch (u.k) {
    case 'lamp':
      part('glow').visible = part('halo').visible = u.on;
      break;
    case 'lava':
      part('glow').visible = u.on;
      for (let i = 0; i < 3; i++) {
        const q = part('blob' + i);
        q.visible = u.on;
        q.position.y = 0.72 + (Math.sin(t * (0.5 + i * 0.17) + i * 2) + 1) * 0.42;
      }
      break;
    case 'palm':
    case 'flowers':
    case 'lantern':
      part('sway').rotation.z = Math.sin(t * 1.3 + o.position.x) * 0.05;
      break;
    case 'hammock':
      part('swing').rotation.x = Math.sin(t * 1.5) * 0.09;
      break;
    case 'tv':
      part('show').position.x = Math.sin(t * 0.9) * 0.55;
      break;
    case 'arcade': {
      const q = part('hero'),
        f = part('foe');
      q.position.x = Math.sin(t * (age < 2 ? 7 : 2)) * 0.33;
      f.position.set(Math.sin(t * 0.7) * 0.36, 2.58 - ((t * 0.6) % 1) * 0.45, 0.17);
      break;
    }
    case 'aquarium':
      for (let i = 0; i < 4; i++) {
        const q = part('fish' + i),
          s = 0.45 + i * 0.13 + (age < 3 ? 1.6 : 0),
          a = t * s + i * 2;
        q.position.x = Math.sin(a) * 0.92;
        q.position.y = age < 3 ? 1.85 + Math.sin(a * 2) * 0.1 : 1.28 + i * 0.2 + Math.sin(t + i) * 0.06;
        q.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI;
      }
      break;
    case 'jukebox':
      part('disc').rotation.z -= dt * (age < 2.5 ? 9 : 0.8);
      break;
    case 'fridge': {
      const q = part('door');
      q.rotation.y += ((t < u.open ? -1.9 : 0) - q.rotation.y) * Math.min(1, dt * 8);
      break;
    }
    case 'chest': {
      const q = part('lid');
      q.rotation.x += ((t < u.open ? -1.8 : 0) - q.rotation.x) * Math.min(1, dt * 8);
      break;
    }
    case 'drums':
      for (const n in u.hit) {
        const q = part(n),
          a = t - u.hit[n];
        if (a < 0.8) {
          q.rotation.z = n.startsWith('crash') ? Math.sin(a * 26) * 0.3 * (1 - a / 0.8) : 0;
          q.scale.setScalar(1 + Math.max(0, 0.16 - a) * 1.4);
        } else {
          q.rotation.z = 0;
          q.scale.setScalar(1);
          delete u.hit[n];
        }
      }
      break;
    case 'guitar':
      o.rotation.z = age < 1 ? Math.sin(age * 40) * 0.04 * (1 - age) : 0;
      break;
    case 'globe':
      part('spin').rotation.y += dt * (age < 3 ? 0.35 + (3 - age) * 7 : 0.35);
      break;
    case 'bag':
      part('swing').rotation.x = age < 2.5 ? -Math.sin(age * 5) * 0.5 * (1 - age / 2.5) : 0;
      break;
    case 'bath': {
      const q = part('duck');
      q.position.y = 1.02 + Math.sin(t * 2.2) * 0.03 + (age < 0.5 ? Math.sin(age * TAU) * 0.3 : 0);
      q.rotation.y = Math.sin(t * 0.5) * 0.7;
      break;
    }
    case 'fire': {
      const up = age < 2 ? 1 - age / 2 : 0;
      P.tongue.forEach((q, i) => {
        q.scale.set(
          1 + Math.sin(t * 7 + i * 2) * 0.08,
          (1 + Math.sin(t * (8 + (i % 3) * 3) + i * 2.4) * 0.2 + Math.sin(t * 17 + i) * 0.08) * (1 + up),
          1,
        );
        q.rotation.set(Math.sin(t * 4.3 + i * 2.9) * 0.1, 0, Math.sin(t * 5 + i * 1.7) * 0.12);
      });
      P.ember.forEach((q, i) => {
        const h = (t * (0.5 + i * 0.07) + i * 0.23) % 1;
        q.position.set(Math.sin(i * 2.4 + t) * 0.3 * h, 0.7 + h * (1.2 + up), Math.cos(i * 3.1 + t) * 0.3 * h);
        q.scale.setScalar(0.45 * (1 - h));
      });
      break;
    }
    case 'disco': {
      const s = part('spin');
      if (u.on) {
        s.rotation.y += dt * 1.2;
      }
      for (let i = 0; i < 6; i++) {
        const q = part('dot' + i),
          a = (i * TAU) / 6 + t * (i % 2 ? 0.9 : -0.6),
          r = 1.6 + (i % 3);
        q.visible = u.on;
        q.position.set(Math.cos(a) * r, levelOf(u.p) * 5 + 0.06 - o.position.y + i * 0.004, Math.sin(a) * r);
      }
      break;
    }
    case 'clock': {
      const d = new Date(),
        m = d.getMinutes();
      part('min').rotation.z = (-m / 60) * TAU;
      part('hour').rotation.z = (-((d.getHours() % 12) + m / 60) / 12) * TAU;
      break;
    }
    case 'neon':
      for (const q of P.spark) {
        q.scale.setScalar(0.7 + Math.abs(Math.sin(t * 3 + q.position.x * 5)) * 0.7);
      }
      break;
    case 'goldnana':
      part('spin').rotation.y += dt;
      for (let i = 0; i < 3; i++) {
        part('twinkle' + i).scale.setScalar(Math.max(0, Math.sin(t * 3 + i * 2.1)));
      }
      break;
    case 'fountain':
      part('spin').rotation.y += dt * 0.8;
      for (let i = 0; i < 8; i++) {
        const h = (t * 0.8 + i / 8) % 1,
          a = (i * TAU) / 8;
        part('drop' + i).position.set(Math.cos(a) * h * 0.75, 1.6 + h * 1.2 - h * h * 2.3, Math.sin(a) * h * 0.75);
      }
      break;
    case 'mount':
    case 'medal': {
      u.gun?.animate?.(t);
      const q = part('gun');
      if (u.k == 'mount' && q) {
        q.rotation.z = age < 0.8 ? (age / 0.8) * TAU : 0;
      }
      break;
    }
    case 'stand':
      u.monke?.tick(dt, u.dance ? DANCE : REST);
      DANCE.beat = G.audio?.beat;
      break;
  }
}
// Is a point inside a piece.
export const inside = (a, p) => p.x > a.x0 && p.x < a.x1 && p.z > a.z0 && p.z < a.z1;

// Take the weapon away in places where nobody shoots.
export function noGun() {
  if (G.time >= R.saidAt && G.time - R.saidAt < 3) {
    return;
  }
  R.saidAt = G.time;
  // the sign over the corner says it. Words only with the corner behind me
  const at = V((RANGE.x0 + RANGE.x1) / 2, 2.6, (RANGE.z0 + RANGE.z1) / 2),
    seen = at.clone().project(G.cam);
  if (seen.z < 1 && Math.abs(seen.x) < 0.9 && Math.abs(seen.y) < 0.9) {
    G.fx?.pop?.('Guns here', at, 34, '#ffcb1f', true);
  } else {
    G.ui?.toast?.('Guns are in the shooting corner', '#ffcb1f');
  }
}
