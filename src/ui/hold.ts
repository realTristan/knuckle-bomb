// The one mark for using something, at the crosshair: a ring that fills while Use is held (or while one stands and
// loads), and under it the prompt: "Hold E  Start". Everything in the game that fills by holding shows it here.
// Called every frame by whoever has something to show; ui/hud.ts draws G.ui.hint here when the hint says mid, the pump
// (Zombies), the jobs (Horror) and the walls of the Heist give the ring only. Owns #aim in #hud.
// Careful: one thing at a time. Saying null only takes away what the same caller put there.
import { clamp } from '../core.ts';

type Look = { f?: number; html?: string; state?: string };
let box: HTMLElement | null = null,
  fill: SVGElement,
  line: HTMLElement,
  owner = '';

function build() {
  const hud = document.querySelector('#hud');
  if (!hud) {
    return false;
  }
  box = document.createElement('div');
  box.id = 'aim';
  box.hidden = true;
  box.innerHTML =
    '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="rim" cx="32" cy="32" r="26"/><circle class="way" cx="32" cy="32" r="26"/><circle class="fill" cx="32" cy="32" r="26" pathLength="100"/></svg><div></div>';
  hud.append(box);
  fill = box.querySelector('.fill')!;
  line = box.querySelector('div')!;
  return true;
}

/** who: the caller's name. look: f 0..1 held, html the prompt under it, state 'good' or 'bad'. null: nothing. */
export function ring(who: string, look: Look | null) {
  if (!look) {
    if (owner === who && box) {
      box.hidden = true;
      owner = '';
    }
    return;
  }
  if (!box && !build()) {
    return;
  }
  const b = box as any,
    f = Math.round(clamp(look.f || 0, 0, 1) * 100),
    html = look.html || '',
    state = look.state || '';
  owner = who;
  b.hidden = false;
  if (b._f !== f) {
    b._f = f;
    fill.style.strokeDashoffset = String(100 - f);
    b.classList.toggle('on', f > 0);
  }
  if (b._h !== html) {
    b._h = html;
    line.innerHTML = html;
    line.hidden = !html;
  }
  if (b._s !== state) {
    b._s = state;
    b.dataset.state = state;
  }
}
