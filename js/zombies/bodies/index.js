// What zombies are drawn from. A look (a, b, c) has a walker, a runner and a brute, and every walker, runner and brute
// is one of the three. Any other kind has a file of its own here. To add one:
// its parts in tools/zombies/<name>.js, its build in a file next to this one, and a line below.
// { kind: 'crawler', build: { body: 'crawler_body', skull: 'crawler_head', ... }, pose(z, P, c), extra(z, c), parts: [] }
import a from './a.js';
import b from './b.js';
import c from './c.js';
import others from './others.js';
import chief from './chief.js';
import mole from './mole.js';
import bride from './bride.js';
import baby from './baby.js';
import mirror from './mirror.js';
import porter from './porter.js';
import sleeper from './sleeper.js';
import digger from './digger.js';
import sparky from './sparky.js';
import glow from './glow.js';
import tin from './tin.js';
import magnet from './magnet.js';
import ghost from './ghost.js';

export const LOOKS = [a, b, c];
export const OWN = [
  ...others,
  chief, mole, bride, baby, mirror,
  porter, sleeper, digger, sparky, glow, tin, magnet, ghost,
];
