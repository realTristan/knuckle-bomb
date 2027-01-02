---
name: monke-outfit
description: Add, change or repair a monke, avatar or outfit of Monke Madness, above all its face. Use for a new character, costume or skin of the body, for eyes, brows, mouths or headgear that look wrong, creepy or clipped, and for how an outfit is unlocked. Includes the eye recipe every monke shares.
---

# Monkes and outfits

A monke is `char` (fur, place in `CHARS`) and `fit` (outfit, place in `FITS`), both in `src/core.ts`. Both numbers are saved and sent: **add at the end, never move one.**

## A new outfit

1. Sculpt it in `tools/wear_av.js`: `NEW.<name>`, and its name in `ORDER_`. Same toolbox as `sculpt-model`. `both(s => ...)` makes left and right, `HEAD(x, y, z)` is a place on the head, moving parts get a bone.
2. Add the name to `NAMES` in `tools/avatars.js`, in the same order.
3. Bake: `cd tools && node avatars.js <name>`. About a minute. Writes `src/avatars.data.js` and `js/data/fits/*.bin`.
4. Last line of `FITS` in `src/core.ts`: `['Name', rank, { c: '#colour', top: 3.45 }]`. `c` is its colour on cards, `top` how high it is (for the name over the head).
5. Motion in `src/wear_av/*.ts` by the number of the outfit: at least `wink(B, t)`.
6. Look: `node dev/crew.shot.js out.png 0:<number>`, a close-up of the face, and **beside an ordinary monke**.

## The face: use the recipe

Every attempt to invent a new kind of eye came back as "creepy" or "scary". What people like is the face of the ordinary monkes, so a new character gets that one: `monkeParts` in `tools/forge.js`. Same size, place, pupil, lid and brow, moved out if the face is rounder. `NEW.bluemonk` in `tools/wear_av.js` shows how.

- White eyeball, a **big dark oval pupil** near the nose, eyes a little cross. That reads as friendly and cheeky.
- A heavy upper lid in the colour of the face cuts the top of the eye. This gives the confident look.
- Thick simple brows, slanted to the middle.
- One broad simple smile laid on the face, not cut into it.

What went wrong, each time in front of a player:

| tried | seen as |
|---|---|
| white glints on the eyes | glare |
| all dark eyes | black eyes, scary |
| ringed iris, lots of white all round | staring, creepy |
| a second face worn over the real one (wide open mouth on stalks) for a moment of fright | creepy, and it covers every face that is not the standard one |

So never lay a face over a face. Feelings come from the body: arms, lean, squash, a flip. The lids are bones and may blink.

## Joins

- Clothes are grown from the body (`Of(X.torso, r)`, `long(X, r)`), so they cannot dip into it while it moves.
- Headgear goes round the ears or replaces them. Look from behind and from above.
- Look at it running, climbing, falling, sitting in a vehicle, dancing and lying down, not only standing.
- First person arms are baked with it: check them with a weapon in the hand.

## Who gets it

One of these, as fields in the third entry of `FITS`: nothing (price on the reward road by `rank`), `pres` a prestige, `won` a goal in `src/trophies.ts`, `cre` a creator level, `beta` beta testers. See the skill `progress`. A locked outfit can be tried on in the locker.
