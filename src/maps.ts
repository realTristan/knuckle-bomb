// Which map comes next, fetching it, and the curtain between two maps
import { G, pick } from './core.ts';
import { fits } from './variants/list.ts';
import { MAPS, NAMES, DRAW, HORROR, HORRORS, ZOMBIE, ZOMBIES } from './maps/list.ts';
import * as city from './maps/city.ts';
import * as yard from './maps/yard.ts';
// the hideout: not in MAPS, no match is ever played there
import * as den from './maps/den.ts';
import { need } from './things.ts';

const got = { city, yard, den },
  KEY = 'kb.map';
let last = '';
try {
  last = localStorage.getItem(KEY) || '';
} catch {
  /* then it only remembers until the page closes */
}

const known = (id) => MAPS.includes(id);
// The sculpted things (js/things.js) a map wants: `export const SCULPTS = ['city']` in its file. And what a mode brings, and 'common', 'match', 'shared' and 'horror' (bins, bells) for all
const MODES = { zombie: ['shop', 'zombieride'], horror: ['horror'] };
const dressed = (id, mode?) => need('common', 'match', 'shared', 'horror', got[id]?.SCULPTS, MODES[mode]);
// true when it is here. Its things come along, but online all maps are fetched at once, and then only the one in use wants them
async function load(id, mode) {
  await code(id);
  await dressed(id, mode);
  return !!got[id];
}
async function code(id) {
  if (!got[id] && known(id)) {
    try {
      got[id] = await import(`./maps/${id}.ts`);
    } catch (e) {
      console.warn('map ' + id, e.message);
    }
  }
  return !!got[id];
}

// ---------- the map behind the menus: a random one at first, later the one you come from ----------
// ?bg=sea shows a certain one
const shown = new URLSearchParams(location.search).get('bg');
let back = known(shown) ? shown : pick(DRAW);
// a slow line does not hold up the menu for a few lamp posts
export const ready = code(back).then(() => Promise.race([dressed(back), new Promise((r) => setTimeout(r, 4000))]));
const behind = () => {
  if (G.mode == 'menu' && G.was) {
    back = G.was == 'practice' || G.was == 'den' ? pick(DRAW.filter((id) => got[id] && id != back)) || back : G.mapId;
  }
  G.was = '';
  return got[back] ? back : 'city';
};

// ---------- a curtain while the next map is put up ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const curtain = document.createElement('div');
curtain.id = 'curtain';
curtain.append(document.createElement('b'));
document.body.append(curtain);
let going = false;
function close(id) {
  curtain.firstChild.textContent = NAMES[id] || '';
  curtain.className = 'shut';
}
// the first picture of a new map takes a moment
function reveal() {
  const fresh = curtain.className != 'shut';
  if (fresh) {
    curtain.style.transition = 'none';
    close(G.mapId);
    void curtain.offsetWidth;
    curtain.style.transition = '';
  }
  // somebody who comes into a room builds the map at once. What is still on its way falls into place behind the curtain
  Promise.all([Promise.race([dressed(G.mapId, G.mode), wait(6000)]), wait(fresh ? 250 : 420)]).then(() => {
    if (!going) {
      curtain.className = '';
    }
  });
}
// pick a map, fetch it behind the curtain and start
async function go(mode, map = next(mode)) {
  if (going) {
    return;
  }
  if (!G.ready) {
    load(map, mode);
    return G.start(mode, { map });
  }
  const was = [G.mode, G.online, G.isHost].join();
  going = true;
  close(map);
  await Promise.all([
    load(map, mode),
    mode == 'match' && G.variants.load(G.variants.kindNow()),
    wait(calm.matches ? 0 : 200),
  ]);
  going = false;
  // somebody pressed back, or a room opened meanwhile
  if ([G.mode, G.online, G.isHost].join() == was) {
    G.start(mode, { map: got[map] ? map : 'city' });
  }
  reveal();
}
// the picked map, or any but the last one
function next(mode) {
  if (mode == 'den') {
    return 'den';
  }
  const room = G.net?.busy,
    suits = (id) => mode != 'match' || fits(G.variants.kindNow(), id);
  let want;
  if (room) {
    want = G.net.map;
  } else if (mode == 'match') {
    want = G.maps.match;
  } else if (mode == 'duel') {
    want = G.maps.duel;
  } else if (mode == 'horror') {
    want = G.maps.horror;
  } else if (mode == 'zombie') {
    want = G.maps.zombie;
  } else {
    want = '';
  }

  // Zombies only ever come out on their own maps
  if (mode == 'zombie') {
    if (ZOMBIES.includes(want)) {
      return want;
    }
    const z = ZOMBIES.filter((id) => !room || got[id]);
    let choice;
    if (z.length > 1) {
      choice = z.filter((id) => id != last);
    } else if (z.length) {
      choice = z;
    } else {
      choice = [ZOMBIE];
    }
    return pick(choice);
  }
  if (known(want) && suits(want)) {
    return want;
  }
  // the maps made for Horror only come up by themselves there
  const l = (mode == 'horror' ? HORRORS : DRAW).filter((id) => suits(id) && (!room || got[id]));
  let choice2;
  if (l.length > 1) {
    choice2 = l.filter((id) => id != last);
  } else if (l.length) {
    choice2 = l;
  } else {
    choice2 = [HORROR];
  }
  return pick(choice2);
}

G.maps = {
  known,
  load,
  go,
  next,
  reveal,
  behind,
  has: (id) => !!got[id],
  get: (id) => got[id],
  all: () => Promise.all(MAPS.map(code)),
  here: () => MAPS.every((id) => got[id]),
  match: '',
  // the pick for a 1v1 against a bot, '' is random. The pick for a room is in net.js
  duel: '',
  // the same for Horror
  horror: '',
  // and for Zombies
  zombie: 'stop',
  played(id) {
    last = id;
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* private window */
    }
  },
};
