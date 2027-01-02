// Hideout decorator: the cards of the open tab, their price or lock, buying, and the little choices (which gun, which face).
// Careful: fill() is called again after every buy and tab change, it must not keep listeners of old cards.
import { btn, el, NANA, sound, T, ICON } from './shared.ts';
import { G, SHELF, SKINS, GUNS, skinOf, WEAPONS, clamp, FITS, CHARS } from '../../core.ts';
import { wallet, owns } from '../../road.ts';
import { priceOf, ITEMS, WALLS, FLOORS as FLOORINGS } from '../items.ts';
import { sure } from '../../pop.ts';
import { RANKS } from '../../ranks.ts';
import { take } from './place.ts';
import { tile } from '../../maps/den.ts';
import { pic } from '../../locker.ts';
import { coreGun } from '../models.ts';
import { levelOf as mastery } from '../../skins/i.gold.ts';
import { badge as medal } from '../../mastery.ts';
import { badge } from '../../career.ts';

// ---------- the tray ----------
export const pictures = new Map<number, HTMLCanvasElement>(),
  queue: number[] = [];
function card(inner, name, sub, f, on?) {
  const b = btn('dn-card', '', '', 'press', f);
  const face = el('span', 'dn-face');
  face.append(inner);
  b.append(face, el('b', '', name));
  if (sub) {
    const s = el('small');
    s.innerHTML = sub;
    b.append(s);
  }
  if (on) {
    b.setAttribute('aria-pressed', 'true');
  }
  return b;
}
const drawing = (html) => {
  const s = el('span');
  s.innerHTML = html;
  return s.firstChild;
};
const price = (n) => (n ? NANA + n : '');
function thumb(i) {
  let c = pictures.get(i);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 128;
    pictures.set(i, c);
    queue.push(i);
  }
  return c;
}

// buying asks first
async function pay(i, b, name) {
  if (G.den.has(i)) {
    return true;
  }
  if (wallet() < priceOf(i)) {
    sound('error');
    G.ui?.toast?.(`Need ${priceOf(i) - wallet()} more bananas`, '#ff8fb8');
    return false;
  }
  if (!(await sure(b, { title: `Buy ${name}?`, text: `${priceOf(i)} bananas`, yes: 'Buy' }))) {
    return false;
  }
  if (G.screen != 'den' || !G.den.buy(i)) {
    return false;
  }
  b.focus({ preventScroll: true });
  sound('equip');
  return true;
}
// Redraw the cards of the open tab.
export function fill() {
  const lay = G.den.lay,
    at = T.list.scrollLeft,
    kept = [...T.list.children].indexOf(document.activeElement);
  [...T.sec.querySelector('.dn-tabs').children].forEach((b, i) => b.setAttribute('aria-pressed', i == T.tab));
  T.list.replaceChildren();
  if (T.choosing >= 0) {
    choices();
    return;
  }
  if (T.tab < 2) {
    ITEMS.forEach((it, i) => {
      if ((it.cat == 'trophy') != (T.tab == 1)) {
        return;
      }
      const locked = G.den.locked(i),
        has = !locked && G.den.has(i);
      const rank = it.rank ? RANKS[it.rank].name : '';
      const why = it.wins ? `${it.wins} ${it.wins > 1 ? 'wins' : 'win'}` : rank;
      const cost = has ? '' : price(it.cost);
      const b = card(thumb(i), it.n, locked ? ICON.lock + why : cost, async () => {
        // the card says what it takes
        if (locked) {
          sound('error');
          return;
        }
        if (!(await pay(i, b, it.n))) {
          return;
        }
        if (it.pick) {
          T.choosing = i;
          fill();
        } else {
          take(i, 0, 0);
          if (!has) {
            fill();
          }
        }
      });
      if (locked) {
        b.classList.add('dn-locked');
      }
      T.list.append(b);
    });
  } else {
    const walls = T.tab == 2,
      styles = walls ? WALLS : FLOORINGS;
    styles.forEach(([name, cost], n) => {
      const id = (walls ? 1000 : 1100) + n,
        img = el('canvas');
      img.width = img.height = 128;
      img.getContext('2d').drawImage(tile(walls ? 'wall' : 'floor', n).image, 0, 0);
      const b = card(
        img,
        name,
        G.den.has(id) ? '' : price(cost),
        async () => {
          if (!(await pay(id, b, `${name} ${walls ? 'walls' : 'floor'}`))) {
            return;
          }
          G.den.change({ ...G.den.lay, [walls ? 'w' : 'f']: n });
          fill();
        },
        lay[walls ? 'w' : 'f'] == n,
      );
      T.list.append(b);
    });
  }
  T.list.scrollLeft = at;
  T.list.children[kept]?.focus({ preventScroll: true });
}
// which skin, gun, medal, badge or monke
function choices() {
  const i = T.choosing,
    kind = ITEMS[i].pick,
    d = G.save.data,
    add = (inner, name, a, b) =>
      T.list.append(
        card(inner, name, '', () => {
          T.choosing = -1;
          fill();
          take(i, a, b);
        }),
      );
  T.list.append(
    btn('ink sq dn-x', ICON.x, 'Back', 'back', () => {
      T.choosing = -1;
      fill();
    }),
  );
  if (kind == 'skin') {
    for (const s of SHELF) {
      if (s == 0 || owns('skin', s)) {
        add(pic(`gun:${coreGun(s)}:${s}`, 96), SKINS[s][0], s, 0);
      }
    }
  }
  if (kind == 'gun') {
    for (const k of GUNS) {
      if (owns('gun', k)) {
        const s = skinOf(d, k);
        add(pic(`gun:${k}:${s}`, 96), WEAPONS[k].n, GUNS.indexOf(k), s);
      }
    }
  }
  if (kind == 'medal') {
    for (const k of GUNS) {
      const l = mastery(d, k);
      if (l > 0) {
        add(drawing(medal(l)), WEAPONS[k].n, GUNS.indexOf(k), l);
      }
    }
  }
  if (kind == 'badge') {
    for (let r = 0; r <= clamp(d.rank?.best | 0, 0, RANKS.length - 1); r++) {
      add(drawing(badge(r, 0, d.rank?.pr | 0)), RANKS[r].name, r, d.rank?.pr | 0);
    }
  }
  if (kind == 'monke') {
    FITS.forEach((f, n) => {
      if (n == 0 || owns('avatar', n)) {
        add(pic(`fit:${n}:${d.char}`, 96), f[0], n, clamp(d.char, 0, CHARS.length - 1));
      }
    });
  }
  if (T.list.children.length == 1) {
    T.list.append(el('p', 'dn-none', 'Earn a gun medal first'));
  }
  T.list.scrollLeft = 0;
}
