---
name: sounds
description: Add, change or repair sound in Monke Madness - weapons, hits, weather, ambience, menus, music. Use when something is silent, sounds like static, is too quiet or loud, sounds the same as something else, plays twice, or goes on while paused.
---

# Sounds

Everything is made in code by Web Audio, except a few recordings of weather and nature in `js/audio/tapes`. Parts: recipes by name `src/audio/recipes.ts`, loudness and limits `levels.ts`, painting `paint.ts`, materials `impacts.ts`, skins and gun families `guns.ts`, music `music.ts`, loops `loops.ts`. The words for building a sound are in `src/guns/README.md`, chapter Building blocks.

## Nobody can check a sound by reading it

Numbers find silence, clipping and two sounds that are too alike. They do not say whether it is good. After every change to a sound: say that it has only been measured, and ask for ears.

## What works

1. **Something hard touches something, the thing answers, the room answers last.** `crack` or `blast`, then `struck('tin', ...)`, then a room. All in one `take`, so it costs one source and comes in three variations.
2. One idea that can be imitated with the mouth. Pitch, rhythm and length that nobody else has.
3. Gaps. Two clear moments are bigger than one long noise.
4. Something in the middle range. Small speakers play no bass: a pure deep boom is silence on a laptop.

## What does not

- **Noise through a filter is static.** Rain, wind, fire and sea made that way were rejected three times in the harshest words. Use a recording with a free licence (add it to `LICENSES.md`), or single drops. Never a hissy recording.
- One thin sound for many things. A mounted gun sounds like the real gun of its kind.
- The same sound for all skins. A skin changes the sound.
- Anything that moans, hums or loops for more than a few seconds in the foreground.

## Rules

- Every button makes a sound: `data-snd` (`press`, `open`, `back`, `equip`, `start`, `error`, or `none` when the action plays its own).
- Two sounds for one moment is a bug. Weapons that bring a landing sound silence the one of the material.
- Paused or in a menu: world sounds go quiet. Leaving a match stops every loop, in `reset()`.
- Skins stay within 2 dB of the plain gun, weapons within 3 dB of the middle (`limits: { loud }`).
- `play('unknown')` is silent without an error. After renaming, search for the name.
- Browsers start audio only after a first click or key.
- Each new name that comes often needs a limit in `levels.ts`, or twelve of them at once swallow the rest.

## Checks

```bash
node dev/check.sounds.js
```
```bash
node dev/test.ui.js sound
```

The first runs every sound with every skin and finds exceptions, which are only silence in the game. The second prints loudness, pitch and the closest pairs.
