// Everything drawn flat on the fx canvas: hit mark, damage numbers, arcs to who hurt me, red edge, speed lines, scope and
// crosshair, streak words. Redrawn only when something changed (see the key built in draw).

import { downed, unseen } from '../status/traits.ts';
import { G, clamp } from '../core.ts';
import { less as calm } from '../comfort.ts';
import { arcs, c2, cv, golden, pops, still } from '../fx.ts';
import { A, B, E, camP } from './base.ts';
import { INK, TAU, YEL } from './sizes.ts';
import { fx } from './effects.ts';
import { st } from './state.ts';

// ---------- the 2D layer
function badge(x, y, a, kind) {
  c2.save();
  c2.translate(x, y);
  c2.fillStyle = kind == 'gold' ? YEL : '#fff';
  c2.strokeStyle = INK;
  c2.lineWidth = 5;
  c2.lineJoin = 'round';
  c2.save();
  c2.rotate(a);
  c2.beginPath();
  c2.moveTo(36, 0);
  c2.lineTo(22, -11);
  c2.lineTo(22, 11);
  c2.closePath();
  c2.stroke();
  c2.fill();
  c2.restore();
  c2.beginPath();
  c2.arc(0, 0, 21, 0, 7);
  c2.fillStyle = INK;
  c2.fill();
  c2.fillStyle = YEL;
  c2.strokeStyle = '#8a5a00';
  c2.lineWidth = 1.5;
  c2.beginPath();
  if (kind == 'gold') {
    c2.moveTo(-11, -7);
    c2.quadraticCurveTo(-9, 11, 12, 6);
    c2.lineTo(13, 2);
    c2.quadraticCurveTo(-1, 4, -6, -9);
  } else {
    c2.moveTo(-11, 8);
    c2.lineTo(-13, -6);
    c2.lineTo(-5, 0);
    c2.lineTo(0, -10);
    c2.lineTo(5, 0);
    c2.lineTo(13, -6);
    c2.lineTo(11, 8);
  }
  c2.closePath();
  c2.fill();
  c2.stroke();
  c2.restore();
}
function pointer(pos, y, kind) {
  A.set(pos.x, pos.y + y, pos.z).applyMatrix4(G.cam.matrixWorldInverse);
  const back = A.z > -0.1,
    { W, H } = G;
  B.copy(A).applyMatrix4(G.cam.projectionMatrix);
  if (!back && Math.abs(B.x) < 0.94 && Math.abs(B.y) < 0.9) {
    return false;
  }
  const a = Math.atan2(-A.y, A.x || 0.001),
    x = W / 2 + Math.cos(a) * (W / 2 - 62);
  // the corners belong to the scores and the chaos box
  const side = Math.abs(x - W / 2) > W / 2 - 290,
    top = Math.min(side ? 222 : 150, H * 0.5);
  badge(x, Math.max(top, H / 2 + Math.sin(a) * H * 0.29), a, kind);
  return true;
}
function text(txt, x, y, s, c, r, a) {
  c2.save();
  c2.translate(x, y);
  c2.rotate(r);
  c2.globalAlpha = a;
  c2.font = `${s}px Bungee,Impact,sans-serif`;
  c2.lineWidth = s * 0.26;
  c2.strokeStyle = INK;
  c2.strokeText(txt, 0, 0);
  c2.fillStyle = c;
  c2.fillText(txt, 0, 0);
  c2.restore();
}
const springy = (t) => (t < 0.07 ? 0.5 + (t / 0.07) * 0.9 : 1 + 0.4 * Math.exp(-(t - 0.07) * 14));
function strokes(pts, w, c, a = 1) {
  c2.globalAlpha = a;
  c2.strokeStyle = c;
  c2.lineWidth = w;
  c2.lineCap = 'round';
  c2.beginPath();
  for (let i = 0; i < pts.length; i += 4) {
    c2.moveTo(pts[i], pts[i + 1]);
    c2.lineTo(pts[i + 2], pts[i + 3]);
  }
  c2.stroke();
  c2.globalAlpha = 1;
}
function redEdge() {
  if (st.gradRed) {
    return st.gradRed;
  }
  st.gradRed = document.createElement('canvas');
  st.gradRed.width = 160;
  st.gradRed.height = 90;
  const x = st.gradRed.getContext('2d');
  x.scale(160, 90);
  const g = x.createRadialGradient(0.5, 0.5, 0.32, 0.5, 0.5, 0.74);
  g.addColorStop(0, 'rgba(226,24,60,0)');
  g.addColorStop(1, 'rgba(226,24,60,1)');
  x.fillStyle = g;
  x.fillRect(0, 0, 1, 1);
  return st.gradRed;
}
function speedLines(W, H, k) {
  const seed = Math.floor(performance.now() / 70),
    R = Math.hypot(W, H) / 2,
    pts = [];
  for (let i = 0; i < 22; i++) {
    const h = Math.abs(Math.sin((seed + i * 17) * 12.9898) * 43758.5) % 1,
      a = ((i + h) / 22) * TAU;
    const from = R * (0.62 + 0.25 * ((h * 7) % 1)),
      to = R * 1.05;
    pts.push(
      W / 2 + Math.cos(a) * from,
      H / 2 + Math.sin(a) * from,
      W / 2 + Math.cos(a) * to,
      H / 2 + Math.sin(a) * to,
    );
  }
  strokes(pts, 2.5, '#fff', 0.38 * k);
}
/** Redraws the 2D layer when something on it changed. */
export function draw(cam, raw) {
  const { W, H } = G,
    me = G.self(),
    playing = G.canPlay() && me?.alive,
    show = G.mode != 'menu' && !G.screen;
  st.hm = Math.max(0, st.hm - raw * 6);
  st.flashA *= Math.exp(-raw * 7);
  if (st.flashA < 0.01) {
    st.flashA = 0;
  }
  st.hurtA = Math.max(0, st.hurtA - raw * 1.8);
  const fast = playing && !still() ? clamp((me.v.length() - 20) / 14, 0, 1) : 0;
  st.speedK += (fast - st.speedK) * Math.min(1, raw * 8);
  if (st.speedK < 0.03) {
    st.speedK = 0;
  }
  for (let i = pops.length; i--;) {
    if ((pops[i].t += raw) > (pops[i].big ? 1 : 0.6)) {
      pops.splice(i, 1);
    }
  }
  for (let i = arcs.length; i--;) {
    if ((arcs[i].t += raw) > 1.1) {
      arcs.splice(i, 1);
    }
  }
  if (st.streak && (st.streak.t += raw) > 1.5) {
    st.streak = null;
  }
  const spread = clamp(fx.spread || 0, 0, 60);
  fx.spread *= Math.exp(-raw * 8);

  const lowHp = playing ? clamp((38 - me.hp) / 38, 0, 1) : 0;
  let gold = null,
    crown = null;
  if (show && G.phase == 'play') {
    for (const p of G.players.values()) {
      if (p !== me && p.alive) {
        if (p.golden) {
          gold = p;
        }
        if (p.crown && !unseen(p)) {
          crown = p;
        }
      }
    }
    if (!gold && golden && !me?.golden) {
      gold = golden;
    }
  }
  // a still crosshair needs no redraw at all
  if (fx.early > 0) {
    fx.early -= raw;
  }
  const moving =
    show &&
    (fx.early > 0 ||
      st.hm ||
      st.flashA ||
      st.hurtA ||
      st.speedK ||
      lowHp ||
      pops.length ||
      arcs.length ||
      st.streak ||
      gold ||
      crown);
  // closes up with zoom, and the scope has its own
  const zoom = clamp(G.player?.zoom || 0, 0, 1);
  st.aim += (zoom - st.aim) * Math.min(1, raw * 16);
  // the card before a Horror hunt stands where the crosshair is
  const covered = !!G.horror?.on && G.horror.s.phase == 'reveal';
  const key = playing
    ? 'x' +
      +covered +
      Math.round(spread * 2) +
      ' ' +
      Math.round(st.aim * 14) +
      (lens > 0.4) +
      Math.round((fx.charge || 0) * 24) +
      (fx.early > 0)
    : '';
  if (!moving && !st.dirty && key == st.lastKey) {
    return;
  }
  st.lastKey = key;
  c2.setTransform(1, 0, 0, 1, 0, 0);
  c2.clearRect(0, 0, cv.width, cv.height);
  st.dirty = !!moving;
  if (!show) {
    return;
  }
  const s = cv.width / W;
  c2.setTransform(s, 0, 0, s, 0, 0);
  c2.lineJoin = 'round';
  c2.textAlign = 'center';
  c2.textBaseline = 'middle';

  if (st.flashA) {
    c2.globalAlpha = st.flashA;
    c2.fillStyle = st.flashC;
    c2.fillRect(0, 0, W, H);
    c2.globalAlpha = 1;
  }
  const pulse = still() ? 0.8 : 0.75 + 0.25 * Math.sin(performance.now() * 0.006);
  const red = Math.max(st.hurtA * 0.45, lowHp * 0.7 * pulse) * (G.save.data.set.calm ? 0.6 : 1);
  if (red > 0.01) {
    c2.globalAlpha = red;
    c2.drawImage(redEdge(), 0, 0, W, H);
    c2.globalAlpha = 1;
  }
  if (st.speedK) {
    speedLines(W, H, st.speedK);
  }

  for (const p of pops) {
    const q = B.copy(p.p).project(cam);
    if (q.z > 1 || (!p.big && (Math.abs(q.x) > 1.05 || Math.abs(q.y) > 1.05))) {
      continue;
    }
    const k = p.t / (p.big ? 1 : 0.6),
      m = p.big ? Math.min(170, W * 0.4) : 20;
    const size = p.s * springy(p.t) * (p.big ? Math.min(1, W / 700) : 1);
    const x = clamp(((q.x + 1) / 2) * W + (p.big ? 0 : p.x), m, W - m);
    const y = clamp(((1 - q.y) / 2) * H - k * (p.big ? 30 : 56), 120, H - 120);
    text(p.txt, x, y, size, p.c, p.r, k > 0.7 ? (1 - k) / 0.3 : 1);
  }
  if (crown && crown !== gold) {
    pointer(crown.p, 2, 'crown');
  }
  if (gold) {
    pointer(gold.p, 2, 'gold');
  }
  for (const a of arcs) {
    hurtArc(a, W / 2, H / 2, cam);
  }
  if (st.streak) {
    const k = st.streak.t / 1.5;
    text(
      st.streak.txt,
      W / 2,
      H * 0.3,
      Math.min(st.streak.s, W / (st.streak.txt.length * 0.78)) * springy(st.streak.t),
      YEL,
      st.streak.r,
      k > 0.75 ? (1 - k) * 4 : 1,
    );
  }
  if (playing && !G.variant?.locked && !covered && !downed(me)) {
    crosshair(W / 2, H / 2, spread * (1 - st.aim * 0.45));
  }
}
function hurtArc(a, x, y, cam) {
  A.copy(a.p).sub(camP);
  E.setFromQuaternion(cam.quaternion, 'YXZ');
  // angle of the attacker around you, 0 straight ahead
  const ang = Math.atan2(A.x, -A.z) + E.y - Math.PI / 2,
    R = Math.min(G.H * 0.2, 120),
    k = 1 - a.t / 1.1;
  c2.lineCap = 'round';
  for (const [w, c] of [
    [14, INK],
    [8, '#ff4d5e'],
  ]) {
    c2.globalAlpha = Math.min(1, k * 1.6);
    c2.strokeStyle = c;
    c2.lineWidth = w;
    c2.beginPath();
    c2.arc(x, y, R, ang - 0.32, ang + 0.32);
    c2.stroke();
  }
  c2.globalAlpha = 1;
}
const plus = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  ex = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ],
  seg = new Array(16);
function rays(dirs, x, y, from, len) {
  dirs.forEach(([a, b], i) => {
    seg[i * 4] = x + a * from;
    seg[i * 4 + 1] = y + b * from;
    seg[i * 4 + 2] = x + a * (from + len);
    seg[i * 4 + 3] = y + b * (from + len);
  });
  return seg;
}
// the sniper scope, 0 off to 1 on. Drawn as a picture in the page, so it is sharp at any size
let lens = 0,
  glass = null;
/** Shows the sniper scope, k 0..1. */
export function scope(k) {
  k = Math.round(clamp(k || 0, 0, 1) * 25) / 25;
  if (k == lens) {
    return;
  }
  lens = k;
  if (!glass) {
    glass = document.createElement('div');
    glass.id = 'lens';
    glass.setAttribute('aria-hidden', 'true');
    // fine lines, thick ends and a few steps below the middle
    const thin = 'M-31 0H-4M4 0H31M0 -31V-4M0 4V31M-2.600 9H2.600M-2 15H2M-1.500 21H1.500',
      thick = 'M-37 0H-25M25 0H37M0 -37V-25M0 25V37';
    glass.innerHTML =
      '<svg viewBox="-50 -50 100 100"><defs><radialGradient id="lensin"><stop offset=".8" stop-color="#1c1230" stop-opacity="0"/><stop offset="1" stop-color="#1c1230" stop-opacity=".6"/></radialGradient></defs>' +
      '<circle r="38" fill="url(#lensin)"/><g fill="none" stroke-linecap="round">' +
      `<path d="${thin}" stroke="#fff" stroke-opacity=".75" stroke-width="1.100"/><path d="${thin}" stroke="#1c1230" stroke-width=".5"/><path d="${thick}" stroke="#1c1230" stroke-width="1.800" stroke-linecap="butt"/>` +
      '<path d="M-31 -12A33.200 33.200 0 0 1 -12 -31" stroke="#fff" stroke-opacity=".55" stroke-width="2.200"/>' +
      '<circle r="41" stroke="#1c1230" stroke-width="7"/><circle r="41" stroke="#7c3df0" stroke-width="4.600"/><path d="M-36 -19.600A41 41 0 0 1 -19.600 -36" stroke="#b58cff" stroke-width="2"/></g>' +
      '<circle r="1.300" fill="#ff3d6e" stroke="#1c1230" stroke-width=".4"/></svg>';
    cv.before(glass);
  }
  glass.hidden = !k;
  // the HUD makes room for the round window
  document.getElementById('hud')?.classList.toggle('scoped', k > 0.2);
  glass.style.opacity = Math.min(1, k * 1.6);
  glass.firstChild.style.transform = calm.matches ? '' : `scale(${1.35 - 0.35 * k})`;
  st.dirty = true;
}
function crosshair(x, y, spread) {
  if (lens <= 0.4) {
    rays(plus, x, y, 13 - st.aim * 7 + spread, 9);
    strokes(seg, 7, INK);
    strokes(seg, 3.4, '#fff');
    c2.fillStyle = YEL;
    c2.beginPath();
    c2.arc(x, y, 3, 0, 7);
    c2.fill();
  }
  // how far a charged weapon is pulled: the ring goes round and turns yellow
  const q = fx.charge || 0,
    R = 27 + spread;
  if (q > 0) {
    c2.lineCap = 'round';
    for (const [w, col] of [
      [q >= 1 ? 12 : 10, INK],
      [q >= 1 ? 7 : 5, q >= 1 ? YEL : '#fff'],
    ]) {
      c2.strokeStyle = col;
      c2.lineWidth = w;
      c2.beginPath();
      c2.arc(x, y, R, -Math.PI / 2, Math.PI * (2 * q - 0.5));
      c2.stroke();
    }
  }
  if (fx.early > 0) {
    text('Hold', x, y + R + 14, 18, YEL, 0, Math.min(1, fx.early * 3));
  }
  if (st.hm) {
    rays(ex, x, y, 8 + st.hm * 9, 11);
    strokes(seg, 8, INK, Math.min(1, st.hm * 2));
    strokes(seg, 4.5, st.hmc, Math.min(1, st.hm * 2));
  }
}
