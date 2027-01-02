// Typing with a gamepad: A on the room code or the name puts up the letters, the d-pad picks, A takes, B closes.
// A pad cannot type, so without this nobody on a pad could join by code. Opened by input/gamepad.ts, its arrows and
// Esc go through ui/keys.ts. The look is at the end of style.css.
import { G } from '../core.ts';
import { CODE } from '../net/transport.ts';

let box: HTMLElement | null = null,
  field: HTMLInputElement | null = null,
  heard = false;

function put(value: string) {
  field.value = value.slice(0, field.maxLength > 0 ? field.maxLength : 5);
  field.dispatchEvent(new Event('input', { bubbles: true }));
  box.querySelector('output').textContent = field.value || '. . . . .';
}
/** Put the letters away. False if they were not up. */
export function closeLetters() {
  if (!box || box.hidden) {
    return false;
  }
  box.hidden = true;
  const f = field;
  field = null;
  // the name is taken when its box is left
  f.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  const next = f.closest('form')?.querySelector<HTMLElement>('button[type=submit]');
  (next && f.value.length >= 5 ? next : f).focus({ preventScroll: true });
  return true;
}
/** The letters for a text box. */
export function letters(input: HTMLInputElement) {
  const code = !!input.closest('.codes');
  if (!box) {
    box = document.createElement('div');
    box.id = 'padkeys';
    box.setAttribute('role', 'dialog');
    document.body.append(box);
  }
  if (!heard) {
    heard = true;
    G.on('screen', closeLetters);
  }
  field = input;
  const btn = (cls: string, text: string, run: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + cls;
    b.textContent = text;
    b.dataset.snd = 'press';
    b.onclick = run;
    return b;
  };
  const out = document.createElement('output'),
    grid = document.createElement('div'),
    foot = document.createElement('div');
  grid.append(...[...(code ? CODE : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ')].map((c) =>
    btn('white', c == ' ' ? '_' : c, () => put(field.value + c)),
  ));
  foot.append(
    btn('ink', 'Erase', () => put(field.value.slice(0, -1))),
    btn('yel', 'Done', closeLetters),
  );
  box.replaceChildren(out, grid, foot);
  box.hidden = false;
  put(code ? '' : field.value);
  grid.querySelector('button').focus({ preventScroll: true });
}
