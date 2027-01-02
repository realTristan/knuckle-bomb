// Every screen: round, height over the lava, spare life, the race bar and the sign at the flag.
import { icon } from '../../icons.ts';
import { clamp, G } from '../../core.ts';
import { makeMark } from '../mark.ts';
import { E, setEState, tower, S, sign, setSign, FLAG_AT, CALM, ROUNDS, X } from './state.ts';
import { atFlag, tallyText, inIt } from './rounds.ts';
import { level } from './tower.ts';

// ---------- the screen ----------
const FLAME = icon('flame', '', '#ff5a1f');
const HEART = icon('heart', '', '#ff4d7e');
const FLAG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3" stroke="#1c1230" stroke-width="3" stroke-linecap="round"/><path d="M6 3h14l-4 5 4 5H6Z" fill="#ffcb1f" stroke="#1c1230" stroke-width="2" stroke-linejoin="round"/></svg>';
// Builds the race box
export function hud(root) {
  const box = document.createElement('div');
  box.className = 'm3-climb';
  box.innerHTML = `<div class="m3-pill m3-lava"><span></span>${FLAME}<b></b><i class="m3-spare" role="img" aria-label="Spare life">${HEART}</i><em hidden></em></div><div class="m3-race"><i></i><u></u><s></s>${FLAG}</div>`;
  root.append(box);
  const q = (n) => box.querySelector(n);
  setEState({
    box,
    pill: q('.m3-pill'),
    round: q('.m3-pill span'),
    gap: q('b'),
    spare: q('.m3-spare'),
    wins: q('em'),
    lava: q('.m3-race i'),
    rival: q('.m3-race u'),
    me: q('.m3-race s'),
  });
}
const set = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
const put = (e, prop, y) => {
  const v = Math.round(clamp(y / tower.top, 0, 1) * 100) + '%';
  if (e._v !== v) {
    e._v = v;
    e.style[prop] = v;
  }
};
// Updates round, height, spare and the race bar
export function draw() {
  if (!E || !S || !tower) {
    return;
  }
  // the flag, also when it is behind or overhead
  if (!sign) {
    setSign(makeMark(FLAG, '#ffcb1f'));
  }
  const own = G.self();
  if (S.phase == 'climb' && own?.alive && !atFlag(own)) {
    sign.at(FLAG_AT.set(tower.cx, tower.top, tower.cz), 5);
  } else {
    sign.off();
  }
  const me = G.self(),
    h = level(),
    wait = Math.ceil(S.t0 + CALM - G.time);
  set(E.round, `${Math.max(1, S.round)}/${ROUNDS}`);
  const tally = S.phase == 'climb' ? '' : tallyText();
  set(E.wins, tally);
  if (E.wins.hidden == !!tally) {
    E.wins.hidden = !tally;
  }
  let gap = me?.alive ? Math.max(0, Math.round(me.p.y - h)) + ' m' : inIt().length + ' left';
  if (S.phase == 'climb' && wait > 0) {
    gap = String(wait);
  }
  set(E.gap, gap);
  E.pill.classList.toggle('m3-hot', !!me?.alive && S.phase == 'climb' && wait <= 0 && me.p.y - h < 4);
  const spent = S.used.has(G.me);
  if (E.spare._gone !== spent) {
    E.spare._gone = spent;
    E.spare.classList.toggle('m3-gone', spent);
    E.spare.setAttribute('aria-label', spent ? 'Spare life used' : 'Spare life');
  }
  let best = 0;
  for (const p of X.people()) {
    if (p !== me && p.alive) {
      best = Math.max(best, p.p.y);
    }
  }
  put(E.lava, 'width', h);
  put(E.rival, 'left', best);
  put(E.me, 'left', me?.alive ? me.p.y : 0);
}
