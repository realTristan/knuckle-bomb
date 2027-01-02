---
name: sculpt-model
description: Make or repair a 3D model of Monke Madness (things on maps, zombies, bosses, monsters, vehicles, pets, traps, signs). Use when something looks like glued together shapes, when a model clips, has ragged edges, slivers or holes, when a new object needs a model, or when a check lists plain shapes. Covers the sculpting language, baking, clean joins, looking at the result and placing it.
---

# Sculpt a model

Models are sculpted in code as smooth shapes, baked to small meshes, and drawn with flat light and an ink outline. There is no modelling program and nothing is downloaded from elsewhere: all designs are original.

## When a model is needed

Breakable building blocks stay blocks. **Everything else a player would call by a name needs a model**: furniture, sign, machine, tree, lamp, trap, ride, statue, pickup, bird. Also a pile of blocks that is meant to BE something (a clown face, an arch, a throne).

Left plain on purpose: ground, roads, water, sky, beams, particles, ropes and wires, floors and walls of buildings, far silhouettes. Each has a line with its reason in `dev/plain/<group>.txt`. Do not write a reason for something you would be ashamed to show close up.

**One model for one thing.** Look first: `grep -o '"[a-z]*_sign[a-z]*"' src/things/*.data.js`. The same sign must not be sculpted on one map and boxes on another. Packs `common`, `match`, `shared` and `horror` are there on every map.

## What good looks like

- Half of it is the silhouette: one big flowing shape first, then two or three details, then one joke. Goofy and cool, for 16 and older. Never childish, never lazy.
- Melted together (`U(.05, ...)`), not stacked. Soft bevels, worn paint, a face where it fits.
- Bold: nothing thinner than three cells, or it gets holes. Bulbs, rivets and beads under 7 cm turn to crumbs: fewer and fatter.
- It matches its neighbours. Look at it next to what stands beside it in the game, and next to an older model of its kind.

## 1. Sculpt

A group is one file, `tools/things/<group>.js`. Names are `<group>_<name>`.

```js
const THINGS = {
  // name: [parts, triangles, { options }]
  lamp: [() => [
    P(U(.12, Cy([0,0,0],[0,.3,0],.34,.1,.26), Cp([0,.2,0],[0,3.2,0],.09,.06)), '#ffffff', { sk: 1, cl: .4 }),
    P(Su(.03, El([0,3.7,0],[.36,.26,.36]), Bx([0,3.5,0],[.6,.13,.6],.02)), PLUM, { cl: .5 }),
    P(El([0,3.6,0],[.24,.14,.24]), '#ffe9a0', { e: 1 }),
  ], 500],
};
```

Metres, origin on the floor in the middle, y up, front to +z. A hanging thing has its origin where it hangs. A part that turns is a thing of its own with the origin on its axis.

| shape | |
|---|---|
| `Sp(c, r)` `El(c, [rx,ry,rz])` | ball, egg |
| `Cp(a, b, r0, r1)` `Tu(k, [points], r or [r..])` | sausage, tube along points |
| `Bx(c, [hx,hy,hz], round)` | box, HALF sizes |
| `Cy(a, b, r, round, r2)` `To(c, axis, R, r)` | cylinder or cone, ring |
| `Poly([[x,y]..], halfdepth, round)` | flat outline |
| `U(k, ..)` `Su(k, a, ..)` `In(k, a, ..)` | melt together, cut away, keep the overlap. k is how soft |
| `Of(f, r)` `Di(f, (x,y,z) => bump, most)` `Xf(f, [move], [turn], size)` | grow, bumps, move |

`P(shape, colour, options)`: `sk` takes a tint, `e` glows, `cl` 0..1 gloss, `m` metal, `cf: (x,y,z) => colour` a pattern, `cs: .5` finer cells for small parts, `nl` no outline, for flat details.

Budget: small 200 to 600 triangles, normal 600 to 1,500, a star up to 4,000. Something that stands on a map 30 times: 200 to 500. 1,000 triangles are about 7 kB.

## 2. Clean joins (this is where models fail)

"Clipping" here means: parts through each other, ragged colour edges, doubled or crossing outlines, slivers, holes.

- A detail on a surface (stripe, patch, rivet) is laid ON it: `In(.01, Of(body, .02), shape)` follows the body. Free shapes sink in by a third to a half and stand out by at least 1.5 % of the size of the model. Never flush.
- No two details cross. No part comes out at the other side of another.
- Dark holes (eye sockets, mouths, wounds) are a region of the shape they are in, last in its cut list. Never a thin dark shell on top, never a ball: a straight oval.
- A glowing pupil is a whole ball in front of the dark, not half sunk.
- A colour border is cut along the border, not painted over large triangles.
- Two skins on top of each other (a mask over a face, a blanket over a body) always shimmer and tear. Make one shape with regions instead.
- Glints, highlights and lashes on eyes read as glare. Keep to the eyes of the monkes (see `monke-outfit`).

## 3. Bake

```bash
cd tools && node export.js thing_<group>_<name>
```

`tools/node_modules` needs `three` and `meshoptimizer`. `thing_<group>_` bakes the whole group. Writes `src/things/<group>.data.js` and `js/data/thing_<group>.<hash>.bin`: never by hand. Things removed from the file go with the next bake.

It prints **`ragged N`** for each: how far the small mesh is from the sculpture seen from ten sides. **Under 2.5 is good.** Above: fewer and bigger details, `cs` for the small part, or more triangles.

Others are baked the same way: weapons `node export.js --pack <letter> <key>`, outfits `node avatars.js <name>`, gear of skins `node gear.js <letter>`, zombies from `tools/zombies/<name>.js`.

## 4. Look, hard

```bash
node dev/things.shot.js out.jpg <group>_<name>
```

Front, three quarter, side and back. `zoom=2`, `size=600`, `top=.6`, `with=monke` (somebody beside it), `city_lamp+city_lamp_head@0,3.2,0` to put pieces together. Look at seams from close by. What moves has to be looked at in motion: a clean walk pose says nothing about the bite.

Then in the game from the eye of a player, near and far, next to its neighbours.

## 5. Place

```ts
export const SCULPTS = ['city'];                 // packs this map wants besides the four that are always there
b.thing('city_lamp', x, y, z, yaw, size, tint);  // into the scenery batch of the map: no draw call of its own
const o = thing('city_lamp_head', tint);         // a mesh for what moves
m.root.add(crowd('city_tree', [[x, y, z, yaw, size], ...], tint)); // 20 and more of the same
```

- It is only looks. Collision stays in `m.posts`, `fix()` or the blocks, and has to fit what one sees.
- On breakable blocks the pieces hang on the blocks behind them and fall with them. Together they cover the blocks completely: no cube edge peeks out.
- Round next to square never fits. Give the blocks a true shape (`{ shape: disc(x, z, r) }`, see `src/maps/README.md`) with the same middle and radius.
- Do not measure a thing right after making it: packs come late. Do not dispose or change shared geometry.

## 6. Check

```bash
node dev/check.names.js
```
```bash
node dev/check.models.js only=<your files> <map>
```

Zero is the goal. Then `node dev/check.maps.js <map>` if collision or places changed. A new material of something that can be hit needs its word in `src/world/impact.ts` (metal, wood, glass ...), or it sounds like stone.

## Zombies

A kind is a body (`tools/zombies/<name>.js`), its build and motion (`src/zombies/bodies/<name>.ts` and a line in `index.ts`), and its facts at the END of `KINDS` in `src/zombies/kinds.ts`, because the order goes over the network. See the skill `zombies`.
