// G.fx: every effect the rest of the game can ask for (explode, muzzle, tracers, hit marks, numbers, shake, streak ...).
// Local looks only; whoever wants others to see it sends an event and each screen calls this.

import { G, V, PAL, clamp, rr, pick } from '../core.ts';
import { ammo, dyed, DRAWN } from '../skins/ammo.ts';
import { A, B, D, E, SOUND, budget, camP, col, floorAt, lighter, rndDir, some } from './base.ts';
import { CAP, TAU, YEL } from './sizes.ts';
import { scope } from './overlay.ts';
import { TRAIL, bit, glow, kick, shed, skinned, soften, tap } from './trails.ts';
import { Blast, MOVE, OUT, shower, streaks, tone } from './pieces.ts';
import {
  arcs,
  bans,
  c2,
  cubes,
  cv,
  flares,
  later,
  light,
  pieces,
  pops,
  rings,
  soft,
  sparks,
  splats,
  stars,
  still,
} from '../fx.ts';
import { finish, shakeCamera } from './camera.ts';
import { nuke } from './nuke.ts';
import { st } from './state.ts';

// ---------- effects
export const fx: Record<string, any> = {
  q: 1,
  lockQ: null,
  spread: 0,
  CAP,
  scope,

  // ---- raw particles, same fields as the feel test: p v s life c c2 grow drag g heat op b fl line snd hold
  puff(o) {
    return soften(o, 1, 0.85);
  },
  smoke(o) {
    return soften(o, 0.45, 0.6, 0.6);
  },
  cube(o) {
    // every other crumb of a weapon is one of its skin. Things that hang in the air or are pulled along stay cubes
    const e = ammo(1);
    if (e && o.g && Math.random() < 0.5) {
      const r = (e.crumb ??= e.hit.find((r) => MOVE[r[4]]?.g && !DRAWN.has(r[0])) || 0);
      const q =
        r &&
        pieces.add(
          r[0],
          o.p.x,
          o.p.y,
          o.p.z,
          o.v?.x || 0,
          o.v?.y || 0,
          o.v?.z || 0,
          Math.min(r[2] * 1.3, Math.max(0.05, o.s)),
          o.life || 1,
          r[5] ? pick(e.mix) : null,
        );
      if (q) {
        q.T = MOVE[r[4]];
        q.g = Math.min(o.g, q.T.g > 0 ? q.T.g : 4);
        q.drag = q.T.drag || 0;
        q.b = o.b || 0;
        q.fl = o.fl ?? 0.3;
        return q;
      }
    }
    return bit(cubes, o);
  },
  spark(o) {
    const b = bit(sparks, o);
    if (!o.line) {
      b.line = 0.6;
    }
    return b;
  },

  ring(p, R, d = 0.35, c = '#fff', flat = 1) {
    const o = rings.take(d);
    o.p.copy(p);
    o.R = R;
    o.c = col(dyed(c));
    if (flat) {
      o.q.setFromAxisAngle(A.set(1, 0, 0), -Math.PI / 2);
    } else {
      o.q.copy(G.cam.quaternion);
    }
  },
  splat(p, c, s = 3) {
    const y = floorAt(p.x, p.z, p.y + 0.5);
    if (p.y - y > 4) {
      return;
    }
    const o = splats.take(7);
    o.p.set(p.x, y + 0.05 + rr(0, 0.03), p.z);
    o.q.setFromEuler(E.set(-Math.PI / 2, 0, rr(0, 6)));
    o.R = s;
    o.c = col(dyed(c));
    o.check = 0.4;
  },
  // thin dash for bullets, full beam when w is 1 or more
  tracer(a, b, c = '#fff3a0', w = 0.7) {
    D.copy(b).sub(a);
    const L = D.length();
    if (L < 0.5) {
      return;
    }
    c = dyed(c);
    D.multiplyScalar(1 / L);
    if (w >= 1) {
      const m = sparks.add(
        (a.x + b.x) / 2,
        (a.y + b.y) / 2,
        (a.z + b.z) / 2,
        D.x * 0.01,
        D.y * 0.01,
        D.z * 0.01,
        1.1 * w,
        0.16,
        c,
      );
      m.line = L / (1.1 * w);
      return m;
    }
    const len = Math.min(5, L * 0.5),
      v = Math.max(120, L / 0.09),
      from = len * 0.5 + Math.min(1.5, L * 0.1);
    const s = sparks.add(
      a.x + D.x * from,
      a.y + D.y * from,
      a.z + D.z * from,
      D.x * v,
      D.y * v,
      D.z * v,
      w,
      Math.max(0.03, (L - len) / v),
      c,
    );
    s.line = len / w;
    s.hold = 1;
    return s;
  },
  // A bullet that hits at once. With a skin it is drawn as a thing that flies there very fast and bursts when it lands.
  // dmg sets its size, hit = it ends at something and not in the sky
  bullet(a, b, c, w = 0.7, dmg = 10, hit = true) {
    const e = ammo(1),
      L = a.distanceTo(b);
    if (!e || L < 1) {
      return fx.tracer(a, b, c, w);
    }
    const f = budget(b),
      size = clamp(0.75 + dmg / 55, 0.85, 1.5),
      k = hit ? clamp(0.25 + dmg / 30, 0.35, 1.3) * f : 0;
    if (w >= 1) {
      fx.tracer(a, b, c, w * 0.7);
    }
    if (!pieces.fly(e, a, b, (e.r || 0.19) * size * 1.45, k)) {
      if (w < 1) {
        fx.tracer(a, b, e.pal[0], w);
      }
      return;
    }
    streaks(e, a, b, w, f);
    // what it loses on the way
    shed(e, a, b, Math.min(1.5, L / 14) * f * (w < 1 ? 0.35 : 1.3));
  },
  // crumbs of the skin where something of it landed. k = how many
  crumbs(p, k = 1, d) {
    const e = ammo(1);
    if (e) {
      shower(e, e.hit, p, OUT, k * budget(p), 1, 1, d);
    }
  },
  // the same for an explosion, on top of it
  blast(p, r) {
    const e = ammo(1);
    if (e) {
      shower(e, e.hit, p, OUT, clamp(r * 0.9, 1.5, 8) * budget(p), clamp(r / 2.6, 1.1, 2.6), clamp(r / 2.4, 1.2, 3));
    }
  },
  // behind something of the skin that flies, every frame
  shed(p, v, dt) {
    const e = ammo(1);
    if (e && dt) {
      shower(e, [e.shed], p, OUT, 6 * dt * budget(p), 1.35);
    }
  },
  // out of the barrel, next to the flash
  spit(p, dir, s = 1, mine = false) {
    const e = ammo(1);
    if (!e) {
      return;
    }
    const k = mine ? 0.55 : 1,
      x = p.x + dir.x * 0.25 * s,
      y = p.y + dir.y * 0.25 * s,
      z = p.z + dir.z * 0.25 * s;
    if (e.flash == 'puff') {
      for (let i = 2; i--;) {
        OUT.puff(x, y, z, dir.x * 4 + rr(-1, 1), dir.y * 4 + rr(-1, 1), dir.z * 4 + rr(-1, 1), 0.17 * s * k, 0.25, e);
      }
      return;
    }
    const o = pieces.add(e.flash, x, y, z, 0, 0, 0, 0.24 * s * k, 0.09, e.tint ? pick(e.mix) : null);
    if (o) {
      o.T = MOVE.pop;
    }
  },
  muzzle(p, dir, s = 1) {
    const e = ammo(),
      o = (e ? flares : stars).add(
        p.x,
        p.y,
        p.z,
        dir.x * 0.01,
        dir.y * 0.01,
        dir.z * 0.01,
        s * 0.5 * rr(0.8, 1.2),
        0.05,
        e ? tone(e) : '#fff',
      );
    if (e) {
      fx.spit(p, dir, s);
    }
    o.line = 1;
    o.fat = 2;
    o.hold = 1;
    if (camP.distanceToSquared(p) > 9) {
      const q = soft.add(
        p.x + dir.x * 0.4 * s,
        p.y + dir.y * 0.4 * s,
        p.z + dir.z * 0.4 * s,
        dir.x * 3,
        dir.y * 3,
        dir.z * 3,
        0.22 * s,
        0.1,
      );
      if (e && !e.fire) {
        q.c = col(e.pal[0]);
        q.c2 = col(e.pal[1]);
      } else {
        q.heat = 1.4;
      }
    }
  },

  // ---- camera feel
  shake(v) {
    st.trauma = Math.min(1, st.trauma + v);
  },
  // for what goes on and on: it trembles this much and no more, however often it is said
  hum(v) {
    st.trauma = Math.max(st.trauma, Math.min(0.45, v));
  },
  punch(v) {
    st.punch = Math.max(st.punch, Math.min(1.2, v));
  },
  // called by the player after it has placed the camera
  camera(cam) {
    shakeCamera(cam);
    finish(cam);
  },

  // ---- explosions. o: {quiet, nuke, c: puff tint}
  explode(p, r = 3.5, o: Blast = {}) {
    if (o.nuke || r >= 12) {
      return nuke(p, r, o);
    }
    const d = camP.distanceTo(p),
      near = clamp(1 - (d - r) / (r * 5 + 12), 0, 1),
      f = budget(p);
    const big = 1 + (1 - f) * 0.35,
      y0 = floorAt(p.x, p.z, p.y + 0.5),
      low = p.y - y0 < r;
    // with a skin the heart of it stays fire, so it reads as a blast, and the cloud around it takes the colours
    const e = ammo(),
      tint = e && !e.fire;
    if (!o.quiet) {
      SOUND('boom', { p, vol: clamp(0.5 + r * 0.13, 0.5, 1.3), pitch: clamp(1.3 - r * 0.07, 0.75, 1.2) });
    }
    kick(0.75 * near * Math.min(1, r / 3), near > 0.45 ? 0.05 : 0, near * 0.9);
    if (d < 50 && light.power0 < 500 * near + 60) {
      glow(p, 420 * clamp(r / 3.5, 0.5, 2), r * 7);
    }

    const flash = soft.add(p.x, p.y, p.z, 0, 0, 0, r * 0.6, 0.13);
    flash.grow = 0.03;
    flash.heat = 2;
    for (let i = some(30, f, 9); i--;) {
      rndDir(D, -0.3);
      // one in three is plain smoke thrown a bit wider, so the fire sits inside a purple cloud
      const shell = i % 3 == 0,
        a = rr(0.2, r * 0.35),
        v = ((shell ? rr(10, 17) : rr(3, 11)) * r) / 3;
      let main;
      if (tint) {
        if (e.mix) {
          main = pick(e.mix);
        } else {
          main = e.pal[i % 2];
        }
      } else {
        main = o.c || '#8f8296';
      }
      const q = soft.add(
        p.x + D.x * a,
        p.y + D.y * a,
        p.z + D.z * a,
        D.x * v,
        D.y * v,
        D.z * v,
        ((rr(0.35, 1) * r) / 2.8) * big,
        rr(0.5, 1),
        main,
        tint ? e.pal[(i % 2) + 1] : o.c2 || '#3a2d44',
      );
      q.drag = 6.5;
      q.grow = 0.06;
      q.heat = shell || (tint && i % 4) ? 0 : rr(1.3, 1.9);
      q.thin = shell ? 0.6 : 0.35;
      q.fl = y0 + r * 0.12;
    }
    for (let i = some(14, f, 4); i--;) {
      rndDir(D, 0);
      const a = rr(0.4, 1.4),
        v = rr(2, 6);
      const q = soft.add(
        p.x + D.x * a,
        p.y + D.y * a,
        p.z + D.z * a,
        D.x * v,
        D.y * v + 2.4,
        D.z * v,
        ((rr(0.55, 1) * r) / 3.5) * big,
        rr(0.9, 1.6),
        tint ? e.pal[i % 2] : o.c || '#85779a',
        tint ? e.pal[1 + (i % 2)] : o.c2 || '#4a3c5e',
      );
      q.drag = 2.4;
      q.grow = 0.25;
      q.op = 0.6;
      q.ink = 0.6;
      q.thin = 0.75;
    }
    for (let i = some(24, f, 8); i--;) {
      rndDir(D, -0.1);
      const v = rr(16, 36) * clamp(r / 3.5, 0.7, 1.6);
      const q = sparks.add(
        p.x,
        p.y,
        p.z,
        D.x * v,
        D.y * v,
        D.z * v,
        rr(1.2, 2.4),
        rr(0.2, 0.5),
        dyed(pick(['#fff', YEL, '#ff9a1f'])),
      );
      q.drag = 2;
      q.line = 1.4;
      q.g = 12;
    }
    if (low) {
      fx.ring(A.set(p.x, y0 + 0.14, p.z), r * 2.1, 0.45);
      fx.splat(p, '#3c3048', r * 1.5);
    }
    fx.ring(p, r * 1.7, 0.25, '#fff3c0', 0);
  },

  // a monke bursting. k = how many in a row, dir = the way it was knocked
  monkepop(p, colour = '#ee2f78', dir, k = 1) {
    const lit = lighter(colour),
      f = budget(p),
      d = camP.distanceTo(p),
      near = clamp(1 - d / 40, 0, 1);
    const dx = (dir?.x || 0) * 3,
      dz = (dir?.z || 0) * 3,
      y0 = floorAt(p.x, p.z, p.y);
    kick((0.34 + 0.1 * Math.min(k, 5)) * near, 0, 0.5 * near);
    for (let i = some(18, f, 7); i--;) {
      rndDir(D, -0.6);
      const a = rr(0.1, 0.6),
        v = rr(3, 9),
        tint = i % 3;
      const q = soft.add(
        p.x + D.x * a,
        p.y + D.y * a,
        p.z + D.z * a,
        D.x * v + dx,
        D.y * v,
        D.z * v + dz,
        rr(0.35, 0.75),
        rr(0.35, 0.75),
        tint ? lit : '#fff3c0',
        tint ? colour : '#f2a51a',
      );
      q.drag = 6;
      q.grow = 0.05;
      q.heat = i < 5 ? 1.1 : 0;
      q.thin = 0.4;
    }
    for (let i = some(26, f, 8); i--;) {
      const q = cubes.add(
        p.x,
        p.y,
        p.z,
        rr(-8, 8) + dx,
        rr(3, 13),
        rr(-7, 7) + dz,
        rr(0.08, 0.24),
        rr(0.8, 1.7),
        pick([colour, YEL, '#fff6e6']),
      );
      q.g = 24;
      q.b = 0.4;
      q.fl = y0 + 0.1;
    }
    for (let i = some(14, f, 5); i--;) {
      rndDir(D, -0.5);
      const v = rr(14, 26);
      const q = sparks.add(
        p.x + D.x * 0.6,
        p.y + D.y * 0.6,
        p.z + D.z * 0.6,
        D.x * v,
        D.y * v,
        D.z * v,
        rr(1, 2),
        rr(0.15, 0.3),
        i % 2 ? '#fff' : YEL,
      );
      q.drag = 3;
      q.line = 1.1;
    }
    fx.ring(p, 3.6, 0.28, '#fff', 0);
    if (p.y - y0 < 5) {
      fx.ring(A.set(p.x, y0 + 0.12, p.z), 4, 0.4, YEL);
      fx.splat(p, colour, rr(3, 4.4));
    }
  },

  // bananas burst out of p and fly to a player
  banana(p, n = 5, toId = G.me) {
    const y0 = floorAt(p.x, p.z, p.y + 0.5);
    n = Math.min(16, n);
    for (let i = 0; i < n; i++) {
      const q = bans.add(p.x, p.y, p.z, rr(-5, 5), rr(5, 11), rr(-4, 4), 0.34, 6, '#fff');
      q.grow = 0.1;
      q.hold = 1;
      q.g = 24;
      q.b = 0.5;
      q.fl = y0 + 0.25;
      q.snd = tap;
      q.to = toId;
      q.wait = 0.55 + i * 0.045;
      q.rush = 2.2 + i * 0.04;
    }
  },
  confetti(p, n = 60) {
    for (let i = some(n, 0.5 + 0.5 * fx.q); i--;) {
      const q = cubes.add(
        p.x + rr(-2, 2),
        p.y + rr(0, 2),
        p.z + rr(-2, 2),
        rr(-6, 6),
        rr(4, 12),
        rr(-6, 6),
        rr(0.1, 0.2),
        rr(2, 3.6),
        pick([YEL, PAL.pink, PAL.orange, PAL.purple, PAL.green, PAL.cyan, '#fff']),
      );
      q.g = 7;
      q.drag = 0.9;
      q.b = 0.2;
      q.fl = floorAt(p.x, p.z, p.y + 0.5) + 0.1;
    }
  },
  ice(p, k = 1) {
    const f = budget(p),
      y0 = floorAt(p.x, p.z, p.y + 0.5);
    for (let i = some(12 * k, f, 5); i--;) {
      rndDir(D, -0.2);
      const v = rr(2, 6);
      const q = soft.add(
        p.x + D.x * 0.4,
        p.y + D.y * 0.4,
        p.z + D.z * 0.4,
        D.x * v,
        D.y * v,
        D.z * v,
        rr(0.3, 0.6),
        rr(0.4, 0.8),
        '#f2fdff',
        '#8fdcf5',
      );
      q.drag = 5;
      q.grow = 0.06;
      q.op = 0.7;
      q.ink = 0.5;
      q.thin = 0.6;
    }
    for (let i = some(16 * k, f, 6); i--;) {
      const q = cubes.add(
        p.x,
        p.y,
        p.z,
        rr(-7, 7),
        rr(2, 10),
        rr(-7, 7),
        rr(0.1, 0.28),
        rr(0.6, 1.2),
        pick(['#bff4ff', '#7fdcf7', '#fff']),
      );
      q.g = 24;
      q.b = 0.35;
      q.fl = y0 + 0.1;
    }
    fx.ring(p, 2.4, 0.3, '#bff4ff', 0);
  },
  bubblepop(p, s = 1) {
    for (let i = some(12, budget(p), 6); i--;) {
      rndDir(D);
      const v = rr(5, 10) * s;
      const q = sparks.add(
        p.x + D.x * s * 0.8,
        p.y + D.y * s * 0.8,
        p.z + D.z * s * 0.8,
        D.x * v,
        D.y * v,
        D.z * v,
        rr(0.5, 0.9),
        rr(0.15, 0.3),
        pick(['#a8ecff', '#fff', '#ffb8e4']),
      );
      q.line = 0.5;
      q.drag = 5;
    }
    for (let i = 0; i < 4; i++) {
      rndDir(D);
      const q = soft.add(p.x, p.y, p.z, D.x * 4, D.y * 4, D.z * 4, 0.25 * s, 0.3, '#eafaff', '#a8ecff');
      q.drag = 5;
      q.op = 0.5;
      q.ink = 0.3;
      q.thin = 0.8;
    }
    fx.ring(p, 1.6 * s, 0.22, '#d8f7ff', 0);
  },
  // boom box thump
  beat(p, r = 5, c) {
    const y = floorAt(p.x, p.z, p.y + 0.5) + 0.15;
    c ||= pick(ammo()?.pal || [PAL.pink, PAL.cyan, YEL, PAL.purple]);
    fx.ring(A.set(p.x, y, p.z), r, 0.4, c);
    fx.ring(p, r * 0.45, 0.25, '#fff', 0);
    for (let i = some(10, budget(p), 4), n = i; i--;) {
      const a = (i / n) * TAU;
      const q = soft.add(
        p.x + Math.cos(a),
        y,
        p.z + Math.sin(a),
        Math.cos(a) * r * 2.4,
        1,
        Math.sin(a) * r * 2.4,
        0.28,
        0.4,
        dyed('#fff6e8'),
        dyed('#c9b199'),
      );
      q.drag = 4;
      q.op = 0.6;
      q.ink = 0.4;
      q.thin = 0.7;
    }
  },
  // one gout of hot sauce along d
  flame(p, d) {
    const k = 1 / (d.length() || 1),
      near = camP.distanceToSquared(p) < 9,
      e = ammo(1);
    // it stays fire, but tongues of the colour run through it and bits of the skin ride along
    if (e && Math.random() < 0.5 * fx.q) {
      shower(
        e,
        [e.hit.find((r) => !DRAWN.has(r[0]))],
        A.copy(p).addScaledVector(d, k * 1.2),
        OUT,
        0.5,
        0.8,
        2.2,
        B.copy(d).multiplyScalar(k * 5),
      );
    }
    for (let i = fx.q > 0.5 ? 2 : 1; i--;) {
      const v = rr(15, 21);
      const q = soft.add(
        p.x,
        p.y,
        p.z,
        d.x * k * v + rr(-1.4, 1.4),
        d.y * k * v + rr(-1.2, 1.4),
        d.z * k * v + rr(-1.4, 1.4),
        rr(0.35, 0.6),
        rr(0.35, 0.6),
        e ? tone(e) : '#8f8296',
        e ? e.pal[2] : '#5a3344',
      );
      q.drag = 1.4;
      q.grow = near ? 0.3 : 0.2;
      q.heat = e && !e.fire && Math.random() < 0.45 ? 0 : rr(1.3, 1.8);
      q.g = -3;
      q.thin = 0.6;
      q.ink = 0.7;
      q.swell = 1.1;
    }
  },
  // call every frame behind something that flies. d = its velocity or direction
  trail(kind, p, d) {
    const e = ammo(),
      T = TRAIL[kind] || TRAIL.smoke,
      make = e && !e.fire ? skinned : T.make,
      dt = G.dt || 0;
    if (!dt) {
      return;
    }
    const far = camP.distanceTo(p),
      f = (far < 30 ? 1 : 0.5) * (0.5 + 0.5 * fx.q);
    let n = T.rate * dt * f;
    n = Math.min(4, Math.floor(n) + (Math.random() < n % 1 ? 1 : 0));
    const L = d ? d.length() : 0,
      back = L > 2 ? L * dt : 0;
    for (let i = 0; i < n; i++) {
      const u = L ? (-Math.random() * back) / L : 0;
      make(p.x + (d?.x || 0) * u, p.y + (d?.y || 0) * u, p.z + (d?.z || 0) * u);
    }
  },

  // ---- drawn on #fx
  pop(txt, p, size = 24, colour = '#fff', big = false) {
    if (!p) {
      return;
    }
    if (pops.length >= CAP.pops) {
      pops.shift();
    }
    pops.push({
      txt: '' + txt,
      p: V(p.x, p.y, p.z),
      s: size,
      c: colour,
      big: !!big,
      t: 0,
      x: rr(-26, 26),
      r: big ? rr(-0.1, 0.1) : 0,
    });
  },
  // head: true for a headshot, 'kill' for a splat
  hitmark(head) {
    const k = head === 'kill';
    if (!k && st.hmK > 1 && st.hm > 0.5) {
      return;
    }
    st.hm = st.hmK = k ? 1.6 : 1;
    if (k) {
      st.hmc = '#ff4d5e';
    } else if (head) {
      st.hmc = YEL;
    } else {
      st.hmc = '#fff';
    }
  },
  // whole screen tint. Never more than 2.5 a second, always gentle
  flash(c = '#fff', a = 0.4) {
    const t = performance.now() / 1000;
    if (t - st.flashAt < 0.4) {
      return;
    }
    st.flashAt = t;
    st.flashC = c;
    st.flashA = Math.min(a, still() ? 0.1 : 0.5);
  },
  streak(txt, size = 46) {
    st.streak = { txt, s: size, t: 0, r: rr(-0.05, 0.05) };
  },
  // wipe the 2D layer, used when another screen takes over
  clear() {
    pops.length = arcs.length = 0;
    st.streak = null;
    c2.setTransform(1, 0, 0, 1, 0, 0);
    c2.clearRect(0, 0, cv.width, cv.height);
    st.dirty = true;
  },
  stats() {
    return {
      soft: soft.live,
      drawn: soft.geo.instanceCount,
      cubes: cubes.live,
      sparks: sparks.live,
      bans: bans.live,
      pieces: pieces.live,
      rings: rings.live,
      splats: splats.live,
      later: later.length,
      q: fx.q,
    };
  },
};
