// Golden banana heist: a base at each end of the map. Carry theirs home to score, while yours is still there.
// The host alone decides who holds which banana and which wall blocks stand. Everybody else just hears it.
// The parts are in heist/. Host: host.ts run() and damage.ts. Careful: stop() must give hands and hint back.
import { ring } from '../ui/hold.ts';
import { V, arr, clamp } from '../core.ts';
import {
  carried,
  placed,
  base,
  flat,
  X,
  setXState,
  G,
  setGState,
  setSlapT,
  setFixed,
  wants,
  held,
  wallT,
  setWallT,
  setFixT,
  setHinted,
  setClock,
  setWaveT,
  setSirenT,
  setTrailT,
  setRaidT,
  setLastMinute,
  setPlaced,
  WIN,
  ban,
  HOME,
  marks,
  hud,
  setMarks,
  setHud,
  made,
  HELD,
  isPos,
  SLOW,
  wall,
  DOWN,
  num,
  BACK,
  FULL,
  WALLS,
} from './heist/state.ts';
import { hook, reset, look, noise, raiders, clockWords } from './heist/fx.ts';
import { place, build } from './heist/base.ts';
import { buildMarks, buildHud, draw } from './heist/hud.ts';
import { hands, hint, own } from './heist/own.ts';
import { drop, unpost, fall } from './heist/banana.ts';
import { run, onSlap, onBanana, onScored, onFix } from './heist/host.ts';
import { bot } from './heist/bots.ts';
import { setMask } from './heist/wall.ts';

export const mode = {
  sculpts: ['modes'],
  delay: 3,
  noRide: (p) => (carried(p) >= 0 ? 'No rides with the banana' : ''),
  asks: ['hfix'],
  // nobody comes back inside the giant banana
  avoid: (q) => placed && base.some((b) => flat(b, q) < 6.5),
  start(x) {
    setXState(x);
    setGState(x.G);
    hook(mode);
    setSlapT(new Map());
    setFixed(new Map());
    wants.clear();
    held.clear();
    setWallT(0);
    setFixT(0);
    ring('heist', null);
    setHinted(null);
    setClock(0);
    setWaveT(G.time);
    setSirenT(setTrailT(setRaidT(0)));
    setLastMinute(false);
    place();
    setPlaced(true);
    reset();
    build();
    buildMarks();
    X.say('Banana heist', 'Steal theirs, first to ' + WIN);
  },
  stop() {
    for (const b of ban) {
      b.s = HOME;
    }
    hands();
    drop();
    marks?.e.remove();
    hud?.root.replaceChildren();
    setMarks(setHud(null));
    setPlaced(false);
    wants.clear();
    hint(null);
  },
  update(dt) {
    if (!made || !dt) {
      return;
    }
    // the map can arrive after us
    if (made.map && made.map !== G.world.map) {
      unpost();
      made.map = null;
      place();
      reset();
      build();
    }
    look(dt);
    if (G.phase != 'play') {
      return;
    }
    noise(dt);
    raiders(dt);
    clockWords();
    own(dt);
    if (X.host) {
      run(dt);
    }
    hands();
  },
  onDie(d) {
    if (!X.host) {
      return;
    }
    for (let t = 0; t < 2; t++) {
      if (ban[t].s == HELD && ban[t].id === d.id) {
        fall(t, isPos(d.p) ? V(...d.p) : ban[t].p);
      }
    }
    const p = G.players.get(d.id),
      k = d.by != null && d.by !== d.id ? G.players.get(d.by) : null;
    if (p && k && !p.dummy && X.foe(k, p)) {
      X.add(k.id, 3, d.p);
    }
  },
  move(p, v, dt) {
    if (carried(p) < 0) {
      return;
    }
    const h = Math.hypot(v.x, v.z);
    if (h <= SLOW) {
      return;
    }
    // a fling still throws them, but not for long
    const k = h > 14 ? Math.exp(-3 * dt) : SLOW / h;
    v.x *= k;
    v.z *= k;
    if (v.y > 12) {
      v.y = 12;
    }
  },
  over(late) {
    const a = X.score[0] | 0,
      b = X.score[1] | 0;
    if (!late && a < WIN && b < WIN) {
      return null;
    }
    let d = a - b;
    // level: the team with more bananas
    if (!d) {
      for (const p of G.players.values()) {
        const t = X.team(p);
        if (t >= 0 && !p.dummy) {
          d += t ? -p.score : p.score;
        }
      }
    }
    return { team: d ? +(d < 0) : -1 };
  },
  bot,
  onHurt: onSlap,
  hud: buildHud,
  draw,
  snapshot() {
    return {
      c: [...arr(base[0]), ...arr(base[1])],
      b: ban.map((b) => [b.s, b.id, ...arr(b.p), +b.t.toFixed(1)]),
      w: wall.map((w) => w.mask),
      r: +wallT.toFixed(1),
    };
  },
  restore(s) {
    if (!s || !made) {
      return;
    }
    const c = s.c;
    if (Array.isArray(c) && c.length == 6 && c.every((x) => typeof x === 'number' && Math.abs(x) < 200)) {
      const moved = flat(base[0], { x: c[0], z: c[2] }) > 0.1 || flat(base[1], { x: c[3], z: c[5] }) > 0.1;
      if (moved) {
        base[0].set(c[0], c[1], c[2]);
        base[1].set(c[3], c[4], c[5]);
        reset();
        build();
      }
    }
    for (let t = 0; t < 2; t++) {
      const q = s.b?.[t],
        b = ban[t];
      if (Array.isArray(q) && [HOME, HELD, DOWN].includes(q[0]) && isPos(q.slice(2, 5))) {
        Object.assign(b, {
          s: q[0],
          id: q[0] == HELD && typeof q[1] === 'string' ? q[1] : null,
          t: clamp(num(q[5]), 0, BACK),
        });
        b.p.set(q[2], q[3], q[4]);
      }
      if (Number.isInteger(s.w?.[t])) {
        setMask(t, clamp(s.w[t], 0, FULL), true);
      }
    }
    setWallT(clamp(num(s.r), 0, WALLS));
  },
  on: {
    hb: onBanana,
    hscore: onScored,
    hw(d) {
      const [lo, hi] = Array.isArray(d.v) ? d.v : [];
      if ((d.i === 0 || d.i === 1) && [lo, hi].every((x) => Number.isInteger(x) && x >= 0 && x < 4096)) {
        setMask(d.i, hi * 4096 + lo, false);
      }
    },
    hfix: onFix,
  },
};
export default mode;
