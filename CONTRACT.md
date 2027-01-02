# Knuckle Bomb: shared contract
First person browser arena shooter. Cartoon monkes, breakable voxel city, silly weapons, something always happening. Plain ES modules, three.js 0.160, no build step, no server, no database. Must run at 60 fps on a weak laptop with integrated graphics.

Read `js/core.js` (G, makePlayer, WEAPONS, SKINS, FITS, save), `js/main.js` (boot, loop, G.start, G.leave, G.setScreen), `js/assets.js`, `js/toon.js` (cel material, FX puffs). `ref/` holds the approved look: LOOK at the pngs/jpgs for your area. `ref/feel.js` is the approved feel test (hit stop, shake, pops, sounds, recoil, explosions): the user loves it, so port its code and numbers rather than inventing new ones.

## Hard rules from the user
- No emojis, no em or en dashes, no typed characters as icons (no x, arrows, triangles, native `<details>` marker). Icons are drawn inline SVG.
- No over-explaining. Labels of a few words. Never explain the tech in the game.
- Explosions are chunky CARTOON flat-band puffs (toon.js FX), smoke thins out as it fades. Never realistic.
- Bold ink outline look. Palette in G.PAL. Fonts Bungee (display) and Figtree.
- Nothing may overlap: one screen open at a time (G.screen), roomy spacing, works at 1024x600 up and at 390px wide.
- Every button makes a sound on hover and press.
- Objective always clear: first to 150 bananas.

## Ownership
Edit ONLY your own files. Need a change elsewhere? Say so in your final report (one line each). Shared files (core, main, assets, toon, index.html, dev/) belong to the lead. Other agents are writing the other modules right now: guard calls with `G.x?.fn?.()`, and check what exists with a quick look at the file. Never kill processes you did not start. Do not install packages or publish anything.

## Conventions
Metres, y up, map centred on 0,0, playable x and z within the half size of the map (`G.world.bounds`, at most 46), ground y=0. `G.grav` is gravity right now, `G.air` the map's own. Monke: feet at p, 2.9 tall, radius .62, eye 2.3. Yaw 0 faces -z, forward = (-sin yaw, 0, -cos yaw); positive pitch looks up. Monke meshes face +z in model space, so mesh.rotation.y = yaw + PI. Weapon meshes point along +z. Colours on voxels are instance colours.
Each module: `export function init(G)`, optional `update(G,dt)`, `reset(G,mode)` (mode match|practice|duel|horror|menu; must clear everything it spawned). `dt` is 0 during hit stop; `G.raw` is real frame time. Use pools and instancing, no allocation in hot loops, no per-frame geometry or material creation, dispose what you drop.
Every random thing all clients must agree on uses `rng(seed)` with the seed in the event.

## Module APIs (attach in init)
- `G.input` = {fwd,strafe (-1..1), jump, jumpHit, jet, slide, fire, fireHit, alt, altHit, use, useHit, reload, emote, lookX, lookY (consumed each frame), locked, lock(), unlock(), rumble}. Keys: WASD, Space jump and hold for jetpack, Shift or Ctrl slide/slam, LMB fire, RMB fling arm/alt, E use vehicle or crate, Q power weapon, 1 2 3 and wheel, Tab scoreboard, Esc pause. Works when pointer lock is refused (drag or mouse position steering fallback).
- `G.world` = {ground(x,z,y) highest floor at or below y; collide(p,r,h,v) moves p out of solid, edits v, returns {ground,wallN|null,ceil}; ray(o,d,max) -> {t,p,n,kind:'block'|'floor'|'bound',b}|null (fast DDA over a voxel grid); solid(x,y,z); blast(p,r,seed) breaks blocks, drops unsupported ones, returns count; chip(hit,n); spawns:[V], crates:[V], spots:{name:V}; pads (bounce pads) handled in player via world.pads [{p,r,up}]; state() / setState(s) compact string of broken blocks for late joiners; replenish: building damaged and then left alone 12 s regrows block by block from the bottom with little pops, never closes on a player; flatten(seed) for the nuke; ice(on), slick(p) ice under p, hazard(x,y,z,t) what bites there, setFloor(k)}. Maps are files in js/maps, see js/maps/README.md. `G.maps` loads them, `G.mapId` is the one being played. `G.maps.behind()` is the map behind the menus: a random one at first, after that the one you come from (a random one after practice), `?bg=sea` picks one.
- `G.fx` = {explode(p,r,o) cartoon blast visuals; puff(o), smoke(o), cube(o), spark(o) pooled particles as in feel.js; ring(p,R,d,c,flat); splat(p,c,s); tracer(a,b,c,w); muzzle(p,dir,s); shake(v); punch(v); pop(txt,p,size,colour,big) world text drawn on #fx; hitmark(head); flash(c,a); banana(p,n,toId) banana shower that flies to a player; confetti(p); crosshair spread in fx.spread}. fx owns the #fx canvas and adds camera shake after player sets the camera (fx runs its camera part in `fx.camera(cam)`, called by player at the end of its update).
- `G.audio` = {play(name,{p,vol,pitch,own,w}) positional, w = gun behind a hit or reload; ui(name) for hover|press|back|open|equip|error|start; unlock() on first gesture; setVol(); intensity 0..1 music heat}. Names: every weapon key, plus boom hit head swell pop yell coin whistle piano tap win lose land jump jet slide fling rebuild crate hurt low countdown siren chaos engine cannon honk splash ice bubble disco toast bees mine crown levelup.
- `G.player` = local first person body: {fling(), knock(v), view:{recoil,punch}, teleport(p,yaw), zoom}. Sets self.p v yaw pitch ground jet, moves cam, footstep sounds. Movement is monke tag spirit made for mouse and keys: bunny hops, grab a wall and fling off it, wall climb, jetpack with fuel, slide that keeps speed, ground slam. First person arms/gun mesh belongs to weapons.
- `G.weapons` = {defs, fire(player,dir) used by bots too, select(k), list, explode(p,r,dmg,by,w) the one true explosion: sends 'boom', projectiles, give(player,power)}. Draws first person gun with skin and recoil. The old weapons are in js/core.js, the others in the packs js/guns/a.js to f.js (js/guns/README.md). What is swung (c, e, f) shares js/guns/melee.js: poses, what a swing hits, its streak.
- `G.vehicles` = {list, enter(player), exit(player), spawn(kind,p), of(playerId), KINDS: buggy, tank, chopper, boat}. A boat knows only water: it floats at `deep` (or `sea`), blocks and posts are walls to it, bots follow `m.lanes`. None in duel or horror.
- `G.powers` (js/powerups.js, kinds and ranks in js/powers.js) = {items, allowed() kinds the host may put down, has(p,kind), hidden(p), haze(p), defend(target,by,dmg)}. Host sends pow{i,id,g,k,p,t}: slot i now holds kind k at p in t seconds, and player id took g that was there. p.up = {kind: end}, p.soak = shield left; hurt carries it as s. Maps give places in world.spots.power.
- `skinOf(look, w)` = the skin on gun `w`; `look.skins` holds one for each of `GUNS`, `look.skin` is the last picked.
- `G.monkes` = visuals for every non-self player (and self when in third person or dead): {get(id), flash(id), pose(id,name), nameplate}; death swell then pop; outfits, hats fly, weapon in hand, status looks.
- `G.bots` = {fill(n), remove(id), dummies}. Bots are normal Players with bot:true owner=host.
- How good bots are is the player's pick, `G.save.data.set.bots` easy|medium|hard (medium changes nothing). Read it through `level()` of js/bots.js (`LEVEL` factors); the host's counts, `lobby` carries it only for guests to see (`G.net.room.level`, `G.net.setLevel()`).
- `G.rules` = {hit(target,dmg,{by,w,head,dir,knock}) the one true damage call; addScore(id,n,why) host only; leader(); respawn(p); ranks() sorted list; feed:[...]; results}.
- `G.chaos` = {next:{k,n,at}, active:{k,n,end}|null, start(k), list, pause}.
- `G.ui` = screens home, join, settings, pause, results, HUD, scoreboard; {toast(txt,c), banner(txt,sub)}.
- `G.locker` = {active, open(), close()}. G.screen=='locker'. Above 16 guns or skins the locker shows headings: `WEAPONS[k].g` names the group of a gun (the list is KINDS in js/locker.js). Fire shoots the gun on show, and your monke can be hit (`target`, `struck`).
- `G.net` = {host(pub),join(code),quick(),leave(),broadcast(t,d),to(id,t,d),status,code,peers}.
- Online rooms: a private room waits in a lobby (`G.net.room`) until its host calls `G.net.start()`, a random one until a second player comes. The code stays in the address bar, so loading the page again leads back in. Local events: `net` {status,why}, `lobby` (something in it changed), `who` {name,what: joined, left or host}. A hidden tab goes on through js/beat.js and hands the job of host to somebody who is looking; a new host waits 0.7 s (`G.net.settling`) before it decides anything in a duel. `PROTOCOL` in js/net/schema.js goes up with every change to messages or to the lists they point into.

## Events: G.send(t,d) = here and every client, G.local = here only. Plain JSON, positions as arr(v)
ready, started, left, screen{s}, resize, gone{id} (local)
join{id,...} local when a Player is added | shot{id,w,o,d,s:seed,x} visual for remote clients | hit{to,by,dmg,w,head,dir,k} handled ONLY by the target's owner, who changes hp, then sends hurt{id,by,dmg,head,hp,p} (everyone: flash, numbers) | die{id,by,w,head,p,dir,f} sent by the target's owner once | spawn{id,p,yaw} | boom{p,r,w,by,s} visuals + world.blast on all clients; damage is computed by the client whose player fired, via rules.hit | status{id,k,t} sent by target's owner | score{id,n,why,p} host | rebuild{b,s} host | chaos{k,at,s} warning, chaosgo{k,s}, chaosend{k} host | crate{i,p,k}, take{i,id} | golden{id|null,p} host | over{ranks} host | veh{...} vehicles own | emote{id,k}
Scoring (rules, host): the score is bananas and there is no other currency. Splat +5, headshot +2, splatting the leader +10 (crown), two at once +2, every third splat without falling +3, assist +2, crate or power up +1, every 40 blocks blown up +1 (5 at most), holding the Golden Banana +1 a second. first to 150 or best after 5:00. What you collect is what you take home (`G.save.data.bananas`, never spent), plus finish and place at the end, and 1v1 rounds and wins. Chaos every 45 s. Respawn 2.5 s. Streak meter: fills with splats and damage, 100 = one of your streak items on Q.
Streak items (weapons with `power:1`: three in the core, three in js/guns/g.js with the nuke launcher): the meter picks from `road.streaks()`, yours less `G.save.data.streaksOff` (switched off in the locker, one always stays); bots keep all.
Reward road (js/road.js): one mixed list with one price curve. `owns(kind, key)` is the only answer to what is yours, `G.save.data.own` keeps it. New guns, skins, outfits, power ups and streak items join by their `rank` (1 soon, 100 late). `G.rules.powers()` = kinds of power ups that may lie about. Screens: js/rewards.js and road.css. `node dev/road.check.js table` prints it.

## Testing
`dev/run.js` boots the game headless: `require('./dev/run.js')({url:'?mode=practice&skip=bots,chaos',w:960,h:540},async(p,er)=>{...page calls, p.evaluate(()=>G...), p.screenshot({path})})`. Rendering is software here, a few fps, so advance logic by calling your update in a loop with fixed dt inside evaluate where possible. Browsers queue (3 at once): keep each run under 40 s. Put test files and shots in the scratchpad folder /tmp/claude-0/s/606887868160/scratchpad/<your area>/. LOOK at your screenshots and fix what looks bad. Test edge cases (reset twice, match then practice then menu, owner gone, dead players). Skip a module with &skip=. Splash bay (water, boats, inflatables) has dev/test.sea.js.
Readable code: normal line lengths, short comments only where needed.
Final report: under 150 words. What works, what you could not verify, and requests for other files.

## Only looks, nothing sent
- A skin (js/skins/README.md) also changes what a gun fires (js/skins/ammo.js, by the name of the skin) and how a knocked out monke goes (js/skins/ends.js, `WHO` by the number of the skin, the skin on the killer's weapon counts). Seven more have `tier` 1..7 in place of `rank`/`need` (js/skins/h.js): only that ranked rank unlocks them, and `ORDER` puts them last.
- Blood (`G.save.data.set.blood`, off at first) is red drops and splats in js/fx.js, on the own screen only.

## Duel: competitive 1v1 (G.mode 'duel')
- Two players in one small walled arena (see ref/duel_idea.png for the idea only: make our own mirrored layout in our cartoon style). About 26 by 34 m, high walls nobody can leave, breakable cover: thin walls, some with windows, low blocks, a centre platform with a tunnel under it. Exactly fair: 180 degree rotational symmetry. Spawns at opposite ends facing in.
- First to 5 rounds, win by reaching 5. Round 75 s. A splat wins the round; at time out the one who dealt more damage wins, equal damage replays (at most twice, then a coin both can see). 3, 2, 1, Go with players held still, then 1.2 s of slow celebration, arena fully rebuilt, sides swapped each round.
- Same weapons for both: each round both get the same 3 weapons, drawn by seed from a fair pool (no power weapons). Full health and ammo each round, health does not regrow. No chaos, crates, golden banana, vehicles, banana meter or spawn protection. Jetpack fuel halved.
- Scores: rounds won as pips, never bananas. HUD shows both names, pips, health of both, round clock. Counts for stats: splats yes, a duel win counts as one win.
- Against a bot (picks up your level) or a person. Online rooms have a kind, 'match' or 'duel', fixed when made; a duel room holds 2. Quick duel never mixes with quick match. If the other person leaves you win, then back to the menu or wait for a new one. Aim help is allowed in both; the other side does not see it.
- State lives in G.rules.duel = {round,best:5,wins:{id:n},t,phase:'ready'|'fight'|'end',load,seed,dmg:{id:n}}; the host drives it with events duelround {n,seed,at} and duelend {n,win,why}, schema validated, host only.

## Zoom for every gun
Hold right mouse (or V, or the touch or gamepad aim button) to zoom; trackpad: V toggles. Fling is F (also middle mouse). Sniper: real scope, strong zoom. Every other gun: no sight, the view eases to about 1.35x, gun pulls in to the centre, spread down about 45 percent, a little slower to walk, crosshair closes up. Thrown and melee ones zoom lightly without a spread change. G.player.zoom 0..1, weapons own defs[k].zoom {fov, spread, move}. Sliding, flinging and slamming cancel it.

## Swimming (every map with `deep`, js/world/water.js)
- `G.world.map.deep` is the height of the surface. `wet(p, c)` says whether a body swims, `swim(p, c, dt, x, z, up, hurry)` moves it, for js/player.js and js/bots/body.js alike. `p.move` is 'swim'. Everything else may ask `G.world.float(x, z, y)` instead of `ground` to lie on the water.
- Forward goes where you look, slide dives, jump rises and leaps out at the surface, pushing against an edge climbs it. No drowning, no damage, the jetpack refills, guns and the fling work.
- Head under: a blue veil, short sight and bubbles for the one who dives. Splashes, rings and wakes are made on every page from what it sees of `p.p` and `p.v`, nothing is sent.
- Inflatables: js/world/soft.js, the ready made ones in js/world/toys.js. `G.world.soft(p)` is the one under your feet, {k, most, flow}. A throw is decided by the owner of the body, squash and wobble are looks.

## Props (js/world/props.js, looks props.look.js, sounds props.sound.js)
- A map lists `m.props = [{ k, x, y, z, yaw?, c? }]`, k = pump gas barrel tire hydrant vend trash cone ball glass bell, y the floor it stands on (a bulb hangs from y to y + .5).
- Solid ones are posts with `prop`, so bodies and shots stop there. `G.world.ray` gives `post` for them and `G.world.chip` passes the hit on, so a weapon needs nothing of its own. Blasts and shots are heard from `boom` and `shot`.
- The host says `prop {i,e,by,s,p,d}` (0 back, 1 set off, 2 broken, 3 shaken), a client says what it hit with `phit`. Each page hurts the players it runs. `G.props` = {struck, danger, bait, snapshot, restore, list}.

## Horror (G.mode 'horror', js/horror.js and js/horror/)
- One monster, the others run, hide and do jobs. Up to 8, bots fill up. 3 to 8 rounds, the monster is a random player or bot, never the same twice in a row: 5 s in which it is shown, picks which monster it is and waits, 120 s hunt, a few seconds to see who won. Two cuts catch somebody, a caught one is a ghost until the next round and can say boo.
- Four monsters (monsters.js, `D.kind`, random without a pick): saw (chainsaw, lunge), stalk (claws, steps to a place out of sight, slow while looked at), howl (blind, hears everything, screams lights out), puppet (string traps, a puppet it sends).
- Jobs (jobs.js): 3 to 5 places, hold use, a skill beat with jump, a miss is loud. When 2 or 3 are done the way out opens, who gets through wins. Hiding places: use to get in and out, the monster opens them. noise.js: what the monster hears, worked out on every page.
- horror.js has the rounds, roles and rules, look.js the night and everything drawn, hud.js the screen, fear.js what one person hears and sees, bots.js what bots want, sound.js the sounds. `G.horror` = {on, s (the whole state), role(id) monster|runner|ghost, runners(), hit, armed(id, gun), settle, control, use, tag(p), frozen(p), in(id), prompt(), beat, puppeteer(), snapshot, restore, done}.
- The host says hround{n,of,seed,m,at,ids}, hhit{id,left,p,d}, hend{n,win}, hitem{n,i,id}, hdo{k,id,by,hp,i}. Owners say hswing{id,to}, huse{id,k,p,d,s,i,q} and hshot{id,dmg,p}. In such a room only those and HORROR_TOO (js/net/schema.js) get through. hit, hurt, die and spawn are never sent, every page makes them from hhit and hround. The relay knows the room as a match, `lobby` and `sync` carry `game`.
- `G.rules.hit` goes to `G.horror.hit`: only the saw of the monster and the guns against it count. Who is alive and what they hold follows from the state, every frame.
- `p.pace`, `p.loom`, `p.tank`: how fast, how big it is drawn, how long the jetpack lasts, in this mode only.
- The night takes the two lights the map has and puts them back (`G.world.day()`). The torch is one number, `TORCH` in js/toon.js, in the materials of blocks, ground, decoration and monkes. No new lights.
- A map may bring `night`, `lamps`, `hides`, `things`, `frights`, `lairs`, `jobs`, `exit` (js/maps/README.md). All work without. js/maps/forest.js and js/maps/mansion.js are made for it (`HORRORS`): without a pick Horror draws one of them, and they are not in the draw of other modes.
- Checks: dev/test.horror.js, pictures: dev/horror.shot.js.

## Ranks
`js/ranks.js` (plain logic) holds points, ranks and personal streaks in `save.rank` and `save.runs`; `js/career.js` draws the badge, the Rank page (`rank` screen) and the results panel, and tells ranks what a match did. A skin with `tier: 1..7` is never on the reward road: `owns('skin', i)` gives it once `save.rank.best >= tier`. Other players' rank comes with `hi` (0..7) and is only for show.
Prestige (js/prestige.js, `save.rank.pr` 0..10): only at Kong, `ranks.prestige(d)` restarts points and the season's best, `best` stays; in a merge the higher `pr` wins with its points. A piece marked with it (skin and outfit `pres`, third field in `LISTS`, seventh in `STYLES`, `['name','pr',n]` in `TITLES`) is owned only by `save.rank.pr >= n`: `road.presOf(kind, key)`, never the secret code, road or seasons. `pr` travels in `hi` and in `rank` (sent after a prestige); UI in js/prestigeui.js, `badge(i, step, pr)` in js/career.js.

## What Zombies and Horror give
js/trophies.js lists twelve things, each for one goal, counted in `save.won` by js/career.js (an escape as the host tells it, a Horror game at its end, never twice for one game). Such a piece (`won` on a skin and in FITS, fourth field in `LISTS`) is yours by that count alone: `road.earned`, never the secret code, road or seasons. Screens in js/trophyui.js; bots wear one rarely on Hard.

## Zombies (G.mode 'zombie', js/zombies.js and js/zombies/)
- zombies.js has the waves, going down and getting up, damage and the network. kinds.js the numbers of each kind, brain.js walking and attacking (host only), look.js drawing, hud.js the screen, sound.js the sounds. Bots that help: js/bots.js.
- Everybody keeps the whole state, so anybody can go on as host. `G.targets()` gives players and zombies: use it, and not G.players, for whatever looks for somebody to hurt. `G.rules.hit` on a zombie goes to `G.zombies.hit`.
- The host sends zbreak{n,until}, zwave{n}, zover{n}, zdown{id}, zup{id,by}, zdie, zbite, zspit, zpop, zstomp and eight times a second zs{t,l}. A client says what it hit with zhit. What a match has and Zombies has not is in NOT_ZOMBIE (js/net/schema.js).
- shop.js (machine, run purse, traps), secret.js and bosses.js (a boss every five waves): zbuy and zuse from a client, zbought, zsec and zboss from the host. A map may give `shop`, `traps` and `secret` places (a Vector3 with `.yaw`, or `{p,yaw}`; secret: `{radio, lamps[3], things[3]}`).
- areas.js: parts of `stop` open at the break before waves 3, 6, 9 and 12. Which ones follows from the wave alone (no message); the host drops a crate in a new one. Kinds with `area` only come once it is open.
- The map is `stop`. It has `hold` (where everybody starts) and `gates` (where zombies come from).
- It has five areas, js/maps/areas.js: `AREAS` (name, wave, box, gates, spawns, crates, power), `closeAll()` for a new game leaves only the middle open, `openArea(i)` opens one. Both may be called again without harm. Paths, `gates`, crates and power ups follow. Every page has to call them, nothing is sent.
- Checks: dev/test.zombie.js waves, down, bots, net.

## Names
`js/names.js`: names are typed (cleanName, 16 letters), styles (`look.tag`) and titles (`look.title`) are places in two lists. Styles are on the reward road (kind `tag`), titles follow from numbers in the save. `paint(e, look, plain)` colours a name on a page, js/monkes.js does the same over heads. A name comes from other people: only ever `textContent`.
