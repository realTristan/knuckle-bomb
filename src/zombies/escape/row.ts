// The row of the way out in the top box of the HUD: parts, what to do now, what leaving would pay, the ride's health and
// the hold bar. Also the small DOM helpers that only write when something changed (used by pump.ts too).
import { clamp } from '../../core.ts';
import { icon } from '../../icons.ts';
import {
  DOOR,
  FROM,
  G,
  GONE,
  HOLD,
  ICONS,
  OFF,
  PART,
  REACH,
  RUN,
  STALL,
  api,
  carries,
  dist,
  gone,
  horde,
  kinds,
  payFor,
  rail,
  st,
  wave,
} from './state.ts';
import { task } from './goals.ts';
import { action } from './use.ts';

export let row = null;
let ui = null;
// ---------- the row on the HUD ----------
function buildUi() {
  const info = document.querySelector('#hud .z-top .z-info');
  if (!info) {
    return false;
  }
  row = document.createElement('div');
  row.className = 'z-esc box';
  row.hidden = true;
  row.innerHTML = `<span class="ze-parts">${ICONS[kinds()].map((n) => `<span>${icon(n, '')}</span>`).join('')}</span><i></i><b></b><span class="ze-pay">${icon('banana', '')}<i></i></span><span class="bar ze-hp"><i></i></span><span class="ze-hold"></span>`;
  info.after(row);
  const q = (s) => row.querySelector(s);
  ui = {
    parts: [...q('.ze-parts').children],
    list: q('.ze-parts'),
    have: q(':scope>i'),
    text: q(':scope>b'),
    pay: q('.ze-pay'),
    payT: q('.ze-pay i'),
    hp: q('.ze-hp'),
    hpFill: q('.ze-hp i'),
    hold: q('.ze-hold'),
    kind: rail(),
  };
  return true;
}
/** textContent only when it changed. */
export const put = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
/** innerHTML only when it changed. */
export const html = (e, v) => {
  if (e._h !== v) {
    e._h = v;
    e.innerHTML = v;
  }
};
/** hidden only when it changed. */
export const show = (e, v) => {
  if (e.hidden === v) {
    e.hidden = !v;
  }
};
/** Every frame: the row on the HUD. */
export function draw(me) {
  if (ui && ui.kind != rail()) {
    row.remove();
    row = ui = null;
  }
  if (!ui && !buildUi()) {
    return;
  }
  const D = api.D(),
    on = !!st.S && !!me && D.phase != 'wait' && D.phase != 'over' && st.S.n != OFF;
  // the arrow and the light over a part say where: the row is only there when something changed or at the ride
  const sig = st.S && st.S.n + st.S.q.map((q) => q.s).join(),
    at = !!st.S?.r && dist(me, st.S.r[0], st.S.r[2]) < REACH + 3;
  if (on && row._was !== sig) {
    row._was = sig;
    row._t = st.S.q.every((q) => !q.s) ? -99 : G.time;
  }
  const idle = on && (st.S.n == PART || st.S.n == GONE) && !at && carries(me.id) < 0 && G.time - row._t > 5;
  show(row, on && !idle);
  if (!on || idle) {
    return;
  }
  const out = gone(me.id),
    have = st.S.q.filter((q) => q.s == 3).length,
    parts = st.S.n == PART && have < 3 && !out;
  row.classList.toggle('hot', horde() && !out);
  show(ui.list, parts);
  show(ui.have, false);
  show(ui.text, !parts);
  put(ui.have, `${have}/3`);
  ui.parts.forEach((e, k) => {
    e.classList.toggle('in', st.S.q[k].s == 3);
    e.classList.toggle('held', st.S.q[k].s == 2);
    e.classList.toggle('mine', st.S.q[k].s == 2 && st.S.q[k].by === me.id);
  });
  put(ui.text, task(me).t);
  // what leaving now would bring: it grows with every wave
  const pays =
    !out &&
    st.S.n != GONE &&
    ((st.S.n == PART && have == 3) ||
      st.S.n == DOOR ||
      (st.S.n == PART && !!st.S.r && dist(me, st.S.r[0], st.S.r[2]) < REACH + 3));
  show(ui.pay, pays);
  if (pays) {
    put(ui.payT, String(payFor(Math.max(FROM, wave()))));
  }
  show(ui.hp, !out && (st.S.n == RUN || st.S.n == STALL));
  const hp = Math.round(clamp(st.S.hp / st.S.max, 0, 1) * 100);
  if (ui.hpFill._k !== hp) {
    ui.hpFill._k = hp;
    ui.hpFill.style.transform = `translateX(${hp - 100}%)`;
  }
  const a = st.held > 0 ? action(me) : null,
    f = a?.k != null ? Math.round(clamp(st.held / HOLD[a.k], 0, 1) * 50) / 50 : 0;
  if (ui.hold._k !== f) {
    ui.hold._k = f;
    ui.hold.style.transform = `scaleX(${f})`;
  }
}
