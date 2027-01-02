---
name: online
description: Online play of Monke Madness - messages, host and guests, joining late, lost lines, the relay on Cloudflare, cheating, privacy. Use when adding a message or anything a guest must see, when two players see different things, when joining fails or someone is thrown out, and for changes in relay/ or to the limits of the free plan.
---

# Online

Players in one room send messages through a small relay (`relay/worker.js`, a Worker with one Durable Object per room). No game server, no database. One page is the **host**: it runs the rules, bots, zombies and events. Everybody else draws what it says and owns only their own body.

## Fixed decisions

- **No peer to peer (WebRTC).** It shows players each other's address.
- **Nothing that can cost money.** The free plan stops at its limit and bills nobody. No card, no paid product.
- No log, no list of players. An address is only kept as a scrambled mark while a room exists.
- No old versions: both sides have the same `PROTOCOL` or the page says "Refresh the page".
- Do not rename the Durable Object classes or their bindings in `relay/wrangler.jsonc`. Cloudflare keeps old labels; leave them.

## A new message

1. A rule in `src/net/schema/match.ts`, `horror.ts` or `zombie.ts`: every field checked, every number with a range, every list with a length. A field without a rule is thrown away silently.
2. Who may send it: `src/net/schema/rooms.ts` and the guard in `src/net/guard/`.
3. `G.on('name', f)` and `G.send('name', d)`: `send` also calls it on your own page. `G.local` stays here.
4. Who joins later: state in `snapshot()` and `restore()`.
5. Raise `PROTOCOL` in `src/net/schema.ts`.
6. `node dev/net.test.js` and `node dev/two.js match`.

Keep it small: positions with `arr()`, ids and seeds instead of results. Everything random that all must see the same comes from `rng(seed)` with the seed in the message. Something that repeats every frame does not belong in a message.

## Five people look at every feature

| | ask |
|---|---|
| the host | works alone with bots |
| a guest | sees it, hears it, can do it. Who decides: the host, or the owner of the body |
| somebody who joins in the middle | gets it in the snapshot: open areas, wrecks, decoys, walls, zones, who is big |
| the new host when the old one leaves | has the whole state, timers go on, bots move over, nothing starts twice |
| somebody whose line breaks for 5 s, or whose tab is hidden | comes back to the same place, with the same score |

The bug is nearly always in the last three.

## The relay

- Free plan: 100,000 requests a day, 20 messages count as one. `RELAY_V` in `src/net/transport.ts` and `VERSION` in `relay/worker.js` go up together.
- It drops whoever is silent for 9 s. Browsers slow hidden tabs down to a tick a minute, so a worker (`src/beat.ts`) keeps the clock, and the job of host is handed over.
- Two connections for each address in one room: a third player in the same home gets "That room is full".
- It only accepts pages from `ALLOWED_ORIGIN`. The page only talks to hosts in the CSP of `src/index.html`. A new address needs both, and `RELAY_URL` in `src/config.ts`.
- Access or Zero Trust in front of the worker locks all players out.

## Cheating

The save is in the browser, so anybody can give themselves anything; see `docs/RELEASE.md`. What the guard does: refuse nonsense, cap damage by what a weapon can do (`hit`), throw out players who never fall, leave a host whose scores do not fit. It must never hit honest players: a new weapon with a wrong `hit`, a shared boom, a lag spike. When somebody is thrown out of a test, look at the guard first.

## Names from others

Anything typed by a person is checked for length and letters and only ever set as `textContent`. Names are shown as typed.

## Testing

```bash
node dev/two.js match
```
```bash
node dev/net.test.js real
```
```bash
node dev/relay.test.js <folder with wrangler>
```

`?net=local` connects tabs of one browser without the relay. Hidden tabs are slow there too: put them side by side. This never proves the real relay: after a change to it, two people on two lines have to play once. Say that it was not tested if it was not.

Worth playing by hand with two: guest drives into water or lava, joins after a vehicle blew up, joins during results, Back while joining, line off for 5 s on a phone, host leaves with bots in a boss fight, vote for the next map, second match in the same room.
