// What zombies are drawn from. A look (a, b, c) has a walker, a runner and a brute, and every walker, runner and brute
// is one of the three. Any other kind has a file of its own here. To add one:
// its parts in tools/zombies/<name>.js, its build in a file next to this one, and a line below.
// { kind: 'crawler', build: { body: 'crawler_body', skull: 'crawler_head', ... }, pose(z, P, c), extra(z, c), parts: [] }
import a from './a.js';
import b from './b.js';
import c from './c.js';
import areas from './areas.js';
import others from './others.js';
import mascot from './mascot.js';
import skater from './skater.js';
import mannequin from './mannequin.js';
import guard from './guard.js';
import bigfoam from './bigfoam.js';

export const LOOKS = [a, b, c];
export const OWN = [...others, ...areas,
  mascot, skater, mannequin, guard, bigfoam,
];
