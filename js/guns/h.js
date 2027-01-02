// Pack h: tricks that change the ground under a fight. Blocks, pipes, a pocket you, falling up. Fields are in README.md
// What stands in the world stands on every screen. Whoever is hit is moved by the page that simulates them.
import { kit as k } from './kit.js';
import { bump, ease, ramp, hinge, grow } from './kit.js';
import { makePlayer, skinOf, big } from '../core.js';
import { AMMO, ammoOf } from '../skins/ammo.js';
const { sin, cos, abs, PI, max, min, hypot, atan2 } = Math;
const G = k.G, t1 = k.V(), t2 = k.V(), t3 = k.V(), m1 = k.V(), UP = k.V(0, 1, 0);

const floor = (x, z, y) => G.world?.ground?.(x, z, y) ?? 0;
// do I push it about: my own players, and zombies where they are run
const moves = q => G.mine(q) || q.zombie && G.isHost;
const bits = (p, n, cols, s = .14, up = 7) => k.burst(k.cube, p, n, 5, up, i => ({ c: cols[i % cols.length], s: k.rr(s * .6, s * 1.4), life: k.rr(.5, 1.1) }));
const stars = (p, n, c, speed = 7) => k.burst(k.spark, p, n, speed, speed, () => ({ c, s: k.rr(.6, 1.2), life: k.rr(.15, .35) }));
const cloud = (p, n, c, c2, s = .3) => k.burst(k.smoke, p, n, 2.5, 2.5, () => ({ s: k.rr(s * .7, s * 1.3), c, c2, life: k.rr(.3, .6) }));
// a line of sparks from the gun to where it went
function streak(from, to, c) {
  for (let i = 1; i <= 9; i++) k.spark(t3.lerpVectors(from, to, i / 9), { v: { x: k.rr(-1, 1), y: k.rr(-1, 1), z: k.rr(-1, 1) }, c, s: .9, life: .1 + i * .018, g: 0 });
}
function part(g, key, size = 1) {
  const m = G.assets.mesh(key); m.castShadow = m.receiveShadow = false;
  m.scale.setScalar(size); g.add(m); return m;
}
const ring = (name, r, w) => k.shared('h_' + name, () => new k.THREE.TorusGeometry(r, w, 6, 20));

// ------------------------------------------------------------------ the wall gun
// The shooter decides where a brick lands and tells everyone. Each page keeps the list and takes them away itself.
const EACH = 24, LIFE = 20, MOST = 256, BRICKS = ['#d9482b', '#ff7a1f', '#ffcb1f', '#2f9bff', '#35c46a', '#a35cff', '#ee2f78', '#fff6e6'];
const blocks = [];
let wall = null, edge = null, dummy = null, tint = null;
function tintOf(id) {
  const p = G.players.get(id), pal = AMMO[skinOf(p?.look, 'wallgun')]?.pal;
  if (pal) return pal[1];
  let n = 0; for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return BRICKS[n % BRICKS.length];
}
// nobody may end up inside a block
function taken(c) {
  G.world.cellPos(c, t2);
  const over = (p, r, h) => abs(p.x - t2.x) < r + .56 && abs(p.z - t2.z) < r + .56 && p.y < t2.y + .56 && p.y + h > t2.y - .56;
  for (const q of G.players.values()) if (q.alive && over(q.p, q.r * q.scale, q.h * q.scale)) return true;
  if (G.mode == 'zombie') for (const q of G.targets()) if (q.alive && over(q.p, q.r * q.scale, q.h * q.scale)) return true;
  for (const v of G.vehicles?.list || []) if (v.p && over(v.p, v.r || 2, v.h || 2.6)) return true;
  return false;
}
function lay(s, at) {
  if (!s.mine || !G.world?.cellOf) return;
  for (let i = 0; i < 3; i++) {
    const c = G.world.cellOf(t1.copy(at).addScaledVector(s.d, -.8 * i));
    if (c < 0 || G.world.isPut(c) || G.world.solid(...G.world.cellPos(c, t2).toArray()) || taken(c)) continue;
    G.send('hput', { id: s.by, c });
    return;
  }
}
function crumble(c, col) {
  G.world.cellPos(c, t1);
  bits(t1, 7, [col, '#fff6e6'], .22, 6); cloud(t1, 3, '#fff6e8', '#c9b199');
}
function take(i) {
  const b = blocks[i];
  G.world?.unput?.(b.c); blocks.splice(i, 1);
  if (G.world?.cellPos) crumble(b.c, b.col);
}
function onPut(d) {
  if (!G.world?.put?.(d.c)) return;
  let n = 0, old = -1;
  for (let i = 0; i < blocks.length; i++) if (blocks[i].by === d.id) { n++; if (old < 0) old = i; }
  if (n >= EACH) take(old);
  if (blocks.length >= MOST) take(0);
  blocks.push({ c: d.c, by: d.id, t: 0, col: tintOf(d.id) });
  G.world.cellPos(d.c, t1);
  k.sound('wallgun_set', t1, { pitch: k.rr(.92, 1.1) }); cloud(t1, 2, '#fff6e8', '#c9b199', .35);
}
function onBroke(d) {
  const i = blocks.findIndex(b => b.c === d.c);
  if (i >= 0) { k.sound('wallgun_break', G.world.cellPos(d.c, t1)); take(i); }
}
function wallMeshes() {
  const T = k.THREE, box = new T.BoxGeometry(.97, .97, .97), parts = [[box, '#ffffff']];
  for (const x of [-.24, .24]) for (const z of [-.24, .24]) parts.push([new T.CylinderGeometry(.14, .14, .14, 10).translate(x, .52, z), '#ffffff']);
  wall = new T.InstancedMesh(k.toy(parts), G.assets.BODY, MOST);
  edge = new T.InstancedMesh(new T.BoxGeometry(1.05, 1.05, 1.05), k.EDGE, MOST);
  wall.instanceMatrix.setUsage(T.DynamicDrawUsage); edge.instanceMatrix = wall.instanceMatrix;
  wall.castShadow = wall.receiveShadow = true;
  wall.frustumCulled = edge.frustumCulled = false;
  dummy = new T.Object3D(); tint = new T.Color();
  G.scene.add(wall, edge);
}
function stepBlocks(dt) {
  if (!G.world?.isPut) return;                              // not the real world: the locker
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i];
    b.t += dt;
    // shot, blown up, or a new round took it away
    if (!G.world.isPut(b.c)) { crumble(b.c, b.col); blocks.splice(i, 1); } else if (b.t > LIFE) take(i);
  }
  if (!wall) { if (!blocks.length) return; wallMeshes(); }
  const n = blocks.length;
  for (let i = 0; i < n; i++) {
    const b = blocks[i], u = min(1, b.t / .22) - 1, late = b.t > LIFE - 3 && sin(b.t * 22) > 0;
    G.world.cellPos(b.c, dummy.position);
    dummy.scale.setScalar(late ? .86 : max(.2, 1 + 2.7 * u * u * u + 1.7 * u * u));
    dummy.updateMatrix(); wall.setMatrixAt(i, dummy.matrix); wall.setColorAt(i, tint.set(b.col));
  }
  wall.count = edge.count = n;
  wall.visible = edge.visible = n > 0;
  if (n) { wall.instanceMatrix.needsUpdate = true; if (wall.instanceColor) wall.instanceColor.needsUpdate = true; }
}

// ------------------------------------------------------------------ the portal pipes
// s.p is the flange on the surface, s.d points out of it
const MOUTH = .7, went = new Map(), turn = new k.THREE.Quaternion();
function other(a) { for (const b of k.live) if (b.type == 'portal_pipe' && b.by === a.by && b.side != a.side) return b; return null; }
// something that flies along dir for len metres goes in at one mouth and out of the other
function warp(s, dir, len) {
  if (s.type == 'portal_pipe' || s.t - (s.warped ?? -1) < .12) return false;
  for (const a of k.live) {
    if (a.type != 'portal_pipe') continue;
    const dn = dir.dot(a.d);
    if (dn > -.15) continue;
    t1.copy(a.p).addScaledVector(a.d, MOUTH).sub(s.p);
    const t = t1.dot(a.d) / dn;
    if (t < -.3 || t > len + s.r || t2.copy(dir).multiplyScalar(t).sub(t1).lengthSq() > 1) continue;
    const b = other(a);
    if (!b) continue;
    turn.setFromUnitVectors(t3.copy(a.d).negate(), b.d);
    s.v.applyQuaternion(turn); s.d.applyQuaternion(turn);
    stars(s.p, 5, a.side ? '#ff9a2f' : '#39d5ff');
    s.p.copy(b.p).addScaledVector(b.d, MOUTH + .2); s.off.set(0, 0, 0); s.warped = s.t;
    k.sound('portal_warp', s.p, { vol: .6, pitch: 1.3 });
    return true;
  }
  return false;
}
// a bullet: where it goes in and how it comes out, or null
function through(o, d, most) {
  let best = null, top = most;
  for (const a of k.live) {
    if (a.type != 'portal_pipe') continue;
    const dn = d.dot(a.d);
    if (dn > -.15) continue;
    t1.copy(a.p).addScaledVector(a.d, MOUTH).sub(o);
    const t = t1.dot(a.d) / dn;
    if (t < .3 || t >= top || t2.copy(d).multiplyScalar(t).sub(t1).lengthSq() > .7) continue;
    const b = other(a);
    if (b) { best = [a, b]; top = t; }
  }
  if (!best) return null;
  const [a, b] = best;
  turn.setFromUnitVectors(t3.copy(a.d).negate(), b.d);
  return { t: top, o: b.p.clone().addScaledVector(b.d, MOUTH + .2), d: d.clone().applyQuaternion(turn).normalize() };
}
function inside(s, q) {
  const n = s.d, h = q.h * q.scale, flat = hypot(q.p.x - s.p.x, q.p.z - s.p.z);
  if (n.y > .5) { const up = q.p.y - s.p.y; return flat < .95 && up > -.4 && up < .9 && q.v.y < 2; }
  if (n.y < -.5) { const gap = s.p.y - q.p.y - h; return flat < .95 && gap > -.5 && gap < .9; }
  k.centre(q, t1).sub(s.p);
  const along = t1.dot(n);
  return along > -.2 && along < MOUTH + q.r * q.scale + .1 && t1.addScaledVector(n, -along).length() < 1.15 && q.v.dot(n) < 1;
}
function send(q, a, b) {
  const n = b.d, h = q.h * q.scale, r = q.r * q.scale, speed = max(9, q.v.length()), out = k.V().copy(b.p);
  const v = k.V().copy(n).multiplyScalar(speed);
  let yaw = q.yaw;
  if (n.y > .5) { out.y += .9; v.y = max(v.y, 14); }
  else if (n.y < -.5) out.y -= h + .9;
  else { out.addScaledVector(n, r + .9); out.y = max(floor(out.x, out.z, out.y), out.y - 1.3 * q.scale); v.y = 3; yaw = atan2(-n.x, -n.z); }
  if (G.world?.free && !G.world.free(out, r, h)) out.y += 1;
  went.set(q.id, G.time + .9);
  cloud(k.centre(q, t1), 5, '#fff', a.side ? '#ff9a2f' : '#39d5ff');
  if (q.id === G.me && G.player?.teleport) { const fuel = q.fuel, pitch = q.pitch; G.player.teleport(out, yaw); q.fuel = fuel; q.pitch = pitch; }
  else { q.p.copy(out); q.yaw = yaw; }
  q.v.copy(v); q.ground = false;
  k.sound('portal_warp', out, { own: q.id === G.me });
  cloud(k.centre(q, t1), 5, '#fff', b.side ? '#ff9a2f' : '#39d5ff'); stars(t1, 8, b.side ? '#ffd23a' : '#9ff4ff');
}
function gulp(s, b, q) {
  if (q.alive && !q.extra && moves(q) && !((went.get(q.id) || 0) > G.time) && !k.riding(q) && inside(s, q)) send(q, s, b);
}

// ------------------------------------------------------------------ the decoy balloon
const STILL = k.V();
// fetched later: anim.js reads the packs while it loads, so a pack cannot import it at the top
let makeAnim = null;
const pose = { v: STILL, yaw: 0, pitch: 0, move: 'ground', gun: null, scale: 1, fx: null, play: null, fire: false };
// something hit it, on the page of the one who did
function tagged(t, h) {
  const by = h?.by && typeof h.by == 'object' ? h.by.id : h?.by;
  if (by && t.alive) { t.alive = false; G.send('hpop', { id: by, o: t.by, s: t.seed }); }
}
function burstDoll(s) {
  t1.copy(s.p).y += 1.5 * s.size;
  cloud(t1, 8, '#fff', '#ffb3d9', .5); stars(t1, 14, '#fff3a0', 11);
  bits(t1, 30, ['#ff4a6a', '#ffcb1f', '#39d5ff', '#8ee03a', '#a35cff'], .14, 10);
  G.fx?.ring?.(t1, 3.4 * s.size, .3, '#fff', 0);
  k.sound('decoy_pop', t1);
  k.drop(s, true);
}
function onPop(d) {
  const s = k.live.find(q => q.type == 'decoy' && q.by === d.o && q.seed === d.s);
  if (!s) return;
  const q = G.players.get(d.id);
  if (q?.alive && d.id !== d.o) {
    // right in the face
    k.centre(q, t2).y += q.scale * .9;
    t1.copy(s.p).y += 1.5;
    streak(t1, t2, '#ff9ccf'); cloud(t2, 6, '#ffb3d9', '#ee2f78', .35); bits(t2, 12, ['#b5703a', '#f0c092', '#ee2f78'], .18, 6);
    k.sound('decoy_boom', t2, { own: q.id === G.me });
    if (G.mine(q)) G.rules?.hit?.(q, 30, { by: d.o, w: 'decoy', dir: t2.sub(t1).setY(0).normalize().setY(.5).normalize(), knock: 16 });
  }
  burstDoll(s);
}

// ------------------------------------------------------------------ falling up
const floating = new Set(), again = new Map(), small = new Set();
// who I sent up, on my page only: where they land, it goes off
const landings = new Map(), squished = new Map();
function crashDown(dt) {
  for (const [id, fall] of landings) {
    const q = G.target(id);
    fall.t += dt;
    if (!q?.alive || fall.t > 7) { landings.delete(id); continue; }
    // only somebody who really went up
    if (q.st?.lift > G.time) { fall.up = true; continue; }
    if (!fall.up) { if (fall.t > 1) landings.delete(id); continue; }
    if (q.p.y - floor(q.p.x, q.p.z, q.p.y + .5) > .6) continue;
    landings.delete(id);
    G.fx?.pop?.('Slam', t1.copy(q.p).setY(q.p.y + 2.5), 34, '#c9a2ff', true);
    k.explode(t1.copy(q.p).setY(q.p.y + .6), 4, 40, fall.by, 'upgun', { knock: 1.4, safe: true });
  }
}
// a tiny monke under the feet of whoever shrank them goes squish
function squish() {
  for (const [id, by] of squished) {
    const q = G.target(id), p = G.players.get(by);
    if (!q?.alive || !(q.st?.shrink > G.time)) continue;
    if (!p?.alive || hypot(p.p.x - q.p.x, p.p.z - q.p.z) > 1.2 || abs(p.p.y - q.p.y) > 1.6) continue;
    squished.delete(id);
    G.fx?.pop?.('Squish', t1.copy(q.p).setY(q.p.y + 2), 34, '#8ee03a', true);
    G.fx?.splat?.(q.p, '#8ee03a', 2.5);
    k.hurt(q, 50, by, 'shrinkray', UP, { knock: 12 });
  }
}
function lift(q, dt) {
  if (q.extra) return;
  if (q.alive && q.st?.lift > G.time) {
    if (Math.random() < dt * 14) k.spark(t1.set(q.p.x + k.rr(-.5, .5), q.p.y, q.p.z + k.rr(-.5, .5)), { v: { x: 0, y: -k.rr(4, 8), z: 0 }, c: Math.random() < .5 ? '#c9a2ff' : '#8ee03a', s: 1, life: .28, g: 0 });
    if (q.id === 'lkt' || !moves(q)) return;
    floating.add(q.id);
    // a ceiling: that is as far as it goes
    if (G.world?.solid?.(q.p.x, q.p.y + q.h * q.scale + .35, q.p.z)) {
      cloud(t1.set(q.p.x, q.p.y + q.h * q.scale, q.p.z), 5, '#fff6e8', '#c9b199');
      if (q.zombie) delete q.st.lift; else { delete q.st.lift; G.send('status', { id: q.id, k: 'lift', t: 0 }); }
      return;
    }
    q.v.y = max(q.v.y, 4); q.v.y += (13 - q.v.y) * min(1, dt * 7); q.ground = false;
  } else if (floating.delete(q.id) && q.alive) {
    q.v.y = min(q.v.y, -16);
    k.sound('upgun_down', q.p, { own: q.id === G.me });
  }
}
function squeak(q) {
  if (!(q.alive && q.st?.shrink > G.time)) return void small.delete(q.id);
  if (small.has(q.id)) return;
  small.add(q.id); k.sound('shrinkray_squeak', q.p, { own: q.id === G.me });
}

export default {
  // ---- bricks. They stay
  wallgun: {
    cd: .16, clip: 24, rel: 1.7, kick: 3.5, shake: .04, punch: .06, range: 7, speed: 38, hit: 12,
    init() { G.on('hput', onPut); G.on('hbrk', onBroke); },
    tick(g, dt) { stepBlocks(dt); },
    clear() { for (let i = blocks.length - 1; i >= 0; i--) { G.world?.unput?.(blocks[i].c); blocks.splice(i, 1); } if (wall) wall.visible = edge.visible = false; },
    fire(p, o, d, seed, mine) {
      k.toss('wallgun', p, o, d, seed, mine);
      k.muzzle(p, m1); cloud(m1, 2, '#fff6e8', '#d9a47a', .16); bits(m1, 2, ['#d9482b', '#fff6e6'], .07, 3);
    },
    shots: {
      wallgun: {
        look: ['wallgun.brick', 'rock', 1.25], cap: 60,
        start(s) { s.v.copy(s.d).multiplyScalar(38); s.life = 6.5 / 38; s.r = .25; },
        step(s, dt) {
          const h = k.sweep(s, dt);
          s.g.rotation.set(s.t * 9, s.t * 13, 0);
          if (h?.pl || h?.veh) { k.strike(s, h, 12, 5); bits(s.p, 6, ['#d9482b', '#fff6e6']); k.sound('wallgun_break', s.p, { pitch: 1.4, vol: .6 }); return k.drop(s, true); }
          if (h?.wall) { lay(s, t3.copy(h.wall.p).addScaledVector(h.wall.n, .5)); return k.drop(s, true); }
          if (s.t >= s.life) { lay(s, t3.copy(s.p)); k.drop(s, true); }
        },
      },
    },
    look: {
      s: .36, p: [.46, -.44, -.82], m: [.02, 1], fl: 0,
      pose(v) { const a = bump(v.act, 0, .14); v.o.z += .07 * a; v.o.rx -= .05 * a; },
      load(t, v) {
        const tip = bump(t, .05, .9);
        v.o.rz += .55 * tip; v.o.rx -= .2 * tip;
        v.lh.y += .5 * bump(t, .1, .6); v.lh.z -= .15 * bump(t, .1, .6);
        v.o.y -= .09 * bump(t, .58, .72) - .03 * bump(t, .74, .9);                          // slapped shut
      },
    },
    move(b, m) {
      b.piston.position.z = .16 * bump(m.act, 0, .13);
      const r = m.k;
      b.hopper.position.y = r >= 0 ? (r < .2 ? -.22 * ramp(r, 0, .2) : r < .35 ? -.22 : .8 * (1 - ramp(r, .35, .62))) : .03 * bump(m.act, .02, .16);
      b.hopper.visible = !(r >= .2 && r < .35);
      b.hopper.rotation.z = r >= 0 ? 0 : .04 * sin(m.t * 3);
    },
    sound({ take }) {
      take('wallgun', .24, p => { p.part('clack', 1); p.struck('stone', 330 * p.rr(.9, 1.1), .9, { d: .5 }); p.tone('sine', 150, 62, .09, 1); p.noise('lowpass', 2400, 400, .07, .9, { q: 2 }); }, 1, { takes: 4 });
    },
    sounds: {
      set({ take }) { take('wallgun_set', .3, p => { p.struck('stone', 190, 1, { d: .6, hard: 2 }); p.struck('wood', 430, .8, { dl: .015 }); p.noise('highpass', 2500, 1500, .06, .5, { grain: 3000 }); }, .4); },
      break({ take }) { take('wallgun_break', .5, p => { for (let i = 0; i < 6; i++) p.struck(i % 2 ? 'stone' : 'china', p.rr(260, 900), .8, { dl: i * p.rr(.015, .045), d: .4 }); p.noise('lowpass', 1800, 200, .25, 1); }, .5); },
      reload({ take }) { take('wallgun_reload', 1.1, p => { p.part('click', 1); for (let i = 0; i < 9; i++) p.struck('stone', p.rr(240, 620), .7, { dl: .36 + i * .04, d: .25 }); p.part('clack', 1.5, { dl: .95, size: 1.3 }); }, .14); },
    },
    limits: { loud: .42, feel: 'blunt' },
    duel: 1, bot: {}, puff: { c: '#fff6e8', d: '#d9482b', v: 24, n: 2, s: .22, life: .35, star: 0 },
  },

  // ---- in here, out there
  portal: {
    cd: .5, clip: 8, rel: 1.5, kick: 6, shake: .06, punch: .1, range: 30, hit: 16,
    init() { k.warp = warp; k.through = through; },
    clear() { went.clear(); },
    fire(p, o, d, seed, mine) {
      const h = k.rayPlayers(o, d, k.rayWorld(o, d, 30).t, p.id, .2);
      if (h && mine) k.hurt(h.pl, 16, p.id, 'portal', d, { knock: 7 });
      // the pipe goes on the wall behind, whoever was in the way: every screen agrees about walls
      const w = k.rayWorld(o, d, 30), from = k.muzzle(p, m1);
      if (w.kind == 'none') { streak(from, w.p, '#c9b199'); return; }
      const n = w.n.clone(), at = w.p.clone().addScaledVector(n, .04);
      if (abs(n.y) < .5) at.y = max(at.y, floor(at.x + n.x * .8, at.z + n.z * .8, at.y + .5) + 1.2);
      let first = null, side = 0, same = null;
      const mineNow = k.live.filter(q => q.type == 'portal_pipe' && q.by === p.id);
      for (const q of mineNow) { if (!first || q.t > first.t) first = q; }
      if (mineNow.length) side = mineNow.some(q => q.side == 0) ? mineNow.some(q => q.side == 1) ? first.side : 1 : 0;
      same = mineNow.find(q => q.side == side);
      streak(from, at, side ? '#ff9a2f' : '#39d5ff');
      if (same) { cloud(same.p, 4, '#fff', '#c9b199'); k.drop(same, true); }
      k.add('portal_pipe', p.id, mine, at, n, seed, { side });
    },
    shots: {
      portal_pipe: {
        make(g) { g.in = part(g, 'portal.pipe', 1.1); g.out = part(g, 'portal.pipeb', 1.1); }, cap: 32, stays: true,
        start(s) {
          s.life = 25; s.v.set(0, 0, 0);
          s.g.in.visible = !s.side; s.g.out.visible = !!s.side;
          s.g.quaternion.setFromUnitVectors(t1.set(0, 0, 1), s.d);
          k.sound('portal_open', s.p, { pitch: s.side ? .8 : 1 }); cloud(s.p, 6, '#fff', s.side ? '#ff9a2f' : '#39d5ff'); stars(s.p, 10, '#8ee03a');
        },
        step(s, dt) {
          if (s.t > s.life) { cloud(s.p, 5, '#fff', '#c9b199'); return k.drop(s, true); }
          const b = other(s);
          if (!b) return;
          for (const q of G.players.values()) gulp(s, b, q);
          if (G.mode == 'zombie') for (const q of G.targets()) gulp(s, b, q);
          if ((s.tick -= dt) < 0) { s.tick = .09; t1.copy(s.p).addScaledVector(s.d, MOUTH + .5); k.spark(t1.addScalar(k.rr(-.5, .5)), { v: { x: -s.d.x * 4, y: -s.d.y * 4, z: -s.d.z * 4 }, c: s.side ? '#ffd23a' : '#9ff4ff', s: .8, life: .22, g: 0 }); }
        },
        draw(s) {
          const u = min(1, s.t / .3) - 1, pop = 1 + 2.7 * u * u * u + 1.7 * u * u, gone = min(1, (s.life - s.t) * 3), w = sin(s.t * 7) * .035;
          s.g.scale.set(max(.05, pop * gone * (1 + w)), max(.05, pop * gone * (1 - w)), max(.05, pop * gone));
        },
      },
    },
    look: {
      s: .36, p: [.46, -.43, -.82], m: [.04, 1.05], fl: 0,
      pose(v) { const a = bump(v.act, 0, .24); v.o.z += .16 * a; v.o.rx -= .18 * a; v.size = 1 + .06 * bump(v.act, .08, .34); },
      load(t, v) {
        const e = bump(t);
        v.o.rx += .5 * e; v.o.ry += .5 * bump(t, .1, .9); v.o.rz -= .35 * e;
        v.lh.y += .42 * bump(t, .12, .85); v.lh.x += .06 * sin(t * 40) * bump(t, .25, .75); v.lh.z += .2 * e;     // winds the wheel
        v.o.y -= .05 * bump(t, .84, .97);
      },
    },
    move(b, m) {
      b.spin = (b.spin || 0) + m.dt * (m.k >= 0 ? 16 : m.act < .4 ? 11 : .7);
      hinge(b.valve, 'y', b.spin, 0, .4, -.3);
    },
    sound({ take }) {
      take('portal', .45, p => { p.tone('sine', 620, 90, .28, 1, { vib: [27, 40] }); p.tone('square', 310, 45, .25, .3, { lp: 1200 }); p.noise('bandpass', 2800, 300, .25, .8, { q: 3 }); p.struck('tin', 180, .8, { d: .8 }); }, .9);
    },
    sounds: {
      open({ take }) { take('portal_open', .5, p => { p.tone('sine', 120, 520, .22, .9, { vib: [19, 30], stay: .4 }); p.struck('tin', 260, 1, { dl: .16, d: 1.2 }); p.part('clack', 1, { dl: .15 }); p.room('tube', .7); }, .35); },
      warp({ take }) { take('portal_warp', .55, p => { p.noise('bandpass', 250, 2600, .22, 1, { q: 4, a: .1 }); p.tone('triangle', 130, 880, .2, .8, { stay: .5 }); p.tone('sine', 900, 180, .22, .9, { dl: .2 }); p.struck('skin', 140, .9, { dl: .2 }); p.room('tube', 1); }, .55); },
      reload({ take }) { take('portal_reload', 1.1, p => { for (let i = 0; i < 6; i++) p.struck('steel', 700 + i * 70, .6, { dl: .15 + i * .1, d: .12 }); p.noise('lowpass', 500, 1500, .6, .7, { dl: .2, q: 7, a: .1, flut: [13, .8] }); p.part('clack', 1.3, { dl: .92 }); }, .12); },
    },
    limits: { loud: .45, feel: 'zap' },
    duel: 0, bot: {}, puff: { c: '#9ff4ff', d: '#ff9a2f', v: 22, n: 2, s: .2, life: .35 },
  },

  // ---- tiny, quick, and very high voiced
  shrinkray: {
    cd: .55, clip: 6, rel: 1.4, kick: 6, shake: .06, punch: .1, range: 34, speed: 55, hit: 18, total: 70,
    init() {
      // what a shrunk monke says and does sounds high, see audio.js
      G.squeaky = o => {
        if (o.own) return G.players.get(G.me)?.st.shrink > G.time;
        if (o.p) for (const q of G.players.values()) if (q.st.shrink > G.time && hypot(q.p.x - o.p.x, q.p.z - o.p.z) < 1.5 && abs(q.p.y + 1 - o.p.y) < 2.5) return true;
        return false;
      };
    },
    tick() { for (const q of G.players.values()) squeak(q); if (G.mode == 'zombie') for (const q of G.targets()) squeak(q); squish(); },
    clear() { small.clear(); squished.clear(); },
    fire(p, o, d, seed, mine) {
      k.toss('shrinkray', p, o, d, seed, mine);
      k.muzzle(p, m1); stars(m1, 7, '#c9ff6a', 5); k.puff(m1, { s: .35, grow: .12, c: '#eaffc9', life: .16 });
    },
    shots: {
      shrinkray: {
        make(g) {
          const T = k.THREE, core = new T.Mesh(k.shared('h_core', () => new T.SphereGeometry(.14, 12, 8)), k.basic('#f4ffd9'));
          g.rings = [0, 1, 2].map(i => {
            const r = new T.Group(); r.position.z = -i * .3;
            r.add(new T.Mesh(ring('rink', .22, .085), k.EDGE), new T.Mesh(ring('rin', .22, .048), k.basic(i % 2 ? '#39d5ff' : '#8ee03a')));
            g.add(r); return r;
          });
          g.add(core);
        },
        cap: 20, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(55); s.life = 34 / 55; s.r = .32; },
        step(s, dt) {
          const h = k.sweep(s, dt); k.face(s, s.v);
          // the rings close up as it goes, like what it does to you
          for (let i = 0; i < 3; i++) s.g.rings[i].scale.setScalar(1.15 + i * .35 + .25 * sin(s.t * 34 - i * 1.7));
          if (h?.pl || h?.veh) k.strike(s, h, 18, 4);
          if (h?.pl && s.mine) squished.set(h.pl.id, s.by);
          if (h || s.t > s.life) {
            cloud(s.p, 4, '#eaffc9', '#8ee03a', .22); stars(s.p, 9, '#c9ff6a', 8);
            G.fx?.ring?.(s.p, 1.6, .22, '#8ee03a', 0);
            if (h?.pl) k.sound('shrinkray_down', s.p);
            k.drop(s, true);
          }
        },
      },
    },
    onHit(p, d, by) { if (d.by !== d.to) k.status(p, 'shrink', 5, by); },
    look: {
      s: .37, p: [.45, -.42, -.8], m: [.06, 1.3], fl: 0,
      pose(v) { const a = bump(v.act, 0, .3); v.o.z += .1 * a; v.o.rx -= .22 * a; v.o.rz += .05 * sin(v.t * 50) * a; },
      load(t, v) {
        const e = bump(t, 0, .85), shake = bump(t, .2, .7);
        v.o.rx -= .8 * e; v.o.y += .06 * e + .05 * sin(t * 46) * shake; v.o.rz += .18 * sin(t * 46) * shake;
        v.lh.y += .3 * e; v.o.z += .08 * bump(t, .82, .98);
      },
    },
    move(b, m) {
      b.spin = (b.spin || 0) + m.dt * (m.k >= 0 ? 24 : m.act < .35 ? 30 : 2);
      hinge(b.rings, 'z', b.spin, 0, .06, 0);
      b.rings.position.z = -.12 * bump(m.act, 0, .25);
    },
    sound({ take }) {
      take('shrinkray', .4, p => { p.tone('square', 2400, 500, .16, .45, { lp: 4200, vib: [55, 220] }); p.tone('sine', 520, 2900, .22, .9, { dl: .06, vib: [31, 90] }); p.struck('brass', 1500, .5, { d: .3 }); p.tone('sine', 190, 70, .08, .9); }, .85);
    },
    sounds: {
      down({ take }) { take('shrinkray_down', .5, p => { p.tone('triangle', 380, 2600, .35, .9, { vib: [22, 70], stay: .4 }); p.noise('highpass', 2000, 6000, .3, .4, { a: .15 }); p.struck('china', 2400, .6, { dl: .32 }); }, .5); },
      squeak({ take }) { take('shrinkray_squeak', .45, p => { p.say('ii', [900, 1300, 1000], .12, 1, { size: 1.9 }); p.say('ee', [1100, 1600], .1, .8, { dl: .16, size: 2 }); p.tone('sine', 2100, 2900, .07, .35, { dl: .3 }); }, .45); },
      reload({ take }) { take('shrinkray_reload', 1, p => { p.tone('sine', 220, 1500, .7, .6, { vib: [14, 60], a: .1, stay: .6 }); for (let i = 0; i < 7; i++) p.struck('china', 1300 + i * 190, .4, { dl: .12 + i * .085, d: .2 }); p.part('click', 1, { dl: .83 }); }, .12); },
    },
    limits: { loud: .44, feel: 'zap' },
    duel: 1, bot: {}, puff: { c: '#eaffc9', d: '#8ee03a', v: 28, n: 3, s: .18, life: .35 },
  },

  // ---- you, but full of air
  decoy: {
    cd: .8, clip: 2, rel: 1.8, kick: 5, shake: .05, punch: .08, range: 9, hit: 45,
    // what the upgrades offer: it never hits by itself, so nothing about harder hits
    ups: ['clip hands', 'quick feet', 'fuel draw', 'tough mend', 'rush feet'],
    init() { G.on('hpop', onPop); import('../anim.js').then(m => { makeAnim = m.makeAnim; }); },
    fire(p, o, d, seed, mine) {
      const w = k.rayWorld(o, d, 8), at = w.p.clone();
      if (w.kind == 'block' && abs(w.n.y) < .5) at.addScaledVector(w.n, .8);
      const b = G.world?.bounds;
      if (b) { at.x = k.clamp(at.x, 1 - b.x, b.x - 1); at.z = k.clamp(at.z, 1 - b.z, b.z - 1); }
      at.y = floor(at.x, at.z, at.y + .4);
      const out = k.live.filter(q => q.type == 'decoy' && q.by === p.id);
      if (out.length > 1) burstDoll(out[0]);
      const s = k.add('decoy', p.id, mine, at, d, seed);
      s.off.copy(k.muzzle(p, m1)).sub(at);
      cloud(m1, 3, '#fff', '#9fe6ff', .18);
    },
    shots: {
      decoy: {
        make(g) {
          g.doll = new k.THREE.Group(); g.add(g.doll);
          const plug = part(g.doll, 'decoy.valve'); plug.position.set(0, 1.35, -.6); plug.rotation.y = PI;
        },
        cap: 16, stays: true,
        start(s) {
          const o = k.owner(s), look = o?.look || { char: 0, fit: 0 };
          s.life = 12; s.v.set(0, 0, 0); s.size = o?.scale || 1;
          s.rig = G.assets.body(look.char | 0, look.fit | 0);
          s.rig.traverse(m => { m.castShadow = false; });
          s.g.doll.add(s.rig); s.anim = makeAnim?.(s.rig);
          s.g.rotation.y = atan2(s.d.x, s.d.z);
          k.sound('decoy_up', s.p);
          s.target = null;
          if (!G.world?.put) return;                       // not the real world: the locker
          s.target = makePlayer({
            id: 'dc' + (s.seed >>> 0).toString(36), name: o?.name || 'Monke', owner: null, by: s.by, seed: s.seed, decoy: true, extra: true,
            p: s.p, yaw: atan2(-s.d.x, -s.d.z), look, load: [], w: null, hp: 1, scale: s.size,
            hit(dmg, h) { tagged(this, h); },
          });
          G.extra.push(s.target);
        },
        step(s, dt) {
          const t = s.target;
          // a variant may empty the list
          if (t?.alive && !G.extra.includes(t)) G.extra.push(t);
          const y = floor(s.p.x, s.p.z, s.p.y + .4);
          if (s.p.y > y + .02) { s.n -= 20 * dt; s.p.y = max(y, s.p.y + s.n * dt); } else { s.p.y = y; s.n = 0; }
          pose.scale = s.size; pose.yaw = 0;
          s.anim?.update(dt, pose);
          if ((s.tick -= dt) < 0) { s.tick = k.rr(2.5, 4); s.anim?.emote(s.state++ % 2 ? 'wave' : 'flex'); k.sound('decoy_wobble', s.p); }
          // zombies: it goes off among them
          if (s.mine && G.mode == 'zombie' && t?.alive && s.t > .6) {
            let near = false;
            for (const z of G.targets()) if (z.zombie && z.alive && hypot(z.p.x - s.p.x, z.p.z - s.p.z) < 1.9 && abs(z.p.y - s.p.y) < 2.5) { near = true; break; }
            if (near) {
              for (const z of G.targets()) if (z.zombie && z.alive && z.p.distanceTo(s.p) < 3.6) k.hurt(z, 45, s.by, 'decoy', t1.copy(z.p).sub(s.p).setY(1).normalize(), { knock: 18 });
              tagged(t, { by: s.by });
              return;
            }
          }
          if (s.t > s.life) { cloud(t1.copy(s.p).setY(s.p.y + 1), 6, '#fff', '#c9b199', .35); k.sound('decoy_sag', s.p); k.drop(s, true); }
        },
        draw(s) {
          const u = min(1, s.t / .55) - 1, up = max(.08, 1 + 2.7 * u * u * u + 1.7 * u * u), sag = ramp(s.t, s.life - .7, s.life), w = sin(s.t * 6.5) * .03;
          s.g.scale.set(s.size * up * (1 + w + .25 * sag), s.size * up * (1 - w - .7 * sag), s.size * up * (1 + w + .25 * sag));
          s.g.doll.rotation.set(sin(s.t * 1.9) * .07, 0, sin(s.t * 2.6) * .1);
        },
        end(s) {
          const i = G.extra.indexOf(s.target);
          if (i >= 0) G.extra.splice(i, 1);
          if (s.target) { s.target.alive = false; s.target = null; }
          if (s.rig) { s.rig.removeFromParent(); s.rig.dispose(); s.rig = s.anim = null; }
        },
      },
    },
    look: {
      s: .36, p: [.46, -.43, -.84], m: [0, 1.15], fl: 0,
      pose(v) { const a = bump(v.act, 0, .3); v.o.z += .14 * a; v.o.rx -= .15 * a; },
      load(t, v) {
        const e = bump(t, 0, .95), pump = t > .15 && t < .8 ? abs(sin((t - .15) / .65 * PI * 3)) : 0;
        v.o.rz -= .3 * e; v.o.ry += .25 * e;
        v.lh.z += .35 * e - .3 * pump; v.lh.y += .2 * e; v.o.z += .04 * pump;
      },
    },
    move(b, m) {
      const r = m.k;
      b.pump.position.z = r > .15 && r < .8 ? .42 * abs(sin((r - .15) / .65 * PI * 3)) : .3 * bump(m.act, 0, .3);
      const size = r >= 0 ? .35 + .65 * ramp(r, .15, .85) + .25 * bump(r, .85, 1) : m.act < .45 ? .001 : ramp(m.act, .45, .8) + .02 * sin(m.t * 4);
      grow(b.balloon, size, 0, 0, .74);
      b.balloon.rotation.z = sin(m.t * 2.3) * .08;
    },
    sound({ take }) {
      take('decoy', .6, p => { p.noise('bandpass', 500, 2800, .35, 1, { a: .08, q: 2, flut: [34, .5] }); p.tone('triangle', 160, 620, .35, .7, { vib: [18, 40], stay: .5 }); p.struck('plastic', 330, 1, { dl: .34 }); p.tone('sine', 140, 60, .1, .9); }, .8);
    },
    sounds: {
      up({ take }) { take('decoy_up', .7, p => { for (let i = 0; i < 5; i++) p.noise('lowpass', 800 + i * 300, 500, .07, .9, { dl: i * .09, q: 6 }); p.tone('sine', 300, 900, .12, .6, { dl: .46, vib: [40, 80] }); }, .4); },
      wobble({ take }) { take('decoy_wobble', .4, p => { p.tone('sine', 620, 900, .14, .7, { vib: [26, 130] }); p.tone('sine', 840, 560, .12, .5, { dl: .16, vib: [30, 110] }); }, .15); },
      sag({ take }) { take('decoy_sag', .9, p => { p.noise('bandpass', 900, 250, .7, 1, { q: 5, flut: [23, .9], stay: .5 }); p.tone('sawtooth', 240, 70, .7, .35, { lp: 900, vib: [19, 30] }); }, .35); },
      pop({ take }) { take('decoy_pop', .7, p => { p.crack(1, 3600); p.blast(3400, .2, 1); p.tone('sine', 220, 55, .14, 1); p.noise('bandpass', 1400, 400, .35, .8, { dl: .08, q: 4, flut: [29, .9] }); p.room('room', .35); }, .85); },
      boom({ take }) { take('decoy_boom', .6, p => { p.struck('flesh', 190, 1.2, { d: 1.2 }); p.noise('lowpass', 2600, 400, .08, 1); p.tone('square', 190, 120, .3, .3, { dl: .1, lp: 1500, vib: [31, 45] }); p.struck('plastic', 700, .7, { dl: .02 }); }, .6); },
      reload({ take }) { take('decoy_reload', 1.4, p => { for (let i = 0; i < 3; i++) { p.noise('bandpass', 500, 1900, .18, 1, { dl: .22 + i * .3, a: .06, q: 2 }); p.struck('plastic', 240 + i * 90, .6, { dl: .4 + i * .3 }); } p.tone('sine', 500, 1300, .16, .6, { dl: 1.1, vib: [44, 90] }); }, .14); },
    },
    limits: { loud: .45, feel: 'blunt' },
    duel: 0, bot: {}, puff: { c: '#fff', d: '#ff9ccf', v: 14, n: 3, s: .3, life: .45, star: 0 },
  },

  // ---- gravity boots, on somebody else, the wrong way round
  upgun: {
    cd: .7, clip: 5, rel: 1.6, kick: 11, shake: .12, punch: .22, range: 36, speed: 42, hit: 24, total: 70, boom: 4,
    // kings and giants stay down, and nobody goes up twice in a row
    onHit(p, d, by) {
      if (d.by === d.to || big(p) || (again.get(p.id) || 0) > G.time) return;
      again.set(p.id, G.time + 5.5); k.status(p, 'lift', 3, by);
    },
    tick(g, dt) { for (const q of G.players.values()) lift(q, dt); if (G.mode == 'zombie') for (const q of G.targets()) lift(q, dt); crashDown(dt); },
    clear() { floating.clear(); again.clear(); landings.clear(); },
    fire(p, o, d, seed, mine) {
      k.toss('upgun', p, o, d, seed, mine);
      if (mine) k.kickBack(p, d, p.ground ? 2 : 5);
      k.muzzle(p, m1); stars(m1, 10, '#c9a2ff', 7); cloud(m1, 4, '#fff', '#c9a2ff', .22); G.fx?.ring?.(m1, 1.1, .18, '#8ee03a');
    },
    shots: {
      upgun: {
        look: ['upgun.boot', 'rock', 1.3], cap: 16, push: 1,
        start(s) { s.v.copy(s.d).multiplyScalar(42); s.life = 36 / 42; s.r = .34; },
        step(s, dt) {
          const h = k.sweep(s, dt); k.face(s, s.v); s.g.rotateX(s.t * 14);
          if ((s.tick -= dt) < 0) { s.tick = .03; k.spark(s.p, { v: { x: k.rr(-1, 1), y: k.rr(4, 8), z: k.rr(-1, 1) }, c: Math.random() < .5 ? '#c9a2ff' : '#8ee03a', s: .9, life: .22, g: 0 }); }
          if (h?.pl || h?.veh) k.strike(s, h, 24, 3);
          if (h?.pl && s.mine && !big(h.pl)) landings.set(h.pl.id, { by: s.by, t: 0 });
          if (h || s.t > s.life) {
            cloud(s.p, 5, '#fff', '#a35cff', .3); stars(s.p, 12, '#c9a2ff', 9);
            G.fx?.ring?.(s.p, 2, .3, '#a35cff', 0);
            if (h?.pl) k.sound('upgun_up', s.p);
            k.drop(s, true);
          }
        },
      },
    },
    look: {
      s: .36, p: [.47, -.44, -.86], m: [0, 1.25], fl: 0,
      pose(v) { const a = bump(v.act, 0, .36); v.o.z += .22 * a; v.o.rx -= .3 * a; v.o.y += .02 * sin(v.t * 2.4); },       // it wants to float
      load(t, v) {
        const e = bump(t, 0, .9);
        v.o.rx -= .35 * e; v.o.rz += .45 * bump(t, .1, .8);
        v.lh.z += .45 * bump(t, .2, .68); v.lh.y += .28 * bump(t, .2, .68);
        v.o.z += .14 * bump(t, .68, .8) - .03 * bump(t, .82, .95);                          // stomped home
      },
    },
    move(b, m) {
      b.spin = (b.spin || 0) + m.dt * (m.k >= 0 ? 4 + 20 * m.k : m.act < .45 ? 28 : 3);
      b.coil.position.set(0, 0, .02); b.coil.rotation.z = b.spin;
      const r = m.k, here = r >= 0 ? ramp(r, .3, .68) : m.act < .5 ? 0 : ramp(m.act, .5, .68);
      grow(b.boot, here < .02 ? .001 : .4 + .6 * here, 0, 0, .95);
      b.boot.position.z += (r >= 0 ? .7 * (1 - here) : 0);
      b.boot.position.y += .04 * sin(m.t * 5) * here;
    },
    sound({ take }) {
      take('upgun', .8, p => { p.tone('sine', 55, 230, .5, 1, { stay: .5, vib: [17, 9] }); p.tone('sawtooth', 110, 900, .4, .35, { lp: 2400, a: .03 }); p.struck('log', 120, 1.1, { d: .8 }); p.noise('lowpass', 2600, 300, .12, 1); p.tone('triangle', 400, 1900, .3, .35, { dl: .2, vib: [24, 120] }); }, 1);
    },
    sounds: {
      up({ take }) { take('upgun_up', 1.1, p => { p.tone('triangle', 200, 1500, .85, .8, { vib: [9, 60], stay: .6 }); p.noise('bandpass', 400, 3400, .8, .5, { a: .3, q: 3 }); p.struck('steel', 880, .4, { dl: .05 }); }, .55); },
      down({ take }) { take('upgun_down', .7, p => { p.tone('sine', 1500, 170, .55, .8, { stay: .6 }); p.tone('triangle', 750, 90, .55, .4, { stay: .6 }); }, .45); },
      reload({ take }) { take('upgun_reload', 1.3, p => { p.tone('sawtooth', 60, 240, .9, .4, { lp: 900, a: .15, vib: [21, 7], stay: .6 }); p.struck('skin', 130, .9, { dl: .45 }); p.part('clack', 1.5, { dl: 1.02, size: 1.4 }); p.struck('steel', 520, .6, { dl: 1.05, d: .3 }); }, .14); },
    },
    limits: { loud: .55, feel: 'heavy' },
    duel: 1, bot: {}, puff: { c: '#c9a2ff', d: '#8ee03a', v: 26, n: 3, s: .24, life: .4 },
  },
};
