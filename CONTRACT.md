# Monke Madness: how it fits together

A first person arena shooter in the browser. Cartoon monkes, maps of breakable blocks, silly weapons, something always happening. TypeScript as plain ES modules, three.js 0.160, no framework, no game server, no database. It has to run well on a weak laptop with built in graphics.

- Sources are in `src/`, the page in `src/index.html`. `node dev/build.js` makes what goes live: `js/app`, `js/beat.js`, `app-<hash>.css` and `index.html` in the root, all committed. `node dev/serve.js` plays the sources without a build.
- `src/core.ts` has `G` (everything shared hangs on it), players, names of weapons, skins and outfits, and the save. `src/main.ts` starts the parts and runs the loop. `src/assets.ts` and `src/things.ts` fetch models. `src/toon.ts` has the material.
- The first comment of each file says what it does, who calls it and what to be careful with.
- How to do things step by step (release, test, sculpt, screens, maps, online and more): `.claude/skills/`. Recipes with all fields: `src/guns/README.md`, `src/skins/README.md`, `src/maps/README.md`. From prototype to full release: `docs/RELEASE.md`.

## Rules for everything one sees
- Flat cartoon light with a bold ink outline. Explosions are chunky flat puffs (`FX` in `src/toon.ts`), smoke thins out as it fades. Never realistic.
- Colours in `PAL` and as CSS variables. Fonts Bungee (titles) and Figtree.
- No emojis, no dashes as decoration, no typed characters as icons: icons are drawn (`src/icons.ts`).
- Labels of a few words. Never explain the technology in the game.
- One screen open at a time (`G.screen`), nothing overlaps, from 1280x720 down to 667x375 and 390 wide.
- Every button makes a sound. Right click opens the menu of the game (`src/rightclick.ts`), never the one of the browser.

## Conventions
Metres, y up, map centred on 0,0, playable x and z within the half size of the map (`G.world.bounds`: 44 or so on normal maps, 92 on the large ones of Zombies), ground y=0. `G.grav` is gravity right now, `G.air` the map's own. Monke: feet at p, 2.9 tall, radius .62, eye 2.3. Yaw 0 faces -z, forward = (-sin yaw, 0, -cos yaw); positive pitch looks up. Monke meshes face +z in model space, so mesh.rotation.y = yaw + PI. Weapon meshes point along +z. Colours on voxels are instance colours.
Each module: `export function init(G)`, optional `update(G,dt)`, `reset(G,mode)` (mode match|practice|duel|horror|menu; must clear everything it spawned). `dt` is 0 during hit stop; `G.raw` is real frame time. Use pools and instancing, no allocation in hot loops, no per-frame geometry or material creation, dispose what you drop.
Every random thing all clients must agree on uses `rng(seed)` with the seed in the event.

## Module APIs (attach in init)
- `G.input` = {fwd,strafe (-1..1), jump, jumpHit, jet, slide, fire, fireHit, alt, altHit, use, useHit, reload, emote, lookX, lookY (consumed each frame), locked, lock(), unlock(), rumble}. Keys: WASD, Space jump and hold for jetpack, Shift or Ctrl slide/slam, LMB fire, RMB fling arm/alt, E use vehicle or crate, Q power weapon, 1 2 3 and wheel, Tab scoreboard, Esc pause. Works when pointer lock is refused (drag or mouse position steering fallback).
- `G.world` = {ground(x,z,y) highest floor at or below y; collide(p,r,h,v) moves p out of solid, edits v, returns {ground,wallN|null,ceil}; ray(o,d,max) -> {t,p,n,kind:'block'|'floor'|'bound',b}|null (fast DDA over a voxel grid); solid(x,y,z); blast(p,r,seed) breaks blocks, drops unsupported ones, returns count; chip(hit,n); spawns:[V], crates:[V], spots:{name:V}; pads (bounce pads) handled in player via world.pads [{p,r,up}]; state() / setState(s) compact string of broken blocks for late joiners; replenish: building damaged and then left alone 12 s regrows block by block from the bottom with little pops, never closes on a player; flatten(seed) for the nuke; ice(on), slick(p) ice under p, hazard(x,y,z,t) what bites there, setFloor(k)}. Maps are files in js/maps, see src/maps/README.md. `G.maps` loads them, `G.mapId` is the one being played. `G.maps.behind()` is the map behind the menus: a random one at first, after that the one you come from (a random one after practice), `?bg=sea` picks one.
- `G.fx` = {explode(p,r,o) cartoon blast visuals; puff(o), smoke(o), cube(o), spark(o) pooled particles; ring(p,R,d,c,flat); splat(p,c,s); tracer(a,b,c,w); muzzle(p,dir,s); shake(v); punch(v); pop(txt,p,size,colour,big) world text drawn on #fx; hitmark(head); flash(c,a); banana(p,n,toId) banana shower that flies to a player; confetti(p); crosshair spread in fx.spread}. fx owns the #fx canvas and adds camera shake after player sets the camera (fx runs its camera part in `fx.camera(cam)`, called by player at the end of its update).
- `G.audio` = {play(name,{p,vol,pitch,own,w}) positional, w = gun behind a hit or reload; ui(name) for hover|press|back|open|equip|error|start; unlock() on first gesture; setVol(); intensity 0..1 music heat}. Names: every weapon key, plus boom hit head swell pop yell coin whistle piano tap win lose land jump jet slide fling rebuild crate hurt low countdown siren chaos engine cannon honk splash ice bubble disco toast bees mine crown levelup.
- `G.player` = local first person body: {fling(), knock(v), view:{recoil,punch}, teleport(p,yaw), zoom}. Sets self.p v yaw pitch ground jet, moves cam, footstep sounds. Movement is monke tag spirit made for mouse and keys: bunny hops, grab a wall and fling off it, wall climb, jetpack with fuel, slide that keeps speed, ground slam. First person arms/gun mesh belongs to weapons.
- `G.weapons` = {defs, fire(player,dir) used by bots too, select(k), list, explode(p,r,dmg,by,w) the one true explosion: sends 'boom', projectiles, give(player,power)}. Draws first person gun with skin and recoil. The core weapons are in src/core.ts, the others in the packs src/guns/<letter>.ts (src/guns/README.md). What is swung shares src/guns/melee.ts: poses, what a swing hits, its streak.
- `G.vehicles` = {list, enter(player), exit(player), spawn(kind,p), of(playerId), KINDS: buggy, tank, chopper, boat}. A boat knows only water: it floats at `deep` (or `sea`), blocks and posts are walls to it, bots follow `m.lanes`. None in duel or horror.
- `G.powers` (src/powerups.ts, kinds and ranks in src/powers.ts) = {items, allowed() kinds the host may put down, has(p,kind), hidden(p), haze(p), defend(target,by,dmg)}. Host sends pow{i,id,g,k,p,t}: slot i now holds kind k at p in t seconds, and player id took g that was there. p.up = {kind: end}, p.soak = shield left; hurt carries it as s. Maps give places in world.spots.power.
- `skinOf(look, w)` = the skin on gun `w`; `look.skins` holds one for each of `GUNS`, `look.skin` is the last picked.
- `G.monkes` = visuals for every non-self player (and self when in third person or dead): {get(id), flash(id), pose(id,name), nameplate}; death swell then pop; outfits, hats fly, weapon in hand, status looks.
- `G.bots` = {fill(n), remove(id), dummies}. Bots are normal Players with `bot: true`, run by the host.
- How good bots are is the player's pick, `G.save.data.set.bots` easy|medium|hard (medium changes nothing). Read it through `level()` of src/bots.ts (`LEVEL` factors); the host's counts, `lobby` carries it only for guests to see (`G.net.room.level`, `G.net.setLevel()`).
- `G.rules` = {hit(target,dmg,{by,w,head,dir,knock}) the one true damage call; addScore(id,n,why) host only; leader(); respawn(p); ranks() sorted list; feed:[...]; results}.
- `G.chaos` = {next:{k,n,at}, active:{k,n,end}|null, start(k), list, pause}.
- `G.ui` = screens home, join, settings, pause, results, HUD, scoreboard; {toast(txt,c), banner(txt,sub)}.
- `G.locker` = {active, open(), close()}. G.screen=='locker'. Above 16 guns or skins the locker shows headings: `WEAPONS[k].g` names the group of a gun (the list is KINDS in src/locker.ts). Fire shoots the gun on show, and your monke can be hit (`target`, `struck`).
- `G.net` = {host(pub),join(code),quick(),leave(),broadcast(t,d),to(id,t,d),status,code,peers}.
- Online rooms: a private room waits in a lobby (`G.net.room`) until its host calls `G.net.start()`, a random one until a second player comes. The code stays in the address bar, so loading the page again leads back in. Local events: `net` {status,why}, `lobby` (something in it changed), `who` {name,what: joined, left or host}. A hidden tab goes on through src/beat.ts and hands the job of host to somebody who is looking; a new host waits 0.7 s (`G.net.settling`) before it decides anything in a duel. `PROTOCOL` in src/net/schema.ts goes up with every change to messages or to the lists they point into.

## Events: G.send(t,d) = here and every client, G.local = here only. Plain JSON, positions as arr(v)
ready, started, left, screen{s}, resize, gone{id} (local)
join{id,...} local when a Player is added | shot{id,w,o,d,s:seed,x} visual for remote clients | hit{to,by,dmg,w,head,dir,k} handled ONLY by the target's owner, who changes hp, then sends hurt{id,by,dmg,head,hp,p} (everyone: flash, numbers) | die{id,by,w,head,p,dir,f} sent by the target's owner once | spawn{id,p,yaw} | boom{p,r,w,by,s} visuals + world.blast on all clients; damage is computed by the client whose player fired, via rules.hit | status{id,k,t} sent by target's owner | score{id,n,why,p} host | rebuild{b,s} host | chaos{k,at,s} warning, chaosgo{k,s}, chaosend{k} host | crate{i,p,k}, take{i,id} | golden{id|null,p} host | over{ranks} host | veh{...} vehicles own | emote{id,k}
Scoring (rules, host): the score is bananas and there is no other currency. Splat +5, headshot +2, splatting the leader +10 (crown), two at once +2, every third splat without falling +3, assist +2, crate or power up +1, every 40 blocks blown up +1 (5 at most), holding the Golden Banana +1 a second. First to 150 or best after 5:00. What you collect is what you take home (`G.save.data.bananas`, spent on the next piece of the reward road or on weapon upgrades), plus finish and place at the end, and 1v1 rounds and wins. Chaos every 45 s. Respawn 2.5 s. Streak meter: fills with splats and damage, 100 = one of your streak items on Q.
Streak items (weapons with `power:1`: three in the core, three in src/guns/g.ts with the nuke launcher): the meter picks from `road.streaks()`, yours less `G.save.data.streaksOff` (switched off in the locker, one always stays); bots keep all.
Reward road (src/road.ts): one mixed list with one price curve. `owns(kind, key)` is the only answer to what is yours, `G.save.data.own` keeps it. New guns, skins, outfits, power ups and streak items join by their `rank` (1 soon, 100 late). `G.rules.powers()` = kinds of power ups that may lie about. Screens: src/rewards.ts and road.css. `node dev/road.check.js table` prints it.

## Only looks, nothing sent
- A skin (src/skins/README.md) also changes what a gun fires (src/skins/ammo.ts, by the name of the skin) and how a knocked out monke goes (src/skins/ends.ts, `WHO` by the number of the skin, the skin on the killer's weapon counts). Seven more have `tier` 1..7 in place of `rank`/`need` (src/skins/h.ts): only that ranked rank unlocks them, and `ORDER` puts them last.
- Blood (`G.save.data.set.blood`, off at first) is red drops and splats in src/fx.ts, on the own screen only.

## Duel: competitive 1v1 (G.mode 'duel')
- Two players in one small walled arena (every map has its own, see `duel()` in src/maps/README.md). About 26 by 34 m, high walls nobody can leave, breakable cover: thin walls, some with windows, low blocks, a centre platform with a tunnel under it. Exactly fair: 180 degree rotational symmetry. Spawns at opposite ends facing in.
- First to 5 rounds, win by reaching 5. Round 75 s. A splat wins the round; at time out the one who dealt more damage wins, equal damage replays (at most twice, then a coin both can see). 3, 2, 1, Go with players held still, then 1.2 s of slow celebration, arena fully rebuilt, sides swapped each round.
- Same weapons for both: each round both get the same 3 weapons, drawn by seed from a fair pool (no power weapons). Full health and ammo each round, health does not regrow. No chaos, crates, golden banana, vehicles, banana meter or spawn protection. Jetpack fuel halved.
- Scores: rounds won as pips, never bananas. HUD shows both names, pips, health of both, round clock. Counts for stats: splats yes, a duel win counts as one win.
- Against a bot (picks up your level) or a person. Online rooms have a kind, 'match' or 'duel', fixed when made; a duel room holds 2. Quick duel never mixes with quick match. If the other person leaves you win, then back to the menu or wait for a new one. Aim help is allowed in both; the other side does not see it.
- State lives in G.rules.duel = {round,best:5,wins:{id:n},t,phase:'ready'|'fight'|'end',load,seed,dmg:{id:n}}; the host drives it with events duelround {n,seed,at} and duelend {n,win,why}, schema validated, host only.

## Zoom for every gun
Hold right mouse (or V, or the touch or gamepad aim button) to zoom; trackpad: V toggles. Fling is F (also middle mouse). Sniper: real scope, strong zoom. Every other gun: no sight, the view eases to about 1.35x, gun pulls in to the centre, spread down about 45 percent, a little slower to walk, crosshair closes up. Thrown and melee ones zoom lightly without a spread change. G.player.zoom 0..1, weapons own defs[k].zoom {fov, spread, move}. Sliding, flinging and slamming cancel it.

## Swimming (every map with `deep`, src/world/water.ts)
- `G.world.map.deep` is the height of the surface. `wet(p, c)` says whether a body swims, `swim(p, c, dt, x, z, up, hurry)` moves it, for src/player.ts and src/bots/body.ts alike. `p.move` is 'swim'. Everything else may ask `G.world.float(x, z, y)` instead of `ground` to lie on the water.
- Forward goes where you look, slide dives, jump rises and leaps out at the surface, pushing against an edge climbs it. No drowning, no damage, the jetpack refills, guns and the fling work.
- Head under: a blue veil, short sight and bubbles for the one who dives. Splashes, rings and wakes are made on every page from what it sees of `p.p` and `p.v`, nothing is sent.
- Inflatables: src/world/soft.ts, the ready made ones in src/world/toys.ts. `G.world.soft(p)` is the one under your feet, {k, most, flow}. A throw is decided by the owner of the body, squash and wobble are looks.

## Props (src/world/props.ts, looks props.look.ts, sounds props.sound.ts)
- A map lists `m.props = [{ k, x, y, z, yaw?, c? }]`, k = pump gas barrel tire hydrant vend trash cone ball glass bell, y the floor it stands on (a bulb hangs from y to y + .5).
- Solid ones are posts with `prop`, so bodies and shots stop there. `G.world.ray` gives `post` for them and `G.world.chip` passes the hit on, so a weapon needs nothing of its own. Blasts and shots are heard from `boom` and `shot`.
- The host says `prop {i,e,by,s,p,d}` (0 back, 1 set off, 2 broken, 3 shaken), a client says what it hit with `phit`. Each page hurts the players it runs. `G.props` = {struck, danger, bait, snapshot, restore, list}.

## Horror (G.mode 'horror', src/horror.ts and src/horror/)
- One monster, the others run, hide and do jobs. As many as in a match, bots fill up. 3 to 8 rounds, the monster is a random player or bot, never the same twice in a row: 5 s in which it is shown, picks which monster it is and waits, 100 s hunt, a few seconds to see who won. Two cuts catch somebody, a caught one is a ghost until the next round and can say boo.
- Four monsters (monsters.ts, `D.kind`, random without a pick): saw (chainsaw, lunge), stalk (claws, steps to a place out of sight, slow while looked at), howl (blind, hears everything, screams lights out), puppet (string traps, a puppet it sends).
- Jobs (jobs.ts): 3 to 5 places, hold use, a skill beat with jump, a miss is loud. When 2 or 3 are done the way out opens, who gets through wins. Hiding places: use to get in and out, the monster opens them. noise.ts: what the monster hears, worked out on every page.
- rounds.ts and judge.ts have the rounds and rules, look.ts and look/ the night and everything drawn, hud.ts the screen, fear.ts what one person hears and sees, bots.ts what bots want, sound.ts the sounds. `G.horror` = {on, s (the whole state), role(id) monster|runner|ghost, runners(), hit, armed(id, gun), settle, control, use, tag(p), frozen(p), in(id), prompt(), beat, puppeteer(), snapshot, restore, done}.
- The host says hround{n,of,seed,m,at,ids}, hhit{id,left,p,d}, hend{n,win}, hitem{n,i,id}, hdo{k,id,by,hp,i}. Owners say hswing{id,to}, huse{id,k,p,d,s,i,q} and hshot{id,dmg,p}. In such a room only those and HORROR_TOO (src/net/schema.ts) get through. hit, hurt, die and spawn are never sent, every page makes them from hhit and hround. The relay knows the room as a match, `lobby` and `sync` carry `game`.
- `G.rules.hit` goes to `G.horror.hit`: only the saw of the monster and the guns against it count. Who is alive and what they hold follows from the state, every frame.
- `p.pace`, `p.loom`, `p.tank`: how fast, how big it is drawn, how long the jetpack lasts, in this mode only.
- The night takes the two lights the map has and puts them back (`G.world.day()`). The torch is one number, `TORCH` in src/toon.ts, in the materials of blocks, ground, decoration and monkes. No new lights.
- A map may bring `night`, `lamps`, `hides`, `things`, `frights`, `lairs`, `jobs`, `exit` (src/maps/README.md). All work without. src/maps/forest.ts and src/maps/mansion.ts are made for it (`HORRORS`): without a pick Horror draws one of them, and they are not in the draw of other modes.

## Ranks
`src/ranks.ts` (plain logic) holds points, ranks and personal streaks in `save.rank` and `save.runs`; `src/career.ts` draws the badge, the Rank page (`rank` screen) and the results panel, and tells ranks what a match did. A skin with `tier: 1..7` is never on the reward road: `owns('skin', i)` gives it once `save.rank.best >= tier`. Other players' rank comes with `hi` (0..7) and is only for show.
Prestige (src/prestige.ts, `save.rank.pr` 0..10): only at Kong, `ranks.prestige(d)` restarts points and the season's best, `best` stays; in a merge the higher `pr` wins with its points. A piece marked with it (skin and outfit `pres`, third field in `LISTS`, seventh in `STYLES`, `['name','pr',n]` in `TITLES`) is owned only by `save.rank.pr >= n`: `road.presOf(kind, key)`, never the secret code, road or seasons. `pr` travels in `hi` and in `rank` (sent after a prestige); UI in src/prestigeui.ts, `badge(i, step, pr)` in src/career.ts.

## What Zombies and Horror give
src/trophies.ts lists twelve things, each for one goal, counted in `save.won` by src/career.ts (an escape as the host tells it, a Horror game at its end, never twice for one game). Such a piece (`won` on a skin and in FITS, fourth field in `LISTS`) is yours by that count alone: `road.earned`, never the secret code, road or seasons. Screens in src/trophyui.ts; bots wear one rarely on Hard.

## Zombies (G.mode 'zombie', src/zombies.ts and src/zombies/)
- waves.ts and director.ts have the waves, downed.ts going down and getting up, damage.ts, sync.ts the network, kinds.ts the numbers of each kind, brain.ts and horde.ts walking and attacking (host only), bodies/ and look.ts drawing, hud.ts the screen, sound.ts the sounds. Bots that help: src/bots.ts.
- Everybody keeps the whole state, so anybody can go on as host. `G.targets()` gives players and zombies: use it, and not G.players, for whatever looks for somebody to hurt. `G.rules.hit` on a zombie goes to `G.zombies.hit`.
- The host sends zbreak{n,until}, zwave{n}, zover{n}, zdown{id}, zup{id,by}, zdie, zbite, zspit, zpop, zstomp and eight times a second zs{t,l}. A client says what it hit with zhit. What a match has and Zombies has not is in NOT_ZOMBIE (src/net/schema.ts).
- shop.ts and shop/ (machine, run purse, traps), secret.ts and bosses.ts (a boss every five waves): zbuy and zuse from a client, zbought, zsec and zboss from the host. A map may give `shop`, `traps` and `secret` places (a Vector3 with `.yaw`, or `{p,yaw}`; secret: `{radio, lamps[3], things[3]}`).
- areas.ts: eight parts of each map open one after the other, at waves 2, 4, 6 and so on to 16. Which ones follows from the wave alone (no message); the host drops a crate in a new one. Kinds with `area` only come once it is open.
- The maps are `stop` and `subway`. They have `hold` (where everybody starts) and `gates` (where zombies come from).
- Their areas are plots around the middle, src/maps/areas.ts: `AREAS` (name, wave, box, gates, spawns, crates, power), `closeAll()` for a new game leaves only the middle open, `openArea(i)` opens one. Both may be called again without harm. Paths, `gates`, crates and power ups follow. Every page has to call them, nothing is sent.

## Creators (src/creators.ts, src/creatorsui.ts)
YouTube only, no server. A creator puts their fan link `?c=<handle>-<code>` into the channel description; the code is the first 8 hex digits of SHA-256 of a random secret in their save, so only they can claim it. "Check my channel" asks the YouTube Data API for description and subscriber count (1 unit of 10,000 a day) and opens the level: numbers and names in LEVELS. Asked again at most once a week; network, quota and hidden counts never take anything away; a missing link or a lower count closes rewards after two weeks. The fan link gives the Fan club skin once, with no lookup. Rewards are marked `cre` (1 to 4, 9 = fan) in the skin, outfit, trail, name and title lists and open only through road.earned. The key in KEY is public on purpose (locked to the game's address and to that one API); '' hides the program. Tests: on localhost only, localStorage `kb-yt-key` replaces it, and they answer googleapis themselves. Client side: a changed save can give itself anything, as with every reward.
Others see a creator by `look.cre` (0 to 4): a play button behind the name (`.cre`, and on the name tag). Splatting a real one online gives the pet Paparazzi (trophies.SNAP, won.snap), counted by each player for themselves.

## Beta tester rewards (src/beta.ts)
Skin Prototype, outfit Crash test, pet Bug and title Beta tester, each marked `beta` at the end of its list (road.betaOf). Whoever has `save.beta` owns them (`beta.has`, asked by road.earned and names.ownsTitle), which is everybody while the game is a prototype; the secret code has no part in it, bots never wear them and they are not on the reward road. The locker lists them under "Beta tester" with one line, and a toast on the home page says it once (`save.betaSeen`). What happens at the release: docs/RELEASE.md.

## Names
`src/names.ts`: names are typed (cleanName, 16 letters), styles (`look.tag`) and titles (`look.title`) are places in two lists. Styles are on the reward road (kind `tag`), titles follow from numbers in the save. `paint(e, look, plain)` colours a name on a page, src/monkes.ts does the same over heads. A name comes from other people: only ever `textContent`.

## Special matches, settings, weather
- `src/variants.ts` runs a special match (`G.variant`, `G.variants`), table in src/variants/list.ts, one module for each in src/variants/. Team sizes of 2v2 and 3v3 are there too, and `CROWD`: 8, 10 or 12 players on a small, medium or large map.
- `src/options.ts` has the settings of a match (upgrades, random weapons, events, weather, size and more). They travel with the room.
- `src/weather.ts` with the list in src/weather.list.ts: every mode may have any weather.
- Adventure: src/adventure/, missions in missions.ts. Cups: src/cup.ts. Hideout: src/hideout/.

## Models
- `src/things.ts` (sculpted things of maps, packs src/things/*.data.js), `src/assets.ts` (weapons, parts of monkes and zombies), `src/wear.ts` and `src/wear_av.ts` (outfits). Sculpted in tools/, baked with tools/export.js, avatars.js and gear.js, never changed by hand. Everything is fetched when it is needed and has a stand in until then.
- What a hit on something sounds and looks like: src/world/impact.ts.

## Menus
- Screens are sections in src/ui/markup.ts. Tooltips and the question before something final: src/pop.ts. Right click: `offer(element, items)` in src/rightclick.ts. Waiting: src/loading.ts. Cursors: src/styles/cursor.css.
