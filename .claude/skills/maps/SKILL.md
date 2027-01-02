---
name: maps
description: Add or change a map, arena, building, play area or prop of Monke Madness. Use for new maps, for places that are bad (spawns in walls, nets behind vehicles, circles off centre), cluttered or empty maps, sizes, loot and vehicles, round blocks, and models that do not fit what they stand on.
---

# Maps

Everything a map can have, with all fields, is in `src/maps/README.md`. Read it first. This page is about making a good one and about what was wrong before.

## Recipe in short

1. `src/maps/<id>.ts` with `match()` and, where it makes sense, `duel()`. Large ones have a folder beside it.
2. Name in `src/maps/list.ts`. Maps in `HORRORS` and `ZOMBIES` are left out of the random draw.
3. `node dev/check.maps.js <id>` until nothing is bad. Seconds, no browser.
4. `node dev/check.models.js <id>` and `node dev/check.round.js <id>`.
5. Play it. Then its picture: `node dev/pictures.js <id>`.

## A good map

- **One idea one can say in a word**, and something that happens there: icicles fall, the train moves, the volcano erupts.
- **Readable.** From any spawn one sees a landmark and two ways. Clutter was the most frequent complaint: fewer things, larger, with clear lanes at least 4 m wide. A beautiful corner nobody can walk through is worse than an empty one.
- **Height and holes.** Roofs to fling to, things to fall through, water or bounce pads.
- **Everything reacts.** Pumps and barrels blow up, tyres bounce, vending machines burst, bells ring, glass breaks. Somebody will shoot it: use `m.props`.
- **Sizes.** Small, medium and large come from the border alone (`G.mapSize`, `src/world/env.ts`): 8, 10 and 12 players (`CROWD` in `src/variants/list.ts`). Spawns, crates, power ups and vehicles have to work in all three.
- Large means large: a mode for running away needs distance, Zombies needs room to circle a horde.

## Places

Every mode puts its own things on every map. After a change walk through the list: spawns, crates, power ups, golden banana, vehicles, pads, goals of Monke ball, bases of the heist, circle of King of the tower, kart track, lava race course, jobs and hiding places of Horror.

- Goals and bases need the space in front free, without vehicles and buildings.
- A circle belongs to the middle of the tower, measured, not guessed.
- Vehicles and shop not next to each other: 8 m and more.
- The side of a place counts: a spawn looks into the open, a poster at the path.

## Blocks and models

- What breaks is blocks, what does not is a sculpted thing (skill `sculpt-model`). The same kind of object is the same model on every map.
- Square blocks against a round thing leave steps. Tell the plan its shape (`disc`, `ball`, `slant`, `shell`).
- A model on a roof, slope or wall has to touch it. Look from the side: floating lamps, sunk fences, furniture through a wall.
- `b.thing` on blocks falls with them. Anything that would hang in the air after a blast is a bug.

## Edges and floors

- Nobody gets out, and nobody climbs the border forever: walls of closed areas must throw climbers off.
- Shots stop at the floor, also at a thin balcony, and from a muzzle that is already under it.
- Two floors at the same height flicker. Keep 2 cm between them. Box floors have an underside that paints stripes on the ground: leave it out.

## Zombies and Horror maps

Gates, areas, jobs, lamps and hiding places: `src/maps/README.md`, and the skills `zombies` and `game-mode`. Every gate needs a way on the ground to the middle, and zombies must get wherever a player can stand for long, including the roof of the shop.
