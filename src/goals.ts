// Daily and weekly goals. Plain logic on the save data: no screen and no three.js, src/goalsui.ts counts and shows them.
// d.goals = { d: { key, list: [[id, have, done]] }, w: the same, bonus: the bonus of this week is paid }
//
// Called by: goalsui.ts and the save cleaning. Imports nothing from the game.
// Careful: the goals of a day come from the date as a seed, so everybody has the same ones: changing POOL or its order
// changes today's goals for all. An id is also the name goalsui.ts counts, a new goal needs its count() there.
export const PAY = { d: 40, w: 150, all: 300 },
  COUNT = 3;

// id (also what is counted), group (three of one day are of three groups), words, how many for a day and for a week,
// need: the gun you have to own ('melee' = any that is swung), max: the best single go counts, not the sum
const g = (id, group, say, d, w, need = '', max = false) => ({ id, group, say, d, w, need, max });
const s = (one, many) => (n) => (n == 1 ? one : many.replace('#', n.toLocaleString('en-US')));
const gun = (key, name, d = 5, w = 30, need = key) =>
  g('w:' + key, 'gun', s(`1 kill with ${name}`, `# kills with ${name}`), d, w, need);
export const POOL = [
  g('splat', 'splat', s('1 kill', '# kills'), 20, 150),
  g('melee', 'splat', s('1 melee kill', '# melee kills'), 10, 50, 'melee'),
  g('head', 'splat', s('1 headshot', '# headshots'), 5, 30),
  g('air', 'splat', s('Kill from the air', '# kills from the air'), 3, 20),
  g('low', 'splat', s('Kill while nearly out', '# kills while nearly out'), 2, 10),
  g('far', 'splat', s('1 long shot kill', '# long shot kills'), 3, 20),
  g('double', 'splat', s('Kill two at once', '# double kills'), 2, 10),
  g('life', 'splat', s('1 kill in one life', '# kills in one life'), 3, 6, '', true),
  g('power', 'splat', s('Kill with a power weapon', '# kills with power weapons'), 2, 12),
  gun('minigun', 'the Minigun', 8, 50),
  gun('shotgun', 'the Double barrel', 6, 40),
  gun('sniper', 'the Sniper', 5, 30),
  gun('boomerang', 'the Nanarang', 4, 25),
  gun('rpg', 'the RPG'),
  gun('bees', 'the Bee blaster'),
  gun('toaster', 'the Toaster'),
  gun('glove', 'the Spring glove', 4, 25),
  gun('bubble', 'the Bubble blaster', 4, 20),
  gun('freeze', 'Brain freeze', 4, 20),
  gun('flame', 'Hot sauce', 4, 25),
  gun('plunger', 'the Plunger hook', 3, 20),
  g('match', 'match', s('Finish a match', 'Finish # matches'), 2, 12),
  g('win', 'match', s('Win a match', 'Win # matches'), 1, 5),
  g('top3', 'match', s('Finish in the top 3', 'Top 3 in # matches'), 1, 8),
  g('special', 'match', s('Play a special match', 'Play # special matches'), 1, 5),
  g('specialwin', 'match', s('Win a special match', 'Win # special matches'), 1, 3),
  g('bananas', 'loot', s('Collect 1 banana', 'Collect # bananas'), 100, 800),
  g('crate', 'loot', s('Open a crate', 'Open # crates'), 3, 20),
  g('pow', 'loot', s('Grab a power up', 'Grab # power ups'), 3, 20),
  g('golden', 'loot', s('Hold the golden banana 1 second', 'Hold the golden banana # seconds'), 20, 120),
  g('smash', 'loot', s('Smash up the place', 'Smash up the place # times'), 3, 20),
  g('assist', 'loot', s('Help with a kill', 'Help with # kills'), 3, 20),
  g('duel', 'duel', s('Play a 1v1', 'Play # 1v1s'), 1, 8),
  g('duelwin', 'duel', s('Win a 1v1', 'Win # 1v1s'), 1, 5),
  g('round', 'duel', s('Win a 1v1 round', 'Win # 1v1 rounds'), 4, 25),
  g('hround', 'horror', s('Play a Horror round', 'Play # Horror rounds'), 3, 15),
  g('survive', 'horror', s('Survive a Horror round', 'Survive # Horror rounds'), 1, 8),
  g('hide', 'horror', s('Hide 1 second in Horror', 'Hide # seconds in Horror'), 60, 400),
  g('catch', 'horror', s('Catch a runner as the monster', 'Catch # runners as the monster'), 2, 12),
  g('zsplat', 'zombie', s('Kill a zombie', 'Kill # zombies'), 40, 300),
  g('wave', 'zombie', s('Reach wave 1', 'Reach wave #'), 6, 10, '', true),
  g('chief', 'zombie', s('Kill a zombie chief', 'Kill # zombie chiefs'), 1, 5),
  g('escape', 'zombie', s('Escape the zombies', 'Escape the zombies # times'), 1, 3),
  g('revive', 'zombie', s('Get a friend back up', 'Get friends back up # times'), 2, 10),
  g('ride', 'move', s('Ride 1 second', 'Ride for # seconds'), 45, 300),
  g('ridesplat', 'move', s('Kill from a ride', '# kills from a ride'), 3, 15),
  g('fling', 'move', s('Kill with a fling', '# fling kills'), 2, 10),
  g('slam', 'move', s('Kill with a slam', '# slam kills'), 2, 10),
  g('emote', 'move', s('Show off an emote', 'Show off # emotes'), 3, 20),
];
/** Goal by id. */
export const find = (id) => POOL.find((x) => x.id == id);
/** How many it takes, for a day or a week. */
export const amount = (goal, kind) => (kind == 'w' ? goal.w : goal.d);

// ---------- which ones: from the local date alone, so everybody has the same ----------
const pad = (n) => String(n).padStart(2, '0'),
  day = (t) => `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
const monday = (t) => new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7));
/** The date keys of today and this week. */
export const keys = (t = new Date()) => ({ d: day(t), w: day(monday(t)) });
// milliseconds until the next ones
export const until = (kind, t = new Date()) => {
  const next =
    kind == 'd'
      ? new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)
      : new Date(monday(t).getFullYear(), monday(t).getMonth(), monday(t).getDate() + 7);
  return next.getTime() - t.getTime();
};
function order(seed) {
  let h = 2166136261;
  for (const c of seed) {
    h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  }
  const rnd = () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const l = POOL.slice();
  for (let i = l.length - 1; i > 0; i--) {
    const j = (rnd() * (i + 1)) | 0;
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}
// fits(need): whether what you own is enough for it
export function pick(seed, fits) {
  const out = [];
  for (const x of order(seed)) {
    if (out.length == COUNT) {
      break;
    }
    if ((!x.need || fits(x.need)) && !out.some((q) => q.group == x.group)) {
      out.push(x);
    }
  }
  return out;
}
// makes sure d.goals holds the ones of today and of this week. What was picked stays, whatever you open later
export function current(d, fits, t = new Date()) {
  const k = keys(t),
    s = (d.goals ||= { d: null, w: null, bonus: false });
  for (const kind of ['d', 'w']) {
    // a clock set back does not start them again
    if (s[kind]?.list.length && s[kind].key >= k[kind]) {
      continue;
    }
    s[kind] = { key: k[kind], list: pick(kind + k[kind], fits).map((x) => [x.id, 0, false]) };
    if (kind == 'w') {
      s.bonus = false;
    }
  }
  return s;
}
// n more of ev (or, for a best single go, n in one go). Gives what is done now: { goal, kind, pay }, and the bonus as { bonus, pay }
export function add(d, ev, n, fits, t?) {
  const s = current(d, fits, t),
    out = [];
  for (const kind of ['d', 'w']) {
    for (const q of s[kind].list) {
      const x = find(q[0]);
      if (q[2] || x.id != ev) {
        continue;
      }
      const need = amount(x, kind);
      q[1] = Math.min(need, x.max ? Math.max(q[1], n) : q[1] + n);
      if (q[1] < need) {
        continue;
      }
      q[2] = true;
      out.push({ goal: x, kind, pay: PAY[kind] });
    }
  }
  if (!s.bonus && s.w.list.length && s.w.list.every((q) => q[2])) {
    s.bonus = true;
    out.push({ bonus: true, pay: PAY.all });
  }
  return out;
}

// ---------- the save can hold anything ----------
const int = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 1e6) : 0);
/** Any save in, a good one out. */
export function clean(s) {
  if (!s || typeof s !== 'object') {
    return null;
  }
  const part = (p) =>
    p && /^\d{4}-\d\d-\d\d$/.test(p.key) && Array.isArray(p.list)
      ? {
          key: p.key,
          list: p.list
            .filter((q) => Array.isArray(q) && find(q[0]))
            .slice(0, COUNT)
            .map((q) => [q[0], int(q[1]), q[2] === true]),
        }
      : null;
  return { d: part(s.d), w: part(s.w), bonus: s.bonus === true };
}
// two tabs: nothing done is lost
export function merge(d, other) {
  const a = clean(d.goals),
    b = clean(other);
  if (!b) {
    return;
  }
  if (!a) {
    d.goals = b;
    return;
  }
  for (const kind of ['d', 'w']) {
    const x = a[kind],
      y = b[kind];
    if (y && (!x || y.key > x.key)) {
      a[kind] = y;
      if (kind == 'w') {
        a.bonus = b.bonus;
      }
      continue;
    }
    if (!y || x.key != y.key) {
      continue;
    }
    for (const q of x.list) {
      for (const o of y.list) {
        if (o[0] == q[0]) {
          q[1] = Math.max(q[1], o[1]);
          q[2] ||= o[2];
        }
      }
    }
    if (kind == 'w') {
      a.bonus ||= b.bonus;
    }
  }
  d.goals = a;
}
