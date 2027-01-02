// The stars of every mission, in the save as story {mission: 1..3}
//
// Used by view.ts, the menu and the save transfer. Careful: clean() is the only guard against a broken or foreign save,
// merge() keeps the better of two saves.
export const COUNT = 15;

// Only whole stars of real missions survive.
export function clean(s) {
  const out: Record<string, any> = {};
  for (let n = 1; n <= COUNT; n++) {
    const v = s?.[n];
    if (Number.isInteger(v) && v > 0) {
      out[n] = Math.min(3, v);
    }
  }
  return out;
}
// another tab: stars only go up
export function merge(me, d) {
  me.story = clean(me.story);
  for (const [n, v] of Object.entries(clean(d.story))) {
    me.story[n] = Math.max(me.story[n] || 0, v);
  }
}
// Stars of mission n.
export const stars = (d, n) => d.story?.[n] || 0;
// May mission n be played.
export const open = (d, n) => d.all === true || n == 1 || stars(d, n - 1) > 0;

// bananas for the first finish and for every new star, more on stronger settings
const MORE = { easy: 0, medium: 0.25, hard: 0.5 };
// What a finished mission pays.
export function gain(d, n, got, boss) {
  const had = stars(d, n);
  // paid once for getting through, twice as much for a boss
  const first = boss ? 60 : 30;
  return Math.round(((had ? 0 : first) + Math.max(0, got - had) * 20) * (1 + (MORE[d.set.bots] ?? 0.25)));
}
