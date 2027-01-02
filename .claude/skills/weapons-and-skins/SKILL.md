---
name: weapons-and-skins
description: Add or change a weapon, melee weapon, streak item, weapon skin, bullet look, knockout show or weapon upgrade in Monke Madness. Use for anything about how a weapon fires, looks, feels, sounds or is drawn for others, and when a weapon is missing something another one has.
---

# Weapons and skins

The full recipes with every field stand next to the code. Read them first:

- `src/guns/README.md`: a weapon from name to sound
- `src/skins/README.md`: a skin from pattern to knockout

This page says what those do not: what gets forgotten.

## Files

| | |
|---|---|
| names of the first fifteen | `WEAPONS` in `src/core.ts` |
| everything later | packs `src/guns/<letter>.names.ts`, `<letter>.ts`, model in `tools/guns_<letter>.js` |
| melee: poses, what a swing hits | `src/guns/melee.ts` |
| mounted guns of vehicles | `src/guns/rides.ts` |
| firing, bursts, charge | `src/weapons/trigger.ts`, `hitscan.ts`, things that fly in `src/weapons/shots/` |
| first person view | `src/weapons/view.ts` and `view/` |
| skins | sets `src/skins/<letter>.ts`, order in `index.ts` |
| what a skin does to bullets, how it knocks out | `src/skins/ammo.ts`, `src/skins/ends.ts` |
| upgrades bought with bananas | `src/upgrades.ts` |

Keys of weapons and places of skins are saved and sent. Never rename or move one.

## A weapon is finished when every cell has an answer

Make this table for a new weapon, and for all weapons when one of them turns out to miss something. Most complaints were a hole in it.

| | |
|---|---|
| fires, holds, reloads, runs empty | and the trigger works the same held and tapped |
| hits | players, bots, zombies, the monster, vehicles, things, blocks, the floor from a balcony |
| own sound | recognisable with closed eyes, and a hit and boom of its own if it is special |
| own model in the hand | also the claws of a monster: no weapon without one |
| others see it | model, swing, muzzle, what flies, for a guest too |
| in the locker | Fire plays the real thing, melee too |
| when giant, tiny, in water, on a vehicle, in a closed Zombies area | |
| bots can use it | `bot` in its entry, distance, arc |
| Hardcore Zombies | ammo, crates |
| skins | bullets show, pattern fits its shape |
| a 1v1 | `duel` 0 far, 1 middle, 2 close, or left out |
| `hit` | the most one pull can do to one player. Too low: the guard throws out honest players |

## Feel

- Loud and chunky: recoil, a moment of stop on a hit, a shake that **falls off**. A shake added every frame goes to the limit and stays there: for something lasting use `fx.hum(v)`.
- Explosions are cartoon: flat bands, bold, smoke that thins out. Never realistic.
- Different, not stronger. Nobody at full health falls in under about .8 s, except by head shots.
- Boring is a bug. A punch that only punches, a streak item that only falls down, a slam nobody notices: give it something that blows up, bounces or flies.
- A heavy weapon uses the recorded idea of its family: mounted machine guns sound like the minigun, mounted rockets like the rocket launcher. A new thin sound for the same thing is heard as wrong.

## Traps

- Shots start at the tip of the gun. That point can be under the floor or behind a wall when you aim down: use `near` from the kit, it pulls the start back.
- A weapon that an event or mode forces into your hands every frame means nobody can switch. Give it once, as an extra.
- `s.v.copy(a).multiplyScalar(s.v.length())` reads the length after the copy. Keep the old length first.
- Melee weapons have sounds of their own for walls. The sound of the material waits a moment and stays silent then (`heard()` in `src/world/impact.ts`). A new weapon that plays a landing sound outside the kit has to call it.
- Skins bigger than the gun hide the target: `view` in the skin moves its pieces in first person.

## Checks

```bash
node dev/check.sounds.js
```
```bash
node dev/test.combat.js guns gunbots <pack>
```
```bash
node dev/test.skins.js <set> shots=out.png
```
```bash
node dev/guns.shot.js out.png <key>
```
