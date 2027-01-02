// The boom box rings, the flame puddle, the falling piano and the black hole. See blasts.ts for what a behaviour is.
// Careful: piano and black hole last seconds, so they are in LONG (weapons/arsenal) for late joiners.
import { face, boom, sweep } from './hit.ts';
import { drop } from './flight.ts';
import { rr, G, clamp, big } from '../../core.ts';
import { d3, vv, d2, d1 } from './scratch.ts';
import { puff, UP, sound, burst, smoke, friend, centre, cube, spark } from '../util.ts';
import { hurt, hurtVehicle, explode } from '../combat.ts';
import { openHole } from './bits.ts';

export const BIG: Record<string, any> = {
  wave: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(30);
      s.life = 0.4 + s.delay;
    },
    step(s, dt) {
      if (s.t < s.delay) {
        s.g.visible = false;
        return;
      }
      s.g.visible = true;
      s.p.addScaledVector(s.v, dt);
      const k = (s.t - s.delay) / 0.4;
      s.g.scale.setScalar(0.35 + k * 2.5);
      face(s, s.d);
      if (s.t > s.life) {
        drop(s);
      }
    },
    draw(s) {
      if (s.t > s.delay) {
        s.g.scale.z *= 1 - 0.8 * Math.min(1, (s.t - s.delay) / 0.4);
      }
    },
  },
  puddle: {
    start(s) {
      s.life = 3.2;
    },
    step(s, dt) {
      const k = Math.min(1, s.t * 7) * Math.min(1, (s.life - s.t) * 3);
      s.g.scale.set(1.35 * k, 1, 1.35 * k);
      if ((s.tick -= dt) < 0) {
        s.tick = 0.13;
        const a = rr(0, 6.28),
          r = rr(0, 1);
        d3.set(s.p.x + Math.cos(a) * r, s.p.y + 0.15, s.p.z + Math.sin(a) * r);
        puff(d3, { v: vv.set(0, rr(2, 3.5), 0), s: rr(0.18, 0.36) * k, heat: 1.5, c: '#8f8296', life: rr(0.25, 0.45) });
      }
      if (s.mine && (s.zap = (s.zap ?? 0.15) - dt) < 0) {
        s.zap = 0.35;
        for (const q of G.targets()) {
          if (q.alive && Math.abs(q.p.y - s.p.y) < 0.9 && Math.hypot(q.p.x - s.p.x, q.p.z - s.p.z) < 1.3 + q.r * 0.5) {
            hurt(q, 6, s.by, 'flame', UP);
          }
        }
      }
      if (s.t > s.life) {
        drop(s);
      }
    },
  },
  piano: {
    start(s) {
      s.life = 2;
      s.g.shadow.visible = true;
      s.yaw = s.f() * 6.28;
      sound('whistle', s.p);
    },
    step(s) {
      const k = Math.min(1, s.t / 0.85),
        h = s.g.shadow;
      h.position.copy(s.p).y += 0.1;
      h.material.opacity = 0.15 + k * 0.45;
      h.scale.setScalar(0.35 + k * 1.25);
      if (k < 1) {
        return;
      }
      if (!s.state) {
        // the first crash
        s.state = 1;
        h.visible = false;
        if (s.mine) {
          for (const q of G.targets()) {
            if (!q.alive || Math.hypot(q.p.x - s.p.x, q.p.z - s.p.z) > 2.7 || q.p.y > s.p.y + 4 || q.p.y < s.p.y - 3) {
              continue;
            }
            hurt(q, q.id === s.by ? 100 : 130, s.by, 'piano', d2.set(0, -1, 0));
          }
        }
        if (s.mine) {
          for (const v of G.vehicles?.list || []) {
            if (!v.dead && Math.hypot(v.p.x - s.p.x, v.p.z - s.p.z) < 2.7 + v.r && Math.abs(v.p.y - s.p.y) < 4) {
              hurtVehicle(v, 130, s.by, 'piano');
            }
          }
        }
        sound('piano_chord', s.p);
        d2.copy(s.p).y += 0.15;
        G.fx?.ring?.(d2, 6, 0.45, '#fff', 1);
        burst(smoke, d2, 16, 8, 3, () => ({
          drag: 4,
          s: rr(0.3, 0.7),
          c: '#fff6e8',
          c2: '#c9b199',
          op: 0.7,
          life: rr(0.5, 0.9),
        }));
        G.fx?.shake?.(clamp(1 - G.cam.position.distanceTo(s.p) / 35, 0, 0.6));
        return;
      }
      if (s.t < 1.35) {
        return;
      }
      s.p.y += 0.6;
      boom(s, 7, 120, { knock: 1.8 });
    },
    draw(s) {
      const k = Math.min(1, s.t / 0.85);
      const q = Math.min(1, s.t / 0.14),
        keys = s.g.keys;
      keys.visible = !!s.state;
      if (s.state) {
        const w = s.t - 0.85;
        s.g.position.y += 1.25;
        s.g.rotation.set(0, s.yaw, 0.14 + Math.sin(w * 70) * 0.05 * (1 + w * 2));
        s.g.scale.setScalar(1 + w * 0.25);
        keys.children.forEach((c, i) => {
          c.visible = (i + ((s.t * 18) | 0)) % 3 > 0;
        });
        return;
      }
      // hangs in the air for a moment, then drops
      s.g.position.y += 1.25 + 10 * (1 - k * k * k * k);
      s.g.rotation.set(0, s.yaw, Math.sin(s.t * 22) * 0.12 * (1 - k));
      s.g.scale.setScalar(q * (1.7 - 0.7 * q));
    },
  },
  blackhole: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(22);
      s.v.y += 3;
      s.life = 9;
      s.r = 0.5;
    },
    step(s, dt) {
      if (!s.state) {
        s.v.y -= 13 * G.grav * dt;
        const h = sweep(s, dt);
        s.g.rotation.y = s.t * 8;
        if (h || s.t > 1.1) {
          if (h?.wall) {
            s.p.addScaledVector(h.wall.n, 1.3);
          } else {
            s.p.y += 0.4;
          }
          openHole(s);
          if (s.mine) {
            explode(s.p, 1.5, 0, s.by, 'suck');
          }
        } // tells the others where it opened
        return;
      }
      const k = (s.t - s.t0) / 2.8;
      s.g.rotation.y += dt * (6 + k * 16);
      s.g.scale.setScalar(
        (0.9 + Math.min(1, k * 6) * 1.1 + 0.08 * Math.sin(s.t * 19)) * (k > 0.9 ? Math.max(0.05, (1 - k) * 10) : 1),
      );
      const R = 13;
      for (const q of G.targets()) {
        if (!q.alive || !(G.mine(q) || (q.zombie && G.isHost)) || friend(s.by, q) || big(q) || G.vehicles?.of?.(q.id)) {
          continue;
        }
        centre(q, d2);
        d3.copy(s.p).sub(d2);
        const l = d3.length();
        if (l > R) {
          continue;
        }
        const f = (q.id === s.by ? 24 : 46) * (1.15 - l / R) * dt;
        d3.divideScalar(l || 1);
        q.v.addScaledVector(d3, f);
        if (q.v.y < 3 && s.p.y > q.p.y) {
          q.v.y += f * 0.5;
        }
        if (l < 2.4) {
          q.v.multiplyScalar(Math.exp(-5 * dt));
        }
        q.ground = false;
      }
      for (const v of G.vehicles?.list || []) {
        if (!v.dead && G.vehicles.simulates(v)) {
          d3.copy(s.p).sub(v.p);
          const l = d3.length();
          if (l < R) {
            v.v.addScaledVector(d3.normalize(), 30 * (1.15 - l / R) * dt);
          }
        }
      }
      if ((s.tick -= dt) < 0) {
        s.tick = 0.035;
        const a = rr(0, 6.28),
          r = rr(4, 9);
        d2.set(Math.cos(a) * r, rr(-1.5, 5), Math.sin(a) * r);
        d3.copy(d2).multiplyScalar(-2.6);
        d1.crossVectors(d2, UP).multiplyScalar(0.9);
        d3.add(d1);
        const c = ['#a35cff', '#4be1ff', '#ffcb1f', '#fff6e6', '#ff8a5c'][s.n++ % 5];
        cube(d2.add(s.p), { v: d3, s: rr(0.15, 0.5), c, life: 0.42, g: 0, b: 0 });
        if (s.n % 2) {
          spark(d2, { v: d3, s: 1.2, line: 1.3, c: '#d9b3ff', life: 0.34, g: 0 });
        }
      }
      if (s.mine && (s.bite = (s.bite ?? 0.3) - dt) < 0) {
        s.bite = 0.55;
        explode(s.p, 3.2 + k * 2, 0, s.by, 'suck');
      }
      G.fx?.shake?.(dt * clamp(1.6 - G.cam.position.distanceTo(s.p) / 14, 0, 1));
      if (k >= 1) {
        boom(s, 7.5, 130, { knock: 2.2 });
      }
    },
  },
};
