import { ZOMBIES, HORRORS, MAPS } from '../maps/list.ts';
import { fits } from '../variants/list.ts';
import { $, H, el } from './dom.ts';
import { G, menu } from './ctx.ts';
import { kind, now } from './screens.ts';
import { UI } from './state.ts';
import { mapIn } from './lobby.ts';

export function mapSheet(open) {
  const box = $('#maps'),
    was = !box.hidden,
    r = G.net?.room,
    spooky = r ? r.horror : now() == 'horror',
    on = r ? r.map : G.maps[now()];
  box.hidden = !open;
  if (open == was) {
    return;
  }
  // Zombies only come out on their own maps, all of them large
  const hunt = r ? r.zombie : now() == 'zombie';
  H($('[data-pick=size]', box).closest('.seg'), r ? r.duel || hunt : now() == 'duel' || hunt);
  UI.openedAt = performance.now();
  if (open) {
    $('.maps', box).replaceChildren(
      ...[
        '',
        ...(hunt
          ? ZOMBIES
          : spooky
            ? [...HORRORS, ...MAPS.filter((id) => !HORRORS.includes(id))]
            : MAPS.filter((id) => fits(r ? r.opts?.kind : kind(), id))),
      ].map((id) => {
        const b = el('button', 'mcard');
        b.type = 'button';
        b.dataset.act = 'map';
        b.dataset.map = id;
        b.dataset.snd = 'equip';
        b.setAttribute('aria-pressed', id == (on || ''));
        b.append(...mapIn(id));
        return b;
      }),
    );
    ($('[aria-pressed=true]', box) || $('.mcard', box))?.focus({ preventScroll: true });
  } else if (was) {
    [...menu.querySelectorAll('.mapb')].find((b) => b.offsetWidth)?.focus({ preventScroll: true });
  }
}
