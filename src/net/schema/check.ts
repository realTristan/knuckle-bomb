// The building blocks of the rules (num, int, shape, list ...) and the shapes that several messages share (ids,
// positions, looks, names). shape() copies only the keys it names: a field you forget here never arrives.
// Careful: look lists every outfit part; a new one goes into extras/list.ts and is picked up by itself.

import { cleanName } from '../../names.ts';
import { LISTS, EXTRA } from '../../extras/list.ts';
import { WEAPONS, GUNS, CHARS, FITS } from '../../core.ts';

const own = Object.hasOwn;
export const num = (a, b) => (x) => (typeof x === 'number' && x >= a && x <= b ? x : undefined); // NaN and infinities fail both tests
export const int = (a, b) => (x) => (Number.isInteger(x) && x >= a && x <= b ? x : undefined);
export const bool = (x) => {
  if (x === true || x === 1) {
    return true;
  }
  return x === false || x === 0 ? false : undefined;
};
export const one = (list) => (x) => (typeof x === 'string' && list.includes(x) ? x : undefined);
export const nul = (f) => (x) => (x === null ? null : f(x));
export const or =
  (...fs) =>
  (x) => {
    for (const f of fs) {
      const v = f(x);
      if (v !== undefined) {
        return v;
      }
    }
  };
type Rule = ((x: unknown) => any) & { opt?: boolean };
// A key of shape() that may be missing.
export const opt = (f): Rule => Object.assign((x) => f(x), { opt: true });
export const list = (f, max) => (x) => {
  if (!Array.isArray(x) || x.length > max) {
    return;
  }
  const out = [];
  for (const y of x) {
    const v = f(y);
    if (v === undefined) {
      return;
    }
    out.push(v);
  }
  return out;
};
export const tuple =
  (...fs) =>
  (x) => {
    if (!Array.isArray(x) || x.length !== fs.length) {
      return;
    }
    const out = [];
    for (let i = 0; i < fs.length; i++) {
      const v = fs[i](x[i]);
      if (v === undefined) {
        return;
      }
      out.push(v);
    }
    return out;
  };
export const shape = (s: Record<string, Rule>) => {
  const keys = Object.entries(s);
  return (x) => {
    if (!x || typeof x !== 'object' || Array.isArray(x)) {
      return;
    }
    const out: Record<string, any> = {};
    for (const [k, f] of keys) {
      if (!own(x, k) || x[k] === undefined) {
        if (f.opt) {
          continue;
        }
        return;
      }
      const v = f(x[k]);
      if (v === undefined) {
        return;
      }
      out[k] = v;
    }
    return out;
  };
};
export const text = (re, max) => (x) => (typeof x === 'string' && x.length <= max && re.test(x) ? x : undefined);

// Weapons, ways of moving and statuses as they travel: by their place in these lists.
export const WKEYS = [...Object.keys(WEAPONS), ''],
  MOVES = ['ground', 'air', 'slide', 'climb', 'jet', 'slam', 'ride', 'swim'],
  STATUS = ['ice', 'bubble', 'dance', 'shrink', 'burn', 'lift'];
export const id = text(/^[A-Za-z0-9]{1,24}$/, 24);
export const weapon = (x) => (typeof x === 'string' && own(WEAPONS, x) ? x : undefined);
export const key = (x) =>
  typeof x === 'string' && /^([a-z][a-z0-9_]{0,15})?$/i.test(x) && !(x in Object.prototype) ? x : undefined; // short made up names such as a chaos event or a cause of death
// Positions, directions and pushes as [x, y, z], within what a map can be.
export const pos = tuple(num(-100, 100), num(-30, 160), num(-100, 100));
export const dir = tuple(num(-1.01, 1.01), num(-1.01, 1.01), num(-1.01, 1.01));
export const push = tuple(num(-90, 90), num(-90, 90), num(-90, 90));
export const seed = num(-4294967296, 4294967296);
export const time = num(-10, 100000),
  why = key;
// a skin this page does not know is plain, see skinOf
export const SIZES = ['s', 'm', 'l'];
export const skin = int(0, 9999);
export const skins = shape(Object.fromEntries(GUNS.map((k) => [k, opt(skin)])));
export const look = shape({
  char: int(0, CHARS.length - 1),
  fit: int(0, FITS.length - 1),
  tag: opt(int(0, 99)),
  title: opt(int(0, 99)),
  cre: opt(int(0, 4)),
  skin,
  skins: opt(skins),
  ...Object.fromEntries(EXTRA.map((k) => [k, opt(int(0, LISTS[k].length - 1))])),
});
export const name = (x) => (typeof x === 'string' && x.length <= 40 && cleanName(x)) || undefined;
