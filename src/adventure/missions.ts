// The fifteen missions. goal: see goals.js. bots: monkes in the match, on: how many are out at once.
// my: my weapon, null is what I carry. foe: theirs. par: seconds for the second star.
// twist: [which of TWISTS in goals.js, the line, the line under it], near the end
// A panel: [scene, who, line]. who: 'name:mood', left to right. The line belongs to the one with a * in front
//
// Read by view.ts, screen.ts and variants/adventure.ts. Plain data.
// Careful: stars are saved by the number of the mission (progress.ts): never reorder, only add at the end (and raise COUNT).
const M = (name, map, goal, o: { boss?: boolean; [key: string]: any } = {}) => ({
  name,
  map,
  goal,
  bots: 4,
  on: 4,
  my: null,
  foe: null,
  par: 180,
  twist: null,
  intro: [],
  outro: [],
  ...o,
});

// The story in order.
export const MISSIONS = [
  M(
    'Grand theft banana',
    'city',
    { type: 'splat', n: 10 },
    {
      on: 3,
      bots: 3,
      par: 110,
      twist: ['heavy', 'Send the big ones', 'Heavies incoming'],
      intro: [
        ['lair', ['pile', '*baron:grin'], 'Every golden banana in the city. Mine.'],
        ['city', ['*hero:shock', 'stand'], 'You robbed the wrong monke.'],
        ['lair', ['*baron:grin', 'nut', 'bolt'], 'Nut. Bolt. Make him disappear.'],
      ],
      outro: [['city', ['hero:happy', '*nut:shock'], 'Boss... he took out the whole crew.']],
    },
  ),
  M(
    'Hot trail',
    'temple',
    { type: 'collect', n: 10, at: 'spread' },
    {
      on: 2,
      bots: 2,
      par: 130,
      twist: ['runner', 'The bananas have legs', 'Catch them'],
      intro: [['temple', ['banana', '*hero'], 'Sloppy. He left a trail.']],
      outro: [['temple', ['*hero:happy', 'banana'], 'Got your scent, big guy.']],
    },
  ),
  M(
    'Ego trip',
    'city',
    { type: 'statues', n: 5 },
    {
      on: 3,
      bots: 3,
      par: 140,
      twist: ['giant', 'That one is life size', 'His size'],
      intro: [
        ['city', ['statue', '*baron:grin'], 'Five statues. All me. All solid gold.'],
        ['city', ['*hero:angry', 'statue'], 'Be a shame if something happened to them.'],
      ],
      outro: [['lair', ['*baron:angry', 'bolt:shock'], 'Bring me his HEAD!']],
    },
  ),
  M(
    'Above the law',
    'temple',
    { type: 'rings', n: 3, top: true },
    {
      on: 2,
      bots: 2,
      par: 90,
      twist: ['bombs', 'Bolt found grenades', 'Watch the rings on the floor'],
      intro: [
        ['temple', ['*bolt:grin', 'nut'], 'Nobody gets up here alive.'],
        ['temple', ['*hero:grin', 'stand'], 'I have a jetpack, genius.'],
      ],
      outro: [['sky', ['*nut:shock', 'hero:happy'], 'He has a jetpack.']],
    },
  ),
  M(
    'Bad company',
    'city',
    { type: 'boss', list: ['nut', 'bolt'] },
    {
      on: 0,
      bots: 0,
      par: 120,
      boss: true,
      intro: [
        ['city', ['*nut:angry', 'bolt:angry'], 'Boss gave us the good stuff.'],
        ['city', ['nut', '*bolt:grin'], 'You are so dead.'],
        ['city', ['*hero', 'nut:angry', 'bolt:angry'], 'Bigger target. Thanks.'],
      ],
      outro: [['city', ['hero:happy', '*nut:sad', 'bolt:sad'], 'Ow. Worth it.']],
    },
  ),
  M(
    'Dead in the water',
    'sea',
    { type: 'collect', n: 8, at: 'water' },
    {
      on: 3,
      bots: 3,
      par: 140,
      twist: ['bombs', 'They want it back', 'Badly'],
      intro: [
        ['sea', ['*nut:shock', 'crate'], 'So the shipment kind of sank.'],
        ['sea', ['*hero:grin', 'crate'], 'Finders keepers.'],
      ],
      outro: [['sea', ['*baron:angry', 'nut:sad'], 'You lost ALL of it?']],
    },
  ),
  M(
    'No parachute',
    'sky',
    { type: 'rings', n: 6, air: 2.5 },
    {
      on: 0,
      bots: 0,
      par: 75,
      twist: ['runner', 'The exit moved', 'Of course it did'],
      intro: [['sky', ['*hero:grin', 'stand'], 'Long way down. Perfect.']],
      outro: [['sky', ['*hero:happy'], 'Nailed it.']],
    },
  ),
  M(
    'Road rage',
    'island',
    { type: 'rings', n: 8, drive: true, secs: 100 },
    {
      on: 2,
      bots: 2,
      par: 65,
      twist: ['bombs', 'Road works ahead', 'Explosive ones'],
      intro: [
        ['island', ['*baron:grin', 'buggy'], 'The getaway car is about to leave.'],
        ['island', ['*hero:grin', 'buggy'], 'Nice ride. Mine now.'],
      ],
      outro: [['island', ['hero:happy', '*bolt:shock'], 'Who gave you a licence?!']],
    },
  ),
  M(
    'Crosshairs',
    'snow',
    { type: 'splat', n: 8 },
    {
      on: 5,
      bots: 5,
      my: 'sniper',
      foe: 'sniper',
      par: 120,
      posts: true,
      twist: ['heavy', 'Nut brought his cousins', 'Big cousins'],
      intro: [
        ['snow', ['*bolt:grin', 'nut'], 'Snipers on every roof. Good luck.'],
        ['snow', ['*hero', 'stand'], 'I only need one shot each.'],
      ],
      outro: [['snow', ['*nut:shock', 'bolt:sad'], 'He does not miss.']],
    },
  ),
  M(
    'Hostile takeover',
    'volcano',
    { type: 'boss', list: ['baron1'] },
    {
      on: 0,
      bots: 3,
      par: 150,
      boss: true,
      intro: [
        ['volcano', ['*baron:angry', 'pile'], 'You smashed my statues. You sank my shipment.'],
        ['volcano', ['*hero:grin', 'baron:angry'], 'And I am just warming up.'],
      ],
      outro: [['sky', ['*baron:shock', 'balloons'], 'This is NOT a retreat!']],
    },
  ),
  M(
    'No guns allowed',
    'mall',
    { type: 'splat', n: 12 },
    {
      on: 4,
      bots: 4,
      my: 'bat',
      foe: 'bat',
      par: 140,
      twist: ['heavy', 'Here comes security', 'They skip no meals'],
      intro: [
        ['mall', ['*nut', 'sign'], 'Sign says no guns. Rules are rules.'],
        ['mall', ['*hero:grin', 'sign'], 'Good thing this is a bat.'],
      ],
      outro: [['mall', ['hero:happy', '*bolt:sad'], 'We need better signs.']],
    },
  ),
  M(
    'Last stand',
    'temple',
    { type: 'protect', secs: 120 },
    {
      on: 5,
      bots: 5,
      par: 0,
      items: true,
      twist: ['backup', 'Everyone. At. Once.', 'Hold the gold'],
      intro: [
        ['temple', ['gold', '*hero:shock'], 'The original. Worth more than this city.'],
        ['temple', ['*baron:angry', 'nut:grin', 'bolt:grin'], 'Burn it all down. Get it back.'],
      ],
      outro: [['temple', ['gold', '*hero:happy'], 'Over my dead body.']],
    },
  ),
  M(
    'Breach',
    'city',
    { type: 'walls', n: 5 },
    {
      on: 3,
      bots: 3,
      my: 'rpg',
      par: 110,
      twist: ['bombs', 'Now he shoots back', 'Rude'],
      intro: [
        ['city', ['*baron:grin', 'wall'], 'My plans are behind solid brick. Untouchable.'],
        ['city', ['*hero:grin', 'wall'], 'I brought a rocket launcher.'],
      ],
      outro: [['city', ['*hero:shock', 'map'], 'He has a moon base. Of course he does.']],
    },
  ),
  M(
    'Zero gravity',
    'space',
    { type: 'survive', secs: 100 },
    {
      on: 5,
      bots: 5,
      par: 0,
      low: 0.45,
      twist: ['moon', 'Gravity is optional', 'So are safety rules'],
      intro: [
        ['moon', ['*baron:grin', 'pile'], 'Welcome to my moon. Nobody leaves.'],
        ['moon', ['*hero:happy', 'stand'], 'Nice place. I will wreck it.'],
      ],
      outro: [['moon', ['*baron:shock', 'hero:grin'], 'Get me to the ship. NOW.']],
    },
  ),
  M(
    'Long live the king',
    'ship',
    { type: 'boss', list: ['baron2'] },
    {
      on: 0,
      bots: 3,
      par: 220,
      boss: true,
      intro: [
        ['ship', ['pile', '*baron:angry'], 'You again. I saved my worst for last.'],
        ['ship', ['*nut:grin', 'bolt:grin'], 'Ten bucks on the little guy.'],
        ['ship', ['*hero:angry', 'baron:angry'], 'Time to drop the crown.'],
      ],
      outro: [
        ['ship', ['*baron:sad', 'hero'], 'Fine. You win. Take it.'],
        ['ship', ['*hero:happy', 'baron:sad', 'banana'], 'Keep one. You earned the beating.'],
        ['sea', ['nut:happy', '*baron:happy', 'hero:happy', 'bolt:happy'], 'Drinks are on the Silverback!'],
      ],
    },
  ),
];
// what the card and the HUD say
export const WHAT = {
  splat: (m) => `Kill ${m.goal.n}`,
  collect: (m) => `Grab ${m.goal.n} ${m.goal.at == 'water' ? 'crates' : 'bananas'}`,
  statues: (m) => `Smash ${m.goal.n} statues`,
  walls: (m) => `Break ${m.goal.n} marked walls`,
  rings: (m) => {
    if (m.goal.drive) {
      return 'Drive the hoops';
    }
    return m.goal.top ? 'Reach the top' : 'Fly the rings';
  },
  protect: () => 'Guard the gold',
  survive: () => 'Stay alive',
  boss: () => 'Pop the batteries',
};
// the second star: quick, or where the clock is fixed, something else
export const SECOND = { protect: 'Gold half safe', survive: 'Die once at most' };
