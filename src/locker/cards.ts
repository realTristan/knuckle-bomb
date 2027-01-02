// The cards of the Skins, Outfits, Weapons and Monkes tabs: what is in the list, in which order, under which heading, and
// what a press does. Read src/locker.ts first.
//
// Careful: _i is the place in SKINS, FITS, CHARS or GUNS, and the saved number. A new way to lock a thing must be given
// its words in lockText() and its way to get it in press().
import { G, WEAPONS, GUNS, skinOf, SKINS, SHELF, FITS, CHARS } from '../core.ts';
import { MORE } from '../guns/index.ts';
import * as Ends from '../skins/ends.ts';
import { levelOf } from '../skins/i.gold.ts';
import { owns, priceOf, presOf, wonOf, creOf, betaOf, listed } from '../road.ts';
import * as beta from '../beta.ts';
import { FAN } from '../creators.ts';
import { HEAD as WON, BLUE } from '../trophies.ts';
import * as trophyui from '../trophyui.ts';
import { RANKS, tierOf } from '../ranks.ts';
import { ROMAN } from '../prestige.ts';
import { openPrestige, badge } from '../career.ts';
import * as mastery from '../mastery.ts';
import { SEASONAL } from '../season.ts';
import { choose, tryOn, tryFit } from './choose.ts';
import { label } from './name.ts';
import { masteryStrip, streakRow, dropStrip } from './weapons.ts';
import { el } from './dom.ts';
import { offer } from '../rightclick.ts';
import { openTab } from './panel.ts';
import { S, hold, LOCK, BANANA, LONG, type Card } from './state.ts';

// headings once the list of guns is long. New guns bring their own (g), the rest goes to the end
const KINDS = [
  'Melee',
  'Pistols',
  'Automatic',
  'Shotguns',
  'Long range',
  'Launchers',
  'Sprayers',
  'Throw and punch',
  'Gadgets',
  'More',
];
const KIND = {
  minigun: 2,
  rpg: 5,
  shotgun: 3,
  sniper: 4,
  glove: 7,
  boomerang: 7,
  jam: 8,
  bees: 6,
  flame: 6,
  freeze: 6,
  toaster: 5,
  bubble: 6,
  plunger: 8,
  boombox: 8,
  disco: 7,
};
const kindOf = (k: string) =>
  MORE[k]?.melee ? 'Melee' : KINDS[KIND[k]] || (KINDS.includes(WEAPONS[k].g) ? WEAPONS[k].g : 'More');

/** [number, name, picture, what it is called on the reward road, heading] */
type Entry = [number, string, string, string?, string?];

// skins by price. Their place in SKINS is the number that is saved
const skins = (): Entry[] =>
  SHELF.filter((i) => listed('skin', i)).map((i) => [
    i,
    String(SKINS[i][0]),
    `gun:${S.gunKey}:${i}`,
    'skin:' + i,
    owns('skin', i) ? 'Yours' : 'Locked',
  ]);
function outfitHead(i: number, s) {
  if (owns('avatar', i)) {
    return 'Yours';
  }
  return s[2].skin ? 'Furs' : 'Outfits';
}
const outfits = (d): Entry[] =>
  FITS.map((s, i): Entry => [i, s[0], `fit:${i}:${d.char}`, 'avatar:' + i, outfitHead(i, s)])
    .filter((q) => owns('avatar', q[0]) || (!SEASONAL.has('avatar:' + q[1]) && listed('avatar', q[0])))
    .sort((a, b) => FITS[a[0]][1] - FITS[b[0]][1]);
function entries(k: string, d): Entry[] {
  if (k == 'skin') {
    return skins();
  }
  if (k == 'fit') {
    return outfits(d);
  }
  if (k == 'char') {
    return CHARS.map((s, i): Entry => [i, s[0] as string, 'char:' + i]);
  }
  return GUNS.map((g, i) => [i, WEAPONS[g].n, `gun:${g}:${skinOf(d, g)}`, 'gun:' + g, kindOf(g)]);
}
// which prestige or which Zombies and Horror goal gives a piece of the open tab, 0 for neither
const prOf = (k: string, i: number) => {
  if (k == 'skin') {
    return presOf('skin', i);
  }
  return k == 'fit' ? presOf('avatar', i) : 0;
};
const wonBy = (k: string, i: number) => {
  if (k == 'skin') {
    return wonOf('skin', i);
  }
  return k == 'fit' ? wonOf('avatar', i) : 0;
};
const creBy = (k: string, i: number) => {
  if (k == 'skin') {
    return creOf('skin', i);
  }
  return k == 'fit' ? creOf('avatar', i) : 0;
};
const betaBy = (k: string, i: number) => {
  if (k == 'skin') {
    return betaOf('skin', i);
  }
  return k == 'fit' ? betaOf('avatar', i) : 0;
};
const creWords = (c: number) => (c == FAN ? 'Fan link' : 'Creators');
// 3 for the beta tester rewards, 2 for what is won in Zombies and Horror, 1 for prestige, 0 for the rest
const last = (q: Entry) => {
  if (q[4] == beta.HEAD) {
    return 3;
  }
  if (q[4] == WON) {
    return 2;
  }
  return q[4] == 'Prestige' || q[4] == 'Creators' ? 1 : 0;
};
function byHeading(k: string, a: Entry, b: Entry) {
  const group = last(a) - last(b);
  if (group) {
    return group;
  }
  if (last(a) == 2) {
    return wonBy(k, a[0]) - wonBy(k, b[0]);
  }
  if (last(a) == 1) {
    return prOf(k, a[0]) - prOf(k, b[0]);
  }
  if (k == 'gun') {
    return KINDS.indexOf(a[4]) - KINDS.indexOf(b[4]);
  }
  // Yours before Locked, Outfits before Furs
  return Number(a[4] < b[4]) - Number(a[4] > b[4]);
}
/** how a locked card says what it takes, on the card and to a screen reader */
function lockText(b: Card, name: string, id: string, tier: number, pr: number) {
  const price = !tier && !pr && priceOf(id).toLocaleString('en-US');
  let what = `${price} bananas`,
    short = price || '';
  if (pr) {
    what = short = 'Prestige ' + ROMAN[pr];
  } else if (tier) {
    what = `reach ${RANKS[tier].name}`;
    short = 'Reach ' + RANKS[tier].name;
  }
  b.setAttribute('aria-label', `${name}, locked, ${what}`);
  b._stat.innerHTML = tier || pr ? LOCK : LOCK + BANANA;
  b._stat.append(short);
}
// yours is put on. A locked one shows where it waits on the reward road, a rank or won one is tried on
function press(k: string, b: Card, id: string) {
  const i = b._i;
  if (!b._no) {
    return choose(b);
  }
  if (creBy(k, i)) {
    return G.creators.open();
  }
  if (wonBy(k, i)) {
    return k == 'fit' ? tryFit(i) : tryOn(i);
  }
  if (prOf(k, i)) {
    return openPrestige();
  }
  if (k == 'skin' && tierOf(i)) {
    return tryOn(i);
  }
  G.rewards.open(id);
}
// the right button: everything a card can do, not only what a press does
function choices(k: string, b: Card, id: string) {
  const i = b._i;
  if (b._no) {
    const way = !(k == 'skin' && tierOf(i)) && !wonBy(k, i);
    return [
      (k == 'skin' || k == 'fit') && {
        icon: 'mouse',
        text: 'Try it on',
        go: () => (k == 'fit' ? tryFit(i) : tryOn(i)),
      },
      way && { icon: 'banana', text: 'How to get it', go: () => press(k, b, id) },
    ];
  }
  if (k == 'skin') {
    const all = () => {
      choose(b);
      S.els.all.click();
    };
    return [
      { icon: 'skin', text: 'Use on ' + WEAPONS[S.gunKey].n, go: () => choose(b) },
      { icon: 'gun', text: 'Use on all guns', go: all },
    ];
  }
  if (k == 'gun') {
    const load = G.save.data.load,
      dress = () => {
        openTab('skin');
        hold(GUNS[i]);
        S.picks.find((q) => q._k == GUNS[i])?.click();
      };
    return [
      ...load.map(
        (g, n) =>
          !load.includes(GUNS[i]) && {
            icon: 'gun',
            text: 'Swap for ' + WEAPONS[g].n,
            go() {
              S.slot = n;
              choose(b);
            },
          },
      ),
      { icon: 'skin', text: 'Change its skin', go: dress },
    ];
  }
  return [{ icon: 'avatar', text: 'Wear it', go: () => choose(b) }];
}
function card(k: string, [i, name, key, id]: Entry): Card {
  const b: Card = el('button', 'card'),
    no = !!id && !owns(...(id.split(':') as [string, string])),
    tier = k == 'skin' && tierOf(i),
    zh = wonBy(k, i);
  b.dataset.snd = no ? 'open' : 'equip';
  b.append(S.shots.pic(key), label(name));
  const s = el('span', 'cstat');
  b._stat = s;
  b._no = no;
  b._i = i;
  if (tier) {
    b.insertAdjacentHTML('beforeend', badge(tier));
  }
  if (no) {
    b.classList.add('locked');
    const cre = creBy(k, i);
    if (cre) {
      b.setAttribute('aria-label', `${name}, locked, ${creWords(cre)}`);
      s.innerHTML = LOCK;
      s.append(creWords(cre));
    } else if (zh) {
      b.dataset.snd = 'press';
      trophyui.locked(b, s, name, zh);
    } else {
      lockText(b, name, id, tier, prOf(k, i));
    }
  }
  b.append(s);
  if (k == 'skin' && Ends.endOf(i)) {
    b.dataset.tip = 'Own knockout';
  }
  b.dataset.id = String(i);
  b.onclick = () => press(k, b, id);
  offer(b, () => choices(k, b, id));
  return b;
}
// a medal on the corner of every gun that has one
function medals() {
  for (const b of S.cards) {
    const l = levelOf(G.save.data, GUNS[b._i]);
    if (l) {
      b.insertAdjacentHTML('beforeend', mastery.badge(l));
      b.lastElementChild.classList.add('ms-mark');
      (b.lastElementChild as HTMLElement).dataset.tip = mastery.NAMES[l] + ' medal';
    }
  }
}
/** The list for tab k (skin, fit, gun, char), ready to go into the panel. Sets S.cards. */
export function cardList(k: string): { all: HTMLElement[]; long: boolean } {
  const list = entries(k, G.save.data);
  // what a prestige gives and what is won in Zombies and Horror have their own headings at the end
  for (const q of list) {
    const by = wonBy(k, q[0]);
    if (by && by != BLUE) {
      q[4] = WON;
    } else if (betaBy(k, q[0])) {
      q[4] = beta.HEAD;
    } else if (creBy(k, q[0])) {
      q[4] = 'Creators';
    } else if (prOf(k, q[0])) {
      q[4] = 'Prestige';
    }
  }
  const long = list.length > LONG,
    all: HTMLElement[] = [];
  if (long) {
    list.sort((a, b) => byHeading(k, a, b));
  }
  let under: string;
  S.shots.clear();
  S.cards = list.map((q) => {
    if (long && q[4] != under) {
      all.push(el('h3', 'sect', (under = q[4])));
      if (under == beta.HEAD) {
        all.push(el('p', 'sectnote', beta.LINE));
      }
    }
    const b = card(k, q);
    all.push(b);
    return b;
  });
  dropStrip();
  if (k == 'gun') {
    all.unshift(streakRow());
    medals();
  }
  if (k == 'skin') {
    all.unshift(masteryStrip());
  }
  return { all, long };
}
