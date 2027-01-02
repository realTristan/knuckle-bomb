// Which map comes next, fetching it, and the curtain between two maps.
// The curtain shows the map, how far it is and a tip. It waits for the map and the mode (an error with Try again and Back
// when they do not come), and then, over the match that has already started, for what is seen at once: things, guns and
// clothes of everybody, the monster of Horror, the first zombies. That second wait ends after WAIT at the latest, and the
// stand ins turn into the real thing when it arrives. Offline the match holds still behind it (G.held, see main.ts).
// Careful: a map or mode that did not arrive is never swapped for another one (a guest once played the city against a
// host on another map), and the curtain always has a way out.
import { G, pick, skinOf, meshFit } from './core.ts';
import { ALL } from './skins/index.ts';
import { tries, sleep, waiting, atOnce } from './loading.ts';
import { fits } from './variants/list.ts';
import { MAPS, NAMES, DRAW, HORROR, HORRORS, ZOMBIE, ZOMBIES, picOf } from './maps/list.ts';
import * as city from './maps/city.ts';
import * as yard from './maps/yard.ts';
// the hideout: not in MAPS, no match is ever played there
import * as den from './maps/den.ts';
import { need, asked, here, progress } from './things.ts';

const got = { city, yard, den },
  KEY = 'mm.map';
let last = '';
try {
  last = localStorage.getItem(KEY) || '';
} catch {
  /* then it only remembers until the page closes */
}

const known = (id) => MAPS.includes(id);
// The sculpted things (src/things.ts) a map wants: `export const SCULPTS = ['city']` in its file. And what a mode brings, and 'common', 'match', 'shared' and 'horror' (bins, bells) for all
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
      got[id] = await tries(() => import(`./maps/${id}.ts`));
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
// a slow line does not hold up the menu: its things drop into place when they come
export const ready = code(back).then(() => Promise.race([dressed(back), sleep(600)]));
const behind = () => {
  if (G.mode == 'menu' && G.was) {
    back = G.was == 'practice' || G.was == 'den' ? pick(DRAW.filter((id) => got[id] && id != back)) || back : G.mapId;
  }
  G.was = '';
  return got[back] ? back : 'city';
};

// ---------- a curtain while the next map is put up ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// the longest the curtain waits for looks once the match runs, and for the code of a map before it says so
const WAIT = 6000,
  HANG = 25000;
const TIPS = {
  match: [
    'Blow the floor out from under them',
    'Grab a wall and fling yourself off it',
    'First to 150 bananas wins',
    'Slide to keep your speed',
    'Headshots pay two bananas extra',
  ],
  zombie: ['Stick together', 'Aim for the head', 'Spend your money between waves'],
  horror: ['Stay quiet, stay alive', 'Never split up. Or do', 'Batteries keep your light on'],
};
const curtain = document.createElement('div');
curtain.id = 'curtain';
curtain.innerHTML =
  '<div class="inner"><div class="shot"></div><b></b><div class="how"></div><p></p><div class="row" hidden><button class="btn yel">Try again</button><button class="btn white">Back</button></div></div>';
const [shot, title, how, tip, row] = curtain.firstChild.childNodes as unknown as HTMLElement[],
  [again, leave] = row.children as unknown as HTMLButtonElement[],
  look = waiting('');
how.append(look.el);
document.body.append(curtain);
// job: a go() on its way, told what was pressed. shows: counts reveals, so an older one lets go
let job: { press?: (what: string) => void } = null,
  shows = 0,
  since = 0,
  most = 0;
for (const [o, what] of [
  [again, 'again'],
  [leave, 'back'],
] as const) {
  o.type = 'button';
  o.onpointerenter = () => G.audio?.ui?.('hover');
  o.onclick = () => {
    G.audio?.ui?.(what == 'back' ? 'back' : 'press');
    press(what);
  };
}
function press(what: string) {
  if (job) {
    job.press?.(what);
  } else if (what == 'back') {
    // the match behind is already running
    out();
  }
}
// Esc is Back. Before the keys of the menu, which would act on what lies behind
addEventListener(
  'keydown',
  (e) => {
    if (curtain.className != 'shut') {
      return;
    }
    if (e.code == 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!row.hidden && !e.repeat) {
        press('back');
      }
    }
  },
  true,
);
function open() {
  G.held = false;
  curtain.className = '';
}
// give it up: out of the room, out of the match, back to the menu
function out() {
  shows++;
  job = null;
  open();
  if (G.net?.busy) {
    G.net.leave();
  }
  G.variants.forget?.();
  if (G.mode != 'menu') {
    G.leave();
  }
}
function close(id, mode) {
  if (curtain.className != 'shut' || curtain.dataset.map != id) {
    curtain.dataset.map = id;
    title.textContent = NAMES[id] || '';
    shot.innerHTML = picOf(id);
    const img = shot.querySelector('img');
    if (img) {
      img.loading = 'eager';
      img.onerror = () => img.remove();
    }
    tip.textContent = pick(TIPS[mode] || TIPS.match);
    since = performance.now();
    most = 0;
    look.bar(0);
  }
  row.hidden = true;
  again.hidden = true;
  how.classList.remove('off');
  look.say('');
  curtain.className = 'shut';
}
let failures = 0;
function fail(words: string) {
  // nothing is on its way now: no spinning banana
  how.classList.add('off');
  look.say(words);
  row.hidden = false;
  again.hidden = false;
  // twice in a row: the page may be older than what is on the server, and some browsers never ask for a script again
  again.textContent = failures++ ? 'Reload' : 'Try again';
  G.audio?.ui?.('error');
  again.focus({ preventScroll: true });
}
// the bar never goes back
function far(k: number) {
  most = Math.max(most, k);
  look.bar(most);
  // a way out for whoever has waited long enough
  if (performance.now() - since > 4000) {
    row.hidden = false;
  }
}

// ---------- what is seen at once ----------
function looks(): string[] {
  const keys = new Set<string>();
  for (const f of atOnce) {
    for (const k of f(G.mode)) {
      keys.add(k);
    }
  }
  for (const p of G.players.values()) {
    const l = p.look,
      c = l.char | 0,
      f = meshFit(l.fit | 0);
    keys.add(`m${c}_${f}`).add(`t${c}_${f}`);
    if (p.id == G.me) {
      keys.add(`armLr_${l.fit | 0}`).add(`armRr_${l.fit | 0}`);
    }
    for (const w of [...(p.load || []), p.w]) {
      if (w) {
        const s = skinOf(l, w);
        keys.add(w);
        if (ALL[s]?.own) {
          keys.add(w + s);
        }
      }
    }
  }
  return [...keys];
}
// bytes of things and meshes still on their way
function missing() {
  const names = asked(),
    t = progress(names),
    m = G.assets.watch(looks());
  return { done: m.done && here(names), k: (t.have + m.have) / (t.all + m.all || 1) };
}
// the first picture of a new map takes a moment
async function reveal() {
  const fresh = curtain.className != 'shut',
    n = ++shows;
  if (fresh) {
    curtain.style.transition = 'none';
    close(G.mapId, G.mode);
    void curtain.offsetWidth;
    curtain.style.transition = '';
  }
  // somebody who comes into a room builds the map at once. What is still on its way falls into place behind the curtain
  dressed(G.mapId, G.mode);
  const from = performance.now();
  for (;;) {
    await sleep(60);
    if (n != shows || job) {
      return;
    }
    // left again meanwhile
    if (G.mode == 'menu') {
      break;
    }
    const { done, k } = missing(),
      t = performance.now() - from;
    far(0.25 + 0.75 * k);
    if ((done && t >= (fresh ? 250 : 360)) || t > WAIT) {
      break;
    }
    G.held = !done;
  }
  open();
}
// pick a map, fetch it behind the curtain and start
async function go(mode, map = next(mode)) {
  if (job) {
    return;
  }
  if (!G.ready) {
    load(map, mode);
    return G.start(mode, { map });
  }
  const was = [G.mode, G.online, G.isHost].join(),
    mine: typeof job = (job = {});
  shows++;
  close(map, mode);
  const kind = mode == 'match' ? G.variants.kindNow() : '';
  // the meshes of the mode travel along with its code
  for (const f of atOnce) {
    G.assets.watch(f(mode));
  }
  for (;;) {
    const pressed = new Promise<string>((r) => (mine.press = r)),
      ticker = setInterval(() => far(Math.min(0.25, (performance.now() - since) / 8000)), 100);
    let how = await Promise.race([
      Promise.all([
        code(map),
        G.variants.code(kind),
        mode != 'den' || G.den.code(),
        sleep(calm.matches ? 0 : 200),
      ]).then(([m, k, d]) => {
        if (!m) {
          return 'Could not load the map';
        }
        if (!k) {
          return 'Could not load the mode';
        }
        return d ? 'ok' : 'Could not load the hideout';
      }),
      pressed,
      sleep(HANG).then(() => 'This takes too long'),
    ]);
    clearInterval(ticker);
    if (how == 'ok') {
      failures = 0;
      break;
    }
    if (how != 'back' && how != 'again') {
      const next = new Promise<string>((r) => (mine.press = r));
      fail(how);
      how = await next;
    }
    if (how == 'back') {
      return out();
    }
    if (again.textContent == 'Reload') {
      return location.reload();
    }
    close(map, mode);
  }
  load(map, mode);
  if (kind) {
    G.variants.load(kind);
  }
  if (G.mode == 'menu' && !G.net?.busy && mode != 'practice' && mode != 'den') {
    await ahead(mode, map);
  }
  job = null;
  // somebody pressed back, or a room opened meanwhile
  if ([G.mode, G.online, G.isHost].join() == was) {
    G.start(mode, { map });
  }
  reveal();
}
// The heavy parts of a start, one at a time so the curtain keeps moving: the map, the paths for the bots, the shaders
// (built on the side where the browser can). G.start then finds them done. Only from the menu: nobody stands on the old map
const turn = () => sleep(30);
async function ahead(mode: string, map: string) {
  G.building = true;
  try {
    await turn();
    G.world.prepare(mode, map);
    await turn();
    G.bots.prepare();
    await turn();
    // Horror and Zombies change the light, so shaders built now would be the wrong ones
    if (mode == 'match' || mode == 'duel') {
      await Promise.race([G.gl.compileAsync(G.scene, G.cam), sleep(5000)]);
    }
  } catch (e) {
    console.warn('ahead', e);
  }
  G.building = false;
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
