// What kinds of zombie there are. Read by the rules, the drawing and the HUD.
// r, h: body size before scale, like a player. speed: metres a second. dmg: one hit. reach: metres past its body.
// swing: seconds an attack takes. push: how much of a knock it feels. from: first wave. weight: how often.
// home: the areas it belongs to (part of their names, lower case); without it, it comes anywhere.
// like: the kind it is drawn as while it has no model of its own. hint: said once, when it first comes.
// balls [height, radius, side] and top: where it can be shot, if not as a monke (weapons/util.js). aim: where bots aim.
// sh: what the thing that can be shot off takes. turn: how fast it turns. most: how many at once. costs: places in a wave.
export const KINDS = {
  walker: { n: 'Walker', hp: 100, speed: 3, scale: 1, r: .62, h: 2.9, dmg: 13, reach: 1.2, swing: .9, push: .55, from: 1, weight: 6 },
  runner: { n: 'Runner', hp: 55, speed: 7.4, scale: .9, r: .52, h: 2.9, dmg: 9, reach: 1.2, swing: .7, push: .7, from: 1, weight: 2 },
  brute: { n: 'Brute', hp: 700, speed: 2.4, scale: 1.4, r: .75, h: 2.9, dmg: 30, reach: 1.6, swing: 1.4, push: .12, from: 6, weight: .6 },
  spitter: { n: 'Spitter', hp: 80, speed: 2.9, scale: .95, r: .62, h: 2.9, dmg: 14, reach: 1.2, swing: 1, push: .55, from: 3, weight: 1.5 },
  popper: { n: 'Popper', hp: 70, speed: 4.8, scale: .95, r: .78, h: 2.6, dmg: 34, reach: 1.2, swing: .65, push: .6, from: 2, weight: 1.3 },
  chief: { n: 'Chief', hp: 2200, speed: 3.2, scale: 1.85, r: .75, h: 2.9, dmg: 34, reach: 2, swing: 1.4, push: .04, boss: true, weak: 'back', from: 5, weight: 0 },
  // at home in an area: only once it is open
  porter: { n: 'Porter', hp: 130, speed: 2.8, scale: 1.02, r: .62, h: 2.9, dmg: 16, reach: 1.3, swing: 1.1, push: .45, from: 3, weight: 2, home: ['motel', 'ticket hall'] },
  sleeper: { n: 'Sleeper', hp: 75, speed: 8, scale: .95, r: .56, h: 2.9, dmg: 12, reach: 1.2, swing: .7, push: .65, from: 3, weight: 1.5, home: ['motel', 'ticket hall'] },
  tin: { n: 'Ironhead', hp: 420, speed: 2.3, scale: 1.12, r: .68, h: 2.9, dmg: 20, reach: 1.3, swing: 1.2, push: .2, from: 6, weight: 1.2, home: ['junkyard', 'platforms', 'bunker'] },
  magnet: { n: 'Magnet', hp: 200, speed: 2.7, scale: 1.05, r: .64, h: 2.9, dmg: 14, reach: 1.2, swing: 1, push: .25, from: 6, weight: 1, home: ['junkyard', 'platforms'] },
  digger: { n: 'Digger', hp: 120, speed: 3.4, scale: .95, r: .62, h: 2.9, dmg: 17, reach: 1.3, swing: .8, push: .5, from: 9, weight: 1.5, home: ['graveyard', 'tunnels'] },
  ghost: { n: 'Ghost', hp: 80, speed: 3.3, scale: 1, r: .6, h: 2.9, dmg: 12, reach: 1.2, swing: .9, push: .7, from: 9, weight: 1.3, home: ['graveyard', 'tunnels'] },
  sparky: { n: 'Sparky', hp: 160, speed: 4, scale: 1, r: .62, h: 2.9, dmg: 18, reach: 1.3, swing: .8, push: .45, from: 12, weight: 1.4, home: ['power plant', 'depot'] },
  glow: { n: 'Glow', hp: 260, speed: 2.6, scale: 1.1, r: .68, h: 2.9, dmg: 18, reach: 1.3, swing: 1.1, push: .3, from: 12, weight: 1.2, home: ['power plant', 'depot'] },
  // the later bosses. Never picked by chance (js/zombies/bosses.js)
  mole: { n: 'The Excavator', hp: 3000, speed: 3.4, scale: 1.7, r: .75, h: 2.9, dmg: 30, reach: 2, swing: 1.3, push: .04, boss: true, weak: 'head', from: 999, weight: 0 },
  bride: { n: 'The Bride', hp: 3600, speed: 2.8, scale: 1.75, r: .7, h: 2.9, dmg: 28, reach: 2, swing: 1.2, push: .05, boss: true, weak: 'head', from: 999, weight: 0 },
  baby: { n: 'The Abomination', hp: 6000, speed: 2.4, scale: 2.5, r: .75, h: 2.9, dmg: 40, reach: 2.2, swing: 1.6, push: .02, boss: true, weak: 'back', from: 999, weight: 0 },
  mirror: { n: 'The Mirror', hp: 5000, speed: 3.6, scale: 1.8, r: .7, h: 2.9, dmg: 30, reach: 2, swing: 1.1, push: .04, boss: true, weak: 'back', from: 999, weight: 0 },
  // anywhere, by wave
  crawler: { n: 'Ankle Biter', hp: 60, speed: 6.4, scale: .8, r: .5, h: 1.3, dmg: 9, reach: 1.1, swing: .7, push: .6, from: 4, weight: 2, like: 'runner', hint: 'Aim low', balls: [[.5, .55], [.35, .55]], top: .95, aim: .5 },
  screamer: { n: 'Big Mouth', hp: 150, speed: 3, scale: 1, r: .62, h: 2.9, dmg: 10, reach: 1.2, swing: 1, push: .45, from: 7, weight: 1, most: 2, like: 'spitter', hint: 'Shut him up' },
  shield: { n: 'Bouncer', hp: 160, speed: 2.8, scale: 1.1, r: .68, h: 2.9, dmg: 17, reach: 1.3, swing: 1.1, push: .25, from: 8, weight: 1.4, most: 4, like: 'tin', hint: 'Flank the shield', sh: 240, turn: .24 },
  bomber: { n: 'Short Fuse', hp: 100, speed: 3, scale: 1, r: .62, h: 2.9, dmg: 12, reach: 1.2, swing: .9, push: .5, from: 9, weight: 1.2, most: 4, like: 'porter', hint: 'He blows up' },
  torch: { n: 'Hothead', hp: 120, speed: 3.8, scale: 1, r: .62, h: 2.9, dmg: 14, reach: 1.2, swing: .9, push: .5, from: 12, weight: 1.3, most: 4, like: 'sparky', hint: 'Soak the fire' },
  rattler: { n: 'Bag of Bones', hp: 90, speed: 3.5, scale: 1, r: .6, h: 2.9, dmg: 13, reach: 1.2, swing: .8, push: .6, from: 13, weight: 1.6, like: 'walker', hint: 'Shoot the skull' },
  jumper: { n: 'Roof Rat', hp: 90, speed: 4.2, scale: .95, r: .56, h: 2.9, dmg: 16, reach: 1.2, swing: .7, push: .65, from: 5, weight: 1.3, most: 4, like: 'runner', hint: 'Watch the leap' },
  splitter: { n: 'Triple Threat', hp: 220, speed: 2.8, scale: 1.15, r: .75, h: 2.9, dmg: 18, reach: 1.3, swing: 1.1, push: .35, from: 11, weight: 1, most: 3, costs: 2, like: 'popper', hint: 'Blow it whole' },
  mite: { n: 'Mini Me', hp: 28, speed: 6.6, scale: .55, r: .55, h: 2.9, dmg: 6, reach: 1, swing: .6, push: .9, from: 999, weight: 0, like: 'runner' },
  // playground
  seesaw: { n: 'Seesaw Squad', hp: 380, speed: 2.6, scale: 1.3, r: .72, h: 2.9, dmg: 20, reach: 2.8, swing: 1.4, push: .15, from: 2, weight: 1.6, most: 2, costs: 3, home: ['playground'], like: 'brute', hint: 'Shoot the riders', sh: 150, balls: [[3.05, .52, -1.28], [2.5, .45, -1.28], [3.05, .52, 1.28], [2.5, .45, 1.28], [1.55, .68], [1.05, .68], [.5, .55]] },
  rider: { n: 'Bat Brat', hp: 40, speed: 6.8, scale: .6, r: .55, h: 2.9, dmg: 7, reach: 1.4, swing: .6, push: .9, from: 999, weight: 0, home: ['playground'], like: 'runner' },
  // circus
  clown: { n: 'Pie Clown', hp: 110, speed: 3.1, scale: 1, r: .62, h: 2.9, dmg: 12, reach: 1.2, swing: .9, push: .5, from: 2, weight: 2, home: ['circus'], like: 'walker', hint: 'Dodge the pie' },
  clowncar: { n: 'Clown Car', hp: 480, speed: 6, scale: 1, r: .75, h: 2.4, dmg: 22, reach: 1.6, swing: 1, push: .1, from: 2, weight: 1, most: 1, costs: 4, home: ['circus'], like: 'brute', hint: 'Wreck the car', balls: [[1.6, 1], [.8, 1.15]], top: 1.9, aim: 1 },
  strongman: { n: 'Strongman', hp: 620, speed: 2.5, scale: 1.45, r: .75, h: 2.9, dmg: 28, reach: 1.6, swing: 1.3, push: .12, from: 2, weight: .8, most: 2, home: ['circus'], like: 'brute', hint: 'Duck the throw' },
  stilts: { n: 'Stilt Walker', hp: 130, speed: 3.4, scale: 1, r: .62, h: 2.9, dmg: 14, reach: 1.6, swing: 1, push: .4, from: 2, weight: 1.4, most: 4, home: ['circus'], like: 'porter', hint: 'Shoot the stilts', sh: 90, balls: [[3.05, .66], [2.55, .68], [2, .55], [1.1, .36], [.45, .36]], top: 3.8, aim: .8 },
  // amusement park
  mascot: { n: 'Big Head', hp: 200, speed: 2.8, scale: 1.15, r: .68, h: 2.9, dmg: 17, reach: 1.3, swing: 1.1, push: .3, from: 2, weight: 1.5, most: 4, home: ['amusement park', 'fairground', 'theme park'], like: 'popper', hint: 'Pop the head', sh: 340, balls: [[1.55, .66], [1.05, .68], [.5, .55]], top: 2.55, headR: .95 },
  skater: { n: 'Grinder', hp: 95, speed: 9.5, scale: .95, r: .56, h: 2.9, dmg: 13, reach: 1.1, swing: .7, push: .7, from: 2, weight: 1.6, most: 4, home: ['amusement park', 'fairground', 'theme park'], like: 'runner', hint: 'Shoot his legs' },
  // hospital
  nurse: { n: 'Night Nurse', hp: 120, speed: 3.6, scale: 1, r: .62, h: 2.9, dmg: 10, reach: 1.2, swing: .9, push: .5, from: 2, weight: 1.2, most: 2, home: ['hospital', 'baths'], like: 'spitter', hint: 'Nurse goes first', shy: 7 },
  surgeon: { n: 'Doctor Saw', hp: 230, speed: 3, scale: 1.1, r: .66, h: 2.9, dmg: 24, reach: 1.4, swing: .8, push: .3, from: 2, weight: 1.1, most: 3, home: ['hospital'], like: 'glow', hint: 'Break the pull' },
  patient: { n: 'Gas Guzzler', hp: 190, speed: 2.4, scale: 1, r: .65, h: 2.9, dmg: 14, reach: 1.2, swing: 1.1, push: .35, from: 2, weight: 1.6, most: 4, home: ['hospital', 'baths'], like: 'sleeper', hint: 'Shoot drip stand', balls: [[1.55, .66], [1.05, .68], [.5, .55], [1.5, .34, -.9]] },
  // power plant and tunnels
  miner: { n: 'Driller', hp: 280, speed: 2.9, scale: 1.15, r: .68, h: 2.9, dmg: 24, reach: 1.5, swing: .8, push: .2, from: 3, weight: 1.2, most: 3, home: ['power plant', 'tunnels', 'depot', 'bunker'], like: 'digger', hint: 'Walls won\'t help' },
  // mall
  mannequin: { n: 'Dummy', hp: 140, speed: 9, scale: 1, r: .6, h: 2.9, dmg: 16, reach: 1.3, swing: .8, push: .3, from: 2, weight: 1.5, most: 4, home: ['mall'], like: 'walker', hint: 'Keep looking' },
  guard: { n: 'Mall Cop', hp: 240, speed: 2.9, scale: 1.1, r: .68, h: 2.9, dmg: 14, reach: 1.3, swing: 1, push: .3, from: 2, weight: 1.2, most: 2, home: ['mall', 'ticket hall'], like: 'porter', hint: 'Duck the tazer' },
  // sewer and baths
  sewage: { n: 'Sludge', hp: 180, speed: 3.3, scale: 1.05, r: .66, h: 2.9, dmg: 15, reach: 1.3, swing: 1, push: .35, from: 2, weight: 1.5, most: 5, home: ['sewer', 'baths'], like: 'glow', hint: 'Mind the slime' },
  // bosses of the areas
  ringmaster: { n: 'The Ringmaster', hp: 3600, speed: 3.2, scale: 1.5, r: .75, h: 2.9, dmg: 30, reach: 2.2, swing: 1.1, push: .04, boss: true, weak: 'head', from: 999, weight: 0, home: ['circus'], like: 'chief' },
  doctor: { n: 'Head Doctor', hp: 4200, speed: 2.9, scale: 1.55, r: .75, h: 2.9, dmg: 30, reach: 2.2, swing: 1.2, push: .03, boss: true, weak: 'back', from: 999, weight: 0, home: ['hospital'], like: 'chief' },
  bigfoam: { n: 'Big Foam', hp: 5400, speed: 2.6, scale: 1.55, r: .75, h: 2.9, dmg: 32, reach: 2.2, swing: 1.2, push: .03, boss: true, weak: 'head', from: 999, weight: 0, home: ['amusement park', 'fairground', 'theme park'], like: 'brute' },
};
// the place in this list is what goes over the network
export const IDS = Object.keys(KINDS);
export const ACTS = ['walk', 'run', 'climb', 'swing', 'rise', 'hurt', 'dead'];
