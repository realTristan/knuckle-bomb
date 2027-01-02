// Monke ball: a giant beach ball, two goals and every gun there is. The host simulates the balls and says where they are a
// few times a second, the other pages glide after them. Each ball is also a thing in G.extra, so every weapon hits it: rockets
// burst on it, bees chase it, and the page that shot tells the host how hard.
// The parts are in ball/. Host: ball/host.ts moves the balls. Guests: on.bat below and ball/push.ts.
import { G, rr, V, clamp, arr } from '../core.ts';
import {
  X,
  setXState,
  S,
  setSState,
  goals,
  setGoals,
  mid,
  setMid,
  hooked,
  setHooked,
  E,
  setEState,
  sign,
  setSign,
  R,
  OVERTIME,
  num,
  is3,
  MOST,
  fromHost,
  C,
  WIDE,
  HIGH,
  A,
} from './ball/state.ts';
import { makeBall, live } from './ball/balls.ts';
import { want, botWant } from './ball/bots.ts';
import { place, makeRoom, middle, floor } from './ball/pitch.ts';
import { build, drop } from './ball/meshes.ts';
import { onSlam, flush, shove } from './ball/push.ts';
import { clear, cheers, look, hud, draw, bang, blowAway } from './ball/screen.ts';
import { run, decided, kickoff } from './ball/host.ts';

export default {
  sculpts: ['modes'],
  plain: false,
  delay: 2,
  asks: ['bpush'],
  start(x) {
    setXState(x);
    setSState({ balls: [makeBall(0), makeBall(1)], ot: false });
    for (const b of S.balls) {
      G.extra.push(b.t);
    }
    want.clear();
    setGoals(place());
    makeRoom();
    setMid(middle());
    const b = S.balls[0];
    b.on = true;
    b.p.copy(mid).y += 6;
    b.at.copy(b.p);
    b.mark.copy(b.p);
    b.wait = G.time + 3;
    b.still = b.wait;
    build();
    const t = X.team(G.self());
    X.say('Monke ball', t < 0 ? 'Blast the ball in' : 'Blast it into ' + X.TEAMN[1 - t]);
    if (!hooked) {
      setHooked(true);
      G.on('slam', onSlam);
    }
  },
  stop() {
    drop();
    clear();
    E?.box.remove();
    setEState(setXState(setSState(null)));
    sign?.remove();
    setSign(null);
    setGoals([]);
    want.clear();
  },
  update(dt) {
    if (!S || !goals.length) {
      return;
    }
    if (dt > 0 && G.phase == 'play') {
      if (X.host) {
        run(dt);
      } else {
        flush(dt);
      }
      cheers(dt);
    }
    if (S) {
      for (const b of S.balls) {
        look(b, dt);
      }
    }
  },
  // everybody starts in front of the goal they look after
  respawn(p) {
    const t = X.team(p),
      g = goals[t];
    if (!g) {
      return;
    }
    for (let i = 0; i < 30; i++) {
      const l = rr(-9, 9),
        d = rr(3, 9 + i * 0.4),
        x = g.x - g.nz * l + g.nx * d,
        z = g.z + g.nx * l + g.nz * d;
      const at = V(x, floor(x, z, g.y + 2 + i * 0.5) + 0.02, z);
      if (G.world.free(at) && (!S || at.distanceTo(S.balls[0].p) > R + 2)) {
        return { p: at, yaw: Math.atan2(-g.nx, -g.nz) };
      }
    }
  },
  // nobody walks through it
  move(p, v, dt) {
    if (!S || !p.alive) {
      return;
    }
    const s = p.scale || 1;
    for (const b of S.balls) {
      if (!b.on || b.into >= 0) {
        continue;
      }
      const y = clamp(b.p.y, p.p.y + 0.5 * s, p.p.y + 2.3 * s),
        dx = p.p.x - b.p.x,
        dy = y - b.p.y,
        dz = p.p.z - b.p.z,
        l = Math.hypot(dx, dy, dz) || 1,
        over = R + 0.6 * s - l;
      if (over <= 0) {
        continue;
      }
      const nx = dx / l,
        nz = dz / l,
        into = v.x * nx + v.z * nz;
      if (into < 0) {
        v.x -= nx * into;
        v.z -= nz * into;
      }
      v.x += nx * over * 60 * dt;
      v.z += nz * over * 60 * dt;
    }
  },
  over(last) {
    if (!X || !S) {
      return last ? { win: [] } : null;
    }
    const [a, b] = X.score,
      team = Math.sign(a - b) ? +(b > a) : -1;
    if (S.balls.some((q) => q.into >= 0 && G.time < q.cheer)) {
      return null;
    }
    if (!last && !decided()) {
      return null;
    }
    if (team < 0 && !S.ot) {
      X.send('bover', { n: Math.round((G.time + OVERTIME) * 10) });
      for (const q of S.balls) {
        if (q.on) {
          kickoff(q, !q.i);
        }
      }
      return null;
    }
    return team < 0 ? { win: [], team } : { win: X.teams[team].map((p) => p.id), team };
  },
  bot: botWant,
  hud,
  draw,
  snapshot() {
    if (!S) {
      return null;
    }
    return {
      g: goals.map((g) => [g.x, g.y, g.z, g.nx, g.nz]),
      m: arr(mid),
      ot: S.ot,
      b: S.balls.map((q) => ({
        on: q.on,
        p: arr(q.p),
        v: arr(q.v),
        wait: q.wait,
        cheer: q.cheer,
        into: q.into,
        last: q.last,
      })),
    };
  },
  restore(s) {
    if (!S || !s) {
      return;
    }
    if (Array.isArray(s.g) && s.g.length == 2 && s.g.every((g) => Array.isArray(g) && g.length == 5 && g.every(num))) {
      setGoals(s.g.map(([x, y, z, nx, nz]) => ({ x, y, z, nx, nz })));
      makeRoom();
      build();
    }
    if (is3(s.m)) {
      mid.fromArray(s.m);
    }
    S.ot = s.ot === true;
    S.balls.forEach((q, i) => {
      const o = s.b?.[i];
      if (!o) {
        return;
      }
      q.on = o.on === true;
      if (is3(o.p)) {
        q.p.fromArray(o.p);
        q.at.copy(q.p);
        q.mark.copy(q.p);
      }
      if (is3(o.v)) {
        q.v.fromArray(o.v).clampLength(0, MOST);
        q.av.copy(q.v);
      }
      q.wait = num(o.wait) ? o.wait : 0;
      q.cheer = num(o.cheer) ? o.cheer : 0;
      q.into = o.into === 0 || o.into === 1 ? o.into : -1;
      q.last = typeof o.last === 'string' ? o.last : null;
      q.still = G.time;
    });
  },
  on: {
    bat(d, from) {
      const b = S?.balls[d.i];
      if (!b || X.host || !fromHost(from) || !is3(d.p) || !is3(d.v)) {
        return;
      }
      b.at.fromArray(d.p);
      b.av.fromArray(d.v).clampLength(0, MOST);
    },
    bpush(d, from) {
      const b = S?.balls[d.i],
        p = G.players.get(d.a);
      if (!b || !p || p.owner !== from || !is3(d.v) || !live(b)) {
        return;
      }
      C.fromArray(d.v).clampLength(0, 30);
      shove(b, C.x, C.y, C.z, p.id);
      b.hop = 0;
    },
    bgoal(d, from) {
      const g = goals[d.i],
        b = S?.balls[d.v?.[0]];
      if (!g || !b || !fromHost(from) || !is3(d.p)) {
        return;
      }
      const team = 1 - d.i,
        who = G.players.get(d.a),
        own = who && X.team(who) != team;
      b.into = d.i;
      b.cheer = (d.n || 0) / 10;
      b.v.set(0, 0, 0);
      b.t.alive = false;
      const at = V().fromArray(d.p);
      bang(at, 9, X.TEAMC[team]);
      blowAway(at);
      const mt = X.team(G.self()),
        mineOrTheirs = mt == team ? 'Your team scores' : 'They score';
      const title = mt < 0 ? X.TEAMN[team] + ' scores' : mineOrTheirs;
      const scorer = who ? who.name : '';
      const by = own ? 'Own goal by ' + who.name : scorer;
      X.say(title, d.v[1] > 1 ? 'Gold counts 2' + (by ? ', ' + by : '') : by);
      X.sound('win');
      X.sound('boom', at);
      G.fx?.shake?.(0.8);
      G.fx?.flash?.(X.TEAMC[team], 0.35);
      for (const l of [-WIDE / 2, 0, WIDE / 2]) {
        const q = V(g.x - g.nz * l, g.y + HIGH, g.z + g.nx * l);
        G.fx?.confetti?.(q, 40);
        G.fx?.ring?.(q, 5, 0.6, '#ffcb1f', 0);
      }
    },
    bgold(d, from) {
      if (!S || !fromHost(from) || S.balls[1].on) {
        return;
      }
      S.balls[1].on = true;
      X.say('Golden ball', 'Worth 2');
      X.sound('crown');
    },
    bover(d, from) {
      if (!S || !fromHost(from) || !d.n) {
        return;
      }
      S.ot = true;
      G.endsAt = d.n / 10;
      X.say('Overtime', 'Next goal wins');
      X.sound('siren');
    },
    bkick(d, from) {
      const b = S?.balls[d.i];
      if (!b || !fromHost(from) || !is3(d.p)) {
        return;
      }
      b.on = true;
      b.p.fromArray(d.p).y += 7;
      b.at.copy(b.p);
      b.mark.copy(b.p);
      b.v.set(0, 0, 0);
      b.av.set(0, 0, 0);
      b.push.set(0, 0, 0);
      b.into = -1;
      b.last = null;
      b.hop = 0;
      b.wait = (d.n || 0) / 10;
      b.still = b.wait;
      X.sound('whistle');
      G.fx?.ring?.(A.fromArray(d.p), 5, 0.6, b.i ? '#ffcb1f' : '#fff6e6', true);
      if (d.k == 'all') {
        for (const p of G.players.values()) {
          if (G.mine(p) && !p.dummy) {
            G.rules.respawn(p);
          }
        }
      }
    },
  },
};
