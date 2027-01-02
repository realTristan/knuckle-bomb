// All poses by name with their timing: how long an emote lasts (EM_T), which run on the music (BEAT), how fast each
// pose takes over (RATE, same order as NAMES). The earned dances of extras/dances.ts join here when the file loads.
import { dancePoses } from '../extras/dances.ts';
import { P, HP, HR, CR, HD, UP, hand, foot, set3 } from './channels.ts';
import { MOVING } from './moving.ts';
import { PLAYING } from './playing.ts';

export const EMOTES = ['wave', 'flex', 'laugh', 'point', 'clap', 'flip', 'groove', 'twist', 'floss', 'disco'];
export const EM_T = {
  wave: 1.9,
  flex: 1.9,
  laugh: 1.9,
  point: 1.6,
  clap: 1.8,
  flip: 0.95,
  groove: 3.4,
  twist: 3.4,
  floss: 3.4,
  disco: 3.4,
};
export const POSES: Record<string, (a: any, t: number) => void> = { ...MOVING, ...PLAYING };
// seconds of dance time per beat
export const BEAT = {
  groove: 0.748,
  twist: 0.374,
  floss: 0.349,
  disco: 0.374,
  victory: 0.838,
  noodle: 1,
  wiggle: 1,
  itchy: 1,
  penguin: 1,
};
// the dances that are earned join as poses and as emotes
for (const [k, f] of Object.entries(dancePoses({ P, HP, HR, CR, HD, UP, hand, foot, set3 }))) {
  POSES[k] = f;
  BEAT[k] = 1;
  EM_T[k] = 4.4;
}
export const SILLY = ['noodle', 'wiggle', 'itchy', 'penguin'],
  DANCES = ['groove', 'twist', 'floss', 'disco', ...SILLY];
export const NAMES = [
    'idle',
    'run',
    'gallop',
    'rise',
    'fall',
    'land',
    'slide',
    'climb',
    'jet',
    'slam',
    'ride',
    'stun',
    'ice',
    'bubble',
    'dead',
    'victory',
    'sad',
    'dance',
    'emote',
    'tread',
    'swim',
  ],
  IX = Object.fromEntries(NAMES.map((n, i) => [n, i]));
// how quickly each pose takes over
export const RATE = [10, 14, 12, 22, 11, 30, 20, 16, 13, 20, 16, 12, 24, 9, 40, 12, 8, 12, 15, 9, 11];
