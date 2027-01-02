// The kinds of a normal match. Plain facts, so anything may import it. The rules of each are in the file with its name.
// name, line under it, teams, seconds, switches that make sense (see src/options.ts), not: maps that do not suit it, size: bots fill up to this many
export const KINDS = {
  climb: { name: 'Gun climb', text: 'Every kill swaps your gun', time: 480, has: ['pows'] },
  team: { name: 'Team match', text: 'Two teams, most splats wins', teams: true, time: 420, has: ['ups', 'pows', 'strk', 'wild'] },
  heist: {
    name: 'Banana heist',
    text: 'Steal their golden banana',
    teams: true,
    time: 420,
    has: ['ups', 'pows', 'strk'],
    not: ['train'],
  },
  ball: {
    name: 'Monke ball',
    text: 'Blast the ball into their goal',
    teams: true,
    time: 300,
    has: ['pows'],
    not: ['train', 'sky', 'sea', 'ship', 'space'],
  },
  potato: { name: 'Hot potato', text: 'Pass the bomb on', time: 420, has: ['pows'] },
  props: { name: 'Prop hide', text: 'Hide as a thing, or hunt', time: 420, has: [] },
  tower: { name: 'King of the tower', text: 'Hold the top while it breaks', time: 360, has: ['ups', 'pows', 'strk'] },
  boss: {
    name: 'Boss raid',
    text: 'All together against one huge mech',
    time: 480,
    has: ['ups', 'pows', 'strk'],
    not: ['train', 'sky', 'sea', 'ship', 'subway'],
  },
  kart: { name: 'Kart chaos', text: 'Four laps, and the track falls apart', time: 420, bots: 8, has: [] },
  lava: {
    name: 'Lava race',
    text: 'First to the flag',
    time: 420,
    has: ['pows'],
    not: ['train', 'sky', 'sea', 'ship', 'subway'],
  },
  // rounds: the rules of a 1v1 (no regen, half a jetpack, no vehicles), ranked: rank points like a 1v1. file: shared module
  duo: {
    name: '2v2',
    text: 'Last team standing',
    teams: true,
    rounds: true,
    ranked: true,
    file: 'squads',
    size: 2,
    bots: 4,
    time: 600,
    has: ['rand', 'ups'],
  },
  trio: {
    name: '3v3',
    text: 'Last team standing',
    teams: true,
    rounds: true,
    ranked: true,
    file: 'squads',
    size: 3,
    bots: 6,
    time: 600,
    has: ['rand', 'ups'],
  },
};
/** how many play on a map of each size, in a match or Horror, and the most there ever are */
export const CROWD = { s: 8, m: 10, l: 12 },
  MOST = CROWD.l;
export const KEYS = Object.keys(KINDS);
// Whether a kind can be played on a map
export const fits = (kind, map) => !KINDS[kind]?.not?.includes(map);
