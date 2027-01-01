// What kinds of zombie there are. Read by the rules, the drawing and the HUD.
// r, h: body size before scale, like a player. speed: metres a second. dmg: one hit. reach: metres past its body.
// swing: seconds an attack takes. push: how much of a knock it feels. from: first wave. weight: how often.
export const KINDS = {
  walker: { n: 'Walker', hp: 100, speed: 3, scale: 1, r: .62, h: 2.9, dmg: 13, reach: 1.2, swing: .9, push: .55, from: 1, weight: 6 },
  runner: { n: 'Runner', hp: 55, speed: 7.4, scale: .9, r: .52, h: 2.9, dmg: 9, reach: 1.2, swing: .7, push: .7, from: 2, weight: 3 },
  brute: { n: 'Brute', hp: 700, speed: 2.4, scale: 1.4, r: .75, h: 2.9, dmg: 30, reach: 1.6, swing: 1.4, push: .12, from: 6, weight: .6 },
  spitter: { n: 'Spitter', hp: 80, speed: 2.9, scale: .95, r: .62, h: 2.9, dmg: 14, reach: 1.2, swing: 1, push: .55, from: 3, weight: 1.5 },
  popper: { n: 'Popper', hp: 70, speed: 4.8, scale: .95, r: .78, h: 2.6, dmg: 34, reach: 1.2, swing: .65, push: .6, from: 4, weight: 1.3 },
  chief: { n: 'Chief', hp: 2200, speed: 3.2, scale: 1.85, r: .75, h: 2.9, dmg: 34, reach: 2, swing: 1.4, push: .04, boss: true, weak: 'back', from: 5, weight: 0 },
  // area: only once that part of the map is open
  porter: { n: 'Porter', hp: 130, speed: 2.8, scale: 1.02, r: .62, h: 2.9, dmg: 16, reach: 1.3, swing: 1.1, push: .45, from: 3, weight: 2, area: 1 },
  sleeper: { n: 'Sleeper', hp: 75, speed: 8, scale: .95, r: .56, h: 2.9, dmg: 12, reach: 1.2, swing: .7, push: .65, from: 3, weight: 1.5, area: 1 },
  tin: { n: 'Ironhead', hp: 420, speed: 2.3, scale: 1.12, r: .68, h: 2.9, dmg: 20, reach: 1.3, swing: 1.2, push: .2, from: 6, weight: 1.2, area: 2 },
  magnet: { n: 'Magnet', hp: 200, speed: 2.7, scale: 1.05, r: .64, h: 2.9, dmg: 14, reach: 1.2, swing: 1, push: .25, from: 6, weight: 1, area: 2 },
  digger: { n: 'Digger', hp: 120, speed: 3.4, scale: .95, r: .62, h: 2.9, dmg: 17, reach: 1.3, swing: .8, push: .5, from: 9, weight: 1.5, area: 3 },
  ghost: { n: 'Ghost', hp: 80, speed: 3.3, scale: 1, r: .6, h: 2.9, dmg: 12, reach: 1.2, swing: .9, push: .7, from: 9, weight: 1.3, area: 3 },
  sparky: { n: 'Sparky', hp: 160, speed: 4, scale: 1, r: .62, h: 2.9, dmg: 18, reach: 1.3, swing: .8, push: .45, from: 12, weight: 1.4, area: 4 },
  glow: { n: 'Glow', hp: 260, speed: 2.6, scale: 1.1, r: .68, h: 2.9, dmg: 18, reach: 1.3, swing: 1.1, push: .3, from: 12, weight: 1.2, area: 4 },
  // the later bosses. Never picked by chance (js/zombies/bosses.js)
  mole: { n: 'The Excavator', hp: 3000, speed: 3.4, scale: 1.7, r: .75, h: 2.9, dmg: 30, reach: 2, swing: 1.3, push: .04, boss: true, weak: 'head', from: 999, weight: 0 },
  bride: { n: 'The Bride', hp: 3600, speed: 2.8, scale: 1.75, r: .7, h: 2.9, dmg: 28, reach: 2, swing: 1.2, push: .05, boss: true, weak: 'head', from: 999, weight: 0 },
  baby: { n: 'The Abomination', hp: 6000, speed: 2.4, scale: 2.5, r: .75, h: 2.9, dmg: 40, reach: 2.2, swing: 1.6, push: .02, boss: true, weak: 'back', from: 999, weight: 0 },
  mirror: { n: 'The Mirror', hp: 5000, speed: 3.6, scale: 1.8, r: .7, h: 2.9, dmg: 30, reach: 2, swing: 1.1, push: .04, boss: true, weak: 'back', from: 999, weight: 0 },
};
// the place in this list is what goes over the network
export const IDS = Object.keys(KINDS);
export const ACTS = ['walk', 'run', 'climb', 'swing', 'rise', 'hurt', 'dead'];
