// Hideout decorator: icons, the state T, scratch vectors and the small element helpers.
import { icon } from '../../icons.ts';
import { V, G } from '../../core.ts';
import * as THREE from 'three';

export const PI = Math.PI;
export const MOVE = {
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};
const svg = (d) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICON = {
  turn: svg('<path d="M20 12a8 8 0 1 1-3-6.3M20 3v5h-5"/>'),
  left: svg('<path d="M4 12a8 8 0 1 0 3-6.300M4 3v5h5"/>'),
  bin: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  tick: icon('tick', ''),
  x: icon('cross', ''),
  up: svg('<path d="M4 20h5v-5h5v-5h6V5"/>'),
  lock: icon('lock', ''),
};
export const NANA = icon('banana', 'dn-nana');
export const TABS = ['Furniture', 'Trophies', 'Walls', 'Floors'];

/** What the decorator is doing right now: its elements, the tab, the piece in the hand (hand: a new one, sel: its place in the list) and the camera. */
export const T: Record<string, any> = {
  sec: null,
  list: null,
  tools: null,
  count: null,
  purse: null,
  upBtn: null,
  invite: null,
  settled: false,
  tab: 0,
  choosing: -1,
  open_: false,
  level: 0,
  yaw: 0,
  dist: 20,
  hand: null,
  sel: -1,
  ghost: null,
  mark: null,
  drag: null,
};

// what is in the hand: a new piece, or the place in the list of the one picked

// eye: where this camera is. The player's own camera is set again every frame, so G.cam cannot remember it
export const keysDown = new Set<string>(),
  eye = V(),
  aim = V(-4, 0, 0),
  ray = new THREE.Raycaster(),
  ptr = new THREE.Vector2(),
  hit = V(),
  plane = new THREE.Plane(V(0, 1, 0), 0);

// A new element with class and text.
export const el = (tag, cls?, text?) => {
  const e = document.createElement(tag);
  if (cls) {
    e.className = cls;
  }
  if (text != null) {
    e.textContent = text;
  }
  return e;
};
// A button with its sound.
export const btn = (cls, html, label, snd, f) => {
  const b = el('button', 'btn ' + cls);
  b.type = 'button';
  b.innerHTML = html;
  b.dataset.snd = snd;
  if (label) {
    b.setAttribute('aria-label', label);
    b.dataset.tip = label;
  }
  b.onclick = f;
  return b;
};
// A menu sound.
export const sound = (n) => G.audio?.ui?.(n);
