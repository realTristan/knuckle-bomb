// Adventure: fifteen short missions, one player, offline. Started by src/adventure/view.ts with {mission}.
// The list of them is src/adventure/missions.ts, the things to do src/adventure/goals.ts
// The moving parts are in adventure/play.ts. This file is what the kit calls.
import { facts } from '../adventure/state.ts';
import type { Mission } from '../types/modes.ts';
import { MISSIONS } from '../adventure/missions.ts';
import { pool, stepPool, bombs } from '../adventure/boss.ts';
import { G } from '../core.ts';
import { GOALS } from '../adventure/goals.ts';
import { makeHud } from '../adventure/hud.ts';
import {
  places,
  facing,
  S,
  setSState,
  finish,
  heard,
  setHeard,
  ONLY,
  hud,
  setHud,
  LIVES,
  plain,
  dress,
  twist,
  BOMB_EVERY,
  wheels,
  crowd,
  hunt,
  record,
} from './adventure/play.ts';

export default {
  facts,
  delay: 2,

  start(X) {
    const n0 = X.data?.mission,
      m: Mission = MISSIONS[n0 - 1] || MISSIONS[0];
    const P = places(X),
      rnd = X.rng(1000 + n0);
    setSState({
      X,
      m,
      n0,
      rnd,
      ...P,
      n: 0,
      of: 0,
      splats: 0,
      left: 0,
      target: null,
      end: null,
      time: 0,
      begun: false,
      item: 20,
      start: null,
      posts: [],
      list: [],
      twisted: false,
      more: 0,
      heavies: 0,
      bombs: false,
      bombT: 1,
      runner: false,
      low: 0,
      onFoot: 0,
      pool: pool(X.layer),
    });
    S.win = () => finish(true);
    S.lose = (why) => finish(false, why);
    // where I begin: a calm place, some way from the middle
    const mid = X.spot('mid'),
      far = mid.find((p) => Math.hypot(p.x - mid[0].x, p.z - mid[0].z) > 16);
    S.start =
      (m.goal.type == 'boss' || m.goal.type == 'protect'
        ? far
        : P.ground[Math.floor(rnd() * P.ground.length)]
      )?.clone() || mid[0].clone();
    if (m.posts) {
      S.posts = X.spot('high').slice(0, 8);
    }
    // nothing to hide in from a boss: his bananas never reach a chopper
    if (m.goal.type == 'boss') {
      G.vehicles?.clear?.(1e9);
    }
    if (!heard) {
      setHeard(true);
      G.on('noswap', () => {
        if (S?.m.my && !S.end) {
          G.ui?.toast?.(ONLY[S.m.my]);
        }
      });
    }
    G.extra.length = 0;
    GOALS[m.goal.type].setup(S);
    // face what I came for, with nothing right in front of my eyes
    const first = S.target || S.bosses?.[0]?.p || S.list[0]?.p;
    S.yaw = facing(S.start, first).yaw;
    if (m.goal.drive) {
      // the camera of a car hangs behind it: a start with room both ways, or it begins inside a tree or a wall
      let best = { p: S.start, ...facing(S.start, first, 9) };
      for (let i = 0; i < 24 && best.score < 1; i++) {
        const p = P.ground[Math.floor(rnd() * P.ground.length)],
          at = p && facing(p, first, 9);
        if (at && at.score > best.score) {
          best = { p: p.clone(), ...at };
        }
      }
      S.start = best.p;
      S.yaw = best.yaw;
      S.car = G.vehicles?.spawn?.('buggy', S.start, S.yaw);
    }
  },
  hud(root) {
    if (S) {
      setHud(makeHud(root, S, LIVES));
    }
  },
  stop() {
    hud?.remove();
    setHud(null);
    if (S?.m.low || S?.low) {
      G.grav = G.air;
    }
    for (const p of G.players.values()) {
      if (p.advBig) {
        p.scale = 1;
        p.advBig = false;
        plain(p);
      }
    }
    setSState(null);
  },

  // mine with my own things, unless the mission hands out something
  weapon(p) {
    if (!S) {
      return null;
    }
    return p.bot ? S.m.foe : S.m.my;
  },

  update(dt) {
    const me = G.players.get(G.me);
    if (!S || !me) {
      return;
    }
    // nothing random happens in the middle of the story
    if (G.chaos) {
      G.chaos.pause = true;
    }
    const low = S.low || S.m.low;
    if (low) {
      G.grav = low * G.air;
    }
    if (!S.begun && me.alive) {
      S.begun = true;
      G.ui?.banner?.(S.m.name);
      if (S.m.goal.drive) {
        G.vehicles?.enter?.(me);
      }
    }
    if (!S.begun) {
      return;
    }
    if (S.m.my && me.load.length > 1) {
      me.load = [S.m.my];
    }
    const at = me.alive && !S.end ? me : null;
    stepPool(S.pool, at, dt);
    // the fallen boss still has to fall
    if (S.end && !S.bosses) {
      return;
    }
    GOALS[S.m.goal.type].step(S, dt, me);
    for (const p of G.players.values()) {
      if (p.bot && p.alive) {
        dress(p);
      }
    }
    twist();
    if (S.bombs && at && (S.bombT -= dt) <= 0) {
      S.bombT = BOMB_EVERY;
      bombs(S.pool, at, 3, 18);
    }
    if (S.m.goal.drive && at) {
      wheels(at, dt);
    }
    if (S.m.items && !S.end && me.alive && (S.item -= dt) <= 0) {
      S.item = 30;
      if (!me.power) {
        G.rules.give(me, S.rnd() < 0.5 ? 'piano' : 'blackhole');
      }
    }
  },
  draw() {
    hud?.update();
  },

  respawn(p) {
    if (!S) {
      return;
    }
    if (!p.bot) {
      if ((S.end && !S.end.won) || S.splats >= LIVES) {
        return false;
      }
      const t = S.target || S.bosses?.[0]?.p;
      if (p.deaths && S.m.goal.type != 'boss') {
        // a race goes on from the last hoop
        const at = S.m.goal.drive && S.list[S.n - 1]?.p;
        return at ? { p: at, yaw: p.yaw } : undefined;
      }
      // a race starts facing the first hoop, otherwise I look at what I came for
      return { p: S.start, yaw: S.m.goal.drive || !t ? S.yaw : facing(S.start, t).yaw };
    }
    if (S.end || G.time < 3) {
      return false;
    }
    const me = G.players.get(G.me);
    const on = crowd();
    let out = 0;
    for (const q of G.players.values()) {
      if (q.bot && q.alive) {
        out++;
      }
    }
    if (out >= on) {
      return false;
    }
    const list = S.posts.length ? S.posts : S.ground.filter((q) => !me || q.distanceTo(me.p) > 18);
    const at = (list.length ? list : S.ground)[Math.floor(Math.random() * (list.length || S.ground.length))];
    return at ? { p: at, yaw: Math.atan2(at.x, at.z) } : undefined;
  },
  bot(p) {
    const me = G.players.get(G.me);
    if (!S || !me) {
      return null;
    }
    const at = me.alive && !S.end ? me : null;
    // lookouts stay on their roofs, the big ones come down for me
    if (S.posts.length && !p.advBig) {
      return { go: S.posts[(+p.id.charCodeAt(p.id.length - 1) || 0) % S.posts.length], at, fire: true, run: false };
    }
    if (S.post) {
      return { go: S.post, at: at && p.p.distanceTo(at.p) < 14 ? at : null, fire: true, run: true };
    }
    return { go: at ? hunt(p, at) : undefined, at, fire: true, run: !p.advBig };
  },
  // they are on one team against me
  allow(to, by) {
    return !to.bot || !by.bot;
  },

  onDie(d) {
    if (!S || S.end) {
      return;
    }
    if (d.id == G.me) {
      S.splats++;
      if (S.splats >= LIVES) {
        S.lose('Out of hearts');
      }
    } else {
      GOALS[S.m.goal.type].die?.(S, d);
    }
  },
  over() {
    if (!S?.end || G.time < S.end.at) {
      return null;
    }
    record();
    return { win: S.end.won ? [G.me] : [] };
  },
};
