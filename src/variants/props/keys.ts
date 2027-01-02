// My own keys (copy, lock, taunt, boo), the frame loop and the blindfold while they hide.
import { G } from '../../core.ts';
import { S, B, world, hider, ready, hunting, X, blind, setBlind } from './state.ts';
import { wanted, lockNow, become, whistles, rush, run } from './rounds.ts';
import { wait } from './hud.ts';
import { settle, looks } from './things.ts';
import { probes } from './shots.ts';

// a ring under the thing E would turn me into
export let aimT = 0,
  aimed = null;
function point(me, dt) {
  if ((aimT -= dt) > 0) {
    return;
  }
  aimT = 0.25;
  const form = S.forms.get(me.id),
    q = form?.left > 0 && wanted(me);
  aimed = q || null;
  if (q) {
    G.fx?.ring?.(B.set(q.x, q.y + 0.12, q.z), 1.4, 0.3, '#ffcb1f');
  }
}
// what my keys do right now
export function act(me, k) {
  if (!me?.alive || !S || !world || !G.canPlay()) {
    return;
  }
  const mine = hider(me);
  // a press that can not do it says why
  const no = (why) => {
    G.audio?.ui?.('error');
    G.ui?.toast?.(why);
  };
  const cooling = (mine ? k == 'taunt' : k == 'boo') && !ready(me.id);
  if (cooling && hunting()) {
    no('Ready in ' + wait(me.id));
  }
  if (mine && (S.phase == 'hide' || S.phase == 'hunt')) {
    if (k == 'copy') {
      const form = S.forms.get(me.id);
      if (!form?.left) {
        no('No changes left');
      } else if (!wanted(me)) {
        no('Aim at a thing nearby');
      }
    }
    if (k == 'taunt' && !hunting()) {
      no('Taunt once they hunt');
    }
    if (k == 'lock') {
      lockNow(me);
    }
    if (k == 'copy') {
      become(me);
    }
    if (k == 'taunt' && hunting() && ready(me.id)) {
      X.ask('ptaunt', { a: me.id });
    }
  } else if (!mine && hunting() && k == 'boo' && ready(me.id)) {
    X.ask('phoot', { a: me.id });
  }
}
// The kind's frame loop
export function update(dt) {
  if (!S || !world) {
    return;
  }
  settle(dt);
  looks(dt);
  probes(dt);
  const me = G.self(),
    I = G.input;
  if (hunting()) {
    whistles();
    rush();
  }
  if (me && I) {
    if (hider(me)) {
      // on a pad X copies, so lock has the zoom trigger, which a thing without a gun does not need
      if (I.pad ? I.altHit : I.reloadHit) {
        act(me, 'lock');
      }
      if (I.useHit) {
        act(me, 'copy');
      }
      if (I.emoteHit) {
        act(me, 'taunt');
      }
      if (me.alive && (S.phase == 'hide' || S.phase == 'hunt')) {
        point(me, dt);
      }
    } else if (I.useHit) {
      act(me, 'boo');
    }
  }
  // the last one never runs out of jetpack
  const last = S.last && G.players.get(S.last);
  if (last && hunting() && G.mine(last)) {
    last.fuel = 1;
  }
  if (X.host) {
    run();
  }
}
// The blindfold over hunters while hiding
export function cover(on, secs) {
  if (on && !blind) {
    setBlind(document.createElement('div'));
    blind.className = 'm3-blind';
    blind.innerHTML =
      '<svg viewBox="0 0 120 60" aria-hidden="true"><g fill="none" stroke="#fff6e6" stroke-width="7" stroke-linecap="round"><path d="M10 24q18 20 38 0M72 24q18 20 38 0"/><path d="M16 35l-6 9M29 39v11M42 35l6 9M78 35l-6 9M91 39v11M104 35l6 9"/></g></svg><b></b><span>They are hiding</span>';
    document.getElementById('hud')?.prepend(blind);
  }
  if (blind) {
    blind.hidden = !on;
    if (on) {
      const n = String(secs),
        b = blind.querySelector('b');
      if (b.textContent != n) {
        b.textContent = n;
        X.sound('countdown');
      }
    }
  }
}
