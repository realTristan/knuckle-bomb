// Called by: anything that shows a name, the save cleaning, the net checks. Imports only lists, no game state.
// Careful: cleanName() must run on every name that comes over the network or out of a save.
import { SEASON_STYLES, SEASON_TITLES } from './season.ts';
import { PRESTIGE } from './prestige.ts';
import { LEVELS } from './creators.ts';
import * as beta from './beta.ts';
// Names are typed by the players, and the dice rolls one from two lists. Only ever put one on a page as text, never as HTML.
// A name also has a style (look.tag) and a title (look.title). Both are places in the lists below, which are saved and
// sent: add at the end, never move or remove one.
export const NAMES = [
  [
    'Feral',
    'Turbo',
    'Sneaky',
    'Rabid',
    'Savage',
    'Reckless',
    'Crispy',
    'Rogue',
    'Unhinged',
    'Grumpy',
    'Cosmic',
    'Ruthless',
    'Cursed',
    'Mighty',
    'Spicy',
    'Lethal',
    'Funky',
    'Lucky',
    'Rusty',
    'Rowdy',
    'Vicious',
    'Deranged',
    'Shady',
    'Mellow',
    'Crooked',
    'Salty',
    'Filthy',
    'Stormy',
    'Hostile',
    'Cocky',
    'Swift',
    'Hungry',
    'Silent',
    'Royal',
    'Frosty',
    'Toasty',
    'Wanted',
    'Greasy',
    'Epic',
    'Rapid',
    'Bold',
    'Toxic',
    'Hyper',
    'Broke',
    'Infamous',
    'Wicked',
    'Electro',
    'Atomic',
  ],
  [
    'Mango',
    'Waffle',
    'Noodle',
    'Crouton',
    'Biscuit',
    'Pretzel',
    'Nacho',
    'Turnip',
    'Coconut',
    'Pancake',
    'Walnut',
    'Gorilla',
    'Radish',
    'Toaster',
    'Outlaw',
    'Menace',
    'Bandit',
    'Wrecker',
    'Viper',
    'Papaya',
    'Reaper',
    'Hitman',
    'Brawler',
    'Rocket',
    'Monke',
    'Meteor',
    'Cactus',
    'Pickle',
    'Chimp',
    'Primate',
    'Taco',
    'Burrito',
    'Pirate',
    'Ninja',
    'Wizard',
    'Robot',
    'Comet',
    'Panda',
    'Yeti',
    'Goblin',
    'Falcon',
    'Badger',
    'Tornado',
    'Hammer',
    'Thunder',
    'Dragon',
    'Kong',
    'Legend',
  ],
];
/** A random name. */
export const roll = () => NAMES.map((l) => l[(Math.random() * l.length) | 0]).join(' ');
// what somebody typed, here or on another computer: any letters, one line, 16 at most, and no marks piled up or turned around
export const LONG = 16;
/** Any text to a safe name of at most LONG letters. */
// letters that show nothing at all: a name of only these is no name (the game then says Monke)
const BLANK = /\u034f|\u115f|\u1160|\u17b4|\u17b5|\u2800|\u3164|\uffa0/g,
  UNSEEN = /[\p{Default_Ignorable_Code_Point}\p{M}\s]/gu;
const seen = (n) => (n.replace(UNSEEN, '') ? n : '');
export const cleanName = (s) => seen(cut(s));
const cut = (s) =>
  [
    ...String(typeof s === 'string' ? s.slice(0, 80) : '')
      .normalize('NFC')
      .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')
      .replace(BLANK, '')
      .replace(/(\p{M})\p{M}+/gu, '$1')
      .replace(/\s+/g, ' ')
      .trim(),
  ]
    .slice(0, LONG)
    .join('')
    .trim();

// name, rank on the reward road, kind of paint, three colours
// kinds: 0 as ever, 1 top to bottom, 2 colours that flow along, 3 two that take turns, 4 a shine that sweeps over, 5 stripes that walk, 6 rainbow,
// 7 bubbles rising, 8 a blaze that races, 9 twinkling, 10 all of it. A seventh field: only that prestige gives it
export const STYLES = [
  ['Plain', 0, 0, '#fff6e6', '#fff6e6', '#fff6e6'],
  ['Sunshine', 3, 1, '#fff27a', '#ffcb1f', '#ff9d1f'],
  ['Bubblegum', 8, 1, '#ffd0ea', '#ff7ac0', '#ff4f9e'],
  ['Minty', 13, 1, '#e4ffe9', '#7cf0b4', '#2fd0a0'],
  ['Deep sea', 19, 2, '#4be1ff', '#3f8dff', '#8ff5e2'],
  ['Candy cane', 25, 5, '#ffffff', '#ff4b5f', '#ffffff'],
  ['Watermelon', 31, 1, '#ff6a7d', '#ff8d98', '#63e07a'],
  ['Hot lava', 37, 2, '#ffd53d', '#ff6a1f', '#ff3a3a'],
  ['Toxic', 43, 3, '#a8ff3d', '#4fd63a', '#a8ff3d'],
  ['Bumblebee', 49, 5, '#ffee6a', '#ff9a1f', '#ffee6a'],
  ['Icicle', 55, 4, '#9fe4ff', '#d8f6ff', '#ffffff'],
  ['Sunset', 61, 2, '#ff9a4d', '#ff5f9e', '#b07bff'],
  ['Ghostly', 66, 3, '#f4f0ff', '#9d8fd6', '#f4f0ff'],
  ['Chrome', 72, 4, '#aebad6', '#eef3ff', '#ffffff'],
  ['Neon', 78, 3, '#ff5ce1', '#3df5ff', '#ff5ce1'],
  ['Solid gold', 84, 4, '#ffb81f', '#ffe27a', '#ffffff'],
  ['Galaxy', 90, 2, '#a77bff', '#ff7ae0', '#6fa8ff'],
  ['Rainbow', 96, 6, '#ff6a6a', '#ffe04a', '#5fb4ff'],
  ...SEASON_STYLES,
  ...[
    ['Toxic waste', 7, '#f0ff8a', '#a8ff3d', '#2fd04a'],
    ['Viper', 7, '#ffe45a', '#5ff0a8', '#14b884'],
    ['Hitman', 8, '#ffffff', '#ff6a78', '#ff2a3d'],
    ['Hellfire', 7, '#fff27a', '#ff8a1e', '#ff3a2a'],
    ['Kraken', 9, '#b8fbff', '#3df5ff', '#8a6bff'],
    ['Clockwork', 8, '#fff3cc', '#ffc766', '#dd8038'],
    ['Warlord', 8, '#fff3dc', '#ff6a4a', '#e82c1c'],
    ['Supernova', 9, '#fff3b0', '#ff7ae0', '#9d7bff'],
    ['Reaper', 9, '#ffffff', '#b6fff0', '#7d95e8'],
    ['Ape god', 10, '#fff3a0', '#ff5cb8', '#ffc21a'],
  ].map(([n, ...p], i) => [n, 101, ...p, i + 1]),
  // an eighth field: only that creator level gives it (src/creators.ts)
  ['On camera', 101, 4, '#ff4b5f', '#ffb0b8', '#ffffff', 0, 2],
];
export const NAMEBOX = `<span class="namebox"><input class="myname" type="text" maxlength="${LONG}" placeholder="Your name" aria-label="Your name" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"></span>`;
// what it takes: a number in the save, how much, and how the locker says it. Nothing: for everybody
export const TITLES = [
  ['No title'],
  ['Rookie'],
  ['Banana fan'],
  ['Troublemaker', 'splats', 25, '25 kills'],
  ['Serial killer', 'splats', 150, '150 kills'],
  ['Wrecking crew', 'splats', 600, '600 kills'],
  ['Walking disaster', 'splats', 2500, '2,500 kills'],
  ['Winner', 'wins', 1, 'Win a match'],
  ['Champion', 'wins', 25, '25 wins'],
  ['Hall of famer', 'wins', 100, '100 wins'],
  ['On a roll', 'winBest', 5, '5 wins in a row'],
  ['Untouchable', 'koBest', 8, '8 kills in one life'],
  ['Regular', 'daysBest', 7, '7 days in a row'],
  ['Silver fist', 'best', 2, 'Reach Silver'],
  ['Golden fist', 'best', 3, 'Reach Gold'],
  ['Diamond fist', 'best', 5, 'Reach Diamond'],
  ['Monke master', 'best', 6, 'Reach Master'],
  ['Top banana', 'best', 7, 'Reach Kong'],
  ...SEASON_TITLES,
  // one for each prestige
  ...PRESTIGE.slice(1).map((p, i) => [p.title, 'pr', i + 1, 'Prestige']),
  // one for each creator level
  ...LEVELS.map((l) => [l.name, 'cre', l.n, 'Creators']),
  // for whoever played the prototype, see beta.ts
  ['Beta tester', 'beta', 1, 'Beta tester'],
];
// how far the save d is on the way to a title with a number. Kills are the ones Stats shows
const have = (d, k) =>
  k == 'splats' ? (d.stats?.kills | 0) + (d.stats?.zkills | 0) : (k in (d.runs || {}) ? d.runs[k] : d[k]) | 0;
/** What a locked title takes, with how far you are: "12 of 25 kills". */
export function titleGoal(d, i) {
  const [, k, n, say] = TITLES[i];
  const counted = ['splats', 'wins', 'winBest', 'koBest', 'daysBest'].includes(String(k)) && Number(n) > 1;
  return counted ? `${Math.min(have(d, k), Number(n) - 1).toLocaleString('en-US')} of ${say}` : String(say);
}
// What a title takes is earned: the secret code opens none of these. Careful: it once gave the win, streak and season ones
export function ownsTitle(d, i) {
  // a title that does not exist is nobody's
  const t = TITLES[i] || ['', 'never', 1],
    k = t[1],
    n = Number(t[2]);
  if (!k) {
    return true;
  }
  if (k == 'pr') {
    return (d.rank?.pr | 0) >= n;
  }
  if (k == 'cre') {
    return (d.creator?.level | 0) >= n;
  }
  if (k == 'beta') {
    return beta.has(d);
  }
  if (k == 'season') {
    return !!d.own?.includes('title:' + i);
  }
  if (k == 'best') {
    return (d.rank?.best | 0) >= n;
  }
  return have(d, k) >= n;
}
/** A safe style number. */
export const styleOf = (i) => (STYLES[i] ? i | 0 : 0);
/** Words of title i, or nothing. */
export const titleOf = (i) => (i && TITLES[i] ? TITLES[i][0] : '');

// a name on a page. plain: the colour it has without a style
export function paint(e, look, plain = '') {
  // a creator has a small play button behind the name (styles/creators.css)
  e.classList.toggle('cre', look?.cre > 0);
  const i = styleOf(look?.tag),
    key = i || plain;
  if (e._nick === key) {
    return;
  }
  e._nick = key;
  const [, , kind, a, b, c] = STYLES[i];
  for (let k = 1; k < 11; k++) {
    e.classList.toggle('n' + k, k == kind);
  }
  e.classList.toggle('nick', !!i);
  e.style.color = i ? '' : plain;
  for (const [k, v] of [
    ['--na', a],
    ['--nb', b],
    ['--nc', c],
  ]) {
    if (i) {
      e.style.setProperty(k, v);
    } else {
      e.style.removeProperty(k);
    }
  }
}
