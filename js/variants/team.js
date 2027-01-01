// Team match, 4 against 4: every banana counts for the team, first team to 200.
// The host adds every banana to the team score, the kit tells everybody and late joiners.
import { V, clamp } from '../core.js';
import { pic } from '../locker.js';

const GOAL = 200, NEAR = 10, BEHIND = 40, CAUGHT = 25;
let X, G, hud = null, low = -1;

const total = t => X.score[t] | 0;
const mineTeam = () => { const me = G.self(), t = me ? X.team(me) : -1; return t < 0 ? 0 : t; };
const fromHost = from => from === G.me || G.net?.hostId == null || from === G.net.hostId;
function friendNear(k) {
  for (const p of G.players.values()) {
    if (p !== k && p.alive && !p.dummy && X.team(p) === X.team(k) && p.p.distanceTo(k.p) < NEAR) return true;
  }
  return false;
}
// one side is far behind: it gets a hand until it has nearly caught up
function comeback(dt) {
  const d = total(0) - total(1), was = low;
  if (low < 0 && Math.abs(d) >= BEHIND) low = d > 0 ? 1 : 0;
  else if (low >= 0 && (low ? d : -d) < CAUGHT) low = -1;
  if (low >= 0 && was < 0) X.say('Comeback time', low == mineTeam() ? 'Your splats pay more' : 'Their splats pay more');
  if (low < 0 || G.net?.opts.strk === false) return;
  // the banana meter creeps up for them. It still takes a hit to fill it
  for (const p of G.players.values()) if (p.alive && !p.dummy && G.mine(p) && !p.power && X.team(p) === low && p.meter < 98) p.meter = Math.min(98, p.meter + dt * 2);
}
let hooked = null;
function hook() {
  if (hooked === G) return;
  hooked = G;
  G.on('score', (d, from) => {
    if (G.variant !== mode || !X.host || !fromHost(from)) return;
    const p = G.players.get(d.id), t = p ? X.team(p) : -1;
    if (t >= 0 && Number.isFinite(d.n)) X.point(t, d.n);
  });
}

// ---------- on the screen ----------
function build(root) {
  // the bars stay put, banners come below them
  document.getElementById('banner')?.before(root);
  root.innerHTML = `<div class="tm-team">${[0, 1].map(n => `<div class="tm-side"><div class="tm-head"><b></b><span>${n ? 'Them' : 'Us'}</span></div><div class="tm-bar"><i></i></div><div class="tm-out"></div></div>`).join('')}</div>`;
  hud = [...root.querySelectorAll('.tm-side')].map(d => ({ d, num: d.querySelector('b'), bar: d.querySelector('.tm-bar i'), out: d.querySelector('.tm-out'), t: -1, n: -1, ids: [], faces: new Map() }));
  hud.root = root;
}
function face(s, p) {
  let f = s.faces.get(p.id);
  const look = `fit:${p.look.fit | 0}:${p.look.char | 0}`;
  if (!f || f.look !== look) {
    f = document.createElement('span');
    f.look = look;
    f.append(pic(look, 116, 1));
    s.faces.set(p.id, f);
  }
  return f;
}
function draw() {
  if (!hud) return;
  const us = mineTeam();
  for (let n = 0; n < 2; n++) {
    const s = hud[n], t = n ? 1 - us : us, v = Math.floor(total(t));
    if (s.t != t) { s.t = t; s.n = -1; s.d.style.setProperty('--team', X.TEAMC[t]); }
    if (s.n != v) {
      if (s.n >= 0 && v > s.n) { s.num.classList.remove('tm-pop'); requestAnimationFrame(() => s.num.classList.add('tm-pop')); }
      s.num.textContent = s.n = v;
      s.bar.style.transform = `scaleX(${clamp(v / GOAL, 0, 1)})`;
      s.d.classList.toggle('tm-close', v >= GOAL - 30);
    }
    // who is out just now
    let i = 0, same = true;
    for (const p of G.players.values()) if (!p.alive && !p.dummy && X.team(p) === t) { if (s.ids[i] !== p.id) { s.ids[i] = p.id; same = false; } i++; }
    if (same && i == s.ids.length) continue;
    s.ids.length = i;
    s.out.replaceChildren(...s.ids.slice(0, 4).map(id => face(s, G.players.get(id))));
  }
}

const mode = {
  plain: true,
  start(x) {
    X = x; G = x.G;
    hook();
    low = -1;
    X.say('Team match', 'First to ' + GOAL);
  },
  stop() {
    hud?.root.replaceChildren();
    hud = null;
    low = -1;
  },
  update(dt) {
    if (G.phase != 'play' || !dt) return;
    comeback(dt);
  },
  onDie(d) {
    const p = G.players.get(d.id), k = d.by != null && d.by !== d.id ? G.players.get(d.by) : null;
    if (!p || !k || p.dummy || !X.foe(k, p)) return;
    const with_ = friendNear(k), more = (with_ ? 1 : 0) + (X.team(k) === low ? 2 : 0);
    if (!more) return;
    if (k.id === G.me && Array.isArray(d.p)) G.fx?.pop?.((with_ ? 'Together +' : 'Comeback +') + more, V(d.p[0], d.p[1] + 1.8, d.p[2]), 24, X.TEAMC[X.team(k)]);
    if (X.host) X.add(k.id, more, d.p);
  },
  over(late) {
    const a = total(0), b = total(1);
    if (!late && a < GOAL && b < GOAL) return null;
    return { team: a == b ? -1 : a > b ? 0 : 1 };
  },
  hud: build,
  draw,
};
export default mode;
