// The one prompt for using something, right under the crosshair, where the eye is: the key (a pad's button, or for a
// finger the picture on its button) inside a ring, and one word below. A thing to be held has the ring, which fills
// while held; a thing to be pressed has only the key. A short tap on a thing to hold makes the word pulse "Hold".
// show() is called every frame by whoever has something to say, clear() when it is over. Nearly all of them come
// through G.ui.hint (ui/hud.ts); the jobs of Horror and the lift of Zombies call from their own HUD. Owns #aim in #hud.
// Careful: one thing at a time, and clear(by) only takes away what the same caller put there. A child did not know to
// hold E: the words stood at the bottom and at the top of the screen. No second place for this.
import { G, clamp } from '../core.ts';
import { touchIcon } from '../input.ts';
import { cap } from './dom.ts';

/** ms: a press let go sooner than this was a tap. Wide, because a slow phone sees only a frame every so often */
const TAP = 600,
  TOLD = 1500;
let box: HTMLElement | null = null,
  ringEl: HTMLElement,
  keyEl: HTMLElement,
  wordEl: HTMLElement,
  fill: SVGElement,
  owner = '',
  was = false,
  downAt = 0,
  peak = 0,
  tapped = -1e9;

function build() {
  const hud = document.querySelector('#hud');
  if (!hud) {
    return false;
  }
  box = document.createElement('div');
  box.id = 'aim';
  box.hidden = true;
  box.innerHTML =
    '<i><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="rim" cx="32" cy="32" r="26"/><circle class="way" cx="32" cy="32" r="26"/><circle class="fill" cx="32" cy="32" r="26" pathLength="100"/></svg><span></span></i><b></b>';
  hud.append(box);
  ringEl = box.querySelector('i')!;
  keyEl = box.querySelector('span')!;
  wordEl = box.querySelector('b')!;
  fill = box.querySelector('.fill')!;
  return true;
}
const put = (e: any, key: string, v: string, set: () => void) => {
  if (e[key] !== v) {
    e[key] = v;
    set();
  }
};
// was Use tapped where it had to be held
function taps(holding: boolean, share: number) {
  const down = !!G.input?.use,
    now = performance.now();
  if (down && !was) {
    downAt = now;
    peak = 0;
  } else if (!down && was && holding && now - downAt < TAP && peak < 0.9) {
    tapped = now;
  }
  if (down) {
    peak = Math.max(peak, share);
  }
  was = down;
  return holding && !down && now - tapped < TOLD;
}

/**
 * key: what is pressed, '' for nothing to press. word: one word. share: 0..1 of a thing that is held (or that fills
 * while one stands), null for a plain press. by: the caller. state: 'good' or 'bad' colours the ring for a beat.
 */
export function show(key: string, word: string, share: number | null, by = 'hint', state = '', act = 'use') {
  // lifting a friend goes before a shop or a car that happens to stand there
  if ((!box && !build()) || (owner === 'lift' && by === 'hint')) {
    return;
  }
  const held = share != null,
    told = taps(held && !!key, share || 0),
    f = held ? Math.round(clamp(share, 0, 1) * 100) : -1;
  let html = '';
  if (key) {
    // a finger has no key: the picture of the round button that does it
    html = G.input?.touch ? `<kbd class="m">${touchIcon(act)}</kbd>` : cap(key);
  }
  owner = by;
  box.hidden = false;
  put(box, '_f', String(f), () => {
    fill.style.strokeDashoffset = String(100 - Math.max(0, f));
    box.classList.toggle('press', f < 0);
    box.classList.toggle('on', f > 0);
    ringEl.hidden = f < 0 && !html;
  });
  put(box, '_k', html, () => {
    keyEl.innerHTML = html;
  });
  put(box, '_w', told ? 'Hold!' : word, () => {
    wordEl.textContent = told ? 'Hold!' : word;
    wordEl.hidden = !(told || word);
    box.classList.toggle('told', told);
  });
  put(box, '_s', state, () => {
    box.dataset.state = state;
  });
}
/** Is a prompt standing under the crosshair */
export const up = () => !!box && !box.hidden;
export function clear(by = 'hint') {
  if (box && owner === by) {
    box.hidden = true;
    owner = '';
    was = false;
  }
}
