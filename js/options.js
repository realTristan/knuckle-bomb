// The rules a match can be played with. The host of a room picks them for everybody, see net.js. Plain facts, so anything may import it
// id: [name, the modes that have it]
export const SWITCHES = {
  ups: ['Weapon upgrades', ['match', 'duel', 'practice']],
  pows: ['Power ups', ['match', 'zombie']],
  strk: ['Streak items', ['match', 'zombie']],
  wild: ['Surprise events', ['match']],
};
export const GOALS = [75, 150, 300], LONG = { 75: 200, 150: 300, 300: 600 }; // bananas to win, and seconds at most
export const FULL = { ups: true, pows: true, strk: true, wild: true, goal: 150 };
export const clean = o => ({ ...Object.fromEntries(Object.keys(SWITCHES).map(k => [k, o?.[k] !== false])), goal: GOALS.includes(o?.goal) ? o.goal : 150 });
// what a mode does not have stays as it always was
export const forMode = (o, mode) => {
  const c = clean(o), out = { ...FULL };
  for (const k in SWITCHES) if (SWITCHES[k][1].includes(mode)) out[k] = c[k];
  if (mode == 'match') out.goal = c.goal;
  return out;
};
export const has = mode => Object.values(SWITCHES).some(s => s[1].includes(mode));
