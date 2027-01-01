// Adventure: fifteen short missions, one player, offline. Started by js/adventure/view.js with {mission}.
// The list of them is js/adventure/missions.js, the things to do js/adventure/goals.js
import { G, V } from '../core.js';
import { MISSIONS, WHAT } from '../adventure/missions.js';
import { GOALS } from '../adventure/goals.js';
import { makeHud } from '../adventure/hud.js';
import { facts, state } from '../adventure/state.js';
import * as story from '../adventure/progress.js';
import { earn } from '../road.js';

const LIVES = 5;
let S = null, hud = null;

// places to stand, from the map the bots walk on
function places(X) {
  const open = G.bots.map?.()?.open || [], dry = [], wet = [];
  for (const n of open) if (n.to.length > 1) (n.wet ? wet : dry).push(V(n.x, n.y, n.z));
  if (dry.length < 20) dry.push(...X.spot('open'));
  const ground = dry.filter(p => p.y < 7), high = dry.filter(p => p.y >= 7);
  return { ground: ground.length >= 20 ? ground : dry, high, wet };
}
function finish(won, why) {
  if (S.end) return;
  S.end = { won, why, at: G.time + (won ? 2.2 : 1.6) };
  S.time = G.time;
  G.ui?.banner?.(won ? 'Mission complete' : 'Mission failed', won ? '' : why || '');
  G.audio?.play?.(won ? 'win' : 'lose', { own: 1 });
  if (won) { const me = G.self(); if (me) G.fx?.confetti?.(V(me.p.x, me.p.y + 3, me.p.z), 80); }
}
// stars: done, quick (or the banana, or few splats), never splatted
function record() {
  const d = G.save.data, n = S.n0, won = S.end.won, type = S.m.goal.type;
  if (!won) { state.result = { n, won, why: S.end.why }; return; }
  const second = type == 'protect' ? S.gold.hp >= .5 : type == 'survive' ? S.splats <= 1 : S.time <= S.m.par;
  const got = [true, second, !S.splats], stars = got.filter(Boolean).length, gain = story.gain(d, n, stars, S.m.boss);
  d.story = story.clean(d.story);
  d.story[n] = Math.max(d.story[n] || 0, stars);
  if (gain) earn(gain);
  G.save.write();
  state.result = { n, won, stars, got, gain };
}

export default {
  facts,
  delay: 2,

  start(X) {
    const n0 = X.data?.mission, m = MISSIONS[n0 - 1] || MISSIONS[0];
    const P = places(X), rnd = X.rng(1000 + n0);
    S = { X, m, n0, rnd, ...P, n: 0, of: 0, splats: 0, left: 0, target: null, end: null, time: 0, begun: false, item: 20, start: null, posts: [], list: [] };
    S.win = () => finish(true);
    S.lose = why => finish(false, why);
    // where I begin: a calm place, some way from the middle
    const mid = X.spot('mid'), far = mid.find(p => Math.hypot(p.x - mid[0].x, p.z - mid[0].z) > 16);
    S.start = (m.goal.type == 'boss' || m.goal.type == 'protect' ? far : P.ground[Math.floor(rnd() * P.ground.length)])?.clone() || mid[0].clone();
    if (m.posts) S.posts = X.spot('high').slice(0, 8);
    G.extra.length = 0;
    GOALS[m.goal.type].setup(S);
    if (m.goal.drive) {
      const q = S.list[0]?.p;
      S.yaw = q ? Math.atan2(S.start.x - q.x, S.start.z - q.z) : 0;
      G.vehicles?.spawn?.('buggy', S.start, S.yaw);
    }
  },
  hud(root) { if (S) hud = makeHud(root, S, LIVES); },
  stop() {
    hud?.remove(); hud = null;
    if (S?.m.low) G.grav = G.air;
    S = null;
  },

  // mine with my own things, unless the mission hands out something
  weapon(p) { return S ? (p.bot ? S.m.foe : S.m.my) : null; },

  update(dt) {
    const me = G.players.get(G.me);
    if (!S || !me) return;
    // nothing random happens in the middle of the story
    if (G.chaos) G.chaos.pause = true;
    if (S.m.low) G.grav = S.m.low * G.air;
    if (!S.begun && me.alive) {
      S.begun = true;
      G.ui?.banner?.(S.m.name, WHAT[S.m.goal.type](S.m));
      if (S.m.goal.drive) G.vehicles?.enter?.(me);
    }
    // the fallen boss still has to fall
    if (!S.begun || S.end && !S.bosses) return;
    GOALS[S.m.goal.type].step(S, dt, me);
    if (S.m.items && !S.end && me.alive && (S.item -= dt) <= 0) {
      S.item = 30;
      if (!me.power) G.rules.give(me, S.rnd() < .5 ? 'piano' : 'blackhole');
    }
  },
  draw() { hud?.update(); },

  respawn(p) {
    if (!S) return;
    if (!p.bot) {
      if (S.end && !S.end.won || S.splats >= LIVES) return false;
      const t = S.target || S.bosses?.[0]?.p;
      if (p.deaths && S.m.goal.type != 'boss') {
        // a race goes on from the last hoop
        const at = S.m.goal.drive && S.list[S.n - 1]?.p;
        return at ? { p: at, yaw: p.yaw } : undefined;
      }
      return { p: S.start, yaw: S.m.goal.drive ? S.yaw : t ? Math.atan2(S.start.x - t.x, S.start.z - t.z) : Math.atan2(S.start.x, S.start.z) };
    }
    if (S.end || G.time < 3) return false;
    const me = G.players.get(G.me);
    let on = S.m.on, out = 0;
    // in a boss fight the helpers only come when he is hurt
    if (S.bosses) on = S.bosses[0].hp < S.bosses[0].maxHp * .66 ? 2 : 0;
    for (const q of G.players.values()) if (q.bot && q.alive) out++;
    if (out >= on) return false;
    const list = S.posts.length ? S.posts : S.ground.filter(q => !me || q.distanceTo(me.p) > 18);
    const at = (list.length ? list : S.ground)[Math.floor(Math.random() * (list.length || S.ground.length))];
    return at ? { p: at, yaw: Math.atan2(at.x, at.z) } : undefined;
  },
  bot(p) {
    const me = G.players.get(G.me);
    if (!S || !me) return null;
    const at = me.alive && !S.end ? me : null;
    // lookouts stay on their roofs
    if (S.posts.length) return { go: S.posts[(+p.id.charCodeAt(p.id.length - 1) || 0) % S.posts.length], at, fire: true, run: false };
    if (S.post) return { go: S.post, at: at && p.p.distanceTo(at.p) < 14 ? at : null, fire: true, run: true };
    return { go: at?.p, at, fire: true, run: true };
  },
  // they are on one team against me
  allow(to, by) { return !to.bot || !by.bot; },

  onDie(d) {
    if (!S || S.end) return;
    if (d.id == G.me) {
      S.splats++;
      if (S.splats >= LIVES) S.lose('Out of hearts');
    } else GOALS[S.m.goal.type].die?.(S, d);
  },
  over() {
    if (!S?.end || G.time < S.end.at) return null;
    record();
    return { win: S.end.won ? [G.me] : [] };
  },
};
