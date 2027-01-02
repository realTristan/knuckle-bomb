---
name: testing
description: Test and verify Monke Madness in a hidden browser or in plain node. Use when running or writing tests, reproducing a bug, checking a fix, taking pictures of the game, or when a test fails and it is not clear whether the game or the test is wrong. Lists every check, how to drive the game by hand, and the traps that gave false results.
---

# Testing

Tests need Playwright. Everything runs on a local server that the scripts start themselves.

## Which one

| question | command | takes |
|---|---|---|
| does it start | `node dev/check.start.js 'match city,zombie stop'` | 20 s |
| will the deploy work | `node dev/check.site.js` | 20 s |
| maps: places, paths, breaking, mending | `node dev/check.maps.js <map>` | seconds, no browser |
| anything still made of plain shapes | `node dev/check.models.js only=<files> <map>` | seconds, no browser |
| names without a model | `node dev/check.names.js` | instant |
| blocks that should be round | `node dev/check.round.js <map>` | seconds, no browser |
| any sound throws | `node dev/check.sounds.js` | seconds, no browser |
| reward road, prices, broken saves | `node dev/road.check.js` | seconds, no browser |
| movement, aim, breaking, bots, 1v1 | `node dev/test.move.js [bodies aim input touch speed blocks wild bots duel reset]` | 1 min a half |
| weapons and damage | `node dev/test.combat.js [guns gunbots <pack> duels ...]` | 1 min a part |
| power ups and streak items | `node dev/test.power.js` | 1 min |
| vehicles | `node dev/test.ride.js [edge corner roof air city rubble traffic remote]` | 1 min |
| water, boats, inflatables | `node dev/test.sea.js [swim boats vinyl bots]` | 1 min |
| Zombies | `node dev/test.zombie.js [waves areas kinds down bots net]` | 1 min a part |
| Horror | `node dev/test.horror.js` | 1 min |
| things that react (pumps, tyres, vending) | `node dev/test.props.js` | 1 min |
| weapon skins | `node dev/test.skins.js <set> [shots=out.png]` | 1 min a set |
| every screen, by real clicks | `node dev/test.ui.js [part ...] [shots=folder]` | minutes, run parts |
| load, speed | `node dev/test.load.js`, `node dev/test.perf.js` | alone |
| two players, full game | `node dev/two.js match`, `zombie`, `duo` | 1 min each |
| messages only | `node dev/net.test.js [real] [duel]` | 1 min |
| the relay itself | `node dev/relay.test.js <folder with wrangler>` | 1 min |
| a line that breaks in a duel | `node dev/line.test.js <folder with wrangler> [silent]` | 1 min |

The first comment of each file says what it does and which parts it has.

## Browsers queue

`dev/run.js` lets three run at once, in places 0 to 2. `KB_SLOT=4` (5, 6) takes a place of its own. Do not start more than two or three: drawing is done by the processor here, and an overloaded machine fails tests by timeout. Split a long suite into parts and run two parts side by side. Speed is measured alone.

`KB_BUILT=1` serves the built page (what is live), otherwise sources are translated on the way, which starts slower.

## Driving the game

```js
const run = require('./dev/run.js');
run({ url: '?mode=match&map=city&skip=bots,chaos', w: 960, h: 540 }, async (page, errors) => {
  await page.evaluate(() => G.maps.go('zombie', 'stop'));
  await page.waitForFunction(() => G.mode == 'zombie' && G.time > 0);
  await page.screenshot({ path: 'out.png' });
});
```

- `G` is on the page only when it runs on this computer. On the live page it is not, so a console command for a player has to go through `localStorage`.
- `run()` waits for the menu, not for a match. Wait for `G.mode` and `G.time` yourself.
- Frames are few here. For anything about time, take over the loop and step it: `H.run(seconds, fps, each)` in `test.move.js`, `T.step` in `horror.page.js`. A minute of play then takes a second or two.
- Useful: `G.self()`, `G.players`, `G.bots.fill(n)`, `G.weapons.give(p, key)`, `G.rules.hit(p, dmg, {...})`, `G.world.blast(p, r, seed)`, `G.world.setState('city')` (everything whole), `G.send('zbreak', { n, until })` (jump to a wave), `G.leave()`.
- Two players without a relay: `?net=local` in two tabs of one browser.

## Before you believe a result

**A failure.** Ask in this order:
1. Was the machine busy? Run it alone.
2. Is the test stale? It may expect an older number of players, another map, a screen that moved. Name the map in the address (`?mode=match&map=city`): without it a random one comes, and a test written for the city fails differently every run.
3. Was the place bad? A target inside a building, a tyre set off by the next barrel.
4. Only then the game. Make it happen in a small script before you change anything, and show that the same script passes after.

**A pass.** Look for the `pass` lines. A test with a syntax error, one that timed out, or one whose output was cut off prints no `FAIL` either. Some scripts end with 0 whatever happened.

**A picture.** A page that looks right may still refuse typing, clicking or Esc. A text box must be typed into, a dialog opened and closed twice. Take the picture after the opening animation, or everything seems to be a few pixels off.

## Pictures

| of | command |
|---|---|
| sculpted things | `node dev/things.shot.js out.jpg <group>_<name>` |
| monkes and outfits | `node dev/crew.shot.js out.png 0:<outfit>` |
| weapons in the hand | `node dev/guns.shot.js out.png <key>` |
| weapons on a sheet, with skins | `node tools/sheet.js out.png '{"items":[{"gun":"lemon","skin":3}]}'` |
| knockout shows | `node dev/ends.shot.js out.png <skin>` |
| maps | `node dev/map.shot.js folder <map>`, without a browser `node dev/view.js` |
| every block building | `node dev/blocks.shot.js folder <map>` |
| Horror, with the screen | `node dev/horror.shot.js folder <map>` |
| the stored ones of the game and the README, put in place | `node dev/pictures.js [name ...]` |

After changing how something looks, take its stored picture again (mode cards, map cards, dance cards, README). Old pictures on cards are noticed.

Open every picture and look at it: near, far, from the side, and next to the thing it has to match.

## What to test with two players

See the skill `online`. Whatever a feature does, ask how a guest sees it, somebody who joins late, and the new host after the old one leaves.
