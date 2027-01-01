// The fifteen missions. goal: see goals.js. bots: monkes in the match, on: how many are out at once.
// my: my weapon, null is what I carry. foe: theirs. par: seconds for the second star.
// A panel: [scene, who, line]. who: 'name:mood', left to right. The line belongs to the one with a * in front
const M = (name, map, goal, o = {}) => ({ name, map, goal, bots: 4, on: 4, my: null, foe: null, par: 180, intro: [], outro: [], ...o });

export const MISSIONS = [
  M('Banana alarm', 'city', { type: 'splat', n: 10 }, {
    on: 3, bots: 3, par: 110,
    intro: [
      ['lair', ['pile', '*baron:grin'], 'Every golden banana. MINE.'],
      ['city', ['*hero:shock', 'stand'], 'My lunch!'],
      ['lair', ['*baron:grin', 'nut', 'bolt'], 'Boys! Keep the little one busy.'],
    ],
    outro: [['city', ['hero:happy', '*nut:shock'], 'He splats really hard, boss.']],
  }),
  M('Follow the peels', 'temple', { type: 'collect', n: 10, at: 'spread' }, {
    on: 2, bots: 2, par: 130,
    intro: [['temple', ['banana', '*hero'], 'He drops them. He has big hands.']],
    outro: [['temple', ['*hero:happy', 'banana'], 'Found his trail!']],
  }),
  M('So vain', 'city', { type: 'statues', n: 5 }, {
    on: 3, bots: 3, par: 140,
    intro: [
      ['city', ['statue', '*baron:grin'], 'Five statues. Of me. In gold.'],
      ['city', ['*hero:angry', 'statue'], 'Not for long.'],
    ],
    outro: [['lair', ['*baron:angry', 'bolt:shock'], 'MY NOSE! ALL FIVE NOSES!']],
  }),
  M('Top of the world', 'temple', { type: 'rings', n: 3, top: true }, {
    on: 2, bots: 2, par: 90,
    intro: [
      ['temple', ['*bolt:grin', 'nut'], 'He cannot climb all the way up here.'],
      ['temple', ['*hero:grin', 'stand'], 'Jetpack.'],
    ],
    outro: [['sky', ['*nut:shock', 'hero:happy'], 'He can!']],
  }),
  M('Nut and Bolt', 'city', { type: 'boss', list: ['nut', 'bolt'] }, {
    on: 0, bots: 0, par: 120, boss: true,
    intro: [
      ['city', ['*nut:angry', 'bolt:angry'], 'We are big now.'],
      ['city', ['nut', '*bolt:grin'], 'I am bigger.'],
      ['city', ['*hero', 'nut:angry', 'bolt:angry'], 'You are both very tall.'],
    ],
    outro: [['city', ['hero:happy', '*nut:sad', 'bolt:sad'], 'Can we still be friends?']],
  }),
  M('Splashdown', 'sea', { type: 'collect', n: 8, at: 'water' }, {
    on: 3, bots: 3, par: 140,
    intro: [['sea', ['*nut:shock', 'crate'], 'I dropped the banana boxes.'], ['sea', ['*hero:grin', 'crate'], 'Finders keepers.']],
    outro: [['sea', ['*baron:angry', 'nut:sad'], 'You dropped ALL of them?']],
  }),
  M('Fling time', 'sky', { type: 'rings', n: 6, air: 2.5 }, {
    on: 0, bots: 0, par: 75,
    intro: [['sky', ['*hero:grin', 'stand'], 'Long way. Good arm.']],
    outro: [['sky', ['*hero:happy'], 'Wheee.']],
  }),
  M('Road rage', 'island', { type: 'rings', n: 8, drive: true, secs: 100 }, {
    on: 2, bots: 2, par: 65,
    intro: [
      ['island', ['*baron:grin', 'buggy'], 'The banana truck leaves in a minute.'],
      ['island', ['*hero:grin', 'buggy'], 'Nice buggy. Mine now.'],
    ],
    outro: [['island', ['hero:happy', '*bolt:shock'], 'You drive like my gran!']],
  }),
  M('Lookouts', 'snow', { type: 'splat', n: 8 }, {
    on: 5, bots: 5, my: 'sniper', foe: 'sniper', par: 120, posts: true,
    intro: [['snow', ['*bolt:grin', 'nut'], 'Lookouts! Nobody can reach them.'], ['snow', ['*hero', 'stand'], 'I only have to see them.']],
    outro: [['snow', ['*nut:shock', 'bolt:sad'], 'He saw us.']],
  }),
  M('Bruise', 'volcano', { type: 'boss', list: ['baron1'] }, {
    on: 0, bots: 3, par: 150, boss: true,
    intro: [
      ['volcano', ['*baron:angry', 'pile'], 'Do you know how long I posed for those statues?'],
      ['volcano', ['*hero:grin', 'baron:angry'], 'Too long.'],
    ],
    outro: [['sky', ['*baron:shock', 'balloons'], 'This is not running away! It is floating!']],
  }),
  M('No guns allowed', 'mall', { type: 'splat', n: 12 }, {
    on: 4, bots: 4, my: 'bat', foe: 'bat', par: 140,
    intro: [['mall', ['*nut', 'sign'], 'Sign says no guns. We obey signs.'], ['mall', ['*hero:grin', 'sign'], 'Bat is not a gun.']],
    outro: [['mall', ['hero:happy', '*bolt:sad'], 'We should make more signs.']],
  }),
  M('Guard the gold', 'temple', { type: 'protect', secs: 120 }, {
    on: 5, bots: 5, par: 0, items: true,
    intro: [['temple', ['gold', '*hero:shock'], 'The first golden banana!'], ['temple', ['*baron:angry', 'nut:grin', 'bolt:grin'], 'Take it BACK.']],
    outro: [['temple', ['gold', '*hero:happy'], 'One saved. Many to go.']],
  }),
  M('Knock knock', 'city', { type: 'walls', n: 5 }, {
    on: 3, bots: 3, my: 'rpg', par: 110,
    intro: [['city', ['*baron:grin', 'wall'], 'My map is hidden in a wall. A secret one.'], ['city', ['*hero:grin', 'wall'], 'Knock knock.']],
    outro: [['city', ['*hero:shock', 'map'], 'He is going to the moon?']],
  }),
  M('Moon bananas', 'space', { type: 'survive', secs: 100 }, {
    on: 5, bots: 5, par: 0, low: .45,
    intro: [['moon', ['*baron:grin', 'pile'], 'No thief can reach me in space.'], ['moon', ['*hero:happy', 'stand'], 'So floaty.']],
    outro: [['moon', ['*baron:shock', 'hero:grin'], 'TO THE BIG BOAT!']],
  }),
  M('The Baron', 'ship', { type: 'boss', list: ['baron2'] }, {
    on: 0, bots: 3, par: 220, boss: true,
    intro: [
      ['ship', ['pile', '*baron:angry'], 'You again! I am at my BIGGEST.'],
      ['ship', ['*nut:grin', 'bolt:grin'], 'We brought snacks. To watch.'],
      ['ship', ['*hero:angry', 'baron:angry'], 'Give. Them. Back.'],
    ],
    outro: [
      ['ship', ['*baron:sad', 'hero'], 'I just wanted to be shiny.'],
      ['ship', ['*hero:happy', 'baron:sad', 'banana'], 'Have one. Sharing is shiny.'],
      ['sea', ['nut:happy', '*baron:happy', 'hero:happy', 'bolt:happy'], 'Lunch!'],
    ],
  }),
];
// what the card and the HUD say
export const WHAT = {
  splat: m => `Splat ${m.goal.n}`, collect: m => `Grab ${m.goal.n}`, statues: m => `Smash ${m.goal.n} statues`, walls: m => `Break ${m.goal.n} walls`,
  rings: m => (m.goal.drive ? 'Win the race' : m.goal.top ? 'Reach the top' : 'Fly the rings'), protect: () => 'Guard the banana', survive: () => 'Stay alive', boss: () => 'Boss fight',
};
// the second star: quick, or where the clock is fixed, something else
export const SECOND = { protect: 'Banana half full', survive: 'One splat at most' };
