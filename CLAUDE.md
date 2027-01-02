# Monke Madness

First person browser game with cartoon monkes, breakable maps and silly weapons. TypeScript, three.js 0.160, no framework. Live at https://realtristan.github.io/monke-madness/, released by every push to `main`.

`CONTRACT.md` says how the parts fit together. The first comment of each file says what it does, who calls it and what to be careful with: read it before you change the file, and keep it true.

## Commands

| | |
|---|---|
| play it here | `node dev/serve.js`, then http://127.0.0.1:8080 |
| types, lint | `npx tsc --noEmit`, `npx eslint --quiet src` |
| build, the result is committed | `node dev/build.js` |
| does it start | `node dev/check.start.js 'match city,zombie stop'` |

## How we work

1. **Release when it is ready, test afterwards.** The only check before a release is that the game starts. Finished parts go out one by one.
2. **No tunnel vision.** A reported problem is one example. Find the pattern and fix all of it: every mode, map, weapon, screen.
3. **Nothing half done.** A feature has a model, a sound, an animation, its place on phones, for guests and for bots, and a tooltip where there is only a picture.
4. **Goofy and cool, for 16 and older.** Explosions, chaos, something always happening. Never childish, never dull.
5. **Calm screens.** Few words, drawn icons, no emojis, no dashes as decoration, nothing overlapping.
6. **Original designs only**, sculpted, never boxes glued together.
7. Say what was not checked.

## Keep to

- No support for old saves or old versions while this is a prototype.
- No peer to peer, nothing that costs money, nothing private in the repository.
- Lists whose places are saved or sent (skins, outfits, zombie kinds, weapons) only grow at the end.
- `*.data.js`, `*.gear.js`, `js/app`, `js/data`, `app-*.css` and `index.html` in the root are made by tools.
- Comments say why, in plain words. No files over 400 lines, one job each.

## Skills

In `.claude/skills/`. Read the one that fits before you start.

| | |
|---|---|
| `release` | ship it |
| `testing` | every check, driving the game, results that lie |
| `review-sweep` | big reviews and bug hunts |
| `ui-style` | screens, buttons, words |
| `sculpt-model` `monke-outfit` | models, faces, clean joins |
| `weapons-and-skins` `sounds` | |
| `maps` `game-mode` `zombies` | |
| `online` `performance` `progress` | |

## Changes to lib/three.module.min.js

It is three.js 0.160 with two changes of our own. Carry them over when it is replaced:

- `compileAsync` skips a material that was disposed while it compiled. The original throws on it.
- `kbSig`, `kbMemo` and `kbKeep` remember the shader key of a material for each kind of object that uses it. The original builds the key again at every switch between a mesh and an instanced mesh, many times a frame. A new fact that changes the shader belongs in `kbSig`.
