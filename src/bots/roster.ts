// Adding and removing bots (G.bots.fill, called by manager, lobby and modes) and the dummies of practice.
// Bot looks come from a small drawer (closet) so that few different skins are loaded.
import { G, pick, SHELF, FITS, makePlayer, CHARS, clamp } from '../core.ts';
import { specials, MORE } from '../guns/index.ts';
import { tierOf, botPr } from '../ranks.ts';
import { onlyEarned, wonOf, presOf, creOf, betaOf } from '../road.ts';
import { STYLES, TITLES } from '../names.ts';
import { CAST, MAIN, LONG, HOMING, SEATS } from './table.ts';
import { closet, S, dueling, dummies } from './state.ts';

// ---------- coming and going ----------
// one part of a new bot's looks: the plain one (0) with this chance, else what other() gives
const orPlain = (chance: number, other: () => number) => (Math.random() < chance ? 0 : other());

function addBot() {
  const used = new Set();
  for (const p of G.players.values()) {
    used.add(p.name);
  }
  const open = CAST.filter((c) => !used.has(c[0])),
    who = pick(open.length ? open : CAST);
  const more = specials().filter((k) => !MORE[k].bot.no),
    all = [...MAIN, ...more, ...more],
    load = [pick([...LONG, ...more.filter((k) => MORE[k].bot.long)])];
  while (load.length < 3) {
    const k = pick(all);
    if (!load.includes(k) && (!HOMING.includes(k) || Math.random() < 0.35)) {
      load.push(k);
    }
  }
  // every other skin is one more program for the graphics card, so a match has only a few
  // the nuke launcher is rare, and only for the far shot
  if (Math.random() < 0.07) {
    load[2] = 'nukelauncher';
  }
  while (closet.length < 3) {
    const s = pick(SHELF);
    if (s && !tierOf(s) && !onlyEarned('skin', s) && !closet.includes(s)) {
      closet.push(s);
    }
  }
  // a bot that has prestiged may wear what that gave, nothing higher
  const pr = botPr(who[0], G.net?.level || G.save.data.set.bots),
    may = (kind, l) =>
      l
        .map((_, i) => i)
        .filter((i) => i && !wonOf(kind, i) && !creOf(kind, i) && !betaOf(kind, i) && presOf(kind, i) <= pr);
  const fits = may('avatar', FITS),
    tags = may('tag', STYLES),
    mine = (kind, l) => (pr && Math.random() < 0.7 ? l.findIndex((_, i) => presOf(kind, i) == pr) : -1);
  // on Hard one now and then wears what Zombies or Horror give
  const hard = (G.net?.level || G.save.data.set.bots) == 'hard',
    rare = (kind, l) => (hard && Math.random() < 0.05 ? pick(l.filter((i) => wonOf(kind, i))) : null);
  const wonFit = rare(
      'avatar',
      FITS.map((_, i) => i),
    ),
    wonSkin = rare('skin', SHELF);
  const fit = wonFit ?? mine('avatar', FITS),
    title = mine('title', TITLES),
    tag = mine('tag', STYLES);
  const p = makePlayer({
    id: 'b' + (S.count++).toString(36) + ((Math.random() * 46656) | 0).toString(36),
    name: String(who[0]),
    bot: true,
    owner: G.me,
    look: {
      char: (Math.random() * CHARS.length) | 0,
      fit: fit > 0 ? fit : orPlain(0.35, () => pick(fits)),
      skin: wonSkin ?? (Math.random() < 0.2 ? 0 : pick(closet)),
      tag: tag > 0 ? tag : orPlain(0.5, () => pick(tags)),
      title: title > 0 ? title : orPlain(0.6, () => 1 + ((Math.random() * 7) | 0)),
    },
    load,
    w: load[0],
    alive: false,
  });
  p.p.set(0, -5, 0);
  G.players.set(p.id, p);
  G.local('join', { id: p.id });
}

/** Take a bot out of the match, telling the others through join and gone. */
export function remove(id) {
  const p = G.players.get(id);
  if (!p || !p.bot) {
    return;
  }
  G.local('gone', { id });
  G.players.delete(id);
}

/** Set the number of bots (host only). The ones with the fewest points leave first. */
export function fill(n) {
  if (!G.isHost || G.mode == 'menu') {
    return;
  }
  const bots = [],
    all = [...G.players.values()].filter((p) => !p.dummy);
  for (const p of all) {
    if (p.bot) {
      bots.push(p);
    }
  }
  n = clamp(n | 0, 0, (dueling() && !G.cup?.on ? 2 : G.variants.seats(SEATS)) - (all.length - bots.length));
  // the ones with the fewest bananas leave first
  // and the monster of a round that runs last of all
  const H = G.horror?.on && G.horror.s,
    keep = H && H.phase != 'wait' ? H.monster : null;
  bots.sort((a, b) => Number(a.id === keep) - Number(b.id === keep) || a.score - b.score);
  for (let i = bots.length; i > n; i--) {
    remove(bots.shift().id);
  }
  for (let i = bots.length; i < n; i++) {
    addBot();
  }
}

/** The practice targets on the spots the map names. */
export function addDummies() {
  const spots = S.W?.spots || {},
    list = [];
  for (const s of spots.dummies || []) {
    if (s?.isVector3) {
      list.push({ home: s });
    }
  }
  for (const s of spots.rails || []) {
    if (s?.a) {
      list.push({ home: s.a, to: s.b });
    }
  }
  list.forEach((d, i) => {
    const p = makePlayer({
      id: 'd' + i,
      name: 'Dummy',
      bot: true,
      dummy: true,
      owner: G.me,
      w: null,
      load: [],
      look: { char: i % 4, fit: [0, 0, 1, 0, 2, 0, 3][i % 7], skin: 0 },
    });
    p.home = d.home.clone();
    p.p.copy(d.home);
    p.rail = d.to ? { a: d.home.clone(), b: d.to.clone(), t: i } : null;
    dummies.push(p);
    G.players.set(p.id, p);
    G.local('join', { id: p.id });
  });
}
