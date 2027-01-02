// The fuel pump: hold use, and now and then hit a beat with jump or fire (a tap on touch). Every half second of holding
// counts at the host, a miss spills some and calls zombies. control() is asked by player.ts before it reads the keys, so
// that the beat keys do not jump or shoot there.
import { rr, clamp } from '../../core.ts';
import { cap } from '../../ui.ts';
import { ring } from '../../ui/hold.ts';
import { BEAT, G, PULSE, ZONE, api, gone, job, sound, st } from './state.ts';
import { tellHost } from './host.ts';
import { atPump } from './use.ts';
import { html, put, show } from './row.ts';

export let box = null;
// ---------- the pump: held down, and now and then a beat to hit, as the jobs in Horror are ----------
function missed(me) {
  job.bad = G.time;
  job.at = -1;
  job.next = G.time + rr(1.6, 3);
  G.audio?.ui?.('error');
  tellHost(me, 4);
}
// at the pump the keys of the beat are not for jumping and shooting (player.js asks before it reads them)
export function control(p, I) {
  if (!I?.use || !st.S || !api.standing(p) || gone(p.id) || !atPump(p)) {
    return;
  }
  if (I.jumpHit || I.fireHit) {
    job.tap = true;
  }
  I.jump = I.jumpHit = I.jet = I.fire = I.fireHit = I.slide = I.slideHit = I.flingHit = false;
  I.fwd = I.strafe = 0;
}
/** Every frame for the own player: holding, pulses and the beat. */
export function work(me, I, here) {
  const t = G.time,
    on = here && !!I?.use;
  if (!on) {
    // letting go while the beat runs is a miss
    if (job.at >= 0 && here) {
      missed(me);
    }
    job.at = -1;
  } else {
    if (t - job.t > 0.3 || t < job.t) {
      job.next = t + rr(1.4, 2.4);
      job.at = -1;
      job.pulse = t + PULSE;
    }
    job.t = t;
    I.useHit = false;
    const strike = job.tap;
    job.tap = false;
    if (t >= job.pulse) {
      job.pulse = t + PULSE;
      tellHost(me, 3);
    }
    if (job.at < 0 && t >= job.next) {
      job.at = t;
      job.zone = rr(0.45, 0.7);
      G.audio?.ui?.('press');
    }
    if (job.at >= 0) {
      const k = (t - job.at) / BEAT;
      if (strike || k > 1) {
        if (strike && k >= job.zone - 0.03 && k <= job.zone + ZONE + 0.03) {
          job.ok = t;
          sound('zombie_note', { own: true, pitch: 1.4 });
          job.at = -1;
          job.next = t + rr(1.6, 3);
        } else {
          missed(me);
        }
      }
    }
  }
  drawJob(I, here, on);
}
// how the last beat went, for the colour of the ring
const how = (t) => {
  if (t - job.ok < 0.6) {
    return 'good';
  }
  return t - job.bad < 0.9 ? 'bad' : '';
};
// the word over the beat
function pumpWord(t, on) {
  if (t - job.ok < 0.6) {
    return 'Nice';
  }
  if (t - job.bad < 0.9) {
    return 'Spilt';
  }
  return on ? 'Pumping fuel' : 'Pump: hold to fill the fuel';
}
function drawJob(I, here, on) {
  if (!box) {
    const hud = document.querySelector('#hud');
    if (!hud || !here) {
      return;
    }
    box = document.createElement('div');
    box.className = 'h2-use ze-job';
    box.innerHTML =
      '<div class="h2-ask"><span></span><b></b></div><div class="h2-beat"><i></i><b></b><span></span></div>';
    hud.append(box);
  }
  show(box, here);
  ring('pump', here ? { f: st.S.q[1].w, state: how(G.time) } : null);
  if (!here) {
    return;
  }
  const touch = !!I?.touch,
    [ask, beat] = box.children,
    [key, word] = ask.children,
    t = G.time;
  put(word, pumpWord(t, on));
  show(key, !touch && !on);
  html(key, cap(I?.keyOf?.('use') || 'E'));
  html(beat.children[2], touch ? 'Tap here' : cap(I?.pad ? 'RT' : I?.keyOf?.('jump') || 'Space'));
  box.classList.toggle('h2-good', t - job.ok < 0.6);
  box.classList.toggle('h2-bad', t - job.bad < 0.9);
  const beating = on && job.at >= 0;
  show(beat, beating);
  if (!beating) {
    return;
  }
  const k = (t - job.at) / BEAT;
  beat.children[0].style.left = `${(job.zone * 100).toFixed(1)}%`;
  beat.children[0].style.width = `${ZONE * 100}%`;
  beat.children[1].style.left = `${(clamp(k, 0, 1) * 100).toFixed(1)}%`;
  beat.classList.toggle('h2-now', k >= job.zone && k <= job.zone + ZONE);
}
// a finger on the beat, while another one holds use
export function onTap(e) {
  const b = box && !box.hidden && box.children[2];
  if (!b || b.hidden || !G.input?.touch) {
    return;
  }
  const r = b.getBoundingClientRect();
  if (e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 40) {
    job.tap = true;
  }
}
