// Builds the touch screen once: its style, the stick, the buttons and the finger gestures.
// Left part of the screen is the stick, the rest looks around, a tap on the ammo box reloads.
import { G } from '../core.ts';
import { touch, tap, S } from './state.ts';
import { ICON, LABEL } from './touch-icons.ts';
import type { TouchButton } from './touch-buttons.ts';
import { pause } from './pointerlock.ts';
import { cycle } from './weapons.ts';
import { learn, HINTS } from '../hints.ts';

/** Once, on phones: make the style, stick, buttons and finger handlers. */
export function buildTouch() {
  const { ink, panel, pink, yel } = G.PAL;
  const css = document.createElement('style');
  css.textContent = `#touch{position:absolute;inset:0;touch-action:none}
#touch button{position:absolute;width:60px;height:60px;padding:0;border-radius:50%;border:4px solid ${ink};
background:${panel}cc;color:#fff;touch-action:none}
#touch button.on{background:${pink}}
#touch svg{width:30px;height:30px;display:block;margin:auto;fill:none;stroke:currentColor;stroke-width:2.4;
stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#touch [data-k=fire]{right:20px;bottom:112px;width:80px;height:80px}
#touch [data-k=jump]{right:112px;bottom:96px}
#touch [data-k=slide]{right:112px;bottom:24px}
#touch [data-k=fling]{right:30px;bottom:204px}
#touch [data-k=power]{right:112px;bottom:168px;background:${yel};color:${ink}}
#touch [data-k=use]{right:112px;bottom:240px}
#touch [data-k=alt]{right:184px;bottom:96px}
@media(orientation:portrait){#touch [data-k=use]{right:30px;bottom:276px}#touch [data-k=power]{right:30px;bottom:348px}}
#touch [hidden]{display:none}
#touch button b{position:absolute;right:100%;top:50%;translate:0 -50%;margin-right:6px;white-space:nowrap;pointer-events:none;
font:400 14px/1 var(--big);background:#231a3aed;color:#fff;border-radius:10px;padding:7px 10px}
#touch [data-k=slide] b{right:auto;left:50%;top:auto;bottom:-14px;translate:-50% 0;margin:0;padding:3px 7px;font-size:12px}
#touch [data-k=swap]{right:30px;bottom:24px}
#touch [data-k=pause]{right:16px;top:16px;width:48px;height:48px}
#touch button em{position:absolute;left:50%;bottom:-11px;translate:-50% 0;white-space:nowrap;pointer-events:none;
font:400 12px/1 var(--big);font-style:normal;background:${panel};border:2px solid ${ink};color:#fff;border-radius:9px;padding:3px 6px}
#touch em[hidden]{display:none}
#touch [data-k=fire] em{bottom:5px}
#ghost{position:absolute;left:118px;top:27%;width:100px;height:100px;box-sizing:border-box;border-radius:50%;
border:4px dashed #ffffffb0;pointer-events:none}
#ghost i{position:absolute;left:25px;top:25px;width:42px;height:42px;border-radius:50%;background:${yel}99}
#ghost b{position:absolute;left:50%;top:-22px;translate:-50% 0;white-space:nowrap;font:400 13px/1 var(--big);color:#fff;
background:${panel};border:2px solid ${ink};border-radius:9px;padding:4px 8px}
@media(orientation:portrait){#ghost{left:24px;top:calc(50% + 74px)}}
#stick{position:absolute;width:110px;height:110px;margin:-55px;box-sizing:border-box;border-radius:50%;
border:4px solid ${ink};background:#fff3;pointer-events:none}
#stick i{position:absolute;left:27px;top:27px;width:48px;height:48px;border-radius:50%;background:${yel};
box-shadow:0 0 0 4px ${ink}}`;
  document.head.append(css);
  const el = (touch.el = document.createElement('div'));
  el.id = 'touch';
  el.hidden = true;
  el.innerHTML =
    '<div id="stick" hidden><i></i></div><div id="ghost" hidden><i></i><b>Drag to move</b></div>' +
    Object.keys(ICON)
      .map((k) => `<button data-k="${k}" aria-label="${LABEL[k]}"><svg viewBox="0 0 24 24">${ICON[k]}</svg></button>`)
      .join('');
  document.body.append(el);
  touch.fireEl = el.querySelector('[data-k=fire]');
  touch.fireEl.classList.add('holdfill');
  const stick = el.querySelector('#stick') as HTMLElement,
    knob = stick.firstChild as HTMLElement;
  let move = -1,
    look = -1,
    sx = 0,
    sy = 0,
    px = 0,
    py = 0;
  // the buttons can vanish under a finger, then nobody says it went up
  touch.free = () => {
    move = look = -1;
    stick.hidden = true;
    for (const b of el.querySelectorAll<TouchButton>('button.on')) {
      b.classList.remove('on');
    }
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    const b = (e.target as HTMLElement).closest('button') as TouchButton,
      k = b?.dataset.k;
    // phones have no reload button: a tap on the ammo box is it
    const r = !k && document.querySelector('#hud .h-br')?.getBoundingClientRect();
    if (r && r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      tap.reload = true;
      G.audio?.ui?.('press');
      return;
    }
    if (k && Object.hasOwn(HINTS, 'b_' + k)) {
      learn('b_' + k);
    }
    if (k) {
      b.classList.add('on');
      b.pid = e.pointerId;
      if (k == 'pause') {
        pause();
      } else if (k == 'swap') {
        cycle(1);
      } else {
        // zoom: a tap switches it, a longer press holds it
        if (k == 'alt' && !G.vehicles?.of?.(G.me)) {
          b.at = S.zoomed ? -1 : performance.now();
          S.zoomed = !S.zoomed;
          return;
        }
        tap[k] = true;
        if (k in touch) {
          touch[k] = true;
        }
      }
      if (k != 'fire') {
        return;
      } // the fire thumb can also drag to aim
    }
    if (!k && e.clientX < innerWidth * 0.45) {
      if (move >= 0) {
        return;
      }
      move = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      stick.style.left = sx + 'px';
      stick.style.top = sy + 'px';
      knob.style.transform = '';
      stick.hidden = false;
    } else if (look < 0) {
      look = e.pointerId;
      px = e.clientX;
      py = e.clientY;
    }
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId == move) {
      let x = (e.clientX - sx) / 48,
        y = (e.clientY - sy) / 48;
      const l = Math.max(1, Math.hypot(x, y));
      x /= l;
      y /= l;
      touch.x = Math.abs(x) < 0.15 ? 0 : x;
      touch.y = Math.abs(y) < 0.15 ? 0 : -y;
      knob.style.transform = `translate(${x * 40}px,${y * 40}px)`;
    } else if (e.pointerId == look) {
      S.mx += (e.clientX - px) * 2.4;
      S.my += (e.clientY - py) * 2.4;
      px = e.clientX;
      py = e.clientY;
    }
  });
  const up = (e) => {
    if (e.pointerId == move) {
      move = -1;
      touch.x = touch.y = 0;
      stick.hidden = true;
    }
    if (e.pointerId == look) {
      look = -1;
    }
    for (const b of el.querySelectorAll<TouchButton>('button.on')) {
      if (b.pid == e.pointerId) {
        b.classList.remove('on');
        if (b.dataset.k in touch) {
          touch[b.dataset.k] = false;
        }
        if (b.dataset.k == 'alt') {
          S.lit = null;
          if (b.at > 0 && performance.now() - b.at > 320) {
            S.zoomed = false;
          }
        }
      }
    }
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    el.addEventListener(t, up);
  }
}
