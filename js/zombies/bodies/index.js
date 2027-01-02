// What zombies are drawn from. A look (a, b, c) has a walker, a runner and a brute, and every walker, runner and brute
// is one of the three. Any other kind has a file of its own here. To add one:
// its parts in tools/zombies/<name>.js, its build in a file next to this one, and a line below.
// { kind: 'crawler', build: { body: 'crawler_body', skull: 'crawler_head', ... }, pose(z, P, c), extra(z, c), parts: [] }
import a from './a.js';
import b from './b.js';
import c from './c.js';
import others from './others.js';
import doctor from './doctor.js';
import miner from './miner.js';
import nurse from './nurse.js';
import patient from './patient.js';
import surgeon from './surgeon.js';
import clown from './clown.js';
import clowncar from './clowncar.js';
import strongman from './strongman.js';
import stilts from './stilts.js';
import ringmaster from './ringmaster.js';
import mascot from './mascot.js';
import skater from './skater.js';
import mannequin from './mannequin.js';
import guard from './guard.js';
import bigfoam from './bigfoam.js';
import crawler from './crawler.js';
import screamer from './screamer.js';
import shield from './shield.js';
import bomber from './bomber.js';
import torch from './torch.js';
import mite from './mite.js';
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
import rattler from './rattler.js';
import jumper from './jumper.js';
import splitter from './splitter.js';
import rider from './rider.js';
import seesaw from './seesaw.js';
import sewage from './sewage.js';

export const LOOKS = [a, b, c];
export const OWN = [...others, doctor, miner, nurse, patient, surgeon, clown, clowncar, strongman, stilts, ringmaster, mascot, skater, mannequin, guard, bigfoam, crawler, screamer, shield, bomber, torch, mite, chief, mole, bride, baby, mirror, porter, sleeper, digger, sparky, glow, tin, magnet, ghost, areas, rattler, jumper, splitter, rider, seesaw, sewage];
