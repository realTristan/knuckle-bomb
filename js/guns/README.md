# Weapon packs

Each pack (a, b, c, d) lives in its own files. Adding a weapon to pack b touches only these:

| file | what |
| --- | --- |
| `js/guns/b.names.js` | key, name, rank. No imports |
| `js/guns/b.js` | how it works, looks, moves, sounds |
| `tools/guns_b.js` | the models |
| `js/guns/b.data.js`, `js/data/guns/*.bin` | written by the exporter, never by hand |

Do not touch the shared files. If something is missing there, say so instead.

## Steps

1. Add the name: `lemon: { n: 'Lemon squeezer', rank: 30 }`.
   Keys are lower case letters and digits, and must not be the name of an old weapon or a sound in `js/audio.js`.
   `rank` 1 (early) to 100 (late goal) is when the reward road hands it out. It says how special a weapon is, not how strong: later ones are different, never simply better, since new players meet them. Spread a pack over the whole range. Nothing in a pack locks anything: crates give any weapon to anyone, and a 1v1 is equal for both.
   `two: 1` is one in each hand, `power: 1` a one use weapon that the meter and crates hand out.
2. Model it in `tools/guns_b.js`, then `cd tools && node export.js --pack b lemon lemon_arm` (link `tools/node_modules` first, needs three and meshoptimizer). Without keys it bakes what is missing.
3. Look at it: `node tools/sheet.js out.png '{"cols":2,"items":[{"gun":"lemon"},{"gun":"lemon","skin":3}]}'`, and in the game: `node dev/guns.shot.js out.png lemon`.
4. Add the numbers to `js/guns/b.js`.
5. `node dev/test.combat.js guns gunbots b` and `node dev/test.ui.js sound` must pass.

Steps 3 and 5 open a browser, baking does not.

## One whole weapon

```js
// js/guns/b.names.js
export default { lemon: { n: 'Lemon squeezer', rank: 30 } };
```
```js
// tools/guns_b.js. Barrel along +z, grip under the back half, 2 to 3 long. The tools are in forge.js and parts.js
const PACK = (() => {
  const lemon = () => [P(El([0, .1, .5], [.35, .35, .5]), '#ffe02e', PAINT), P(Cy([0, .1, .9], [0, .1, 1.3], .1, .03), CHROME, STEEL), GRIP(-.1)];
  const lemon_arm = () => [P(Cp([0, .5, .2], [0, .8, -.4], .06), PINK, PAINT)];      // moves on its own
  const pip = () => [P(El([0, 0, 0], [.1, .1, .2]), '#fff3c4', { r: .3 })];
  return { meshes: { lemon, lemon_arm, 'lemon.pip': pip }, tris: { lemon: 2500 },
    grips: { lemon: { r: [0, -.35, -.2], l: [0, -.25, .6] } } };                      // r = trigger hand, l = the other
})();
```
```js
// js/guns/b.js
import { kit as k } from './kit.js';
import { bump, hinge } from './kit.js';
export default {
  lemon: {
    cd: .4, clip: 8, rel: 1.2, kick: 9, shake: .1, punch: .15, range: 30, speed: 45, hit: 42,
    fire(p, o, d, seed, mine) { k.toss('lemon', p, o, d, seed, mine); },
    shots: { lemon: {
      look: ['lemon.pip', 'scoop', 1], cap: 20, push: 1,
      start(s) { s.v.copy(s.d).multiplyScalar(45); s.life = 2; s.r = .15; },
      step(s, dt) {
        s.v.y -= 9 * dt; const h = k.sweep(s, dt); k.face(s, s.v);
        if (h?.pl || h?.veh) k.strike(s, h, 28, 4, 1.5);
        if (h || s.t > s.life) { k.puff(s.p, { c: '#ffe02e' }); k.drop(s); }
      } } },
    look: { s: .36, p: [.46, -.42, -.8], m: [.1, 1.3], fl: 0, load: 'pump' },
    move(b, m) { hinge(b.arm, 'x', .8 * bump(m.act, 0, .25), 0, .5, .2); },
    sound({ tone, noise }) { noise('lowpass', 1200, 300, .12, .6, { q: 3 }); tone('sine', 240, 90, .1, .7); },
    duel: 1, bot: { arc: [9, 0] }, puff: { c: '#fff7a0', d: '#ffe02e', v: 18, n: 3, s: .2, life: .4 },
  },
};
```

## Every field

**Numbers.** `cd` seconds between shots, `clip` and `rel` (none: only a cooldown), `kick` view recoil (minigun 3, sniper 19), `shake`, `punch` camera, `range` metres, `speed` metres a second of what flies (leave out for hitscan), `zoom:{fov,spread,move}`.

**hit** is the most ONE trigger pull can do to ONE player, head shots included, all pieces added up. The network guard allows that much (and the bubble and ice bonus) for each shot and refuses more: too low breaks honest play, too high helps cheats. Something that stays and hurts many times gives the whole as `total`. `push`: the biggest knock, when it is above 35. `boom`: radius, when it uses `k.explode` or `k.boom`. `reach` metres, for swings and short beams. Only the client that owns the shooter does damage, so only when `mine`.

**Trigger.** Held = fires again every `cd`. Also: `tap:.2` clicking by hand may be this fast. `burst:[3,.065]` three shots, that far apart, then `cd`. `charge:{full:.9,keep:.8}` hold to fill, let go to fire, lets go by itself `keep` seconds after it is full; `fire` then gets x = .15 to 1. `spin:.35` has to run up first, as the minigun. `batch` (by itself when `cd` < .1) bundles shots for the network: loop with `k.rounds`.

**fire(p,o,d,seed,mine,x)** p shooter, o eye, d direction. It runs for me, for bots, and again on every other screen with `mine` false, so chance that matters must come from `k.rng(seed)`. Nobody at full health may go down in under about .8 s, except by head shots.

**shots** things that fly or stand in the world, by type name: the weapon's key, or starting with it (`lemon_pool`). `look:[mesh, toy stand in, size]`, or `make(g)` to fill the group yourself. `start(s)`, `step(s,dt)` which ends with `k.drop(s)` or `k.boom(s,r,dmg,{direct})`, `draw(s)`, `end(s)`. `shot(s)` with `size`: can be shot down. `push`: the boom box sends it back. `cap` most at once. `own`: its owner can shoot it too. `stays`: does not vanish when this weapon explodes elsewhere. s has p, v, d, t, life, r, f (seeded chance), g (the group), mine, by, state, n, tick.

**look** first person. `s` size, `p` place, `m:[height,length]` of the muzzle, `fl` flash size, `held:1` a thing that is thrown, `one:1` the left arm is free, `turn`. `load`, the reload: a name from LOAD in `js/weapons/view.js` or `(t,v)=>`. `pose(v)` every frame (swings: use `v.act`), `draw(v,d)` d goes 1 to 0, `inspect(v,q,e)` q goes 0 to 1, e fades in and out. Change `v.o` (x y z rx ry rz of the gun, rx above 0 = nose down), `v.lh`, `v.rh` (hands) and, in `pose`, `v.size`. v also has act = seconds since the shot, k = reload 0 to 1 or -1, charge, fire, zoom, t, dt.

**hold** third person. `p` trigger hand, `s` size, `k` kick, `one:1`, `toss:1` the left arm throws, `act(t,out)` moves the gun t seconds after a shot, for swings. A pair needs nothing else: the left one is the same mesh, or its own called `lemon_left`.

**move(parts,m)** moves the meshes called `key_part` in both views. m has act, k, charge, fire, inspect, t, dt. Keep notes on `parts` itself. `hinge(part,axis,angle,x,y,z)`, `grow(part,size,x,y,z)`.

**sound(tools)** the shot, **sounds:{name(tools){}}** others, played with `k.sound('lemon_name',place)`. `lemon_charge` plays when a charge starts. The tools are below. `limits:{lim,prio,loud,reach,extra}` as the tables there; extra = how much of a skin's sound, 1 to 3, up to 13 for a quick one with a low `loud`.

## A shot you know with closed eyes

One idea of its own (popcorn, a quack, a mixer), with a pitch range, rhythm and length nobody else has. Look at the ideas in `js/guns/old.js` and `a.js` first. Four layers, 4 to 8 sources in all, 3 or 4 for a quick gun:

- `crack(v, f)` the first 5 ms, hard and bright. f 1300 dull, 5600 a whip.
- `thump(f, v, d)` the punch: falls onto f, 40 a cannon to 130 a light one.
- the character, the part people remember: `tone(wave, from, to, seconds, v)`, `noise(filter, from, to, seconds, v)`, `bell(f, [1, 1.5, 2.7], seconds, v)` wood, metal or glass by its partials, `ticks(n, gap, f, v, {up})` clicks in a row, `throat(from, to, end, seconds, v)` a voice, `notes(wave, base, [semitones], gap, seconds, v)`.
- `tail(v)` the echo between the houses, for big guns only, and `rv` in the options for a room.

Options of each: `dl` starts later, `a` attack, `stay` share of its time it holds before it fades (without it a tone is a pluck), `q`, `lp`, `vib:[times a second, Hz]`, `hard:1` bent, `pan`, `own:1` only when I fire it myself: that makes mine the fattest and a crowd cheap.
`whirr({f, v, parts:[[wave or 'noise', times f, loudness, q]], lp, hold, down, up})` is for automatic guns: one motor that runs while shots keep coming and winds down after. `hold` a bit more than two times `cd`. `streak(gap)` counts shots in a row from 0, for left and right or a climbing note. `dip(to, seconds)` pushes the music down.

These names in `sounds` play by themselves: `reload` when a reload starts, `hit` on top of the tick when I hurt somebody (one short layer), `boom` on top of every explosion of this weapon, `empty` on top of the click. `loaded` is the click at the end of every reload, a `loaded` of its own goes on top.

Loud comes from contrast, not from big numbers: set `loud` so that the table of `node dev/test.ui.js sound` shows it within 3 dB of the middle, and `extra` so that the skins are heard. The same table lists the closest pairs.

**Others.** `duel` 0 far, 1 middle, 2 close: may come up in a 1v1. `crate:false` never in crates. `bot:{arc:[gravity,upward kick],long,homing,min,feet,no}`. `melee:1` only leans in when aiming. `stand`: the old weapon shown until the file is here. `shells:[n,colour]`. `puff`: the locker's Fire button. `quick`: small bubble bonus (by itself above 6 shots a second). `onHit(p,d,by)` runs where the one who was hit lives: `k.status(p,'ice|bubble|dance|shrink|burn',seconds,by)`, `k.slow(p,seconds)`. `bang(pos,d,near)`: its own explosion look. For the tests: `fast` may splat sooner, `gentle` is no killer.

## The kit (inside functions only)

- Shooting: bullet spill scatter toss tight rounds kickBack after(p,seconds,f) aimOf state
- Melee: swing(p,mine,{dmg,knock,up,reach,wide,lag,send,hit})
- Flying: add drop sweep strike boom bounce face rope muzzle owner live pushShots rayShots shootDown
- Damage: hurt hurtVehicle explode status slow, shove (only players I simulate; to pull somebody else use `hurt` with a direction and a knock)
- Looking: rayWorld rayPlayers hitCar prey gap centre eyeOf on riding
- Effects: puff smoke cube spark burst sound
- Maths: V rr pick rng clamp bump ease ramp hinge grow THREE G

There are no new network messages: everything goes through `shot` (x a number), `hit`, `boom` and `status`.
