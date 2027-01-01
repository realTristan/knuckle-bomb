// What kinds of zombie there are. Read by the rules, the drawing and the HUD.
// r, h: body size before scale, like a player. speed: metres a second. dmg: one hit. reach: metres past its body.
// swing: seconds an attack takes. push: how much of a knock it feels. from: first wave. weight: how often.
export const KINDS = {
  walker: { n: 'Walker', hp: 100, speed: 3, scale: 1, r: .62, h: 2.9, dmg: 13, reach: 1.2, swing: .9, push: .55, from: 1, weight: 6 },
  runner: { n: 'Runner', hp: 55, speed: 7.4, scale: .9, r: .52, h: 2.9, dmg: 9, reach: 1.2, swing: .7, push: .7, from: 2, weight: 3 },
  brute: { n: 'Brute', hp: 700, speed: 2.4, scale: 1.4, r: .75, h: 2.9, dmg: 30, reach: 1.6, swing: 1.4, push: .12, from: 6, weight: .6 },
  spitter: { n: 'Spitter', hp: 80, speed: 2.9, scale: .95, r: .62, h: 2.9, dmg: 14, reach: 1.2, swing: 1, push: .55, from: 3, weight: 1.5 },
  popper: { n: 'Popper', hp: 70, speed: 4.8, scale: .95, r: .78, h: 2.6, dmg: 34, reach: 1.2, swing: .65, push: .6, from: 4, weight: 1.3 },
  chief: { n: 'Chief', hp: 2200, speed: 3.2, scale: 1.85, r: .75, h: 2.9, dmg: 34, reach: 2, swing: 1.4, push: .04, boss: true, from: 5, weight: 0 },
};
// the place in this list is what goes over the network
export const IDS = Object.keys(KINDS);
export const ACTS = ['walk', 'run', 'climb', 'swing', 'rise', 'hurt', 'dead'];
