// What everything that is swung shares, for packs c, e and f. Use it inside functions only, like the kit.
import { kit as k } from './kit.ts';
import { ease, ramp } from './kit.ts';
const { sin, cos, min, max } = Math;

export const bits = (at, n, cols, s = 0.1, sp = 4, up = 6) =>
  k.burst(k.cube, at, n, sp, up, (i) => ({
    c: cols[i % cols.length],
    s: k.rr(s * 0.6, s * 1.4),
    life: k.rr(0.4, 0.8),
  }));
export const fog = (at, n, c, c2, s = 0.25, sp = 2.5) =>
  k.burst(k.smoke, at, n, sp, sp, () => ({
    s: k.rr(s * 0.6, s * 1.3),
    c,
    c2,
    op: 0.6,
    drag: 2,
    life: k.rr(0.35, 0.6),
  }));

// A move is a list of poses [seconds, x, y, z, rx, ry, rz] in the space of the first person view. Others see the same ones, mirrored into theirs
export const pose = (rows, t) => {
  let i = 1;
  while (i < rows.length - 1 && t > rows[i][0]) {
    i++;
  }
  const a = rows[i - 1],
    b = rows[i],
    q = ramp(t, a[0], b[0]);
  return mix(a.slice(1), b.slice(1), q);
};
export const mix = (a, b, q) => a.map((x, i) => x + (b[i] - x) * q);
// follows the pose a little late, so a new swing starts from wherever the last one was
export const glide = (m, to, dt) => (m.sw = m.sw ? mix(m.sw, to, 1 - Math.exp(-40 * dt)) : to);
export const inHand = (v, to) => {
  const [x, y, z, rx, ry, rz] = glide(v, to, v.dt),
    o = v.o;
  o.x += x;
  o.y += y;
  o.z += z;
  o.rx += rx;
  o.ry += ry;
  o.rz += rz;
};
// pick(out, fresh, gap) may choose between moves: fresh = a new swing has just started, gap = seconds since the one before
export const others = (pick) => (t, out) => {
  const was = out.was ?? 9,
    fresh = t < was,
    [x, y, z, rx, ry, rz] = glide(out, pose(pick(out, fresh, was), t), fresh ? 0.016 : t - was);
  out.was = t;
  out.x = -x * 1.1;
  out.y = y;
  out.z = -z * (z > 0 ? 0.6 : 1.5);
  out.rx = rx;
  out.ry = ry;
  out.rz = rz;
};
// What a swing looks and sounds like when it lands. Every screen works it out for itself. f(where, who or null)
export const land = (p, lag, reach, wide, g) => {
  const f = (at, who) => k.lands(() => g(at, who));
  return k.after(p, lag, (p) => {
    const o = k.eyeOf(p, k.V()),
      d = k.aimOf(p, k.V()),
      w = k.rayWorld(o, d, reach),
      wall = w.kind != 'none' && w.t,
      c = k.V();
    let who = null,
      near = reach;
    for (const q of k.G.targets()) {
      if (!q.alive || q.id === p.id || k.riding(q) || k.friend(p.id, q)) {
        continue;
      }
      const l = k.centre(q, c).sub(o).length(),
        r = l - 0.6 * q.scale;
      if (r < near && c.dot(d) > l * (r < 1 ? 0.1 : wide) && !(wall && wall < r - 0.6)) {
        near = r;
        who = q;
      }
    }
    if (who) {
      k.centre(who, c).sub(o).setLength(max(near, 0.8)).add(o);
      f(c, who);
      return;
    }
    const car = k.hitCar(o, d, reach + 0.5, p.id);
    if (car) {
      f(c.copy(o).addScaledVector(d, car.t), null);
    } else if (wall) {
      f(c.copy(w.p), null);
    }
  });
};
// the two it happens to feel it
export const feel = (p, q, n) => {
  if (p.id === k.G.me || q?.id === k.G.me) {
    k.G.fx?.shake?.(n);
    k.G.fx?.punch?.(n);
  }
};
export const say = (p, name, at, o = {}) => k.sound(name, at, { own: p.id === k.G.me, ...o });
export const stars = (at, n, cols, v = 9) =>
  k.burst(k.spark, at, n, v, v * 0.8, (i) => ({
    s: k.rr(0.8, 1.4),
    line: 0.9,
    c: cols[i % cols.length],
    life: k.rr(0.14, 0.3),
  }));
// flying things in front of a swing go back to where they came from
export const back = (p, times, R, cone, boost, f) => {
  for (const t of times) {
    k.after(p, t, (p) => {
      const o = k.eyeOf(p, k.V()),
        d = k.aimOf(p, k.V());
      k.pushShots(o, d, R, cone, p.id);
      for (const s of k.live) {
        if (s.skip === null && s.by !== p.id && s.back !== p.id && s.p.distanceTo(o) < R + 1) {
          s.back = p.id;
          s.v.multiplyScalar(boost);
          f(s);
        }
      }
    });
  }
};
// the see-through streak behind a swing
function crescent() {
  const P = [],
    I = [],
    n = 20;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      a = (u - 0.5) * 2.3,
      w = 0.42 * u ** 1.4 * min(1, (1 - u) * 9 + 0.15);
    for (const r of [1, 1 - w]) {
      P.push(sin(a) * r, 0, cos(a) * r);
    }
    if (i < n) {
      const q = i * 2;
      I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
    }
  }
  const g = new k.THREE.BufferGeometry();
  g.setAttribute('position', new k.THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  return g;
}
export const streak = (c, R) => ({
  cap: 6,
  stays: 1,
  make(g) {
    g.m = ['#ffffff', c].map((q, i) => {
      const m = new k.THREE.Mesh(
        k.shared('crescent', crescent),
        new k.THREE.MeshBasicMaterial({ color: q, transparent: true, depthWrite: false, side: 2 }),
      );
      m.scale.setScalar(R * (i ? 1 : 0.86));
      m.position.y = i * 0.02;
      g.add(m);
      return m;
    });
  },
  start(s) {
    s.g.visible = false;
  },
  step(s) {
    const o = k.owner(s);
    if (!o?.alive || s.t > s.lag + 0.22) {
      return k.drop(s);
    }
    k.eyeOf(o, s.p).y -= 0.4 * o.scale;
  },
  draw(s) {
    const o = k.owner(s),
      q = (s.t - s.lag) / 0.22;
    if (!(s.g.visible = q > 0) || !o) {
      return;
    }
    s.g.lookAt(k.aimOf(o, k.V()).add(s.g.position));
    s.g.rotateZ(s.tilt);
    s.g.rotateY((1.7 * ease(q * 1.3) - 0.8) * s.dir);
    s.g.scale.set(s.dir, 1, 1);
    s.g.m.forEach((m, i) => {
      m.material.opacity = (i ? 0.5 : 0.35) * (1 - q * q);
    });
  },
});
// dir 1 = from right to left, -1 = back again. Tilted far it goes up, or down
export const sweep = (p, o, d, s, mine, lag, tilt, dir) => {
  k.add(p.w + '_arc', p.id, mine, o, d, s, { lag, tilt, dir });
  k.smoke(k.muzzle(p, k.V()), { s: 0.09, op: 0.3, life: 0.2 });
};

// Moves that follow each other: a swing within `gap` seconds of the last goes on to the next move, later starts over.
// Each move is { rows: a list of poses, ...whatever fire() wants to know }. Use one chain for fire, look and hold:
//   const SLASH = chain([{ rows, dmg: 18, tilt: .4, dir: 1 }, ...]);
//   fire(p) { const m = SLASH.step(p); ... }    look: { pose: SLASH.pose }    hold: { act: SLASH.act }
export const chain = (moves, gap = 0.8) => {
  let mine = 0;
  return {
    moves,
    step(p) {
      const q = k.state(p),
        t = k.G.time,
        n = q.chainW === p.w && t >= q.chainT && t - q.chainT < gap ? (q.chainN + 1) % moves.length : 0;
      q.chainT = t;
      q.chainW = p.w;
      q.chainN = n;
      if (p.id === k.G.me) {
        mine = n;
      }
      return moves[n];
    },
    pose(v) {
      inHand(v, pose(moves[mine].rows, v.act));
    },
    act: others((o, fresh, was) => {
      if (fresh) {
        o.n = was < gap ? ((o.n || 0) + 1) % moves.length : 0;
      }
      return moves[o.n || 0].rows;
    }),
  };
};

// A blade that lands sticks for a moment and then pulls through. Call bite() where the swing lands, and bitten(v) first thing in look.pose
let stuck = 0;
export const bite = (p, t = 0.05) => {
  if (p.id === k.G.me) {
    stuck = t;
  }
};
export const bitten = (v) => {
  if (stuck > 0) {
    const d = min(stuck, v.dt);
    stuck -= d;
    v.a.act -= d;
    v.act = v.a.act;
  }
};
