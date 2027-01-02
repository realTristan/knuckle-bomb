import * as THREE from 'three';
import * as drag from './drag.ts';
import { fits } from './variants/list.ts';
import { MAPS, NAMES as MAPN, picOf, HORRORS, ZOMBIES } from './maps/list.ts';
import { V, clamp, WEAPONS, GUNS, skinOf, SKINS, SHELF, FITS, CHARS } from './core.ts';
import { initCrew, dancer, clearCrew, drawCrew, moveAt, clock } from './crew.ts';
import { pic, setPic, lazy, showMonke, snapSome, BANANA } from './locker.ts';
import { init as initHero, tossed } from './hero.ts';
import * as road from './road.ts';
import * as trophies from './trophies.ts';
import { chip as trophyChip } from './trophyui.ts';
import * as ups from './upgrades.ts';
import * as comfort from './comfort.ts';
import { calm } from './comfort.ts';
import * as keymap from './keys.ts';
import * as hints from './hints.ts';
import * as holds from './status.ts';
import * as options from './options.ts';
import * as fights from './fights.ts';
import * as res from './results.ts';
import { SKY_NAMES, SKY_ICONS, nextSky } from './weather.list.ts';
import { initGuns } from './turning.ts';
import * as rewards from './rewards.ts';
import * as career from './career.ts';
import * as stats from './stats.ts';
import * as pop from './pop.ts';
import * as ranks from './ranks.ts';
import * as hideout from './hideout/items.ts';
import * as goals from './goals.ts';
import * as goalsui from './goalsui.ts';
import * as seasons from './season.ts';
import * as seasonui from './seasonui.ts';
import * as transfer from './transfer.ts';
import * as matchcode from './matchcode.ts';
import * as mastery from './mastery.ts';
import { GOLD, goldOf } from './skins/i.gold.ts';
import { STYLES, ownsTitle, titleOf, paint as paintName, cleanName, NAMEBOX, roll as newName } from './names.ts';
import { LISTS, EXTRA, danceKey } from './extras/list.ts';
import * as story from './adventure/progress.ts';
import * as adventure from './adventure/screen.ts';
import { icon, hasIcon } from './icons.ts';

const $ = (s, r = document) => r.querySelector(s);
let G, me, hud, menu;

// ---------- names: js/names.js ----------
function roll() {
  const d = G.save.data,
    old = d.name;
  do {
    d.name = newName();
  } while (d.name == old);
  G.save.write();
}
// typed. An empty box keeps the name you had
function typed(i) {
  const d = G.save.data,
    n = cleanName(i.value),
    me = G.self();
  if (!n || n == d.name) {
    return;
  }
  d.name = n;
  if (me) {
    me.name = n;
  }
  G.save.write();
  names(i);
}

// ---------- the secret code opens everything. Only its fingerprint is written here ----------
const print = (t) => {
  let x = 0x811c9dc5,
    y = 0x1000193;
  for (const c of new TextEncoder().encode(t)) {
    x = Math.imul(x ^ c, 0x01000193) >>> 0;
    y = Math.imul(y + c, 0x9e3779b1) >>> 0;
    y = (y ^ (y >>> 15)) >>> 0;
  }
  return x.toString(16) + '-' + y.toString(16);
};
let secretT = 0;
// the box as it is when nothing was typed: shut, behind its button, unless it stays open for another try
function secretRest(open?) {
  const f = $('.secret'),
    i = $('input', f);
  clearTimeout(secretT);
  C(f, 'yes', false);
  C(f, 'no', false);
  i.disabled = false;
  i.placeholder = 'Secret code';
  H(f, !!G.save.data.all || open !== true);
  H($('.codeask'), !!G.save.data.all || open === true);
  H($('.allopen'), !G.save.data.all);
}
function secret(f) {
  const i = $('input', f),
    t = i.value.trim().toLowerCase(),
    yes = print(t) == '8dd5fbf2-1a1d8fc8';
  if (!t) {
    return i.focus();
  }
  i.value = '';
  clearTimeout(secretT);
  if (yes) {
    G.save.data.all = true;
    G.save.write();
    G.local('purse');
  }
  i.placeholder = yes ? 'All unlocked' : 'Wrong code';
  H(f, false);
  C(f, 'yes', yes);
  C(f, 'no', !yes);
  i.disabled = yes;
  G.audio?.ui?.(yes ? 'equip' : 'error');
  secretT = setTimeout(() => secretRest(!yes), yes ? 2600 : 1400);
}

// ---------- the save file can hold anything: keep only what makes sense ----------
const LOAD = ['minigun', 'shotgun', 'boomerang'];
function cleanSave() {
  const d = G.save.data || {},
    old = d.set && typeof d.set === 'object' ? d.set : {},
    set = {};
  const count = (v) => (Number.isFinite(+v) && typeof v !== 'object' ? clamp(Math.floor(+v), 0, 1e7) : 0);
  const all = d.all === true,
    { bananas, own } = road.clean(d),
    has = (id) => all || own.includes(id);
  const { rank, runs, duel } = ranks.clean(d),
    won = trophies.clean(d.won);
  const yours = (v, list, kind) =>
    road.earned({ rank, won }, kind, v) ??
    (list == SKINS && ranks.tierOf(v) ? rank.best >= ranks.tierOf(v) : has(kind + ':' + v));
  const part = (v, list, kind?) =>
    Number.isInteger(v) && list[v] && (list != SKINS || SHELF.includes(v)) && (!kind || yours(v, list, kind)) ? v : 0;
  const load = [...new Set(Array.isArray(d.load) ? d.load : [])].filter(
    (k) => typeof k === 'string' && Object.hasOwn(WEAPONS, k) && !WEAPONS[k].power && has('gun:' + k),
  );
  for (const k of LOAD) {
    if (load.length < 3 && !load.includes(k)) {
      load.push(k);
    }
  }
  for (const [k, , lo, hi, , , def] of SLIDES) {
    set[k] = typeof old[k] === 'number' && isFinite(old[k]) ? clamp(old[k], lo, hi) : def;
  }
  set.invert = old.invert === true;
  set.pad = ['mouse', 'trackpad'].includes(old.pad) ? old.pad : '';
  set.aim = ['off', 'low', 'high'].includes(old.aim) ? old.aim : 'auto';
  set.autofire = old.autofire === true;
  set.blood = old.blood === true;
  set.chat = old.chat !== false;
  set.blind = comfort.KINDS.some((k) => k[0] === old.blind) ? old.blind : 'off';
  set.big = ['1', '2'].includes(old.big) ? old.big : '0';
  set.calm = old.calm === true;
  set.keys = keymap.clean(old.keys);
  Object.assign(set, options.clean(old));
  set.quality = ['low', 'high'].includes(old.quality) ? old.quality : 'auto';
  set.bots = ['easy', 'hard'].includes(old.bots) ? old.bots : 'medium';
  set.size = ['s', 'm'].includes(old.size) ? old.size : 'l';
  set.mode = Object.hasOwn(MODES, old.mode) ? old.mode : 'match';
  set.who = Object.hasOwn(WHO, old.who) ? old.who : 'bots';
  const skin = part(d.skin, SKINS, 'skin'),
    splatted = mastery.clean(d.mastery);
  G.save.data = {
    v: d.v,
    name: cleanName(d.name),
    char: part(d.char, CHARS),
    fit: part(d.fit, FITS, 'avatar'),
    tag: part(d.tag, STYLES, 'tag'),
    title: Number.isInteger(d.title) && ownsTitle({ ...d, all, rank, runs }, d.title) ? d.title : 0,
    ...Object.fromEntries(EXTRA.map((k) => [k, part(d[k], LISTS[k], k)])),
    skin,
    skins: Object.fromEntries(
      GUNS.filter((k) => d.skins?.[k] !== undefined).map((k) => [
        k,
        d.skins[k] === GOLD && goldOf({ mastery: splatted }, k) ? GOLD : part(d.skins[k], SKINS, 'skin'),
      ]),
    ),
    mastery: splatted,
    stats: stats.clean(d.stats),
    load: load.slice(0, 3),
    bananas,
    own,
    ups: ups.clean(d.ups),
    splats: count(d.splats),
    wins: count(d.wins),
    matches: count(d.matches),
    best: count(d.best),
    all,
    // streak items switched off, so new ones are on
    streaksOff: [...new Set(Array.isArray(d.streaksOff) ? d.streaksOff : [])].filter(
      (k) => typeof k === 'string' && Object.hasOwn(WEAPONS, k) && WEAPONS[k].power,
    ),
    taught: d.taught === true,
    set,
    rank,
    runs,
    duel,
    won,
    season: seasons.clean(d.season),
    goals: goals.clean(d.goals),
    story: story.clean(d.story),
    den: hideout.clean(d.den),
    // weapons whose hint was shown
    hints: [...new Set(Array.isArray(d.hints) ? d.hints : [])].filter(
      (k) => typeof k === 'string' && Object.hasOwn(hints.HINTS, k),
    ),
  };
}
// the game open in two tabs: progress only ever goes up
function otherTab(e) {
  if (e.key != 'knucklebomb' || !e.newValue) {
    return;
  }
  try {
    // only a change counts for the secret code: a tab that still has it open must not undo Turn off
    const d = JSON.parse(e.newValue),
      was = !!e.oldValue && JSON.parse(e.oldValue).all === true;
    if (was && d.all !== true && G.save.data.all) {
      G.save.data.all = false;
      cleanSave();
      if (G.screen == 'home') {
        home();
      }
      G.local('purse');
    }
    const me = G.save.data;
    if (d.all === true && !was) {
      me.all = true;
    }
    ranks.merge(me, d);
    trophies.merge(me, d);
    stats.merge(me, d.stats);
    // furniture bought in the other tab stays bought
    me.den = hideout.clean({ ...me.den, own: [...(me.den?.own || []), ...hideout.clean(d.den).own] });
    if (Array.isArray(d.own)) {
      me.own = road.clean({ own: [...me.own, ...d.own] }).own;
    }
    ups.merge(me.ups, d.ups);
    if (Array.isArray(d.hints)) {
      me.hints = [
        ...new Set([
          ...(me.hints || []),
          ...d.hints.filter((k) => typeof k === 'string' && Object.hasOwn(hints.HINTS, k)),
        ]),
      ];
    }
    seasons.merge(me, d.season);
    goals.merge(me, d.goals);
    mastery.merge(me, d.mastery);
    story.merge(me, d);
    for (const k of ['bananas', 'splats', 'wins', 'matches', 'best']) {
      if (Number.isFinite(d[k])) {
        me[k] = Math.max(me[k], Math.min(1e7, Math.floor(d[k])));
      }
    }
  } catch {}
}

// ---------- drawn icons (js/icons.js) ----------
const ico = (k, c = '') => icon(k, `ico ${c}`);
const ARROWS = ['left', 'up', 'down', 'right'];
export const cap = (k) =>
  ARROWS.includes(k)
    ? `<kbd class="a">${ico(k)}</kbd>`
    : hasIcon(k)
      ? `<kbd class="m">${ico(k)}</kbd>`
      : `<kbd>${k}</kbd>`;

const el = (t, c?, txt?) => {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (txt != null) {
    e.textContent = txt;
  }
  return e;
};
// write to the page only when something changed
const T = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
const H = (e, v) => {
  if (e._h !== v) {
    e._h = v;
    e.hidden = v;
  }
};
const C = (e, c, on) => {
  const k = '_c' + c;
  on = !!on;
  if (e[k] !== on) {
    e[k] = on;
    e.classList.toggle(c, on);
  }
};
const B = (e, v) => {
  v = Math.round(clamp(v, 0, 1) * 200) / 2;
  if (e._b !== v) {
    e._b = v;
    e.style.transform = `translateX(${v - 100}%)`;
  }
};
const bar = (id, c = '') => `<div class="bar ${c}"><i id="${id}"></i></div>`;
const num = (n) => Math.round(n || 0).toLocaleString('en-US');
const TINT = ['#9cc4ff', '#ff9cc4', '#c9a8ff', '#ffbd80'];
const tint = (p) => TINT[p?.look?.char | 0] || '#fff';
const nick = (e, p, plain = tint(p)) => paintName(e, p?.look, plain);

// ---------- screens ----------
const onPad = () => G.save.data.set.pad == 'trackpad',
  auto = () => G.save.data.set.autofire;
// the real key or button of an action, as cap() takes it (js/keys.js)
const KEY = (a) => G.input?.keyOf?.(a) || '';
const short = (k) => ({ lmb: 'M1', rmb: 'M2', wheel: 'M3' })[k] || k;
// what stays as it is, under the keys you may change
const fixedKeys = () => [
  ['Look', onPad() ? ARROWS : ['mouse', ...ARROWS]],
  ...(onPad() ? [] : [['Change weapon', ['wheel']]]),
  ['Quick chat', ['T']],
  ['Pause', ['Esc']],
];
// name in the save, label, lowest, highest, step, how it reads, first value
const SLIDES = [
  ['vol', 'Volume', 0, 1, 0.05, (v) => Math.round(v * 100), 0.8],
  ['music', 'Music', 0, 1, 0.05, (v) => Math.round(v * 100), 0.6],
  ['sens', 'Look speed', 0.2, 3, 0.1, (v) => v.toFixed(1), 1],
  ['fov', 'Field of view', 70, 110, 1, (v) => Math.round(v), 85],
  ['shake', 'Screen shake', 0, 1.5, 0.1, (v) => Math.round(v * 100), 1],
  ['freeze', 'Freeze on hit', 0, 2, 0.1, (v) => Math.round(v * 100), 1],
];
// what a word alone does not say (js/pop.js shows it)
const TIPS = {
  'who bots': 'Right away, no network',
  'who online': 'Whoever else is looking',
  'who friends': 'Share a room code',
  'pad trackpad': 'Turns auto fire on',
  'aim auto': 'Off with a mouse, on with gamepad or touch',
  'quality auto': 'Picks what your computer can do',
};
// pick one of a few
const PICKS = [
  ['blind', 'Colour blind', comfort.KINDS],
  [
    'big',
    'Bigger text',
    [
      ['0', 'Off'],
      ['1', 'Big'],
      ['2', 'Huge'],
    ],
  ],
  [
    'pad',
    'Controls',
    [
      ['mouse', 'Mouse'],
      ['trackpad', 'Trackpad'],
    ],
  ],
  [
    'aim',
    'Aim help',
    [
      ['auto', 'Auto'],
      ['off', 'Off'],
      ['low', 'Low'],
      ['high', 'High'],
    ],
  ],
  [
    'quality',
    'Graphics',
    [
      ['auto', 'Auto'],
      ['low', 'Low'],
      ['high', 'High'],
    ],
  ],
  [
    'bots',
    'Bots',
    [
      ['easy', 'Easy'],
      ['medium', `Medium<small>${ico('banana')}+25%</small>`],
      ['hard', `Hard<small>${ico('banana')}+50%</small>`],
    ],
  ],
  [
    'size',
    'Map size',
    [
      ['s', 'Small'],
      ['m', 'Medium'],
      ['l', 'Large'],
    ],
  ],
];
const picks = (k) => {
  const [, n, l] = PICKS.find((p) => p[0] == k);
  return `<div class="seg" role="group" aria-label="${n}"><span>${n}</span><div>${l.map(([v, t]) => `<button data-pick="${k}" data-v="${v}"${TIPS[k + ' ' + v] ? ` data-tip="${TIPS[k + ' ' + v]}"` : ''}>${t}</button>`).join('')}</div></div>`;
};
const PLUS = icon('plus');
const HARD = `${icon('flame')}Hardcore`;
const GEAR = icon('gear');
const PAD = {
  mouse:
    '<svg viewBox="0 0 200 170" aria-hidden="true"><path d="M100 30C100 8 128 22 128 2" fill="none" stroke="#1c1230" stroke-width="8" stroke-linecap="round"/><rect x="54" y="30" width="92" height="132" rx="46" fill="#fff" stroke="#1c1230" stroke-width="8"/><path d="M58 84V76a42 42 0 0 1 42-42v50z" fill="#ee2f78"/><path d="M54 88h92M100 32v56" stroke="#1c1230" stroke-width="8"/><rect x="90" y="50" width="20" height="34" rx="10" fill="#ffcb1f" stroke="#1c1230" stroke-width="7"/></svg>',
  trackpad:
    '<svg viewBox="0 0 200 170" aria-hidden="true"><path d="M34 10h132a10 10 0 0 1 10 10v62H24V20a10 10 0 0 1 10-10z" fill="#2f6df6" stroke="#1c1230" stroke-width="8" stroke-linejoin="round"/><path d="M24 82h152l18 70a8 8 0 0 1-8 10H14a8 8 0 0 1-8-10z" fill="#fff" stroke="#1c1230" stroke-width="8" stroke-linejoin="round"/><path d="M40 97h120M36 110h128" stroke="#1c1230" stroke-width="7" stroke-dasharray="13 8"/><path d="M73 124h54l6 26H67z" fill="#ee2f78" stroke="#1c1230" stroke-width="7" stroke-linejoin="round"/></svg>',
};
// three you chose, one from a crate, then the power weapon
const SLOT = [0, 1, 2, 3],
  POW = 4;
// one line of the settings with a slider, and one with a switch
const tip = (t) => (t ? ` data-tip="${t}"` : '');
const slide = (k, t?) => {
  const [, n, a, b, s] = SLIDES.find((q) => q[0] == k);
  return `<label class="slide"${tip(t)}><span>${n}</span><input type="range" data-set="${k}" min="${a}" max="${b}" step="${s}"><output></output></label>`;
};
const tog = (k, n, t?) =>
  `<label class="slide tog"${tip(t)}><span>${n}</span><input type="checkbox" role="switch" data-set="${k}"></label>`;
const SECRET =
  '<form class="secret" hidden><input aria-label="Secret code" placeholder="Secret code" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go"></form><div class="allopen" hidden><span>All unlocked</span><button type="button" data-act="lockall" data-snd="press">Turn off</button></div>';
const group = (n, ...rows) => `<div class="sliders cfg-group"><h3>${n}</h3>${rows.join('')}</div>`;

const CODE = (id) =>
  `<form class="codes"><input ${id} aria-label="Room code" placeholder="Code" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button class="btn white" type="submit" data-snd="start">Join</button></form>`;
// what you can play: name, one line about it, and who with
const MODES = {
  match: ['Normal match', 'Most bananas wins', ['bots', 'online', 'friends']],
  duel: ['1v1', 'First to 5', ['bots', 'online', 'friends']],
  horror: ['Horror', 'One is the monster', ['bots', 'friends']],
  zombie: ['Zombies', 'Hold out together', ['bots', 'friends']],
  practice: ['Practice', 'Try every weapon', []],
};
// does it count towards your rank
const RANKED = ['match', 'duel', 'horror'],
  tag = (m) => (RANKED.includes(m) ? 'Ranked' : 'Not ranked');
// the other kinds of a match, see js/variants.js
const kind = () => (now() == 'match' && options.KINDS[G.save.data.set.kind] ? G.save.data.set.kind : '');
const WHO = { bots: 'Bots', online: 'Online', friends: 'Friends' },
  HALL = { join: 'match', duel: 'duel', horror: 'horror', zombie: 'zombie' };
const art = (k) => `<img src="art/${k}.webp" alt="" draggable="false">`;
const HTML = `
<section class="screen home" data-s="home" hidden>
  <div id="bar"><h1 class="logo">Knuckle <br>Bomb</h1>
    <nav class="nav">${[
      ['home', 'Play'],
      ['locker', 'Locker'],
      ['road', 'Rewards'],
      ['rank', 'Rank'],
    ]
      .map(([k, n]) => `<button data-act="${k}" data-to="${k}" data-snd="open">${n}</button>`)
      .join('')}</nav>
    <button class="bunch" data-act="road" data-snd="open" data-tip="Your bananas">${ico('banana')}<b></b></button>
    <div class="who"><div class="myid"><button class="myrank" data-act="rank" data-snd="open"></button>${NAMEBOX}<button class="roll" data-act="roll" aria-label="Roll a new name" data-tip="Random name">${ico('dice')}</button></div>
      <button class="btn ink sq dn-homebtn" data-act="den" data-snd="open" aria-label="Hideout" data-tip="Your hideout"><svg viewBox="0 0 24 24" aria-hidden="true" stroke="#1c1230" stroke-width="1.6" stroke-linejoin="round"><path d="M10.5 13h3l1 10h-5z" fill="#e0a463"/><path d="M5 9h14v7H5z" fill="#ffcb1f"/><path d="M3 10l9-8 9 8z" fill="#ee2f78"/><path d="M10 16v-3a2 2 0 0 1 4 0v3z" fill="#1c1230"/></svg></button>
      <button class="btn ink sq gear" data-act="settings" data-to="settings" data-snd="open" aria-label="Settings">${GEAR}</button></div></div>
  <div class="tiles" hidden><div class="tmain">${Object.entries(MODES)
    .map(
      ([k, [n, t]]) =>
        `<button class="mode" data-act="mode" data-mode="${k}" data-snd="equip" data-tip="${t}">${art(k)}<em${RANKED.includes(k) ? '' : ' class="no"'}>${tag(k)}</em><span><b>${n}</b></span></button>`,
    )
    .join('')}</div><div class="tkinds">${Object.entries(options.KINDS)
    .map(
      ([k, { name, text }]) =>
        `<button class="mode" data-act="mode" data-mode="match" data-kind="${k}" data-snd="equip" data-tip="${text}">${art(k)}<span><b>${name}</b></span></button>`,
    )
    .join('')}</div></div>
  <div class="above" aria-hidden="true" hidden></div>
  <div class="corner"><button class="codeask" type="button" data-act="code" data-snd="open">Secret code</button>${SECRET}
    <button class="next" data-act="road" data-snd="open" data-tip="Next unlock"></button></div>
  <aside class="side"><button class="mode now" data-act="modes" data-snd="open"><img alt="" draggable="false"><em></em><span><b></b><small></small></span><i>Change</i></button>
    <div class="seg with" role="group" aria-label="Play with"><div>${Object.entries(WHO)
      .map(([k, n]) => `<button data-act="who" data-who="${k}" data-tip="${TIPS['who ' + k]}">${n}</button>`)
      .join('')}</div></div>
    ${picks('bots')}<button class="mapb" type="button" data-act="maps" data-snd="open"></button><div class="zh-chip" hidden></div>${CODE('id="code"')}
    <div class="status" role="status"><p id="netmsg"></p><button class="btn white" data-act="refresh" data-snd="start" hidden>Refresh</button></div>
    <div class="gorow"><button class="btn yel big" data-act="go" data-snd="start">Play</button><button class="btn ink sq optb" data-act="opts" data-snd="open" aria-label="Match settings">${ico('dials')}</button></div><div class="opts" role="group" aria-label="Match settings" hidden></div></aside>
</section>
${Object.entries(HALL)
  .map(
    ([s, k]) =>
      `<section class="screen join" data-s="${s}" hidden><header class="top"><button class="btn white" data-act="back" data-snd="back">Leave</button><h2>${k == 'match' ? 'Lobby' : MODES[k][0]}</h2></header></section>`,
  )
  .join('')}
<div id="room" hidden><div class="floor"></div><ul class="dancers" aria-hidden="true"></ul>
  <div class="rcode"><div><span class="lab">Room code</span><b class="roomcode"></b></div><button class="btn white" data-act="copy">${ico('copy')}<span class="copytxt">Copy link</span></button></div>
  <aside class="side"><ul class="crew"></ul><div class="blk" role="status" hidden></div>
    <div class="lset"><button class="mapb" type="button" data-act="maps" data-snd="open"></button><div class="withbots"><span>Bots</span><div class="seg" role="group" aria-label="Bots">${[['', 'Off'], ...PICKS.find((p) => p[0] == 'bots')[2]].map(([v, n]) => `<button type="button" data-lbots="${v}" data-snd="press">${n}</button>`).join('')}</div></div></div>
    <p class="hcmark" hidden>${HARD}</p><p class="rsay" role="status"></p>
    <div class="gorow"><button class="btn yel big" data-act="enter" data-snd="start">Start</button><button class="btn ink sq optb" data-act="opts" data-snd="open" aria-label="Match settings">${ico('dials')}</button></div><div class="opts" role="group" aria-label="Match settings" hidden></div></aside></div>
<div id="maps" role="dialog" aria-label="Map" hidden><div class="sheet"><header class="top"><button class="btn white" data-act="nomap" data-snd="back">Back</button><h2>Map</h2></header>
  ${picks('size')}
  <div class="scroll"><div class="maps"></div></div></div></div>
<section class="screen pad" data-s="pad" hidden>
  <header class="top"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Mouse or trackpad?</h2></header>
  <div class="duo"><button class="tile yel" data-act="mouse" data-snd="start">${PAD.mouse}<b>Mouse</b></button>
    <button class="tile cyan" data-act="trackpad" data-snd="start">${PAD.trackpad}<b>Trackpad</b></button></div>
</section>
<section class="screen panel settings" data-s="settings" hidden>
  <header class="top"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Settings</h2></header>
  <div class="scroll"><div class="cols cfg">${[
    group(
      'Controls',
      picks('pad'),
      slide('sens'),
      picks('aim'),
      tog('autofire', 'Auto fire', 'Shoots when your aim is on somebody'),
      tog('invert', 'Invert up and down'),
      '<button class="btn ink cfk-open" data-act="keys" data-snd="open">Keys</button>',
    ),
    group(
      'Picture',
      picks('quality'),
      slide('fov', 'How much you see at once'),
      slide('freeze', 'A tiny stop when a hit lands, offline only'),
      slide('shake'),
      tog('blood', 'Blood', 'Red drops, only on your screen'),
    ),
    group('Sound', slide('vol'), slide('music')),
    group('Game', picks('bots'), tog('chat', 'Quick chat', 'T, or d-pad down')),
    group('Accessibility', picks('blind'), picks('big'), tog('calm', 'Less motion', 'Calmer screens and effects')),
  ].join('')}</div>
    <div class="cfk" hidden><div class="cfk-top"><h3>Keys</h3><button class="btn ink cfk-reset" type="button">Reset</button><button class="btn yel" data-act="keysdone" data-snd="back">Done</button></div><dl class="keys"></dl></div></div>
</section>
<section class="screen panel pause" data-s="pause" hidden>
  <div class="scroll"><div class="pcols"><div class="pmain"><h2>Paused</h2><p class="goeson" hidden>The game goes on</p>
    <div id="pcode" hidden><span class="lab">Room code</span><b class="roomcode"></b><button class="btn white" data-act="copy">${ico('copy')}<span class="copytxt">Copy link</span></button></div>
    <button class="btn yel big" data-act="resume" data-snd="start">Resume</button>
    <button class="btn white" data-act="locker" data-snd="open">Locker</button>
    <button class="btn white" data-act="settings" data-snd="open">Settings</button>
    <button class="btn white" data-act="restart" data-snd="start" hidden>Restart</button>
    <button class="btn white" data-act="leave" data-snd="back">Leave</button><p class="leaving" hidden></p></div>
    <div class="people" hidden><h3>Players</h3><ul class="plist"></ul><div class="blk" role="status" hidden></div></div>
    <div class="toys" hidden><h3>Weapons</h3><div class="gungrid"></div>
      <h3>Chaos</h3><div class="chips"></div>
      <h3>Arena</h3><div class="row"><label class="slide tog"><span>Sparring bots</span><input type="checkbox" role="switch" id="bots"></label>
      <button class="btn white" data-act="resetarena" data-snd="start">Reset arena</button></div></div></div></div>
</section>
${res.HTML}
<section class="screen locker" data-s="locker" hidden></section>`;

const HUD = `
<div class="h-tl"><ol id="lb" class="box"></ol></div>
<div class="h-top"><div class="box goal"><div class="gt"><span class="gc"></span><span class="lead">${ico('crown')}<b id="hi"></b></span>
  <span class="mine">${ico('banana')}<b id="my"></b><small class="gn"></small></span></div><div class="bar"><i id="hib"></i><i id="myb"></i></div></div>
  <div class="h-duel" hidden>${[0, 1].map(() => '<div class="box fighter"><span class="face"></span><div><span class="nr"><i></i><span class="nm"></span></span><span class="pips"><i></i><i></i><i></i><i></i><i></i></span></div><div class="bar"><i></i></div></div>').join(`<div class="box dclock"><b></b></div>`)}</div>
  <div id="banner" hidden><b></b><span></span></div></div>
<div class="h-tr"><div id="roomtag" class="box" hidden><span>Room code</span><b></b></div><div id="clock" class="box">${ico('clock')}<b></b></div><div id="chaos" class="box"><span></span><b></b></div><div class="box hcmark" hidden>${HARD}</div><ul id="feed"></ul></div>
<div id="count" hidden><span></span><b></b></div>
<div id="dead" hidden><b class="dt"></b><div class="dk"><span class="dn"></span></div><b class="ds"></b></div>
<div class="h-low"><div id="hint" hidden><kbd></kbd><b></b></div><div id="toast" hidden></div><div id="ride" hidden></div><div id="tips" hidden><span data-tip="move">${['W', 'A', 'S', 'D'].map(cap).join('')}<b>Move</b></span>
  <span data-tip="look">${ARROWS.map(cap).join('')}<b>Look</b></span><span data-tip="fly">${cap('Space')}<b>Hold to fly</b></span><span data-tip="zoom"><b></b></span><span data-tip="fling">${cap('F')}<b>Fling</b></span><span data-tip="fire">${cap('lmb')}<b>Fire</b></span></div></div>
<div class="h-bl box"><div>${ico('heart', 'hp')}${bar('hpb', 'white')}<b id="hpn"></b></div><div>${ico('flame', 'fuel')}${ico('bolt', 'boost')}${bar('fub', 'cyan')}<b></b></div></div>
<div class="h-bm"></div>
<div class="h-ab" hidden>${[
  ['dash', 'slide', 'Dash', '<path d="M3 5l8 7-8 7M12 5l8 7-8 7"/>'],
  ['swarm', 'zoom', 'Missiles', '<path d="M12 2c3 3 4 6 4 10v3H8v-3c0-4 1-7 4-10zM8 12l-3 5h3M16 12l3 5h-3M12 18v4"/>'],
]
  .map(
    (a) =>
      `<div data-a="${a[0]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${a[3]}</svg><b>${a[2]}</b><i></i></div>`,
  )
  .join('')}</div>
<div class="h-br box"><span id="wn"></span><div>${ico('car')}<b id="am"></b><b id="res" hidden></b></div></div>
<div id="tab" class="box" hidden><h2></h2><div class="thead"><span>Monke</span><span>Kills</span><span>Deaths</span><span>Bananas</span></div><ol></ol></div>`;

const E: Record<string, any> = {};
function build() {
  menu.innerHTML = HTML;
  hud.innerHTML = HUD;
  for (const i of [
    'hi',
    'my',
    'hib',
    'myb',
    'lb',
    'banner',
    'toast',
    'clock',
    'chaos',
    'feed',
    'hint',
    'dead',
    'tips',
    'ride',
    'hpb',
    'hpn',
    'fub',
    'wn',
    'am',
    'res',
    'tab',
  ]) {
    E[i] = $('#' + i);
  }
  E.duel = $('.h-duel');
  E.tr = $('.h-tr');
  E.dclock = $('.dclock');
  E.dtime = $('.dclock b');
  E.count = $('#count');
  E.countS = $('#count span');
  E.countN = $('#count b');
  E.men = [...E.duel.querySelectorAll('.fighter')].map((d) => ({
    d,
    face: $('.face', d),
    n: $('.nm', d),
    rb: $('.nr i', d),
    pips: [...d.querySelectorAll('.pips i')],
    hp: $('.bar', d),
    bar: $('.bar i', d),
  }));
  E.lead = $('.lead');
  E.mine = $('.goal .mine');
  E.goal = $('.gn');
  E.goalBox = $('.goal');
  E.goalClock = $('.gc');
  E.bm = $('.h-bm');
  E.clockT = $('#clock b');
  E.chaosN = $('#chaos span');
  E.chaosT = $('#chaos b');
  E.room = $('#roomtag');
  E.roomT = $('#roomtag b');
  E.hintK = $('#hint kbd');
  E.hintT = $('#hint b');
  E.dt = $('.dt');
  E.dk = $('.dk');
  E.dn = $('.dn');
  E.ds = $('.ds');
  E.hard = $('#hud .hcmark');
  E.hpBox = $('.h-bl');
  E.br = $('.h-br');
  E.ab = $('.h-ab');
  E.rows = [0, 1, 2, 3, 4].map(() => {
    const li = el('li'),
      r = el('b', 'rk'),
      n = el('span', 'nm'),
      c = el('span', 'cr'),
      s = el('b', 'sc');
    c.innerHTML = ico('crown');
    li.append(r, n, c, s);
    E.lb.append(li);
    return { li, r, n, c, s };
  });
  E.slots = [...SLOT, POW].map((i) => {
    const d = el('div', i < POW ? 'sl' : 'sl pow'),
      k = el('b', '', i < POW ? i + 1 : 'Q');
    const p = document.createElement('canvas');
    p.width = 116;
    p.height = 95;
    p.className = 'pic';
    const m = el('i', 'meter');
    if (i == POW) {
      d.append(m);
    }
    d.append(p, k);
    if (i == POW) {
      const b = el('span', 'mb');
      b.innerHTML = rewards.icon('streak');
      d.append(b);
    }
    $('.h-bm').append(d);
    return { d, p, m, k };
  });
  comfort.keysPage({ box: $('.settings .keys'), reset: $('.cfk-reset'), cap, fixed: fixedKeys, changed: relabel });
  E.tipEl = Object.fromEntries([...E.tips.children].map((e) => [e.dataset.tip, e]));
  for (const i of menu.querySelectorAll('input[data-set]')) {
    i.addEventListener('input', () => {
      const k = i.dataset.set;
      G.save.data.set[k] = i.type == 'checkbox' ? i.checked : +i.value;
      showSet(i);
      applySet(k);
      if (k == 'autofire') {
        comfort.draw();
      }
    });
    i.addEventListener('change', () => G.save.write());
  }
  for (const b of menu.querySelectorAll('[data-pick]')) {
    b.addEventListener('click', () => {
      choose(b.dataset.pick, b.dataset.v);
      showPicks();
      if (b.dataset.pick == 'bots') {
        G.net?.setLevel?.();
      }
      if (b.dataset.pick == 'size') {
        G.net?.setSize?.();
        setup();
      }
    });
  }
  $('.secret').addEventListener('submit', (e) => {
    e.preventDefault();
    secret(e.target);
  });
  for (const f of menu.querySelectorAll('.codes')) {
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      joinCode($('input', f));
    });
  }
  for (const i of menu.querySelectorAll('.codes input')) {
    i.addEventListener('input', (e) => {
      // a pasted link works too
      const raw = e.target.value,
        v = (/room=([a-z]{5})/i.exec(raw)?.[1] || raw)
          .toUpperCase()
          .replace(/[^A-Z]/g, '')
          .slice(0, 5);
      if (v != e.target.value) {
        e.target.value = v;
      }
    });
  }
  $('#bots').addEventListener('change', (e) => {
    botsOn = e.target.checked;
    sparring();
  });
}
function showSet(i) {
  const k = i.dataset.set,
    v = G.save.data.set[k],
    d = SLIDES.find((s) => s[0] == k);
  if (!d) {
    i.checked = !!v;
    return;
  }
  i.value = v;
  i.style.setProperty('--f', ((v - d[2]) / (d[3] - d[2])) * 100 + '%');
  i.nextElementSibling.textContent = d[5](+v);
}
// a trackpad has no hand free to click with, so it comes with auto fire
function choose(k, v) {
  const s = G.save.data.set;
  if (k == 'quality' && 'quality' in G) {
    G.quality = v;
  }
  if (k == 'pad' && s.pad != v) {
    s.autofire = v == 'trackpad';
  }
  s[k] = v;
  G.save.write();
  if (k == 'blind' || k == 'big') {
    comfort.apply();
  }
  if (k == 'pad') {
    relabel();
  }
}
// between keys and a gamepad the drawings change
let padded = false;
function device() {
  const on = !!G.input?.pad;
  if (on == padded) {
    return;
  }
  padded = on;
  document.body.classList.toggle('padded', on);
  relabel();
  if (tips) {
    drawTips();
  }
}
// the keys drawn on the screen, after one was changed
function relabel() {
  E.slots?.forEach((s, i) => {
    s.k.textContent = i == 3 ? (G.input?.pad ? '' : '4') : short(KEY(i == POW ? 'power' : 'w' + (i + 1)));
  });
  rideOf = null;
}
// the page for changing keys, inside the settings
function keysOpen(on) {
  comfort.stopWait();
  $('.settings .cfk').hidden = !on;
  $('.settings .cfg').hidden = on;
  if (on) {
    comfort.draw();
  }
}
function showPicks() {
  const s = G.save.data.set;
  for (const b of menu.querySelectorAll('[data-pick]')) {
    b.setAttribute('aria-pressed', (s[b.dataset.pick] || 'mouse') == b.dataset.v);
  }
  $('[data-set=autofire]').checked = s.autofire;
  comfort.draw();
}
function applySet(k) {
  const s = G.save.data.set;
  if (k == 'calm') {
    comfort.apply();
  }
  if (k == 'vol' || k == 'music') {
    G.audio?.setVol?.(s.vol, s.music);
  }
  if (k == 'fov' && G.cam && G.mode == 'menu') {
    return;
  }
  if (k == 'fov' && G.cam) {
    G.cam.fov = s.fov;
    G.cam.updateProjectionMatrix();
  }
}

// ---------- one sound rule for every control ----------
const HOT = 'button,input,[role=switch],.slide';
function sounds() {
  let over = null,
    lastTick = 0;
  const ui = (n) => G.audio?.ui?.(n);
  const inside = (e) => e.target.closest?.('.slide') || e.target.closest?.(HOT);
  document.addEventListener('pointerover', (e) => {
    const b = inside(e);
    if (b != over) {
      over = b;
      if (b && !b.disabled) {
        ui('hover');
      }
    }
  });
  document.addEventListener('focusin', (e) => {
    if (inside(e) && e.target.matches(':focus-visible') && inside(e) != over) {
      ui('hover');
    }
  });
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest?.('button');
      if (b) {
        if (b.dataset.snd != 'none') {
          ui(b.dataset.snd || 'press');
        }
      } else if (e.target.matches?.('input[type=checkbox]')) {
        ui('press');
      }
    },
    true,
  );
  document.addEventListener('input', (e) => {
    if (e.target.type == 'range' && performance.now() - lastTick > 60) {
      lastTick = performance.now();
      ui('hover');
    }
  });
  // on letting go of the effects slider, one bang to judge it by: the game may be silent behind the menu
  document.addEventListener('change', (e) => {
    if (e.target.dataset?.set == 'vol') {
      ui('level');
    }
  });
}

// ---------- moving between screens ----------
let keys = false,
  from = 'home',
  rankFrom = 'home',
  cur = null,
  botsOn = false,
  made = false,
  openedAt = 0;
const lobby = () => ['join', 'duel', 'horror', 'zombie'].includes(cur);
// the screen of the kind of room I asked for last
// the bar on top of the menu pages, and the page for picking a mode
const barOn = (s) => G.mode == 'menu' && ['home', 'locker', 'road', 'rank', 'settings'].includes(s);
let pickMode = false;
const now = () => G.save.data.set.mode,
  whoList = () => (kind() ? ['bots', 'friends'] : MODES[now()][2]),
  withWho = () => {
    const l = whoList(),
      w = G.save.data.set.who;
    return l.includes(w) ? w : l[0] || '';
  };
function picking(on) {
  if (on != pickMode) {
    openedAt = performance.now();
  }
  pickMode = on;
  C($('.home'), 'picking', on);
  H($('.tiles'), !on);
  if (keys) {
    $(on ? '.tiles [aria-pressed=true]' : '.home .btn.yel.big').focus({ preventScroll: true });
  }
}
// the panel on the right of the home page
function setup() {
  if (hero) {
    hero.w = 0;
  }
  const m = now(),
    w = withWho(),
    kd = kind(),
    l = whoList(),
    n = kd ? options.KINDS[kd].name : MODES[m][0],
    side = $('.home .side'),
    img = $('.now img');
  const src = `art/${kd || m}.webp`;
  if (img.getAttribute('src') != src) {
    img.src = src;
  }
  const about = kd ? options.KINDS[kd].text : MODES[m][1];
  T($('.now b'), n);
  T($('.now small'), about);
  $('.now').dataset.tip = about;
  T($('.now em'), kd ? 'Not ranked' : m == 'zombie' && G.save.data.set.hardcore ? 'Hardcore' : tag(m));
  C($('.now em'), 'no', !!kd || !RANKED.includes(m));
  for (const b of menu.querySelectorAll('.tiles .mode')) {
    b.setAttribute('aria-pressed', b.dataset.mode == m && (b.dataset.kind || '') == kd);
  }
  H($('.with', side), !l.length);
  for (const b of side.querySelectorAll('[data-who]')) {
    H(b, !l.includes(b.dataset.who));
    b.setAttribute('aria-pressed', b.dataset.who == w);
  }
  const lvl = $('[data-pick=bots]', side).closest('.seg');
  H(lvl, w != 'bots');
  T(lvl.firstElementChild, m == 'zombie' ? 'Difficulty' : 'Bots'); // it sets how tough the zombies are
  const map = $('.mapb', side);
  H(map, w != 'bots');
  const id = G.maps?.[m] || '';
  mapName(
    map,
    m != 'match' || fits(kd, id) ? id : '',
    true,
    m == 'match' || m == 'horror' ? G.save.data.set.size : 'l',
  );
  drawOpts();
  trophyChip($('.zh-chip', side), !kd && (m == 'zombie' || m == 'horror') ? m : '');
  H($('.codes', side), w != 'friends');
  const go = $('[data-act=go]');
  T(go, w == 'friends' ? 'Host a lobby' : 'Play');
  C(go, 'long', w == 'friends');
  C(go, 'shut', G.noNet && w && w != 'bots');
}
const roomScreen = () => (['duel', 'horror', 'zombie'].includes(G.net?.last) ? G.net.last : 'join');
function back() {
  if (cur == 'den') {
    return G.den.back();
  } // decorating, see js/hideout
  if (lobby()) {
    const r = G.net?.room;
    if (!r?.host || r.random || r.people.length < 2) {
      return leaveLobby();
    }
    return void pop
      .sure($(`[data-s=${cur}] [data-act=back]`, menu), {
        title: 'Leave the lobby?',
        text: 'Your friends are in it.',
        yes: 'Leave',
        no: 'Stay',
        bad: true,
      })
      .then((yes) => {
        if (yes && lobby()) {
          leaveLobby();
        }
      });
  }
  if (cur == 'home') {
    return picking(false);
  }
  // one step at a time: out of the keys page first
  if (cur == 'settings' && !$('.settings .cfk').hidden) {
    return keysOpen(false);
  }
  // Esc on the prestige show is the same as Done
  if (cur == 'prestige') {
    return G.setScreen('rank');
  }
  // with the bar on top, back is always home
  if (barOn(cur)) {
    return G.setScreen('home');
  }
  if (cur == 'unlocked') {
    return rewards.on();
  }
  if (cur == 'road') {
    return rewards.back();
  }
  if (cur == 'rank') {
    return G.setScreen(rankFrom);
  }
  G.setScreen(cur == 'locker' || cur == 'settings' ? from : cur == 'pause' ? null : 'home');
}
function leaveLobby() {
  leaveNet();
  return G.mode != 'menu' ? G.leave() : G.setScreen('home');
}
function onScreen(s) {
  if ((s == 'locker' || s == 'settings') && ['home', 'pause', 'results'].includes(cur)) {
    from = cur;
  }
  rewards.leaving(s, cur);
  if (s == 'rank' && ['home', 'locker', 'results'].includes(cur)) {
    rankFrom = cur;
  }
  cur = s;
  openedAt = performance.now();
  // a question does not follow you to another screen, the answer does
  if (blk) {
    setBlk(blk.ask ? null : { ...blk, t: openedAt + 2000 });
  }
  for (const e of menu.children) {
    e.hidden = !s || e.dataset.s != s;
  } // the map picker has no name and always closes
  hud.hidden = !!s || G.mode == 'menu';
  E.tab.hidden = true;
  E.tab._h = true;
  if (s != 'results') {
    res.drop();
  }
  optSheet(false);
  keysOpen(false);
  showPicks();
  const sec0 = s && $(`[data-s=${s}]`, menu),
    bar = $('#bar');
  C(menu, 'withbar', barOn(s));
  bunch();
  if (barOn(s)) {
    sec0.prepend(bar);
    names();
    career.chip($('.myrank'));
    for (const b of bar.querySelectorAll('[data-to]')) {
      b.toggleAttribute('aria-current', b.dataset.to == s);
    }
  }
  if (lobby()) {
    sec0.append($('.status'), $('#room'));
    joinNote('');
    hud.hidden = true;
  }
  if (toastT) {
    placeToast();
  }
  if (s == 'home') {
    home();
  }
  // a game that runs keeps the bots it began with
  if (s == 'settings') {
    H($('[data-s=settings] [data-pick=bots]').closest('.seg'), !['menu', 'practice', 'den'].includes(G.mode));
  }
  if (s == 'settings') {
    menu.querySelectorAll('input[data-set]').forEach(showSet);
  }
  if (s == 'pause') {
    pause();
    const c = $('.leaving');
    H(c, !career.costly());
    T(c, G.mode == 'duel' ? 'Leaving now counts as a loss' : 'Leaving now counts as last place');
  }
  if (s == 'road') {
    rewards.road();
  }
  if (s == 'rank') {
    career.screen();
  }
  if (s == 'unlocked') {
    rewards.show();
  }
  if (s == 'results') {
    res.show();
  }
  const sec = s && $(`[data-s=${s}]`, menu);
  if (sec) {
    sec.querySelectorAll('.scroll').forEach((e) => {
      e.scrollTop = 0;
    });
    if (keys) {
      (s == 'locker'
        ? $('.tab[aria-selected=true]', sec)
        : [...sec.querySelectorAll('.btn.yel.big')].find((b) => b.offsetWidth) || $('.btn', sec)
      )?.focus({ preventScroll: true });
    }
  } else {
    document.activeElement?.blur?.();
  }
}
const names = (but?) =>
  document.querySelectorAll('.myname').forEach((i) => {
    if (i != but) {
      i.value = G.save.data.name;
    }
    paintName(i, G.save.data);
  });
function home() {
  $('.home .gorow').before($('.status'));
  joinNote('');
  picking(false);
  setup();
  if (!$('.secret.yes')) {
    secretRest();
  }
  const n = rewards.nextUp(''),
    b = $('.next');
  b.hidden = !n;
  if (n) {
    b.replaceChildren(...n);
  }
  seasonui.home(G);
}
const play = (mode) => {
  if (mode != 'practice') {
    return G.maps.go(mode);
  }
  G.start(mode);
  sparring();
};
function quick(kind = 'match') {
  net(() => G.net.quick(kind));
}
// the bananas I can spend, on top of every menu page
function bunch() {
  const n = road.wallet(),
    t = n < 1e5 ? n.toLocaleString('en-US') : Math.floor(n / 1000).toLocaleString('en-US') + 'K';
  T($('.bunch b'), t);
  $('.bunch').setAttribute('aria-label', n + ' bananas');
}
function leaveNet() {
  made = asking = false;
  note = '';
  try {
    G.net?.leave?.();
  } catch {}
}

// the first time: what are you playing with? Then on to what you pressed
let then = null;
function ask(f) {
  if (G.save.data.set.pad || G.input?.touch || G.input?.pad) {
    return f();
  }
  then = f;
  G.setScreen('pad');
}
function padIs(v) {
  choose('pad', v);
  const f = then || (() => G.setScreen('home'));
  then = null;
  f();
}

const ACT = {
  code(b) {
    H(b, true);
    H($('.secret'), false);
    $('.secret input').focus({ preventScroll: true });
  },
  keys: () => keysOpen(true),
  keysdone: () => keysOpen(false),
  home: () => (cur == 'home' ? picking(false) : G.setScreen('home')),
  modes: () => picking(!pickMode),
  mode(b) {
    if (b.dataset.mode == 'match') {
      choose('kind', b.dataset.kind || '');
    }
    choose('mode', b.dataset.mode);
    setup();
    joinNote('');
    if (G.W < G.H) {
      picking(false);
    }
  },
  who(b) {
    choose('who', b.dataset.who);
    setup();
    joinNote('');
  },
  go() {
    const m = now(),
      w = withWho();
    if (w == 'online') {
      return G.noNet ? quick(m) : ask(() => quick(m));
    }
    if (w == 'friends') {
      return ask(() => {
        made = true;
        net(() => G.net.host(false, m));
      });
    }
    ask(() => {
      leaveNet();
      play(m);
    });
  },
  mouse: () => padIs('mouse'),
  trackpad: () => padIs('trackpad'),
  locker: () => G.setScreen('locker'),
  settings: () => G.setScreen('settings'),
  den: () =>
    ask(() => {
      leaveNet();
      G.den.enter();
    }),
  road: () => rewards.open(),
  rank: () => G.setScreen('rank'),
  back,
  resume: () => G.setScreen(null),
  async restart(b) {
    if (await pop.sure(b, { title: 'Restart the mission?', yes: 'Restart', no: 'Stay' })) {
      adventure.restart();
    }
  },
  async leave(b) {
    const asks = G.screen == 'pause' && (career.costly() || G.mode == 'zombie' || G.mode == 'horror' || G.variant);
    // Menu sits right beside Lobby, and the host takes the room's seat with them
    if (
      G.screen == 'results' &&
      G.online &&
      G.isHost &&
      reals().length &&
      !(await pop.sure(b, {
        title: 'Leave the room?',
        text: 'Your friends are in it.',
        yes: 'Leave',
        no: 'Stay',
        bad: true,
      }))
    ) {
      return;
    }
    if (
      asks &&
      !(await pop.sure(b, {
        title: 'Leave the match?',
        text: career.costly()
          ? G.mode == 'duel'
            ? 'It counts as a loss.'
            : 'It counts as last place.'
          : G.online
            ? 'It goes on without you.'
            : 'This game ends here.',
        yes: 'Leave',
        no: 'Stay',
        bad: true,
      }))
    ) {
      return;
    }
    career.quit();
    leaveNet();
    if (G.mode != 'menu') {
      G.leave();
    }
  },
  // back to what was really earned
  async lockall(b) {
    if (
      !(await pop.sure(b, {
        title: 'Turn the code off?',
        text: 'You keep what you earned.',
        yes: 'Turn off',
        bad: true,
      }))
    ) {
      return;
    }
    G.save.data.all = false;
    cleanSave();
    G.save.write();
    G.local('purse');
    secretRest();
    if (keys) {
      $('.codeask').focus({ preventScroll: true });
    }
  },
  roll(b) {
    roll();
    names();
    b.classList.remove('spin');
    void b.offsetWidth;
    b.classList.add('spin');
  },
  again() {
    again();
  },
  enter() {
    const r = G.net?.room;
    if (r?.random && r.duel) {
      leaveNet();
      return play('duel');
    }
    if (r) {
      G.net.start();
    }
  },
  maps: () => mapSheet(true),
  opts: () => optSheet(true),
  noopts: () => optSheet(false),
  goal: (b) => setOpt('goal', +b.dataset.v),
  nomap: () => mapSheet(false),
  map(b) {
    if (G.net?.room) {
      G.net.setMap(b.dataset.map);
    } else {
      G.maps[now()] = b.dataset.map;
    }
    setup();
    mapSheet(false);
    netLook();
  },
  copy,
  // a browser may keep old scripts for a while, so ask for each again
  async refresh() {
    const l = performance
      .getEntriesByType('resource')
      .map((r) => r.name)
      .filter((u) => u.startsWith(location.origin) && /\.(js|css)(\?|$)/.test(u));
    await Promise.allSettled(l.map((u) => fetch(u, { cache: 'reload' })));
    location.reload();
  },
  resetarena() {
    G.start('practice');
    sparring();
  },
};
// the second half of a double click must not press something on the next screen,
// and neither may the trigger finger when a match ends
const tooSoon = () =>
  G.screen && performance.now() - openedAt < (G.screen == 'results' ? 800 : G.screen == 'unlocked' ? 500 : 0);
function guard(e) {
  const on = e.target.closest?.('#menu');
  if (on && (tooSoon() || (e.detail > 1 && performance.now() - openedAt < 400))) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}
function onClick(e) {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) {
    ACT[b.dataset.act]?.(b);
  }
}
function onKey(e) {
  // the keys page is waiting for this one
  if (comfort.onKey(e)) {
    return;
  }
  keys = true;
  // a held key presses a button once, never again and again
  if (
    /^(Enter|NumpadEnter|Space)$/.test(e.code) &&
    e.target.matches?.('button,input[type=checkbox]') &&
    (e.repeat || tooSoon())
  ) {
    e.preventDefault();
    return;
  }
  if (!overlay.hidden) {
    if (e.code == 'Escape') {
      e.preventDefault();
    }
    return;
  }
  if (e.code == 'Tab' && !$('#maps').hidden) {
    const l = [...$('#maps').querySelectorAll('button')].filter((b) => b.offsetWidth),
      i = l.indexOf(document.activeElement);
    if (i < 0 || i == (e.shiftKey ? 0 : l.length - 1)) {
      e.preventDefault();
      l.at(e.shiftKey ? -1 : 0)?.focus();
    }
    return;
  }
  if (e.code == 'Escape' && !$('#maps').hidden) {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    return mapSheet(false);
  }
  if (e.code == 'Escape' && G.party?.esc()) {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    return;
  }
  if (e.code == 'Escape' && optOpen) {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    return optSheet(false);
  }
  if (e.code == 'Escape' && blk?.ask) {
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    return setBlk(null, blk.id);
  }
  if (!G.screen || e.ctrlKey || e.metaKey || e.altKey) {
    return;
  }
  const text = e.target.matches?.('input:not([type=range]):not([type=checkbox])');
  // a gamepad cannot type, so it must not get stuck in a text box: B lets go, the d-pad walks on
  if (text && !e.isTrusted && e.code == 'Escape') {
    e.preventDefault();
    e.target.blur();
    return;
  }
  const typing = text && e.isTrusted;
  if (e.code == 'Escape' || (e.code == 'KeyP' && G.screen == 'pause')) {
    if (typing && e.target.value) {
      e.target.value = '';
      e.preventDefault();
      return;
    }
    if (e.repeat || (G.screen == 'home' && !pickMode) || G.screen == 'results') {
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    back();
    return;
  }
  // arrows move to the closest control in that direction
  const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
  if (
    !D ||
    typing ||
    (e.target.type == 'range' && D[0]) ||
    (e.target.closest?.('.rail') && D[0]) ||
    (e.target.getAttribute?.('role') == 'tab' && along(e.target, D))
  ) {
    return;
  }
  // whatever lies on top has the arrows to itself
  const top = [$('#pt-sheet'), $('#maps'), $('#wa-ask')].find((s) => s && !s.hidden);
  const sec = top || (G.screen == 'photo' ? $('#ph-box') : $(`[data-s=${G.screen}]`, menu)),
    at = document.activeElement?.getBoundingClientRect();
  if (!sec || !at) {
    return;
  }
  e.preventDefault();
  if (!sec.contains(document.activeElement)) {
    ($('.btn.yel.big', sec) || $('button', sec))?.focus();
    return;
  }
  let best = null,
    bd = 1e9;
  for (const q of sec.querySelectorAll('button,input')) {
    if (q == document.activeElement || q.disabled) {
      continue;
    }
    const r = q.getBoundingClientRect();
    if (!r.width) {
      continue;
    }
    const x = r.left + r.width / 2 - at.left - at.width / 2,
      y = r.top + r.height / 2 - at.top - at.height / 2;
    const f = x * D[0] + y * D[1],
      s = Math.abs(x * D[1]) + Math.abs(y * D[0]);
    if (f > 4 && f + s * 2 < bd) {
      bd = f + s * 2;
      best = q;
    }
  }
  best?.focus();
}

// a column or a row of tabs: is the arrow along it? The other way leaves the tabs
function along(tab, D) {
  const [a, b] = tab.parentElement.children;
  return !!(b && b.offsetTop > a.offsetTop + 4 ? D[1] : D[0]);
}
// ---------- online ----------
function joinNote(t, bad?) {
  // who you just blocked, when that also took you out of the room
  if (!bad && blk && !blk.ask && performance.now() < blk.t) {
    t = `Blocked ${blk.name}${t ? '. ' + t : ''}`;
  }
  T($('#netmsg'), t);
  C($('#netmsg'), 'bad', bad);
  netLook();
}
const WHY = {
  closed: 'That room is closed now',
  lost: 'Connection lost',
  nobody: 'Nobody came, so the room closed',
  full: 'That room is full',
  early: 'Not started yet',
  'not found': 'No room with that code',
  version: 'Refresh the page',
  'old host': 'Ask the host to refresh the page',
  many: 'Too many tries. Wait a minute',
  today: 'Online play is full for today',
  removed: 'You were taken out of that room',
  unavailable: 'Online play is not open yet',
  away: 'You were away for too long',
  'no watching': 'A 1v1 cannot be watched',
};
const SAY = {
  finding: 'Looking for players',
  making: 'Opening your room',
  joining: 'Joining',
  alone: 'Looking for players',
  again: 'Connection lost, trying again',
};
let asking = false,
  note = '',
  noteT = 0;
function onNet({ status, why }) {
  const at = roomScreen();
  asking = status in SAY;
  const bad = status == 'failed' && (WHY[why] || 'Could not connect. Try again');
  // the match goes on with bots when the connection drops
  if (['match', 'duel', 'horror', 'zombie', 'den'].includes(G.mode) && !lobby()) {
    if (bad) {
      toast(why == 'lost' ? 'Connection lost. Bots took over' : bad);
    } else if (status == 'again') {
      toast(SAY.again);
    }
  } else if ((asking || status == 'lobby') && G.screen != 'locker' && cur != at) {
    G.setScreen(at);
  }
  // no room: back to where you can try again
  else if (bad && lobby() && !G.net?.room) {
    G.audio?.ui?.('error');
    G.setScreen('home');
  } else if (bad && cur == 'pad') {
    G.setScreen('home');
  } else if (bad && cur == 'home') {
    G.audio?.ui?.('error');
  }
  for (const e of menu.querySelectorAll('.join')) {
    C(e, 'busy', asking);
  }
  // the second half of a double click must not press something in a room that just opened
  if (status == 'lobby') {
    openedAt = performance.now();
  }
  H($('[data-act=refresh]'), !bad || why != 'version');
  joinNote(bad || SAY[status] || '', bad);
}
// who came and went: a line in the lobby, a short message in the match
function onWho({ name, what }) {
  const t = what == 'host' ? 'You are the host now' : `${name} ${what}`;
  if (G.mode != 'menu') {
    return toast(t);
  }
  note = t;
  noteT = performance.now() + 3000;
  netLook();
  G.audio?.ui?.(what == 'left' ? 'back' : 'equip');
}
function net(f) {
  const off = () => onNet({ status: 'failed', why: 'offline' });
  if (!G.net || G.noNet) {
    return onNet({ status: 'failed', why: 'unavailable' });
  }
  try {
    Promise.resolve(f()).catch(off);
  } catch {
    off();
  }
}
function joinCode(i) {
  const c = i.value;
  if (c.length < 5) {
    G.audio?.ui?.('error');
    i.focus();
    return joinNote('Codes have 5 letters', 1);
  }
  ask(() => net(() => G.net.join(c)));
}
function netLook() {
  const code = String(G.net?.code || '').slice(0, 5),
    room = G.net?.room,
    on = !!code && (G.online || !!room),
    hunt = !!room?.random;
  menu.querySelectorAll('.roomcode').forEach((e) => T(e, code));
  H($('#pcode'), !on || !!room);
  // a fresh room waits here so you can send the link before you play
  H($('#room'), !on || !lobby());
  H($('.status'), lobby() ? on && !hunt : !$('#netmsg').textContent);
  people();
  party(room);
  // a room you made shows its code until somebody joins
  const alone = on && !room && made && ![...G.players.values()].some((p) => !p.bot && p.id != G.me);
  H(E.room, !alone);
  if (alone) {
    T(E.roomT, code);
  }
}
// who is in the lobby, and what its host can set
let crewSig = '',
  title = '';
// the button with the picked map. Guests see it, but cannot press it
const mapIn = (id) => {
  const s = el('span', 'mpic');
  s.innerHTML = picOf(id);
  return [s, el('b', '', MAPN[id] || 'Random map')];
};
function mapName(b, id, free, size) {
  const sig = id + free + size,
    big = { s: 'Small', m: 'Medium' }[size];
  if (b.sig === sig) {
    return;
  }
  b.sig = sig;
  b.disabled = !free;
  if (free) {
    delete b.dataset.tip;
  } else {
    b.dataset.tip = 'The host picks the map';
  }
  b.setAttribute('aria-label', 'Map: ' + (MAPN[id] || 'Random') + (big ? ', ' + big : ''));
  const [p, name] = mapIn(id);
  if (big) {
    name.append(el('small', '', big));
  }
  b.replaceChildren(p, name, ...(free ? [el('span', 'chg', 'Change')] : []));
}
// ---------- match settings: one button next to Play, in the same panel. The cross, Done and Esc all just go back ----------
let optOpen = false,
  optKey = '';
const optNow = () => {
  const r = lobby() && G.net?.room,
    mode = r ? (r.zombie ? 'zombie' : r.horror ? 'horror' : r.duel || r.cup ? 'duel' : 'match') : now(),
    pub = r ? r.random : withWho() == 'online';
  return {
    box: r ? $('#room .side') : $('.home .side'),
    mode,
    fixed: pub || (!!r && !r.host),
    pub,
    o: r ? r.opts : pub ? { ...options.FULL, ups: mode != 'duel' } : options.forMode(G.save.data.set, mode),
  };
};
function optSheet(open) {
  if (open == optOpen) {
    return;
  }
  const { box } = optNow();
  optOpen = open;
  optKey = '';
  openedAt = performance.now();
  drawOpts();
  if (open) {
    $('.opts [data-o=done]', box)?.focus({ preventScroll: true });
  } else if (keys) {
    $('.optb', box)?.focus({ preventScroll: true });
  }
}
function setOpt(k, v) {
  if (optNow().fixed) {
    return;
  }
  G.save.data.set[k] = v;
  G.save.write();
  G.net?.setOpts?.();
  drawOpts();
  if (k == 'hardcore' && cur == 'home') {
    setup();
  }
}
// a match code brings its mode and its rules. In a lobby the mode is the room's own
function useCode({ mode, o }) {
  const now = optNow(),
    room = lobby() && G.net?.room,
    plain = Object.hasOwn(MODES, mode);
  // a kind of normal match is a rule of it, not a mode of its own
  if (!plain) {
    o = { ...o, kind: mode };
    mode = 'match';
  }
  if (now.fixed || (room && mode != now.mode)) {
    return false;
  }
  if (!room) {
    choose('mode', mode);
  }
  Object.assign(G.save.data.set, o);
  G.save.write();
  G.net?.setOpts?.();
  if (room) {
    drawOpts();
  } else {
    setup();
    optKey = '';
    drawOpts();
  }
  return true;
}
function drawOpts() {
  const { box, mode, fixed, pub, o } = optNow(),
    any = options.has(mode);
  if (!any && optOpen) {
    optOpen = false;
  }
  for (const s of menu.querySelectorAll('.side')) {
    const on = optOpen && s == box;
    C(s, 'setting', on);
    H($('.opts', s), !on);
  }
  H($('.optb', box), !any || (lobby() && !!G.net?.room?.random));
  const key = optOpen ? JSON.stringify([mode, fixed, pub, o]) : '';
  if (key == optKey) {
    return;
  }
  optKey = key;
  if (!optOpen) {
    return;
  }
  const host = $('.opts', box),
    at = host.contains(document.activeElement) ? document.activeElement.dataset.o : '',
    top = el('header'),
    done = el('button', 'btn yel big', 'Done'),
    rows = el('div', 'rows');
  done.type = 'button';
  done.dataset.act = 'noopts';
  done.dataset.snd = 'back';
  done.dataset.o = 'done';
  top.append(el('h3', '', 'Match settings'));
  for (const [k, [name, modes, line]] of Object.entries(options.SWITCHES)) {
    if (modes.includes(mode) && (!o.kind || options.KINDS[o.kind].has.includes(k))) {
      const l = el('label', 'slide tog'),
        i = el('input');
      i.type = 'checkbox';
      i.setAttribute('role', 'switch');
      i.checked = o[k];
      i.disabled = fixed;
      i.dataset.o = k;
      i.onchange = () => setOpt(k, i.checked);
      if (line) {
        l.dataset.tip = line;
      }
      l.append(el('span', '', name), i);
      rows.append(l);
    }
  }
  if (mode == 'match' && !o.kind) {
    const s = el('div', 'seg goals'),
      d = el('div');
    for (const n of options.GOALS) {
      const b = el('button', '', n);
      b.type = 'button';
      b.dataset.act = 'goal';
      b.dataset.v = n;
      b.dataset.o = 'g' + n;
      b.dataset.snd = 'press';
      b.disabled = fixed;
      b.setAttribute('aria-pressed', n == o.goal);
      d.append(b);
    }
    d.setAttribute('role', 'group');
    d.setAttribute('aria-label', 'Bananas to win');
    s.append(el('span', '', 'First to'), d);
    rows.append(s);
  }
  // the weather: one button that steps to the next. Every mode has it
  {
    const w = el('div', 'wx-row'),
      b = el('button', 'btn wx-btn'),
      k = o.sky || 'mix';
    b.type = 'button';
    b.dataset.o = 'sky';
    b.dataset.snd = 'press';
    b.disabled = fixed;
    b.setAttribute('aria-label', 'Weather: ' + SKY_NAMES[k]);
    if (!fixed) {
      b.dataset.tip = 'Press for the next one';
    }
    b.innerHTML = SKY_ICONS[k];
    b.append(el('span', '', SKY_NAMES[k]));
    b.onclick = () => setOpt('sky', nextSky(k, lobby() && G.net?.room ? G.net.room.map : G.maps[mode], mode));
    w.append(el('span', '', 'Weather'), b);
    rows.append(w);
  }
  if (mode == 'duel' && !pub) {
    rows.prepend(fights.ruleRow(o.rule, fixed, (v) => setOpt('rule', v)));
  }
  rows.append(matchcode.field(mode, o, fixed, useCode));
  if (fixed) {
    rows.append(el('p', '', pub ? 'Same for everyone online' : 'The host picks these'));
  }
  host.replaceChildren(top, rows, done);
  if (at) {
    $(`[data-o=${at}]`, host)?.focus({ preventScroll: true });
  }
}
function mapSheet(open) {
  const box = $('#maps'),
    was = !box.hidden,
    r = G.net?.room,
    spooky = r ? r.horror : now() == 'horror',
    on = r ? r.map : G.maps[now()];
  box.hidden = !open;
  if (open == was) {
    return;
  }
  // Zombies only come out on their own maps, all of them large
  const hunt = r ? r.zombie : now() == 'zombie';
  H($('[data-pick=size]', box).closest('.seg'), r ? r.duel || hunt : now() == 'duel' || hunt);
  openedAt = performance.now();
  if (open) {
    $('.maps', box).replaceChildren(
      ...[
        '',
        ...(hunt
          ? ZOMBIES
          : spooky
            ? [...HORRORS, ...MAPS.filter((id) => !HORRORS.includes(id))]
            : MAPS.filter((id) => fits(r ? r.opts?.kind : kind(), id))),
      ].map((id) => {
        const b = el('button', 'mcard');
        b.type = 'button';
        b.dataset.act = 'map';
        b.dataset.map = id;
        b.dataset.snd = 'equip';
        b.setAttribute('aria-pressed', id == (on || ''));
        b.append(...mapIn(id));
        return b;
      }),
    );
    ($('[aria-pressed=true]', box) || $('.mcard', box))?.focus({ preventScroll: true });
  } else if (was) {
    [...menu.querySelectorAll('.mapb')].find((b) => b.offsetWidth)?.focus({ preventScroll: true });
  }
}
function party(r) {
  const box = $('#room'),
    n = r ? r.people.length : 0,
    chief = r?.people.find((p) => p.host),
    go = $('[data-act=enter]', box),
    zombie = !!r && G.net.kind == 'zombie',
    stuck = !!r?.host && !r.random && n < 2 && !zombie && (r.duel || !r.bots);
  C(box, 'hunt', r?.random);
  C(box, 'many', n > 4);
  for (const e of menu.querySelectorAll('.join')) {
    C(e, 'inroom', r);
  }
  H($('.rcode', box), !!r?.random);
  H($('.crew', box), !r || r.random || !!blk);
  H($('.withbots', box), !r || r.random || r.duel || !!blk);
  H($('.rsay', box), !r || r.random);
  H(go, !r?.host);
  T($('.join[data-s=join] h2'), (r && options.KINDS[r.opts?.kind]?.name) || 'Lobby');
  T(go, r?.random ? (r.duel ? 'Fight a bot' : 'Play with bots') : 'Start');
  if (go.disabled != stuck) {
    go.disabled = stuck;
  }
  if (stuck) {
    go.dataset.tip = 'Needs two players';
  } else {
    delete go.dataset.tip;
  }
  if (note && performance.now() > noteT) {
    note = '';
  }
  T(
    $('.rsay', box),
    !r
      ? ''
      : note ||
          (G.net.viewer
            ? 'Waiting for the next match'
            : !r.host
              ? `Waiting for ${chief?.name || 'the host'} to start`
              : stuck
                ? r.duel
                  ? 'Waiting for a friend'
                  : 'Waiting for friends'
                : ''),
  );
  // in Zombies the level is the difficulty, bots or not, and the first button only says whether there are bots
  T($('.withbots>span', box), zombie ? 'Difficulty' : 'Bots');
  for (const b of menu.querySelectorAll('[data-lbots]')) {
    const v = b.dataset.lbots;
    if (!v) {
      T(b, zombie ? 'No bots' : 'Off');
    }
    b.setAttribute('aria-pressed', !!r && (zombie ? (v ? v == r.level : !r.bots) : v == (r.bots ? r.level : '')));
    b.disabled = !r?.host;
    if (b.disabled) {
      b.dataset.tip = 'The host picks';
    } else {
      delete b.dataset.tip;
    }
  }
  drawOpts();
  // how good the bots are: the host picks, the others only see it. A 1v1 lobby has none
  const lv = $('.lset .seg', box);
  H(lv, !r || (r.duel && !r.random) || (!r.host && (r.random || (!r.bots && !r.zombie))));
  H($('.hcmark', box), !(r?.zombie && r.opts?.hardcore));
  const mine = $('.mapb', box);
  H(mine, !r || r.random || !!blk);
  if (r && !r.random) {
    mapName(mine, r.map, r.host, r.size);
  }
  // the lobby closed, began, or belongs to somebody else
  if (!$('#maps').hidden && (r ? !r.host : asking || cur != 'home')) {
    mapSheet(false);
  }
  // seen from another tab: how many are here, or that it began
  const t = (r && n > 1 ? `(${n}) ` : document.hidden && G.online && !r ? 'Go! ' : '') + 'Knuckle Bomb';
  if (t != title) {
    document.title = title = t;
  }
  const sig = r ? JSON.stringify(r.people) : '';
  if (sig == crewSig) {
    return G.party?.lobby(r);
  }
  crewSig = sig;
  clearCrew();
  const all = r && !r.random ? r.people : [];
  C($('.dancers', box), 'two', all.length > 3);
  $('.dancers', box).replaceChildren(
    ...all.map((p, i) => {
      const li = el('li');
      li.append(
        calm ? pic(`fit:${p.look.fit | 0}:${p.look.char | 0}`, 232, 1) : dancer(p.look, i),
        plate(el('div'), p.name, p.look, p.me ? career.mine().i : p.rank | 0, 0, p.me ? career.mine().pr : p.pr | 0),
      );
      stand(li, i, all.length);
      return li;
    }),
  );
  const rows = all.map((p) => {
    const li = el('li', p.me ? 'me' : ''),
      name = el('b'),
      word = el('span', '', p.name),
      title = titleOf(p.look.title);
    nick(word, p, '');
    name.append(word);
    if (title) {
      name.append(el('i', 'ttl', title));
    }
    li.innerHTML = career.badge(p.me ? career.mine().i : p.rank | 0, 0, p.me ? career.mine().pr : p.pr | 0);
    li.append(name, el('small', '', p.me ? (p.host ? 'You, host' : 'You') : p.host ? 'Host' : ''));
    if (!p.me) {
      li.append(banButton(p));
    }
    return li;
  });
  for (let i = n; all.length && i < Math.min(r.duel ? 2 : 4, n + 1); i++) {
    const li = el('li', 'free'),
      b = el('button');
    b.type = 'button';
    b.dataset.act = 'copy';
    b.textContent = '';
    const word = el('span', 'copytxt', 'Invite a friend');
    word.dataset.say = 'Invite a friend';
    b.append(word);
    b.insertAdjacentHTML('afterbegin', PLUS);
    li.append(b);
    rows.push(li);
  }
  $('.crew', box).replaceChildren(...rows);
  G.party?.lobby(r);
}
let copied = 0;
async function copy() {
  const code = String(G.net?.link || G.net?.code || '');
  let ok = false;
  try {
    await navigator.clipboard.writeText(code);
    ok = true;
  } catch {
    const t = el('textarea');
    t.value = code;
    t.className = 'hidden-copy';
    document.body.append(t);
    t.select();
    try {
      ok = document.execCommand('copy');
    } catch {}
    t.remove();
  }
  menu.querySelectorAll('.copytxt').forEach((e) => {
    e.textContent = ok ? 'Copied' : 'No luck';
  });
  clearTimeout(copied);
  copied = setTimeout(
    () =>
      menu.querySelectorAll('.copytxt').forEach((e) => {
        e.textContent = e.dataset.say || 'Copy link';
      }),
    1600,
  );
  // on a phone the link can go straight to a chat, without leaving the page
  if (G.input?.touch && G.net?.link) {
    navigator.share?.({ url: G.net.link }).catch(() => {});
  }
}

// ---------- pause and the practice toys ----------
function pause() {
  const prac = G.mode == 'practice',
    sec = $('[data-s=pause]');
  C(sec, 'prac', prac);
  netLook();
  // online nothing waits for me
  T($('.pmain h2'), G.online ? 'Menu' : 'Paused');
  H($('.goeson'), !G.online);
  // the locker stops the game loop, which the others in an online match would notice
  const lk = $('.pmain [data-act=locker]');
  lk.disabled = G.online;
  T(lk, G.online ? 'Locker: solo only' : 'Locker');
  $('.toys').hidden = !prac;
  $('.pmain [data-act=restart]').hidden = G.variants?.id != 'adventure';
  if (!prac) {
    return;
  }
  const grid = $('.gungrid'),
    chips = $('.chips');
  const shots = !grid.children.length && lazy($('.pause .scroll'));
  if (shots) {
    for (const k in WEAPONS) {
      const b = el('button', 'gun');
      b.dataset.snd = 'equip';
      b.dataset.k = k;
      b.append(shots.pic(`gun:${k}:0`, 116), el('span', '', WEAPONS[k].n));
      b.onclick = () => {
        arm(k);
        marks();
      };
      grid.append(b);
    }
  }
  marks();
  const list = chaosList();
  if (chips.children.length != list.length) {
    chips.replaceChildren(
      ...list.map(([k, n]) => {
        const b = el('button', 'btn white', n);
        b.dataset.snd = 'start';
        b.onclick = () => {
          G.setScreen(null);
          G.chaos.start(k);
        };
        return b;
      }),
    );
  }
  $('.chips').previousElementSibling.hidden = !list.length;
  $('#bots').checked = botsOn;
}
function chaosList() {
  const l = G.chaos?.list || [];
  return Array.isArray(l)
    ? l.map((x) => (typeof x === 'string' ? [x, x] : [x.k, x.n]))
    : Object.entries(l).map(([k, x]) => [k, x.n || k]);
}
function marks() {
  const p = G.self();
  for (const b of $('.gungrid').children) {
    b.setAttribute('aria-pressed', !!p && (p.w == b.dataset.k || p.power == b.dataset.k));
  }
}
function arm(k) {
  const p = G.self();
  if (!p) {
    return;
  }
  if (WEAPONS[k].power) {
    G.weapons?.give ? G.weapons.give(p, k) : (p.power = k);
    return;
  }
  if (!p.load.includes(k)) {
    p.load[Math.max(0, p.load.indexOf(p.w))] = k;
  }
  G.weapons?.select ? G.weapons.select(k) : (p.w = k);
}
function sparring() {
  const bots = [...G.players.values()].filter((p) => p.bot && !p.dummy);
  if (botsOn) {
    if (!bots.length) {
      G.bots?.fill?.(3);
    }
  } else {
    for (const b of bots) {
      G.bots?.remove?.(b.id);
    }
  }
}

// ---------- results ----------
// the graphics card can drop the picture, mostly after sleep or a driver update
let overlay;
function lostPicture() {
  const c = G.gl.domElement;
  overlay.innerHTML =
    '<section class="screen lost" role="alertdialog" aria-label="The picture stopped"><h2>The picture stopped</h2><button class="btn yel big">Reload</button></section>';
  $('button', overlay).onclick = () => location.reload();
  c.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (G.canPlay()) {
      G.setScreen('pause');
    }
    G.input?.unlock?.();
    overlay.hidden = false;
    menu.inert = true;
    $('button', overlay).focus({ preventScroll: true });
  });
  c.addEventListener('webglcontextrestored', () => {
    overlay.hidden = true;
    menu.inert = false;
  });
}

// ---------- blocking: real people only, never a bot or yourself ----------
let blk = null,
  peopleSig = '';
const reals = () =>
  G.online ? (G.net?.peers || []).map((p) => G.players.get(p.id)).filter((p) => p && !p.bot && p.id != G.me) : [];
function banButton(p) {
  const b = el('button', 'ban');
  b.innerHTML = ico('block');
  b.dataset.id = p.id;
  b.setAttribute('aria-label', 'Block ' + p.name);
  b.onclick = () => setBlk({ ask: 1, id: p.id, name: p.name, at: performance.now() });
  return b;
}
function setBlk(s, back?) {
  blk = s;
  const sec = $(`[data-s=${G.screen}]`, menu);
  for (const box of menu.querySelectorAll('.blk')) {
    H(box, !s);
    H(box.previousElementSibling, !!s);
    if (!s) {
      box.replaceChildren();
      continue;
    }
    const t = el('b', '', s.ask ? `Block ${s.name}?` : s.gone ? `${s.name} already left` : `Blocked ${s.name}`);
    if (!s.ask) {
      box.replaceChildren(t);
      if (!s.gone) {
        box.insertAdjacentHTML('afterbegin', ico('tick'));
      }
      continue;
    }
    const row = el('div', 'row'),
      yes = el('button', 'btn pink', 'Block'),
      no = el('button', 'btn white', 'Cancel');
    no.dataset.snd = 'back';
    // not with the second half of a double click
    yes.onclick = () => {
      if (performance.now() - s.at > 350) {
        block(s);
      }
    };
    no.onclick = () => setBlk(null, s.id);
    row.append(yes, no);
    box.replaceChildren(t, row);
  }
  peopleSig = '';
  if (s?.ask) {
    $('.blk .white', sec)?.focus({ preventScroll: true });
  } else if (back) {
    $(`.ban[data-id="${CSS.escape(back)}"]`, sec)?.focus({ preventScroll: true });
  }
}
function block({ id, name }) {
  const duel = G.mode == 'duel' || G.net?.kind == 'duel';
  let ok = false;
  try {
    ok = G.net.block(id);
  } catch {
    /* it says so below */
  }
  setBlk({ id, name, gone: !ok, t: performance.now() + 2600 });
  // it was their room, so now you are in the menu
  if (G.mode == 'menu') {
    if (!G.net?.room) {
      G.setScreen('home');
    } else if (!lobby()) {
      G.setScreen(roomScreen());
    }
  }
  netLook();
}
function people() {
  if (blk && !blk.ask && performance.now() > blk.t) {
    setBlk(null);
  }
  const l = reals(),
    sig = l.map((p) => p.id + p.name).join() + !!blk;
  if (sig == peopleSig) {
    return;
  }
  peopleSig = sig;
  H($('.people'), !l.length && !blk);
  // the list is made anew, and the keyboard stays on the same button
  const held = document.activeElement?.closest?.('.plist') && document.activeElement.dataset.id;
  $('.plist').replaceChildren(
    ...l.map((p) => {
      const li = el('li'),
        n = el('span', 'nm', p.name);
      nick(n, p);
      li.append(n, banButton(p));
      return li;
    }),
  );
  if (held) {
    $(`.plist .ban[data-id="${CSS.escape(held)}"]`)?.focus({ preventScroll: true });
  }
  // somebody who left needs no button any more
  for (const b of menu.querySelectorAll('.ranks .ban')) {
    if (!l.some((p) => p.id == b.dataset.id)) {
      b.remove();
    }
  }
}
function again() {
  if (G.mode == 'duel' && G.online && !G.cup?.on) {
    return G.rules.duelAgain();
  }
  if (G.rules?.rematch) {
    G.rules.rematch();
  } else {
    play(G.mode);
  }
}
const IDLE = { play: 'rest' };
const DANCE = { play: 'rest', fx: 'dance', beat: 0, dance: '' };

// ---------- the city behind the menus ----------
let hero = null,
  orbit = 0,
  menuCam = false;
function menuFrame(raw) {
  const c = G.cam,
    s = G.screen;
  orbit += raw * (calm ? 0 : 0.05);
  // outside the edge of the map and above the trees, so nothing stands in the way on any map
  const ox = Math.sin(orbit),
    oz = Math.cos(orbit),
    edge = Math.max(G.world?.bounds.x || 44, G.world?.bounds.z || 44) + 7,
    far = edge / Math.max(Math.abs(ox), Math.abs(oz)) ** 0.6;
  c.position.set(ox * far, 27, oz * far);
  c.lookAt(0, 5, 0);
  const fov = G.W < G.H ? 62 : 48;
  if (c.fov != fov || !menuCam) {
    c.fov = fov;
    c.aspect = G.W / G.H;
    c.updateProjectionMatrix();
    menuCam = true;
  }
  const d = G.save.data;
  if (!hero) {
    hero = showMonke(d);
    hero.t = 0;
    c.add(hero.g);
  }
  hero.set(d);
  hero.g.visible = s == 'home' && !pickMode;
  if (!hero.g.visible) {
    return;
  }
  queueMicrotask(overHead); // once this frame has placed him
  hero.t += raw;
  const tall = G.W < G.H,
    k = Math.tan((c.fov * Math.PI) / 360),
    bob = calm ? 0 : (Math.sin(hero.t * 1.3) + 1) * 0.05;
  if (hero.w != G.W || hero.h != G.H || hero.n != $next.hidden) {
    // it stands in the free space, left of the panel and right of the next thing to unlock. On a phone between the two
    hero.w = G.W;
    hero.h = G.H;
    hero.n = $next.hidden;
    const box = (q) => $(q).getBoundingClientRect(),
      bar = box('#bar'),
      side = box('.home .side'),
      card = box('.corner');
    const top = (tall ? card.bottom + 8 : bar.bottom + 18) + 12;
    hero.roof = top - 20;
    const low = tall ? side.top - 10 : G.H - Math.max(22, G.H * 0.05);
    const right = tall ? G.W : side.left,
      left = tall || card.right > right * 0.6 ? 0 : card.right * 0.55;
    const px = Math.max(80, Math.min(low - top, (right - left) * 1.1)),
      x = (left + right) / 2;
    const z = Math.max(6.5, (4 * G.H) / px / (2 * k));
    // close to the camera and small, so no wall can stand in between. It looks the same
    hero.z = 1.6;
    hero.g.scale.setScalar(hero.z / z);
    hero.k = hero.z / z;
    hero.y = (1 - (2 * low) / G.H) * k * hero.z + 0.06 * hero.k;
    hero.x = ((2 * x) / G.W - 1) * k * c.aspect * hero.z;
  }
  hero.yaw = tall ? 0 : 0.12;
  // in somebody's hand, or on his way back
  if (tossed(hero, raw)) {
    return;
  }
  hero.g.position.set(hero.x, hero.y + bob * hero.k, -hero.z);
  hero.g.rotation.set(
    0,
    hero.yaw + (calm ? 0 : Math.sin(hero.t * 0.7) * 0.15),
    calm ? 0 : Math.sin(hero.t * 1.1) * 0.03,
  );
  if (!calm) {
    DANCE.beat = G.audio?.beat ?? 0;
    DANCE.dance = moveAt(clock(raw), 0);
  }
  hero.tick(raw, calm ? IDLE : DANCE);
}
// rank, name and title, to stand over a head
function plate(e, name, look, rank, step, pr) {
  const b = el('b', '', name),
    w = el('span'),
    t = titleOf(look.title);
  e.classList.add('plate');
  e.innerHTML = career.badge(rank, step, pr);
  nick(b, { look }, '');
  w.append(b);
  if (t) {
    w.append(el('i', 'ttl', t));
  }
  e.append(w);
  return e;
}
// where somebody stands on the stage: one row, or two with the back one a little to the side
function stand(li, i, n) {
  const two = n > 3,
    front = two ? n >> 1 : n,
    back = i >= front,
    m = back ? n - front : front,
    gap = two ? 23 : 31;
  const side = two && !(n % 2) ? (back ? -5 : 5) : 0,
    s = li.style;
  s.left = 50 + (back ? i - front - (m - 1) / 2 : i - (m - 1) / 2) * gap + side + '%';
  s.bottom = (two ? (back ? 74 : 4) : 26) + '%';
  s.zIndex = back ? 0 : 1;
}
// my own over his head, wherever he is thrown
function overHead() {
  const e = $('.above');
  if (!hero?.g.visible) {
    return;
  }
  const d = G.save.data,
    rank = career.mine(),
    sig = [d.name, d.tag, d.title, rank.i, rank.step, rank.pr].join('|'),
    p = hero.g.position,
    k = Math.tan((G.cam.fov * Math.PI) / 360),
    far = -p.z;
  if (e.sig !== sig || e.w != G.W) {
    e.sig = sig;
    e.w = G.W;
    H(e, false);
    plate(e, d.name, d, rank.i, rank.step, rank.pr);
    e.tall = e.offsetHeight;
  }
  const y = ((1 - (p.y + 3.35 * hero.g.scale.y) / (far * k)) / 2) * G.H;
  // no room under the bar, or a window that is just being resized: no name
  H(e, !(far > 0.1) || y - e.tall < hero.roof || G.W != innerWidth);
  e.style.transform = `translate(${(((p.x / (far * k * G.cam.aspect) + 1) / 2) * G.W).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
}
function leaveMenuCam() {
  menuCam = false;
  if (hero) {
    hero.drop();
    hero = null;
  }
  G.cam.fov = G.save.data.set.fov;
  G.cam.aspect = G.W / G.H;
  G.cam.updateProjectionMatrix();
}

// ---------- HUD ----------
let early = false; // a banner said while this match was being set up
let lbSig = '',
  lbShow = 0;
// what has not changed for a while is dimmed, and lit again when it does
const still = (e, sig, keep?) => {
  const now = performance.now();
  if (e._sig !== sig || keep) {
    e._sig = sig;
    e._since = now;
  }
  C(e, 'rest', now - e._since > 3000);
};
let lbT = 0,
  feed = [],
  bannerT = 0,
  toastT = 0,
  killer = null,
  tips = null,
  startP = V(),
  lastHp = 100,
  tabSig = '';
const live = () =>
  G.rules?.ranks?.() || [...G.players.values()].filter((p) => !p.dummy).sort((a, b) => b.score - a.score);
function board() {
  const l = live().filter((p) => !p.dummy),
    at = l.indexOf(me);
  for (let i = 0; i < 5; i++) {
    const r = E.rows[i],
      n = i == 4 && at > 4 ? at : i,
      p = l[n];
    H(r.li, !p || l.length < 2);
    if (!p) {
      continue;
    }
    T(r.r, String(n + 1));
    T(r.n, p == me ? 'You' : p.name);
    T(r.s, String(Math.floor(p.score)));
    H(r.c, !p.crown);
    C(r.li, 'me', p == me);
    C(r.li, 'gold', p.golden);
    nick(r.n, p, p == me ? '#fff' : tint(p));
    const side = G.variants?.sides ? G.variants.team(p) : -1,
      edge = side >= 0 ? G.variants.TEAMC[side] : '';
    if (r._edge !== edge) {
      r._edge = edge;
      r.li.style.boxShadow = edge && `inset 5px 0 0 ${edge}`;
    }
    C(r.li, 'fg-grudge', G.rules?.marked?.(p.id));
  }
  H(E.lb, l.length < 2 || G.mode == 'practice' || (!G.variants.normal && G.variants.id != 'team'));
  // it shows itself when the lead or my place changes, then gets out of the way. Tab has all of it
  const places = l[0]?.id + ' ' + at,
    now = performance.now();
  if (places !== lbSig) {
    lbSig = places;
    lbShow = now + 5000;
  }
  C(E.lb, 'quiet', me.alive && now > lbShow);
  const top = l[0] == me ? null : l[0];
  T(E.my, String(Math.floor(me.score)));
  T(E.hi, top ? String(Math.floor(top.score)) : '');
  H(E.lead, !top || G.mode != 'match');
  B(E.myb, me.score / G.goal);
  B(E.hib, top ? top.score / G.goal : 0);
  // Tab: everyone
  if (E.tab._h) {
    return;
  }
  T(
    $('h2', E.tab),
    G.mode == 'zombie'
      ? 'Zombies'
      : G.mode == 'horror'
        ? 'Horror'
        : G.mode == 'practice'
          ? 'Practice'
          : G.variant
            ? G.variants.name
            : 'First to ' + G.goal,
  );
  const zs = G.mode == 'zombie' && G.zombies?.s?.splats,
    splats = (p) => (zs ? zs[p.id] | 0 : p.splats);
  const sig = l.map((p) => [p.id, p.score | 0, splats(p), p.deaths, p.crown, G.rules?.marked?.(p.id)]).join();
  if (sig == tabSig) {
    return;
  }
  tabSig = sig;
  $('ol', E.tab).replaceChildren(
    ...l.slice(0, 12).map((p, i) => {
      const li = el('li', p == me ? 'me' : ''),
        n = el('span', 'nm');
      const t = el('span', '', p == me ? 'You' : p.name);
      nick(t, p, p == me ? '' : tint(p));
      n.append(el('b', 'rk', i + 1), t);
      t.classList.toggle('fg-grudge', !!G.rules?.marked?.(p.id));
      t.insertAdjacentHTML('beforebegin', career.badge(career.rankIx(p), 0, career.prIx(p)));
      if (p.crown) {
        n.insertAdjacentHTML('beforeend', ico('crown'));
      }
      li.append(n, el('b', '', splats(p)), el('b', '', p.deaths), el('b', 'sc', Math.floor(p.score)));
      return li;
    }),
  );
}
const clockTxt = (s) => ((s / 60) | 0) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function ammoOf(p) {
  let a = p.ammo?.[p.w];
  if (a && typeof a === 'object') {
    a = a.n ?? a.mag ?? a.left;
  }
  return typeof a === 'number' && isFinite(a) ? Math.max(0, Math.ceil(a)) : null;
}
function hudFrame(raw) {
  me = G.self();
  if (!me) {
    return;
  }
  const now = performance.now(),
    I = G.input || {};
  const duel = G.mode == 'duel',
    horror = G.mode == 'horror',
    zombie = G.mode == 'zombie'; // those two have a hud.js of their own on top
  H(E.hard, !(zombie && G.zombies?.hardcore));
  C(hud, 'haunted', horror);
  C(hud, 'undead', zombie);
  C(hud, 'duelling', duel);
  H(E.duel, !duel);
  if (duel) {
    duelFrame(raw);
  }
  H(E.tab, !I.score || duel);
  C(hud, 'tabbed', I.score && !duel);
  if ((!duel && (lbT -= raw) < 0) || (I.score && E.tab._was != I.score)) {
    lbT = 0.2;
    board();
  }
  E.tab._was = I.score;
  const match = G.mode == 'match',
    left = Math.max(0, G.endsAt - G.time);
  const other = match && !G.variants.normal;
  C(hud, 'other', other);
  H(E.goalBox, !match);
  // a plain match has one box: the clock stands in it. Other kinds count for themselves, the clock comes for the last minute
  const home = match && !other ? E.goalClock : E.tr;
  if ($clock.parentElement != home) {
    home == E.tr ? E.chaos.before($clock) : home.append($clock);
  }
  H($clock, !match || (other && !I.touch && left >= 60));
  if (match) {
    T(E.clockT, clockTxt(left));
    C($clock, 'hot', left < 30);
    T(E.goal, '/' + G.goal);
  }
  if (!duel) {
    ending(match && !other && G.phase == 'play', left);
  }
  // what is coming is said once by its banner. The box is only for how long it still runs
  const on = G.chaos?.active,
    ends = on ? Math.ceil(on.end - G.time) : 999;
  H(E.chaos, !on || ends >= 200);
  if (on && ends < 200) {
    T(E.chaosN, on.n);
    T(E.chaosT, String(Math.max(0, ends)));
  }
  // body
  const hp = Math.max(0, Math.ceil(me.hp));
  B(E.hpb, hp / me.maxHp);
  T(E.hpn, String(hp));
  C(E.hpBox, 'low', me.alive && hp < me.maxHp * 0.3);
  if (hp < lastHp - 1 && !calm) {
    kick(E.hpBox, 'hit');
  }
  lastHp = hp;
  const car = (me.alive && G.vehicles?.of?.(me.id)) || null;
  // on a wall the lower bar is the strength left in the arms
  const arms = !car && me.move == 'climb' ? G.player.arms : -1;
  B(E.fub, car ? car.fuel : arms >= 0 ? arms : me.fuel);
  C(hud, 'driving', car);
  C(hud, 'arms', arms >= 0);
  still(E.hpBox, hp, !me.alive || car || arms >= 0 || hp < me.maxHp * 0.6 || me.fuel < 0.98);
  // what the mech, the tank and the chopper have ready
  const arm = car && ARM[car.kind],
    ready = (e, k) => {
      e.style.setProperty('--k', k.toFixed(2));
      C(e, 'on', k >= 1);
    };
  H(E.ab, !arm);
  C(hud, 'nofuel', car && (car.kind == 'tank' || car.kind == 'chopper'));
  if (arm) {
    const [dash, big] = E.ab.children,
      mech = car.kind == 'mech';
    if (E.ab._k !== car.kind) {
      E.ab._k = car.kind;
      big.querySelector('svg').innerHTML = `<path d="${arm[1]}"/>`;
      big.querySelector('b').textContent = arm[0];
    }
    H(dash, !mech);
    if (mech) {
      ready(dash, 1 - clamp((car.dashCd || 0) / 2.6, 0, 1));
    }
    ready(big, 1 - clamp((car[arm[2]] || 0) / arm[3], 0, 1));
  }
  // weapons
  // in a car the ammo box shows what the car can still take
  const a = car ? Math.max(0, Math.ceil(car.hp)) : WEAPONS[me.w]?.power ? 1 : ammoOf(me);
  T(E.wn, car ? car.kind[0].toUpperCase() + car.kind.slice(1) : WEAPONS[me.w]?.n || '');
  if (a == null) {
    if (E.am._t !== 'inf') {
      E.am._t = 'inf';
      E.am.innerHTML = ico('inf');
    }
  } else {
    T(E.am, String(a));
  }
  // in Hardcore Zombies also what is left to load
  const spare = car ? null : (G.zombies?.reserve?.(me) ?? null);
  H(E.res, spare == null);
  if (spare != null) {
    T(E.res, `/ ${spare}`);
  }
  C(E.br, 'low', car ? car.hp < car.maxHp * 0.3 : a === 0);
  for (let i = 0; i < POW; i++) {
    const s = E.slots[i],
      k = me.load[i];
    H(s.d, !k);
    C(s.d, 'on', k == me.w);
    if (k) {
      setPic(s.p, `gun:${k}:${skinOf(me.look, k)}`, 1);
    }
  }
  const P = E.slots[POW],
    m = Math.round(clamp(me.power ? 100 : me.meter, 0, 100));
  // a kind without streak items has no box for one
  H(P.d, !!G.variant && options.KINDS[G.variants.id]?.has.includes('strk') === false);
  H(P.d, !me.power && (G.net?.opts.strk === false || G.variants.streaks?.() === false));
  C(P.d, 'full', m >= 100);
  C(P.d, 'has', me.power);
  C(P.d, 'on', !!me.power && me.w == me.power);
  if (P.v !== m) {
    P.v = m;
    P.m.style.transform = `scaleY(${m / 100})`;
  }
  if (me.power) {
    setPic(P.p, `gun:${me.power}:0`, 1);
  }
  still(E.bm, me.w + me.load.join() + me.power + m + E.bm.childElementCount, m >= 100 || I.touch);
  still(E.br, me.w + a + spare, car || a === 0);
  still(E.wn, car ? car.kind : me.w);
  // messages
  if (bannerT && now > bannerT) {
    bannerT = 0;
    H(E.banner, true);
  }
  while (feed.length && now > feed[0].t) {
    feed.shift().e.remove();
  }
  // what E does here
  const h = me.alive && !I.score ? G.ui.hint || nearby() : null;
  H(E.hint, !h);
  G.ui.now = h;
  // a hint may name another action than Use
  if (h) {
    T(E.hintK, h.act ? short(KEY(h.act)) : h.key && h.key != 'E' ? h.key : short(KEY('use')));
    T(E.hintT, h.text || h);
    H(E.hintK, h.key === '');
    C(E.hint, 'nokey', h.key === '');
  }
  // waiting to come back
  const own = horror || zombie; // they say themselves what it means to be out
  H(E.dead, me.alive || duel || own);
  H($low, !me.alive && !own);
  H(E.banner, (!me.alive && !duel && !own && !G.variant) || !bannerT);
  if (!me.alive) {
    const s = Math.max(0, me.respawnAt - G.time);
    // a mode that keeps me out says so, no countdown that starts over and over
    T(E.ds, (G.variant && G.variants.deadText(me)) || (s > 0.05 ? 'Back in ' + Math.ceil(s) : 'Here we go'));
  } else {
    killer = null;
  }
  if (toastT) {
    placeToast();
  }
  rideFrame(car);
  if (tips && !car) {
    tipFrame(I, !!h || !E.toast.hidden);
  }
  // what the weapon in hand does, the first time. Only one line at a time over the weapons
  hints.frame($low, me, !!h || !E.ride.hidden || !E.toast.hidden || !E.tips.hidden, cap);
  holds.frame(me, cap);
}
let looked = 0,
  rideT = 0,
  rideOf = null,
  $clock,
  $low,
  $next;
function kick(e, c) {
  e.classList.remove(c);
  requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add(c)));
}
// what the keys do in the thing you sit in, for the first seconds of every ride
const wasd = () => (G.input?.pad ? [KEY('fwd')] : ['fwd', 'left', 'back', 'right'].map(KEY)),
  up = () => [KEY('jump')],
  low = () => [KEY('slide')];
// the big gun of a ride: name, picture, its timer and how long that takes
const ARM = {
  mech: ['Missiles', 'M12 2c3 3 4 6 4 10v3H8v-3c0-4 1-7 4-10zM8 12l-3 5h3M16 12l3 5h-3M12 18v4', 'bombT', 5],
  tank: ['Shell', 'M8 21V9c0-3 1.500-5 4-7 2.500 2 4 4 4 7v12zM8 16h8', 'gunT', 1.25],
  chopper: ['Bomb', 'M11 7a7 7 0 100 14 7 7 0 000-14zM15 8l3-3M18 5l3 1M18 5l-1-3', 'bombT', 0.9],
};
const RIDE = {
  buggy: () => [
    [wasd(), 'Drive'],
    [up(), 'Boost'],
    [low(), 'Drift'],
    [trig(), 'Fire'],
  ],
  tank: () => [
    [wasd(), 'Drive'],
    [trig(), 'Fire'],
  ],
  mech: () => [
    [wasd(), 'Walk'],
    [up(), 'Jets'],
    [low(), 'Dash or slam'],
    [trig(), 'Smash'],
    [[KEY('zoom')], 'Missiles'],
  ],
  boat: () => [
    [wasd(), 'Steer'],
    [up(), 'Boost'],
    [low(), 'Sharp turn'],
    [trig(), 'Fire'],
  ],
  chopper: () => [
    [wasd(), 'Fly'],
    [up(), 'Up'],
    [low(), 'Down'],
    [trig(), 'Fire'],
    [[KEY('zoom')], 'Bomb'],
  ],
};
const trig = () => [KEY('fire')];
function rideFrame(car) {
  const now = performance.now();
  if (car !== rideOf) {
    rideOf = car;
    rideT = 0;
    // the first ride of a kind shows its keys, one after the other. Kart chaos teaches its own (js/variants/kart.js)
    if (car && !G.surface && hints.once('ride_' + car.kind)) {
      rideT = now;
      E.ride.innerHTML = [
        ...(RIDE[car.kind]?.() || []),
        [[G.input?.pad ? 'Y' : KEY('reload')], 'Horn'],
        ...(G.variant?.locked ? [] : [[[KEY('use')], 'Get out']]),
      ]
        .map(([k, n]) => `<span hidden>${k.map(cap).join('')}<b>${n}</b></span>`)
        .join('');
    }
  }
  if (car) {
    startP.copy(me.p);
  }
  const at = rideT ? Math.floor((now - rideT) / 2200) : -1,
    on = !!car && at >= 0 && at < E.ride.children.length;
  H(E.ride, !on);
  if (on) {
    for (const [i, s] of [...E.ride.children].entries()) {
      H(s, i != at);
    }
  }
}
// what stands close by: its name and what it does. Only a vehicle has a key, the rest (key '') is walked into
function nearby() {
  if (G.vehicles?.of?.(me.id)) {
    return null;
  }
  const h = G.vehicles?.label?.(me) || G.powers?.near?.(me) || G.rules?.near?.(me) || G.world?.map?.near?.(me) || null;
  if (!h || h.key !== '') {
    return h;
  }
  // a line with no key only says what a thing is: twice, then the thing speaks for itself
  const k = String(h.text || h).replace(/\d+/g, ''),
    now = performance.now();
  let s = told.get(k);
  if (!s) {
    told.set(k, (s = { n: 0, last: -1e9, from: 0 }));
  }
  if (now - s.last > 1000) {
    s.n++;
    s.from = now;
  }
  s.last = now;
  return s.n <= 2 && now - s.from < 3500 ? h : null;
}
const told = new Map();
function drawTips() {
  const tip = (k, keys, word) => {
    E.tipEl[k].innerHTML = keys.map(cap).join('') + `<b>${word}</b>`;
  };
  tip('move', wasd(), 'Move');
  tip('fly', up(), 'Hold to fly');
  tip('fling', [KEY('fling')], 'Fling off walls');
  tip('zoom', [KEY('zoom')], 'Zoom');
  tip('fire', trig(), 'Fire');
}
let tipNow = '',
  tipFrom = 0,
  tipNext = 0;
function tipFrame(I, busy) {
  if (tips?.move && me.p.distanceToSquared(startP) > 16) {
    done('move');
  }
  if (tips?.zoom && G.player?.zoom > 0) {
    done('zoom');
  }
  if (tips?.look && (looked += Math.abs(I.lookX || 0) + Math.abs(I.lookY || 0)) > 0.8) {
    done('look');
  }
  if (tips?.fly && me.jet) {
    done('fly');
  }
  if (tips?.fling && I.flingHit) {
    done('fling');
  }
  if (tips?.fire && I.fireHit) {
    done('fire');
  }
  if (!tips) {
    return;
  }
  // one key at a time, when its moment comes. It goes when used, or after a while
  const now = performance.now();
  if (busy) {
    tipFrom = now;
  }
  if (tipNow && tips[tipNow] && now - tipFrom > 7000) {
    done(tipNow);
  }
  if (!tips) {
    return;
  }
  if (tipNow && !tips[tipNow]) {
    tipNow = '';
    tipNext = now + 3000;
  }
  if (!tipNow && now > tipNext) {
    tipNow = Object.keys(tips).find((k) => k != 'fling' || G.player?.atWall) || '';
    tipFrom = now;
  }
  for (const k in tips) {
    H(E.tipEl[k], k != tipNow);
  }
  H(E.tips, busy || (!tipNow && now > tipNext - 2500));
}
function done(k) {
  delete tips[k];
  E.tipEl[k].classList.add('bye');
  setTimeout(() => {
    E.tipEl[k].hidden = true;
  }, 350);
  if (!Object.keys(tips).length) {
    tips = null;
    G.save.data.taught = true;
    G.save.write();
    setTimeout(() => H(E.tips, true), 360);
  }
}
// what splats besides weapons: a picture, and the words for when nobody did it
const CAUSES = (() => {
  const o: Record<string, any> = {},
    set = (ic, keys) => {
      for (const [k, n] of Object.entries(keys)) {
        o[k] = [ic, n];
      }
    };
  set('car', {
    buggy: 'Run over',
    tank: 'Tank shell',
    chopper: 'Chopper',
    boat: 'Run over',
    mech: 'Mech',
    train: 'Hit by a train',
    rails: 'Hit by a train',
    tunnel: 'Hit by a train',
  });
  set('flame', {
    lava: 'Melted',
    magma: 'Melted',
    flame: 'Burnt',
    meteor: 'Meteor',
    pump: 'Blown up',
    barrel: 'Blown up',
    gas: 'Blown up',
    boom: 'Blown up',
    bomb: 'Blown up',
    tower: 'Blown up',
  });
  set('jump', {
    piano: 'Flattened',
    slam: 'Flattened',
    fall: 'Fell',
    fling: 'Flung',
    spike: 'Spiked',
    boulder: 'Flattened',
    icicle: 'Iced',
    duck: 'Stomped',
    zsmash: 'Flattened',
  });
  set('flame', { nuke: 'Nuked' });
  set('head', {
    shark: 'Eaten',
    croc: 'Eaten',
    void: 'Lost in space',
    zombie: 'Eaten',
    claws: 'Clawed',
    bite: 'Eaten',
    strings: 'Strung up',
  });
  return o;
})();
function splat({ id, by, w, head }) {
  const a = G.players.get(by),
    b = G.players.get(id);
  if (!b) {
    return;
  }
  if (id == G.me) {
    killer = by;
    T(E.dt, by == G.me || !a ? 'Killed' : 'Killed by');
    T(
      E.dn,
      G.variants?.id == 'lava' && (!a || by == G.me)
        ? 'Melted'
        : by == G.me || !a
          ? CAUSES[w]?.[1] || 'Your own fault'
          : a.name,
    );
    nick(E.dn, by == G.me ? null : a, a && by != G.me ? tint(a) : '#fff');
    E.dk.querySelector('canvas')?.remove();
    if (a && WEAPONS[w]) {
      E.dk.append(pic(`gun:${w}:0`, 116, 1));
    }
    E.dk.querySelector('.ico')?.remove();
    if ((!a || !WEAPONS[w]) && CAUSES[w]) {
      E.dk.insertAdjacentHTML('beforeend', ico(CAUSES[w][0]));
    }
  }
  if (G.mode == 'duel') {
    return;
  }
  // my own kill pops where it happened and my death has its box. The list is for what happens between friends
  const friend = (p) => p && p.id != G.me && !p.bot && !p.dummy;
  if (id == G.me || (!friend(a) && !friend(b))) {
    return;
  }
  const li = el('li', by == G.me ? 'me' : ''),
    N = (p) => {
      const s = el('span', 'nm', p.id == G.me ? 'You' : p.name);
      nick(s, p, p.id == G.me ? '' : tint(p));
      return s;
    };
  if (a && a != b) {
    li.append(N(a));
  }
  if (WEAPONS[w] && (a || !CAUSES[w])) {
    li.append(pic(`gun:${w}:0`, 116, 1));
  } else if (CAUSES[w]) {
    li.insertAdjacentHTML('beforeend', ico(CAUSES[w][0]));
  }
  if (head) {
    li.insertAdjacentHTML('beforeend', ico('head'));
  }
  li.append(N(b));
  E.feed.append(li);
  feed.push({ e: li, t: performance.now() + 3500 });
  if (feed.length > 2) {
    feed.shift().e.remove();
  }
}
function toast(t, c?) {
  T(E.toast, String(t));
  E.toast.style.color = c || '';
  H(E.toast, false);
  toastT = performance.now() + 2200;
  placeToast();
  if (!calm) {
    kick(E.toast, 'in');
  }
}
// one toast that is always seen: over a menu when the HUD is away, inside the death box when the column under it is
function placeToast() {
  // watching hides the death box by its style, and a 1v1 has none
  const box = !E.dead.hidden && E.dead.offsetWidth > 0,
    away = hud.hidden || (!box && $low.hidden),
    to = away ? document.body : box ? E.dead : $low;
  C(E.toast, 'loose', away);
  if (E.toast.parentElement != to) {
    if (to == $low) {
      to.insertBefore(E.toast, E.ride);
    } else {
      to.append(E.toast);
    }
  }
}
// Q with nothing to give: a sound, a shake, and why
function noPower(t) {
  const d = E.slots[POW].d;
  if (d.hidden) {
    return;
  }
  G.audio?.ui?.('error');
  if (!calm) {
    d.animate({ translate: ['0', '-7px', '7px', '0'] }, 250);
  }
  if (t) {
    toast(t);
  }
}
function banner(t, sub) {
  T(E.banner.firstChild, String(t));
  T(E.banner.lastChild, sub ? String(sub) : '');
  H(E.banner.lastChild, !sub);
  // somebody who is out still hears how a special match goes
  H(E.banner, !!G.self() && !G.self().alive && !G.variant && !['duel', 'horror', 'zombie'].includes(G.mode));
  bannerT = performance.now() + 2600;
  early = true;
  if (!calm) {
    kick(E.banner, 'in');
  }
}
// the end of a match is near: who is about to win and the half minute are said once, the last seconds are counted
let nearSaid: Record<string, any> = {},
  nearSec = 0;
function ending(on, left) {
  const sec = on && left > 0 && left <= 5 ? Math.ceil(left) : 0;
  H(E.count, !sec || !me.alive);
  if (sec && sec != nearSec) {
    T(E.countS, '');
    T(E.countN, String(sec));
    G.audio?.play?.('countdown', { own: 1 });
    if (!calm) {
      kick(E.countN, 'in');
    }
  }
  nearSec = sec;
  if (!on) {
    return;
  }
  // the clock turns pink and the siren says it
  if (!nearSaid.time && left <= 30 && left > 5) {
    nearSaid.time = true;
    G.audio?.play?.('siren', { own: 1 });
  }
  const top = G.rules?.leader?.();
  if (!nearSaid.goal && top && top.score >= G.goal - 20 && top.score < G.goal) {
    nearSaid.goal = true;
    const n = Math.ceil(G.goal - top.score);
    banner(top == me ? `You need ${n}` : `${top.name} needs ${n}`, 'To win');
    G.audio?.play?.('siren', { own: 1 });
  }
}
// ---------- 1v1 ----------
let goT = 0,
  wasPhase = '',
  wasN = 0;
const rival = () => {
  for (const p of G.players.values()) {
    if (p != me && !p.dummy) {
      return p;
    }
  }
};
function duelFrame(raw) {
  // whoever watches a tournament sees the two who fight
  const D = G.rules?.duel || {},
    [left, he] = G.cup?.on ? G.cup.two() : [me, rival()],
    t = Math.max(0, D.t || 0);
  [left, he].forEach((p, i) => {
    const q = E.men[i],
      n = D.wins?.[p?.id] | 0,
      hp = p?.alive ? p.hp / p.maxHp : 0;
    T(q.n, p == me ? 'You' : !p ? 'Waiting' : p.name);
    const r = p ? career.rankIx(p) : -1,
      pr = p ? career.prIx(p) : 0,
      sig = r + '.' + pr;
    if (q.r !== sig) {
      q.r = sig;
      q.rb.innerHTML = r < 0 ? '' : career.badge(r, 0, pr);
    }
    const c = p == me ? '#fff' : tint(p),
      look = p ? `fit:${p.look.fit | 0}:${p.look.char | 0}` : '';
    nick(q.n, p, c);
    if (q.look !== look) {
      q.look = look;
      q.face.replaceChildren(...(look ? [pic(look, 116, 1)] : []));
    }
    for (let k = 0; k < 5; k++) {
      C(q.pips[k], 'on', k < n);
    }
    B(q.bar, hp);
    C(q.hp, 'low', hp < 0.3);
  });
  T(
    E.dtime,
    D.phase == 'ready' || !D.phase
      ? clockTxt(Math.ceil(D.len || 75))
      : D.phase == 'end'
        ? E.dtime._t || ''
        : clockTxt(Math.ceil(t)),
  );
  C(E.dclock, 'hot', D.phase == 'fight' && t < 10);
  // 3, 2, 1, Go
  if (D.phase == 'fight' && wasPhase == 'ready') {
    goT = 0.7;
    G.audio?.ui?.('start');
    kick(E.countN, 'in');
  }
  wasPhase = D.phase || '';
  goT = Math.max(0, goT - raw);
  const n = D.phase == 'ready' && he ? clamp(Math.ceil(t), 1, 3) : 0;
  if (n && n != wasN) {
    G.audio?.play?.('countdown', { own: 1 });
    if (!calm) {
      kick(E.countN, 'in');
    }
  }
  wasN = n;
  // somebody's line broke: the fight stands still and the seat is kept for ten seconds
  const held = D.away != null;
  // on time the damage decides: said while it can still be changed
  const late = D.phase == 'fight' && t > 0 && t < 10 && !goT;
  H(E.count, !n && !goT && !held && !late);
  if (held) {
    T(
      E.countS,
      'Waiting for ' + (D.away == G.me ? 'you' : D.who?.[D.away]?.name || G.players.get(D.away)?.name || 'them'),
    );
    T(E.countN, String(Math.ceil(clamp(10 - (D.waitT || 0), 0, 10))));
  } else if (n) {
    T(E.countS, D.round > 1 ? 'Round ' + D.round : 'First to 5');
    T(E.countN, String(n));
  } else if (goT) {
    T(E.countS, '');
    T(E.countN, 'Go');
  } else if (late) {
    T(E.countS, `Damage ${Math.round(D.dmg?.[left?.id] || 0)} to ${Math.round(D.dmg?.[he?.id] || 0)}`);
    T(E.countN, '');
  }
}
function roundOver({ win, why }) {
  if (G.mode != 'duel') {
    return;
  }
  const d = G.rules?.duel?.dmg || {},
    p = G.players.get(win),
    [x, y] = G.cup?.on ? G.rules.duel.ids : [G.me, rival()?.id],
    a = Math.round(d[x] || 0),
    b = Math.round(d[y] || 0);
  if (why == 'left') {
    return banner(win == G.me ? 'You win' : 'They win', win == G.me ? 'They left' : '');
  }
  const more =
    why == 'time' && a != b ? `Damage ${Math.max(a, b)} to ${Math.min(a, b)}` : why == 'coin' ? 'Coin toss' : '';
  const D = G.rules?.duel,
    point =
      p && Object.values(D?.wins || {}).includes((D?.best || 5) - 1) && !Object.values(D.wins).includes(D.best || 5);
  banner(
    !p ? 'Draw' : win == G.me ? 'You win the round' : p.name + ' wins the round',
    p ? [more, point && 'Match point'].filter(Boolean).join(', ') : 'Play it again',
  );
}

function started({ mode }) {
  for (const f of feed) {
    f.e.remove();
  }
  feed = [];
  toastT = 0;
  killer = null;
  lbT = 0;
  lastHp = 100;
  tabSig = '';
  // what the kind of match said in its start stays up
  if (!early) {
    bannerT = 0;
    H(E.banner, true);
  }
  H(E.toast, true);
  H(E.dead, true);
  H(E.hint, true);
  nearSaid = {};
  nearSec = 0;
  leaveMenuCam();
  me = G.self();
  const d = G.save.data;
  tips = null;
  tipNow = '';
  tipNext = 0;
  lbSig = '';
  relabel();
  hints.reset();
  holds.reset();
  if (!d.taught && !d.matches && !G.input?.touch && mode != 'horror') {
    // only what your own hands need
    tips = {
      move: 1,
      ...(onPad() && { look: 1 }),
      fly: 1,
      ...(G.W > 960 && { zoom: 1 }),
      fling: 1,
      ...(!auto() && { fire: 1 }),
    };
    looked = 0;
    drawTips();
    for (const k in E.tipEl) {
      H(E.tipEl[k], true);
      E.tipEl[k].classList.remove('bye');
    }
    startP.copy(me?.p || V());
    // spawning moves you, so measure from where you land
    setTimeout(() => {
      if (G.self()) {
        startP.copy(G.self().p);
      }
    }, 400);
  }
  H(E.tips, true);
  goT = wasN = 0;
  wasPhase = '';
  if (mode == 'match' && !G.variant) {
    banner('First to ' + G.goal, d.matches ? '' : 'Kill monkes, grab bananas');
  }
}

// ---------- module ----------
export function init(g) {
  G = g;
  cleanSave();
  comfort.init();
  menu = $('#menu');
  hud = $('#hud');
  overlay = $('#overlay');
  build();
  rewards.init(G, menu);
  adventure.init(G, menu);
  pop.init(G);
  career.init(G, menu);
  goalsui.init(G, menu);
  transfer.init(G, menu);
  $clock = E.clock;
  $low = $('.h-low');
  $next = $('.next');
  document.body.classList.toggle('touch', !!G.input?.touch);
  lostPicture();
  // no Tab on a phone: the goal, the little leaderboard and the clock open the scores, a tap on them closes
  hud.addEventListener('click', (e) => {
    if (!G.input?.touch || !e.target.closest('.goal, #lb, #clock, #tab')) {
      return;
    }
    G.audio?.ui?.('press');
    G.input.peek();
  });
  const room = /^#room=([a-z]{5})$/i.exec(location.hash);
  const d = G.save.data;
  if (room) {
    $('#code').value = room[1].toUpperCase();
    d.set.who = 'friends';
  }
  if (!d.name) {
    roll();
  }
  G.ui = {
    playMode: (m) => {
      choose('mode', m);
      G.setScreen('home');
    },
    toast,
    noPower,
    banner,
    back,
    ask,
    cleanSave,
    hint: null,
    names,
    get killer() {
      return killer;
    },
  };
  menu.addEventListener('click', onClick);
  drag.init();
  // before the keys of the menu: a key there skips to the end of the results
  res.init(G, menu, { reals, banButton, nick, tint, rival });
  addEventListener('keydown', onKey, true);
  document.addEventListener('input', (e) => {
    if (e.target.matches?.('.myname')) {
      typed(e.target);
    }
  });
  document.addEventListener('focusout', (e) => {
    if (e.target.matches?.('.myname')) {
      names();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key == 'Enter' && e.target.matches?.('.myname')) {
      e.target.blur();
    }
  });
  addEventListener('click', guard, true);
  addEventListener('storage', otherTab);
  addEventListener(
    'pointerdown',
    () => {
      keys = false;
    },
    true,
  );
  sounds();
  initHero(G, $('.home'));
  initCrew(G, showMonke);
  initGuns(G);
  applySet('vol');
  G.on('screen', ({ s }) => onScreen(s));
  G.on('started', started);
  G.on('die', splat);
  G.on('duelround', () => {
    bannerT = 0;
    H(E.banner, true);
  });
  G.on('duelend', (e) => setTimeout(roundOver, 0, e));
  G.on('lobby', () => {
    if (lobby()) {
      netLook();
    }
  });
  G.on('purse', bunch);
  for (const b of menu.querySelectorAll('[data-lbots]')) {
    b.addEventListener('click', () => {
      const v = b.dataset.lbots,
        hunt = G.net?.kind == 'zombie';
      if (!hunt) {
        G.net?.setBots?.(!!v);
      } else if (!v) {
        G.net.setBots(!G.net.room?.bots);
      }
      if (v) {
        choose('bots', v);
        showPicks();
        G.net?.setLevel?.();
      }
      netLook();
    });
  }
  G.on('who', onWho);
  G.on('net', (e) => setTimeout(onNet, 0, e));
  document.addEventListener('visibilitychange', () => {
    title = '';
    netLook();
  });
}
export function reset(g, mode) {
  for (const f of feed) {
    f.e.remove();
  }
  feed = [];
  tips = null;
  G.ui.hint = null;
  res.drop();
  if (mode == 'menu') {
    botsOn = false;
    H(E.tips, true);
  }
}
let netT = 0;
export function update(g, dt) {
  const raw = G.raw;
  device();
  early = false;
  if (toastT && performance.now() > toastT) {
    toastT = 0;
    H(E.toast, true);
  }
  if (lobby()) {
    clock(raw);
    drawCrew(raw);
  }
  snapSome();
  career.update(raw);
  goalsui.update(raw);
  rewards.update(raw);
  // alone, a menu really pauses the game
  if (G.screen && G.screen != 'results' && G.screen != 'den' && !G.online && G.mode != 'menu' && G.phase == 'play') {
    G.freeze = Math.max(G.freeze, 0.1);
  }
  if (G.mode == 'menu') {
    menuFrame(raw);
  } else if (G.screen == 'results') {
    res.frame(raw);
  } else if (!G.screen) {
    hudFrame(raw);
  }
  if ((netT -= raw) < 0 && (G.mode != 'menu' || G.net?.room)) {
    netT = 0.3;
    netLook();
  }
}
