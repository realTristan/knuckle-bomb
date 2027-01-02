// The music (made live, 138 bpm, layers follow audio.intensity) and how it and the world step back behind a menu.
// audio.update calls music() and quiet() every frame.

import { G, clamp } from '../core.ts';
import { bar as horrorBar } from '../horror/sound.ts';
import { fear } from '../horror/fear.ts';
import { MENUS, PEN, release, semi, BANG } from './engine.ts';
import { noise, tone } from './blocks.ts';
import { audio } from '../audio.ts';
import { st } from './state.ts';

// ---------- a menu over the game
// somebody else is in the room: then the game goes on while I am in a menu, and stays to be heard
function company() {
  if (!G.online) {
    return false;
  }
  for (const p of G.players.values()) {
    if (p.id !== G.me && !p.bot && !p.dummy) {
      return true;
    }
  }
  return false;
}
/** Each frame: turns music and world down behind a menu. */
export function quiet() {
  const over = G.mode != 'menu' && G.phase != 'results' && MENUS.has(G.screen);
  let to;
  if (!over) {
    to = 1;
  } else if (company()) {
    to = 0.2;
  } else {
    to = 0;
  }

  if (to == st.X.level) {
    return;
  }
  // what was sounding when all fell silent does not come back
  if (st.X.level == 0) {
    for (let i = st.X.voices.length; i--;) {
      if (st.X.voices[i].bus != st.X.ui) {
        release(st.X.voices[i]);
      }
    }
  }
  st.X.level = to;
  const t = st.X.ctx.currentTime;
  for (const [node, full] of [
    [st.X.world, 1],
    [st.X.bang, BANG],
  ] as [GainNode, number][]) {
    node.gain.cancelScheduledValues(t);
    node.gain.setValueAtTime(node.gain.value, t);
    node.gain.linearRampToValueAtTime(to * full, t + 0.25);
  }
}

// ---------- music: 138 bpm, 32 bar loop, layers follow the heat
const ROOT = [0, 0, 3, 0, 5, 5, 3, 7],
  ROOT2 = [-4, -4, 3, 3, -2, -2, 0, 7];
const BASSES = [
  [0, 3, 6, 8, 11, 14],
  [0, 3, 6, 10, 12, 14],
  [0, 2, 6, 8, 10, 14],
];
const LEADS = [
  [0, 3, 6, 10, 12],
  [0, 4, 6, 8, 14],
  [2, 3, 6, 11, 14],
  [0, 6, 8, 11, 12],
];
export let next = 0,
  spb = 60 / 138;
const rnd = (n) => {
  const x = Math.sin(n * 127.1 + st.tune * 31.7) * 43758.5453;
  return x - Math.floor(x);
};

/** One sixteenth of the music at time t. */
export function bar(s, t) {
  const o = { at: t, to: st.X.music },
    b = s % 16,
    m = (s >> 4) % 32,
    part = m >> 3,
    menu = G.mode == 'menu';
  const root = 41.2 * semi((part == 2 ? ROOT2 : ROOT)[m % 8]);
  if (G.mode == 'horror' && G.phase == 'play') {
    return horrorBar(s, o, tone, noise, fear());
  }
  const play = (type, f, d, v, x?) => tone(type, f, f, d, v, x ? { ...o, ...x } : o);
  if (menu) {
    // hype before the fight: a stomping beat, a bouncing bass and a hook. In a lobby it never lets go
    const room = !!G.net?.room,
      rest = part == 2 && m % 8 < 4 && !room,
      rise = part == 2 && m % 8 >= 6,
      last = m % 8 == 7;
    const r = 41.2 * semi([0, 0, 3, 5, 0, 0, 7, 5][m % 8]),
      four = b % 4 == 0;
    if ((!rest && four) || (last && b == 14)) {
      tone('sine', 165, 44, 0.2, 0.95, o);
    }
    if (!rest && b % 8 == 4) {
      noise('bandpass', 1800, 900, 0.13, 0.5, { ...o, q: 0.7 });
      noise('highpass', 3500, 2500, 0.07, 0.2, o);
    }
    if (rise && (m % 8 == 6 ? b % 2 == 0 : true)) {
      noise('bandpass', 1200 + ((m % 2) * 16 + b) * 90, 1000, 0.06, 0.16 + b * 0.014, { ...o, q: 0.8 });
    }
    noise('highpass', b % 4 == 2 ? 6200 : 7200, 6000, b % 4 == 2 ? 0.07 : 0.025, b % 4 == 2 ? 0.2 : 0.1, o);
    if (!rest && !four) {
      play('sawtooth', r * (b % 4 == 3 ? 4 : 2), 0.1, 0.36, { lp: rise ? 500 + b * 60 : 620 });
    }
    if (rest && b == 0) {
      play('sawtooth', r * 2, 1.2, 0.3, { lp: 300, a: 0.02 });
    }
    if ([0, 3, 6, 10, 12].includes(b)) {
      for (const n of [12, 15, 19]) {
        play(rest ? 'triangle' : 'sawtooth', r * 4 * semi(n - 12), 0.12, rest ? 0.1 : 0.075, { lp: 2400 });
      }
    }
    // the hook: the same four bars with a new end each time, so it sticks
    const hook = [
      [0, 0],
      [3, 0],
      [6, 3],
      [8, 5],
      [10, 3],
      [12, 0],
      [14, 7],
    ];
    let up;
    if (m % 4 == 3) {
      up = 5;
    } else if (m % 4 == 1) {
      up = 3;
    } else {
      up = 0;
    }
    const hit = hook.find((x) => x[0] == b);

    if (hit && (part != 0 || room || m >= 4)) {
      const f = 329.6 * semi(hit[1] + (b > 9 ? up : 0) + (part == 3 && m % 8 > 3 ? 12 : 0));
      play('square', f, 0.11, 0.13, { lp: 2600 });
      if (part == 3 || room) {
        play('triangle', f * 2, 0.09, 0.09);
      }
    }
    if (m % 8 == 0 && b == 0 && !rest) {
      noise('highpass', 5000, 3000, 0.9, 0.2, o);
    }
    return;
  }
  if (audio.disco > 0) {
    if (b % 4 == 0) {
      tone('sine', 160, 45, 0.2, 1, o);
    }
    if (b % 8 == 4) {
      noise('bandpass', 1800, 900, 0.12, 0.55, { ...o, q: 0.7 });
    }
    noise('highpass', 7000, 6000, b % 4 == 2 ? 0.1 : 0.025, b % 4 == 2 ? 0.22 : 0.1, o);
    play('sawtooth', root * (b % 4 < 2 ? 2 : 4), 0.09, 0.34, { lp: 900 });
    if (b == 2 || b == 6 || b == 11 || b == 14) {
      for (const n of [12, 15, 19]) {
        play('square', root * 4 * semi(n), 0.08, 0.07, { lp: 3000 });
      }
    }
    return;
  }
  const h = st.heat,
    fill = m % 8 == 7 && b >= 12,
    drop = part == 3 && m % 8 < 2 && h < 0.6;
  if (!drop && (b % 4 == 0 || (h > 0.7 && b == 14 && m % 2))) {
    tone('sine', 150, 42, 0.2, 1, o);
  }
  if (b % 8 == 4 || fill) {
    noise('bandpass', fill ? 1500 + b * 90 : 1900, 900, 0.12, fill ? 0.4 : 0.55, { ...o, q: 0.7 });
  }
  if (h > 0.25 ? b % 2 == 0 : b % 4 == 2) {
    noise('highpass', 6800, 6000, 0.03, 0.17, o);
  }
  if (h > 0.5 && b % 4 == 3) {
    noise('highpass', 6000, 5000, 0.02, 0.14, o);
  }
  if (BASSES[part % 3].includes(b)) {
    play('sawtooth', root * 2 * (b == 14 && m % 2 ? 2 : 1), 0.13, 0.38, { lp: 360 + h * 700 });
  }
  if (part == 1 && (b == 2 || b == 10)) {
    for (const n of [12, 15, 19]) {
      play('square', root * 4 * semi(n), 0.09, 0.05, { lp: 1800 });
    }
  }
  if (h > 0.3 && LEADS[(part + (m >> 2)) % 4].includes(b)) {
    const f = 329.6 * semi(PEN[(rnd((m % 4) * 16 + b + part * 99) * 5) | 0]);
    play('square', f, 0.1, 0.12, { lp: 2200 });
  }
  if (h > 0.62 && b % 2 && m % 4 != 3) {
    play('square', 659 * semi(PEN[(s * 3 + part) % 5]), 0.06, 0.06, { lp: 2800 });
  }
  if (h > 0.8 && b % 4 == 2) {
    play('triangle', root * 8, 0.1, 0.12);
  }
}
/** Each frame: schedules the music a little ahead. */
export function music() {
  const c = st.X.ctx,
    t = c.currentTime;
  const left = G.endsAt - G.time,
    rush = G.mode == 'match' && G.phase == 'play' && left < 30;
  let bpm;
  if (G.mode == 'menu') {
    bpm = 132;
  } else if (G.mode == 'horror' && G.phase == 'play') {
    bpm = 72;
  } else if (rush) {
    bpm = 156;
  } else {
    bpm = 138;
  }
  const S16 = 60 / bpm / 4;

  spb = 60 / bpm;
  if (rush) {
    st.heat = Math.max(st.heat, 0.75);
  }
  if (next < t - 0.1) {
    next = t + 0.04;
  } // came back from a pause
  const quiet = !(G.save.data.set.music > 0.01) || !(G.save.data.set.vol > 0.01);
  const ahead = clamp((G.raw || 0.016) * 2.5, 0.12, 0.3);
  while (next < t + ahead) {
    if (!quiet) {
      bar(st.step, next);
    }
    next += S16;
    st.step++;
    if (st.step % 512 == 0) {
      st.tune++;
    } // new melody every 32 bars
  }
}
