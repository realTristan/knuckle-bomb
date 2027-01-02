---
name: zombies
description: Work on the Zombies mode of Monke Madness - waves, kinds, bosses, hounds, areas, shop, traps, escape, Hardcore, going down and getting up, helpers. Use to add a zombie or an area, when a wave does not end, zombies get stuck, the shop misbehaves, guests see something else than the host, or to jump to a wave for testing.
---

# Zombies

Players and helping bots (bots fill up to 4) hold out against growing waves, a boss every fifth. Two maps: `stop` (Last Stop) and `subway` (Deep Line), each with a middle and eight areas that open with the waves. Later one can work for an escape, or stay.

## Who does what

| file in `src/zombies/` | |
|---|---|
| `waves.ts` `director.ts` | what comes when |
| `kinds.ts` | numbers of each kind, in an order that goes over the network |
| `brain.ts` `horde.ts` | walking and attacking, host only |
| `moves.ts` `moves2.ts` and `.fx.ts` | special attacks |
| `bodies/` `look.ts` `look2.ts` | drawing |
| `bosses.ts` `hound.ts` `lobs.ts` | bosses, dog waves, things thrown |
| `damage.ts` `deaths.ts` `downed.ts` | hurting, falling, getting up |
| `shop.ts` `shop/` | the machine, purse of a run, traps |
| `areas.ts` `secret.ts` `escape.ts` `escape/` `hardcore.ts` | |
| `sync.ts` `state.ts` | the network, the one state |

Areas open at waves 2, 4, 6, 8, 10, 12, 14 and 16. Last Stop: Motel, Junkyard, Playground, Graveyard, Circus, Amusement park, Power plant, Hospital. They are plots `at` a place around the middle, each in its own file below `src/maps/<map>/`. Which are open follows from the wave alone, nothing is sent.

## A new kind

1. **Idea**: silhouette, walk, what it does to you, what you do against it. It differs from all others in at least two of them. No recolour, no "bigger".
2. **Body** `tools/zombies/<name>.js`, its parts named `zombie_<name>_arm` and so on, baked with `cd tools && node export.js zombie_<name>_`. Skill `sculpt-model`. Separate pieces only where something turns.
3. **Motion** `src/zombies/bodies/<name>.ts`, entry in `bodies/index.ts`. Use the helpers of `bodies/util.ts`: feet follow the ground, look down and up.
4. **Numbers** at the END of `KINDS`. `area` keeps it back until that area is open. Raise `PROTOCOL`.
5. **Look at the motion**: walk, run, bite, special, hit, death, crawl. Nothing may come through its skin.
6. Sound of its own, a death worth seeing, and a place in the waves.

## A new area

Own file, `{ name, wave, box, gates, spawns, crates, power }`. At least as big as the middle feels, one landmark seen from far, its own traps or ride, things that react. Gates with a way on the ground. The passage and the sign from the middle have to be obvious, with an arrow or a beam when it opens.

## Rules that came from playing

- **Say what to do by pointing**: beam and arrow at the next thing, a mark over what can be used, arrows to the last few zombies so nobody searches for ten minutes.
- **The shop** stops the player, frees the mouse, closes with X and Esc. **E does not close it.** It looks and works the same in the break and during a wave.
- **No safe place.** Roof of the shop, border walls, ledges, behind a vehicle. Zombies climb at most 9 m and give up after a while when stuck: then they come back at a gate.
- **Anything a bot picks up** must be given back, or used, or dropped. Otherwise the escape cannot go on.
- Streak items and weapons work in opened areas too. Every area check asks `shut(x, z)`, not the old border.
- Splats pay bananas like in every mode, harder levels pay more, helpers play better there.
- Paused: moaning goes quiet.
- A shared life of the wave: when the last one is out of reach, the wave must still end.

## Testing it

Jump to a wave, in the console on your own computer:

```js
G.send('zbreak', { n: 8, until: G.time + 5 });
```

```bash
node dev/test.zombie.js waves areas
```
```bash
node dev/two.js zombie
```

Parts: waves, areas, kinds, down, bots, net. Look at waves 1, 5, 10, 16 and 25: number on screen, frame time, can one still read it. Then as a guest who joins at wave 9: the areas are open, the right shop, the right purse.
