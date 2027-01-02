// The small bar of what I have running, its countdown, the name of the last one and the coloured screen edge.
// Only my own screen. Reads G.self(), changes nothing in the game.
import { KINDS, POWERS } from '../powers.ts';
import { icon } from '../icons.ts';
import { once } from '../hints.ts';
import { G } from '../core.ts';
import { SOAK } from './state.ts';

export let hud = null;

let edge = null;

let label = 0;

// ---------- on screen ----------
// which drawing of src/icons.ts each power up wears
const ICON = {
  speed: 'bolt',
  jump: 'jump',
  shield: 'shield',
  rage: 'rage',
  fuel: 'flame',
  ghost: 'disguise',
  heal: 'heal',
};

export function buildHud() {
  const low = document.querySelector('#hud .h-low');
  if (!low) {
    return;
  }
  hud = { el: document.createElement('div'), k: {}, key: null };
  hud.el.id = 'pows';
  hud.el.hidden = true;
  hud.el.innerHTML =
    '<b hidden></b><div>' +
    KINDS.map((k) => `<i data-k="${k}" style="--c:${POWERS[k].c}" hidden>${icon(ICON[k], '')}</i>`).join('') +
    '</div>';
  low.append(hud.el);
  for (const i of hud.el.querySelectorAll('i')) {
    hud.k[i.dataset.k] = i;
  }
  hud.name = hud.el.firstChild;
  edge = document.createElement('div');
  edge.id = 'powedge';
  document.getElementById('hud').prepend(edge);
}

export function name(k) {
  if (!hud) {
    return;
  }
  hud.name.textContent = POWERS[k].n;
  hud.name.style.color = POWERS[k].c;
  // what it does, the first time
  if (once('pow_' + k)) {
    const line = document.createElement('small');
    line.textContent = POWERS[k].d;
    line.style.cssText = 'display:block;font-size:.55em';
    hud.name.append(line);
  }
  hud.name.style.animation = 'none';
  void hud.name.offsetWidth;
  hud.name.style.animation = '';
  label = performance.now() + 1600;
  hud.last = k;
}

export function drawHud() {
  const p = G.self(),
    named = performance.now() < label;
  let n = 0,
    top = null;
  for (const k of KINDS) {
    const e = hud.k[k],
      left = p?.alive && p.up?.[k] ? p.up[k] - G.time : 0,
      show = left > 0 || (k == 'heal' && named && hud.last == k);
    if (e.hidden == show) {
      e.hidden = !show;
    }
    if (!show) {
      continue;
    }
    n++;
    if (left > 0 && (!top || p.up[k] > p.up[top])) {
      top = k;
    }
    // the ring of the shield shows time or strength, whichever is nearer its end
    const f = k == 'heal' ? 1 : Math.min(left / POWERS[k].secs, k == 'shield' ? p.soak / SOAK : 1),
      q = (Math.ceil(f * 90) / 90).toFixed(3);
    if (e.f != q) {
      e.f = q;
      e.style.setProperty('--k', q);
    }
    const end = left > 0 && left < 2;
    if (e.end != end) {
      e.end = end;
      e.classList.toggle('end', end);
    }
  }
  if (hud.name.hidden == named) {
    hud.name.hidden = !named;
  }
  const none = !n && !named;
  if (hud.el.hidden != none) {
    hud.el.hidden = none;
  }
  if (hud.key != top) {
    hud.key = top;
    edge.className = top ? 'on' : '';
    if (top) {
      edge.style.setProperty('--c', POWERS[top].c);
    }
  }
}

// the name of the last one picked up leaves the screen
export function forgetName() {
  label = 0;
}
