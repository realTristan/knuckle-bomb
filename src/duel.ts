// Competitive 1v1: rounds, the fair loadout, time out, ties, somebody leaving, the end.
// Everybody keeps the whole state in G.rules.duel, so either side can go on as the host at any moment.
// The host alone starts rounds (duelround) and ends them (duelend). n is the round, and a draw plays the same one
// again with another seed. An old or doubled message is known by these two and does nothing.
import type { Game } from './types/game.ts';
import type { DuelState } from './types/net.ts';
import { V, clamp, rng } from './core.ts';
import { MORE } from './guns/index.ts';
import { RULE_IDS } from './options.ts';

const BEST = 5,
  COUNT = 3.2,
  ROUND = 75,
  END = 1.8,
  SLOW = 1.2;
const TRADE = 0.25; // both splatted within this time is a draw
const REPLAYS = 2; // draws in a row before a coin decides
const GONE = 0.5; // seconds without the other player before the one who stayed wins. The relay has already waited for them
// One from each row: something for far, something for the middle, something for close up.
// Nothing that stuns, holds or finds its target alone.
// far, middle and close
const POOL = [
  ['minigun', 'sniper', 'rpg'],
  ['toaster', 'plunger', 'boomerang'],
  ['shotgun', 'flame', 'glove'],
];
for (const k in MORE) {
  if (MORE[k].duel >= 0) {
    POOL[MORE[k].duel].push(k);
  }
}
// A broken line pauses the round, twice a duel for each player. It goes on from both ends with the health, damage and
// time there was. After that, or when somebody drops out this soon after being hit, the round is lost instead
const PAUSES = 2,
  SORE = 2;
const WHY = ['splat', 'time', 'draw', 'coin', 'left'];

let G: Game,
  D: DuelState = null,
  tools;
const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
const on = () => G.mode == 'duel';
const fromHost = (from) => from === G.me || G.net?.hostId == null || G.net.rules(from);
const rules = () => G.isHost && !G.net?.settling;
const P = (id) => G.players.get(id);
// the two of them, in an order both sides agree on
function pair() {
  // in a tournament js/cup.js says who fights, the others watch
  const l = [];
  if (G.cup?.on) {
    l.push(...G.cup.pair());
  } else {
    for (const p of G.players.values()) {
      if (!p.dummy) {
        l.push(p.id);
      }
    }
  }
  return l.sort((a, b) => (a < b ? -1 : 1)).slice(0, 2);
}
const same = (ids) => ids.length == 2 && D.ids.length == 2 && ids[0] == D.ids[0] && ids[1] == D.ids[1];
const MELEE = Object.keys(MORE).filter((k) => MORE[k].melee && !MORE[k].power);
export function loadFor(seed, rule) {
  if (rule == 'sniper') {
    return ['sniper'];
  }
  if (rule == 'rockets') {
    return ['rpg'];
  }
  const r = rng(seed | 0);
  if (rule == 'melee') {
    const all = [...MELEE];
    return [0, 1, 2].map(() => all.splice((r() * all.length) | 0, 1)[0]);
  }
  return POOL.map((row) => row[(r() * row.length) | 0]);
}
// the host's pick, said with every round so both have the same
const ruleNow = () => G.net?.opts?.rule || G.save.data.set.rule || 'all';

// Best of three against the same one. It lives here, as a rematch makes everything else new.
// key: who. me, him: matches won. bot: the same bot comes back
let series = null;
function tally() {
  const him = D.ids.find((id) => id !== G.me),
    w = D.who[him];
  if (D.set || D.left || !w || !D.ids.includes(G.me) || !D.ids.includes(D.win)) {
    return;
  }
  const key = w.bot ? 'b:' + w.name : 'p:' + him;
  if (!series || series.key != key || series.me > 1 || series.him > 1) {
    series = { key, me: 0, him: 0, bot: w.bot ? { name: w.name, look: { ...w.look } } : null };
  }
  series[D.win == G.me ? 'me' : 'him']++;
  D.set = { me: series.me, him: series.him, over: series.me > 1 || series.him > 1 };
}
function sameBot() {
  const b = series?.bot && [...G.players.values()].find((p) => p.bot && !p.dummy);
  if (!b) {
    return;
  }
  b.name = series.bot.name;
  Object.assign(b.look, series.bot.look);
}
// after a 1v1 against a person: when both have pressed Rematch it starts at once
export function press() {
  if (on() && D && G.phase == 'results' && !D.again[G.me]) {
    G.send('dagain', { id: G.me });
  }
}
function onAgain(d, from) {
  if (!on() || !D || G.phase != 'results' || !D.ids.includes(d.id) || P(d.id)?.owner !== from) {
    return;
  }
  D.again[d.id] = true;
  if (G.isHost && D.ids.every((id) => !P(id) || P(id).bot || D.again[id])) {
    tools.rematch();
  }
}

function fresh(): DuelState {
  return {
    n: 0,
    round: 0,
    best: BEST,
    phase: 'wait',
    t: 0,
    at: 0,
    seed: 0,
    load: [],
    ids: [],
    who: {},
    wins: {},
    dmg: {},
    total: {},
    ties: 0,
    win: null,
    why: '',
    endT: 0,
    down: {},
    goneT: 0,
    waitT: 0,
    left: false,
    net: G.online,
    turn: 0,
    len: ROUND,
    rule: 'all',
    set: null,
    again: {},
    keep: null,
    cut: null,
    pauses: {},
    sore: {},
    held: false,
    away: null,
    told: true,
    backT: 0,
  };
}
const open = () => !!D && D.phase == 'fight';

// ---------- places ----------
function spotOf(i) {
  const s = G.world?.spots?.duel || G.world?.spawns || [],
    a = s[i % Math.max(1, s.length)] || V(0, 0, i ? -12 : 12);
  const y = G.world?.ground ? G.world.ground(a.x, a.z, a.y + 1) : a.y;
  return { p: [a.x, isFinite(y) ? y : a.y, a.z], yaw: a.yaw ?? Math.atan2(a.x, a.z) };
}
// Both sides do this for both players, so nothing has to travel
function place(p, i) {
  const s = spotOf(i);
  if (p.net) {
    p.net.buf.length = 0;
    if (p.net.track) {
      p.net.track.ok = null;
    }
  }
  p.power = null;
  p.meter = 0;
  if (D.load.length) {
    p.load = [...D.load];
    p.w = D.load[0];
  }
  G.local('spawn', { id: p.id, p: s.p, yaw: s.yaw });
  if (D.load.length) {
    p.w = D.load[0];
  }
  p.safe = 0;
  if (D.rule == 'onehit') {
    p.hp = p.maxHp = 1;
  }
}
// my own players, before a round or when one got lost
export function settle(p) {
  const ids = pair();
  if (G.cup?.on && !ids.includes(p.id)) {
    p.alive = false;
    return;
  }
  place(p, Math.max(0, ids.indexOf(p.id)) + D.n);
}
// the next fight of a tournament starts from nothing. turn goes on, so the arena is built new again
export function restart() {
  if (!D) {
    return;
  }
  const turn = D.turn;
  D = G.rules.duel = fresh();
  D.turn = turn;
}

// ---------- rounds ----------
function begin(d, late?) {
  const ids = pair(),
    keep = d.n === D.n ? D.keep : null,
    rule = RULE_IDS.includes(d.rule) ? d.rule : 'all';
  Object.assign(D, {
    n: d.n,
    round: d.n,
    seed: d.seed | 0,
    at: clamp(num(d.at), G.time, G.time + COUNT + 1),
    phase: 'ready',
    load: loadFor(d.seed, rule),
    rule,
    ids,
    dmg: {},
    down: {},
    win: null,
    why: '',
    endT: 0,
    goneT: 0,
    waitT: 0,
    net: G.online,
    turn: D.turn + 1,
    len: keep ? keep.t : ROUND,
    keep: null,
    cut: null,
    sore: {},
    held: false,
    away: null,
  });
  for (const id of ids) {
    const p = P(id);
    D.wins[id] ||= 0;
    D.total[id] ||= 0;
    D.dmg[id] = keep?.dmg[id] || 0;
    D.who[id] = { name: p.name, look: { ...p.look }, bot: p.bot };
  }
  count();
  D.t = D.at - G.time;
  G.endsAt = D.at + D.len;
  G.slow = 1;
  // The arena as good as new. turn is another number each time, replays too, and the same for everybody.
  // Somebody who comes late was just told which blocks are gone, and keeps that
  const W = G.world,
    gone = late && W?.state?.();
  W?.rebuild?.(D.turn);
  if (gone) {
    W.setState(gone);
  }
  G.weapons?.clear?.();
  ids.forEach((id, i) => {
    const p = P(id);
    place(p, i + D.n);
    if (keep?.hp[id]) {
      p.hp = keep.hp[id];
    }
  });
}
// the lists everywhere sort by score
function count() {
  for (const id in D.wins) {
    const p = P(id);
    if (p) {
      p.score = D.wins[id];
    }
  }
}
const newer = (d) =>
  d.n > D.n ||
  (d.n === D.n &&
    ((D.phase == 'end' && D.win == null) || (D.own && !G.isHost && D.phase == 'ready')) &&
    d.seed !== D.seed);
function onRound(d, from) {
  if (!on() || !D || !fromHost(from) || G.phase != 'play' || !Number.isInteger(d.n) || !newer(d)) {
    return;
  }
  begin(d);
  D.own = from === G.me;
}
function onEnd(d, from) {
  if (!on() || !D || !fromHost(from) || G.phase != 'play' || d.n !== D.n || D.phase == 'end' || D.phase == 'wait') {
    return;
  }
  const win = D.ids.includes(d.win) ? d.win : null;
  Object.assign(D, { phase: 'end', win, why: WHY.includes(d.why) ? d.why : 'splat', endT: END, t: 0 });
  D.left = win != null && d.why == 'left';
  if (win == null) {
    D.ties++;
  } else {
    D.ties = 0;
    if (!D.left) {
      D.wins[win] = Math.min(BEST, (D.wins[win] || 0) + 1);
    }
    if (!D.left && D.ids.includes(G.me)) {
      tools.round(win === G.me);
    }
  }
  count();
  for (const id of D.ids) {
    const p = P(id);
    if (p) {
      p.st = {};
    }
  }
  G.slowmo(0.35, SLOW);
  const p = P(win);
  if (p?.alive) {
    G.fx?.confetti?.(p.p.clone().setY(p.p.y + 2), 40);
  }
  if (D.why == 'coin') {
    G.audio?.play?.('coin', { own: 1 });
  }
  if (win == G.me && !over()) {
    G.audio?.play?.('crown', { own: 1 });
  }
}
const over = () => D.left || Object.values(D.wins).some((n) => n >= BEST);
function finish() {
  if (G.cup?.on) {
    return G.cup.won(D.win);
  }
  const ids = Object.keys(D.who),
    win = D.win,
    me = D.who[G.me] ? G.me : null;
  const ranks = ids
    .map((id) => {
      const p = P(id),
        w = D.who[id],
        n = D.wins[id] || 0;
      return {
        id,
        name: w.name,
        look: w.look,
        bot: w.bot,
        score: n,
        rounds: n,
        dmg: Math.round(D.total[id] || 0),
        splats: p?.splats ?? 0,
        deaths: p?.deaths ?? 0,
      };
    })
    .sort((a, b) => Number(b.id == win) - Number(a.id == win) || b.score - a.score)
    .slice(0, 2);
  tally();
  // a room can see more than two people in a row, the last opponent is the one that counts
  tools.finish(ranks, win === me, !!me);
}

// ---------- the host decides ----------
// while the line is down the other side hears it from the snapshot, a late event would only confuse them
const say = (win, why) => G[G.net?.waiting ? 'local' : 'send']('duelend', { n: D.n, win, why });
function judge() {
  const [a, b] = D.ids,
    da = a in D.down,
    db = b in D.down;
  if (da || db) {
    if (G.time - Math.min(D.down[a] ?? 1e9, D.down[b] ?? 1e9) < TRADE) {
      return;
    }
    return da && db ? draw() : say(da ? b : a, 'splat');
  }
  if (D.t > 0) {
    return;
  }
  const off = Math.round(D.dmg[a] || 0) - Math.round(D.dmg[b] || 0);
  if (off) {
    say(off > 0 ? a : b, 'time');
  } else {
    draw();
  }
}
const draw = () => (D.ties < REPLAYS ? say(null, 'draw') : say(D.ids[(rng(D.seed + D.n)() * 2) | 0], 'coin'));
function next() {
  G.send('duelround', {
    n: D.phase == 'end' && D.win == null ? D.n : D.n + 1,
    seed: (Math.random() * 2e9) | 0,
    at: +(G.time + COUNT).toFixed(3),
    rule: ruleNow(),
  });
}

// ---------- a broken line ----------
// The pause is an ended round without a winner, so the same round can simply start again
const clock = () => performance.now() / 1000;
const heard = (p) => p?.net?.buf?.at(-1)?.t ?? clock();
function pause() {
  const fight = D.phase == 'fight';
  if (!fight) {
    D.t = D.len;
  }
  D.cut = { at: clock(), hp: G.self()?.hp }; // my own memory, never sent
  Object.assign(D, { phase: 'end', win: null, why: '', endT: 0, waitT: 0, held: true });
  for (const id of D.ids) {
    const p = P(id);
    if (p) {
      p.st = {};
    }
  }
  D.sure = !fight; // nobody can be hurt before Go
}
// whoever is still there runs the duel now and says what happens
function dropped() {
  const id = D.ids.find((i) => i !== G.me),
    used = D.pauses[id] || 0;
  D.held = false;
  if (used >= PAUSES || (!D.sure && heard(P(id)) - (D.sore[id] ?? -1e9) < SORE)) {
    D.phase = 'fight';
    return say(G.me, 'splat');
  }
  D.pauses[id] = used + 1;
  // what I know of both, whatever the other one says later. Nothing heals in a duel
  const keep = (D.keep = { t: D.t, hp: {}, dmg: { ...D.dmg } });
  for (const i of D.ids) {
    const by = D.ids.find((o) => o !== i);
    keep.hp[i] = clamp(Math.min(num(P(i)?.hp, 100), 100 - (D.dmg[by] || 0)), 1, 100);
  }
  D.away = id;
}

function checkLine() {
  if (!G.net?.waiting) {
    return;
  }
  if ((D.phase == 'ready' || D.phase == 'fight') && !Object.keys(D.down).length) {
    pause();
  }
  if (D.held && G.isHost) {
    dropped();
  }
}

export function update(dt) {
  if (!D || !on() || G.phase != 'play') {
    return;
  }
  const raw = dt > 0 ? G.raw || dt : 0,
    ids = pair();
  // my own line broke while playing a person: nobody wins that
  if (D.net && !G.online && D.n) {
    return G.leave();
  }
  for (const p of G.players.values()) {
    p.meter = 0;
  }

  if (D.phase == 'wait') {
    // online the other side needs a moment to get here
    D.waitT = ids.length == 2 ? D.waitT + raw : 0;
    if (G.isHost && ids.length < 2 && !G.online && !G.cup?.on) {
      G.bots?.fill?.(1);
      sameBot();
    }
    if (rules() && D.waitT > (G.online ? 1.5 : 0.2)) {
      next();
    }
    return;
  }
  // somebody who already fell stays down, the host still counts that
  const broken = !!G.net?.waiting;
  if (broken) {
    D.told = false;
    D.backT = 0;
    checkLine();
    if (D.away) {
      D.waitT += raw;
    }
  }
  if (D.phase == 'end') {
    if ((D.endT -= raw) > 0) {
      return;
    }
    if (over()) {
      return finish();
    }
    // the other one may still be on the way back, and has to hear the score before the next round
    if (same(ids)) {
      if (rules() && !broken && (D.told || (D.backT += raw) > 4)) {
        next();
      }
      return;
    }
  }
  D.goneT = same(ids) ? 0 : D.goneT + raw;
  if (rules() && D.goneT > GONE) {
    const stay = D.ids.find((id) => P(id));
    if (D.phase == 'end') {
      D.phase = 'fight';
    } // the last round was over already, this ends the whole duel
    return say(stay ?? null, 'left');
  }
  if (D.phase == 'ready') {
    D.t = Math.max(0, D.at - G.time);
    if (!D.t) {
      D.phase = 'fight';
      D.t = D.len;
    }
  } else if (D.phase == 'fight') {
    D.t = Math.max(0, D.at + D.len - G.time);
    // a broken line can swallow the news that somebody fell
    for (const id of D.ids) {
      if (P(id)?.alive === false) {
        D.down[id] ??= G.time;
      }
    }
    if (rules() && same(ids)) {
      judge();
    }
  }
}

// ---------- late joiners ----------
export function snapshot() {
  if (!D) {
    return null;
  }
  checkLine(); // this can be asked for before the next frame sees the broken line
  D.told = true;
  const { n, round, seed, at, phase, ties, wins, dmg, total, win, why, left, turn, pauses, len, keep, rule } = D;
  return {
    n,
    round,
    seed,
    at,
    phase,
    ties,
    wins: { ...wins },
    dmg: { ...dmg },
    total: { ...total },
    win,
    why,
    left,
    turn,
    pauses: { ...pauses },
    len,
    keep,
    rule,
  };
}
export function restore(s) {
  if (!D || !s || typeof s !== 'object' || !Number.isInteger(s.n) || s.n < D.n || !s.n) {
    return;
  }
  const ties = clamp(num(s.ties) | 0, 0, REPLAYS + 1),
    mine = s.n === D.n && s.seed === D.seed;
  if (!mine) {
    D.turn = clamp(num(s.turn) | 0, 1, 999) - 1;
    begin(s, true);
  }
  const read = (to, o, max) => {
    for (const id of D.ids) {
      to[id] = clamp(num(o?.[id]), 0, max);
    }
  };
  read(D.wins, s.wins, BEST);
  // I may have to judge this round later, so what I saw of it myself counts more than what the host says
  if (!mine) {
    read(D.dmg, s.dmg, 200);
    read(D.total, s.total, 9999);
  }
  read(D.pauses, s.pauses, PAUSES);
  D.held = false;
  D.len = clamp(num(s.len, ROUND), 0, ROUND);
  D.keep = null;
  if (s.phase == 'end' && s.win == null && s.keep && typeof s.keep === 'object') {
    D.keep = { t: clamp(num(s.keep.t, ROUND), 0, ROUND), hp: {}, dmg: {} };
    read(D.keep.dmg, mine ? D.dmg : s.keep.dmg, 200);
    for (const id of D.ids) {
      D.keep.hp[id] = clamp(num(s.keep.hp?.[id], 100), 1, 100);
    }
    // a host cannot make me weaker than I was
    const was = D.cut?.hp ?? G.net?.had ?? G.self()?.hp;
    if (G.me in D.keep.hp) {
      D.keep.hp[G.me] = clamp(Math.max(D.keep.hp[G.me], num(was)), 1, 100);
    }
  }
  D.at = clamp(num(s.at), G.time - ROUND - 5, G.time + COUNT + 1);
  D.ties = ties;
  if (['ready', 'fight', 'end'].includes(s.phase)) {
    D.phase = s.phase;
  }
  if (D.phase == 'end') {
    Object.assign(D, {
      win: D.ids.includes(s.win) ? s.win : null,
      why: WHY.includes(s.why) ? s.why : '',
      left: !!s.left,
      endT: END,
    });
  }
  D.t = D.phase == 'ready' ? Math.max(0, D.at - G.time) : Math.max(0, D.at + D.len - G.time);
  G.endsAt = D.at + D.len;
  count();
}

// ---------- module ----------
export const live = () => !on() || open();
export function init(g, t) {
  G = g;
  tools = t;
  G.on('duelround', onRound);
  G.on('duelend', onEnd);
  G.on('dagain', onAgain);
  // every side adds up the same numbers
  G.on('hurt', (d) => {
    if (!on() || !open() || d.by == null || d.by == d.id || !D.ids.includes(d.by) || !D.ids.includes(d.id)) {
      return;
    }
    const n = clamp(num(d.dmg), 0, 100);
    D.dmg[d.by] = (D.dmg[d.by] || 0) + n;
    D.total[d.by] = (D.total[d.by] || 0) + n;
  });
  // hits count from when they land here, but not those on somebody who already stopped moving
  const sore = (id, by) => {
    if (on() && open() && by != null && by !== id && clock() - heard(P(id)) < 0.5) {
      D.sore[id] = clock();
    }
  };
  G.on('hurt', (d) => sore(d.id, d.by));
  G.on('hit', (d) => {
    if (d.dmg > 0) {
      sore(d.to, d.by);
    }
  });
  G.on('die', (d) => {
    if (on() && open() && D.ids.includes(d.id)) {
      D.down[d.id] ??= G.time;
    }
  });
  // walking out of a fight loses the round, so it cannot be used to heal
  G.on('gone', (d) => {
    if (on() && D && open() && D.ids.includes(d.id)) {
      D.down[d.id] ??= G.time;
    }
  });
  G.on('renamed', ({ from, to }) => {
    if (!D) {
      return;
    }
    D.ids = D.ids.map((id) => (id === from ? to : id));
    for (const o of [D.wins, D.dmg, D.total, D.down, D.who, D.pauses, D.sore, D.keep?.hp || {}, D.keep?.dmg || {}]) {
      if (from in o) {
        o[to] = o[from];
        delete o[from];
      }
    }
    if (D.win === from) {
      D.win = to;
    }
  });
}
export function reset(mode) {
  if (mode != 'duel') {
    series = null;
  }
  D = G.rules.duel = mode == 'duel' ? fresh() : null;
}
