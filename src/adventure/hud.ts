// One box: the goal, its counter and the hearts. Boss health under it, an arrow to what comes next. The words of the goal
// and the time for the star show for a moment and step back, except where there is no counter (boss, survive)
//
// Made by variants/adventure.ts for each mission. Only reads S.
import { G, V } from '../core.ts';
import { WHAT } from './missions.ts';
import { icon } from '../icons.ts';
import { lowTop } from '../ui/dom.ts';

const HEART = icon('heart', '');
const ARROW = icon('right', '', '#ffcb1f');
const el = (t, c, txt?) => {
  const e = document.createElement(t);
  e.className = c;
  if (txt != null) {
    e.textContent = txt;
  }
  return e;
};
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const v = V();

const SHOWN = 6,
  SOON = 30; // seconds the goal is written out, and when the time star counts down aloud
const timed = (S) => S.m.par > 0 && S.m.goal.type != 'protect' && S.m.goal.type != 'survive';

// The goal box of one mission. Returns update() and what removes it.
export function makeHud(root, S, lives) {
  const line = el('div', 'adv-line'),
    text = el('b', 'adv-goal', WHAT[S.m.goal.type](S.m)),
    count = el('span', 'adv-count'),
    hearts = el('div', 'adv-hearts'),
    bars = el('div', 'adv-bars');
  line.append(text, count);
  // the time left for the second star, where that star is about time. The hearts stand at the end
  const par = timed(S) ? el('span', 'adv-par') : null,
    time = el('span', '');
  if (par) {
    par.innerHTML = icon('star', '', 'inherit');
    par.append(time);
    par.dataset.tip = 'Time star';
    line.append(par);
  }
  hearts.innerHTML = HEART.repeat(lives);
  hearts.setAttribute('role', 'img');
  line.append(hearts);
  root.append(line, bars);
  const arrow = el('div', 'adv-arrow');
  arrow.innerHTML = ARROW;
  const dist = el('b', 'adv-far');
  dist.hidden = true;
  arrow.hidden = true;
  const page = document.getElementById('hud');
  page?.append(arrow, dist);
  page?.classList.add('adv-on');
  const boss = [];
  let was = '',
    splats = 0,
    born = null,
    hurt = -9;
  return {
    update() {
      const g = S.m.goal.type,
        parts = [];
      if (S.of && g != 'boss') {
        parts.push(`${Math.min(S.n, S.of)}/${S.of}`);
      }
      if (S.gold) {
        parts.push(`${Math.max(0, Math.round(S.gold.hp * 100))}%`);
      }
      if (S.left > 0) {
        parts.push(clock(Math.ceil(S.left)));
      }
      count.classList.toggle('hot', !!S.gold?.hot);
      if (born == null && S.begun) {
        born = G.time;
      }
      const fresh = born == null || G.time - born < SHOWN;
      // a boss fight and a wait for the clock have no counter that says what to do: their few words stay
      const words = fresh || g == 'boss' || g == 'survive';
      if (text.hidden == words) {
        text.hidden = !words;
      }
      if (splats != S.splats) {
        splats = S.splats;
        hurt = G.time;
      }
      hearts.classList.toggle('quiet', !fresh && G.time - hurt > 4 && lives - S.splats > 1);
      if (par) {
        const left = Math.max(0, Math.ceil(S.m.par - (S.end ? S.time : G.time))),
          t = clock(left);
        if (time.textContent != t) {
          time.textContent = t;
        }
        if (!left && !par.classList.contains('lost') && !S.end) {
          par.classList.add('lost');
          G.audio?.ui?.('error');
        }
        const soon = fresh || (left > 0 && left <= SOON);
        if (par.hidden == soon) {
          par.hidden = !soon;
        }
      }
      const s = parts.join('  '),
        key = s + '/' + S.splats;
      if (key != was) {
        was = key;
        count.textContent = s;
        count.hidden = !s;
        [...hearts.children].forEach((h, i) => h.classList.toggle('off', i >= lives - S.splats));
        hearts.setAttribute('aria-label', `${Math.max(0, lives - S.splats)} of ${lives} lives left`);
        count.classList.remove('pop');
        void count.offsetWidth;
        count.classList.add('pop');
      }
      for (let i = boss.length; i < (S.bosses?.length || 0); i++) {
        const b = el('div', 'adv-bar'),
          fill = el('i', '');
        b.append(fill, el('span', '', S.bosses[i].name));
        bars.append(b);
        boss.push({ fill, k: -1 });
      }
      boss.forEach((q, i) => {
        const b = S.bosses[i],
          k = Math.ceil((b.hp / b.maxHp) * 100);
        if (k != q.k) {
          q.k = k;
          q.fill.style.width = k + '%';
          q.fill.parentElement.classList.toggle('out', !k);
        }
      });
      this.arrow();
    },
    // on the thing when it is in view, at the edge of the screen when not
    arrow() {
      const t = S.target,
        cam = G.cam,
        me = G.self();
      // a monke close by needs no arrow
      if (!t || !me?.alive || S.end || (S.m.goal.type == 'splat' && me.p.distanceTo(t) < 12)) {
        arrow.hidden = dist.hidden = true;
        return;
      }
      v.copy(t).applyMatrix4(cam.matrixWorldInverse);
      const behind = v.z > 0;
      v.applyMatrix4(cam.projectionMatrix);
      let x = behind ? -v.x : v.x,
        y = behind ? -v.y : v.y;
      const W = innerWidth,
        H = innerHeight,
        on = !behind && Math.abs(x) < 0.8 && Math.abs(y) < 0.7;
      let angle = Math.PI / 2;
      if (!on) {
        if (behind && Math.abs(x) < 0.05 && Math.abs(y) < 0.05) {
          y = -1;
        }
        // downwards it stops above the lines over the weapons (H is the window's height)
        const floor = y < 0 ? Math.max(0.2, Math.min(0.62, 1 - (2 * (lowTop() + 44)) / H)) : 0.62;
        const k = 1 / Math.max(Math.abs(x) / 0.82, Math.abs(y) / floor, 0.001);
        x *= k;
        y *= k;
        angle = Math.atan2(-y * H, x * W);
      }
      const px = ((x + 1) / 2) * W,
        py = ((1 - y) / 2) * H - (on ? 44 + Math.abs(Math.sin(G.time * 5)) * 10 : 0);
      arrow.hidden = false;
      arrow.style.transform = `translate(${px.toFixed(0)}px,${py.toFixed(0)}px) rotate(${angle.toFixed(2)}rad)`;
      // how far, under the arrow
      const m = Math.round(me.p.distanceTo(t));
      dist.hidden = m < 12;
      if (!dist.hidden) {
        if (dist._m != m) {
          dist._m = m;
          dist.textContent = `${m} m`;
        }
        dist.style.transform = `translate(${px.toFixed(0)}px,${(py + 24).toFixed(0)}px) translateX(-50%)`;
      }
    },
    remove() {
      arrow.remove();
      dist.remove();
      page?.classList.remove('adv-on');
    },
  };
}
