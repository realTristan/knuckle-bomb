// 'started' event: brings HUD and UI state back to zero for a new match.
// Careful: every new timer or "already said" flag of the HUD must be reset here, or it carries into the next match.

import * as hints from '../hints.ts';
import * as holds from '../status.ts';
import { V } from '../core.ts';
import { UI } from './state.ts';
import { H } from './dom.ts';
import { E } from './build.ts';
import { leaveMenuCam } from './behind.ts';
import { G, me, setMe } from './ctx.ts';
import { relabel } from './settings.ts';
import { auto, onPad } from './tables.ts';
import { drawTips, startP } from './ride.ts';
import { banner } from './messages.ts';

export function started({ mode }) {
  for (const f of UI.feed) {
    f.e.remove();
  }
  UI.feed = [];
  UI.toastT = 0;
  UI.killer = null;
  UI.lbT = 0;
  UI.lastHp = 100;
  UI.tabSig = '';
  // what the kind of match said in its start stays up
  if (!UI.early) {
    UI.bannerT = 0;
    H(E.banner, true);
  }
  H(E.toast, true);
  H(E.dead, true);
  H(E.hint, true);
  UI.nearSaid = {};
  UI.nearSec = 0;
  leaveMenuCam();
  setMe(G.self());
  const d = G.save.data;
  UI.tips = null;
  UI.tipNow = '';
  UI.tipNext = 0;
  UI.lbSig = '';
  relabel();
  hints.reset();
  holds.reset();
  // not d.matches == 0: who began in Horror never saw them. Touch has its labelled buttons instead
  if (!d.taught && d.matches < 3 && !G.input?.touch && mode != 'horror') {
    // only what your own hands need
    UI.tips = {
      move: 1,
      ...(onPad() && { look: 1 }),
      fly: 1,
      ...(G.W > 960 && { zoom: 1 }),
      fling: 1,
      ...(!auto() && { fire: 1 }),
    };
    UI.looked = 0;
    drawTips();
    for (const k in E.tipEl) {
      H(E.tipEl[k], true);
      E.tipEl[k].classList.remove('bye');
    }
    startP.copy(me?.p || V());
    // spawning moves you, so measure from where you land
    setTimeout(() => {
      if (G.self()) {
        startP.copy(G.self().p);
      }
    }, 400);
  }
  H(E.tips, true);
  UI.goT = UI.wasN = 0;
  UI.wasPhase = '';
  if (mode == 'match' && !G.variant) {
    banner('First to ' + G.goal, d.matches ? '' : 'Kill monkes, grab bananas');
  }
}
