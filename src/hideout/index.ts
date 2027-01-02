// The hideout: the way in, the layout that is shown and what goes over the net. The room and the decorator are only
// fetched when somebody goes in. Mine is saved in save.den, a visitor sees what the host sends: numbers only.
import { G } from '../core.ts';
import { wallet } from '../road.ts';
import { ITEMS, priceOf, look } from './items.ts';

let room = null,
  coming = null,
  lay = look(),
  mine = true,
  dirty = false,
  sentAt = 0;
const load = () =>
  (coming ||= import('./room.ts')
    .then((m) => {
      m.init();
      return (room = m);
    })
    .catch((e) => {
      coming = null;
      throw e;
    }));
const on = () => G.mode == 'den';

function take(d) {
  if (!on() || mine) {
    return;
  }
  lay = look(d);
  room?.rebuild();
}

export function init(g) {
  G.den = {
    get on() {
      return on();
    },
    get lay() {
      return lay;
    },
    // only the one whose room it is may move things
    get mine() {
      return mine;
    },
    enter() {
      load()
        .then(() => {
          if (G.mode == 'menu') {
            G.start('den');
          }
        })
        .catch(() => G.ui?.toast?.('The hideout did not load'));
    },
    // what E and Esc do while decorating
    back() {
      room?.back();
    },
    change(next) {
      if (!mine) {
        return;
      }
      lay = look(next);
      G.save.data.den = { own: G.save.data.den?.own || [], ...lay };
      G.save.write();
      dirty = true;
      room?.rebuild();
    },
    // bought once, then as many as you like. Wall styles are 1000 and on, floors 1100 and on
    has: (i) => (priceOf(i) ?? (G.den.locked(i) ? -1 : 0)) === 0 || !!G.save.data.den?.own?.includes(i),
    locked(i) {
      const it = ITEMS[i],
        d = G.save.data;
      return !!it && ((d.wins | 0) < (it.wins || 0) || (d.rank?.best | 0) < (it.rank || 0));
    },
    buy(i) {
      if (G.den.has(i)) {
        return true;
      }
      const price = priceOf(i),
        d = G.save.data;
      if (price === undefined || wallet() < price) {
        return false;
      }
      d.den = { ...look(d.den), own: [...(d.den?.own || []), i] };
      G.save.write();
      G.local('purse');
      return true;
    },
    // a late visitor gets the room as it stands
    snapshot: () => (on() ? lay : null),
    restore: take,
  };
  G.on('den', take);
  G.on('denuse', (d) => {
    if (on()) {
      room?.use(d.i, d.id);
    }
  });
  G.on('join', () => {
    dirty = true;
  });
}

export function update(_g, dt) {
  if (!on()) {
    return;
  }
  if (dirty && G.online && G.isHost && performance.now() - sentAt > 600) {
    dirty = false;
    sentAt = performance.now();
    G.send('den', lay);
  }
  room?.update(dt);
}

export function reset(g, mode) {
  room?.clear();
  if (mode != 'den') {
    return;
  }
  mine = !G.online || G.isHost;
  lay = look(mine ? G.save.data.den : null);
  dirty = mine;
  load()
    .then((r) => {
      if (on()) {
        r.build();
      }
    })
    .catch((e) => console.error('hideout', e));
}
