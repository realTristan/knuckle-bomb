// What this player has done so far: counted on this screen while playing, kept in save.data.stats
// (types/stats.ts), shown on the Stats page (page(), asked for by career.ts, which also calls init).
// Careful: practice, the hideout and watching do not count (counting()). A new mode needs a name in NAMES, or its games
// are dropped by clean(). A new number needs clean() and merge(). A game counts only when played.ts says so.
// Wins and Matches on the page come from the list of modes, so that they always add up. Kills here are the only kill
// counter: the kill titles (names.ts) read it too.

import type { SavedStats } from './types/stats.ts';
import { G, WEAPONS } from './core.ts';
import { KINDS } from './variants/list.ts';
import { pic } from './locker.ts';
import { counting, played, escapedWithIt } from './played.ts';

const LEVELS = [
  ['easy', 'Easy'],
  ['medium', 'Medium'],
  ['hard', 'Hard'],
];
const NAMES = {
  match: 'Normal match',
  duel: '1v1',
  horror: 'Horror',
  zombie: 'Zombies',
  adventure: 'Adventure',
  ...Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.name])),
};
const TICK = 10,
  TOP_GUNS = 6,
  MOST = 1e7,
  FARTHEST = 300;

// ---------- the save ----------
const int = (v, most = MOST) => (Number.isFinite(v) && v > 0 ? Math.min(Math.floor(v), most) : 0);
export function clean(s?): SavedStats {
  const modes: Record<string, [number, number, number]> = {};
  for (const k of Object.keys(NAMES)) {
    const m = s?.modes?.[k];
    if (Array.isArray(m) && int(m[0])) {
      modes[k] = [int(m[0]), Math.min(int(m[1]), int(m[0])), int(m[2])];
    }
  }
  const wave: Record<string, number> = Object.fromEntries(LEVELS.map(([k]) => [k, int(s?.wave?.[k], 999)]));
  const hwave: Record<string, number> = Object.fromEntries(LEVELS.map(([k]) => [k, int(s?.hwave?.[k], 999)]));
  return {
    secs: int(s?.secs, 1e9),
    kills: int(s?.kills),
    deaths: int(s?.deaths),
    far: int(s?.far, FARTHEST),
    zkills: int(s?.zkills),
    zmost: int(s?.zmost),
    esc: int(s?.esc),
    escw: int(s?.escw, 999),
    wave,
    hwave,
    modes,
  };
}
// the game open in two tabs: no number gets smaller
export function merge(mine, other) {
  const a = clean(mine.stats),
    b = clean(other);
  for (const k of ['secs', 'kills', 'deaths', 'far', 'zkills', 'zmost', 'esc', 'escw']) {
    a[k] = Math.max(a[k], b[k]);
  }
  for (const k in a.wave) {
    a.wave[k] = Math.max(a.wave[k], b.wave[k]);
    a.hwave[k] = Math.max(a.hwave[k], b.hwave[k]);
  }
  for (const k in b.modes) {
    a.modes[k] = b.modes[k].map((n, i) => Math.max(n, a.modes[k]?.[i] || 0)) as [number, number, number];
  }
  mine.stats = a;
}
// a save from before Hardcore has no records of it yet
const saved = (): SavedStats => {
  const s = (G.save.data.stats ||= clean());
  s.hwave ||= clean().hwave;
  return s;
};

// ---------- counting ----------
let run = { zombies: 0, told: false, record: false, over: true, first: 0 };
const level = () => G.net?.level || G.save.data.set.bots || 'medium';
const modeKey = () => (G.mode == 'match' ? G.variants?.id || 'match' : G.mode);

function onDie({ id, by }) {
  if (!counting() || G.phase != 'play') {
    return;
  }
  const s = saved(),
    me = G.self();
  if (id == G.me) {
    s.deaths++;
    G.save.soon();
    return;
  }
  const victim = G.players.get(id);
  if (by != G.me || !victim || victim.dummy || !me) {
    return;
  }
  s.kills++;
  G.local('mysplat');
  if (G.online && !victim.bot && victim.look?.cre > 0) {
    G.local('gotcreator');
  }
  s.far = Math.max(s.far, int(me.p.distanceTo(victim.p), FARTHEST));
  G.save.soon();
}
function onZombie({ by }) {
  if (by != G.me || !counting()) {
    return;
  }
  const s = saved();
  s.zkills++;
  G.local('mysplat');
  s.zmost = Math.max(s.zmost, ++run.zombies);
  G.save.soon();
}
// a wave is held when the next break starts
function onHeld(waves) {
  if (G.mode != 'zombie' || !counting() || waves < 1 || G.zombies?.escaped?.(G.self())) {
    return;
  }
  // Hardcore has records of its own
  const s = saved(),
    k = level(),
    of = G.zombies?.hardcore ? s.hwave : s.wave,
    had = of[k] || 0; // each difficulty has its own record
  if (waves > (of[k] || 0)) {
    of[k] = waves;
  }
  if (waves <= had) {
    return;
  }
  run.record = true;
  G.save.write();
  if (!run.told && had) {
    run.told = true;
    (G.zombies?.say || G.ui?.banner)?.('New record', `${waves} waves held`);
    G.audio?.play?.('crown', { own: true });
  }
}
function onEscape({ ids, wave }) {
  if (!escapedWithIt() || !ids.includes(G.me)) {
    return;
  }
  const s = saved();
  s.esc = (s.esc || 0) + 1;
  s.escw = Math.max(s.escw || 0, wave);
  G.save.write();
}
function onOver() {
  const res = G.rules.results;
  if (run.over || !res || !played() || !res.ranks.some((r) => r.id == G.me)) {
    return;
  }
  run.over = true;
  const k = modeKey(),
    m = NAMES[k] && (saved().modes[k] ||= [0, 0, 0]);
  if (!m) {
    return;
  }
  m[0]++;
  if (k == 'horror' ? G.horrorWon?.() : res.won) {
    m[1]++;
  }
  m[2] = Math.max(m[2], int(res.ranks.find((r) => r.id == G.me).score));
  G.save.write();
}
export const isRecord = () => run.record;
// [normal, Hardcore], over all three kinds of bots
export const bests = () => [saved().wave, saved().hwave].map((w) => Math.max(0, ...Object.values(w || {})));

// ---------- the page ----------
const el = (tag, name?, text?) => {
  const e = document.createElement(tag);
  if (name) {
    e.className = name;
  }
  if (text != null) {
    e.textContent = text;
  }
  return e;
};
const num = (n) => Math.round(n).toLocaleString('en-US');
const clock = (secs) => {
  const h = Math.floor(secs / 3600),
    m = Math.floor(secs / 60) % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
};
const fact = (value, name, tip?) => {
  const e = el('div', 'st-fact');
  e.append(el('b', '', value), el('span', '', name));
  if (tip) {
    e.dataset.tip = tip;
  }
  return e;
};
function card(title, ...inside) {
  const e = el('section', 'st-card');
  e.append(el('h3', '', title), ...inside);
  return e;
}
function zombies(s: SavedStats) {
  const row = el('div', 'st-waves'),
    best = Math.max(...Object.values(s.wave)),
    big = el('div', 'st-big');
  big.append(el('b', '', String(best)), el('span', '', best == 1 ? 'wave held' : 'waves held'));
  const levels = el('div', 'st-levels');
  levels.append(...LEVELS.map(([k, name]) => fact(s.wave[k] ? String(s.wave[k]) : '0', name)));
  row.append(big, levels);
  const hard = Math.max(0, ...Object.values(s.hwave));
  if (hard) {
    const e = el('div', 'st-big st-hard');
    e.append(el('b', '', String(hard)), el('span', '', 'Hardcore'));
    big.after(e);
  }
  const facts = el('div', 'st-facts');
  facts.append(fact(num(s.zkills), 'Zombies killed'), fact(num(s.zmost), 'Most in one game'));
  if (s.esc) {
    facts.append(fact(num(s.esc), 'Escapes'), fact('Wave ' + s.escw, 'Best escape'));
  }
  const e = card('Zombies', row, facts);
  e.classList.add('st-zombies');
  return e;
}
function records(s, d) {
  const e = el('div', 'st-facts st-two');
  e.append(
    ...[
      [d.runs.winBest, 'Wins in a row'],
      [d.runs.koBest, 'Kills in one life'],
      [d.runs.daysBest, 'Days in a row'],
      [s.far, 'Longest kill', ' m'],
    ]
      .filter((r) => r[0] > 0)
      .map(([n, name, unit = '']) => fact(num(n) + unit, name)),
  );
  const c = card('Records', e);
  c.classList.add('st-records');
  return c;
}
function modes(s: SavedStats) {
  const list = el('ul', 'st-modes'),
    all = Object.entries(s.modes).sort((a, b) => b[1][0] - a[1][0]);
  for (const [k, [games, won, best]] of all) {
    const li = el('li'),
      img = el('img'),
      info = el('div'),
      bar = el('span', 'bar'),
      fill = el('i');
    img.src = `art/${k}.webp`;
    img.alt = '';
    img.loading = 'lazy';
    img.draggable = false;
    fill.style.transform = `translateX(${(won / games - 1) * 100}%)`;
    bar.append(fill);
    info.append(
      el('b', '', NAMES[k]),
      bar,
      el('span', '', k == 'zombie' ? `${num(games)} played` : `${num(won)} won of ${num(games)}`),
    );
    li.append(img, info);
    if (best) {
      li.append(fact(num(best), 'Best score'));
    }
    list.append(li);
  }
  return all.length ? card('Modes', list) : null;
}
function guns(d) {
  const top = Object.entries<number>(d.mastery)
      .filter(([k, n]) => n && WEAPONS[k])
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_GUNS),
    list = el('ol', 'st-guns');
  for (const [k, n] of top) {
    const li = el('li');
    li.append(pic(`gun:${k}:${d.skins[k] ?? d.skin}`, 116, 1), el('b', '', WEAPONS[k].n), fact(num(n), 'kills'));
    list.append(li);
  }
  return top.length ? card('Top weapons', list) : null;
}
export function page() {
  const d = G.save.data,
    s = saved(),
    games = Object.values(s.modes).reduce((n, m) => n + m[0], 0),
    wins = Object.values(s.modes).reduce((n, m) => n + m[1], 0),
    top = el('div', 'st-top'),
    grid = el('div', 'st-grid');
  const kills = s.kills + s.zkills;
  top.append(
    fact(num(kills), 'Kills', 'Zombies count too'),
    fact(num(s.deaths), 'Deaths'),
    fact(num(wins), 'Wins'),
    fact(num(games), 'Matches'),
    fact(s.deaths ? (s.kills / s.deaths).toFixed(1) : num(s.kills), 'Kills per death', 'Without zombies'),
    fact(clock(s.secs), 'Played'),
  );
  // only what has something in it
  const rec = records(s, d);
  grid.append(
    ...[
      s.zkills || Math.max(0, ...Object.values(s.wave)) ? zombies(s) : null,
      rec.querySelector('.st-fact') ? rec : null,
      modes(s),
      guns(d),
    ].filter(Boolean),
  );
  if (!grid.children.length) {
    return [el('p', 'st-none', 'Play a match and it shows up here')];
  }
  return [top, grid];
}

export function init() {
  G.on('started', () => {
    run = { zombies: 0, told: false, record: false, over: !counting(), first: 0 };
  });
  G.on('die', onDie);
  G.on('zdie', onZombie);
  G.on('zescaped', onEscape);
  // somebody who came late only gets the waves they were there for
  G.on('zbreak', (d) => {
    run.first ||= d.n;
    onHeld(d.n - run.first);
  });
  G.on('zover', (d) => {
    if (run.first) {
      onHeld(d.n + 1 - run.first);
    }
  });
  G.on('over', onOver);
  setInterval(() => {
    if (counting() && G.phase == 'play' && !document.hidden && !G.screen) {
      saved().secs += TICK;
      G.save.soon();
    }
  }, TICK * 1000);
}
