// Behind the menus: the slowly circling map and my monke on the home page with name and rank over his head. It moves
// the game camera, so leaveMenuCam() must run when a match starts (ui/start.ts does).

import * as career from '../career.ts';
import { calm } from '../comfort.ts';
import { showMonke } from '../locker.ts';
import { tossed } from '../hero.ts';
import { moveAt, clock } from '../crew.ts';
import { G } from './ctx.ts';
import { pickMode } from './screens.ts';
import { UI } from './state.ts';
import { $, H } from './dom.ts';
import { plate } from './lobby.ts';

const IDLE = { play: 'rest' };
const DANCE = { play: 'rest', fx: 'dance', beat: 0, dance: '' };

// ---------- the city behind the menus ----------
export let hero = null;
let orbit = 0;
let menuCam = false;
export function menuFrame(raw) {
  const c = G.cam,
    s = G.screen;
  orbit += raw * (calm ? 0 : 0.05);
  // outside the edge of the map and above the trees, so nothing stands in the way on any map
  const ox = Math.sin(orbit),
    oz = Math.cos(orbit),
    edge = Math.max(G.world?.bounds.x || 44, G.world?.bounds.z || 44) + 7,
    far = edge / Math.max(Math.abs(ox), Math.abs(oz)) ** 0.6;
  c.position.set(ox * far, 27, oz * far);
  c.lookAt(0, 5, 0);
  const fov = G.W < G.H ? 62 : 48;
  if (c.fov != fov || !menuCam) {
    c.fov = fov;
    c.aspect = G.W / G.H;
    c.updateProjectionMatrix();
    menuCam = true;
  }
  const d = G.save.data;
  if (!hero) {
    hero = showMonke(d);
    hero.t = 0;
    c.add(hero.g);
  }
  hero.set(d);
  hero.g.visible = s == 'home' && !pickMode;
  if (!hero.g.visible) {
    return;
  }
  queueMicrotask(overHead); // once this frame has placed him
  hero.t += raw;
  const tall = G.W < G.H,
    k = Math.tan((c.fov * Math.PI) / 360),
    bob = calm ? 0 : (Math.sin(hero.t * 1.3) + 1) * 0.05;
  if (hero.w != G.W || hero.h != G.H || hero.n != UI.$next.hidden) {
    // it stands in the free space, left of the panel and right of the next thing to unlock. On a phone between the two
    hero.w = G.W;
    hero.h = G.H;
    hero.n = UI.$next.hidden;
    const box = (q) => $(q).getBoundingClientRect(),
      bar = box('#bar'),
      side = box('.home .side'),
      card = box('.corner');
    const top = (tall ? card.bottom + 8 : bar.bottom + 18) + 12;
    hero.roof = top - 20;
    const low = tall ? side.top - 10 : G.H - Math.max(22, G.H * 0.05);
    const right = tall ? G.W : side.left,
      left = tall || card.right > right * 0.6 ? 0 : card.right * 0.55;
    const px = Math.max(80, Math.min(low - top, (right - left) * 1.1)),
      x = (left + right) / 2;
    const z = Math.max(6.5, (4 * G.H) / px / (2 * k));
    // close to the camera and small, so no wall can stand in between. It looks the same
    hero.z = 1.6;
    hero.g.scale.setScalar(hero.z / z);
    hero.k = hero.z / z;
    hero.y = (1 - (2 * low) / G.H) * k * hero.z + 0.06 * hero.k;
    hero.x = ((2 * x) / G.W - 1) * k * c.aspect * hero.z;
  }
  hero.yaw = tall ? 0 : 0.12;
  // in somebody's hand, or on his way back
  if (tossed(hero, raw)) {
    return;
  }
  hero.g.position.set(hero.x, hero.y + bob * hero.k, -hero.z);
  hero.g.rotation.set(
    0,
    hero.yaw + (calm ? 0 : Math.sin(hero.t * 0.7) * 0.15),
    calm ? 0 : Math.sin(hero.t * 1.1) * 0.03,
  );
  if (!calm) {
    DANCE.beat = G.audio?.beat ?? 0;
    DANCE.dance = moveAt(clock(raw), 0);
  }
  hero.tick(raw, calm ? IDLE : DANCE);
}
// my own over his head, wherever he is thrown
function overHead() {
  const e = $('.above');
  if (!hero?.g.visible) {
    return;
  }
  const d = G.save.data,
    rank = career.mine(),
    sig = [d.name, d.tag, d.title, rank.i, rank.step, rank.pr].join('|'),
    p = hero.g.position,
    k = Math.tan((G.cam.fov * Math.PI) / 360),
    far = -p.z;
  if (e.sig !== sig || e.w != G.W) {
    e.sig = sig;
    e.w = G.W;
    H(e, false);
    plate(e, d.name, d, rank.i, rank.step, rank.pr);
    e.tall = e.offsetHeight;
  }
  const y = ((1 - (p.y + 3.35 * hero.g.scale.y) / (far * k)) / 2) * G.H;
  // no room under the bar, or a window that is just being resized: no name
  H(e, !(far > 0.1) || y - e.tall < hero.roof || G.W != innerWidth);
  e.style.transform = `translate(${(((p.x / (far * k * G.cam.aspect) + 1) / 2) * G.W).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
}
export function leaveMenuCam() {
  menuCam = false;
  if (hero) {
    hero.drop();
    hero = null;
  }
  G.cam.fov = G.save.data.set.fov;
  G.cam.aspect = G.W / G.H;
  G.cam.updateProjectionMatrix();
}
