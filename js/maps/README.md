# A map

One file, `js/maps/<id>.js`, and its name and picture in `list.js`. It is fetched when it is needed. Two functions, both give a map back:

- `match()` for up to 8 players
- `duel()` for a 1v1, 32 by 42 m, both ends exact half turns of each other. `arena()` in `js/world/duel.js` does most of it

`practice()` in `yard.js` is the training yard.

## Recipe

1. `const m = newMap(id, bx, bz, wait)`. bx, bz: half the size, at most 45 by 45. wait: seconds before broken blocks grow back.
2. Blocks that break go in Plans: `fill`, `set`, `del`, `ramp`, `building()`. One Plan is one thing that breaks and grows back together, at most 31, `{ hard: 1 }` never breaks. List them in `m.plans`.
3. Solid things that never break: draw them with a `Batch` and mark their cells with `fix()`. Round ones go in `m.posts`.
4. Looks: one Batch for the ground (`mats.ground`), one for the rest (`mats.decor`), both added to `m.root`.
5. Places, see below.
6. Name it in `list.js`, then `node dev/check.maps.js <id>`: it builds the map without a browser and says which places are bad.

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

The floor is at y 0 everywhere, also under water: who falls in stands on it, gets bitten and is thrown back. `m.signs` can hold decoration: `{ hold: [blockAt(...)], on: true, want: true, obj, still: 1 }` is gone when those blocks are.
