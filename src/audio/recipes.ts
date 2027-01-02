// Every sound of the game by name (S), and the dance jingles. Pure recipes, called only through play() in src/audio.ts.
// A new sound is an entry here plus, if it must be louder, carry further or win over others, a row in levels.ts.

import { rr, pick } from '../core.ts';
import { bell, dip, hush, noise, notes, struck, take, throat, tone } from './blocks.ts';
import { FEEL } from './feel.ts';
import { IMPACTS } from './impacts.ts';
import { PEN, semi } from './engine.ts';
import { st } from './state.ts';

// ---------- recipes
let hitT = -9,
  popT = -9,
  pickT = -9;
export const S: Record<string, any> = {
  ...IMPACTS,
  // explosions
  boom() {
    take(
      'boom',
      1.7,
      (p) => {
        p.crack(0.7, 2400);
        p.blast(700, 1.1, 0.45, { dl: 0.28, dirt: 3 });
        p.blast(5200, 0.75, 1.1, { dirt: 5 });
        p.drop(36, 1.2, 0.7, { dirt: 6, curve: 1.2 });
        p.struck('log', 78, 0.8, { d: 1.5 });
        // the middle: what a small speaker can play of it
        p.drop(110, 0.75, 0.9, { dirt: 8, curve: 1, from: 2 });
        p.blast(1800, 0.8, 0.8, { dl: 0.04, dirt: 6 });
        p.drops('stone', 620, 9, 0.5, { dl: 0.2, gap: 0.12 });
        p.room('hall', 0.3);
      },
      1.25,
      { takes: 4, wild: 0.06, rv: 0.25 },
    );
    dip(0.12, 0.9);
    hush(0.35, 0.7);
  },
  bigboom() {
    take(
      'bigboom',
      2.3,
      (p) => {
        p.crack(0.8, 2000);
        p.blast(4200, 1.8, 1, { dirt: 6 });
        p.drop(28, 1, 1.9, { dirt: 7, curve: 1.2 });
        p.blast(900, 1.8, 0.8, { dl: 0.4 });
        p.drop(95, 0.8, 1.6, { dirt: 8, curve: 1, from: 2 });
        p.blast(1800, 1.3, 0.9, { dl: 0.05, dirt: 6 });
        p.drops('stone', 380, 10, 0.6, { dl: 0.3, gap: 0.25 });
        p.room('hall', 0.4);
      },
      1.2,
      { takes: 1, rv: 0.5 },
    );
    dip(0.05, 2.4);
    hush(0.25, 1.4);
  },
  mine() {
    notes('square', 980, [0, 0, 5], 0.07, 0.05, 0.16, { lp: 2600 });
    tone('sine', 200, 90, 0.08, 0.4);
  },
  // hits and splats
  // feel: what kind of weapon it was, see FEEL. A little wooden note climbs with every hit in a row
  hit(feel = 'shot') {
    if (!st.dry) {
      st.hitN = st.now - hitT < 0.5 ? st.hitN + 1 : 0;
      hitT = st.now;
    }
    take('hit ' + feel, 0.5, FEEL[feel].hit, 1, { takes: 4, wild: 0.05 });
    struck('wood', 1050 * semi(Math.min(st.hitN, 12)), 0.2, { takes: 1, wild: 0 });
  },
  // the two notes on top are always the same, so everybody learns what a head shot is
  head(feel = 'shot') {
    hush(0.6, 0.16);
    take('head ' + feel, 0.7, FEEL[feel].head, 0.45, { rv: 0.2 });
    take(
      'ding',
      1,
      (p) => {
        p.struck('bell', 1760, 1, { d: 0.5 });
        p.struck('bell', 2349, 0.8, { dl: 0.045, d: 0.5 });
      },
      0.32,
      { takes: 1, wild: 0, rv: 0.3 },
    );
  },
  // I knocked somebody out
  ko(feel = 'shot') {
    hush(0.45, 0.3);
    dip(0.3, 0.35);
    take('ko ' + feel, 1, FEEL[feel].ko, 1, { rv: 0.2 });
  },
  swell() {
    tone('sine', 190, 980, 0.11, 0.5);
    tone('square', 190, 980, 0.11, 0.1, { lp: 1800 });
  },
  pop() {
    if (!st.dry) {
      st.popN = st.now - popT < 1.7 ? st.popN + 1 : 0;
    }
    const g = st.popN ? 1.12 : 1,
      b = 523 * semi(Math.min(st.popN, 7) * 2);
    popT = st.now;
    take(
      'pop',
      0.5,
      (p) => {
        p.crack(1, 1800);
        p.noise('lowpass', 3600, 300, 0.24, 1.6, { q: 3 });
        p.struck('rubber', 90, 1, { d: 1.5 });
        p.drop(50, 1, 0.24);
        p.drops('flesh', 420, 4, 0.5, { dl: 0.08, gap: 0.06 });
      },
      0.7,
      { rate: g, rv: 0.2 },
    );
    tone('triangle', 620 * g, 1500 * g, 0.08, 0.3, { dl: 0.03 });
    notes('triangle', b, [0, 4, 7, 12], 0.045, 0.14, 0.16, { dl: 0.07, rv: 0.3 });
    dip(0.3, 0.35);
  },
  yell() {
    throat(rr(330, 520), rr(1.7, 2.3), 0.7, 0.3, 0.7);
  },
  hurt() {
    hush(0.45, 0.3);
    tone('sine', 210, 70, 0.16, 0.8);
    noise('lowpass', 1100, 300, 0.1, 0.6);
    throat(rr(260, 330), 1.3, 0.6, 0.16, 0.3);
  },
  low() {
    hush(0.6, 0.4);
    tone('sine', 64, 46, 0.13, 0.9);
    tone('sine', 58, 42, 0.15, 0.7, { dl: 0.17 });
    // Careful: a laptop plays nothing of the two above, these are what is heard there
    tone('triangle', 232, 168, 0.13, 0.85);
    tone('triangle', 210, 152, 0.15, 0.7, { dl: 0.17 });
  },
  // back again after a death: up you go
  respawn() {
    tone('sine', 220, 660, 0.18, 0.5);
    notes('triangle', 523, [0, 7, 12], 0.06, 0.16, 0.28, { dl: 0.06, rv: 0.3 });
  },
  // bananas and progress
  coin() {
    st.pickN = st.now - pickT < 0.7 ? st.pickN + 1 : 0;
    pickT = st.now;
    const n = Math.min(st.pickN, 14),
      f = 659 * semi(PEN[n % 5] + 12 * ((n / 5) | 0));
    tone('triangle', f, f, 0.11, 0.22);
    tone('sine', f * 2, f * 2, 0.16, 0.1, { rv: 0.25 });
  },
  crate() {
    noise('bandpass', 1100, 400, 0.09, 0.6, { q: 1.5 });
    tone('triangle', 200, 90, 0.1, 0.6);
    notes('triangle', 440, [0, 5, 9, 12], 0.055, 0.16, 0.22, { dl: 0.06, rv: 0.3 });
  },
  crown() {
    notes('sawtooth', 392, [0, 4, 7, 12], 0.08, 0.2, 0.13, { lp: 2200, rv: 0.4 });
    notes('triangle', 784, [0, 4, 7, 12], 0.08, 0.3, 0.16, { rv: 0.4 });
  },
  levelup() {
    notes('triangle', 523, [0, 2, 4, 7, 9, 12, 16], 0.05, 0.2, 0.2, { rv: 0.4 });
    noise('bandpass', 700, 4200, 0.4, 0.18, { a: 0.25, q: 1.5 });
    tone('sine', 130, 260, 0.4, 0.4);
  },
  // a new prestige: a deep hit, a wall of brass that builds and a run of bells over it
  prestige() {
    tone('sine', 110, 41, 1.3, 0.9, { hard: 1 });
    noise('bandpass', 500, 5200, 0.7, 0.22, { a: 0.5, q: 1.3 });
    [0, 7, 12, 16, 19, 24].forEach((s, i) => {
      const f = 196 * semi(s),
        dl = 0.08 + i * 0.09;
      tone('sawtooth', f, f, 1.9 - dl, 0.06, { dl, a: 0.04, lp: 2400, rv: 0.6 });
      tone('triangle', f * 2, f * 2, 1.6 - dl, 0.11, { dl, rv: 0.5 });
    });
    notes('triangle', 784, [0, 4, 7, 12, 16, 19, 24], 0.075, 0.45, 0.14, { dl: 0.7, rv: 0.6 });
    dip(0.25, 2.6);
  },
  rebuild() {
    const f = pick([330, 392, 440, 523]);
    tone('triangle', f, f * 1.5, 0.07, 0.25);
    noise('bandpass', 900, 500, 0.04, 0.25, { q: 3 });
  },
  // the two ends of a match: the punch first, then the crack, then the tune as its tail
  win() {
    tone('sine', 190, 49, 0.34, 0.9, { hard: 1, sw: 0.07 });
    noise('highpass', 3000, 1500, 0.025, 0.6, { dl: 0.025 });
    noise('lowpass', 2200, 240, 0.45, 0.35, { dl: 0.035, rv: 0.7 });
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => {
      const f = 392 * semi(s);
      tone('square', f, f, 0.3, 0.12, { dl: 0.12 + i * 0.085, rv: 0.5, lp: 2800 });
      tone('triangle', f, f, 0.5, 0.25, { dl: 0.12 + i * 0.085, rv: 0.4 });
    });
    tone('sine', 98, 98, 0.9, 0.5, { dl: 0.72 });
    dip(0.3, 1.6);
  },
  lose() {
    tone('sine', 130, 36, 0.45, 0.9, { hard: 1, sw: 0.1 });
    noise('lowpass', 1500, 300, 0.06, 0.6, { dl: 0.025 });
    noise('lowpass', 600, 110, 0.6, 0.3, { dl: 0.05, rv: 0.8 });
    [7, 4, 0, -5].forEach((s, i) => {
      const f = 330 * semi(s),
        dl = 0.14 + i * 0.22;
      tone('triangle', f, f * (i == 3 ? 0.8 : 1), i == 3 ? 0.9 : 0.28, 0.3, {
        dl,
        rv: 0.4,
        vib: i == 3 ? [5, 9] : null,
      });
      tone('square', f / 2, f / 2, 0.25, 0.09, { dl, lp: 900 });
    });
    dip(0.3, 1.4);
  },
  countdown() {
    tone('square', 440, 440, 0.12, 0.16, { lp: 1800 });
    tone('sine', 880, 880, 0.16, 0.25, { rv: 0.2 });
    tone('sine', 150, 70, 0.1, 0.5);
  },
  siren() {
    tone('triangle', 420, 840, 0.45, 0.32, { a: 0.05, rv: 0.3 });
    tone('triangle', 840, 420, 0.5, 0.32, { dl: 0.45, a: 0.02, rv: 0.3 });
    tone('sawtooth', 210, 420, 0.45, 0.08, { lp: 1200, a: 0.05 });
  },
  chaos() {
    tone('sawtooth', 55, 110, 0.7, 0.35, { lp: 700, a: 0.2 });
    notes('square', 220, [0, 6, 0, 6], 0.14, 0.12, 0.15, { lp: 1600, rv: 0.4 });
    noise('bandpass', 300, 2600, 0.7, 0.3, { a: 0.5, q: 1.5 });
    tone('sine', 120, 36, 0.6, 0.9, { dl: 0.68 });
    noise('lowpass', 1800, 200, 0.4, 0.5, { dl: 0.68, rv: 0.6 });
    dip(0.35, 0.9);
  },
  // a dive into the floor: the drop, the stone and what is thrown up
  slam() {
    take(
      'slam',
      1,
      (p) => {
        p.crack(0.6, 1800);
        p.drop(40, 1.2, 0.45, { dirt: 6 });
        p.struck('stone', 120, 1.1, { d: 2 });
        p.blast(1600, 0.35, 0.8, { dirt: 3 });
        p.drops('stone', 520, 7, 0.5, { dl: 0.14, gap: 0.08 });
        p.room('hall', 0.2);
      },
      1.1,
      { wild: 0.08 },
    );
    dip(0.35, 0.5);
  },
  // a wall that gives way
  crumble() {
    take(
      'crumble',
      0.8,
      (p) => {
        p.crack(0.4, 1200);
        p.drop(55, 0.8, 0.25, { dirt: 5 });
        p.struck('wood', 130, 0.8, { d: 1.5 });
        p.drops('stone', 520, 11, 0.8, { gap: 0.05 });
        p.blast(1100, 0.3, 0.5, { dirt: 3 });
      },
      0.9,
      { wild: 0.12 },
    );
  },
  // a lap done, and the bell for the last one
  lap() {
    notes('triangle', 784, [0, 4, 7], 0.06, 0.18, 0.22, { rv: 0.3 });
    tone('sine', 160, 70, 0.1, 0.5);
  },
  lastlap() {
    [0, 0.22, 0.44].forEach((dl) => {
      tone('triangle', 1245, 1245, 0.35, 0.25, { dl, rv: 0.5 });
      tone('sine', 1870, 1870, 0.25, 0.12, { dl });
    });
    hush(0.6, 0.5);
    dip(0.4, 0.7);
  },
  // splats in a row: a rising sting, higher with every step
  streak() {
    notes('sawtooth', 330, [0, 4, 7, 12], 0.05, 0.14, 0.12, { lp: 2600 });
    notes('triangle', 660, [0, 4, 7, 12], 0.05, 0.18, 0.16, { rv: 0.35 });
    tone('sine', 110, 60, 0.18, 0.6);
  },
  // something falling: a wavering whistle with its own breath
  whistle() {
    tone('sine', 1700, 320, 0.62, 0.3, { a: 0.05, vib: [24, 45], rv: 0.2 });
    tone('triangle', 2560, 482, 0.62, 0.07, { a: 0.08 });
    noise('bandpass', 3400, 640, 0.62, 0.25, { a: 0.1, q: 9 });
  },
  // a bolt from a machine: it snaps, buzzes down and rings the tin
  zap() {
    take(
      'zap shot',
      0.5,
      (p) => {
        p.crack(1, 3800);
        p.tone('sawtooth', 1600, 90, 0.28, 0.8, { fm: [1.73, 2, 0.2] });
        p.tone('square', 240, 60, 0.3, 0.35, { lp: 1400, flut: [55, 0.9] });
        p.struck('tin', 880, 0.4, { d: 0.5 });
        p.drop(70, 0.6, 0.15);
      },
      0.6,
      { wild: 0.07, rv: 0.2 },
    );
  },
  // a boulder comes down
  stone() {
    take(
      'stone land',
      1.3,
      (p) => {
        p.crack(0.6, 1600);
        p.drop(42, 1.1, 0.6, { dirt: 5 });
        p.struck('stone', 95, 1.2, { d: 2.5 });
        p.blast(1300, 0.4, 0.7, { dirt: 3 });
        p.drops('stone', 420, 10, 0.5, { dl: 0.1, gap: 0.11 });
        p.room('hall', 0.2);
      },
      1.1,
      { wild: 0.08 },
    );
    dip(0.5, 0.6);
  },
  // a crane, the front of a train, a spike
  punch() {
    take(
      'punch body',
      0.45,
      (p) => {
        p.noise('lowpass', 2600, 240, 0.07, 1.2, { a: 0.0006 });
        p.struck('skin', 82, 1.2, { d: 0.9 });
        p.struck('flesh', 230, 0.8);
        p.drop(64, 0.9, 0.2, { dirt: 4 });
      },
      0.85,
      { takes: 4, wild: 0.08 },
    );
  },
  // something soft put down on the track: plop and a little squeak
  drop() {
    take(
      'set down',
      0.3,
      (p) => {
        p.struck('rubber', 280, 1, { d: 0.7 });
        p.tone('sine', 560, 170, 0.11, 0.8);
        p.tone('sine', 900, 1500, 0.05, 0.25, { dl: 0.1 });
      },
      0.55,
      { wild: 0.1 },
    );
  },
  // moving about
  jump() {
    tone('sine', 190, 430, 0.1, 0.4);
    noise('bandpass', 700, 1500, 0.07, 0.14, { q: 1 });
  },
  land() {
    take(
      'land',
      0.25,
      (p) => {
        p.noise('lowpass', 800, 180, 0.1, 0.8);
        p.struck('flesh', 75, 1, { d: 2 });
        p.noise('bandpass', 1800, 900, 0.07, 0.4, { grain: 2500 });
      },
      0.75,
      { takes: 4, wild: 0.08 },
    );
  },
  step() {
    take(
      'step',
      0.15,
      (p) => {
        p.struck('flesh', 105, 1, { d: 1.2 });
        p.noise('bandpass', 1300, 600, 0.05, 0.7, { grain: 3000, a: 0.006 });
      },
      0.2,
      { takes: 6, wild: 0.12 },
    );
  },
  // a burner: a fluttering roar, crackle and a small turbine. Asked for nine times a second, the takes overlap
  jet() {
    take(
      'jet burn',
      0.28,
      (p) => {
        p.tone('sine', 68, 60, 0.24, 1, { a: 0.05, stay: 0.4, hard: 2, flut: [31, 0.7] });
        p.tone('sawtooth', 102, 94, 0.24, 0.4, { a: 0.05, stay: 0.4, lp: 520, flut: [43, 0.8] });
        p.noise('bandpass', 850, 450, 0.24, 0.42, { a: 0.04, q: 1, grain: 260 });
        p.tone('triangle', p.rr(430, 470), p.rr(500, 540), 0.22, 0.07, { a: 0.07 });
      },
      0.38,
      { takes: 5, wild: 0.07 },
    );
  },
  // soles dragging: a scrape over stone and grit that jumps
  slide() {
    take(
      'slide grit',
      0.3,
      (p) => {
        p.struck('stone', 170, 0.9, { rub: 0.2, d: 0.4 });
        p.noise('bandpass', 1300, 600, 0.24, 0.55, { a: 0.05, q: 1.1, grain: 700 });
        p.tone('triangle', 130, 95, 0.22, 0.25, { a: 0.05, flut: [37, 0.9] });
      },
      0.3,
      { takes: 4, wild: 0.1 },
    );
  },
  fling() {
    noise('bandpass', 400, 2200, 0.18, 0.5, { a: 0.03, q: 1.4 });
    tone('sine', 150, 460, 0.14, 0.45);
  },
  tap() {
    noise('bandpass', rr(500, 1300), 300, 0.05, 0.2, { pan: rr(-0.6, 0.6), q: 2 });
    tone('sine', rr(170, 260), 110, 0.04, 0.12);
  },
  chomp() {
    for (const t of [0.12, 0.3]) {
      noise('bandpass', 1400, 500, 0.06, 0.7, { dl: t, q: 2 });
      tone('square', 240, 90, 0.07, 0.3, { dl: t, lp: 900 });
    }
    tone('sawtooth', 70, 130, 0.3, 0.3, { lp: 400 });
  },
  // the slap, the hole closing with a glug, and what was thrown up coming back down
  splash() {
    take(
      'splash in',
      1,
      (p) => {
        p.noise('lowpass', 3200, 320, 0.11, 1, { a: 0.001 });
        p.drop(72, 0.7, 0.2, { dirt: 2, from: 1.5 });
        p.tone('sine', 190, 520, 0.13, 0.7, { dl: 0.07, a: 0.02 });
        for (let i = 0; i < 34; i++) {
          const t = p.rr(0.06, 0.75),
            f = p.rr(500, 2400);
          p.tone('sine', f, f * p.rr(1.3, 2), p.rr(0.015, 0.045), p.rr(0.1, 0.45) * (1 - t), { dl: t });
        }
        p.noise('bandpass', 2400, 1200, 0.5, 0.35, { dl: 0.05, a: 0.05, grain: 700 });
      },
      0.75,
      { takes: 3, wild: 0.1, rv: 0.3 },
    );
  },
  // head under: everything goes dull, and bubbles run up
  dive() {
    noise('lowpass', 1300, 140, 0.5, 0.7, { a: 0.02 });
    tone('sine', 170, 60, 0.3, 0.4);
    for (let i = 0; i < 7; i++) {
      const f = rr(240, 520);
      tone('sine', f, f * 1.9, 0.06, 0.2, { dl: 0.12 + i * 0.06 + rr(0, 0.04) });
    }
  },
  // vinyl: a skin that gives way and springs back, and a little air through the seam
  boing() {
    tone('sine', 105, 290, 0.24, 0.6, { a: 0.012 });
    tone('triangle', 215, 560, 0.17, 0.2, { dl: 0.015, lp: 1800 });
    noise('bandpass', 900, 420, 0.07, 0.5, { q: 1.2 });
    noise('highpass', 4200, 6500, 0.2, 0.1, { a: 0.03, dl: 0.05 });
  },
  // the water on the slide: gurgles and spatter, in short pieces that overlap
  chute() {
    take(
      'chute run',
      0.34,
      (p) => {
        for (let i = 0; i < 16; i++) {
          const t = p.rr(0, 0.27),
            f = p.rr(300, 1300);
          p.tone('sine', f, f * p.rr(1.4, 2), p.rr(0.02, 0.05), p.rr(0.2, 0.8), { dl: t, a: 0.005 });
        }
        p.noise('lowpass', 900, 600, 0.3, 0.5, { a: 0.09, grain: 900 });
      },
      0.34,
      { takes: 5, wild: 0.08 },
    );
  },
  ice() {
    [1320, 1760, 2217].forEach((f, i) =>
      tone('triangle', f * rr(0.98, 1.02), f, 0.25, 0.12, { dl: i * 0.03, rv: 0.5 }),
    );
    noise('highpass', 3600, 2200, 0.12, 0.28);
    for (let i = 0; i < 3; i++) {
      noise('bandpass', rr(1800, 3000), 1500, 0.03, 0.3, { dl: rr(0.03, 0.2), q: 4 });
    }
  },
  toast() {
    tone('triangle', 1320, 1320, 0.3, 0.22, { rv: 0.4 });
    noise('bandpass', 1700, 600, 0.06, 0.5, { q: 1.5 });
  },
  // power ups
  power() {
    noise('bandpass', 500, 3800, 0.22, 0.35, { a: 0.12, q: 1.4 });
    notes('triangle', 392, [0, 7, 12, 19], 0.045, 0.22, 0.3, { rv: 0.5 });
    notes('square', 784, [0, 12], 0.09, 0.09, 0.07, { lp: 3000, dl: 0.05 });
    tone('sine', 120, 52, 0.24, 0.9, { dl: 0.03 });
  },
  powerend() {
    notes('triangle', 587, [0, -5, -12], 0.075, 0.14, 0.26, { rv: 0.25 });
    noise('bandpass', 1800, 320, 0.26, 0.2, { q: 1.3 });
  },
  clank() {
    take(
      'clank',
      0.5,
      (p) => {
        p.struck('steel', 620, 1, { d: 0.4 });
        p.struck('tin', 380, 0.7);
      },
      0.25,
      { wild: 0.08, rv: 0.3 },
    );
  },
  crack() {
    noise('highpass', 4200, 1800, 0.3, 0.5);
    for (let i = 0; i < 6; i++) {
      tone('triangle', rr(1500, 3200), rr(1100, 1500), 0.09, 0.16, { dl: rr(0, 0.24), rv: 0.4 });
    }
    tone('sine', 300, 60, 0.25, 0.7);
  },
  // rides
  honk() {
    [330, 415].forEach((f) => {
      tone('sawtooth', f, f, 0.16, 0.18, { lp: 1900 });
      tone('sawtooth', f, f * 0.97, 0.28, 0.18, { lp: 1900, dl: 0.2, rv: 0.3 });
    });
  },
  reload() {
    take(
      'reload',
      0.5,
      (p) => {
        p.part('magout', 0.8);
        p.part('mag', 1.1, { dl: 0.2 });
      },
      0.15,
    );
  },
  // the new clip is in
  loaded() {
    take(
      'loaded',
      0.3,
      (p) => {
        p.part('slide', 1);
        p.drop(95, 0.4, 0.07, { dl: 0.07, from: 2 });
      },
      0.45,
    );
  },
  empty() {
    take(
      'empty',
      0.1,
      (p) => {
        p.part('click', 1);
        p.struck('plastic', 420, 0.6);
      },
      0.13,
    );
  },
  swap() {
    take(
      'swap',
      0.25,
      (p) => {
        p.air(1400, 0.11, 0.5, { at: 0.4 });
        p.part('clack', 0.7, { dl: 0.07, size: 0.8 });
      },
      0.05,
    );
  },
};
S.splat = S.pop;

// the prestige entrances and pets
Object.assign(S, {
  // the lights go out: everything drops away, a thin hum of the laser
  ex_dark() {
    tone('sine', 220, 30, 0.5, 0.7);
    noise('lowpass', 900, 60, 0.45, 0.5, { a: 0.02 });
    tone('sine', 2400, 2400, 0.5, 0.05, { a: 0.1 });
    dip(0.4, 0.8);
  },
  // a soft thud and brass on the floor
  ex_casings() {
    tone('sine', 90, 40, 0.22, 0.8);
    [0, 0.09, 0.15, 0.24, 0.31, 0.45, 0.52].forEach((dl, i) => {
      tone('sine', 3100 + ((i * 731) % 1400), 2900 + ((i * 377) % 900), 0.09, 0.11, { dl, rv: 0.35 });
      noise('bandpass', 5200, 4200, 0.03, 0.12, { dl, q: 6 });
    });
  },
  // a rising shimmer over a clock that runs too fast, and back
  ex_rift() {
    tone('triangle', 180, 900, 0.75, 0.2, { a: 0.2, vib: [11, 30], rv: 0.5 });
    tone('sawtooth', 900, 220, 0.25, 0.09, { dl: 0.8, lp: 1800, rv: 0.3 });
    for (let i = 0; i < 13; i++) {
      tone('square', i & 1 ? 1500 : 1900, 700, 0.025, 0.14, { dl: 0.06 + i * 0.085, lp: 3600 });
    }
  },
  ex_lock() {
    tone('sine', 130, 50, 0.25, 1);
    noise('bandpass', 2600, 900, 0.06, 0.6, { q: 2 });
    bell(587, [1, 2, 2.74], 1.1, 0.25);
    bell(880, [1, 2], 0.9, 0.15, { dl: 0.04 });
  },
  // a choir opens the sky
  ex_sky() {
    for (const [f, v] of [
      [220, 0.14],
      [277, 0.1],
      [330, 0.11],
      [440, 0.09],
      [554, 0.06],
    ]) {
      tone('sawtooth', f, f * 1.03, 1.1, v, { a: 0.35, lp: 1500, vib: [5.5, 4], rv: 0.6 });
    }
    noise('bandpass', 300, 2600, 0.6, 0.3, { a: 0.45, q: 1.2 });
  },
  // the hand lands: a blow, the bell of heaven and thunder rolling off
  ex_smite() {
    tone('sine', 120, 28, 0.9, 1.2);
    noise('lowpass', 3000, 90, 1.1, 1, { rv: 0.6 });
    noise('highpass', 3000, 1500, 0.12, 0.8);
    noise('bandpass', 420, 110, 0.9, 0.7, { dl: 0.22, q: 0.7, rv: 0.7 });
    bell(196, [1, 1.19, 2, 2.74], 1.6, 0.3);
    bell(392, [1, 1.5, 2], 1.3, 0.18, { dl: 0.03 });
    dip(0.35, 0.9);
  },
  // the crawling hand: fingers on a table, a wet slap, a tut tut and a squeak of approval
  ex_drum() {
    for (let i = 0; i < 4; i++) {
      tone('sine', 520 - i * 40, 160, 0.035, 0.5, { dl: i * 0.09 });
      noise('bandpass', 2600, 1400, 0.02, 0.25, { dl: i * 0.09, q: 3 });
    }
  },
  ex_slap() {
    noise('bandpass', 2400, 500, 0.09, 0.8, { q: 1 });
    tone('sine', 190, 60, 0.1, 0.7);
    noise('lowpass', 900, 200, 0.14, 0.4, { dl: 0.03 });
  },
  ex_tut() {
    for (let i = 0; i < 3; i++) {
      noise('bandpass', 3400, 2200, 0.03, 1.4, { dl: i * 0.2, q: 5 });
      tone('triangle', 520, 300, 0.05, 0.4, { dl: i * 0.2 });
    }
  },
  ex_thumb() {
    tone('square', 330, 660, 0.1, 0.12, { lp: 2400 });
    tone('square', 440, 990, 0.16, 0.12, { dl: 0.11, lp: 2800 });
    noise('lowpass', 700, 200, 0.1, 0.35);
  },
  // the doll: three notes of a music box that has dropped one, its neck, its knife
  ex_doll() {
    [1319, 1568, 1245, 988].forEach((f, i) => bell(f * (i == 2 ? 0.97 : 1), [1, 2.74], 0.7, 0.14, { dl: i * 0.17 }));
  },
  ex_creak() {
    tone('sawtooth', 70, 120, 1.9, 0.07, { lp: 900, vib: [23, 14], a: 0.3 });
    for (let i = 0; i < 14; i++) {
      noise('bandpass', 1900, 1500, 0.012, 0.22, { dl: 0.15 + i * 0.14, q: 9 });
    }
  },
  ex_knife() {
    noise('highpass', 3000, 7500, 0.12, 0.35, { a: 0.03 });
    tone('sine', 2900, 2500, 0.14, 0.1, { rv: 0.3 });
  },
  // the trails
  ex_guts() {
    tone('sine', 240, 80, 0.14, 0.45, { vib: [31, 60] });
    noise('lowpass', 1200, 250, 0.12, 0.4, { a: 0.02 });
    tone('sine', 420, 900, 0.06, 0.2, { dl: 0.14 });
  },
  ex_shadow() {
    noise('bandpass', 500, 180, 0.9, 0.3, { a: 0.4, q: 2 });
    tone('sine', 150, 92, 1, 0.16, { a: 0.35, vib: [6, 9], rv: 0.6 });
    tone('sine', 227, 140, 0.9, 0.07, { a: 0.45, rv: 0.7 });
  },
  // grave rise
  ex_grave() {
    noise('lowpass', 500, 120, 0.55, 0.9, { a: 0.05 });
    for (let i = 0; i < 7; i++) {
      noise('bandpass', 1500 - i * 110, 500, 0.05, 0.35, { dl: i * 0.06, q: 2 });
    }
    tone('sine', 60, 130, 0.45, 0.5, { dl: 0.12 });
  },
  ex_burst() {
    tone('sine', 130, 35, 0.35, 1);
    noise('lowpass', 2600, 150, 0.4, 0.9, { rv: 0.35 });
    tone('sawtooth', 110, 75, 0.6, 0.12, { dl: 0.4, lp: 700, vib: [9, 12] });
  },
  ex_kick() {
    tone('sine', 170, 55, 0.14, 0.9);
    noise('bandpass', 900, 300, 0.12, 0.7, { q: 1.2 });
    bell(233, [1, 1.41], 0.5, 0.14, { dl: 0.03 });
  },
  // dead channel
  ex_static() {
    noise('bandpass', 2000, 2600, 1.3, 0.16, { dl: 0.4, a: 0.06, q: 0.8 });
    tone('sine', 7600, 7600, 1.4, 0.025, { dl: 0.4 });
    tone('square', 60, 58, 1.4, 0.07, { dl: 0.42, lp: 500 });
    tone('sine', 110, 40, 0.25, 0.8, { dl: 0.29 });
  },
  ex_crawl() {
    for (let i = 0; i < 6; i++) {
      noise('bandpass', 2200, 900, 0.035, 0.5, { dl: i * 0.12, q: 8 });
      tone('triangle', 240 - i * 18, 90, 0.06, 0.3, { dl: i * 0.12 + 0.02 });
    }
  },
  ex_snap() {
    tone('sine', 140, 1500, 0.16, 0.4);
    noise('highpass', 2500, 5000, 0.08, 0.4, { dl: 0.12 });
  },
  ex_smash() {
    noise('highpass', 5200, 2200, 0.45, 0.8, { rv: 0.4 });
    tone('sine', 110, 35, 0.35, 1);
    for (let i = 0; i < 9; i++) {
      tone('triangle', 2100 + ((i * 911) % 2300), 1500, 0.07, 0.14, { dl: 0.03 + i * 0.045, rv: 0.4 });
    }
    tone('sine', 900, 50, 0.3, 0.25);
  },
  ex_hiss() {
    noise('highpass', 4200, 6500, 0.45, 0.4, { a: 0.08 });
    noise('bandpass', 2600, 2000, 0.4, 0.2, { a: 0.05, q: 3 });
  },
  ex_bite() {
    noise('highpass', 5200, 3000, 0.09, 0.45);
    tone('sine', 900, 200, 0.08, 0.4);
    noise('bandpass', 1800, 700, 0.05, 0.4, { dl: 0.05, q: 2 });
  },
  ex_ink() {
    tone('sine', 420, 90, 0.2, 0.55, { vib: [26, 90] });
    noise('lowpass', 1600, 200, 0.22, 0.5, { a: 0.01 });
    tone('sine', 300, 900, 0.08, 0.25, { dl: 0.14 });
  },
  ex_flare() {
    noise('bandpass', 500, 2600, 0.22, 0.55, { a: 0.04, q: 1 });
    tone('sawtooth', 110, 60, 0.35, 0.25, { lp: 700 });
    tone('triangle', 1318, 880, 0.25, 0.12, { rv: 0.4 });
  },
});

// a little tune for each emote and dance: [wave, base note, steps, seconds apart]
/** dance id: wave, base note, semitone steps, seconds between two */
export const JINGLES: Record<string, [OscillatorType, number, number[], number]> = {
  wave: ['triangle', 523, [0, 4, 7], 0.11],
  flex: ['sawtooth', 196, [0, 0, 7, 12], 0.13],
  laugh: ['square', 523, [7, 4, 7, 4, 0], 0.09],
  point: ['square', 440, [0, 12], 0.08],
  clap: ['triangle', 660, [0, 0, 0, 0], 0.16],
  flip: ['triangle', 392, [0, 7, 12, 19], 0.07],
  groove: ['square', 262, [0, 3, 5, 7, 5, 10], 0.16],
  twist: ['triangle', 330, [0, 4, 2, 5, 4, 7, 12], 0.13],
  floss: ['square', 392, [0, 7, 0, 7, 2, 9, 12], 0.12],
  disco: ['sawtooth', 330, [0, 12, 0, 12, 7, 19], 0.13],
  robot: ['square', 165, [0, 0, 12, 0, 7, 12], 0.14],
  chicken: ['square', 587, [0, 0, 3, 0, -5, 0, 7], 0.1],
  kicks: ['sawtooth', 294, [0, 5, 0, 7, 0, 8, 12], 0.12],
  lasso: ['triangle', 392, [0, 4, 7, 9, 7, 4, 12], 0.13],
  guitar: ['sawtooth', 165, [0, 0, 3, 5, 3, 0, 10, 12], 0.11],
  windmill: ['triangle', 262, [0, 7, 12, 16, 12, 7, 19], 0.11],
  sprinkler: ['square', 494, [0, 0, 0, 0, 2, 4, 7], 0.09],
  dab: ['sawtooth', 330, [0, 7, 12], 0.07],
};
for (const [k, [wave, f, steps, gap]] of Object.entries(JINGLES)) {
  S['jingle_' + k] = () => {
    notes(wave, f, steps, gap, gap * 1.4, wave == 'triangle' ? 0.22 : 0.1, { lp: 2600, rv: 0.2 });
    steps.forEach((_, i) => {
      if (!(i & 1)) {
        tone('sine', 150, 55, 0.09, 0.35, { dl: i * gap });
      }
    });
  };
}
