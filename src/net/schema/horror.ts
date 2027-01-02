// Events of Horror (src/horror.ts). They exist only in a Horror room, see rooms.ts.

import { DRAWN } from '../../weather.list.ts';
import { num, int, one, opt, list, shape, id, pos, dir, seed, time } from './check.ts';

export const HORROR_EVENTS = {
  // Horror, see src/horror.ts
  hround: shape({ wx: opt(one(DRAWN)), n: int(1, 12), of: int(1, 12), seed, m: id, at: time, ids: list(id, 12) }),
  hswing: shape({ id, to: id }),
  hhit: shape({ id, left: int(0, 2), p: pos, d: dir }),
  hend: shape({ n: int(1, 12), win: one(['monster', 'runners', 'left', 'slain']) }),
  hitem: shape({ n: int(1, 12), i: int(0, 15), id }),
  hdo: shape({
    k: one(['blind', 'slip', 'boo', 'mark', 'hurt', 'hide', 'unhide', 'cough', 'open', 'job', 'out', 'snag']),
    id,
    by: opt(id),
    hp: opt(num(0, 2000)),
    i: opt(int(0, 63)),
  }),
  hshot: shape({ id, dmg: num(0, 400), p: pos }),
  huse: shape({
    id,
    k: one([
      'bat',
      'peel',
      'lunge',
      'boo',
      'smash',
      'lamp',
      'pick',
      'hide',
      'open',
      'work',
      'miss',
      'claw',
      'step',
      'scream',
      'string',
      'puppet',
    ]),
    p: pos,
    d: opt(dir),
    s: opt(seed),
    i: opt(int(0, 63)),
    q: opt(pos),
  }),
};
