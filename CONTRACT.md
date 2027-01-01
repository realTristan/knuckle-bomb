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
- Objective always clear: first to 100 bananas.

## Ownership
Edit ONLY your own files. Need a change elsewhere? Say so in your final report (one line each). Shared files (core, main, assets, toon, index.html, dev/) belong to the lead. Other agents are writing the other modules right now: guard calls with `G.x?.fn?.()`, and check what exists with a quick look at the file. Never kill processes you did not start. Do not install packages or publish anything.

## Conventions
Metres, y up, map centred on 0,0, playable x and z within -36..36, ground y=0. Monke: feet at p, 2.9 tall, radius .62, eye 2.3. Yaw 0 faces -z, forward = (-sin yaw, 0, -cos yaw); positive pitch looks up. Monke meshes face +z in model space, so mesh.rotation.y = yaw + PI. Weapon meshes point along +z. Colours on voxels are instance colours.
Each module: `export function init(G)`, optional `update(G,dt)`, `reset(G,mode)` (mode match|practice|menu; must clear everything it spawned). `dt` is 0 during hit stop; `G.raw` is real frame time. Use pools and instancing, no allocation in hot loops, no per-frame geometry or material creation, dispose what you drop.
Every random thing all clients must agree on uses `rng(seed)` with the seed in the event.

## Module APIs (attach in init)
- `G.input` = {fwd,strafe (-1..1), jump, jumpHit, jet, slide, fire, fireHit, alt, altHit, use, useHit, reload, emote, lookX, lookY (consumed each frame), locked, lock(), unlock(), rumble}. Keys: WASD, Space jump and hold for jetpack, Shift or Ctrl slide/slam, LMB fire, RMB fling arm/alt, E use vehicle or crate, Q power weapon, 1 2 3 and wheel, Tab scoreboard, Esc pause. Works when pointer lock is refused (drag or mouse position steering fallback).
- `G.world` = {ground(x,z,y) highest floor at or below y; collide(p,r,h,v) moves p out of solid, edits v, returns {ground,wallN|null,ceil}; ray(o,d,max) -> {t,p,n,kind:'block'|'floor'|'bound',b}|null (fast DDA over a voxel grid); solid(x,y,z); blast(p,r,seed) breaks blocks, drops unsupported ones, returns count; chip(hit,n); spawns:[V], crates:[V], spots:{name:V}; pads (bounce pads) handled in player via world.pads [{p,r,up}]; state() / setState(s) compact string of broken blocks for late joiners; replenish: building damaged and then left alone 12 s regrows block by block from the bottom with little pops, never closes on a player; flatten(seed) for the nuke; ice(on), setFloor(k)}. Loads map for match and a separate small practice arena for practice.
- `G.fx` = {explode(p,r,o) cartoon blast visuals; puff(o), smoke(o), cube(o), spark(o) pooled particles as in feel.js; ring(p,R,d,c,flat); splat(p,c,s); tracer(a,b,c,w); muzzle(p,dir,s); shake(v); punch(v); pop(txt,p,size,colour,big) world text drawn on #fx; hitmark(head); flash(c,a); banana(p,n,toId) banana shower that flies to a player; confetti(p); crosshair spread in fx.spread}. fx owns the #fx canvas and adds camera shake after player sets the camera (fx runs its camera part in `fx.camera(cam)`, called by player at the end of its update).
- `G.audio` = {play(name,{p,vol,pitch,own}) positional; ui(name) for hover|press|back|open|equip|error|start; unlock() on first gesture; setVol(); intensity 0..1 music heat}. Names: every weapon key, plus boom hit head swell pop yell coin whistle piano tap win lose land jump jet slide fling rebuild crate hurt low countdown siren chaos engine cannon honk splash ice bubble disco toast bees mine crown levelup.
- `G.player` = local first person body: {fling(), knock(v), view:{recoil,punch}, teleport(p,yaw), zoom}. Sets self.p v yaw pitch ground jet, moves cam, footstep sounds. Movement is Gorilla Tag spirit made for mouse and keys: bunny hops, grab a wall and fling off it, wall climb, jetpack with fuel, slide that keeps speed, ground slam. First person arms/gun mesh belongs to weapons.
- `G.weapons` = {defs, fire(player,dir) used by bots too, select(k), list, explode(p,r,dmg,by,w) the one true explosion: sends 'boom', projectiles, give(player,power)}. Draws first person gun with skin and recoil.
- `G.vehicles` = {list, enter(player), exit(player), spawn(kind,p), of(playerId)}.
- `G.monkes` = visuals for every non-self player (and self when in third person or dead): {get(id), flash(id), pose(id,name), nameplate}; death swell then pop; outfits, hats fly, weapon in hand, status looks.
- `G.bots` = {fill(n), remove(id), dummies}. Bots are normal Players with bot:true owner=host.
- `G.rules` = {hit(target,dmg,{by,w,head,dir,knock}) the one true damage call; addScore(id,n,why) host only; leader(); respawn(p); ranks() sorted list; feed:[...]; results}.
- `G.chaos` = {next:{k,n,at}, active:{k,n,end}|null, start(k), list, pause}.
- `G.ui` = screens home, join, settings, pause, results, HUD, scoreboard; {toast(txt,c), banner(txt,sub)}.
- `G.locker` = {active, open(), close()}. G.screen=='locker'.
- `G.net` = {host(pub),join(code),quick(),leave(),broadcast(t,d),to(id,t,d),status,code,peers}.

## Events: G.send(t,d) = here and every client, G.local = here only. Plain JSON, positions as arr(v)
ready, started, left, screen{s}, resize, gone{id} (local)
join{id,...} local when a Player is added | shot{id,w,o,d,s:seed,x} visual for remote clients | hit{to,by,dmg,w,head,dir,k} handled ONLY by the target's owner, who changes hp, then sends hurt{id,by,dmg,head,hp,p} (everyone: flash, numbers) | die{id,by,w,head,p,dir,f} sent by the target's owner once | spawn{id,p,yaw} | boom{p,r,w,by,s} visuals + world.blast on all clients; damage is computed by the client whose player fired, via rules.hit | status{id,k,t} sent by target's owner | score{id,n,why,p} host | rebuild{b,s} host | chaos{k,at,s} warning, chaosgo{k,s}, chaosend{k} host | crate{i,p,k}, take{i,id} | golden{id|null,p} host | over{ranks} host | veh{...} vehicles own | emote{id,k}
Scoring (rules, host): splat +5, headshot splat +2 more, holding the Golden Banana +1 a second, splatting the leader +10 (crown). First to 100 or best after 5:00. Chaos every 45 s. Respawn 2.5 s. Banana meter: fills with splats and damage, 100 = power weapon on Q.

## Testing
`dev/run.js` boots the game headless: `require('/home/user/knuckle-bomb/dev/run.js')({url:'?mode=practice&skip=bots,chaos',w:960,h:540},async(p,er)=>{...page calls, p.evaluate(()=>G...), p.screenshot({path})})`. Rendering is software here, a few fps, so advance logic by calling your update in a loop with fixed dt inside evaluate where possible. Browsers queue (3 at once): keep each run under 40 s. Put test files and shots in the scratchpad folder /tmp/claude-0/s/606887868160/scratchpad/<your area>/. LOOK at your screenshots and fix what looks bad. Test edge cases (reset twice, match then practice then menu, owner gone, dead players). Skip a module with &skip=.
Readable code: normal line lengths, short comments only where needed.
Final report: under 150 words. What works, what you could not verify, and requests for other files.
