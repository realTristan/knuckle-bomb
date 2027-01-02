// Hideout: the shared state R, what things say, and the small effects: sounds, tunes, confetti, words.
import { G, V } from '../../core.ts';

// the word beside E. Everything in the room does something, pressed or shot
export const SAY = {
  lamp: 'Light',
  lava: 'Light',
  tv: 'Channel',
  arcade: 'Play',
  aquarium: 'Feed',
  jukebox: 'Play',
  fridge: 'Open',
  drums: 'Drum',
  guitar: 'Strum',
  chest: 'Open',
  bag: 'Punch',
  bath: 'Squeak',
  disco: 'Spin',
  mount: 'Spin',
  stand: 'Dance',
  sofa: 'Bounce',
  armchair: 'Bounce',
  beanbag: 'Bounce',
  bed: 'Bounce',
  hammock: 'Bounce',
  throne: 'Bounce',
  table: 'Bang',
  stool: 'Kick',
  shelf: 'Shake',
  palm: 'Shake',
  cactus: 'Poke',
  flowers: 'Sniff',
  bonsai: 'Trim',
  globe: 'Spin',
  fire: 'Stoke',
  rug: 'Stomp',
  striperug: 'Stomp',
  bananarug: 'Slip',
  lantern: 'Swing',
  neon: 'Zap',
  clock: 'Ring',
  flags: 'Wave',
  mirror: 'Pose',
  poster: 'Poke',
  medal: 'Polish',
  badge: 'Polish',
  cup: 'Cheer',
  goldnana: 'Rub',
  fountain: 'Splash',
};
// jumping onto these throws you back up
export const SOFT = { sofa: 11, armchair: 11, beanbag: 13, bed: 13, hammock: 15, throne: 11 };
// these squash when used, the others have a movement of their own
export const OWN = new Set([
  'lamp',
  'lava',
  'tv',
  'aquarium',
  'fridge',
  'drums',
  'guitar',
  'bag',
  'disco',
  'mount',
  'chest',
]);
export const BOOKS = ['#ee2f78', '#4be1ff', '#ffcb1f', '#35c46a', '#7c3df0'],
  LEAVES = ['#35a862', '#57c872', '#2b8a52'],
  PETALS = ['#ff9ccb', '#ffcb1f', '#fff6e6'];
/** The room as it is built right now and what hangs on the page over it. */
export const R: Record<string, any> = {
  map: null,
  held: '',
  hud: null,
  decorate: null,
  code: null,
  hint: null,
  slid: false,
  gunAsked: false,
  saidAt: -9,
};

// ---------- pressing, shooting ----------
export const play = (n, o, pitch = 1, vol = 0.8) => G.audio?.play?.(n, { p: o.position, pitch, vol });
// Do something after a while, unless the room is gone.
export const later = (ms, f) =>
  setTimeout(() => {
    if (R.map) {
      f();
    }
  }, ms);
// A short row of notes.
export function tune(o, notes, n, gap) {
  notes.forEach((k, i) => later(i * gap, () => play(n, o, 0.45 * 2 ** (k / 12), 0.7)));
}

// bits flying off a thing
export function burst(o, colours, up = 1, n = 14) {
  const p = o.position;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      v = 2 + (i % 4);
    G.fx?.cube?.({
      p: V(p.x, p.y + up, p.z),
      v: V(Math.cos(a) * v, 4 + (i % 5), Math.sin(a) * v),
      s: 0.1 + (i % 3) * 0.04,
      c: colours[i % colours.length],
      life: 0.9,
      g: 18,
      b: 0.4,
      fl: p.y + 0.08,
    });
  }
}
// Confetti and sound.
export const party = (o, up, n = 30) => G.fx?.confetti?.(V(o.position.x, o.position.y + up, o.position.z), n);
// What a thing says.
export const word = (o, text, up, colour = '#ffcb1f') =>
  G.fx?.pop?.(text, V(o.position.x, o.position.y + up, o.position.z), 24, colour, true);
