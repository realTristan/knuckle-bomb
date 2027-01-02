// What the Skins and Weapons tabs have besides their cards: the row of guns to dress, "Use on all guns", the way to the
// gold finish of the gun on show, and the streak items that may come to you in a match. Read src/locker.ts first.
//
// Careful: a streak item is only switched off in save.streaksOff while at least one stays on.
import { G, GUNS, WEAPONS, skinOf } from '../core.ts';
import { owns, owned, streaks } from '../road.ts';
import * as mastery from '../mastery.ts';
import { GOLD } from '../skins/i.gold.ts';
import { sure } from '../pop.ts';
import { dress } from './stage.ts';
import { refresh } from './refresh.ts';
import { wear, tryOn } from './choose.ts';
import { label } from './name.ts';
import { el } from './dom.ts';
import { S, TICK, LONG, hold, type Card } from './state.ts';

// one of the guns over the skins: dress that one
function gunSlot(k: string): Card {
  const d = G.save.data;
  const b: Card = el('button', 'slot');
  b._k = k;
  b.setAttribute('aria-label', WEAPONS[k].n);
  b.append(S.shots.pic(`gun:${k}:${skinOf(d, k)}`, 116));
  b.onclick = () => {
    // a skin that is only tried on goes along to the next gun
    const s = S.look.skin;
    hold(k);
    if (s != GOLD && !owns('skin', s)) {
      S.look.skin = s;
    }
    dress('gun');
    for (const c of S.cards) {
      S.shots.set(c.firstChild, `gun:${k}:${c._i}`);
    }
    refresh();
  };
  return b;
}
function useOnAll() {
  const d = G.save.data,
    b = el('button', 'btn white', 'Use on all guns');
  b.dataset.snd = 'equip';
  b.onclick = async () => {
    const skin = S.look.skin,
      own = Object.values(d.skins).filter((s) => s != skin && s != d.skin).length;
    // several guns dressed by hand: that work would be gone
    if (
      own > 1 &&
      !(await sure(b, { title: 'Use on all guns?', text: `${own} guns lose their own skin.`, yes: 'Use' }))
    ) {
      return;
    }
    d.skin = skin;
    d.skins = {};
    G.save.write();
    wear();
    refresh();
  };
  return b;
}
/** On top of the skins: which gun to dress, the three you carry first. Fills S.picks and S.every. */
export function gunPicker() {
  const d = G.save.data,
    box = el('div', GUNS.length > LONG ? 'picks long' : 'picks');
  S.picks = [...d.load, ...GUNS.filter((k) => !d.load.includes(k))].map(gunSlot);
  box.append(...S.picks);
  S.every = el('div', 'every');
  S.every.append(useOnAll());
  return box;
}

// ---------- how far this gun is on the way to its gold finish ----------
let strip = null;
/** The strip is on the page no more: refresh() must not draw it. */
export const dropStrip = () => {
  strip = null;
};
function row(cls: string, picture: HTMLElement) {
  const r = el('div', cls),
    mid = el('div', 'ms-mid'),
    top = el('div', 'ms-top'),
    name = el('b'),
    num = el('span'),
    bar = el('span', 'bar'),
    fill = el('i');
  top.append(name, num);
  bar.append(fill);
  mid.append(top, bar);
  r.append(picture, mid);
  return { r, name, num, fill, bar };
}
function useGold() {
  if (!owns('skin', GOLD, S.gunKey)) {
    return tryOn(GOLD);
  }
  S.look.skin = G.save.data.skins[S.gunKey] = GOLD;
  G.save.write();
  wear();
  dress('gun');
  refresh();
}
/** The two rows under the guns: the next medal and the gold finish. */
export function masteryStrip() {
  const box = el('div', 'ms-strip'),
    face = el('span', 'ms-face'),
    picture = S.shots.pic(`gun:${S.gunKey}:${GOLD}`, 116),
    next = row('ms-row', face),
    gold = row('ms-row', picture),
    use = el('button', 'btn white ms-use');
  gold.name.textContent = 'Gold finish';
  gold.r.append(use);
  use.type = 'button';
  use.onclick = useGold;
  next.r.dataset.tip = gold.r.dataset.tip = 'Zombie kills count a quarter';
  box.append(next.r, gold.r);
  strip = { face, next, gold, use, pic: picture };
  return box;
}
const count = (v: number) => Math.floor(v).toLocaleString('en-US');
function setRow(q, have: number, of: number, k: number) {
  q.num.textContent = `${count(Math.min(have, of))} / ${count(of)} kills`;
  q.fill.style.transform = `translateX(${(k - 1) * 100}%)`;
}
export function drawStrip() {
  if (!strip) {
    return;
  }
  const d = G.save.data,
    gunKey = S.gunKey,
    p = mastery.progress(d, gunKey),
    yours = owns('skin', GOLD, gunKey),
    all = mastery.GOLD_AT;
  strip.next.r.hidden = p.l >= 4; // the last medal is the gold finish
  strip.face.innerHTML = mastery.badge(Math.min(5, p.l + 1));
  strip.next.name.textContent = mastery.NAMES[Math.min(5, p.l + 1)] + ' medal';
  setRow(strip.next, p.n, p.to, p.k);
  setRow(strip.gold, p.n, all, Math.min(1, p.n / all));
  S.shots.set(strip.pic, `gun:${gunKey}:${GOLD}`);
  const on = yours && skinOf(d, gunKey) == GOLD;
  let text = 'Try it';
  if (yours) {
    text = on ? 'In use' : 'Use';
  }
  strip.use.textContent = text;
  strip.use.disabled = on;
  strip.use.dataset.snd = yours ? 'equip' : 'press';
}

// ---------- streak items ----------
// one switch. A locked one leads to the reward road
function streakSlot(k: string) {
  const d = G.save.data,
    b = el('button', 'slot'),
    s = el('span', 'cstat'),
    mine = () => owns('streak', k);
  const show = () => {
    if (!mine()) {
      b.classList.add('locked');
      s.textContent = 'In rewards';
      return;
    }
    const on = !d.streaksOff.includes(k);
    b.setAttribute('aria-pressed', String(on));
    s.innerHTML = on ? TICK : '';
    s.append(on ? 'On' : 'Off');
  };
  b.dataset.snd = mine() ? 'none' : 'open';
  b.dataset.streak = k;
  b.append(S.shots.pic(`gun:${k}:0`, 116), label(WEAPONS[k].n), s);
  b.onclick = () => {
    if (!mine()) {
      return G.rewards.open('streak:' + k);
    }
    hold(k);
    dress('gun');
    refresh();
    const off = d.streaksOff.includes(k),
      last = !off && streaks().length < 2;
    G.audio?.ui?.(last ? 'error' : 'equip');
    if (last) {
      s.textContent = 'Keep one on';
      setTimeout(show, 1400);
      return;
    }
    d.streaksOff = off ? d.streaksOff.filter((x) => x != k) : [...d.streaksOff, k];
    G.save.write();
    show();
  };
  show();
  return b;
}
/** Which streak items a match may hand you. At least one stays on. */
export function streakRow() {
  const box = el('div', 'picks streaks');
  box.append(el('h3', 'sect', 'Streak items'), ...owned('streak', true).map(streakSlot));
  return box;
}
