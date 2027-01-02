// How it feels to hit with each kind of weapon: the sounds on the body, on the head and on the knock out.
// A new weapon finds its family here (feelOf); only a special one needs an entry of its own.

import { WEAPONS } from '../core.ts';
import { SHOTS } from './guns.ts';

// ---------- how it feels to hit with it. Painted: on the body, on the head, and the last one
export const FEEL = {
  // small and quick: a slap on a drum
  shot: {
    hit(p) {
      p.noise('bandpass', 2300, 700, 0.05, 1, { q: 0.9, a: 0.0006 });
      p.struck('skin', 165, 1, { d: 0.35 });
      p.struck('flesh', 300, 0.6);
    },
    head(p) {
      p.struck('tin', 640, 1, { d: 1.3 });
      p.struck('log', 330, 0.7);
      p.noise('highpass', 3500, 2000, 0.02, 0.8, { a: 0.0005 });
    },
    ko(p) {
      p.blast(5000, 0.28, 0.9);
      p.drop(58, 1, 0.32);
      p.struck('tin', 410, 0.6, { d: 2, dl: 0.03 });
      p.room('room', 0.3);
    },
  },
  // fists, clubs and everything you get thrown at you
  blunt: {
    hit(p) {
      p.struck('flesh', 105, 1.2, { d: 1.6 });
      p.struck('log', 190, 0.8, { d: 0.7 });
      p.noise('lowpass', 1500, 260, 0.06, 1, { a: 0.0008 });
    },
    head(p) {
      p.struck('log', 440, 1.2, { d: 1.5, hard: 2 });
      p.struck('wood', 690, 0.6, { d: 1.5 });
      p.struck('flesh', 130, 0.7);
    }, // bonk
    ko(p) {
      p.struck('skin', 52, 1.2, { d: 1.2 });
      p.struck('log', 130, 1);
      p.drop(44, 0.8, 0.4, { dirt: 5 });
      p.noise('lowpass', 2600, 300, 0.12, 0.9);
      p.room('box', 0.4);
    },
  },
  // a bite into a melon, and steel that sings after it
  blade: {
    hit(p) {
      p.noise('highpass', 5200, 2600, 0.05, 0.8, { a: 0.001 });
      p.noise('bandpass', 1300, 420, 0.08, 1, { dl: 0.012, q: 1.2, grain: 3000 });
      p.struck('steel', 1450, 0.4, { d: 0.3 });
      p.struck('flesh', 170, 0.8);
    },
    head(p) {
      p.struck('steel', 1180, 1, { d: 0.6, hard: 2 });
      p.struck('china', 900, 0.6);
      p.noise('highpass', 6000, 3600, 0.04, 0.7);
    },
    ko(p) {
      p.air(3200, 0.16, 0.8, { at: 0.7, edge: 0.6 });
      p.struck('steel', 820, 0.9, { dl: 0.1, d: 1, hard: 2 });
      p.drop(62, 0.9, 0.28, { dl: 0.1 });
      p.noise('bandpass', 1500, 400, 0.12, 0.9, { dl: 0.1, grain: 4000 });
    },
  },
  // splat
  wet: {
    hit(p) {
      p.noise('lowpass', 1900, 300, 0.1, 1, { q: 5 });
      p.tone('sine', 420, 150, 0.06, 0.7);
      p.struck('flesh', 190, 0.7);
    },
    head(p) {
      p.tone('sine', 300, 1150, 0.07, 1, { stay: 0.3 });
      p.noise('lowpass', 2600, 500, 0.14, 0.8, { q: 7, dl: 0.03 });
      p.struck('log', 380, 0.6);
    },
    ko(p) {
      p.noise('lowpass', 3600, 240, 0.4, 1, { q: 3 });
      p.drop(70, 0.8, 0.25);
      for (let i = 0; i < 6; i++) {
        p.tone('sine', p.rr(300, 700), p.rr(800, 1500), 0.05, 0.35, { dl: p.rr(0.08, 0.4) });
      }
    },
  },
  // sparks jump over
  zap: {
    hit(p) {
      p.tone('sawtooth', 900, 180, 0.07, 0.7, { fm: [2.7, 1.5] });
      p.noise('highpass', 4200, 2800, 0.05, 0.8, { grain: 2500 });
      p.struck('skin', 150, 0.7, { d: 0.3 });
    },
    head(p) {
      p.tone('square', 1900, 420, 0.14, 0.6, { fm: [1.41, 1.2, 0] });
      p.struck('glass', 1250, 0.9, { d: 0.5 });
      p.struck('log', 360, 0.6);
    },
    ko(p) {
      p.tone('sawtooth', 1500, 46, 0.45, 0.7, { fm: [3.1, 1.3, 0.2], sw: 0.3 });
      p.noise('highpass', 5200, 1800, 0.3, 0.7, { grain: 1200 });
      p.drop(50, 0.9, 0.3);
    },
  },
  // something big arrived
  heavy: {
    hit(p) {
      p.drop(68, 1, 0.16, { dirt: 5 });
      p.struck('stone', 420, 0.9);
      p.noise('lowpass', 2400, 300, 0.09, 1, { a: 0.0006 });
    },
    head(p) {
      p.struck('bell', 300, 1, { d: 0.45 });
      p.struck('log', 260, 0.8);
      p.drop(80, 0.7, 0.14);
    }, // gong
    ko(p) {
      p.blast(4200, 0.5, 1, { dirt: 4 });
      p.drop(37, 1, 0.55, { dirt: 6 });
      p.drops('stone', 520, 7, 0.5, { dl: 0.16, gap: 0.07 });
      p.room('hall', 0.25);
    },
  },
};
const GROUP = { Shotguns: 'heavy', Launchers: 'heavy', 'Throw and punch': 'blunt', Sprayers: 'wet' };
// what has no gun behind it: slams, being thrown, being run over
const ROUGH = new Set(['slam', 'fling', 'buggy', 'tank', 'chopper', 'boat', 'mech', 'kart', 'ride']);
/** The family of hit sounds of a weapon. */
export const feelOf = (w) => (ROUGH.has(w) ? 'heavy' : SHOTS[w]?.limits?.feel || GROUP[WEAPONS[w]?.g] || 'shot');
