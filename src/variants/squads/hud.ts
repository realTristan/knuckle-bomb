// 2v2 and 3v3 on top of the screen: rounds of both teams, who is still up (small heads), the round clock, and 3-2-1
// in the middle (the #count of the 1v1).

import { pic } from '../../locker.ts';
import { clockTxt } from '../../ui/dom.ts';
import { BEST, ROUND } from '../../duel/state.ts';

let E = null,
  wasPhase = '',
  goT = 0,
  wasN = 0;
const side = () => '<div class="sq-side"><div class="sq-heads"></div><b></b></div>';
export function build(root, X) {
  // the score stays put, banners come below it
  document.getElementById('banner')?.before(root);
  root.innerHTML = `<div class="sq-top">${side()}<div class="sq-clock"><b></b><small>First to ${BEST}</small></div>${side()}</div>`;
  const count = document.getElementById('count');
  E = {
    root,
    sides: [...root.querySelectorAll('.sq-side')].map((d: HTMLElement) => ({
      d,
      num: d.querySelector('b'),
      heads: d.querySelector('.sq-heads'),
      sig: '',
    })),
    clock: root.querySelector('.sq-clock b'),
    count,
    small: count.querySelector('span'),
    big: count.querySelector('b'),
    faces: new Map(),
    G: X.G,
  };
  wasPhase = '';
}
export function clearHud() {
  if (E) {
    E.count.hidden = true;
    E.root.replaceChildren();
    E = null;
  }
}
function face(p) {
  const look = `fit:${p.look.fit | 0}:${p.look.char | 0}`;
  let f = E.faces.get(p.id);
  if (!f || f.look !== look) {
    f = document.createElement('i');
    f.look = look;
    f.append(pic(look, 116, 1));
    E.faces.set(p.id, f);
  }
  return f;
}
const set = (e, v) => {
  if (e.textContent !== v) {
    e.textContent = v;
  }
};
export function draw(X, S) {
  if (!E) {
    return;
  }
  const G = X.G,
    mine = Math.max(0, X.team(G.me)),
    teams = X.teams;
  // mine on the left
  E.sides.forEach((s, i) => {
    const t = i ? 1 - mine : mine,
      list = teams[t].slice(0, 4),
      up = list.map((p) => p.alive && (S.phase == 'wait' || p.id in S.in)),
      sig = t + list.map((p, k) => p.id + p.look.fit + p.look.char + +up[k]).join();
    set(s.num, String(X.score[t]));
    if (s.sig === sig) {
      return;
    }
    s.sig = sig;
    s.d.style.setProperty('--team', X.TEAMC[t]);
    const heads = list.map((p, k) => {
      const f = face(p);
      f.className = up[k] ? '' : 'out';
      f.classList.toggle('me', p.id == G.me);
      return f;
    });
    // the one next to the score is the first
    s.heads.replaceChildren(...(i ? heads : heads.reverse()));
  });
  const left = S.phase == 'fight' ? Math.max(0, S.at + ROUND - G.time) : ROUND;
  if (S.phase != 'end') {
    set(E.clock, clockTxt(Math.ceil(left)));
  }
  E.clock.classList.toggle('hot', S.phase == 'fight' && left < 10);
  // 3, 2, 1, Go
  if (S.phase == 'fight' && wasPhase == 'ready') {
    goT = 0.7;
    G.audio?.ui?.('start');
  }
  wasPhase = S.phase;
  goT = Math.max(0, goT - (G.raw || 0));
  const n = S.phase == 'ready' ? Math.max(1, Math.min(3, Math.ceil(S.at - G.time))) : 0;
  if (n && n != wasN) {
    G.audio?.play?.('countdown', { own: 1 });
  }
  wasN = n;
  E.count.hidden = !n && !goT;
  const head = S.n > 1 ? 'Round ' + S.n : 'First to ' + BEST;
  set(E.small, n ? head : '');
  set(E.big, n ? String(n) : 'Go');
}
