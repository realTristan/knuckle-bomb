// The rules a match can be played with. The host of a room picks them for everybody (net.ts), offline they come from the
// settings. Plain facts, so anything may import it. clean() makes what came over the network safe.
// Careful: a new switch needs SWITCHES, FULL and, if it starts off, OFF. A new mode must be in the lists of SWITCHES.
import { KINDS } from './variants/list.ts';
export { KINDS };
import { SKIES } from './weather.list.ts';
// The rules a match can be played with. The host of a room picks them for everybody, see net.js. Plain facts, so anything may import it
// id: [name, the modes that have it]
export const SWITCHES = {
  rand: ['Randomize weapons', ['duel'], 'Everyone gets the same ones, new every round'],
  ups: ['Weapon upgrades', ['match', 'duel', 'zombie', 'practice'], 'Your bought upgrades count'],
  pows: ['Power ups', ['match', 'zombie'], 'Pickups: heal, speed, shield'],
  strk: ['Streak items', ['match', 'zombie'], 'Fill your meter, get one'],
  wild: ['Surprise events', ['match'], 'Chaos strikes mid match'],
  // off until picked, all the others start on. The third of each is the line under the name
  hardcore: ['Hardcore', ['zombie'], 'Limited ammo, no self-healing, 2x bananas'],
};
const OFF = ['hardcore', 'rand'];
// Whether a switch is there for a mode, or for a kind of a match. The fights with one sort of weapon draw none
export const shows = (k: string, mode: string, kind = '', rule = 'all') =>
  (kind ? KINDS[kind].has.includes(k) : SWITCHES[k][1].includes(mode)) &&
  (k != 'rand' || rule == 'all' || rule == 'onehit');
export const GOALS = [75, 150, 300],
  LONG = { 75: 200, 150: 300, 300: 600 }; // bananas to win, and seconds at most
// which weapons a 1v1 with friends or a bot is fought with. Never for a random one online
export const RULES = [
  ['all', 'All'],
  ['melee', 'Melee'],
  ['sniper', 'Sniper'],
  ['onehit', 'One hit'],
  ['rockets', 'Rockets'],
];
export const RULE_IDS = RULES.map((r) => r[0]);
export const FULL = {
  ups: true,
  pows: true,
  strk: true,
  wild: true,
  goal: 150,
  sky: 'mix',
  rule: 'all',
  kind: '',
  hardcore: false,
  rand: false,
};
// anything from a save or a message becomes a whole, valid set of rules
export const clean = (o) => ({
  ...Object.fromEntries(Object.keys(SWITCHES).map((k) => [k, OFF.includes(k) ? o?.[k] === true : o?.[k] !== false])),
  goal: GOALS.includes(o?.goal) ? o.goal : 150,
  sky: SKIES.includes(o?.sky) ? o.sky : 'mix',
  rule: RULE_IDS.includes(o?.rule) ? o.rule : 'all',
  kind: Object.hasOwn(KINDS, o?.kind) ? o.kind : '',
});
// what a mode does not have stays as it always was
export const forMode = (o, mode) => {
  const c = clean(o),
    out = { ...FULL };
  for (const k in SWITCHES) {
    if (SWITCHES[k][1].includes(mode)) {
      out[k] = c[k];
    }
  }
  out.sky = c.sky;
  if (mode == 'match') {
    out.goal = c.goal;
  }
  // one of the other kinds of a match, with the switches that make sense there
  if (mode == 'match' && c.kind) {
    out.kind = c.kind;
    out.goal = 150;
    for (const k in SWITCHES) {
      out[k] = KINDS[c.kind].has.includes(k) && c[k];
    }
  }
  if (mode == 'duel' || (mode == 'match' && KINDS[c.kind]?.rounds)) {
    out.rule = c.rule;
  }
  return out;
};
// is there anything to pick for this mode at all
export const has = (mode) => Object.values(SWITCHES).some((s) => s[1].includes(mode));
