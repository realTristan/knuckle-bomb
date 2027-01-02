// The rules code: a match (mode and every rule of src/options.ts) in a few letters, and the two lines for it in the
// match settings. Used by src/ui.ts and src/transfer.ts (copyText). No DOM at import.
// Careful: codes are shared by players. The order of options.FULL, of the lists and of MODES is part of the format:
// only add at the end, never reorder. A list may grow up to 32 entries.

import * as options from './options.ts';
import { SKIES } from './weather.list.ts';
import { KEYS } from './variants/list.ts';

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ',
  MODES = ['match', 'duel', 'horror', 'zombie', ...KEYS];
// what a rule that is not on or off can be. A new one of those goes in here
const LISTS = { goal: options.GOALS, sky: SKIES, rule: options.RULE_IDS, kind: ['', ...KEYS] };
const rules = (): { k: string; list: any[]; size: bigint }[] =>
  Object.keys(options.FULL).flatMap((k) => {
    const list = typeof options.FULL[k] === 'boolean' ? [false, true] : LISTS[k];
    // room to grow, so that a longer list does not change what the codes so far mean
    return list ? [{ k, list, size: BigInt(list.length > 2 ? 32 : 2) }] : [];
  });
// mixed up, so that two nearly alike do not look alike
const MUL = 5318009n,
  ADD = 90017n;
const inverse = (a: bigint, m: bigint): bigint => {
  let [x, y, u, v] = [a % m, m, 1n, 0n];
  while (y) {
    const q = x / y;
    [x, y] = [y, x - q * y];
    [u, v] = [v, u - q * v];
  }
  return ((u % m) + m) % m;
};
const room = () => {
  const total = rules().reduce((a, r) => a * r.size, 32n);
  let len = 6,
    n = BigInt(ABC.length) ** 6n;
  while (n < total) {
    len++;
    n *= BigInt(ABC.length);
  }
  return { len, n };
};
const check = (s) => ABC[[...s].reduce((a, c, i) => (a + (i + 1) * ABC.indexOf(c)) % ABC.length, s.length)];

// The code of a mode and its rules.
export function encode(mode, o) {
  const { len, n } = room();
  let v = 0n;
  for (const r of rules().reverse()) {
    v = v * r.size + BigInt(Math.max(0, r.list.indexOf(o[r.k] ?? options.FULL[r.k])));
  }
  v = (v * 32n + BigInt(Math.max(0, MODES.indexOf(mode)))) % n;
  v = (v * MUL + ADD) % n;
  let s = '';
  for (let i = 0; i < len; i++) {
    s += ABC[Number(v % 23n)];
    v /= 23n;
  }
  return s + check(s);
}
// { mode, o } or null
export function decode(code) {
  const { len, n } = room(),
    t = String(code)
      .toUpperCase()
      .replace(/[^A-Z]/g, '');
  const s = t.slice(0, -1);
  if (s.length != len || [...s].some((c) => !ABC.includes(c)) || check(s) != t.at(-1)) {
    return null;
  }
  let v = [...s].reduceRight((a, c) => a * 23n + BigInt(ABC.indexOf(c)), 0n);
  v = (((v - ADD + n) % n) * inverse(MUL, n)) % n;
  const mode = MODES[Number(v % 32n)],
    o = {};
  v /= 32n;
  for (const r of rules()) {
    const i = Number(v % r.size);
    if (i >= r.list.length) {
      return null;
    }
    o[r.k] = r.list[i];
    v /= r.size;
  }
  return mode && !v ? { mode, o } : null;
}

// Copy to the clipboard, also where the modern API is refused. Gives false when it did not work.
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {}
  const t = document.createElement('textarea');
  t.value = text;
  t.className = 'off';
  document.body.append(t);
  t.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {}
  t.remove();
  return ok;
}

// the two lines in the match settings. use(code) says whether it could be taken
export function field(mode, o, fixed, use) {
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
  const box = el('div', 'gl-match'),
    mine = el('div'),
    code = encode(mode, o),
    copy = el('button', 'btn white', 'Copy');
  copy.type = 'button';
  copy.dataset.snd = 'press';
  copy.dataset.o = 'copycode';
  copy.onclick = async () => {
    copy.textContent = (await copyText(code)) ? 'Copied' : 'No luck';
    setTimeout(() => {
      copy.textContent = 'Copy';
    }, 1400);
  };
  mine.append(el('span', '', 'Rules code'), el('b', '', code), copy);
  box.append(mine);
  if (fixed) {
    return box;
  }
  const form = el('form'),
    input = el('input'),
    go = el('button', 'btn white', 'Use');
  input.placeholder = 'Paste a code';
  input.maxLength = 12;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.dataset.o = 'code';
  input.setAttribute('aria-label', 'Rules code');
  input.setAttribute('autocapitalize', 'characters');
  input.setAttribute('enterkeyhint', 'go');
  input.oninput = () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z]/g, '');
    form.classList.remove('no');
    input.placeholder = 'Paste a code';
  };
  go.type = 'submit';
  go.dataset.snd = 'start';
  form.onsubmit = (e) => {
    e.preventDefault();
    const c = decode(input.value);
    if (c && use(c)) {
      return;
    }
    form.classList.add('no');
    // say which it was: a room code, a code for another mode that this room cannot take, or nonsense
    const room = input.value.length == 5;
    input.value = '';
    let hint = c ? 'For another mode' : 'Wrong code';
    if (room) {
      hint = 'That is a room code';
    }
    input.placeholder = hint;
    (window as Window & { G?: { audio?: { ui?(name: string): void } } }).G?.audio?.ui?.('error');
  };
  form.append(input, go);
  box.append(form);
  return box;
}
