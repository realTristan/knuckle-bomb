// Hideout decorator: builds its buttons and lists once, and the Invite button.
import { actionOf } from '../../keys.ts';
import { T, el, btn, ICON, aim, PI, TABS, MOVE, keysDown, sound } from './shared.ts';
import { G, clamp } from '../../core.ts';
import { turn, remove, put, settle } from './place.ts';
import { drop, down, moved, up, grab } from './pointer.ts';
import { fill } from './cards.ts';

// Once: the tray with tabs and buttons.
export function buildUi() {
  T.sec = el('section', 'screen dn-edit');
  T.sec.dataset.s = 'den';
  T.sec.hidden = true;
  const top = el('div', 'dn-top'),
    foot = el('div', 'dn-foot');
  T.upBtn = btn('ink sq', ICON.up, 'Upstairs or downstairs', 'press', () => {
    T.level ^= 1;
    aim.set(-4, T.level * 5, T.level ? -7 : 0);
    T.upBtn.setAttribute('aria-pressed', !!T.level);
  });
  T.count = el('span', 'dn-chip');
  T.purse = el('span', 'dn-chip dn-purse');
  T.invite = btn('cyan dn-invite', '', '', 'start', share);
  T.invite.dataset.tip = 'Get a link for friends';
  top.append(
    T.upBtn,
    btn('ink sq', ICON.left, 'Look from the left ({power})', 'press', () => {
      T.yaw -= PI / 4;
    }),
    btn('ink sq', ICON.turn, 'Look from the right ({use})', 'press', () => {
      T.yaw += PI / 4;
    }),
    T.count,
    el('i'),
    T.purse,
    T.invite,
    btn('yel', 'Done', '', 'back', () => G.setScreen(null)),
  );
  T.tools = el('div', 'dn-tools');
  T.tools.append(
    btn('ink sq', ICON.turn + '<kbd>Y</kbd>', 'Turn ({reload})', 'press', turn),
    btn('pink sq', ICON.bin, 'Take away (Del)', 'back', remove),
    btn('ink sq', ICON.tick + '<kbd>X</kbd>', 'Put down', 'equip', () => {
      if (T.hand) {
        put();
      } else {
        drop();
        T.sel = -1;
        settle();
      }
    }),
  );
  T.tools.hidden = true;
  const tabs = el('div', 'dn-tabs');
  TABS.forEach((n, i) =>
    tabs.append(
      btn('ink', n, '', 'press', () => {
        T.tab = i;
        T.choosing = -1;
        fill();
      }),
    ),
  );
  T.list = el('div', 'dn-list');
  foot.append(T.tools, tabs, T.list);
  T.sec.append(top, foot);
  document.getElementById('menu').append(T.sec);
  T.sec.addEventListener('pointerdown', down);
  T.sec.addEventListener('pointermove', moved);
  T.sec.addEventListener('pointerup', up);
  T.sec.addEventListener('pointercancel', () => {
    T.drag = null;
    settle();
  });
  T.sec.addEventListener(
    'wheel',
    (e) => {
      if (e.target === T.sec) {
        e.preventDefault();
        T.dist = clamp(T.dist + Math.sign(e.deltaY) * 2, 9, 36);
      }
    },
    { passive: false },
  );
  T.sec.addEventListener('contextmenu', (e) => {
    if (T.hand || T.sel >= 0) {
      e.stopPropagation();
      turn();
    }
  });
  // a gamepad: the sticks move the view and what is held, X picks up and puts down in the middle, Y turns
  G.on('padkey', ({ i }) => {
    if (G.screen != 'den') {
      return;
    }
    if (i == 3) {
      turn();
    } else if (i == 2) {
      grab();
    }
  });
  addEventListener('keydown', (e) => {
    // the made up keys of a pad are for the buttons (src/ui.ts)
    if (!e.isTrusted || G.screen != 'den' || e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }
    // the keys as the player set them (keys.ts): reload turns what is held, power and use swing the view, and the
    // movement keys and arrows slide it
    const a = actionOf(e.code),
      way = WAYS[a] || (e.code.startsWith('Arrow') ? e.code : '');
    if (a == 'reload') {
      turn();
    } else if (e.code == 'Delete' || e.code == 'Backspace') {
      remove();
    } else if (a == 'power') {
      T.yaw -= PI / 4;
    } else if (a == 'use') {
      T.yaw += PI / 4;
    } else if (MOVE[way]) {
      e.preventDefault();
      keysDown.add(way);
    }
  });
  addEventListener('keyup', (e) => keysDown.delete(WAYS[actionOf(e.code)] || e.code));
  addEventListener('blur', () => keysDown.clear());
}

// the slide of the view by action
const WAYS = { fwd: 'ArrowUp', back: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };

async function share() {
  if (G.online) {
    try {
      await navigator.clipboard.writeText(G.net.link);
      G.ui?.toast?.('Link copied');
      T.invite.textContent = 'Copied';
      setTimeout(() => {
        T.invite.textContent = '';
      }, 1200);
    } catch {
      sound('error');
    }
    return;
  }
  G.net?.host?.(false, 'den');
}
