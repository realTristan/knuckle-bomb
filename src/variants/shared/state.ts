// Special matches: what the shared parts hold together. Which kind runs (id, X = its kit), the loaded modules (got),
// who is in which team and the team score. Set up by init()/reset() in ../../variants.ts; only that file and teams.ts write it.
// Careful: everything here lives as long as the page. reset() in ../../variants.ts must clear every new thing you add,
// or the second match starts with the first one still in it. call() gives up logging after 8 errors in one match.
import { KINDS } from '../list.ts';

// The modes that are a kind of normal match: picks the module, gives it its kit, teams and messages.
// Each kind is js/variants/<id>.js, its facts are in js/variants/list.js. Which one comes with the rules of the room, see js/options.js.
// G.variant is the module that runs, or null. Everybody else asks G.variants, never the module itself.
export let G,
  X = null,
  id = '',
  root = null,
  want = '',
  wantData = null,
  over = false,
  sortT = 0,
  told = '',
  tellT = 0;
export const setTold = (v: any) => (told = v);
export const setTellT = (v: any) => (tellT = v);
export const setOver = (v: any) => (over = v);
export const setRoot = (v: any) => (root = v);
export const setXState = (v: any) => (X = v);
export const setId = (v: any) => (id = v);
export const setWant = (v: any) => (want = v);
export const setWantData = (v: any) => (wantData = v);
export const setGState = (v: any) => (G = v);
export const setSortT = (v: any) => (sortT = v);
// host: how far each one has gone, and where they were, to know who played
export const walked = new Map(),
  was = new Map();
export const got: Record<string, any> = {},
  team = new Map(),
  score = [0, 0],
  TEAMC = ['#2f8bff', '#ff8a1e'],
  TEAMN = ['Blue', 'Orange'];
// The table entry of a kind
export const facts = (k) => KINDS[k] || got[k]?.facts || {};
// The player with an id
export const P = (i) => G.players.get(i);
// Whether a message is from the host
export const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;
// one broken kind must not stop the whole match
export let bad = 0;
export const setBad = (v: any) => (bad = v);
// Calls a function of the running kind and survives its errors
export function call(f, ...a) {
  const m = G.variant;
  if (typeof m?.[f] !== 'function') {
    return undefined;
  }
  try {
    return m[f](...a);
  } catch (e) {
    if (bad++ < 8) {
      console.error(id + '.' + f, e);
    }
  }
}
