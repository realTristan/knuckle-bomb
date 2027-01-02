---
name: performance
description: Keep Monke Madness fast on weak laptops and quick to load. Use when the game stutters, loads slowly, gets slower over a session, for new effects, crowds or maps, before adding anything to the first load, and for loading screens.
---

# Speed and loading

Target: 60 frames on a laptop with built in graphics, and a menu one can press within a few seconds on a slow line.

## Measure first

```bash
node dev/test.load.js
```
```bash
MAP=sea node dev/test.perf.js
```

Alone, nothing else running: times swing by half otherwise. Drawing is done by the processor here, so frames per second mean nothing. Count draw calls, triangles, time of scripts and garbage. To find the cause, switch parts off (`?skip=bots,chaos,audio`) and compare.

## Where the time went before

| cause | cure |
|---|---|
| one mesh and material for each small thing | the scenery `Batch`, `crowd()`, instancing |
| a new material or geometry while playing | one shared, colour as a tint. A new kind of material stops the game while the shader is made: show it once behind the curtain |
| new vectors and arrays in loops | temporaries of the module |
| work for what nobody sees | ask for distance and view: parked boats, zombies behind a wall, dancers in a closed lobby |
| pictures of the locker all at once | `lazy()`: drawn when they scroll into view, a few a frame |
| saving on every splat | save at the end, and when the page is hidden |
| a shadow pass for everything | few casters, still ones drawn once |
| things left from the last match | `reset()` of each module, see the skill `game-mode` |

Long frames are cut into steps of the game (`step()` in `src/main.ts`), so a slow machine plays slower pictures, not slower time. The picture gets coarser by itself before it gets slow.

## Loading

- The first load is what the menu needs. A mode, map, pack of weapons or skins is fetched when it is picked, and quietly ahead when the line is idle (`src/download.ts`, `src/assets.ts`, `src/things.ts`).
- `node dev/build.js` prints how many files and kB come at the start. Look at that number before and after: a static import of a big part pulls all of it in.
- What a mode shows in its first second is named in `atOnce` (`src/loading.ts`), and the curtain waits for it. Everything else may come late and has a stand in.
- Every wait shows something at once, has a limit, tries again and offers a way back. Nobody waits forever for a file that will not come.
- Sounds are made on first use, which can hitch: warm up the ones of the weapons in hand.

## Budgets

Small thing 200 to 600 triangles, hero 4,000, a monke about 14,000 points once. Twelve players, twenty zombies and a falling house at the same time is the case to measure, not the empty map.
