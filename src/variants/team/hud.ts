// Every screen: the two team boxes with score, meter, multiplier and the faces of who is out.
import { pic } from '../../locker.ts';
import { clamp } from '../../core.ts';
import { GOAL, hud, setHud, total, RUSH_AT, wild, until, G, FRENZY, meter, worth, X, mineTeam } from './state.ts';

// ---------- on the screen ----------
const SIDE = (n) =>
  `<div class="tm-side"><div class="tm-head"><i><b></b><small>of ${GOAL}</small></i><em hidden></em><span>${n ? 'Them' : 'Us'}</span></div><div class="tm-bar"><i></i></div><div class="tm-rage"><i></i></div><div class="tm-out"></div></div>`;
// Builds the two boxes
export function build(root) {
  // the bars stay put, banners come below them
  document.getElementById('banner')?.before(root);
  root.innerHTML = `<div class="tm-team">${SIDE(0)}${SIDE(1)}</div>`;
  setHud(
    [...root.querySelectorAll('.tm-side')].map((d) => ({
      d,
      num: d.querySelector('b'),
      times: d.querySelector('em'),
      bar: d.querySelector('.tm-bar i'),
      rage: d.querySelector('.tm-rage i'),
      out: d.querySelector('.tm-out'),
      t: -1,
      n: -1,
      x: 1,
      r: -1,
      ids: [],
      faces: new Map(),
    })),
  );
  hud.root = root;
}
function face(s, p) {
  let f = s.faces.get(p.id);
  const look = `fit:${p.look.fit | 0}:${p.look.char | 0}`;
  if (!f || f.look !== look) {
    f = document.createElement('span');
    f.look = look;
    f.append(pic(look, 116, 1));
    s.faces.set(p.id, f);
  }
  return f;
}
function drawScore(s, t) {
  const v = total(t);
  if (s.n == v) {
    return;
  }
  if (s.n >= 0 && v > s.n) {
    s.num.classList.remove('tm-pop');
    requestAnimationFrame(() => s.num.classList.add('tm-pop'));
  }
  s.num.textContent = s.n = v;
  s.bar.style.transform = `scaleX(${clamp(v / GOAL, 0, 1)})`;
  s.d.classList.toggle('tm-close', v >= GOAL * RUSH_AT);
}
// the meter under the score, which runs down during a frenzy
function drawRage(s, t) {
  const on = wild(t),
    r = Math.round(on ? ((until[t] - G.time) / FRENZY) * 50 : meter[t] / 2),
    x = worth(t);
  if (s.r != r) {
    s.r = r;
    s.rage.style.transform = `scaleX(${r / 50})`;
  }
  s.d.classList.toggle('tm-wild', on);
  if (s.x == x) {
    return;
  }
  s.x = x;
  s.times.hidden = x == 1;
  s.times.textContent = x == 3 ? 'Triple' : 'Double';
}
// who is out just now
function drawOut(s, t) {
  let i = 0,
    same = true;
  for (const p of G.players.values()) {
    if (!p.alive && !p.dummy && X.team(p) === t) {
      if (s.ids[i] !== p.id) {
        s.ids[i] = p.id;
        same = false;
      }
      i++;
    }
  }
  if (same && i == s.ids.length) {
    return;
  }
  s.ids.length = i;
  s.out.replaceChildren(...s.ids.slice(0, 4).map((id) => face(s, G.players.get(id))));
}
// Updates them each frame
export function draw() {
  if (!hud) {
    return;
  }
  const us = mineTeam();
  for (let n = 0; n < 2; n++) {
    const s = hud[n],
      t = n ? 1 - us : us;
    if (s.t != t) {
      s.t = t;
      s.n = s.r = -1;
      s.d.style.setProperty('--team', X.TEAMC[t]);
    }
    drawScore(s, t);
    drawRage(s, t);
    drawOut(s, t);
  }
}
