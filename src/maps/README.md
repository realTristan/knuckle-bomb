# A map

One file, `src/maps/<id>.ts` (large ones with a folder beside it), and its name in `list.ts`. Its picture comes from `node dev/pictures.js <id>`. It is fetched when it is needed. Two functions, both give a map back:

- `match()` for up to 12 players on the large size, 8 on the small one
- `duel()` for a 1v1, 32 by 42 m, both ends exact half turns of each other. `arena()` in `src/world/duel.ts` does most of it

`practice()` in `yard.ts` is the training yard.

## Recipe

1. `const m = newMap(id, bx, bz, wait)`. bx, bz: half the size, at most 45 by 45, or 63 when it has to be (a bigger grid). wait: seconds before broken blocks grow back.
2. Blocks that break go in Plans: `fill`, `set`, `del`, `ramp`, `building()`. One Plan is one thing that breaks and grows back together, at most 31, `{ hard: 1 }` never breaks, and with `unseen: 1` too it only carries: a sculpted thing is drawn in its place. `smooth: 1`, or a test of x, y, z, draws its blocks without lines round them, for round or curved things (with pieces of maps/herd.ts over them). List them in `m.plans`.
3. Solid things that never break: draw them with a `Batch` and mark their cells with `fix()`. Round ones go in `m.posts`.
4. Looks: one Batch for the ground (`mats.ground`), one for the rest (`mats.decor`), both added to `m.root`.
5. Places, see below.
6. Name it in `list.ts`, then `node dev/check.maps.js <id>`: it builds the map without a browser and says which places are bad.

## Round and slanted things

Say what a plan really is and its rim is drawn that way: `new Plan('deck', { shape: disc(x, z, r) })`. `src/world/shapes.ts` has `disc`, `ball` (dome), `slant` (a leaning wall), `shell` (hollow), `union`, `both`, and `carve(plan, shape, lo, hi, colour)` to fill the cells inside it.

```js
const deck = disc(4.5, 20.5, 5.6);
const ufo = new Plan('saucer', { shape: deck });
carve(ufo, deck, [-2, 5, 14], [11, 6, 27], '#ffcb1f'); // one layer, 5 to 6
b.cyl('#9fa9c8', 5.55, 2.6, 1.2, 4.5, 4.4, 20.5, 0.09, 40); // the dish under it: same middle, same radius
```

- Fill the cells whose middle is inside (`carve` does). Corners within .75 m of the surface move onto it.
- Give the sculpted thing the same middle and radius. A cylinder needs 24 sides or more to sit flush.
- Only the shaped plan bends. A ramp or wall that joins it belongs in a plan of its own, and stays square.
- A hollow thing whose inside should be round too needs `shell(shape, thickness)`.
- Bodies stand on the bent outline. Bullets still stop at the square boxes.

## What a map has

| | |
|-|-|
| `spawns` | 12 or more `spot(x, y, z, yaw)`, all round |
| `crates` | 10 or so points for weapon crates, the sky above them open |
| `spots.power` | 10 to 14 points for things lying around, some easy, some high up |
| `spots.banana` | where the golden banana starts |
| `spots.buggy`, `buggy2`, `tank`, `chopper`, `boat` | vehicles, leave out what does not fit. A boat floats at `sea` |
| `lanes` | for bots in boats: rounds of `[x, z]` over open water |
| `spots.duel` | the two places of a 1v1 |
| `pads` | bounce pads, `pad()` adds them |
| `labels` | words on signs, at most 16 different ones |
| `deep` | height of deep water you swim in, see below. `sea` is the same number then |
| `land` | half size of the beach around it, for the shallow water |
| `sky`, `hemi` | `[top, horizon, sun, how strong]` and `[from above, from below, how strong]` |
| `sea` | height of the sea, `null` for none |
| `stars` | no clouds |
| `air` | gravity, 1 is normal. Everything that moves multiplies with `G.grav` |
| `hazard(x, y, z, t)` | `'shark'`, `'croc'`, `'magma'`, `'void'`, `'spike'`, `'boulder'` or `'icicle'` where it bites, nothing where it does not. `t` is `G.time`, the same on every page: a trap may use it. Without `t` the bots ask where not to walk |
| `slick(x, y, z)` | true where the floor is ice |
| `without` | chaos events that make no sense here |
| `tick(t, dt, now)` | things that move. Only looks: what moves on one page must not decide anything on another |
| `own` | materials made for this map, thrown away with it |
| `after(m)` | once the blocks stand |

Lamps, trees, signs, furniture: sculpted things, `b.thing(name, x, y, z)` with the packs named in `export const SCULPTS = [...]`, see src/things.ts and tools/things.

The floor is at y 0 everywhere. Without `deep` that is also true under water: who falls in stands on it, gets bitten and is thrown back. `m.signs` can hold decoration: `{ hold: [blockAt(...)], on: true, want: true, obj, still: 1 }` is gone when those blocks are.

## Deep water

`m.deep = 4.3; m.sea = 4.3` and everybody swims, wherever the floor is more than 1.25 m below it. Nobody drowns. No `hazard` is needed.

- `W.ground` is the sand, `W.float(x, z, y)` is where a thing lies: on a floor or on the water. Crates, power ups and the banana use it, so places on open water are fine at y 4.
- Decks and docks at 5 can be reached with one stroke and a pull. Higher ones need the jetpack or a jump from something.
- `seabed(m, { h, size, paint })` draws the sand, `ground(m, h, size)` makes the same land solid. Hide the blocks of that Plan in `after`.
- A ship: `hull()`, moved up 4, over solid cells that reach under water (`keel()` in sea.ts), so it does not fall.
- `boat`, `boat2`, `boat3`, `boat4` float at the surface. Keep 1.3 m free on both sides of a lane.
- A tank and a buggy have nothing to do there.

## Inflatables

`src/world/toys.ts` has them ready: `pad`, `donut`, `tramp`, `pillow`, `flamingo`, `duck`, `iceberg`, `tower`, `course`, `slide`. Call `inflate(m)` once after the last one.

A new one: `soft(m, { kind, x, z, y, turn, tint, cells, k, most, up, draw(v) {} })`. `y` is the top, `cells` what is solid, `k` how much of a fall comes back, `most` the limit, `up` a fixed throw, `flow` pulls along like a slide. `draw` gets a `Vinyl` with rings, cushions, tubes, valves and handles, in metres from the top. Things of one `kind` are drawn together. They never break.

## A map for Zombies

`ZOMBIES` in `list.ts` names the ones made for it, and like `HORRORS` they are not in `DRAW`.

| | |
|-|-|
| `gates` | 8 or more `{ p, yaw, k }` all round the edge where zombies come out, `yaw` looking at the middle. `k`: grave, hole, gap, bus. Each needs a way on the ground to the middle. The map draws the place |
| `hold` | `spot()` where the players start together |

`stop` and `subway` have areas that open later, see `areas.ts`: `AREAS` says what they are, `openArea(i)` opens one, `closeAll()` starts over. The map then has `shut(x, z)`, `whole(f)` and `rev` for src/bots/nav.ts.

Zombies must get everywhere players do, on foot, by stairs and ramps or up a wall of at most 9 m.

## A map for Horror

`HORRORS` in `list.ts` names the ones made for it, the mode draws between them. `MAPS` has all maps a host can pick, `DRAW` those the random draw uses. Every field is optional, the mode works on any map. A list of places counts only where everybody can get to and away from: the checker says so.

| | |
|-|-|
| `night` | `{ top, low, fog: [near, far], sun: [colour, strength], hemi: [above, below, strength], moon: [x, y, z] }` while the mode runs. `low` is the colour of the fog, `moon` where its light comes from. A map with `night` has no clouds |
| `lamps` | 6 to 14 places of bulbs, `.c` is the colour. The mode draws the light, makes it flicker and lets it go out. The map draws the post. `.k = 'fire'` never goes out |
| `hides` | `{ p, r, k, yaw }`: who stands still within `r` is hidden, and use gets all the way in. `k`: bush, corn, log, tree, tent, shed, or furniture the map draws: wardrobe, closet, bin, locker, bed. A map without furniture gets a few bins and wardrobes from the mode |
| `jobs` | 3 or more `{ p, k, yaw }` on a floor: work for the runners. `k`: gen, wires, valve, bell, fuse. The mode draws them. Without, it finds places |
| `exit` | `{ p, yaw }`: where the way out opens. Without, it finds one |
| `things` | 12 to 18 places on a floor for what the runners look for |
| `frights` | `{ p, r, k, go() }`: a runner comes near, and on that screen only `go()` moves something. `k` is the sound |
| `lairs` | 2 to 4 places where the monster starts, at least 14 m from every spawn |

A forest is drawn in crowds: `crowd()` in `forest.ts` puts one shape in many places, `veil()` leaves out what is behind the fog, for every camera. Trees that do not break are `posts`. A post with `y` hangs in the air: a shelf to climb on.

Size: one monster at 11 m/s and 7 runners. At 88 by 88 m it needs 8 to 10 s straight across, about 13 from corner to corner, and meets somebody every 9 s with 7 alive, 14 with 5, 23 with 3.
