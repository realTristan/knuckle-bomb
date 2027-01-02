// Which kinds a wave brings. It follows from the wave and the open areas alone, so every page knows the name of
// a themed wave without being told. The host draws from it (src/zombies.ts).
// Used by director.ts (mix, theme), areas.ts (local, own), bosses.ts (opened) and hud.ts (theme). Holds no state.
// Careful: pages must agree, so nothing here may be random.
import { KINDS, IDS } from './kinds.ts';

// now and then a wave of one sort, with its own name on the banner
const THEMES = {
  8: { n: 'Off The Leash', kinds: ['dog'] },
  16: { n: 'Howling Night', kinds: ['wolf', 'dog'], wx: 'night' },
  26: { n: 'Howling Night', kinds: ['wolf', 'dog'], wx: 'night' },
  12: { n: 'Ankle Biters', kinds: ['crawler'] },
  17: { n: 'Rush Hour', kinds: ['runner', 'jumper'], wx: 'rain' },
  19: { n: 'Bone Night', kinds: ['rattler'], wx: 'night' },
  22: { n: 'Barbecue', kinds: ['torch', 'walker'] },
  24: { n: 'Boom Town', kinds: ['bomber', 'popper'] },
  27: { n: 'Door Policy', kinds: ['shield', 'brute'] },
  29: { n: 'Family Reunion', kinds: ['splitter', 'screamer'] },
};
// only once their area is open
const HOMED = {
  14: { n: 'Send In The Clowns', home: 'circus', kinds: ['clown', 'clowncar'] },
  18: { n: 'Code Blue', home: 'hospital', kinds: ['nurse', 'patient', 'surgeon'] },
  23: { n: 'Window Shopping', home: 'mall', kinds: ['mannequin'] },
};
const AREA_KINDS = 2;

let G = null;
const areas = () => G?.world?.map?.areas;
/** Once at start: takes G and listens to its messages. */
export function init(g) {
  G = g;
}

const named = (a, list) => list.some((h) => a.name.toLowerCase().includes(h));
// the kinds of one area: what the map says, else those that are at home in a place of that name
export const own = (a): string[] =>
  a.kinds?.filter((k) => Object.hasOwn(KINDS, k)) ??
  IDS.filter((k) => !KINDS[k].boss && KINDS[k].home && named(a, KINDS[k].home));
// those open by this wave, the newest last
export const opened = (wave) => (areas()?.AREAS || []).filter((a) => a.wave > 1 && a.wave <= wave);

/** The themed wave of this number, if any. */
export function theme(wave) {
  const h = HOMED[wave];
  if (h && opened(wave).some((a) => named(a, [h.home]))) {
    return h;
  }
  return THEMES[wave] || null;
}
// up to two of the open areas: a freshly opened one shows its own first
export function local(wave) {
  if (theme(wave)) {
    return [];
  }
  const open = opened(wave);
  if (!open.length) {
    return [];
  }
  const all = [...new Set<string>(open.flatMap(own))].filter((k) => KINDS[k].from <= wave);
  if (!all.length) {
    return [];
  }
  const newest = open[open.length - 1],
    young = own(newest).filter((k) => all.includes(k));
  const pool = wave - newest.wave < 2 && young.length > 1 ? young : all;
  const out = [];
  for (let i = 0; i < AREA_KINDS; i++) {
    const k = pool[(wave * 2 + i) % pool.length];
    if (!out.includes(k)) {
      out.push(k);
    }
  }
  return out;
}
// what comes everywhere: walkers, the newest one, and one of the others in turn
export function mix(wave) {
  const t = theme(wave);
  if (t) {
    return t.kinds;
  }
  const pool = IDS.filter((k) => !KINDS[k].home && !KINDS[k].boss && KINDS[k].weight > 0 && KINDS[k].from <= wave);
  // the newest has two waves to itself, then everybody takes turns at that place
  let newest = pool.reduce((a, k) => (KINDS[k].from >= KINDS[a].from ? k : a), 'walker');
  if (wave > KINDS[newest].from + 1) {
    newest = pool[(wave * 7 + 3) % pool.length];
  }
  const rest = pool.filter((k) => k != 'walker' && k != newest);
  const out = ['walker', newest];
  for (let i = 0; i < (local(wave).length ? 1 : 3) && rest.length; i++) {
    const k = rest[(wave * 3 + i) % rest.length];
    if (!out.includes(k)) {
      out.push(k);
    }
  }
  return [...new Set(out)];
}
