// Horror HUD: arrows and icons over things far away or behind me: jobs, the way out, and for a ghost the monster.
import { EXIT, JOBI, HUD, hide, GHOST, V3, MARKS, keyOf } from './shared.ts';
import { cap } from '../../ui.ts';

const write = (e, v) => {
  if (e._h !== v) {
    e._h = v;
    e.innerHTML = v;
  }
};
// where to go: for who runs the jobs and then the way out, for a ghost the monster to boo. A small sign at each place, and
// the nearest one also stays at the edge of the screen, pointing there, with how far it is
// what a runner is shown arrows to: the way out once it is open, before that the jobs still to do
function goals(D) {
  if (D.open && D.exit) {
    return [[D.exit.p, 'out', EXIT]];
  }
  return D.jobs.filter((j) => !j.done).map((j) => [j.p, j.k, JOBI[j.k]]);
}

// Every frame: the arrows.
export function marks(D, r, play) {
  const me = HUD.G.self(),
    m = HUD.G.players.get(D.monster);
  const booer = r == 'ghost' && !(HUD.G.me in D.out) && !!m?.alive;
  const on = !!me && play && D.phase == 'hunt' && ((r == 'runner' && D.in[HUD.G.me] == null) || booer);
  hide(HUD.E.marks, !on);
  if (!on) {
    return;
  }
  const far = (p) => Math.hypot(p.x - me.p.x, p.y - me.p.y, p.z - me.p.z);
  const l = booer ? [[m.p, 'boo', GHOST]] : goals(D);
  l.sort((a, b) => far(a[0]) - far(b[0]));
  const side = 32,
    top = Math.min(150, HUD.G.H * 0.36),
    low = Math.min(170, HUD.G.H * 0.36);
  let n = 0;
  l.forEach(([p, kind, pic], i) => {
    V3.set(p.x, p.y + 3.4, p.z).applyMatrix4(HUD.G.cam.matrixWorldInverse);
    const back = V3.z > 0;
    V3.applyMatrix4(HUD.G.cam.projectionMatrix);
    const dx = back ? -V3.x : V3.x,
      dy = back ? -V3.y : V3.y;
    let x = ((dx + 1) / 2) * HUD.G.W,
      y = ((1 - dy) / 2) * HUD.G.H;
    const off = back || x < side || x > HUD.G.W - side || y < top || y > HUD.G.H - low;
    const e = off && i ? null : HUD.E.marks.children[n];
    if (!e) {
      return;
    }
    n++;
    let turn = '';
    if (off) {
      const vx = dx * HUD.G.W,
        vy = back && Math.abs(vx) < 1 ? HUD.G.H : -dy * HUD.G.H;
      const k =
        1 / (Math.max(Math.abs(vx) / (HUD.G.W / 2 - side), Math.abs(vy) / (HUD.G.H / 2 - Math.max(top, low))) || 1);
      x = HUD.G.W / 2 + vx * k;
      y = HUD.G.H / 2 + vy * k;
      turn = `rotate(${Math.atan2(vy, vx).toFixed(2)}rad)`;
    }
    if (e._k !== kind) {
      e._k = kind;
      e.innerHTML = pic + '<b></b><u></u>';
      e.className = kind == 'out' ? 'h2-out' : '';
    }
    e.hidden = false;
    e.style.transform = `translate(${x | 0}px,${y | 0}px)`;
    const d = far(p);
    // near my first jobs the sign itself says which key to hold
    const key = !i && d < 9 && !off && r == 'runner' && !D.open && HUD.beats < 2 && !HUD.G.input?.touch;
    const label = !i && d > 6 ? `${Math.round(d)} m` : '';
    write(e.querySelector('b'), key ? cap(keyOf('use') || 'E') : label);
    const u = e.querySelector('u');
    hide(u, !turn);
    if (turn) {
      u.style.transform = turn;
    }
    // the nearest mark stands out, one I stand next to is gone
    const shown = i ? 0.7 : 0.95;
    e.style.opacity = d < 3 ? 0 : shown;
  });
  for (; n < MARKS; n++) {
    HUD.E.marks.children[n].hidden = true;
  }
}
