// Read by the audio like the weapon packs: gun_* is the shot of a mounted gun, ride_* the engine of a vehicle.
// Vehicles decide when to play them (vehicles.ts). Only sound, nothing here is synced or changes the game.
import CORE from './core.ts';
// What buggy, tank, helicopter and boat sound like. Same building blocks as the weapons, see README.md.
// ride_*: the engine, asked for about nine times a second with the speed as pitch. Mine is one motor that never stops, others give a beat each.
// A wave at .25 of the pitch is too low for a note: one hears each stroke of the engine
const engine = (o, more?) => (t) => {
  t.whirr({ hold: 0.2, down: 0.5, up: 0.05, ...o });
  more?.(t);
};
const GUN = { cd: 0.062, sound: CORE.minigun.sound, limits: { lim: [0.045, 5], loud: 0.9, reach: 24, prio: 1.6 } };
const ROCKET = { cd: 0.9, sound: CORE.rpg.sound, limits: { lim: [0.2, 3], loud: 0.8, reach: 26, prio: 2 } };
export default {
  // every mounted gun is the minigun that one carries, every rocket the one of the rocket launcher
  gun_chopper: GUN,
  gun_buggy: GUN,
  gun_boat: GUN,
  gun_rocket: ROCKET,
  // the same tube, a good deal bigger (src/vehicles.ts plays it lower)
  gun_tank: { ...ROCKET, cd: 1.25, limits: { lim: [0.3, 3], loud: 1.2, reach: 34, prio: 3 } },
  // whop whop whop, on a beat of its own, and a turbine on top
  ride_chopper: {
    sound({ take, whirr, beat }) {
      const dl = beat(0.1);
      take(
        'ride_chopper',
        0.14,
        (p) => {
          p.air(420, 0.11, 1, { at: 0.25, q: 0.8 });
          p.drop(54, 1.1, 0.085, { dirt: 5, from: 1.5 });
          p.struck('skin', 120, 0.8, { d: 0.2 });
        },
        1,
        { dl },
      );
      whirr({
        f: 640,
        v: 0.045,
        parts: [
          ['triangle', 1, 1],
          ['sawtooth', 1.49, 0.3],
          ['noise', 1.5, 0.6, 2],
        ],
        lp: 2600,
        hold: 0.22,
        down: 1.2,
        up: 0.3,
      });
    },
    limits: { lim: [0.06, 4], loud: 0.5, reach: 22, prio: 0.8 },
  },
  // four fat cylinders without a silencer
  ride_buggy: {
    sound: engine({
      f: 82,
      v: 0.5,
      parts: [
        ['sawtooth', 1, 1],
        ['square', 0.25, 1.2],
        ['sawtooth', 0.5, 0.9],
        ['sawtooth', 3.02, 0.5],
        ['noise', 9, 0.3, 1],
      ],
      lp: 1100,
    }),
    limits: { lim: [0.06, 4], loud: 0.5, reach: 14, prio: 0.7 },
  },
  // it does not drive, it pushes the ground away. Every link of the track lands on its own
  ride_tank: {
    sound: engine(
      {
        f: 41,
        v: 0.8,
        parts: [
          ['sawtooth', 1, 1],
          ['square', 0.25, 1.4],
          ['sawtooth', 0.5, 1],
          ['square', 1.51, 0.5],
          ['noise', 5, 0.5, 0.7],
        ],
        lp: 260,
        up: 0.12,
      },
      ({ take, rr }) =>
        take(
          'ride_tank',
          0.16,
          (p) => {
            p.struck('tin', p.rr(520, 680), 1, { d: 0.8, hard: 1.5 });
            p.struck('stone', 260, 1);
            p.noise('bandpass', 1300, 800, 0.07, 0.8, { dl: 0.02, a: 0.02, grain: 2500 });
          },
          rr(0.45, 0.7),
          { takes: 5, wild: 0.08 },
        ),
    ),
    limits: { lim: [0.06, 4], loud: 0.6, reach: 18, prio: 0.8 },
  },
  // an outboard that gargles, and a hull that slaps the waves
  ride_boat: {
    sound: engine(
      {
        f: 205,
        v: 0.42,
        parts: [
          ['square', 0.125, 0.9],
          ['square', 0.5, 0.5],
          ['sawtooth', 1, 0.8],
          ['sawtooth', 1.98, 0.8],
          ['sawtooth', 4.01, 0.4],
          ['noise', 5, 0.8, 0.7],
        ],
        lp: 2400,
      },
      ({ take, rr }) =>
        take(
          'ride_boat',
          0.2,
          (p) => {
            p.noise('lowpass', 1500, 420, 0.15, 1, { a: 0.03, q: 3 });
            p.struck('flesh', 120, 0.6);
            p.tone('sine', p.rr(260, 420), p.rr(600, 900), 0.05, 0.3, { dl: 0.05, stay: 0.3 });
          },
          rr(0.15, 0.4),
          { takes: 5, wild: 0.1 },
        ),
    ),
    limits: { lim: [0.06, 4], loud: 0.5, reach: 16, prio: 0.7 },
  },
  // a heavy motor under the floor, and hydraulics that sigh
  ride_mech: {
    sound: engine(
      {
        f: 62,
        v: 0.45,
        parts: [
          ['sawtooth', 1, 1],
          ['square', 0.5, 0.7],
          ['sawtooth', 2.02, 0.5],
          ['sine', 7.9, 0.2],
          ['noise', 6, 0.8, 0.7],
        ],
        lp: 1500,
      },
      ({ take, rr }) =>
        take(
          'ride_mech',
          0.24,
          (p) => {
            p.tone('sawtooth', p.rr(240, 330), p.rr(420, 560), 0.16, 0.25, { a: 0.06, lp: 1600 });
            p.noise('highpass', 3000, 4600, 0.12, 0.35, { dl: 0.08, a: 0.04 });
          },
          rr(0.2, 0.45),
          { takes: 5, wild: 0.08 },
        ),
    ),
    limits: { lim: [0.06, 4], loud: 0.5, reach: 18, prio: 0.7 },
  },
};
