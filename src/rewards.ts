// The reward road on screen, the front door: what other files import. The parts are in src/rewards/:
//   art.ts    pictures, words and wearing of a reward   page.ts     the Rewards screen
//   unlocked.ts the picture when something opened        take.ts     the bananas you take home
// The rules (what there is, what it costs, what is yours) are road.ts. Called by main.ts (init, update) and screens.
// Own screen only: it reads the save and writes it through road.ts (unlock) and use().
//
// Careful: G.rewards is how other files reach open() without importing this.
import { G } from './core.ts';
import * as R from './road.ts';
import { busy } from './career.ts';
import { calm } from './comfort.ts';
import { el } from './locker/dom.ts';
import { E, use } from './rewards/art.ts';
import { open, glideStep } from './rewards/page.ts';
import { waited } from './rewards/unlocked.ts';
import { count, counting, COUNT_TIME } from './rewards/take.ts';

export { icon, use } from './rewards/art.ts';
export { open, back, road } from './rewards/page.ts';
export { show, on, leaving } from './rewards/unlocked.ts';
export { nextUp, takeHome, rush } from './rewards/take.ts';

export function init(_g, menu: HTMLElement) {
  for (const s of ['road', 'unlocked']) {
    const e = (E[s] = el('section', 'screen ' + s));
    e.dataset.s = s;
    e.hidden = true;
    menu.append(e);
  }
  G.rewards = { open, use, road: R };
  // the small "+2" next to your bananas. The Golden Banana pays every second and only makes the number jump
  const box = document.querySelector('.goal .mine'),
    chip = el('span', 'gain');
  box.append(chip);
  // Horror and Zombies have no race to show, just what you earned
  const took = el('div', 'box took'),
    count = el('b', '', '0'),
    gain = el('span', 'gain');
  took.innerHTML = box.querySelector('.ico').outerHTML;
  took.append(count, gain);
  document.querySelector('.h-tr').prepend(took);
  G.on('started', () => {
    count.textContent = '0';
    took.classList.remove('on');
  });
  let away = 0;
  let sum = 0,
    t = 0;
  G.on('paid', ({ n, why }) => {
    // only a plain match has its bananas in the goal box
    const match = G.mode == 'match' && G.variants?.normal !== false,
      chip = match ? (box.lastChild as HTMLElement) : gain;
    if (!match) {
      count.textContent = String(G.rules.take.got);
      // it shows when it changes
      took.classList.add('on');
      clearTimeout(away);
      away = setTimeout(() => took.classList.remove('on'), 2500);
    }
    if (calm) {
      return;
    }
    (match ? box : took)
      .querySelector('.ico')
      .animate([{ transform: 'scale(1.35) rotate(-14deg)' }, { transform: 'none' }], 240);
    if (why == 'golden') {
      return;
    }
    const now = performance.now();
    sum = now - t < 900 ? sum + n : n;
    t = now;
    chip.textContent = '+' + sum;
    chip.getAnimations().forEach((a) => a.cancel());
    chip.animate(
      [
        { opacity: 1, transform: 'translateY(6px) scale(.7)' },
        { opacity: 1, transform: 'translateY(0) scale(1.15)', offset: 0.18 },
        { opacity: 1, transform: 'none', offset: 0.7 },
        { opacity: 0, transform: 'translateY(-8px)' },
      ],
      1000,
    );
  });
}
/** Every frame: count up the take, glide the road, and open the unlocked picture at a calm moment. */
export function update(raw: number) {
  // the results first bring their cards in
  if (G.screen == 'results' && G.rsHold) {
    return;
  }
  if (G.screen == 'results' && counting()) {
    count(raw);
  }
  if (G.screen == 'road') {
    glideStep(raw);
  }
  if ((G.screen != 'results' && G.screen != 'home') || !R.fresh.length || !G.ready || busy()) {
    return;
  }
  // let the numbers land first
  const landing = counting() ? COUNT_TIME + 0.8 : 0.8;
  if (waited(raw, G.screen == 'home' ? 0.6 : landing)) {
    G.setScreen('unlocked');
  }
}
