// Draws every player, on every screen, host or not. This file is the front door: G.monkes, the events and the frame.
// You only see your own monke when it is popping, riding, or self.third is set (and never in first person).
//
// Who calls it: main.ts runs init once, reset before and after every match, update every frame. Others use G.monkes
// (see MonkesApi in types/core.ts): net.ts calls snap() for everybody it does not simulate itself.
//
// The parts, in monkes/:
//   common.ts  the map of records by player id, G, scratch vectors, small helpers
//   body.ts    the record of one monke: build, change of look, gun in hand, fading near the camera
//   events.ts  what happens to one: hurt, reload, death and its show, the hat that flies off, respawn
//   remote.ts  snapshots of others, played back a moment late, and their sounds
//   draw.ts    one monke each frame: place, pose, effects, name tag
//   tags.ts    the names and health bars, one draw call
//   shared.ts  jet flames, team rings, ice and bubble shells, the crown, one draw call each
//
// State it owns: one record per player (common.ts M), made on first sight, dropped on 'gone' and on reset.
// Careful:
// - A record outlives a death. Anything a death changes (hat, end show, tint, buffer) must be undone in onSpawn.
// - A player who leaves must raise 'gone', or the body stays in the scene.
// - Nothing here may change who is hit or hurt: it is only the picture. The exception: remote.ts writes p.p, p.v,
//   yaw, pitch of players that others own, which is where aiming hits them.
import { setGrips, EMOTES } from './anim.ts';
import { paint } from './rules.ts';
import { MORE } from './guns/index.ts';
import * as Ends from './skins/ends.ts';
import { danceKey } from './extras/list.ts';
import { G, useGame, M, colourOf, topOf, camP, camF, near, B, C, X } from './monkes/common.ts';
import { fadeable, drop, get } from './monkes/body.ts';
import { startTags, tags } from './monkes/tags.ts';
import { TEAM } from './monkes/common.ts';
import { makeShared, ices, bubbles, crown, rings, flames, put, flameGeometry } from './monkes/shared.ts';
import { endShow, flash, onHurt, onDie, onSpawn, onAct, tickHat } from './monkes/events.ts';
import { snap, follow } from './monkes/remote.ts';
import { drawOne, drawTag, detail, effects, fxOf, sideOf, layDown, turnOver } from './monkes/draw.ts';
import { downed, unseen } from './status/traits.ts';

let losI = 0,
  warm = 4,
  emoteT = 0,
  emoteI = 0;
// with a dance of your own, every other press of the emote key is that one
const emoteFor = (dance, n) => {
  if (!dance) {
    return EMOTES[n % EMOTES.length];
  }
  return n & 1 ? EMOTES[(n >> 1) % EMOTES.length] : dance;
};
export function init(g) {
  useGame(g);
  setGrips(G.assets.grips);
  makeShared();
  startTags();
  Ends.init(G, {
    paint,
    fadeable,
    ice: { geo: ices.geometry, mat: ices.material },
    bubble: { geo: bubbles.geometry, mat: bubbles.material },
  });
  G.monkes = {
    fadeable,
    endShows: () => {
      for (const m of M.values()) {
        endShow(m);
      }
    },
    snap,
    flash,
    get: (id) => M.get(id) || null,
    pose: (id, n) => M.get(id)?.anim.emote(n),
    emotes: EMOTES,
    colourOf,
    top: topOf,
    count: () => M.size,
  };
  G.on('hurt', onHurt);
  // bodies and rings take the team colours of the settings, like the names, walls and HUD
  G.on('colours', () => G.PAL.team?.forEach((c, t) => TEAM[t].set(c)));
  G.on('die', onDie);
  G.on('spawn', onSpawn);
  G.on('gone', (d) => drop(d.id));
  G.on('shot', (d) => {
    const m = M.get(d.id);
    if (!m) {
      return;
    }
    if (typeof d.x === 'string') {
      return;
    } // popping something in the air
    m.shot = 0.22;
    m.pull = null;
    const side = G.players.get(d.id)?.side | 0;
    m.hot[side] = 0;
    m.anim.recoil(side);
    if (d.w == 'jam' || d.w == 'disco' || d.w == 'boomerang' || MORE[d.w]?.hold.toss) {
      m.anim.toss();
    }
  });
  G.on('emote', (d) => M.get(d.id)?.anim.emote(d.k));
  G.on('act', onAct);
}
export function reset() {
  for (const id of [...M.keys()]) {
    drop(id);
  }
  crown.visible = false;
  for (const o of [rings, flames, ices, bubbles]) {
    o.count = 0;
    o.visible = false;
  }
  tags.begin();
  tags.end();
  Ends.begin();
  Ends.end();
  losI = 0;
  warm = 4;
  emoteT = 0;
}
const byD = (a, b) => a.d - b.d;
function hideAll() {
  for (const m of M.values()) {
    m.g.visible = false;
    if (m.hatT <= 3.2) {
      m.hatT = 9;
      G.scene.remove(m.hatG);
    }
  }
  crown.visible = false;
  for (const o of [rings, flames, ices, bubbles]) {
    o.count = 0;
    o.visible = false;
  }
  tags.begin();
  tags.end();
}
// the crown floats over the leader. Not over one who is invisible
function wearCrown(at, p, s) {
  crown.position.copy(at).y += topOf(p) * s + 0.12 + Math.sin(G.time * 3) * 0.06 + (p.golden ? 1.1 : 0);
  crown.rotation.y = G.time * 1.6;
  crown.scale.setScalar(Math.min(1.6, s));
  crown.visible = true;
}
// the shared shells and rings, once they are filled
function show() {
  for (const o of [rings, flames, ices, bubbles]) {
    o.visible = o.count > 0;
    if (o.count) {
      o.instanceMatrix.needsUpdate = true;
    }
  }
}
// Play of the match: its stand-ins get the same effects as the live ones, from what the tape recorded (traits.wear)
function standIns(dt) {
  for (const { id, p, m } of G.replay.cast()) {
    const rig = m.rig,
      u = rig?.mat.userData.u;
    if (!m.g.visible || !u) {
      continue;
    }
    const sc = p.scale,
      ice = p.st.ice > 0,
      bub = p.st.bubble > 0,
      who = G.players.get(id);
    const fake = { vis: B.copy(m.g.position).clone(), seen: true, near: 1, fl: 0, u, body: rig };
    effects(fake, p, {
      move: p.move,
      sc,
      ice,
      bub,
      burn: p.st.burn > 0,
      dt,
      side: who ? sideOf(who) : -1,
    });
    const faint = unseen(p);
    if (p.crown && !faint) {
      wearCrown(fake.vis, { look: p.look, golden: p.golden }, sc);
    }
    if (faint) {
      // see-through as it was on every other screen
      if (!u.uA) {
        fadeable(rig.mat, u);
        rig.mat.needsUpdate = true;
      }
      u.uA.value = 0.13;
    } else if (u.uA) {
      u.uA.value = 1;
    }
    m.anim.hold.visible = m.anim.hold2.visible = !p.down && !faint;
    if (p.down) {
      layDown(m.g, sc);
    }
    if (p.st.lift > 0) {
      turnOver(m.g, sc, 1);
    }
  }
}
export { fxOf };
export function update(g, dt) {
  if (G.mode == 'menu') {
    return;
  }
  if (G.replay?.on) {
    // the play of the match draws its own bodies
    hideAll();
    standIns(dt);
    return show();
  }
  const raw = G.raw || 0,
    self = G.self();
  if (G.input?.emoteHit && self?.alive && !downed(self) && G.canPlay() && G.time > emoteT && !G.vehicles?.of?.(G.me)) {
    emoteT = G.time + 1.2;
    // with a dance of your own, every other press is that one
    const dance = danceKey(self.look.dance),
      n = emoteI++;
    G.send('emote', {
      id: G.me,
      k: emoteFor(dance, n),
    });
  }
  G.cam.updateMatrixWorld();
  camP.setFromMatrixPosition(G.cam.matrixWorld);
  G.cam.getWorldDirection(camF);
  rings.count = flames.count = ices.count = bubbles.count = near.length = 0;
  tags.begin();
  Ends.begin();
  let king = null,
    kp = null;
  for (const p of G.players.values()) {
    const m = get(p);
    if (m.buf.length && p.alive && !G.mine(p)) {
      follow(m, p);
    }
    drawOne(m, p, dt, raw);
    tickHat(m, dt);
    drawTag(m, p);
    if (!m.g.visible) {
      continue;
    }
    near.push(m);
    if (p.crown && !m.dying && !unseen(p)) {
      king = m;
      kp = p;
    }
  }
  near.sort(byD);
  for (let i = 0; i < near.length; i++) {
    detail(near[i], i);
  }
  // one line of sight check a frame is enough for name tags
  if (near.length) {
    const m = near[losI++ % near.length];
    B.copy(m.vis).y += 2.2 * m.g.scale.x;
    const d = C.subVectors(B, camP).length();
    m.clear = d < 42 && !(G.world?.ray && d > 0.8 && G.world.ray(camP, C.multiplyScalar(1 / d), d - 0.6));
  }
  crown.visible = false;
  if (king) {
    wearCrown(king.vis, kp, king.g.scale.x);
  }
  // right after a reset draw one invisible speck of each, so nothing has to compile in the middle of a fight
  if (warm > 0) {
    warm--;
    X.makeScale(0, 0, 0);
    for (const o of [flames, ices, bubbles]) {
      put(o, X);
    }
  }
  show();
  tags.end();
  Ends.end();
}

export { fadeable, colourOf, flameGeometry };
