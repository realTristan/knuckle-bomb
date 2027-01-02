// Small DOM helpers. T, H, C and B write only when the value changed (they remember it on the element), so the HUD may
// call them every frame.
// Careful: once an element is written through them, do not set textContent, hidden, the class or the transform by
// hand, or the remembered value goes stale and the next write is skipped.

import { icon, hasIcon } from '../icons.ts';
import { clamp } from '../core.ts';
import { paint as paintName } from '../names.ts';

export const $ = (s, r = document) => r.querySelector(s);

// ---------- drawn icons (src/icons.ts) ----------
export const ico = (k, c = '') => icon(k, `ico ${c}`);
export const ARROWS = ['left', 'up', 'down', 'right'];
export const cap = (k) => `<kbd${capClass(k)}>${ARROWS.includes(k) || hasIcon(k) ? ico(k) : k}</kbd>`;

export const el = (t, c?, txt?) => {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (txt != null) {
    e.textContent = txt;
  }
  return e;
};
// write to the page only when something changed
export const T = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
export const H = (e, v) => {
  if (e._h !== v) {
    e._h = v;
    e.hidden = v;
  }
};
export const C = (e, c, on) => {
  const k = '_c' + c;
  on = !!on;
  if (e[k] !== on) {
    e[k] = on;
    e.classList.toggle(c, on);
  }
};
export const B = (e, v) => {
  v = Math.round(clamp(v, 0, 1) * 200) / 2;
  if (e._b !== v) {
    e._b = v;
    e.style.transform = `translateX(${v - 100}%)`;
  }
};
export const bar = (id, c = '') => `<div class="bar ${c}"><i id="${id}"></i></div>`;
export const num = (n) => Math.round(n || 0).toLocaleString('en-US');
const TINT = ['#9cc4ff', '#ff9cc4', '#c9a8ff', '#ffbd80'];
export const tint = (p) => TINT[p?.look?.char | 0] || '#fff';
export const nick = (e, p, plain = tint(p)) => paintName(e, p?.look, plain);
export const clockTxt = (s) => ((s / 60) | 0) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export function kick(e, c) {
  e.classList.remove(c);
  requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add(c)));
}

// arrows and drawn keys look different from letters
function capClass(k) {
  if (ARROWS.includes(k)) {
    return ' class="a"';
  }
  return hasIcon(k) ? ' class="m"' : '';
}

let low: Element | null = null,
  lowAt = 0,
  lowNow = 0;
/** Pixels from the bottom of the screen that the column of lines over the weapons takes (tips, toast, ride keys). Arrows
 * at the edge keep above it: one lay on "E Get out". Measured now and then, not every frame. */
export function lowTop() {
  const now = performance.now();
  if (now - lowAt > 200) {
    lowAt = now;
    low ||= document.querySelector('#hud .h-low');
    const r = low?.getBoundingClientRect();
    lowNow = r && r.height > 1 ? innerHeight - r.top : 0;
  }
  return lowNow;
}
