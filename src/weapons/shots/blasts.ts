// How the rocket, the nuke, the toast, the freeze ball, the bees and the bubble fly and end.
// A behaviour: look, start(s), step(s, dt), draw, end, shot (can be shot down, needs size), cap, push.
// step ends with drop(s) or boom(s, ...). It runs on every screen; only s.mine may hurt.
// Careful: chance must come from s.f so that all screens agree.
import { sweep, face, boom, strike, bounce } from './hit.ts';
import { G, rr } from '../../core.ts';
import { d2, d1, d3, vv } from './scratch.ts';
import { smoke, puff, sound, burst, cube, prey, centre } from '../util.ts';
import { crumbs, popBee, popBubble } from './bits.ts';
import { drop } from './flight.ts';

// ---- behaviours. step returns nothing, it calls drop or boom when finished
export const BLASTS: Record<string, any> = {
  rpg: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(46);
      s.life = 2.4;
      s.r = 0.2;
    },
    step(s, dt) {
      const h = sweep(s, dt);
      face(s, s.v);
      s.g.rotateZ(s.t * 9);
      G.fx?.trail?.('rocket', d2.copy(s.g.position).addScaledVector(d1.copy(s.v).normalize(), -0.9), s.v);
      if (h || s.t > s.life) {
        boom(s, 3.5, 90, { direct: h?.pl?.id });
      }
    },
  },
  nuke: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(21);
      s.v.y += 3.5;
      s.life = 7;
      s.r = 0.8;
    },
    step(s, dt) {
      s.v.y -= 9 * G.grav * dt;
      const h = sweep(s, dt);
      face(s, s.v);
      s.g.rotateZ(s.t * 2);
      if ((s.tick -= dt) < 0) {
        s.tick = 0.05;
        d3.copy(s.p).addScaledVector(s.v, -0.05);
        smoke(d3, { s: rr(0.16, 0.3), op: 0.45, life: 0.7, grow: 0.15 });
      }
      s.g.scale.setScalar(1 + 0.05 * Math.sin(s.t * 22));
      if (h || s.t > s.life) {
        boom(s, 9.5, 170, { direct: h?.pl?.id, knock: 1.7 });
      }
    },
  },
  toaster: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(33);
      s.v.y += 2.2;
      s.life = 2.2;
      s.r = 0.22;
    },
    step(s, dt) {
      s.v.y -= 17 * G.grav * dt;
      const h = sweep(s, dt);
      face(s, s.v);
      s.g.rotateX(s.t * 17);
      s.g.rotateZ((s.seed % 7) * 0.3);
      if ((s.tick -= dt) < 0) {
        s.tick = 0.035;
        puff(s.g.position, { v: vv.set(0, 1.5, 0), s: rr(0.1, 0.19), heat: 1.5, life: 0.2 });
      }
      if (h?.pl || h?.veh) {
        strike(s, h, 23, 5);
        crumbs(s);
        return drop(s);
      }
      if (h?.wall) {
        if (++s.n > 3) {
          crumbs(s);
          return drop(s);
        }
        bounce(s, h.wall.n, 0.72, 0.86);
        if (h.wall.n.y > 0.5) {
          s.v.y = Math.max(s.v.y, 4.5);
        }
        sound('toast', s.p, { vol: 0.35, pitch: 1.3 + s.n * 0.15 });
        crumbs(s, 3);
      }
      if (s.t > s.life) {
        crumbs(s);
        drop(s);
      }
    },
  },
  freeze: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(44);
      s.v.y += 1.4;
      s.life = 1.8;
      s.r = 0.24;
    },
    step(s, dt) {
      s.v.y -= 10 * G.grav * dt;
      const h = sweep(s, dt);
      s.g.rotation.set(s.t * 8, s.t * 5, 0);
      if ((s.tick -= dt) < 0) {
        s.tick = 0.05;
        smoke(s.g.position, { s: 0.13, c: '#e9fcff', c2: '#9fe3f5', life: 0.35 });
      }
      if (h?.pl || h?.veh) {
        strike(s, h, 16, 2);
      }
      if (h || s.t > s.life) {
        sound('splash', s.p, { vol: 0.35, pitch: 1.4 });
        burst(cube, s.p, 6, 4, 5, (i) => ({ c: i % 2 ? '#8feaff' : '#ffb3d9', s: rr(0.08, 0.18), life: 0.6 }));
        if (h?.wall?.n.y > 0.5) {
          G.fx?.splat?.(s.p, '#8feaff', 1.1);
        }
        drop(s);
      }
    },
  },
  bees: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(17);
      s.life = 3;
      s.r = 0.16;
      s.seek = s.f() * 0.35;
      s.target = prey(s.p, s.by, 45, s.d)?.id;
      s.ph = s.f() * 6.28;
    },
    step(s, dt) {
      let q = G.target(s.target);
      if (!q?.alive || s.by === s.target) {
        q = s.t > 0.25 ? prey(s.p, s.by, 24) : null;
        s.target = q?.id;
      }
      if (q && s.t > s.seek * 0.5) {
        centre(q, d2).sub(s.p);
        d2.y += 0.25;
        const l = d2.length();
        d2.divideScalar(l || 1);
        d2.x += Math.sin(s.t * 9 + s.ph) * 0.3;
        d2.z += Math.cos(s.t * 8 + s.ph) * 0.3;
        d2.y += Math.sin(s.t * 11 + s.ph) * 0.22;
        s.v.lerp(d2.multiplyScalar(l < 5 ? 15 : 20), Math.min(1, dt * (5 + s.t * 3)));
      }
      const h = sweep(s, dt);
      face(s, s.v);
      s.g.rotateZ(Math.sin(s.t * 40 + s.ph) * 0.3);
      s.g.scale.setScalar(Math.min(1, 0.3 + s.t * 3));
      if ((s.tick -= dt) < 0) {
        s.tick = 0.5;
        sound('bees_hum', s.p, { vol: 0.4, pitch: rr(0.9, 1.2) });
      }
      if (h?.pl || h?.veh) {
        strike(s, h, 9, 2);
        popBee(s);
        return drop(s);
      }
      if (h?.wall) {
        bounce(s, h.wall.n, 1, 0.9);
        s.v.y += 5;
      }
      if (s.t > s.life) {
        popBee(s);
        drop(s);
      }
    },
    shot(s) {
      popBee(s);
      sound('pop', s.p, { vol: 0.4, pitch: 1.8 });
      drop(s);
    },
    size: 0.42,
  },
  bubble: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(26);
      s.life = 2.6;
      s.r = 0.55;
    },
    step(s, dt) {
      s.v.multiplyScalar(Math.exp(-1.15 * dt));
      s.v.y += 0.8 * dt;
      const h = sweep(s, dt),
        k = Math.min(1, 0.35 + s.t * 5),
        w = Math.sin(s.t * 13) * 0.08;
      s.g.scale.set(0.72 * k * (1 + w), 0.72 * k * (1 - w), 0.72 * k * (1 + w));
      s.g.rim.quaternion.copy(G.cam.quaternion);
      if (h?.pl || h?.veh) {
        strike(s, h, 20, 5);
        popBubble(s);
        return drop(s);
      }
      if (h || s.t > s.life) {
        popBubble(s);
        drop(s);
      }
    },
    shot(s) {
      popBubble(s);
      drop(s);
    },
    size: 0.75,
  },
};
