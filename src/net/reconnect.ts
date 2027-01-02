// Lines that break and pages that are loaded again.
// backIn: others are still in the room, try the same code again. remake: I was alone in my lobby, make a new one.
// comeBack: in a 1v1 the relay keeps my seat for some seconds, keep asking for it. keepSeat / takeSeat: the same
// across a reload, through sessionStorage (also keeps my copy of the referee book, referee.ts).
// All loops stop when `wish` changes: the player decided something else.

import { G } from '../core.ts';
import { open } from './transport.ts';
import { wish, sleep, duel, S, mark, now, hi, end, newWish } from './session.ts';
import { status, net } from './api.ts';
import { enter } from './join.ts';
import { gone, peer } from './peers.ts';
import { pump } from './move.ts';

// The line broke while others were in the room. They are still there, so go back to them
export async function backIn(code) {
  const w = newWish();
  status('again');
  for (const s of [1, 3, 6, 8, 12]) {
    await sleep(s);
    if (w !== wish) {
      return;
    }
    const r = await enter('join', { code, quiet: true });
    if (w !== wish || r === true) {
      return;
    }
    if (r && !['offline', 'full'].includes(r)) {
      break;
    }
  }
  status('failed', 'lost');
}

// alone in my own lobby when the line broke, say while sending the link from another app. That room is gone
export async function remake(game) {
  const w = newWish();
  status('again');
  // after a reload only one map is here, and the host of a lobby may pick any
  await Promise.all([G.maps.all?.(), G.variants.all?.()]).catch(() => {});
  for (const s of [1, 3, 6]) {
    await sleep(s);
    if (w !== wish) {
      return;
    }
    const r = await enter('private', { game, quiet: true });
    if (w !== wish) {
      return;
    }
    if (r === true) {
      return void G.ui?.toast?.('New code, send the link again');
    }
    if (r !== 'offline') {
      break;
    }
  }
  status('failed', 'lost');
}

// the page was closed or loaded again a moment ago, in a 1v1 with somebody
const SEAT = 'mm.seat';
// my own lobby with nobody else in it: the relay drops it with me, so loading the page again opens a new one
const OWN_ROOM = 'mm.own';

// On 'pagehide' in a 1v1: remember the seat.
export function keepSeat() {
  if (S?.tr && !S.on && S.hold && !S.tr.pub && !S.tr.ids.size && S.game !== 'den') {
    try {
      sessionStorage.setItem(OWN_ROOM, JSON.stringify({ code: S.tr.code, game: S.game, at: Date.now() }));
    } catch {}
    return;
  }
  if (!duel() || !S.tr?.key || !S.tr.ids.size || !S.tr.snap || net.status === 'off') {
    return;
  }
  const d = G.rules?.duel;
  if (d?.left || G.phase === 'results') {
    return;
  }
  try {
    sessionStorage.setItem(
      SEAT,
      JSON.stringify({
        code: S.tr.code,
        key: S.tr.key,
        id: S.tr.id,
        at: Date.now(),
        map: d?.n ? G.mapId : '',
        hp: d?.cut?.hp ?? G.self()?.hp ?? 100,
        ...S.ref.note(),
      }),
    );
  } catch {
    return;
  }
  S.tr.snap();
}

// After a load: go back to a 1v1 I was in. Gives false when there is none.
export async function takeSeat() {
  try {
    const own = JSON.parse(sessionStorage.getItem(OWN_ROOM));
    sessionStorage.removeItem(OWN_ROOM);
    if (own && Date.now() - own.at < 120000 && location.hash === '#room=' + own.code) {
      mark('');
      remake(own.game);
      return true;
    }
  } catch {}
  let o = null;
  try {
    o = JSON.parse(sessionStorage.getItem(SEAT));
    sessionStorage.removeItem(SEAT);
  } catch {}
  if (
    !o ||
    !(Date.now() - o.at < 25000) ||
    typeof o.code !== 'string' ||
    !Array.isArray(o.wins) ||
    !Array.isArray(o.harm)
  ) {
    return false;
  }
  G.setScreen('duel');
  // the rematch may draw any map, also when the seat is gone and this becomes a plain join
  Promise.all([G.maps.all?.(), G.variants.all?.()]).catch(() => {});
  const w = newWish();
  for (let i = 0; i < 9; i++) {
    status('again');
    const r = await enter('join', { code: o.code, key: o.key, game: 'duel', quiet: true, seat: o });
    if (w !== wish || r === true) {
      return true;
    }
    if (r && r !== 'offline') {
      break;
    }
    await sleep(1);
    if (w !== wish) {
      return true;
    }
  }
  mark('');
  status('failed', 'lost');
  return true;
}

// a duel is too good to lose to a bad connection. The relay keeps my seat for ten seconds once it notices, and it can take
// ten more to notice a line that died quietly. I know after four, so keep asking until the seat is gone for sure
export async function comeBack() {
  const s = S,
    { key, id, code } = s.tr,
    t0 = now();
  s.trying = true;
  s.waiting = true;
  G.isHost = false;
  s.out.length = 0;
  G.ui?.toast?.('Connection lost, trying again', undefined, true);
  while (S === s && now() - t0 < 17) {
    let tr = null;
    try {
      tr = await open('join', { code, key, game: 'duel' }, s.on_);
    } catch (e) {
      if (['not found', 'removed', 'full'].includes(e.message)) {
        break;
      }
    }
    if (S !== s) {
      tr?.close();
      return;
    }
    if (tr && (tr.id !== id || !tr.ids.size)) {
      tr.close();
      break;
    }
    if (tr) {
      s.tr = tr;
      s.chief = tr.host;
      s.moved = s.syncAt = now();
      s.waiting = s.trying = false;
      s.returned = true;
      G.isHost = tr.host === id;
      for (const q of [...s.peers.keys()]) {
        if (!tr.ids.has(q)) {
          gone(q);
        }
      }
      for (const q of tr.ids) {
        const p = peer(q);
        if (p) {
          p.off = null;
        }
      }
      hi();
      pump(true);
      return;
    }
    await sleep(1);
  }
  if (S === s) {
    end();
    status('failed', 'lost');
  }
}
