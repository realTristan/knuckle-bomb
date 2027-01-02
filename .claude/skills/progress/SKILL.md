---
name: progress
description: Bananas, unlocks, ranks, prestige, seasons, win rewards, creator and beta rewards, upgrades, stats and the save file of Monke Madness. Use when adding something to unlock, deciding who owns what, changing prices or rank points, adding a field to the save, or when something was unlocked that should not be.
---

# Progress and the save

Bananas are the only currency. Everything pays them: splats, wins, waves, escapes, harder bots pay more.

## One question, one answer

`owns(kind, key)` in `src/road.ts` is the only place that says whether something is yours. Every screen, bot and mode asks it. Never compare ranks or counts somewhere else.

| how it is earned | mark on the piece | file |
|---|---|---|
| bananas, in the order of the reward road | `rank` 1 early to 100 late | `src/road.ts` |
| a rank, once reached | `tier` 1 to 7 | `src/ranks.ts` |
| prestige | `pres` | `src/prestige.ts` |
| wins in Zombies and Horror | `won` | `src/trophies.ts` |
| a season | its own list | `src/season.ts` |
| creator levels | `cre` | `src/creators.ts` |
| having played the prototype | `beta` | `src/beta.ts` |
| mastery of a weapon | gold | `src/mastery.ts` |

Whatever is earned by doing is never sold, never on the road and never opened by any unlock-everything switch. When you add a new way to earn, check both: that the switch does not open it, and that switching it off again takes back only what it gave.

## A new piece

1. At the END of its list. Places in lists are saved and sent.
2. One mark from the table.
3. It can be tried on while locked, and its card says in a few words how to get it.
4. It looks worth it: the harder to get, the more it moves.
5. `node dev/road.check.js`, and with `table` to see the whole road.

Rewards mix kinds: never two of a kind in a row, all kinds early, prices only go up.

## Ranks

One rank, from Wood III to Kong. The first few go quickly, each later one takes longer, and losing costs more up there. What counts is shown where one picks the mode. Nobody gains by playing alone against an empty chair: a room without an opponent gives nothing. Prestige starts over from Kong, up to X.

## The save

`localStorage`, key `monkemadness`, `G.save.data`. Defaults in `src/core.ts`, checks in `src/ui/save.ts`.

- **A new field has to be in `cleanSave`,** or it is gone at the next start. Most "it forgot my ..." bugs were that.
- Anything in there may have been typed by hand or come from a transfer code: check type, range and length. A broken save must never stop the game from starting.
- `G.save.write()` after a change a player made, not in the middle of play.
- "Start over" clears everything but the beta mark.
- No migration code while this is a prototype.

What happens to all this at the full release is in `docs/RELEASE.md`.

## Show it

How many bananas one has is always on top of the menus. What one earned is shown at the moment it is earned, in every mode, and added up at the end. New things are announced once, with a picture, and can be put on right there.
