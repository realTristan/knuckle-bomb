// One frame of a running replay, the dance at its end, and the little box with the name.

import * as Ends from '../skins/ends.ts';
import { danceKey } from '../extras/list.ts';
import { DANCE, DANCES } from './tables.ts';
import { RP } from './state.ts';
import { G } from './ctx.ts';
import { wear } from '../status/traits.ts';
import { fire } from './machines.ts';
import { pose } from './pose.ts';
import { arm, endShow, stop } from './actors.ts';
import { tmp } from './camera.ts';

// the dance they bought, else one by the score
function celebrate(r) {
  const own = danceKey(r.actor.look.dance);
  if (own) {
    Object.assign(r.state, { play: 'dance', dance: own });
  } else {
    r.m.anim.emote(DANCES[(RP.show.clip.score | 0) % DANCES.length]);
  }
}
export function play(raw, _dt) {
  const clip = RP.show.clip,
    end = clip.frames.at(-1).t;
  if (RP.show.dance < 0) {
    const close = clip.kills.some((k) => RP.show.t > k.t - 0.35 && RP.show.t < k.t + 0.4);
    G.slow = close ? 0.22 : 0.65;
    RP.show.t += raw * G.slow;
    while (RP.show.ev < clip.events.length && clip.events[RP.show.ev].t <= RP.show.t) {
      fire(clip.events[RP.show.ev++]);
    }
    pose(Math.min(RP.show.t, end), raw * G.slow);
    if (RP.show.t >= end) {
      RP.show.dance = 0;
      RP.show.snap = true;
      G.slow = 1;
      for (const [id, r] of RP.show.rigs) {
        endShow(r);
        if (id !== clip.hero && !r.alive) {
          r.m.g.visible = false;
        }
      }
      Ends.begin();
      Ends.end();
      const r = RP.show.rigs.get(clip.hero),
        p = r.p;
      r.m.anim.revive();
      arm(r, null);
      p.p.y = G.world.ground(p.p.x, p.p.z, p.p.y + 0.5);
      p.v.set(0, 0, 0);
      r.m.g.position.copy(p.p);
      r.m.g.visible = true;
      wear(p, 0); // the dance is danced on his own two feet
      r.m.g.rotation.x = 0;
      r.m.anim.hold.visible = r.m.anim.hold2.visible = true;
      Object.assign(r.state, { v: p.v, move: 'ground', fire: false, gun: null, pitch: 0, play: null, fx: null });
      celebrate(r);
      G.audio?.play?.('win', { own: true });
      G.fx?.confetti?.(tmp.copy(p.p).setY(p.p.y + 3), 40);
    }
  } else {
    const r = RP.show.rigs.get(clip.hero);
    r.m.tick(raw, r.state);
    // an emote ends by itself, so ask again
    if (!r.state.play && !r.m.anim.emoting()) {
      celebrate(r);
    }
    if ((RP.show.dance += raw) > DANCE) {
      stop();
    }
  }
}

export function build() {
  RP.box = document.createElement('div');
  RP.box.id = 'rp-box';
  RP.box.hidden = true;
  RP.box.innerHTML =
    '<i class="rp-top"></i><i class="rp-low"></i><div class="rp-card"><small>Play of the match</small><b></b></div><button class="btn white rp-skip" data-snd="press">Skip</button>';
  document.body.append(RP.box);
  RP.E = { name: RP.box.querySelector('.rp-card b') };
  RP.box.querySelector('.rp-skip').addEventListener('click', stop);
}
