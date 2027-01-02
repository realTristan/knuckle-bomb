// One sign on the screen for a place in a special match: on it when it is in view, at the edge pointing there when not,
// also behind, above and below, with how far it is. The looks are those of Banana heist (variants2.css)
import * as THREE from 'three';
import { G } from '../core.ts';

const T = new THREE.Vector3();
// A sign that points at a place, used by several kinds and js/rules
export function makeMark(pic, colour) {
  const box = document.createElement('div');
  box.className = 'hv-marks';
  box.innerHTML = '<div class="hv-mark" hidden><i></i><span></span><b></b></div>';
  document.getElementById('hud')?.append(box);
  const e = box.firstChild as HTMLElement,
    [arrow, ico, dist] = e.children as unknown as HTMLElement[];
  e.style.setProperty('--team', colour);
  ico.innerHTML = pic;
  const off = () => {
    if (!e.hidden) {
      e.hidden = true;
    }
  };
  return {
    off,
    remove: () => box.remove(),
    // at: the place, null for none. lift: how far over it the sign hangs. away: not while it is on the screen and near
    at(at, lift = 3, away = false) {
      const me = G.self();
      if (!at || !me?.alive || G.phase != 'play' || G.screen) {
        return off();
      }
      e.hidden = false;
      const W = G.W,
        H = G.H;
      T.set(at.x, at.y + lift, at.z).applyMatrix4(G.cam.matrixWorldInverse);
      const behind = T.z > 0;
      T.applyMatrix4(G.cam.projectionMatrix);
      const dx = behind ? -T.x : T.x,
        dy = behind ? -T.y : T.y;
      const side = Math.min(54, W * 0.1),
        top = H < 520 ? 96 : 170,
        low = H < 520 ? 100 : 170;
      let x = ((dx + 1) / 2) * W,
        y = ((1 - dy) / 2) * H;
      const out = behind || x < side || x > W - side || y < top || y > H - low;
      if (away && !behind && Math.abs(dx) < 0.92 && Math.abs(dy) < 0.92 && Math.hypot(at.x - me.p.x, at.z - me.p.z) < 30) {
        return off();
      }
      arrow.hidden = !out;
      if (out) {
        const vx = dx * W,
          vy = behind && Math.abs(dx * W) < 1 ? H : -dy * H;
        const k = 1 / (Math.max(Math.abs(vx) / (W / 2 - side), Math.abs(vy) / (H / 2 - Math.max(top, low))) || 1);
        x = W / 2 + vx * k;
        y = H / 2 + vy * k;
        arrow.style.transform = `rotate(${Math.atan2(vy, vx).toFixed(2)}rad)`;
      }
      e.style.transform = `translate3d(${x | 0}px,${y | 0}px,0)`;
      const far = Math.round(Math.hypot(at.x - me.p.x, at.y - me.p.y, at.z - me.p.z)),
        s = far > 6 ? `${far} m` : '';
      if (dist.textContent != s) {
        dist.textContent = s;
      }
    },
  };
}
