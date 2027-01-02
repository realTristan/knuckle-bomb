// What zombies are drawn from. A look (a, b, c) has a walker, a runner and a brute, and every walker, runner and brute
// is one of the three. Any other kind has a file of its own here. To add one:
// its parts in tools/zombies/<name>.js, its build in a file next to this one, and a line below.
// { kind: 'crawler', build: { body: 'crawler_body', skull: 'crawler_head', ... }, pose(z, P, c), extra(z, c), parts: [] }
import a from './a.ts';
import b from './b.ts';
import c from './c.ts';
import others from './others.ts';
import doctor from './doctor.ts';
import miner from './miner.ts';
import nurse from './nurse.ts';
import patient from './patient.ts';
import surgeon from './surgeon.ts';
import clown from './clown.ts';
import clowncar from './clowncar.ts';
import strongman from './strongman.ts';
import stilts from './stilts.ts';
import ringmaster from './ringmaster.ts';
import mascot from './mascot.ts';
import skater from './skater.ts';
import mannequin from './mannequin.ts';
import guard from './guard.ts';
import bigfoam from './bigfoam.ts';
import crawler from './crawler.ts';
import screamer from './screamer.ts';
import shield from './shield.ts';
import bomber from './bomber.ts';
import torch from './torch.ts';
import mite from './mite.ts';
import chief from './chief.ts';
import mole from './mole.ts';
import bride from './bride.ts';
import baby from './baby.ts';
import mirror from './mirror.ts';
import porter from './porter.ts';
import sleeper from './sleeper.ts';
import digger from './digger.ts';
import sparky from './sparky.ts';
import glow from './glow.ts';
import tin from './tin.ts';
import magnet from './magnet.ts';
import ghost from './ghost.ts';
import rattler from './rattler.ts';
import jumper from './jumper.ts';
import splitter from './splitter.ts';
import rider from './rider.ts';
import seesaw from './seesaw.ts';
import sewage from './sewage.ts';
import hounds from './hound.ts';

export const LOOKS = [a, b, c];
export const OWN = [
  ...others,
  doctor,
  miner,
  nurse,
  patient,
  surgeon,
  clown,
  clowncar,
  strongman,
  stilts,
  ringmaster,
  mascot,
  skater,
  mannequin,
  guard,
  bigfoam,
  crawler,
  screamer,
  shield,
  bomber,
  torch,
  mite,
  chief,
  mole,
  bride,
  baby,
  mirror,
  porter,
  sleeper,
  digger,
  sparky,
  glow,
  tin,
  magnet,
  ghost,
  rattler,
  jumper,
  splitter,
  rider,
  seesaw,
  sewage,
  ...hounds,
];
