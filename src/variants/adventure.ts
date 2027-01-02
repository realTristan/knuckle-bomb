// Adventure: fifteen short missions, one player, offline. Started by js/adventure/view.js with {mission}.
// The list of them is js/adventure/missions.js, the things to do js/adventure/goals.js
import { G, V, arr } from '../core.ts';
import { MISSIONS } from '../adventure/missions.ts';
import { GOALS, TWISTS, heat, late } from '../adventure/goals.ts';
import { pool, stepPool, bombs } from '../adventure/boss.ts';
import { makeHud } from '../adventure/hud.ts';
import { facts, state } from '../adventure/state.ts';
import * as story from '../adventure/progress.ts';
import { earn } from '../road.ts';
import type { Mission } from '../types/modes.ts';

const LIVES = 5,
  HEAVY_HP = 260,
  BOMB_EVERY = 2.8;
const ONLY = { bat: 'Bats only', sniper: 'Snipers only', rpg: 'Rockets only' };
let S = null,
  hud = null,
  heard = false;
const botGo = V();

// places to stand, from the map the bots walk on
function places(X) {
  const open = G.bots.map?.()?.open || [],
    dry = [],
    wet = [];
  for (const n of open) {
    if (n.to.length > 1) {
      (n.wet ? wet : dry).push(V(n.x, n.y, n.z));
    }
  }
  if (dry.length < 20) {
    dry.push(...X.spot('open'));
  }
  const ground = dry.filter((p) => p.y < 7),
    high = dry.filter((p) => p.y >= 7);
  return { ground: ground.length >= 20 ? ground : dry, high, wet };
}
function finish(won, why?) {
  if (S.end) {
    return;
  }
  // a boss takes a moment longer to blow up
  const winWait = S.bosses ? 3.6 : 2.2;
  S.end = { won, why, at: G.time + (won ? winWait : 1.6) };
  S.time = G.time;
  G.ui?.banner?.(won ? 'Mission complete' : 'Mission failed');
  G.audio?.play?.(won ? 'win' : 'lose', { own: 1 });
  if (won) {
    const me = G.self();
    if (me) {
      G.fx?.confetti?.(V(me.p.x, me.p.y + 3, me.p.z), 80);
    }
  }
}
// how many monkes are out: one fewer at the start, one more near the end
function crowd() {
  // in a boss fight the helpers only come when he is hurt
  if (S.bosses) {
    return S.bosses[0].hp < S.bosses[0].maxHp * 0.66 ? 2 : 0;
  }
  if (!S.m.on) {
    return S.more;
  }
  const k = heat(S);
  return Math.max(1, S.m.on - (k < 0.3 ? 1 : 0) + (k > 0.6 ? 1 : 0)) + S.more;
}
// a monke that just came in may be one of the big ones
function dress(p) {
  if (p.advAt === p.safe) {
    return;
  }
  p.advAt = p.safe;
  let big = 0;
  for (const q of G.players.values()) {
    if (q !== p && q.bot && q.alive && q.advBig) {
      big++;
    }
  }
  plain(p);
  p.advBig = big < S.heavies;
  if (!p.advBig) {
    return;
  }
  // a big one is told apart by size and a hot name, and lands with a thud. js/rules.js keeps the size
  p.scale = 1.35;
  p.hp = p.maxHp = HEAVY_HP;
  p.advWas = [p.name, p.look];
  p.name = 'Heavy';
  p.look = { ...p.look, tag: 7 };
  G.audio?.play?.('boom', { p: p.p, vol: 0.7, pitch: 0.6 });
  G.fx?.ring?.(V(p.p.x, p.p.y + 0.15, p.p.z), 3, 0.5, '#ff4b5f', true);
}
function plain(p) {
  if (p.advWas) {
    [p.name, p.look] = p.advWas;
  }
  p.advWas = null;
}
function twist() {
  const t = S.m.twist;
  if (!t || S.twisted || S.end || !late(S)) {
    return;
  }
  S.twisted = true;
  TWISTS[t[0]](S);
  G.ui?.banner?.(t[1], t[2]);
  G.audio?.play?.('siren', { own: 1, vol: 0.5 });
  G.fx?.shake?.(0.4);
}
// a race needs wheels, also after a crash or a splat
function wheels(me, dt) {
  if (G.vehicles?.of?.(me.id)) {
    S.onFoot = 0;
    return;
  }
  // got out next to it on purpose: a while longer
  const car = G.vehicles?.list?.find((v) => v.i === S.car);
  if ((S.onFoot += dt) < (car && !car.dead && car.p.distanceTo(me.p) < 8 ? 6 : 2)) {
    return;
  }
  S.onFoot = 0;
  const q = S.list[S.n]?.p,
    yaw = q ? Math.atan2(me.p.x - q.x, me.p.z - q.z) : me.yaw;
  // always the same buggy, brought to me
  if (car) {
    G.send('veh', { i: car.i, k: 'buggy', p: arr(me.p), yaw });
  } else {
    S.car = G.vehicles?.spawn?.('buggy', me.p, yaw);
  }
  G.vehicles?.enter?.(me);
}
// not all of them do the same: one rushes, one keeps away and shoots, one comes round the side
function hunt(p, me) {
  // with a bat there is nothing to keep away for
  if (S.m.foe == 'bat') {
    return me.p;
  }
  const role = p.advBig ? 0 : p.id.charCodeAt(p.id.length - 1) % 3;
  if (!role) {
    return me.p;
  }
  const a = Math.atan2(p.p.x - me.p.x, p.p.z - me.p.z) + (role == 2 ? 1.2 : 0),
    r = role == 2 ? 7 : 15,
    B = G.world.bounds;
  botGo.set(
    Math.max(2 - B.x, Math.min(B.x - 2, me.p.x + Math.sin(a) * r)),
    0,
    Math.max(2 - B.z, Math.min(B.z - 2, me.p.z + Math.cos(a) * r)),
  );
  const y = G.world.ground(botGo.x, botGo.z, Math.max(p.p.y, me.p.y) + 2);
  if (!isFinite(y)) {
    return me.p;
  }
  botGo.y = y;
  return botGo;
}
// stars: done, quick (or the banana, or few splats), never splatted
function record() {
  const d = G.save.data,
    n = S.n0,
    won = S.end.won,
    type = S.m.goal.type;
  if (!won) {
    state.result = { n, won, why: S.end.why };
    return;
  }
  let second = S.time <= S.m.par;
  if (type == 'protect') {
    second = S.gold.hp >= 0.5;
  } else if (type == 'survive') {
    second = S.splats <= 1;
  }
  const got = [true, second, !S.splats],
    stars = got.filter(Boolean).length,
    gain = story.gain(d, n, stars, S.m.boss);
  d.story = story.clean(d.story);
  d.story[n] = Math.max(d.story[n] || 0, stars);
  if (gain) {
    earn(gain);
  }
  G.save.write();
  state.result = { n, won, stars, got, gain };
}

export default {
  facts,
  delay: 2,

  start(X) {
    const n0 = X.data?.mission,
      m: Mission = MISSIONS[n0 - 1] || MISSIONS[0];
    const P = places(X),
      rnd = X.rng(1000 + n0);
    S = {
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
    };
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
      heard = true;
      G.on('noswap', () => {
        if (S?.m.my && !S.end) {
          G.ui?.toast?.(ONLY[S.m.my]);
        }
      });
    }
    G.extra.length = 0;
    GOALS[m.goal.type].setup(S);
    if (m.goal.drive) {
      const q = S.list[0]?.p;
      S.yaw = q ? Math.atan2(S.start.x - q.x, S.start.z - q.z) : 0;
      S.car = G.vehicles?.spawn?.('buggy', S.start, S.yaw);
    }
  },
  hud(root) {
    if (S) {
      hud = makeHud(root, S, LIVES);
    }
  },
  stop() {
    hud?.remove();
    hud = null;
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
    S = null;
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
      let yaw = S.yaw;
      if (!S.m.goal.drive) {
        yaw = t ? Math.atan2(S.start.x - t.x, S.start.z - t.z) : Math.atan2(S.start.x, S.start.z);
      }
      return { p: S.start, yaw };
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
