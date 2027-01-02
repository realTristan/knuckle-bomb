---
name: game-mode
description: Add or change a game mode, special match, chaos event, weather, match setting or Adventure level in Monke Madness. Use when a feature has to work across modes, when something is missing in one mode, when a mode leaves something behind, or for match settings and toggles such as upgrades off or random weapons.
---

# Modes, events and settings

| what | where |
|---|---|
| match, practice, duel | `src/rules/`, `src/duel/` |
| special matches: climb, team, heist, ball, potato, props, tower, boss, kart, lava, duo, trio | table `src/variants/list.ts`, one module each `src/variants/<id>.ts` |
| Adventure | `src/adventure/` |
| Horror, Zombies | `src/horror/`, `src/zombies/` |
| surprise events | `src/chaos/events/` |
| weather | `src/weather.list.ts`, `src/weather.ts` |
| settings of a match | `src/options.ts`, page `src/ui/options.ts` |

## A special match

1. A line in `list.ts`: name, one short sentence, time, `has` (what of the normal match it keeps: `ups` upgrades, `pows` power ups, `strk` streak items, `wild` events), `teams`, `bots`.
2. `src/variants/<id>.ts`. The contract is in the first comments of `src/variants.ts`; take the closest existing one as a model.
3. The host decides, everybody draws. Guests ask with `vq`.
4. `snapshot()` and `restore()` with everything a late joiner needs. `stop()` undoes everything it changed on players, `G` and the screen.
5. Poster: `node dev/pictures.js <id>`.

Ask of the idea: does something explode or go wrong within ten seconds? Is the goal clear without reading? Does everybody have something to do until the last second?

## The table: every feature against every mode

The most frequent complaint about this game was "works in X and not in Y". For a new mode fill the column, for a new feature the row. "No" is a fine answer when it is a decision and the screen shows it.

| | match | specials | 1v1 to 3v3 | Zombies | Horror | Adventure | practice |
|---|---|---|---|---|---|---|---|
| bananas for splats, shown as they come | | | | | | | |
| counts for rank, and it says so | | | | | | | |
| difficulty, and it pays more | | | | | | | |
| weapon upgrades, and their switch | | | | | | | |
| streak items, power ups | | | | | | | |
| weather, events, fog | | | | | | | |
| map choice, size, number of players | | | | | | | |
| bots play it, know the goal, do not cheat | | | | | | | |
| stats, goals, mastery | | | | | | | |
| results screen, next map, again | | | | | | | |
| reload, late join, host leaves | | | | | | | |
| blood, calm, colour blind, gamepad, touch | | | | | | | |
| mode card picture, help, hints | | | | | | | |

## Settings of a match

One button opens all of them. A new one is a line in `src/options.ts` with a default that changes nothing, shown only in modes where it does something, sent with the room so that guests see and get it, kept when the host changes.

## Nothing stays behind

`reset(G, mode)` of every module clears what it made: meshes, loops, timers, changed materials, CSS classes, forced weapons, player size. Two matches in a row, then the menu, then another mode: scene children and sounds as before. Events planned for later must ask whether their mode still runs.

## Bots

They know only what a player could know: a bot that finds a hidden player at once ruins Prop hide. They use the goal of the mode, drop what they carry, leave things a person needs, and get better with the level.

## Traps

- Something forced every frame (weapon, view, size) blocks the player from changing it. Set it once and give it back once.
- Big, small, frozen, in a vehicle, in water, downed, carrying: go through each for a new action. "When big I cannot shoot" was one missing line, and it was missing in five other places too.
- An effect that is over while the menu is open, or a match that ends while a dialog is up.
- Numbers shown must be the numbers that count: a share of a shared pot is not the whole pot.
