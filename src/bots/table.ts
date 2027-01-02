// Plain data: the cast of bot names with their characters, the four numbers of difficulty (easy, medium, hard), and what
// bots must know about weapons (arc, long, homing, not too close).
// A new weapon: if it flies in an arc, homes or must not be used close up, say so in the pack (MORE[k].bot) or here.
import { WEAPONS, G } from '../core.ts';
import { MORE } from '../guns/index.ts';

// Names come from the same two word lists the net module uses, so they read the same on every screen.
// brave: fights on when hurt. zip: hops, slides and flings. greed: bananas and crates. drives: loves a car. taunt: shows off.
/** Name, brave, zip, greed, drives, taunts. The names come from the same word lists as online names. */
export const CAST = [
  ['Big Banana', 0.9, 0.3, 0.5, 0.5, 0.6],
  ['Tiny Chimp', 0.8, 0.9, 0.4, 0.2, 0.5],
  ['Mad Mango', 1, 0.6, 0.2, 0.6, 0.4],
  ['Lazy Peel', 0.4, 0.2, 0.7, 0.9, 0.8],
  ['Loud Monke', 0.8, 0.4, 0.4, 0.5, 1],
  ['Sir Coconut', 0.6, 0.5, 0.9, 0.3, 0.7],
  ['Turbo Chimp', 0.6, 1, 0.5, 0.9, 0.4],
  ['Sneaky Bongo', 0.3, 0.8, 0.8, 0.2, 0.3],
  ['Funky Monke', 0.6, 0.7, 0.5, 0.3, 1],
  ['Grumpy Knuckles', 1, 0.4, 0.3, 0.4, 0.2],
  ['Sir Bongo', 0.5, 0.6, 0.6, 0.6, 0.8],
  ['Turbo Peel', 0.5, 1, 0.7, 0.4, 0.5],
  ['Mad Coconut', 1, 0.8, 0.2, 0.7, 0.5],
  ['Sneaky Mango', 0.3, 0.9, 1, 0.1, 0.4],
  ['Loud Bongo', 0.9, 0.5, 0.3, 0.5, 1],
  ['Grumpy Chimp', 0.9, 0.3, 0.5, 0.3, 0.2],
];

// gravity and upward kick of things that fly in an arc, so bots can aim over the distance
export const ARC = {
  toaster: [17, 2.2],
  freeze: [10, 1.4],
  disco: [20, 4],
  jam: [22, 5],
  nuke: [9, 3.5],
  blackhole: [13, 3],
};

export const MAIN = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].power && !MORE[k]);

export const LONG = ['minigun', 'rpg', 'freeze', 'toaster', 'sniper'];

export const HOMING = ['bees', 'jam']; // these find their target alone, so bots carry and use them less

// what the packs say: arc as above, long and homing as in the lists, min = not closer than this, feet = aim at the floor
export const TIP = { rpg: { min: 4, feet: 1 }, nuke: { min: 13 } };

for (const k in MORE) {
  const q = (TIP[k] = MORE[k].bot);
  if (q.arc) {
    ARC[k] = q.arc;
  }
  if (q.homing) {
    HOMING.push(k);
  }
}

export const SEATS = 8;

export const THINK = 0.1;

export const PI = Math.PI;

// How good the bots are, picked by the player. Medium changes nothing, the others bend what a bot does anyway.
// skill, lift: on top of the skill that follows the player. react, aim (error), settle, turn, lead, burst, rest, memory, dodge,
// jet, ups (way it goes for power ups), pick (of weapons), wait (for the power weapon) are factors. head: chance to aim there.
// pause: stops a second, per second. lifts: how far it goes to lift a friend. mercy: lets a person with less health than this off. Rest is Horror, see horror/bots.js
/** The three difficulties. Most numbers are factors on what a bot does anyway. */
export const LEVEL = {
  easy: {
    skill: 0.35,
    lift: 0,
    react: 2.4,
    aim: 1.3,
    settle: 0.5,
    turn: 0.55,
    lead: 0.3,
    head: 0,
    burst: 0.7,
    rest: 1.7,
    memory: 0.4,
    dodge: 0.35,
    jet: 0,
    ups: 0.45,
    pick: 0.35,
    wait: 1.5,
    power: false,
    cover: false,
    mercy: 35,
    pause: 0.22,
    see: 0.65,
    lunge: 0.3,
    hides: 0.4,
    pace: 0.9,
    bolt: 2.6,
    sneak: false,
    lifts: 16,
  },
  medium: {
    skill: 1,
    lift: 0,
    react: 1,
    aim: 1,
    settle: 1,
    turn: 1,
    lead: 1,
    head: 0,
    burst: 1,
    rest: 1,
    memory: 1,
    dodge: 1,
    jet: 1,
    ups: 1,
    pick: 1,
    wait: 1,
    power: true,
    cover: false,
    mercy: 0,
    pause: 0,
    see: 1,
    lunge: 1,
    hides: 1,
    pace: 1,
    bolt: 1,
    sneak: true,
    lifts: 30,
  },
  hard: {
    skill: 0.45,
    lift: 0.55,
    react: 0.75,
    aim: 0.6,
    settle: 1.6,
    turn: 1.2,
    lead: 1.2,
    head: 0.3,
    burst: 1.4,
    rest: 0.6,
    memory: 2,
    dodge: 1.8,
    jet: 2,
    ups: 1.6,
    pick: 1.5,
    wait: 0.4,
    power: true,
    cover: true,
    mercy: 0,
    pause: 0,
    see: 1.3,
    lunge: 2.2,
    hides: 2,
    pace: 1,
    bolt: 1,
    sneak: true,
    lifts: 90,
  },
};

/** The difficulty in force: the host picked it online, else my setting. */
export const level = () => LEVEL[G.net?.level || G.save.data.set.bots] || LEVEL.medium;
