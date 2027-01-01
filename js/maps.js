// Which maps there are, which one comes next, and fetching them. The city is always there, the others come when they are needed.
import { G, pick } from './core.js';
import * as city from './maps/city.js';
import * as yard from './maps/yard.js';

export const MAPS = [
  { id: 'city', n: 'City' },
];
const FILES = {};
const got = { city, yard }, jobs = {}, KEY = 'kb.map';
let last = '';
try { last = localStorage.getItem(KEY) || ''; } catch { /* then it only remembers until the page closes */ }

const known = id => MAPS.some(m => m.id == id);
// true when it is here
async function load(id) {
  if (got[id]) return true;
  if (!FILES[id]) return false;
  try { got[id] = await (jobs[id] ||= FILES[id]()); } catch (e) { console.warn('map ' + id, e.message); }
  delete jobs[id];
  return !!got[id];
}
// ---------- a curtain while the next map is put up ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = ms => new Promise(r => setTimeout(r, ms));
const curtain = document.createElement('div');
curtain.id = 'curtain';
curtain.append(document.createElement('b'));
document.body.append(curtain);
let going = 0;
function close(id) {
  curtain.firstChild.textContent = MAPS.find(m => m.id == id)?.n || '';
  curtain.className = 'shut';
}
function reveal() {
  const fresh = curtain.className != 'shut';
  if (fresh) { curtain.style.transition = 'none'; close(G.mapId); void curtain.offsetWidth; curtain.style.transition = ''; }
  // the first picture of a new map takes a moment
  setTimeout(() => { curtain.className = ''; }, fresh ? 120 : 420);
}
// pick a map, fetch it behind the curtain and start
async function go(mode, map = G.maps.next(mode)) {
  if (going) return;
  if (!G.ready) { load(map); return G.start(mode, { map }); }
  const was = G.mode, me = going = performance.now();
  close(map);
  await Promise.all([load(map), wait(calm.matches ? 0 : 200)]);
  if (going == me) going = 0;
  // somebody pressed back, or a room opened meanwhile
  if (G.mode == was) G.start(mode, { map });
  reveal();
}

G.maps = {
  go, reveal,
  list: MAPS, known, load, has: id => !!got[id], get: id => got[id],
  all: () => Promise.all(MAPS.map(m => load(m.id))),
  // what the player picked for a 1v1 against a bot. '' is random. The pick for a room is in net.js
  duel: '',
  // the map for the next game: the picked one, or any but the last
  next(mode) {
    const want = G.net?.busy ? G.net.map : mode == 'duel' ? G.maps.duel : '';
    return known(want) ? want : pick(MAPS.filter(m => m.id != last || MAPS.length < 2)).id;
  },
  played(id) {
    last = id;
    try { localStorage.setItem(KEY, id); } catch { /* private window */ }
  },
};
