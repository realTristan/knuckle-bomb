// Horror HUD: the use key. Shows what controls.ts prompt() says it would do now, "Hold" for a job with its bar and
// beat, or why nothing can be done.
// Careful: the prompt and prompt() must agree, or a child presses a key that does nothing.
import { HUD, hide, keyOf } from './shared.ts';
import { NAMES, JOB, done } from '../jobs.ts';
import { cap } from '../../ui.ts';
import { ring } from '../../ui/hold.ts';
import { clamp } from '../../core.ts';

// what the use key does here, and a job that is being done
// the word on the use key. j: the job it stands at, if any. holding: the key is held on that job right now
function askWord(D, q, j, t, holding) {
  const B = HUD.G.horror.beat;
  if (!j) {
    return hideWord(D, q, t);
  }
  if (t - B.ok < 0.6) {
    return 'Nice';
  }
  if (t - B.bad < 0.9) {
    return 'Missed';
  }
  return holding ? NAMES[j.k] : `Fix ${NAMES[j.k]}`;
}
// the same without a job: search a hiding place, get into one or out of it again
function hideWord(D, q, t) {
  if (q.k == 'leave') {
    const stay = Math.max(0, Math.ceil((D.since[HUD.G.me] || 0) + HUD.G.horror.STAY - t));
    return stay < 10 ? `Get out ${stay}` : 'Get out';
  }
  if (q.k == 'hide') {
    const rest = Math.ceil((D.used[HUD.G.me + 'hide'] || 0) - t);
    return rest > 0 ? `Hide in ${rest}` : 'Hide';
  }
  return 'Search';
}

const lastBeat = (B, t) => {
  if (t - B.ok < 0.6) {
    return 'good';
  }
  return t - B.bad < 0.9 ? 'bad' : '';
};

// Every frame: the use key and the beat bar.
export function ask(D, r, t, play) {
  const q = play && D.phase == 'hunt' ? HUD.G.horror.prompt() : null;
  const no = !q && play && D.phase == 'hunt' && r == 'runner' ? blocked(D) : '';
  hide(HUD.E.use, !q && !no);
  if (!q || q.k != 'work') {
    ring('horror', null);
  }
  if (no) {
    // nothing to press here, and why
    if (HUD.useSig != no) {
      HUD.useSig = no;
      HUD.E.ask.innerHTML = `<b>${no}</b>`;
    }
    hide(HUD.E.beat, true);
    HUD.E.use.classList.remove('h2-good', 'h2-bad');
  }
  if (!q) {
    return;
  }
  const j = q.k == 'work' ? D.jobs[q.i] : null,
    touch = HUD.G.input?.touch,
    B = HUD.G.horror.beat;
  const holding = !!j && B.i === q.i && t - B.t < 0.2;
  // how the last beat went is said for a moment
  const word = askWord(D, q, j, t, holding);
  const how = j && !holding ? 'Hold ' : '',
    pad = !!HUD.G.input?.pad;
  const s = how + word + touch + pad;
  if (s != HUD.useSig) {
    HUD.useSig = s;
    HUD.E.ask.innerHTML = `${how}${touch ? '' : cap(keyOf('use') || 'E')}<b>${word}</b>`;
    HUD.E.hit.innerHTML = touch ? 'Tap here' : cap(pad ? 'RT' : keyOf('jump') || 'Space');
  }
  const beating = holding && B.at >= 0;
  // until I have hit two, the bar stands there from the start: its key, and the needle on the spot to hit
  hide(HUD.E.beat, !beating && !(j && HUD.beats < 2));
  HUD.E.beat.classList.toggle('h2-wait', !beating);
  if (B.ok != HUD.lastOk) {
    HUD.lastOk = B.ok;
    if (B.ok > 0) {
      HUD.beats++;
    }
  }
  hide(HUD.E.hit, HUD.beats >= 2);
  HUD.E.use.classList.toggle('h2-good', !!j && t - B.ok < 0.6);
  HUD.E.use.classList.toggle('h2-bad', !!j && t - B.bad < 0.9);
  // the job's progress is the ring at the crosshair
  ring('horror', holding ? { f: j.at / JOB, state: lastBeat(B, t) } : null);
  if (!beating) {
    HUD.E.zone.style.left = '52%';
    HUD.E.zone.style.width = `${HUD.G.horror.ZONE * 100}%`;
    HUD.E.needle.style.left = `${52 + HUD.G.horror.ZONE * 50}%`;
    HUD.E.beat.classList.remove('h2-now');
    return;
  }
  HUD.E.zone.style.left = `${(B.zone * 100).toFixed(1)}%`;
  HUD.E.zone.style.width = `${HUD.G.horror.ZONE * 100}%`;
  const k = (t - B.at) / HUD.G.horror.BEAT;
  HUD.E.needle.style.left = `${(clamp(k, 0, 1) * 100).toFixed(1)}%`;
  // now: the whole beat lights up
  HUD.E.beat.classList.toggle('h2-now', k >= B.zone && k <= B.zone + HUD.G.horror.ZONE);
}
// why there is nothing to do right here: the shut way out, or somebody else in the hiding place
function blocked(D) {
  const me = HUD.G.self();
  if (!me?.alive || D.in[HUD.G.me] != null) {
    return '';
  }
  const by = (p, far) => Math.hypot(p.x - me.p.x, p.z - me.p.z) < far && Math.abs(p.y - me.p.y) < 2.5;
  if (D.exit && !D.open && by(D.exit.p, 3)) {
    return `Way out: fix ${Math.max(1, D.need - done(D))} more`;
  }
  return Object.values(D.in as Record<string, number>).some((i) => D.hides[i] && by(D.hides[i].p, D.hides[i].r + 0.3))
    ? 'Somebody is in there'
    : '';
}
