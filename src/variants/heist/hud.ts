// Every screen: the two score boxes and the arrows that point home, to the thief or to their banana.
import {
  hud,
  setHud,
  marks,
  setMarks,
  HOME,
  HELD,
  G,
  BACK,
  placed,
  ban,
  X,
  NANA,
  WIN,
  carried,
  base,
  T,
} from './state.ts';
import { mineTeam } from './base.ts';

// ---------- on the screen ----------
export function buildHud(root) {
  // the bars stay put, banners come below them
  document.getElementById('banner')?.before(root);
  root.innerHTML = `<div class="hv-heist">${[0, 1].map((n) => '<div class="hv-side"><span class="hv-ico"></span><div><small>' + (n ? 'Them' : 'Us') + '</small><span class="hv-pips"><i></i><i></i><i></i></span><b></b></div></div>').join('')}</div>`;
  setHud({
    root,
    sides: [...root.querySelectorAll('.hv-side')].map((d) => ({
      d,
      ico: d.querySelector('.hv-ico'),
      pips: [...d.querySelectorAll('.hv-pips i')],
      say: d.querySelector('b'),
      t: -1,
      n: -1,
      k: '',
    })),
  });
}
// Makes the two arrows at the screen edge
export function buildMarks() {
  const e = document.createElement('div');
  e.className = 'hv-marks';
  e.innerHTML = [0, 1].map(() => '<div class="hv-mark" hidden><i></i><span></span><b></b></div>').join('');
  document.querySelector('#hud').append(e);
  setMarks({
    e,
    list: [...e.children].map((d) => ({
      d,
      arrow: d.querySelector('i'),
      ico: d.querySelector('span'),
      dist: d.querySelector('b'),
      x: -1,
      y: -1,
      m: -1,
      a: 999,
      t: -1,
    })),
  });
}
// the word next to a banana in the box on top: nothing while it is at home
function whereIs(b) {
  if (b.s == HOME) {
    return '';
  }
  if (b.s == HELD) {
    return b.id === G.me ? 'You' : 'Taken';
  }
  return 'Loose ' + Math.max(0, Math.ceil(BACK - b.t)) + 's';
}
// Updates the score boxes and arrows
export function draw() {
  if (!hud || !placed) {
    return;
  }
  const us = mineTeam(),
    me = G.self();
  for (let n = 0; n < 2; n++) {
    const s = hud.sides[n],
      t = n ? 1 - us : us,
      b = ban[t],
      sc = X.score[t] | 0;
    if (s.t != t) {
      s.t = t;
      s.n = -1;
      s.k = '';
      s.d.style.setProperty('--team', X.TEAMC[t]);
      s.ico.innerHTML = NANA(X.TEAMC[t]);
    }
    if (s.n != sc) {
      s.pips.forEach((p, i) => p.classList.toggle('on', i < sc));
      s.d.classList.toggle('hv-point', sc == WIN - 1);
      s.n = sc;
    }
    // the word only when something is wrong
    const k = whereIs(b);
    if (s.k != k) {
      s.say.textContent = s.k = k;
      s.d.classList.toggle('hv-out', b.s != HOME);
    }
  }
  if (!marks) {
    return;
  }
  const cam = G.cam,
    W = G.W,
    H = G.H;
  // one arrow: home when I carry, else to mine when it is away, else to theirs
  const carry = me ? carried(me) : -1,
    away = ban[us].s != HOME ? us : 1 - us,
    want = carry >= 0 ? carry : away;
  for (let t = 0; t < 2; t++) {
    const m = marks.list[t],
      b = ban[t],
      mine = b.s == HELD && b.id === G.me;
    // the one I carry: the marker shows the way home
    const at = mine ? base[1 - t] : b.p;
    const hide = !me || G.phase != 'play' || !!G.screen || t != want;
    if (m.d.hidden != hide) {
      m.d.hidden = hide;
    }
    if (hide) {
      continue;
    }
    if (m.t != t) {
      m.t = t;
      m.d.style.setProperty('--team', X.TEAMC[t]);
      m.ico.innerHTML = NANA(X.TEAMC[t]);
    }
    T.set(at.x, at.y + (b.s == HELD && !mine ? 5 : 3.2), at.z).applyMatrix4(cam.matrixWorldInverse);
    const behind = T.z > 0;
    T.applyMatrix4(cam.projectionMatrix);
    const dx = T.x * (behind ? -1 : 1),
      dy = T.y * (behind ? -1 : 1);
    const side = Math.min(54, W * 0.1),
      top = H < 520 ? 96 : 170,
      low = H < 520 ? 100 : 170;
    let x = ((dx + 1) / 2) * W,
      y = ((1 - dy) / 2) * H;
    const off = behind || x < side || x > W - side || y < top || y > H - low;
    let a = 999;
    if (off) {
      // out of sight: on the edge of the free middle, pointing there
      const vx = dx * W;
      let vy = -dy * H;
      if (behind && Math.abs(vx) < 1) {
        vy = H;
      }
      const k = 1 / (Math.max(Math.abs(vx) / (W / 2 - side), Math.abs(vy) / (H / 2 - Math.max(top, low))) || 1);
      x = W / 2 + vx * k;
      y = H / 2 + vy * k;
      a = Math.round(Math.atan2(vy, vx) * 20) / 20;
    }
    const px = Math.round(x),
      py = Math.round(y),
      far = Math.round(me.p.distanceTo(at));
    if (m.x != px || m.y != py) {
      m.x = px;
      m.y = py;
      m.d.style.transform = `translate3d(${px}px,${py}px,0)`;
    }
    if (m.a != a) {
      m.a = a;
      m.arrow.hidden = a == 999;
      if (a != 999) {
        m.arrow.style.transform = `rotate(${a}rad)`;
      }
    }
    if (m.m != far) {
      m.m = far;
      m.dist.textContent = far + ' m';
    }
  }
}
