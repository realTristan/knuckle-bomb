// What the menus say about the network: status and error lines, who joined or left, room code, join by code.
// Fed by the 'net' and 'who' events of net.ts. Same on host and guest; host-only buttons are handled in ui/lobby.ts.

import { blk, people } from './block.ts';
import { $, C, H, T, el } from './dom.ts';
import { ask, lobby, roomScreen } from './screens.ts';
import { UI } from './state.ts';
import { G, menu } from './ctx.ts';
import { toast } from './messages.ts';
import { party } from './lobby.ts';
import { E } from './build.ts';

// ---------- online ----------
export function joinNote(t, bad?) {
  // who you just blocked, when that also took you out of the room
  if (!bad && blk && !blk.ask && performance.now() < blk.t) {
    t = `Blocked ${blk.name}${t ? '. ' + t : ''}`;
  }
  T($('#netmsg'), t);
  C($('#netmsg'), 'bad', bad);
  netLook();
}
const WHY = {
  closed: 'That room is closed now',
  maps: 'Could not load the maps. Try again',
  lost: 'Connection lost',
  nobody: 'Nobody came, so the room closed',
  full: 'That room is full',
  early: 'Not started yet',
  'not found': 'No room with that code',
  version: 'Refresh the page',
  'old host': 'Ask the host to refresh the page',
  many: 'Too many from here. Close other game tabs or wait',
  today: 'Online play is full for today',
  removed: 'You were taken out of that room',
  unavailable: 'Online play is down right now. Try again later',
  away: 'You were away for too long',
  'no watching': 'A 1v1 cannot be watched',
};
const SAY = {
  finding: 'Looking for players',
  making: 'Opening your room',
  joining: 'Joining',
  alone: 'Looking for players',
  again: 'Connection lost, trying again',
};
export let noteT = 0;
export function onNet({ status, why }) {
  const at = roomScreen();
  UI.asking = status in SAY;
  const bad = status == 'failed' && (WHY[why] || 'Could not connect. Try again');
  // the match goes on with bots when the connection drops
  if (['match', 'duel', 'horror', 'zombie', 'den'].includes(G.mode) && !lobby()) {
    if (bad) {
      toast(why == 'lost' ? 'Connection lost. Bots took over' : bad, undefined, true);
    } else if (status == 'again') {
      toast(SAY.again, undefined, true);
    }
  } else if ((UI.asking || status == 'lobby') && G.screen != 'locker' && UI.cur != at) {
    G.setScreen(at);
  }
  // in the menu locker the screen stays, so say it
  else if (bad && G.screen == 'locker') {
    toast(bad);
  }
  // no room: back to where you can try again
  else if (bad && lobby() && !G.net?.room) {
    G.audio?.ui?.('error');
    G.setScreen('home');
  } else if (bad && UI.cur == 'pad') {
    G.setScreen('home');
  } else if (bad && UI.cur == 'home') {
    G.audio?.ui?.('error');
  }
  for (const e of menu.querySelectorAll('.join')) {
    C(e, 'busy', UI.asking);
  }
  // the second half of a double click must not press something in a room that just opened
  if (status == 'lobby') {
    UI.openedAt = performance.now();
  }
  H($('[data-act=refresh]'), !bad || why != 'version');
  joinNote(bad || SAY[status] || '', bad);
}
// who came and went: a line in the lobby, a short message in the match
export function onWho({ name, what }) {
  const t = what == 'host' ? 'You are the host now' : `${name} ${what}`;
  if (G.mode != 'menu') {
    return toast(t);
  }
  UI.note = t;
  noteT = performance.now() + 3000;
  netLook();
  G.audio?.ui?.(what == 'left' ? 'back' : 'equip');
}
export function net(f) {
  const off = () => onNet({ status: 'failed', why: 'offline' });
  if (!G.net || G.noNet) {
    return onNet({ status: 'failed', why: 'unavailable' });
  }
  try {
    Promise.resolve(f()).catch(off);
  } catch {
    off();
  }
}
export function joinCode(i) {
  const c = i.value;
  if (c.length < 5) {
    G.audio?.ui?.('error');
    i.focus();
    return joinNote('Codes have 5 letters', 1);
  }
  ask(() => net(() => G.net.join(c)));
}
// a small chip over everything while the line is bad: three bars, the last two gone
let chip = null;
function signal() {
  const say = G.net?.weak || '';
  if (!say && !chip) {
    return;
  }
  if (!chip) {
    chip = el('div', '');
    chip.id = 'net-weak';
    chip.setAttribute('role', 'status');
    chip.innerHTML =
      '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M2 13h4v6H2z"/><path class="off" d="M10 8h4v11h-4zM18 2h4v17h-4z"/></svg><span></span>';
    document.body.append(chip);
  }
  if (say) {
    T(chip.lastChild, say);
  }
  H(chip, !say);
}
export function netLook() {
  signal();
  const code = String(G.net?.code || '').slice(0, 5),
    room = G.net?.room,
    on = !!code && (G.online || !!room),
    hunt = !!room?.random;
  menu.querySelectorAll('.roomcode').forEach((e) => T(e, code));
  H($('#pcode'), !on || !!room);
  // a fresh room waits here so you can send the link before you play
  H($('#room'), !on || !lobby());
  H($('.status'), lobby() ? on && !hunt : !$('#netmsg').textContent);
  people();
  party(room);
  // a room you made shows its code until somebody joins
  const alone = on && !room && UI.made && ![...G.players.values()].some((p) => !p.bot && p.id != G.me);
  H(E.room, !alone);
  if (alone) {
    T(E.roomT, code);
  }
}
