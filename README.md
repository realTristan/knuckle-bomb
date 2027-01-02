# Knuckle Bomb

**[Play it in your browser](https://realtristan.github.io/knuckle-bomb/)**

![The home screen, with a monke in a space suit in front of the city](docs/home.jpg)

A first person arena shooter for the browser. Cartoon monkes, eight maps that break, over 70 silly weapons from bee blasters to chainsaws, 50 gun skins and seven more that only ranks give. Most bananas wins. Play against bots, in the practice arena, or online with up to 8 people.

| | |
|---|---|
| ![A match on the beach](docs/match.jpg) | ![A 1v1 in the arena](docs/duel.jpg) |
| Matches with up to 8 | 1v1, first to 5 rounds |

There is also Horror: one monster with a chainsaw, everybody else runs and hides in the dark. And Zombies: hold out together against waves that keep growing. Drive, fly or take a speedboat, swim, and bounce on giant inflatables.

![The locker, with outfits and animated gun skins to unlock](docs/locker.jpg)

## Controls

WASD move, Space jump and hold for the jetpack, Shift slide or slam, mouse aim, left click fire, right click or V zoom, F or middle click fling yourself off walls, arrow keys look, E ride, Q power weapon, 1 2 3 or wheel to switch, Tab scores, Esc pause.

## Run it here

`node dev/serve.js` and open http://127.0.0.1:8080. There is no build step. Add `?net=local` and open several tabs to try online play without a relay.

## Put it on GitHub Pages

In the repository settings open Pages and set Source to GitHub Actions. Every push to `main` then publishes the game.

## Turn on online play

Online play needs the small relay in `relay/`, which runs on the free Cloudflare Workers plan.

1. In the Cloudflare dashboard create a Worker by importing this repository. Name `knuckle-bomb-relay`, root directory `relay`, deploy command `npx wrangler deploy`.
2. If the game is not on `https://realtristan.github.io`, change `ALLOWED_ORIGIN` in `relay/wrangler.jsonc`.
3. Put the address of the worker in `js/config.js` as `wss://...workers.dev`. In `index.html` add the same host to `connect-src` twice, once with `wss://` and once with `https://`. Push.

If the game says "Online play is not open yet", `RELAY_URL` is empty or `ALLOWED_ORIGIN` is not the address of your page. The browser console says which. "Online play is full for today" means the free daily limit is used up. Online play then stops until the next day and bots still work.

Stay on the free Workers plan and this can never cost money: when a free limit is reached Cloudflare stops answering, it does not bill. That is only true as long as you do not subscribe to the paid plan. Nothing in `relay/wrangler.jsonc` needs it.

To switch online play off, empty `RELAY_URL` again or delete the worker.

## Privacy and safety

Offline, the game talks to nobody but the website it is loaded from. Your bananas, what you unlocked, clothes, name and settings are saved in your own browser.

Online, your browser also talks to the relay. It sends your moves, shots, clothes, emotes, rank and name. Players never connect to each other, so they never see each other's IP address. GitHub and Cloudflare, which host the page and the relay, do see it, as any website host does. The relay keeps no log and no list of players. It counts connections for each address in memory, and while you are in a room it keeps a scrambled mark made from your address, so that somebody who was thrown out cannot walk straight back in. In a duel your seat is kept for ten seconds if your connection breaks. The mark goes when you leave, or when the room empties if you were thrown out.

There is no text or voice chat. Names can be typed (16 letters at most) or rolled, and everybody in the room sees them as they were typed: there is no filter for rude ones. Quick match only leads to public rooms with strangers in them. A room you make for friends can only be joined with its code, so share the link only with people you know: anybody who has it can come in. To leave, press Esc and then Leave.

Nobody checks who plays, and no computer in the middle decides what is true. The game refuses messages that make no sense, limits how much harm a player can do to what their guns allow, throws out players who never fall, and walks out on a host whose scores do not fit. In a 1v1 duel each side also checks every round the other one claims to have won, and leaves when it did not happen. A cheater can still aim perfectly, see through walls, dodge, move faster than allowed for short moments, or dodge some of the damage, and a host can still favour somebody a little or throw people out. The relay only accepts pages from your address. That stops other websites, not somebody writing their own program, and such a person could also use up the free day for everybody.

The game has explosions, flashes and shaking. Blood is off unless you turn it on. Shaking can be turned off in Settings, and the setting for reduced motion on your device makes flashes weaker.

## Tests

`node dev/net.test.js` plays a match between tabs (`duel` for the 1v1), `node dev/net.test.js real` does it with the full game. `node dev/relay.test.js <folder>` runs the relay itself on your machine without the internet, `node dev/line.test.js <folder>` breaks connections in a duel (`silent` for lines that die without closing), `node dev/bundle.js <folder>` makes a one script copy in `dist/`. Both need a folder outside the repository with `wrangler` (or `miniflare`) or `esbuild` installed. The `dev/test.*.js` files play the game in a hidden browser. The tests need Playwright.

## Credits

three.js, the fonts Bungee and Figtree, and recordings of rain by alex36917, waves by Luftrum, wind by felix.blume, crickets by Lisa Redfern and fire by ezwa. See `LICENSES.md`.
