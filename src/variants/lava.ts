// Endless climb: a race up a tower of moving discs while the lava comes. Made from the seed and moved by the clock, so every
// page sees the same. The discs are round posts of the map, so bodies and shots stop at them; a blown one comes back, a sunk
// one is gone. Everybody has one spare life a round: the lava throws you back up once. First to the flag, or the last one
// left, takes the round.
// The parts are in lava/. Host: rounds.ts. Careful: stop() clears lavaSafe from every player.
import { G, clamp, V, rr } from '../core.ts';
import {
  X,
  setXState,
  S,
  setSState,
  fresh,
  hooked,
  setHooked,
  E,
  setEState,
  sign,
  setSign,
  ROUNDS,
  tower,
  LATE,
  RING,
  num,
  fromHost,
  A,
  FUSE,
} from './lava/state.ts';
import { plans, move, bot } from './lava/bots.ts';
import { build, drop, level, mend, standing } from './lava/tower.ts';
import { onBoom, onShot } from './lava/discs.ts';
import { update } from './lava/climber.ts';
import { over, tallyText } from './lava/rounds.ts';
import { hud, draw } from './lava/hud.ts';

export default {
  sculpts: ['extra', 'modes'],
  plain: false,
  delay: 1.5,
  asks: ['lsave'],
  start(x) {
    setXState(x);
    setSState(fresh());
    plans.clear();
    // no rides: a helicopter would win the race in seconds
    G.vehicles?.clear?.(1e9);
    build(X.seed);
    if (!hooked) {
      setHooked(true);
      G.on('boom', onBoom);
      G.on('shot', onShot);
    }
  },
  stop() {
    drop();
    E?.box.remove();
    setEState(setXState(setSState(null)));
    sign?.remove();
    setSign(null);
    plans.clear();
    for (const p of G.players.values()) {
      delete p.lavaSafe;
    }
  },
  update,
  // the first time somebody is knocked out of a round costs the spare, the second time the round
  onDie(d) {
    if (!S?.round || S.phase != 'climb') {
      return;
    }
    const by = d.by != null && d.by !== d.id && G.players.get(d.by);
    if (by && X.host) {
      X.add(by.id, 10, d.p);
    }
    if (S.used.has(d.id)) {
      S.out.add(d.id);
      if (d.id === G.me) {
        X.say('Out', S.round < ROUNDS ? 'Next round soon' : '');
      }
    } else {
      S.used.add(d.id);
      S.back.set(d.id, G.time + 3);
    }
  },
  // shoving is the point, hurting less so
  allow(to, by, d) {
    if (by && by !== to && by.id !== to.id) {
      d.dmg *= 0.3;
    }
    return true;
  },
  deadText(p) {
    if (!tower || !S) {
      return '';
    }
    if (S.out.has(p.id)) {
      return S.round < ROUNDS ? 'Out until next round' : 'Out';
    }
    const sitsOut = S.phase == 'end' || (S.phase == 'climb' && level() > LATE && !S.used.has(p.id));
    if (!sitsOut) {
      return '';
    }
    return S.round < ROUNDS ? 'Next round soon' : 'Out';
  },
  respawn(p) {
    if (!tower) {
      return;
    }
    const h = level();
    if (S.out.has(p.id) || S.phase == 'end' || (S.phase == 'climb' && h > LATE && !S.used.has(p.id))) {
      return false;
    }
    // on the ground round the foot, or on the lowest safe discs once the lava is there
    const f = Math.random() * 6.28,
      b = G.world.bounds;
    if (h < -0.2) {
      for (let i = 0; i < 24; i++) {
        const a = f + i * 0.7,
          r = RING + 3 + (i % 4),
          x = clamp(tower.cx + Math.cos(a) * r, 1 - b.x, b.x - 1),
          z = clamp(tower.cz + Math.sin(a) * r, 1 - b.z, b.z - 1);
        const at = V(x, G.world.ground(x, z, 2) + 0.02, z);
        if (G.world.free(at)) {
          return { p: at, yaw: Math.atan2(x - tower.cx, z - tower.cz) };
        }
      }
    }
    const up = tower.discs.filter((d) => !d.until && !d.sunk && !d.fuse && d.y > h + 4).sort((a, c) => a.y - c.y);
    const safe = up[(Math.random() * Math.min(3, up.length)) | 0] || tower.discs[tower.discs.length - 1];
    return { p: V(safe.x, safe.y + 0.05, safe.z), yaw: Math.atan2(safe.x - tower.cx, safe.z - tower.cz) };
  },
  move,
  over,
  tally: (id) => S?.wins.get(id) || 0,
  bot,
  hud,
  draw,
  snapshot() {
    if (!S) {
      return null;
    }
    return {
      at: [tower.cx, tower.cz],
      r: S.round,
      ph: S.phase,
      t0: S.t0,
      end: S.end,
      x: S.extra,
      f: S.final,
      out: [...S.out],
      used: [...S.used],
      wins: [...S.wins],
      best: [...S.best].map(([k, v]) => [k, +v.toFixed(1)]),
      gone: tower.discs.filter((d) => d.until || d.fuse).map((d) => [d.i, d.until || d.back]),
    };
  },
  restore(s) {
    if (!S || !s) {
      return;
    }
    if (Array.isArray(s.at) && num(s.at[0]) && num(s.at[1]) && (s.at[0] != tower.cx || s.at[1] != tower.cz)) {
      build(X.seed, [s.at[0], s.at[1]]);
    }
    S.round = clamp(s.r | 0, 0, ROUNDS);
    S.phase = ['wait', 'climb', 'end'].includes(s.ph) ? s.ph : 'wait';
    S.t0 = num(s.t0) ? s.t0 : G.time;
    S.end = num(s.end) ? s.end : 0;
    S.extra = num(s.x) ? clamp(s.x, 0, 600) : 0;
    S.final = s.f === true;
    const pairs = (l) =>
      Array.isArray(l) ? l.filter((e) => Array.isArray(e) && typeof e[0] === 'string' && num(e[1])) : [];
    const ids = (l) => new Set((Array.isArray(l) ? l : []).filter((k) => typeof k === 'string'));
    S.out = ids(s.out);
    S.used = ids(s.used);
    S.wins = new Map(pairs(s.wins));
    S.best = new Map(pairs(s.best));
    mend();
    for (const e of Array.isArray(s.gone) ? s.gone : []) {
      const d = Array.isArray(e) && tower.discs[e[0]];
      if (!d || !num(e[1]) || e[1] <= G.time) {
        continue;
      }
      d.until = e[1];
      d.mesh.visible = false;
      standing(d, false);
    }
  },
  on: {
    lround(d, from) {
      if (!S || !fromHost(from) || !(d.i >= 1 && d.i <= ROUNDS)) {
        return;
      }
      Object.assign(S, { round: d.i, phase: 'climb', t0: (d.n || 0) / 10, extra: 0, final: false, near: false });
      S.out.clear();
      S.used.clear();
      S.back.clear();
      S.best.clear();
      plans.clear();
      mend();
      X.say(d.i == ROUNDS ? 'Last round' : 'Race to the flag', 'The lava is coming');
      X.sound('countdown');
      for (const p of G.players.values()) {
        if (G.mine(p) && !p.dummy) {
          p.lavaSafe = 0;
          G.rules.respawn(p);
        }
      }
    },
    lhurry(d, from) {
      if (S && fromHost(from) && !X.host) {
        S.extra = (d.n || 0) / 10;
      }
    },
    lfinal(d, from) {
      if (!S || !fromHost(from) || S.phase != 'climb') {
        return;
      }
      S.final = true;
      // one line only: the flag has its own sign and the box stands there too
      X.say('Final stretch');
      X.sound('siren');
    },
    lsave(d, from) {
      const p = G.players.get(d.a);
      if (X?.host && p?.owner === from && S.phase == 'climb') {
        X.send('lsaved', { a: p.id });
      }
    },
    lsaved(d, from) {
      const p = G.players.get(d.a);
      if (!S || !p || !fromHost(from)) {
        return;
      }
      S.used.add(p.id);
      A.copy(p.p);
      G.fx?.explode?.(A, 2.6, { c: '#ffcb1f', c2: '#ff5a1f' });
      G.fx?.ring?.(A, 5, 0.5, '#ffcb1f', 0);
      X.sound('fling', p);
      if (p.id === G.me) {
        G.fx?.shake?.(0.5);
        X.say('Saved', 'No more spares');
      }
    },
    lbreak(d, from) {
      const q = tower?.discs[d.i];
      if (!q || q.r >= 4 || q.sunk || q.until || !fromHost(from)) {
        return;
      }
      q.fuse = G.time + FUSE;
      q.back = (d.n || 0) / 10;
      X.sound('tap', A.set(q.x, q.y, q.z));
    },
    lend(d, from) {
      if (!S || !fromHost(from) || d.i != S.round || S.phase != 'climb') {
        return;
      }
      S.phase = 'end';
      S.end = (d.n || 0) / 10;
      const w = G.players.get(d.a);
      if (w) {
        S.wins.set(w.id, (S.wins.get(w.id) || 0) + 1);
        X.say(w.id === G.me ? 'You win the round' : w.name + ' wins', tallyText());
        for (let i = 0; i < 4; i++) {
          A.set(w.p.x + rr(-5, 5), w.p.y + rr(3, 7), w.p.z + rr(-5, 5));
          G.fx?.explode?.(A, rr(2, 3), { c: ['#ee2f78', '#ffcb1f', '#4be1ff', '#35c46a'][i], c2: '#7c3df0' });
          G.fx?.confetti?.(A, 30);
        }
      } else {
        X.say('Nobody made it', '');
      }
      X.sound(w?.id === G.me ? 'win' : 'crown');
    },
  },
};
