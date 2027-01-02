// What there is to do. Each type: setup(S), step(S, dt, me), and perhaps die(S, d).
// S is the running mission: m, X, places, n of `of` done, target for the arrow, win(), lose(why).
// Near the end each mission turns on you: TWISTS, which one and its line are in missions.js
//
// variants/adventure.ts calls GOALS[type].setup once and step every frame, TWISTS near the end.
// A new goal type: GOALS here, its words in WHAT (missions.ts) and its use in MISSIONS.
import { G, V } from '../core.ts';
import { banana, crate, hoop, plinth, statue, mark } from './models.ts';
import { makeBoss } from './boss.ts';
import type { HitInfo } from '../types/adventure.ts';

const tmp = V();
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// n places far from each other
export function spread(S, list, n, from = []) {
  const got = [],
    all = [...from],
    some = list.filter(() => S.rnd() < 0.5),
    l = some.length >= n * 3 ? some : list;
  while (got.length < n) {
    let best = null,
      top = -1;
    for (const p of l) {
      let near = all.length ? 1e9 : S.rnd() * 10;
      for (const q of all) {
        near = Math.min(near, p.distanceTo(q));
      }
      if (near > top) {
        top = near;
        best = p;
      }
    }
    if (!best) {
      break;
    }
    got.push(best);
    all.push(best);
  }
  return got;
}
const things = (S, list, make, lift) =>
  list.map((p) => {
    const m = make();
    m.position.copy(p).y += lift;
    S.X.layer.add(m);
    return { p: p.clone().setY(p.y + lift), m, got: false };
  });
const nearest = (list, from) =>
  list.reduce((a, q) => (!q.got && (!a || q.p.distanceTo(from) < a.p.distanceTo(from)) ? q : a), null);
const take = (S, q) => {
  q.got = true;
  q.m.visible = false;
  S.n++;
  G.fx?.confetti?.(q.p, 20);
  G.audio?.play?.('coin', { own: 1 });
};
const thing = (id, p, hp, mesh, size, done) => ({
  id,
  extra: true,
  name: '',
  p: p.clone(),
  v: V(),
  yaw: 0,
  pitch: 0,
  alive: true,
  hp,
  maxHp: hp,
  scale: 1,
  r: 1,
  h: 3,
  ball: size,
  eye: 2.3,
  st: {},
  look: { char: 0, fit: 0, skin: 0 },
  bot: false,
  dummy: false,
  owner: null,
  safe: 0,
  mesh,
  hit(dmg, o: HitInfo = {}) {
    const by = typeof o.by === 'object' ? o.by?.id : o.by;
    if (!this.alive || by !== G.me || !(dmg > 0)) {
      return;
    }
    this.hp -= dmg;
    G.local('zhurt', { id: this.id, dmg, by, head: false });
    mesh.rotation.z = (Math.random() - 0.5) * 0.12;
    if (this.hp <= 0) {
      this.alive = false;
      done(this);
    }
  },
});

// how far along, 0..1
export const heat = (S) => {
  if (S.of) {
    return S.n / S.of;
  }
  const secs = S.m.goal.secs;
  return secs ? 1 - S.left / secs : 0;
};
// the last third, or the last half minute
export const late = (S) => (S.of ? S.of - S.n <= Math.max(1, Math.round(S.of * 0.3)) : S.left > 0 && S.left <= 32);

// What turns on you near the end.
export const TWISTS = {
  bombs(S) {
    S.bombs = true;
  },
  backup(S) {
    S.more = 3;
  },
  heavy(S) {
    S.more = 1;
    S.heavies = 2;
  },
  // the prize grows legs, or the way out will not hold still
  runner(S) {
    S.runner = true;
  },
  giant(S) {
    const q = G.extra.find((e) => e.alive);
    if (!q) {
      return;
    }
    q.scale = 2.2;
    q.ball = 3.2;
    q.hp = q.maxHp = 500;
    q.mesh.scale.setScalar(1.9);
    G.fx?.explode?.(tmp.copy(q.p).setY(q.p.y + 3), 4);
    S.bombs = true;
  },
  moon(S) {
    S.low = 0.22;
    S.bombs = true;
  },
};
// away from me, with a breather now and then so it can be caught
function flee(q, me, dt) {
  if (d2(q.p, me.p) > 14 || G.time % 4 > 3) {
    return;
  }
  let a = Math.atan2(q.p.x - me.p.x, q.p.z - me.p.z);
  const W = G.world;
  for (let i = 0; i < 6; i++, a += 1.1) {
    const x = q.p.x + Math.sin(a) * 6.5 * dt,
      z = q.p.z + Math.cos(a) * 6.5 * dt;
    const y = W.ground(x, z, q.p.y + 0.6);
    if (
      !isFinite(y) ||
      y < q.p.y - 5 ||
      Math.abs(x) > W.bounds.x - 2 ||
      Math.abs(z) > W.bounds.z - 2 ||
      W.solid(x + Math.sin(a) * 0.6, y + 1.2, z + Math.cos(a) * 0.6)
    ) {
      continue;
    }
    q.p.set(x, y + 0.9, z);
    q.m.position.x = x;
    q.m.position.z = z;
    return;
  }
}

// What there is to do, by type.
export const GOALS = {
  splat: {
    setup(S) {
      S.of = S.m.goal.n;
    },
    die(S, d) {
      if (G.players.get(d.id)?.bot) {
        S.n++;
      }
    },
    step(S, dt, me) {
      let best = null;
      for (const p of G.players.values()) {
        if (p.bot && p.alive && (!best || p.p.distanceTo(me.p) < best.p.distanceTo(me.p))) {
          best = p;
        }
      }
      S.target = best?.p || null;
      if (S.n >= S.of) {
        S.win();
      }
    },
  },
  collect: {
    setup(S) {
      const water = S.m.goal.at == 'water' && S.wet.length > S.m.goal.n * 2;
      const list = spread(S, water ? S.wet : S.ground, S.m.goal.n, [S.start]);
      S.list = things(S, list, water ? crate : banana, water ? 1.2 : 0.9);
      S.of = S.list.length;
    },
    step(S, dt, me) {
      tmp.copy(me.p).y += 1.2;
      for (const q of S.list) {
        if (q.got) {
          continue;
        }
        if (S.runner) {
          flee(q, me, dt);
        }
        q.m.rotation.y += dt * (S.runner ? 9 : 2);
        q.m.position.y = q.p.y + Math.sin(G.time * 3 + q.p.x) * 0.2;
        if (d2(q.p, tmp) < 1.9 && Math.abs(q.p.y - tmp.y) < 2.4) {
          take(S, q);
        }
      }
      S.target = nearest(S.list, me.p)?.p || null;
      if (S.n >= S.of) {
        S.win();
      }
    },
  },
  statues: {
    setup(S) {
      spread(S, S.ground, S.m.goal.n, [S.start]).forEach((p, i) => {
        const m = statue();
        m.position.copy(p);
        m.rotation.y = Math.atan2(-p.x, -p.z);
        S.X.layer.add(m);
        const s = thing('adv-statue' + i, p, 160, m, 1.7, (e) => {
          S.n++;
          m.visible = false;
          G.fx?.explode?.(tmp.copy(e.p).setY(e.p.y + 2), 3);
        });
        s.scale = 1.1;
        G.extra.push(s);
      });
      S.of = G.extra.length;
    },
    step(S, dt, me) {
      S.target =
        G.extra.reduce((a, q) => (q.alive && (!a || q.p.distanceTo(me.p) < a.p.distanceTo(me.p)) ? q : a), null)?.p ||
        null;
      if (S.n >= S.of) {
        S.win();
      }
    },
  },
  walls: {
    setup(S) {
      // from open places, look around for a block that can break and hang a hoop on it
      const found = [];
      for (const p of spread(S, S.ground, 40, [S.start])) {
        for (let a = 0; a < 8; a++) {
          const d = V(Math.cos(a * 0.7854), 0, Math.sin(a * 0.7854)),
            h = G.world.ray(tmp.copy(p).setY(p.y + 2.2), d, 14);
          const M = G.world.map;
          if (
            !h ||
            h.kind != 'block' ||
            !(h.b >= 0) ||
            M.builds[M.B[h.b]]?.hard ||
            h.t < 2 ||
            found.some((q) => q.p.distanceTo(h.p) < 9)
          ) {
            continue;
          }
          found.push({
            p: h.p.clone().addScaledVector(h.n, -0.5),
            at: h.p.clone().addScaledVector(h.n, 0.3),
            n: h.n.clone(),
          });
          break;
        }
        if (found.length >= S.m.goal.n) {
          break;
        }
      }
      S.list = found.map((q) => {
        const m = hoop(1.1, '#ff3d6e');
        m.position.copy(q.at);
        m.lookAt(tmp.copy(q.at).add(q.n));
        S.X.layer.add(m);
        return { p: q.p, m, got: !G.world.solid(q.p.x, q.p.y, q.p.z) };
      });
      S.of = S.list.filter((q) => !q.got).length;
    },
    step(S, dt, me) {
      for (const q of S.list) {
        if (q.got) {
          continue;
        }
        q.m.scale.setScalar(1 + Math.sin(G.time * 5) * 0.08);
        if (!G.world.solid(q.p.x, q.p.y, q.p.z)) {
          take(S, q);
        }
      }
      S.target = nearest(S.list, me.p)?.p || null;
      if (S.n >= S.of) {
        S.win();
      }
    },
  },
  // hoops one after the other: flown, climbed or driven
  rings: {
    setup(S) {
      const g = S.m.goal,
        B = G.world.bounds;
      let list;
      if (g.top) {
        const top = S.X.tower(),
          step = (y) =>
            S.ground
              .concat(S.high)
              .reduce(
                (a, q) => (!a || Math.abs(q.y - y) + d2(q, top) * 0.15 < Math.abs(a.y - y) + d2(a, top) * 0.15 ? q : a),
                null,
              );
        list = [step(top.y * 0.35), step(top.y * 0.65), top];
      } else {
        const from = Math.atan2(S.start.z, S.start.x);
        list = Array.from({ length: g.n }, (_, i) => {
          const a = from + ((i + 1) / (g.n + 1)) * Math.PI * 2,
            want = tmp.set(Math.cos(a) * B.x * 0.6, 0, Math.sin(a) * B.z * 0.6);
          return S.ground.reduce(
            (b, q) => (!b || d2(q, want) + q.y * (g.drive ? 4 : 0) < d2(b, want) + b.y * (g.drive ? 4 : 0) ? q : b),
            null,
          );
        });
      }
      S.list = things(S, list.filter(Boolean), () => hoop(g.drive ? 3.2 : 2.2), g.drive ? 2.2 : 2 + (g.air || 0));
      S.list.forEach((q, i) => {
        q.m.visible = i < 2;
      });
      S.of = S.list.length;
      S.left = g.secs || 0;
    },
    step(S, dt, me) {
      const g = S.m.goal,
        q = S.list[S.n],
        after = S.list[S.n + 1];
      if (!q) {
        return S.win();
      }
      q.m.visible = true;
      if (S.runner) {
        q.home ||= q.p.clone();
        q.p.x = q.home.x + Math.sin(G.time * 1.6) * 6;
        q.m.position.x = q.p.x;
      }
      q.m.rotation.y = Math.atan2(me.p.x - q.p.x, me.p.z - q.p.z);
      q.m.scale.setScalar(1 + Math.sin(G.time * 6) * 0.06);
      if (after) {
        after.m.visible = true;
        after.m.scale.setScalar(0.6);
      }
      S.target = q.p;
      tmp.copy(me.p).y += 1.4;
      if (d2(q.p, tmp) < (g.drive ? 4.6 : 3) && Math.abs(q.p.y - tmp.y) < (g.drive ? 4.5 : 3)) {
        take(S, q);
      }
      if (g.secs && (S.left -= dt) <= 0) {
        S.lose('Out of time');
      }
    },
  },
  protect: {
    setup(S) {
      const p = S.X.spot('mid')[0];
      const m = plinth(),
        b = banana('#ffe35a'),
        ring = mark();
      b.scale.setScalar(1.8);
      b.position.y = 1.4;
      m.add(b);
      m.position.copy(p);
      ring.position.copy(p).y += 0.1;
      ring.scale.setScalar(3.5);
      ring.visible = true;
      S.X.layer.add(m, ring);
      S.post = p.clone();
      S.gold = { m: b, hp: 1 };
      S.left = S.m.goal.secs;
    },
    step(S, dt) {
      let n = 0;
      for (const p of G.players.values()) {
        if (p.bot && p.alive && d2(p.p, S.post) < 3.5 && Math.abs(p.p.y - S.post.y) < 3) {
          n++;
        }
      }
      S.gold.hp -= Math.min(3, n) * dt * 0.03 * ({ easy: 0.6, hard: 1.4 }[G.save.data.set.bots] || 1);
      S.gold.m.rotation.y += dt * (n ? 12 : 1.5);
      // the first thief after a quiet spell sets off the alarm
      S.gold.hot = n > 0;
      if (n) {
        // written the first time, after that the siren and the red count say it
        if (G.time - (S.gold.seen ?? -99) > 6) {
          if (S.gold.seen == null) {
            G.ui?.banner?.('Thief at the gold!');
          }
          G.audio?.play?.('siren', { own: 1, vol: 0.5 });
        }
        S.gold.seen = G.time;
      }
      // coins fly off it while they take it
      if (n) {
        if (Math.random() < dt * 8 * n) {
          G.fx?.spark?.({
            p: tmp.copy(S.post).setY(S.post.y + 2),
            v: V(Math.random() * 8 - 4, 3 + Math.random() * 5, Math.random() * 8 - 4),
            c: '#ffcb1f',
            s: 1,
            life: 0.5,
            g: 16,
            line: 0.6,
          });
        }
        if ((S.gold.snd = (S.gold.snd || 0) - dt) <= 0) {
          S.gold.snd = 0.7;
          G.audio?.play?.('coin', { p: S.post, vol: 0.6, pitch: 0.7 });
        }
      }
      S.target = tmp.copy(S.post).setY(S.post.y + 2);
      S.left -= dt;
      if (S.gold.hp <= 0) {
        S.lose('They took the gold');
      } else if (S.left <= 0) {
        S.win();
      }
    },
  },
  survive: {
    setup(S) {
      S.left = S.m.goal.secs;
    },
    step(S, dt) {
      S.target = null;
      if ((S.left -= dt) <= 0) {
        S.win();
      }
    },
  },
  boss: {
    setup(S) {
      S.home = S.X.spot('mid')[0];
      S.bosses = [];
      S.add = (kind, at) => {
        const b = makeBoss(kind, S.X.layer, at);
        S.bosses.push(b);
        G.extra.push(b, ...b.spots);
        return b;
      };
      const list = S.m.goal.list;
      list.forEach((k, i) => S.add(k, S.home.clone().add(tmp.set((i - (list.length - 1) / 2) * 7, 0, 0))));
    },
    step(S, dt, me) {
      const at = me.alive && !S.end ? me : null;
      for (const b of S.bosses) {
        b.step(S.pool, at, dt);
      }
      // the last fight: the twins come when he is half done
      if (S.m.goal.list[0] == 'baron2' && S.bosses.length == 1 && S.bosses[0].hp < S.bosses[0].maxHp / 2) {
        for (const [i, k] of ['nut', 'bolt'].entries()) {
          S.add(k, S.home);
        }
        G.ui?.banner?.('Nut! Bolt! Kill him!', '');
        for (const b of S.bosses.slice(1)) {
          b.hp = b.maxHp = Math.round(b.maxHp * 0.6);
          for (const q of b.spots) {
            q.hp = q.maxHp = Math.round(q.maxHp * 0.6);
          }
          G.fx?.explode?.(tmp.copy(b.p).setY(b.p.y + 2), 5);
        }
      }
      // the arrow is on the nearest battery, that is where it hurts
      const alive = S.bosses.filter((b) => b.alive);
      let spot = null;
      for (const b of alive) {
        for (const q of b.spots) {
          if (q.alive && (!spot || q.p.distanceTo(me.p) < spot.p.distanceTo(me.p))) {
            spot = q;
          }
        }
      }
      const over = alive[0] ? tmp.copy(alive[0].p).setY(alive[0].p.y + alive[0].ball * 1.6) : null;
      S.target = spot ? tmp.copy(spot.mesh.position) : over;
      if (!alive.length) {
        S.win();
      }
    },
  },
};
