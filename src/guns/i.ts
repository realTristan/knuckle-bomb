// Pack i: the monkey that fetches, the swap cannon, the magnet mine, the remote duck and the trampoline.
// Whoever a thing touches is moved by the client that simulates them, harm only comes from the owner's client.
// Loaded by guns/index.ts into MORE. The triggers call fire() on every screen (mine = this page simulates the shooter),
// the view model and other players' hands use look, hold and move, the audio uses sound and sounds.
// Careful: damage, pushes and status only where mine is true; chance only from k.rng(seed), or screens disagree. State of a
// pack that outlives a shot has to be dropped in its clear() (new round, new match). A new weapon also needs its line in
// the .names.ts, its models and, for its numbers, an honest hit (the network guard refuses more).
import { kit as k } from './kit.ts';
import { big } from '../core.ts';
import { bump, ramp, hinge, grow } from './kit.ts';
const { sin, cos, abs, PI, max, min, hypot, atan2, sqrt } = Math;
const G = k.G,
  t1 = k.V(),
  t2 = k.V(),
  t3 = k.V(),
  t4 = k.V(),
  UP = k.V(0, 1, 0);

const fair = (q) => !!q?.alive && !(q.safe > G.time) && !k.riding(q);
const moves = (q) => G.mine(q) || (q.zombie && G.isHost);
const floor = (p, up = 0.4) => G.world?.ground?.(p.x, p.z, p.y + up) ?? 0;
// the floor, or the top of the water
const float = (p) => G.world?.float?.(p.x, p.z, p.y + 0.6) ?? floor(p, 0.6);
const solid = (x, y, z) => !!G.world?.solid?.(x, y, z);
function roomy(p, s = 1) {
  for (const h of [0.3, 1.5, 2.7]) {
    for (const [a, b] of [
      [0, 0],
      [0.55, 0],
      [-0.55, 0],
      [0, 0.55],
      [0, -0.55],
    ]) {
      if (solid(p.x + a * s, p.y + h * s, p.z + b * s)) {
        return false;
      }
    }
  }
  return true;
}
const fling = (q, x, y, z) => {
  q.v.y = max(q.v.y, 0);
  q.ground = false;
  if (q.zombie) {
    q.v.add(t4.set(x, y, z));
  } else {
    k.shove(q, t4.set(x, y, z));
  }
};
function part(g, key, size = 1, y = 0) {
  const m = G.assets.mesh(key);
  m.castShadow = m.receiveShadow = false;
  m.scale.setScalar(size);
  m.position.y = y * size;
  g.add(m);
  return m;
}
const dust = (p, n = 6, c = '#fff6e8', c2 = '#c9b199') =>
  k.burst(k.smoke, p, n, 3, 2, () => ({ s: k.rr(0.16, 0.3), c, c2, life: k.rr(0.25, 0.45) }));
const bits = (p, n, cols, s = 0.12, up = 7) =>
  k.burst(k.cube, p, n, 6, up, (i) => ({ c: cols[i % cols.length], s: k.rr(s * 0.6, s * 1.4), life: k.rr(0.4, 0.9) }));
const streaks = (p, n, c, sp = 12) =>
  k.burst(k.spark, p, n, sp, sp, (i) => ({
    c: i % 3 ? c : '#fff',
    s: k.rr(0.7, 1.4),
    line: 1,
    life: k.rr(0.15, 0.35),
    g: 6,
  }));
// not more than n of mine on the ground or in the air
function only(s, n) {
  const l = k.live.filter((q) => q.type == s.type && q.by == s.by && q !== s);
  for (let i = 0; i <= l.length - n; i++) {
    k.drop(l[i], true);
  }
}
// it was used up: the others lose their copy too. The same message as for shooting something down
function vanish(s) {
  const o = k.owner(s);
  if (s.mine && o) {
    G.send('shot', { id: s.by, w: s.type, o: k.arr(k.eyeOf(o, t3)), d: [0, 0, 1], s: s.seed, x: s.by });
  }
  k.drop(s, true);
}

// ---------- the monkey ----------
const crates = () => G.rules?.crates,
  pows = () => G.powers?.items;
const rain = () => {
  const a = G.chaos?.active;
  return a?.k == 'banana' && a.items ? a : null;
};
// where what it is after is now, or null once it is gone
function where(goal, out) {
  const { kind, key } = goal;
  if (kind == 'crate') {
    const c = crates()?.get(key);
    return c ? out.set(c.x, c.y, c.z) : null;
  }
  if (kind == 'pow') {
    const o = pows()?.get(key);
    return o && G.time >= o.at ? out.copy(o.p) : null;
  }
  if (kind == 'gold') {
    const g = G.rules?.golden;
    return g?.state == 'ground' ? out.copy(g.p) : null;
  }
  if (kind == 'nana') {
    const a = rain();
    if (!a || a.taken[key]) {
      return null;
    }
    const b = a.items[key];
    return out.set(b.x, floor({ x: b.x, y: 60, z: b.z }) + 1, b.z);
  }
  const q = G.target(key);
  return fair(q) ? out.copy(q.p) : null;
}
// things first, so that the host and the thrower see the same. Else the nearest person
function seek(s, o) {
  let best = null,
    top = 13;
  const look = (kind, key, p) => {
    const d = hypot(p.x - s.p.x, p.z - s.p.z);
    // further from the thrower than this and the hosts would not believe it
    if (d < top && abs(p.y - s.p.y) < 7 && p.distanceTo(o.p) < 18) {
      top = d;
      best = { kind, key };
    }
  };
  for (const c of crates()?.values() || []) {
    if (c.t > 2) {
      look('crate', c.i, t1.set(c.x, c.y, c.z));
    }
  }
  for (const i of pows()?.values() || []) {
    if (G.time >= i.at) {
      look('pow', i.i, i.p);
    }
  }
  if (G.rules?.golden?.state == 'ground') {
    look('gold', 0, G.rules.golden.p);
  }
  const a = rain();
  if (a) {
    for (let i = 0; i < a.items.length; i++) {
      if (!a.taken[i] && a.t - a.items[i].t > 1.6) {
        look('nana', i, where({ kind: 'nana', key: i }, t2));
      }
    }
  }
  if (best) {
    return best;
  }
  top = 11;
  for (const q of G.targets()) {
    if (!fair(q) || q.id === s.by || k.friend(s.by, q)) {
      continue;
    }
    const d = hypot(q.p.x - s.p.x, q.p.z - s.p.z);
    if (d < top && abs(q.p.y - s.p.y) < 5 && q.p.distanceTo(o.p) < 24) {
      top = d;
      best = { kind: 'who', key: q.id };
    }
  }
  return best;
}
// the host hands it over
function award(s, o) {
  const { kind, key } = s.goal;
  if (!G.isHost || !where(s.goal, t1)) {
    return;
  }
  if (kind == 'crate') {
    G.send('take', { i: key, id: s.by });
  } else if (kind == 'pow') {
    G.powers?.give?.(key, s.by);
  } else if (kind == 'gold') {
    G.send('golden', { id: s.by, p: k.arr(o.p) });
  } else if (kind == 'nana') {
    G.chaos?.grab?.(key, s.by);
  }
}
const chatter = (s, pitch = 1) => k.sound('monkey_grab', s.p, { pitch });
function cling(s, q) {
  s.state = 2;
  s.goal = { kind: 'who', key: q.id };
  s.t0 = s.t;
  s.next = s.t + 0.25;
  s.yanks = 0;
  chatter(s);
  streaks(s.p, 8, '#ffd21f', 8);
}
// nothing to fetch: it throws a fit, and the fit is loud
function tantrum(s) {
  if (!s.mine) {
    return goHome(s);
  }
  t1.copy(s.p).y += 0.6;
  bits(t1, 24, ['#ffcb1f', '#ffe27a', '#8a5230'], 0.2, 11);
  k.explode(t1, 3, 35, s.by, 'monkey', { knock: 1.4, safe: true });
  vanish(s);
}
function goHome(s) {
  s.state = 3;
  s.goal = null;
  s.g.loot.visible = false;
}
// run along the ground towards a point, hopping over what is in the way
function scamper(s, to, speed, dt) {
  const dx = to.x - s.p.x,
    dz = to.z - s.p.z,
    l = hypot(dx, dz) || 1,
    step = min(l, speed * dt);
  s.yaw = atan2(dx, dz);
  s.p.x += (dx / l) * step;
  s.p.z += (dz / l) * step;
  const y = floor(s.p, 1.6);
  s.p.y = y > s.p.y ? min(y, s.p.y + 14 * dt) : max(y, s.p.y - 16 * dt);
  s.v.set((dx / l) * speed, 0, (dz / l) * speed);
  if ((s.tick -= dt) < 0) {
    s.tick = 0.22;
    dust(s.p, 2);
    k.sound('monkey_step', s.p);
  }
  return l;
}
const monkeyShot = {
  make(g) {
    g.m = part(g, 'monkey.run', 0.95);
    g.loot = part(g, 'monkey.loot', 1.1, 1.3);
  },
  cap: 12,
  stays: 1,
  size: 0.55,
  up: 0.5,
  start(s) {
    s.v.copy(s.d).multiplyScalar(26);
    s.v.y += 3;
    s.life = 9;
    s.r = 0.35;
    s.yaw = atan2(s.d.x, s.d.z);
    s.state = 0;
    s.goal = null;
    s.tick = 0;
    s.g.loot.visible = false;
  },
  step(s, dt) {
    const o = k.owner(s);
    if (!o?.alive || s.t > s.life) {
      dust(s.p, 5);
      return k.drop(s, true);
    }
    if (s.state == 0) {
      // thrown
      s.v.y -= 15 * G.grav * dt;
      const h = k.sweep(s, dt);
      if (h?.pl && fair(h.pl)) {
        return cling(s, h.pl);
      }
      if (h?.wall && h.wall.n.y < 0.5) {
        return k.bounce(s, h.wall.n, 0.2, 0.35);
      }
      if (h || s.t > 1.1) {
        s.state = 1;
        s.p.y = floor(s.p, 0.6);
        s.wait = 0.15;
        chatter(s, 1.25);
        dust(s.p, 4);
      }
      return;
    }
    if (s.state == 1) {
      // looking, then after it
      if ((s.wait -= dt) > 0) {
        return;
      }
      if (!s.goal || !where(s.goal, t2)) {
        s.goal = seek(s, o);
        if (!s.goal) {
          return tantrum(s);
        }
        chatter(s, 1.4);
      }
      const to = where(s.goal, t2);
      if (scamper(s, to, 15, dt) > 1.1) {
        return;
      }
      if (s.goal.kind == 'who') {
        return cling(s, G.target(s.goal.key));
      }
      s.state = 2;
      s.t0 = s.t;
      s.g.loot.visible = true;
      chatter(s);
      streaks(s.p, 8, '#ffd21f', 8);
      return;
    }
    if (s.state == 2 && s.goal.kind == 'who') {
      // holding on and pulling
      const q = G.target(s.goal.key);
      if (!fair(q) || s.t - s.t0 > 1.5 || q.p.distanceTo(o.p) < 3) {
        return goHome(s);
      }
      k.centre(q, s.p).y += 0.55 * q.scale;
      s.v.set(0, 0, 0);
      s.yaw = atan2(o.p.x - q.p.x, o.p.z - q.p.z);
      if (s.mine && s.t >= s.next && s.yanks < 3) {
        s.next = s.t + 0.34;
        s.yanks++;
        t1.copy(o.p).sub(q.p).setY(0).normalize().y = 0.3;
        const last = s.yanks == 3;
        k.hurt(q, last ? 24 : 8, s.by, 'monkey', t1.normalize(), { knock: last ? 22 : 15 });
        chatter(s, 1 + s.yanks * 0.15);
        if (last) {
          G.fx?.pop?.('Bonk', s.p, 34, '#ffd21f', true);
          bits(s.p, 16, ['#ffd21f', '#fff6e6'], 0.16, 9);
        }
      }
      return;
    }
    if (s.state == 2) {
      // dragging a thing back
      if (!where(s.goal, t2)) {
        return goHome(s);
      }
      if (scamper(s, o.p, 13, dt) > 1.6) {
        return;
      }
      award(s, o);
      bits(s.p, 12, ['#ffd21f', '#fff6e6', '#ee2f78']);
      chatter(s, 1.5);
      return k.drop(s, true);
    }
    if (scamper(s, o.p, 16, dt) < 1.4) {
      dust(s.p, 4);
      k.drop(s, true);
    }
  },
  draw(s) {
    const run = s.state == 1 || s.state == 3 || (s.state == 2 && s.goal?.kind != 'who');
    s.g.position.y += run ? abs(sin(s.t * 17)) * 0.22 : 0;
    if (!s.state) {
      s.g.rotation.set(s.t * 12, s.yaw, 0, 'YXZ');
    } else {
      s.g.rotation.set(run ? 0.25 : -0.2 + sin(s.t * 31) * 0.18, s.yaw, sin(s.t * (run ? 17 : 24)) * 0.14, 'YXZ');
    }
    s.g.loot.rotation.z = sin(s.t * 13) * 0.16;
  },
  shot(s) {
    bits(s.p, 10, ['#8a5230', '#f2c48a', '#e3271c']);
    chatter(s, 0.6);
    vanish(s);
  },
};

// ---------- the swap cannon ----------
const swapFx = (p, c) => {
  G.fx?.ring?.(p, 2.4, 0.3, c, 0);
  G.fx?.ring?.(p, 1.5, 0.4, '#fff6e6');
  streaks(p, 14, c);
};
// by its owner. The way somebody looks and what is in the jetpack stay
function place(q, to) {
  if (q.id === G.me && G.player?.teleport) {
    const f = q.fuel,
      a = q.pitch;
    G.player.teleport(to, null);
    q.fuel = f;
    q.pitch = a;
  } else {
    q.p.copy(to);
    q.v.set(0, 0, 0);
  }
  q.ground = false;
}
const swapShot = {
  look: ['swapper.bolt', 'ball8', 0.9],
  cap: 12,
  start(s) {
    s.v.copy(s.d).multiplyScalar(60);
    s.life = 0.6;
    s.r = 0.45;
  },
  step(s, dt) {
    const h = k.sweep(s, dt);
    s.g.quaternion.setFromAxisAngle(t1.copy(s.d), s.t * 22);
    k.spark(s.p, {
      v: t1.set(k.rr(-3, 3), k.rr(-3, 3), k.rr(-3, 3)),
      c: s.n++ % 2 ? '#ff8a1e' : '#39d5ff',
      s: 0.8,
      life: 0.2,
      g: 0,
    });
    if (h?.pl && fair(h.pl)) {
      const q = h.pl,
        me = k.owner(s);
      if (s.mine && me?.alive) {
        const there = q.p.clone(),
          scale = q.scale,
          left = me.p.clone().setY(me.p.y + 0.8);
        k.hurt(q, 5, s.by, 'swapper', UP);
        // a moment later, so that whoever moves the other one still sees me here
        k.after(me, 0.25, () => {
          if (!me.alive || k.riding(me) || !roomy(there, min(scale, me.scale))) {
            return;
          }
          swapFx(k.centre(me, t2), '#39d5ff');
          place(me, there);
          swapFx(k.centre(me, t2), '#ff8a1e');
          k.sound('swapper_swap', me.p, { own: me.id === G.me });
          // they are standing in my old spot by now, and so is a little surprise
          k.after(me, 0.35, () => k.explode(left, 3.5, 45, s.by, 'swapper', { knock: 1.3, safe: true }));
        });
      }
      swapFx(s.p, '#ff8a1e');
      return k.drop(s, true);
    }
    if (h || s.t > s.life) {
      streaks(s.p, 8, '#39d5ff', 8);
      k.sound('swapper_fizz', s.p);
      // a miss still pops
      k.boom(s, 2.6, 25, { safe: true });
    }
  },
};

// ---------- the magnet mine ----------
const PULL = 9,
  LASTS = 2.2;
function arm(s) {
  s.state = 1;
  s.t0 = s.t;
  s.p.y = floor(s.p, 0.5);
  s.v.set(0, 0, 0);
  s.tick = 0;
  only(s, 2);
  k.sound('magnetmine_pull', s.p);
  G.fx?.ring?.(s.p, 3, 0.3, '#ff4f5a', 0);
}
function burstMine(s) {
  t3.copy(s.p).y += 0.6;
  G.fx?.ring?.(t3, PULL, 0.35, '#ff4f5a');
  streaks(t3, 20, '#ffcb1f', 22);
  bits(t3, 18, ['#9aa2b8', '#c3cbe0', '#e3271c', '#4a2f7a'], 0.18, 12);
  if (s.mine) {
    s.p.y += 0.6;
    k.explode(s.p, 6, 70, s.by, 'magnetmine', { knock: 2.1 });
  }
  k.drop(s, true);
}
function drag(s, dt) {
  t3.copy(s.p).y += 1;
  for (const q of G.targets()) {
    if (!fair(q) || !moves(q) || big(q) || k.friend(s.by, q)) {
      continue;
    }
    k.centre(q, t1);
    t2.copy(t3).sub(t1);
    const l = t2.length();
    if (l > PULL) {
      continue;
    }
    let fBy;
    if (q.zombie) {
      fBy = 24;
    } else if (q.id === s.by) {
      fBy = 24;
    } else {
      fBy = 48;
    }
    const f = fBy * (1.1 - l / PULL) * dt;
    q.v.addScaledVector(t2.divideScalar(l || 1), f);
    if (q.ground && !q.zombie) {
      q.v.y = max(q.v.y, 1.6);
    }
    if (l < 1.8) {
      q.v.x *= 1 - min(1, 5 * dt);
      q.v.z *= 1 - min(1, 5 * dt);
    }
    if (!q.zombie) {
      q.ground = false;
    }
  }
  G.props?.tug?.(s.p, PULL, dt);
  if ((s.tick -= dt) > 0) {
    return;
  }
  s.tick = 0.045;
  const a = k.rr(0, 6.28),
    r = k.rr(3, PULL * 0.8);
  t1.set(s.p.x + cos(a) * r, s.p.y + k.rr(0.1, 2.6), s.p.z + sin(a) * r);
  t2.copy(t3).sub(t1).multiplyScalar(2.6);
  const c = ['#9aa2b8', '#ffcb1f', '#c3cbe0', '#a06a3a', '#ff4f5a'][s.n++ % 5];
  k.cube(t1, { v: t2, s: k.rr(0.1, 0.34), c, life: 0.38, g: 0, b: 0 });
  if (s.n % 2) {
    k.spark(t1, { v: t2, s: 1.2, line: 1.3, c: '#ffd0d6', life: 0.3, g: 0 });
  }
  if (s.n % 10 == 0) {
    G.fx?.ring?.(t3, 2.4, 0.25, '#ff4f5a');
  }
}
const mineShot = {
  make(g) {
    g.m = part(g, 'magnetmine.mine', 1.05);
  },
  cap: 14,
  size: 0.6,
  up: 0.3,
  push: 1,
  start(s) {
    s.v.copy(s.d).multiplyScalar(24);
    s.v.y += 4;
    s.life = 6;
    s.r = 0.4;
    s.state = 0;
    s.g.m.scale.setScalar(1.05);
  },
  step(s, dt) {
    if (!s.state) {
      s.v.y -= 22 * G.grav * dt;
      const h = k.sweep(s, dt);
      s.g.rotation.set(s.t * 9, s.t * 4, 0);
      if (h?.pl || h?.veh) {
        s.skip = h.pl?.id;
        s.v.set(0, 2, 0);
      } else if (h?.wall && h.wall.n.y < 0.5) {
        k.bounce(s, h.wall.n, 0.2, 0.35);
      } else if (h || s.t > 1.6) {
        arm(s);
      }
      return;
    }
    // a blast or the boom box can lift it again
    s.p.y = max(floor(s.p, 0.5), s.p.y - 12 * dt);
    drag(s, dt);
    if (s.t - s.t0 >= LASTS) {
      burstMine(s);
    }
  },
  draw(s) {
    if (!s.state) {
      return;
    }
    const u = (s.t - s.t0) / LASTS,
      w = sin(s.t * (20 + u * 45)) * 0.06 * u;
    s.g.rotation.set(w, s.t * u * 7, w);
    s.g.m.scale.setScalar(1.05 * (1 + 0.18 * u + abs(w)));
  },
  shot(s) {
    burstMine(s);
  },
};

// ---------- the remote duck ----------
const SPEED = 11;
let wired = false;
// where somebody else's duck is comes in ten times a second
function wire() {
  if (wired) {
    return;
  }
  wired = true;
  G.on('drone', (d, from) => {
    if (G.players.get(d.id)?.owner !== from) {
      return;
    }
    const s = k.live.find((q) => q.type == 'duck' && !q.mine && q.by === d.id && q.seed === d.s);
    if (s) {
      s.to ||= k.V();
      s.to.fromArray(d.p);
      s.yaw2 = d.y;
    }
  });
}
const quack = (s, pitch = 1) => k.sound('duck_quack', s.p, { own: s.by === G.me, pitch });
function release(s) {
  if (!s.drive) {
    return;
  }
  if (G.drone === s.drive) {
    G.drone = null;
    G.thirdPerson = false;
    const o = k.owner(s);
    if (o) {
      o.third = false;
    }
  }
  s.drive = null;
}
// my keys and mouse move the duck and not me. I stand there and can be hit
function drive(s) {
  s.drive = {
    take(I) {
      s.yaw -= I.lookX || 0;
      s.look = k.clamp(s.look + (I.lookY || 0), -0.9, 0.45);
      s.fwd = I.fwd || 0;
      s.side = I.strafe || 0;
      if (I.jumpHit || I.jump) {
        s.hop = true;
      }
      if (!I.fire) {
        s.armed = true;
      } else if (s.armed) {
        s.pull = true;
      }
      I.fwd = I.strafe = I.lookX = I.lookY = 0;
      I.fling =
        I.flingHit =
        I.fire =
        I.fireHit =
        I.alt =
        I.jump =
        I.jumpHit =
        I.jet =
        I.slide =
        I.slideHit =
        I.use =
        I.useHit =
        I.power =
        I.powerHit =
        I.reload =
        I.reloadHit =
          false;
      const o = k.owner(s);
      if (o) {
        o.third = true;
      }
      G.thirdPerson = true;
    },
    camera(cam) {
      const c = cos(s.look);
      t1.set(-sin(s.yaw) * c, sin(s.look), -cos(s.yaw) * c);
      t2.copy(s.p).y += 0.9;
      t3.copy(t1).multiplyScalar(-3.8);
      t3.y += 1.1;
      const l = t3.length(),
        h = k.rayWorld(t2, t3.divideScalar(l), l);
      cam.position.copy(t2).addScaledVector(t3, h.kind == 'none' ? l : max(0.3, h.t - 0.25));
      cam.lookAt(t4.copy(t2).addScaledVector(t1, 4));
    },
  };
  G.drone = s.drive;
}
// a bot's duck finds its own way
function think(s, dt) {
  if ((s.think -= dt) < 0) {
    s.think = 0.3;
    s.prey = k.prey(s.p, s.by, 60)?.id;
  }
  const q = G.target(s.prey);
  s.fwd = q?.alive ? 1 : 0.4;
  s.side = 0;
  if (!q?.alive) {
    return;
  }
  const a = atan2(s.p.x - q.p.x, s.p.z - q.p.z);
  s.yaw += atan2(sin(a - s.yaw), cos(a - s.yaw)) * min(1, dt * 6);
  if (hypot(s.v.x, s.v.z) < SPEED * 0.4 || (q.p.y > s.p.y + 1.5 && hypot(q.p.x - s.p.x, q.p.z - s.p.z) < 5)) {
    s.hop = true;
  }
  if (s.t > 0.6 && q.p.distanceTo(s.p) < 2.2) {
    s.pull = true;
  }
}
function bang(s) {
  t3.copy(s.p).y += 0.4;
  k.burst(k.cube, t3, 16, 7, 12, (i) => ({
    c: i % 4 ? '#ffd21f' : '#fff6e6',
    s: k.rr(0.1, 0.24),
    life: k.rr(0.8, 1.6),
    g: 9,
    drag: 1.5,
  }));
  quack(s, 0.55);
  if (s.mine) {
    s.p.y += 0.4;
    k.explode(s.p, 4.5, 85, s.by, 'duck');
  }
  k.drop(s, true);
}
const duckShot = {
  make(g) {
    g.m = part(g, 'duck.bird', 1.15);
  },
  cap: 10,
  size: 0.6,
  up: 0.4,
  start(s) {
    wire();
    s.life = 12;
    s.r = 0.4;
    s.v.set(0, 0, 0);
    s.yaw = atan2(-s.d.x, -s.d.z);
    s.look = -0.15;
    s.fwd = s.side = 0;
    s.armed = s.pull = s.hop = false;
    s.to = null;
    s.drive = null;
    s.think = 0;
    s.send = 0;
    s.say = 1;
    t1.set(-sin(s.yaw), 0, -cos(s.yaw)).add(s.p);
    if (!solid(t1.x, t1.y - 1, t1.z)) {
      s.p.copy(t1);
    }
    s.p.y -= 1.2;
    if (s.mine) {
      for (const q of k.live.filter((q) => q !== s && q.type == 'duck' && q.by == s.by)) {
        vanish(q);
      } // one duck each
      if (s.by === G.me && G.me !== 'lk') {
        drive(s);
        G.ui?.toast?.('Fire to go boom', '#ffd21f');
      }
    }
    quack(s);
  },
  step(s, dt) {
    const o = k.owner(s);
    if (!o?.alive) {
      dust(s.p, 5);
      return s.mine ? vanish(s) : k.drop(s, true);
    }
    if ((s.say -= dt) < 0) {
      s.say = k.rr(0.9, 1.6);
      quack(s, k.rr(0.9, 1.25));
    }
    if (!s.mine) {
      if (s.to) {
        s.p.lerp(s.to, min(1, dt * 12));
        s.yaw += atan2(sin(s.yaw2 - s.yaw), cos(s.yaw2 - s.yaw)) * min(1, dt * 12);
      }
      if (s.t > s.life + 0.5) {
        k.drop(s, true);
      }
      return;
    }
    if (!s.drive) {
      think(s, dt);
    }
    const f = s.fwd,
      r = s.side,
      m = SPEED / max(1, hypot(f, r));
    s.v.x = (-sin(s.yaw) * f + cos(s.yaw) * r) * m;
    s.v.z = (-cos(s.yaw) * f - sin(s.yaw) * r) * m;
    s.v.y -= 24 * G.grav * dt;
    s.p.addScaledVector(s.v, dt);
    const c = G.world?.collide?.(s.p, 0.4, 0.8, s.v),
      y = float(s.p);
    let ground = c?.ground;
    if (s.p.y <= y + 0.02) {
      s.p.y = y;
      if (s.v.y < 0) {
        s.v.y = 0;
      }
      ground = true;
    }
    if (s.hop && ground) {
      s.v.y = 9;
      quack(s, 1.5);
      dust(s.p, 4);
    }
    s.hop = false;
    if ((f || r) && ground && s.n++ % 4 == 0) {
      const wet = G.world?.map?.deep && s.p.y < G.world.map.deep;
      k.smoke(s.p, { s: 0.16, c: wet ? '#ffffff' : '#fff6e8', c2: wet ? '#8fdcf5' : '#c9b199', life: 0.3 });
    }
    if (G.online && (s.send -= dt) < 0) {
      s.send = 0.1;
      G.send('drone', { id: s.by, p: k.arr(s.p), y: +s.yaw.toFixed(2), s: s.seed });
    }
    const lost = G.world?.hazard?.(s.p.x, s.p.y + 0.02, s.p.z) === 'void';
    if (s.pull || lost || s.t > s.life) {
      bang(s);
    }
  },
  draw(s) {
    const go = s.to ? s.p.distanceTo(s.to) > 0.1 : !!(s.fwd || s.side);
    s.g.position.y += go ? abs(sin(s.t * 15)) * 0.1 : sin(s.t * 3) * 0.03;
    s.g.rotation.set(0, s.yaw + PI, go ? sin(s.t * 15) * 0.18 : 0);
    const left = s.life - s.t;
    s.g.m.scale.setScalar(1.15 * (left < 2 ? 1 + 0.1 * abs(sin(s.t * 20)) : 1));
    if (Math.random() < 0.3) {
      k.spark(t1.set(s.p.x, s.p.y + 0.95, s.p.z), {
        v: t2.set(k.rr(-2, 2), k.rr(1, 4), k.rr(-2, 2)),
        c: '#ffe27a',
        s: 0.5,
        life: 0.18,
      });
    }
  },
  shot(s) {
    bang(s);
  },
  end: release,
};

// ---------- the trampoline ----------
const boing = (s, own, pitch = 1) => {
  s.sq = G.time;
  k.sound('trampo_boing', s.p, { own, pitch });
};
const padShot = {
  make(g) {
    g.pad = part(g, 'trampo.pad', 1.1);
    g.mat = part(g, 'trampo.mat', 1.1);
  },
  cap: 12,
  stays: 1,
  size: 1.2,
  up: 0.3,
  start(s) {
    s.v.copy(s.d).multiplyScalar(24);
    s.v.y += 4;
    s.life = 5;
    s.r = 0.45;
    s.state = 0;
    s.yaw = atan2(s.d.x, s.d.z);
    s.next = new Map();
    s.sq = -9;
  },
  step(s, dt) {
    if (!s.state) {
      s.v.y -= 20 * G.grav * dt;
      const h = k.sweep(s, dt);
      s.g.rotation.set(s.t * 8, s.yaw, 0, 'YXZ');
      if (h?.pl || h?.veh) {
        t1.copy(s.v).normalize().y += 0.7;
        if (s.mine) {
          if (h.pl) {
            k.hurt(h.pl, 12, s.by, 'trampo', t1.normalize(), { knock: 24 });
          } else {
            k.hurtVehicle(h.veh, 12, s.by, 'trampo');
          }
        }
        boing(s, false, 1.3);
        s.skip = h.pl?.id;
        s.v.set(-s.v.x * 0.1, 5, -s.v.z * 0.1);
      } else if (h?.wall) {
        if (h.wall.n.y > 0.5) {
          s.state = 1;
          s.t = 0;
          s.life = 12;
          s.v.set(0, 0, 0);
          s.p.y = floor(s.p);
          only(s, 2);
          boing(s, false, 0.8);
          dust(s.p, 8);
          G.fx?.ring?.(s.p, 2.6, 0.3, '#ffcb1f', 0);
        } else {
          k.bounce(s, h.wall.n, 0.3, 0.5);
        }
      } else if (s.t > s.life) {
        k.drop(s, true);
      }
      return;
    }
    const y = floor(s.p);
    s.p.y = s.p.y > y + 0.02 ? max(y, s.p.y - 10 * dt) : y;
    if (s.t > s.life) {
      dust(s.p, 10);
      bits(s.p, 20, ['#2f6df6', '#ffcb1f', '#c3cbe0'], 0.18, 12);
      boing(s, false, 0.6);
      s.p.y += 0.5;
      return k.boom(s, 3.5, 35, { safe: true, knock: 2 });
    }
    for (const q of G.targets()) {
      const dy = q.p.y - s.p.y;
      if (
        !fair(q) ||
        s.next.get(q.id) > G.time ||
        hypot(q.p.x - s.p.x, q.p.z - s.p.z) > 1.45 + q.r * q.scale * 0.4 ||
        dy < -0.4 ||
        dy > 1 ||
        q.v.y > 4
      ) {
        continue;
      }
      s.next.set(q.id, G.time + 0.5);
      boing(s, q.id === G.me);
      bits(t1.copy(s.p).setY(s.p.y + 0.6), 6, ['#ffcb1f', '#fff6e6']);
      if (moves(q)) {
        q.fuel = 1;
        fling(q, 0, 23, 0);
      }
      if (s.mine && q.id !== s.by) {
        k.hurt(q, 15, s.by, 'trampo', UP);
      }
    }
    // rockets and the like that fall on it go back the way they came
    t1.copy(s.p).y += 0.8;
    k.sendBack?.(t1, 1.9, s.by, (q) => {
      boing(s, false, 1.6);
      streaks(q.p, 10, '#ffe14a');
    });
  },
  draw(s) {
    if (!s.state) {
      s.g.scale.setScalar(0.6);
      return;
    }
    const a = G.time - s.sq,
      w = a < 1 ? sin(a * 28) * Math.exp(-a * 5) : 0,
      open = min(1, s.t * 6);
    s.g.rotation.set(0, s.yaw, 0);
    s.g.scale.setScalar(0.6 + 0.4 * open + bump(open, 0.4, 1) * 0.2);
    s.g.mat.position.y = -w * 0.35;
    s.g.pad.scale.y = 1.1 * (1 - abs(w) * 0.25);
    // about to fold up
    if (s.t > s.life - 1.5) {
      s.g.rotation.z = sin(s.t * 40) * 0.04;
    }
  },
};
// bullets that land on a pad go back to whoever fired. Gives how far the bullet got, or null
function mirror(p, o, d, reach, dmg, mine) {
  let best = reach,
    hit = false;
  for (const s of k.live) {
    if (s.type != 'trampo' || !s.state || s.by === p.id) {
      continue;
    }
    // a low dome: the height counts more than once
    const x = o.x - s.p.x,
      y = (o.y - s.p.y - 0.4) * 1.5,
      z = o.z - s.p.z,
      dy = d.y * 1.5;
    const a = d.x * d.x + dy * dy + d.z * d.z,
      b = x * d.x + y * dy + z * d.z,
      q = b * b - a * (x * x + y * y + z * z - 2.25);
    if (q < 0) {
      continue;
    }
    const t = (-b - sqrt(q)) / a;
    if (t > 1 && t < best) {
      best = t;
      hit = s;
    }
  }
  if (!hit) {
    return null;
  }
  const at = k.V().copy(o).addScaledVector(d, best);
  boing(hit, false, 1.8);
  streaks(at, 5, '#ffe14a', 8);
  G.fx?.tracer?.(at, o, '#ffe14a', 0.8);
  if (mine) {
    k.hurt(p, dmg, p.id, p.w, k.V().copy(d).negate());
  }
  return best;
}

// ---------- shared looks ----------
const held = (p, load, x = {}) => ({ s: 0.34, p, m: [0.1, 0.7], fl: 0, one: 1, load, ...x });
const toss = (type) => (p, o, d, s, mine) => {
  k.toss(type, p, o, d, s, mine);
  if (mine) {
    k.kickBack(p, d, 1.5);
  }
};

export default {
  // ---- a tiny monke on a mission
  monkey: {
    cd: 1.3,
    clip: 3,
    rel: 1.8,
    kick: 5,
    shake: 0.05,
    punch: 0.15,
    range: 28,
    speed: 26,
    hit: 24,
    total: 60,
    push: 22,
    boom: 3,
    stand: 'glove',
    ups: ['clip hands', 'knock quick', 'feet fuel', 'tough mend', 'draw rush'],
    fire: toss('monkey'),
    shots: { monkey: monkeyShot },
    look: held(
      [0.46, -0.44, -0.82],
      (t, v) => {
        const b = bump(t);
        v.o.y -= 0.35 * b;
        v.o.rz += 0.2 * sin(t * 25) * b;
        v.o.rx += 0.5 * bump(t, 0.5, 0.9);
      },
      {
        inspect(v, q, e) {
          v.o.x -= 0.25 * e;
          v.o.y += 0.12 * e;
          v.o.ry += (2.6 + 0.25 * sin(q * 14)) * e;
          v.o.rz += 0.18 * sin(q * 9) * e;
        },
      },
    ),
    hold: { p: [-0.4, 1.05, 0.35], s: 0.55, k: 1.6, one: 1 },
    move(b, m) {
      let here;
      if (m.k >= 0) {
        here = ramp(m.k, 0.45, 0.85);
      } else if (m.act < 0.12) {
        here = 0;
      } else {
        here = ramp(m.act, 0.3, 0.7);
      }
      grow(b.pal, here, 0, 0.1, 0.5);
      b.pal.position.y += abs(sin(m.t * 4)) * 0.025;
      grow(b.tail, here, 0, 0.1, 0.5);
      b.tail.rotation.y = sin(m.t * 5) * 0.18;
      b.tail.position.x -= 0.5 * here * sin(b.tail.rotation.y);
    },
    // ooh ooh aah, and off it goes
    sound({ take, dip }) {
      take(
        'monkey',
        0.7,
        (p) => {
          p.say('uuaa', [430, 760, 520, 900], 0.42, 1, { size: 0.6, rough: 0.5 });
          p.say('iiaa', [900, 1200, 800], 0.24, 0.6, { dl: 0.38, size: 0.55 });
          p.noise('bandpass', 500, 2600, 0.3, 0.9, { a: 0.04 });
          p.struck('rubber', 240, 0.7);
          p.spring(310, 0.25, 0.3, { dl: 0.05 });
        },
        0.9,
      );
      dip(0.6, 0.2);
    },
    sounds: {
      reload({ take }) {
        take(
          'monkey_reload',
          1.4,
          (p) => {
            for (const [t, f] of [
              [0, 520],
              [0.2, 610],
              [0.4, 480],
              [0.95, 800],
            ]) {
              p.say('uu', [f, f * 1.4], 0.14, 0.7, { dl: t, size: 0.6 });
            }
            p.struck('skin', 260, 0.6, { dl: 0.7 });
            p.struck('log', 420, 0.5, { dl: 0.85 });
          },
          0.2,
        );
      },
      grab({ take }) {
        take(
          'monkey_grab',
          0.45,
          (p) => {
            p.say('iiaaii', [1000, 1500, 900, 1400], 0.3, 1, { size: 0.55, rough: 0.6 });
            p.struck('log', 380, 0.5);
          },
          0.5,
        );
      },
      step({ take }) {
        take(
          'monkey_step',
          0.12,
          (p) => {
            p.struck('skin', 300, 0.6);
            p.noise('lowpass', 900, 300, 0.05, 0.5);
          },
          0.14,
        );
      },
    },
    limits: { loud: 0.36, reach: 20, extra: 1.2, feel: 'blunt' },
    duel: 1,
    bot: { arc: [15, 3], min: 4 },
    puff: { c: '#fff6e8', d: '#c9b199', v: 8, n: 4, s: 0.18, g: 3, life: 0.4, wide: 2 },
  },

  // ---- where you were, there I am
  swapper: {
    cd: 1.2,
    clip: 2,
    rel: 2.2,
    kick: 9,
    shake: 0.07,
    punch: 0.22,
    range: 34,
    speed: 60,
    hit: 45,
    total: 50,
    boom: 3.5,
    stand: 'freeze',
    ups: ['clip hands', 'quick feet', 'fuel mend', 'tough draw', 'rush over'],
    fire(p, o, d, s, mine) {
      k.toss('swapper', p, o, d, s, mine);
      swapFx(k.muzzle(p, t2), '#39d5ff');
      if (mine) {
        k.kickBack(p, d, 2);
      }
    },
    shots: { swapper: swapShot },
    // whoever was hit goes to where the shooter is
    onHit(p, d, by) {
      if (!by || d.by === d.to || !p.alive || p.safe > G.time || k.riding(p) || !roomy(by.p, min(p.scale, by.scale))) {
        return;
      }
      swapFx(k.centre(p, t2), '#ff8a1e');
      place(p, t1.copy(by.p));
      swapFx(k.centre(p, t2), '#39d5ff');
      k.sound('swapper_swap', p.p, { own: p.id === G.me });
    },
    look: {
      s: 0.33,
      p: [0.46, -0.45, -0.85],
      m: [0.14, 1.65],
      fl: 0,
      load(t, v) {
        const b = bump(t);
        v.o.rx += 0.4 * b;
        v.o.rz -= 0.5 * bump(t, 0.2, 0.8);
        v.lh.z += 0.45 * b;
        v.lh.y += 0.15 * b;
        v.o.y -= 0.04 * bump(t, 0.75, 0.9);
      },
      inspect(v, q, e) {
        v.o.ry += 0.9 * e;
        v.o.x -= 0.2 * e;
        v.o.rz += (0.4 + sin(q * 8) * 0.1) * e;
        v.lh.y -= 0.4 * e;
      },
    },
    hold: { p: [-0.34, 0.94, 0.35], s: 0.62, k: 2 },
    move(b, m) {
      b.spin =
        (b.spin || 0) + m.dt * (3 + (m.act < 0.8 ? (1 - m.act / 0.8) * 30 : 0) + (m.k >= 0 ? bump(m.k) * 22 : 0));
      hinge(b.rotor, 'z', b.spin, 0, 0.14, 1.14);
    },
    // vwip one way, vwop the other, at the same time
    sound({ take, dip }) {
      take(
        'swapper',
        0.6,
        (p) => {
          p.tone('sawtooth', 180, 1600, 0.28, 0.55, { lp: 2800 });
          p.tone('square', 1600, 180, 0.28, 0.3, { lp: 2200 });
          p.tone('sine', 90, 45, 0.3, 1);
          p.noise('highpass', 5000, 1500, 0.12, 0.6);
          p.struck('glass', 980, 0.7, { dl: 0.02 });
          p.tone('triangle', 600, 1900, 0.22, 0.3, { dl: 0.18, flut: [40, 0.9] });
        },
        0.95,
      );
      dip(0.5, 0.25);
    },
    sounds: {
      reload({ take }) {
        take(
          'swapper_reload',
          1.9,
          (p) => {
            p.part('magout', 0.7);
            p.tone('sine', 220, 880, 0.7, 0.35, { dl: 0.35, flut: [13, 0.8] });
            p.tone('sine', 880, 220, 0.7, 0.3, { dl: 0.35, flut: [17, 0.8] });
            p.part('mag', 0.8, { dl: 1.25 });
            p.struck('glass', 1300, 0.6, { dl: 1.5 });
          },
          0.18,
        );
      },
      swap({ take }) {
        take(
          'swapper_swap',
          0.7,
          (p) => {
            p.tone('sine', 1500, 120, 0.25, 0.7);
            p.tone('sine', 120, 1500, 0.25, 0.6, { dl: 0.14 });
            p.noise('bandpass', 300, 3500, 0.22, 0.8);
            p.struck('rubber', 150, 1, { dl: 0.36 });
            p.struck('glass', 700, 0.5, { dl: 0.38 });
          },
          0.6,
        );
      },
      fizz({ take }) {
        take(
          'swapper_fizz',
          0.25,
          (p) => {
            p.noise('highpass', 6000, 2000, 0.18, 0.8);
            p.tone('square', 900, 200, 0.14, 0.3);
          },
          0.25,
        );
      },
    },
    limits: { loud: 0.38, reach: 22, extra: 1.5, feel: 'zap' },
    duel: 1,
    bot: { min: 6 },
    puff: { c: '#39d5ff', d: '#ff8a1e', v: 16, n: 6, s: 0.16, g: 0, life: 0.35, wide: 2, star: 1 },
  },

  // ---- everybody come here. Now go away
  magnetmine: {
    cd: 0.9,
    clip: 2,
    rel: 2.4,
    kick: 7,
    shake: 0.08,
    punch: 0.2,
    range: 26,
    speed: 24,
    hit: 70,
    total: 70,
    push: 28,
    boom: 6,
    stand: 'jam',
    fire: toss('magnetmine'),
    shots: { magnetmine: mineShot },
    look: held(
      [0.46, -0.46, -0.84],
      (t, v) => {
        const b = bump(t);
        v.o.y -= 0.5 * b;
        v.o.rx -= 0.5 * b;
        v.o.ry += ramp(t, 0.25, 0.85) * PI * 2;
        v.o.y += 0.12 * bump(t, 0.8, 1);
      },
      {
        inspect(v, q, e) {
          v.o.x -= 0.22 * e;
          v.o.y += 0.14 * e;
          v.o.rx += 0.9 * e;
          v.o.ry += sin(q * 6) * 0.5 * e;
        },
      },
    ),
    hold: { p: [-0.4, 1, 0.38], s: 0.55, k: 1.6, one: 1 },
    move(b, m) {
      let here;
      if (m.k >= 0) {
        here = ramp(m.k, 0.45, 0.85);
      } else if (m.act < 0.1) {
        here = 0;
      } else {
        here = ramp(m.act, 0.25, 0.55);
      }
      grow(b.puck, here, 0, 0.1, 0.5);
      b.puck.position.y += 0.25 * bump(here, 0.2, 1);
      grow(b.lamp, here * (sin(m.t * 6) > 0.6 ? 1.35 : 1), 0, 0.1, 0.5);
    },
    // chunk, and it hums
    sound({ take, dip }) {
      take(
        'magnetmine',
        0.5,
        (p) => {
          p.struck('steel', 210, 1, { d: 1.4 });
          p.struck('tin', 95, 0.8);
          p.noise('lowpass', 1600, 200, 0.14, 1);
          p.tone('sawtooth', 70, 140, 0.3, 0.45, { lp: 900 });
          p.part('clack', 0.8, { size: 1.6 });
        },
        0.85,
      );
      dip(0.6, 0.18);
    },
    sounds: {
      reload({ take }) {
        take(
          'magnetmine_reload',
          2,
          (p) => {
            p.part('magout', 0.7, { size: 1.3 });
            p.struck('steel', 300, 0.5, { dl: 0.5 });
            p.struck('steel', 420, 0.6, { dl: 0.8 });
            p.tone('square', 1200, 1200, 0.06, 0.25, { dl: 1.3 });
            p.tone('square', 1600, 1600, 0.08, 0.25, { dl: 1.45 });
            p.part('mag', 0.8, { dl: 1.6 });
          },
          0.2,
        );
      },
      pull({ take }) {
        take(
          'magnetmine_pull',
          2.3,
          (p) => {
            p.tone('sawtooth', 48, 260, 2.2, 0.7, { lp: 1100, a: 0.15, stay: 0.9, flut: [19, 0.9] });
            p.tone('sine', 300, 1900, 2.2, 0.3, { a: 0.4, stay: 0.9, vib: [11, 60] });
            p.noise('bandpass', 200, 2800, 2.2, 0.6, { a: 1.2 });
            for (let i = 0, t = 0.2; t < 2.15; i++, t += max(0.07, 0.34 - i * 0.035)) {
              p.struck(i % 2 ? 'tin' : 'steel', 500 + i * 60, 0.45, { dl: t });
            }
          },
          0.6,
        );
      },
      boom({ take }) {
        take(
          'magnetmine_boom',
          1,
          (p) => {
            p.drop(46, 1, 0.5, { dirt: 4 });
            p.spring(90, 0.6, 0.7, { gap: 0.06 });
            p.struck('steel', 130, 1, { d: 1.8 });
            p.drops('tin', 520, 7, 0.7, { dl: 0.1, gap: 0.08 });
          },
          0.45,
        );
      },
    },
    limits: { loud: 0.36, reach: 24, extra: 3.5, feel: 'heavy' },
    duel: 1,
    bot: { arc: [18, 4], min: 6 },
    puff: { c: '#fff6e8', d: '#ff4f5a', v: 9, n: 4, s: 0.2, g: 4, life: 0.4, wide: 2 },
  },

  // ---- quack
  duck: {
    cd: 1,
    clip: 1,
    rel: 4,
    kick: 3,
    shake: 0.04,
    punch: 0.1,
    range: 40,
    speed: 11,
    hit: 85,
    total: 85,
    boom: 4.5,
    stand: 'toaster',
    fire(p, o, d, s, mine) {
      k.add('duck', p.id, mine, o, d, s);
      dust(k.muzzle(p, t2), 4, '#fff6e6', '#ffd21f');
    },
    shots: { duck: duckShot },
    look: {
      s: 0.34,
      p: [0.04, -0.47, -0.86],
      m: [0.3, 0.6],
      fl: 0,
      load(t, v) {
        const b = bump(t);
        v.o.y -= 0.12 * b;
        v.o.rx -= 0.25 * b;
        v.o.rz += sin(t * 40) * 0.03 * bump(t, 0.7, 1);
      },
      inspect(v, q, e) {
        v.o.y += 0.14 * e;
        v.o.ry += sin(q * 6) * 0.7 * e;
        v.o.rx += 0.35 * e;
      },
    },
    hold: { p: [0, 0.98, 0.45], s: 0.6, k: 1.5 },
    move(b, m) {
      // the next one climbs on
      let here;
      if (m.k >= 0) {
        here = ramp(m.k, 0.72, 0.95);
      } else if (m.act < 0.15) {
        here = 0;
      } else {
        here = 1;
      }
      grow(b.pal, here, 0, 0.15, 0.44);
      b.pal.position.y += 0.35 * bump(here, 0.2, 1) + abs(sin(m.t * 3)) * 0.02;
      hinge(b.stick, 'x', sin(m.t * 9) * (m.k >= 0 && m.k < 0.7 ? 0.3 : 0.05), 0, 0.17, 0.24);
    },
    // a fat squeaky quack and a little motor
    sound({ take, dip }) {
      take(
        'duck',
        0.8,
        (p) => {
          p.say('ae', [520, 390], 0.22, 1, { size: 0.7, rough: 0.9 });
          p.say('ae', [600, 420], 0.2, 0.8, { dl: 0.24, size: 0.7, rough: 0.9 });
          p.tone('sawtooth', 90, 210, 0.55, 0.35, { lp: 1400, flut: [34, 0.9], dl: 0.1 });
          p.part('click', 0.8);
          p.struck('rubber', 520, 0.6);
        },
        0.85,
      );
      dip(0.75, 0.15);
    },
    sounds: {
      reload({ take }) {
        take(
          'duck_reload',
          2,
          (p) => {
            p.part('hinge', 0.6);
            p.tone('sine', 700, 1500, 0.15, 0.35, { dl: 0.5 });
            p.struck('rubber', 600, 0.7, { dl: 1.35 });
            p.say('ae', [700, 500], 0.16, 0.6, { dl: 1.55, size: 0.6, rough: 0.8 });
            p.part('click', 0.7, { dl: 1.8 });
          },
          0.2,
        );
      },
      quack({ take }) {
        take(
          'duck_quack',
          0.3,
          (p) => {
            p.say('ae', [560, 380], 0.2, 1, { size: 0.65, rough: 0.9 });
            p.struck('rubber', 480, 0.35);
          },
          0.4,
        );
      },
      boom({ take }) {
        take(
          'duck_boom',
          1.1,
          (p) => {
            p.say('aaee', [300, 900, 250, 120], 0.7, 1, { size: 0.9, rough: 1 });
            p.drop(55, 1, 0.45, { dirt: 3 });
            p.drops('rubber', 640, 6, 0.5, { dl: 0.2, gap: 0.09 });
            p.tone('sine', 1400, 300, 0.5, 0.25, { dl: 0.15 });
          },
          0.4,
        );
      },
    },
    limits: { loud: 0.34, reach: 20, extra: 1.6, feel: 'wet' },
    duel: 1,
    bot: { long: 1 },
    puff: { c: '#fff6e6', d: '#ffd21f', v: 6, n: 4, s: 0.16, g: 2, life: 0.4, wide: 2 },
  },

  // ---- up you go
  trampo: {
    cd: 0.9,
    clip: 2,
    rel: 2,
    kick: 14,
    shake: 0.14,
    punch: 0.35,
    range: 24,
    speed: 24,
    hit: 15,
    total: 60,
    push: 24,
    boom: 3.5,
    stand: 'rpg',
    ups: ['clip hands', 'knock quick', 'feet fuel', 'tough mend', 'draw rush'],
    fire(p, o, d, s, mine) {
      k.toss('trampo', p, o, d, s, mine);
      dust(k.muzzle(p, t2), 6, '#ffffff', '#bcd4ff');
      if (mine) {
        k.kickBack(p, d, p.ground ? 3 : 7);
      }
    },
    shots: { trampo: padShot },
    mirror,
    look: {
      s: 0.32,
      p: [0.5, -0.47, -0.88],
      m: [0.18, 1.5],
      fl: 0,
      // stuff the next one in
      load(t, v) {
        const b = bump(t);
        v.o.rx += 0.55 * b;
        v.o.y -= 0.08 * b + 0.07 * bump(t, 0.65, 0.8);
        v.lh.z += 0.75 * bump(t, 0.1, 0.9);
        v.lh.y += 0.3 * bump(t, 0.1, 0.9);
        v.o.rz += 0.15 * sin(t * 30) * bump(t, 0.6, 0.9);
      },
      inspect(v, q, e) {
        v.o.x -= 0.22 * e;
        v.o.y += 0.1 * e;
        v.o.ry += (1.1 + 0.2 * sin(q * 7)) * e;
        v.lh.y -= 0.45 * e;
      },
    },
    hold: { p: [-0.36, 0.96, 0.3], s: 0.66, k: 2.2 },
    move(b, m) {
      let here;
      if (m.k >= 0) {
        here = ramp(m.k, 0.45, 0.75);
      } else if (m.act < 0.1) {
        here = 0;
      } else {
        here = ramp(m.act, 0.35, 0.6);
      }
      grow(b.pad, here, 0, 0.18, 1.38);
      b.pad.position.z += 0.3 * bump(here, 0.3, 1) + sin(m.t * 4) * 0.008;
    },
    // foomp, sproing
    sound({ take, dip }) {
      take(
        'trampo',
        0.7,
        (p) => {
          p.noise('lowpass', 2200, 200, 0.2, 1.4, { a: 0.003 });
          p.struck('tin', 130, 0.8, { d: 1.4 });
          p.spring(105, 0.45, 1, { gap: 0.06 });
          p.tone('sine', 110, 55, 0.22, 1);
          p.tone('triangle', 260, 780, 0.18, 0.4, { dl: 0.07, flut: [46, 0.8] });
        },
        1,
      );
      dip(0.5, 0.25);
    },
    sounds: {
      reload({ take }) {
        take(
          'trampo_reload',
          1.8,
          (p) => {
            p.part('hinge', 0.6, { size: 1.4 });
            for (const [t, f] of [
              [0.35, 180],
              [0.55, 220],
              [0.75, 270],
            ]) {
              p.spring(f, 0.18, 0.5, { dl: t });
            }
            p.struck('rubber', 110, 1, { dl: 1.25 });
            p.part('clack', 0.8, { dl: 1.5 });
          },
          0.18,
        );
      },
      boing({ take }) {
        take(
          'trampo_boing',
          0.9,
          (p) => {
            p.struck('rubber', 90, 1.2, { d: 2 });
            p.spring(140, 0.7, 1, { gap: 0.07 });
            p.tone('sine', 150, 620, 0.22, 0.8, { a: 0.01 });
            p.tone('triangle', 620, 330, 0.35, 0.35, { dl: 0.2, vib: [14, 50] });
          },
          0.6,
        );
      },
    },
    limits: { loud: 0.3, reach: 20, extra: 1.6, feel: 'blunt' },
    duel: 1,
    bot: { arc: [18, 3], min: 4 },
    puff: { c: '#ffffff', d: '#bcd4ff', v: 18, n: 5, s: 0.26, g: 5, life: 0.55, wide: 2.5 },
  },
};
