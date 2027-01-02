// pose(t): puts every stand-in, car and zombie where it was at time t of the clip.

import * as Ends from '../skins/ends.ts';
import { clamp, lerp, V } from '../core.ts';
import { RP } from './state.ts';
import { machines } from './machines.ts';
import { F, HZ, ZF, wrap } from './tables.ts';
import { tmp, want } from './camera.ts';
import { arm, endShow } from './actors.ts';
import { G } from './ctx.ts';
import { wear } from '../status/traits.ts';
import { fxOf } from '../monkes/draw.ts';

// everybody as they were at time t
export function pose(t, dt) {
  const F_ = RP.show.clip.frames;
  while (RP.show.i < F_.length - 2 && F_[RP.show.i + 1].t <= t) {
    RP.show.i++;
  }
  const a = F_[RP.show.i],
    b = F_[RP.show.i + 1] || a,
    k = b === a ? 0 : clamp((t - a.t) / (b.t - a.t || 1), 0, 1);
  machines(a, b, k, dt);
  Ends.begin();
  for (const [id, r] of RP.show.rigs) {
    const i = a.id.indexOf(id),
      j = b.id.indexOf(id),
      p = r.p;
    if (i < 0) {
      r.m.g.visible = false;
      continue;
    }
    const o = i * F,
      q = j < 0 ? o : j * F,
      A = a.v,
      B = j < 0 ? a.v : b.v;
    const far = Math.hypot(B[q] - A[o], B[q + 2] - A[o + 2]) > 8,
      x = far ? 0 : k;
    tmp.set(lerp(A[o], B[q], x), lerp(A[o + 1], B[q + 1], x), lerp(A[o + 2], B[q + 2], x));
    if (dt > 0) {
      p.v.set((B[q] - A[o]) * HZ, (B[q + 1] - A[o + 1]) * HZ, (B[q + 2] - A[o + 2]) * HZ).multiplyScalar(far ? 0 : 1);
    }
    p.p.copy(tmp);
    p.yaw = A[o + 3] + wrap(B[q + 3] - A[o + 3]) * x;
    p.pitch = lerp(A[o + 4], B[q + 4], x);
    p.scale = A[o + 5];
    wear(p, A[o + 7]);
    const flags = A[o + 6],
      alive = !!(flags & 1),
      ride = !!(flags & 2);
    if (alive && !r.alive && r.dying >= 0) {
      endShow(r);
      r.dying = -1;
      r.popped = false;
      r.m.anim.spawn();
    }
    r.alive = p.alive = alive;
    if (r.end) {
      // a show has the monke to itself, and not in slow motion all the way
      r.m.g.visible = true;
      if (r.end.step(Math.max(dt, 0.6 * (G.raw || 0)), 1)) {
        continue;
      }
      endShow(r);
      r.dying = 1;
    }
    arm(r, ride ? null : a.w[i]);
    const m = r.m,
      falling = r.dying >= 0;
    if (falling && !r.popped && (r.dying += dt) > 0.14) {
      r.popped = true;
      tmp.copy(p.p).y += 1.3 * p.scale;
      if (r.dir) {
        want.fromArray(r.dir);
      } else {
        want.set(0, 0, 0);
      }
      G.fx?.monkepop?.(tmp, G.monkes.colourOf(r.actor), want, 1);
      G.audio?.play?.('pop', { p: tmp });
    }
    const car = ride && a.veh?.find((v) => v.by === id);
    m.g.visible = !r.popped && (alive || falling) && !G.vehicles?.KINDS[car?.kind]?.hide;
    if (!m.g.visible) {
      continue;
    }
    m.g.position.copy(p.p);
    m.g.rotation.x = 0;
    m.g.rotation.y = p.yaw + Math.PI;
    m.g.scale.setScalar(p.scale);
    r.shot -= dt;
    p.move = ride ? 'ride' : a.mv[i] || 'ground';
    p.jet = p.move == 'jet';
    Object.assign(r.state, {
      v: p.v,
      yaw: p.yaw,
      pitch: p.pitch,
      move: p.move,
      fire: !!(flags & 4) || r.shot > 0,
      gun: r.gun ? a.w[i] : null,
      scale: p.scale,
      fx: fxOf(p, p.st.ice > 0, p.st.bubble > 0),
    });
    m.tick(dt, r.state);
    if (r.gun?.spin && r.state.fire) {
      r.gun.spin.rotation.z += 30 * dt;
    }
  }
  Ends.end();
  if (RP.show.zeds) {
    zombies(a, b, k);
  }
}
function zombies(a, b, k) {
  const list = G.zombies.list;
  list.length = 0;
  for (let i = 0; i < a.z.length; i++) {
    const ref = a.z[i];
    let z = RP.show.fakes.get(ref);
    if (!z) {
      RP.show.fakes.set(ref, (z = Object.assign({}, ref, { p: ref.p.clone(), v: V(), st: {} })));
    }
    const j = b.z.indexOf(ref),
      o = i * ZF,
      q = j < 0 ? o : j * ZF,
      B = j < 0 ? a.zv : b.zv;
    z.p.set(lerp(a.zv[o], B[q], k), lerp(a.zv[o + 1], B[q + 1], k), lerp(a.zv[o + 2], B[q + 2], k));
    z.yaw = a.zv[o + 3] + wrap(B[q + 3] - a.zv[o + 3]) * k;
    z.hp = a.zv[o + 4];
    z.act = a.za[i];
    z.alive = z.act != 'dead';
    z.actT = G.time - a.zv[o + 5];
    z.hitT = -9;
    list.push(z);
  }
}
