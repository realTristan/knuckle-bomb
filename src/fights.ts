// Fights between people: the best of three of a 1v1 (results), its rule row in the match settings, the rematch
// button, and the mark over the head of whoever you owe one (drawMarks, called by rules.ts every frame, only on
// your own screen).

import * as THREE from 'three';
import { clamp, tallOf } from './core.ts';
import { RULES } from './options.ts';
import { icon } from './icons.ts';
import { paint } from './names.ts';

const INK = '#1c1230';
const el = (t, c?, txt?) => {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (txt != null) {
    e.textContent = txt;
  }
  return e;
};

// ---------- revenge: a mark only you see ----------
export const OWED = 3;
const marks = [];
let skin = null;
function markSkin() {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d');
  cv.width = cv.height = 64;
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = '#ee2f78';
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(32, 32, 27, 0, 7);
  c.fill();
  c.stroke();
  // two angry brows, two eyes and a frown
  c.strokeStyle = '#fff6e6';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(15, 19);
  c.lineTo(27, 26);
  c.moveTo(49, 19);
  c.lineTo(37, 26);
  c.stroke();
  c.beginPath();
  c.arc(32, 53, 11, Math.PI * 1.25, Math.PI * 1.75);
  c.stroke();
  c.fillStyle = '#fff6e6';
  for (const x of [23, 41]) {
    c.beginPath();
    c.arc(x, 33, 4, 0, 7);
    c.fill();
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map, depthWrite: false });
}
export function hideMarks() {
  for (const m of marks) {
    m.visible = false;
  }
}
// over the head and over the name, every frame
export function drawMarks(G, owed) {
  let n = 0;
  if (owed) {
    for (const id in owed) {
      const p = G.players.get(id);
      if (owed[id] < OWED || !p || !p.alive || G.powers?.hidden(p) || n > 7) {
        continue;
      }
      let m = marks[n];
      if (!m) {
        m = marks[n] = new THREE.Sprite((skin ||= markSkin()));
        G.scene.add(m);
      }
      n++;
      // the name grows with the distance, see src/monkes.ts
      const far = clamp(G.cam.position.distanceTo(p.p), 5, 34),
        k = ((0.05 * Math.tan((G.cam.fov * Math.PI) / 360)) / 0.9) * clamp(720 / G.H, 1, 1.5);
      const size = far * k * 1.3 * (1 + 0.12 * Math.sin(G.time * 8));
      m.visible = true;
      m.scale.setScalar(size);
      m.position.set(
        p.p.x,
        p.p.y + tallOf(p.look) * (p.scale || 1) + 0.25 + (p.crown ? 1.15 : 0) + far * k * 2.05 + size * 0.5,
        p.p.z,
      );
    }
  }
  for (; n < marks.length; n++) {
    marks[n].visible = false;
  }
}

// ---------- the rule of a 1v1: one row that steps ----------
export function ruleRow(rule, fixed, set) {
  const row = el('div', 'seg fg-rule'),
    box = el('div'),
    name = el('b', '', RULES.find((r) => r[0] == rule)?.[1] || RULES[0][1]);
  const at = Math.max(
    0,
    RULES.findIndex((r) => r[0] == rule),
  );
  for (const [by, d, o, label] of [
    [-1, 'prev', 'rl', 'Rule before'],
    [1, 'next', 'rr', 'Next rule'],
  ] as [number, string, string, string][]) {
    const b = el('button');
    b.type = 'button';
    b.dataset.snd = 'press';
    b.dataset.o = o;
    b.disabled = fixed;
    b.setAttribute('aria-label', label);
    b.innerHTML = icon(d, '');
    b.onclick = () => set(RULES[(at + by + RULES.length) % RULES.length][0]);
    box.append(b);
  }
  box.insertBefore(name, box.lastChild);
  row.append(el('span', '', 'Rule'), box);
  return row;
}

// ---------- the best of three, on the results ----------
const CROWN = icon('crown', '');
let strip = null,
  shown = null;
// title: the heading of the results. Gives nothing back, and takes itself away when there is no set to show
export function setPanel(G, title) {
  const D = G.mode == 'duel' && G.rules?.duel,
    s = D && D.set;
  if (!strip) {
    strip = el('div', 'fg-set');
    title.after(strip);
  }
  strip.hidden = !s;
  if (!s) {
    return;
  }
  const other = D.ids.find((id) => id !== G.me),
    him = D.who?.[other]?.name || 'Them',
    name = el('b', 'fg-name', him);
  paint(name, G.players.get(other)?.look, '');
  const pips = (n, c) => {
    const e = el('span', 'fg-pips ' + c);
    for (let i = 0; i < 2; i++) {
      e.append(el('i', i < n ? 'on' : ''));
    }
    return e;
  };
  strip.className = 'fg-set' + (s.over ? ' fg-won' : '');
  strip.replaceChildren(el('b', '', 'You'), pips(s.me, 'fg-me'), pips(s.him, 'fg-him'), name);
  if (!s.over) {
    return;
  }
  const mine = s.me > s.him;
  title.textContent = mine ? 'You take the set!' : him + ' takes the set';
  const crown = el('span', 'fg-crown');
  crown.innerHTML = CROWN;
  strip.append(crown);
  if (!mine || shown === s) {
    return;
  }
  shown = s;
  G.audio?.play?.('crown', { own: 1 });
  setTimeout(() => {
    if (G.screen == 'results') {
      G.audio?.play?.('levelup', { own: 1 });
    }
  }, 450);
  for (const [x, ms] of [
    [0, 0],
    [-5, 250],
    [5, 500],
    [-2, 900],
    [3, 1300],
  ]) {
    setTimeout(() => {
      if (G.screen == 'results') {
        G.fx?.confetti?.(G.V(x, 60, 1), 40);
      }
    }, ms);
  }
}
// the big button, which says who has pressed it
export function againLook(G, b) {
  const D = G.rules?.duel,
    him = D?.ids?.find((id) => id !== G.me),
    ready = !!D?.again?.[G.me],
    asked = !ready && !!D?.again?.[him];
  const t = ready ? 'Waiting' : 'Rematch';
  if (b.textContent !== t) {
    b.textContent = t;
  }
  b.classList.toggle('fg-asked', asked);
  b.classList.toggle('fg-ready', ready);
}
