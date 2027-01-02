// Where the podium can stand on a map (spot, open), where the camera goes so it fits the free space of the screen,
// and the animation beats with their sounds. Any key or tap skips to the end (skip).

import * as THREE from 'three';
import * as rewards from '../rewards.ts';
import * as career from '../career.ts';
import { V, clamp } from '../core.ts';
import { $ } from '../ui/dom.ts';
import { calm } from '../comfort.ts';
import { G, root } from './ctx.ts';
import { ACROSS, CARDS, DONE, HEAD, HIGH, MID, SAD, STAMP, TAN } from './tables.ts';
import { countdown } from '../results.ts';
import { RS } from './state.ts';

// where on the map the stage hangs: looked for from all round, for the view with the most built things behind it and
// nothing in the way. The stage is clear of blocks, the camera looks level across the map
export function spot() {
  const found = [];
  const W = G.world,
    deep = W.map.deep,
    edge = Math.max(W.bounds.x, W.bounds.z),
    D = 13;
  const o = V(),
    d = V();
  for (let i = 0; i < 12; i++) {
    for (const far of [0.75, 1, 1.25]) {
      for (const up of [6, 10, 15, 21]) {
        const a = (i * Math.PI) / 6,
          sin = Math.sin(a),
          cos = Math.cos(a),
          R = edge * far;
        const y = Math.max(up, (deep || 0) + 5),
          x = sin * R,
          z = cos * R;
        let score = 0;
        o.set(x + sin * D, y + MID + 0.5, z + cos * D);
        // the lower half of the picture counts, and above it only a little sky is wanted
        for (const [pitch, worth] of [
          [0.1, -0.2],
          [-0.02, 0.5],
          [-0.1, 1],
          [-0.19, 1],
          [-0.27, 0.7],
        ]) {
          for (let k = -3; k <= 3; k++) {
            const yaw = a + k * 0.13;
            d.set(-Math.sin(yaw), pitch, -Math.cos(yaw)).normalize();
            const h = W.ray(o, d, 130);
            if (!h || h.kind == 'bound') {
              continue;
            }
            // nothing big right behind the heads either
            if (h.t < D + 5 || (pitch > -0.05 && Math.abs(k) < 2 && h.t < D + 12)) {
              score -= 8;
            } else if (h.kind == 'block') {
              score += worth * (h.t < 60 + D ? 1 : 0.4);
            } else if (!deep && worth > 0) {
              score += 0.1;
            }
          }
        }
        // room for the stage itself
        for (let j = -5; j <= 5; j += 2.5) {
          for (let h = 0; h <= 5; h += 1) {
            for (const b of [-2, 0, 2]) {
              if (W.solid(x + cos * j + sin * b, y + h, z - sin * j + cos * b)) {
                score -= 3;
              }
            }
          }
        }
        found.push({ score, x, y, z, a });
      }
    }
  }
  found.sort((a, b) => b.score - a.score);
  return found.slice(0, 10).find(open) || found[0];
}
// blocks are not all there is: poles, wires and trees are plain meshes. None may stand where the monkes do
function open({ x, y, z, a }) {
  const ray = new THREE.Raycaster(),
    from = V(),
    to = V(),
    sin = Math.sin(a),
    cos = Math.cos(a),
    D = 13;
  const things = [];
  G.scene.traverseVisible((m) => {
    if (
      m.isMesh &&
      !m.isSkinnedMesh &&
      m.material.depthWrite !== false &&
      m.material.side !== THREE.BackSide &&
      m.geometry.attributes.position
    ) {
      things.push(m);
    }
  });
  from.set(x + sin * D, y + MID + 0.5, z + cos * D);
  ray.camera = G.cam;
  for (const j of [-2.6, -1.3, 0, 1.3, 2.6]) {
    for (const h of [1.2, 2.6, 4]) {
      to.set(x + cos * j, y + h, z - sin * j).sub(from);
      ray.far = to.length() + (h > 2 ? 12 : 1.5);
      ray.near = D - 3;
      ray.set(from, to.normalize());
      if (ray.intersectObjects(things, false).length) {
        return false;
      }
    }
  }
  return true;
}
// the free space between the cards, on the screen. The same for every game: as if both cards were always there
function space() {
  const W = G.W,
    H = G.H,
    box = (s) => $(s, root).getBoundingClientRect();
  const head = box('.rs-head'),
    foot = box('.rfoot'),
    l = box('.rs-l'),
    r = box('.rs-r');
  if (W < H) {
    return { x0: 0, x1: W, y0: head.bottom, y1: ([l, r, foot].find((box) => box.height)?.top ?? foot.top) - 10 };
  }
  const h1 = $('.wintitle', root),
    card = Math.max($('.rlist', root).offsetWidth, $('.pt-res', root)?.offsetWidth || 0),
    x0 = l.left + card + 8;
  // the vote sits under the ranking, left of all this. A name plate is two lines at most
  const tag = $('.rs-tags b', root),
    th = tag ? parseFloat(getComputedStyle(tag).fontSize) * 2.3 + 10 : 0;
  return {
    x0,
    x1: W - x0,
    y0: head.top + parseFloat(getComputedStyle(h1).fontSize) * 1.7,
    y1: H - 14,
    head: head.bottom,
    row: box('.rfoot .row'),
    th,
  };
}
const P = V();
export function frame(raw) {
  const r = G.rules?.results;
  if (r) {
    countdown(r);
  }
  const q = RS.stage;
  if (!q) {
    return;
  }
  const was = q.t;
  q.t += raw;
  beats(was, q.t);
  for (const c of q.hid) {
    c.visible = false;
  }
  for (const m of q.who) {
    const fall = calm ? 0 : clamp((m.at - q.t) / 0.45, 0, 1);
    if (m.s.play == 'dance') {
      m.s.beat = G.audio?.beat ?? 0;
    }
    m.g.position.y = m.y + fall * fall * 9;
    m.g.visible = calm || q.t > m.at - 0.45;
    if (!m.landed && !fall) {
      m.landed = true;
      if (q.t < 2 && !calm) {
        G.audio?.play?.('land', { own: 1, pitch: 1 - m.i * 0.08 });
      }
    }
    // a squash as they hit the step
    const sq = calm ? 0 : Math.max(0, 1 - Math.abs(q.t - m.at - 0.08) / 0.1);
    m.g.scale.set(1 + sq * 0.18, 1 - sq * 0.2, 1 + sq * 0.18);
    m.tick(raw, fall ? SAD : m.s);
  }
  if (q.car?.spin && !calm) {
    q.car.spin.rotation.y += 14 * raw;
    q.car.tail.rotation.x += 22 * raw;
  }
  if ((q.next -= raw) < 0 && q.cheer && !calm && q.t < 9) {
    q.next = 0.5;
    G.fx?.confetti?.(q.g.localToWorld(V((Math.random() - 0.5) * 8, 6, -1)));
  }
  if ((q.look -= raw) < 0 || q.w != G.W || q.h != G.H) {
    q.look = 0.25;
    q.w = G.W;
    q.h = G.H;
    q.box = space();
  }
  const b = q.box,
    c = G.cam;
  const cx = (b.x0 + b.x1) / 2;
  let y1 = b.y1,
    px,
    dist,
    cy;
  for (let i = 0; i < 8; i++) {
    // pixels for one metre: as big as the space allows. The floor of the stage stands on the bottom of it
    px = Math.max(12, Math.min((b.x1 - b.x0) / ACROSS, (y1 - b.y0) / HIGH));
    dist = G.H / (2 * px * TAN);
    cy = y1 - Math.max(0, y1 - b.y0 - HIGH * px) * 0.4 - (MID + 0.4) * px;
    if (!b.row || cx + 3.5 * px < b.row.left) {
      break;
    }
    // the name on the lowest block, which has to end over the buttons
    const over = cy + ((MID + 0.5 - 0.55) / (dist - 0.95) - 0.5 / dist) * px * dist + 5 + b.th - (b.row.top - 6);
    if (over < 1) {
      break;
    }
    y1 -= over;
  }
  const sway = calm ? 0 : Math.sin(q.t * 0.25) * 0.5;
  // whatever stands between the camera and the stage is simply not drawn
  c.fov = 34;
  c.aspect = G.W / G.H;
  c.near = Math.max(1, dist - 3.4);
  // a touch from above, so the horizon runs behind their chests
  P.set(sway, MID + 0.5, dist);
  q.g.localToWorld(P);
  c.position.copy(P);
  P.set(0, MID, 0);
  q.g.localToWorld(P);
  c.lookAt(P);
  c.setViewOffset(G.W, G.H, G.W / 2 - cx, G.H / 2 - cy, G.W, G.H);
  c.updateMatrixWorld();
  // the chopper hangs between the headline and the heads, as big as fits there
  if (q.car?.spin && b.head) {
    const { min, max } = q.car.box,
      top = b.head + 12,
      room = cy - (4.2 - MID) * px - top;
    const size = clamp(room / (((max.y - min.y) * px * dist) / (dist + 14)), 0.4, 0.85);
    const high = MID + 0.5 - ((top - cy) / (px * dist) + 0.5 / dist) * (dist + 14 - max.z * size);
    q.car.g.scale.setScalar(size);
    q.car.g.position.y = high - max.y * size - 0.25 + (calm ? 0 : Math.sin(q.t * 1.7) * 0.25);
  }
  // the dome of the sky is small and sits round the camera: it has to stay past the near edge
  G.world.env?.sky.scale.setScalar(20);
  // the haze of the map stays far off, whatever it is during the game
  if (q.fog) {
    G.scene.fog.near = dist + 45;
    G.scene.fog.far = dist + 220;
  }
  const hemi = G.world.env?.hemi;
  if (hemi) {
    hemi.intensity = Math.max(hemi.intensity, 1.35);
  }
  // each name on the front of its own block, just as far under the feet
  const most = Math.round(clamp(q.apart * px - 4, 60, 210));
  for (const m of q.who) {
    P.set(m.x, m.y, m.z + 0.95);
    q.g.localToWorld(P).project(c);
    const x = clamp(((P.x + 1) / 2) * G.W, b.x0 + most / 2, Math.max(b.x0 + most / 2, b.x1 - most / 2));
    const y = Math.min(((1 - P.y) / 2) * G.H + 5, G.H - 36);
    m.tag.style.transform = `translate(${x}px,${y}px) translateX(-50%)`;
    if (m.most !== most) {
      m.tag.style.maxWidth = (m.most = most) + 'px';
    }
  }
}

// ---------- the beats ----------
function beats(was, t) {
  const passed = (x) => was < x && t >= x;
  if (passed(HEAD)) {
    root.classList.add('s1');
    G.audio?.play?.('boom', { own: 1, vol: 0.35, pitch: 1.5 });
  }
  if (passed(CARDS)) {
    root.classList.add('s2');
    G.rsHold = false;
    if ($('.zh-won', root)) {
      G.audio?.play?.('crown', { own: 1 });
    }
  }
  if (passed(STAMP)) {
    root.classList.add('s3');
    if ($('.newrec', root)) {
      G.audio?.play?.('crown', { own: 1 });
      G.fx?.shake?.(0.25);
    }
  }
}
export const running = () => !!RS.stage && G.screen == 'results' && RS.stage.t < DONE;
// straight to the end of it
export function skip() {
  root.classList.add('s1', 's2', 's3');
  G.rsHold = false;
  rewards.rush();
  career.rush();
  if (RS.stage) {
    RS.stage.t = Math.max(RS.stage.t, DONE);
  }
}
