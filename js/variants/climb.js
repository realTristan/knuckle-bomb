// Gun climb: twenty weapons, the same order for everybody. A splat hands you the next one, the last is the hook.
// A swing in the back or a fall off the map costs one. The host keeps the steps, every page has them.
import { WEAPONS, PAL } from '../core.js';
import { MORE } from '../guns/index.js';
import { pic, setPic } from '../locker.js';

// one list for each feel, and the order the feels come in, so the next one is always something else
const FEEL = {
  a: ['minigun', 'rifle', 'smg', 'smgs', 'duals', 'pistol', 'burst'],
  b: ['rpg', 'grenade', 'coconut', 'fireworks', 'chicken', 'pizza', 'disco', 'toaster', 'buzzsaw'],
  c: ['sniper', 'bow', 'crossbow', 'railgun', 'handcannon', 'laser'],
  d: ['shotgun', 'confetti', 'flame', 'boombox', 'slingshot', 'glove'],
  e: ['boomerang', 'jam', 'bees', 'snowball', 'yoyo', 'lightning', 'paintball', 'sticky', 'flush', 'magnet', 'bed', 'tape', 'hotwash', 'tongue'],
  f: ['pan', 'bat', 'fish', 'hammer', 'katana', 'cleaver', 'scythe', 'stopsign', 'guitar', 'sledge', 'glowstick', 'knives', 'chainsaw'],
};
const PATTERN = 'abedfcbefadecfbeacf', LAST = 'plunger', TOP = 20, AGAIN = 2.5;
const CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19L2 6l6 4.5L12 3l4 7.5L22 6l-1 13z" fill="#ffcb1f" stroke="#1c1230" stroke-width="2" stroke-linejoin="round"/></svg>';

let X, G, order = [], el = null, shown = '', watching = false;
const step = new Map(), sore = new Map();

const stepOf = id => step.get(id) || 0;
const gunAt = n => order[Math.min(n, order.length - 1)];
const melee = w => w == 'glove' || !!MORE[w]?.melee;
const count = n => (Number.isInteger(n) ? Math.max(0, Math.min(TOP, n)) : 0);

function draft(seed) {
  const r = X.rng(seed), left = {};
  for (const k in FEEL) left[k] = FEEL[k].filter(w => G.weapons.defs?.[w]);
  const out = [];
  for (const f of PATTERN) {
    const l = left[f].length ? left[f] : Object.values(left).find(q => q.length);
    if (l) out.push(l.splice(r() * l.length | 0, 1)[0]);
  }
  out.push(LAST);
  return out;
}
function leader() {
  let best = null, top = -1;
  for (const p of X.people()) {
    const n = stepOf(p.id);
    if (n > top || n == top && p.id == G.me) { top = n; best = p; }
  }
  return best;
}
// host
function move(id, n, k) {
  n = count(n);
  if (n != stepOf(id)) X.send('cstep', { a: id, n, k });
}
function bump(c) {
  if (!el) return;
  el.box.classList.remove('up', 'down');
  void el.box.offsetWidth;
  el.box.classList.add(c);
}

export default {
  delay: 2,
  on: {
    cstep(d) {
      const p = G.players.get(d.a), was = stepOf(d.a), n = count(d.n);
      step.set(d.a, n);
      if (!p || n == was) return;
      const mine = p.id == G.me, up = n > was, over = p.p.clone();
      over.y += 3.6 * p.scale;
      if (G.mine(p)) delete p.ammo[gunAt(n)];
      if (mine) {
        bump(up ? 'up' : 'down');
        X.sound(up ? 'levelup' : 'lose');
        if (!up) { G.fx?.shake?.(.35); X.say('Down one'); }
      } else {
        G.fx?.pop?.(up ? 'Up' : 'Down', over, up ? 24 : 30, up ? PAL.cyan : PAL.pink, !up);
        if (!up && d.k == 'back') X.sound('boing', p);
      }
      if (up) G.fx?.ring?.(over, 1.4, .35, mine ? PAL.yel : PAL.cyan, 1);
      if (n == TOP - 1 && up) {
        X.say('Final hook', mine ? 'You' : p.name);
        G.audio?.play?.('siren', { own: 1 });
      }
      if (n == TOP) {
        G.fx?.confetti?.(over, 90);
        X.sound('crown');
      }
    },
  },

  start(x) {
    X = x; G = x.G;
    step.clear(); sore.clear(); shown = '';
    order = draft(X.seed);
    for (const w of order) G.assets?.want?.(w);
    if (watching) return;
    watching = true;
    // a match that turns into a room gives me another id
    G.on('renamed', d => { if (step.has(d.from)) { step.set(d.to, step.get(d.from)); step.delete(d.from); } });
  },
  stop() { step.clear(); sore.clear(); el = null; shown = ''; },

  update() {
    if (!X.host) return;
    // the score is the step, whatever else tried to add to it
    for (const p of G.players.values()) {
      if (p.dummy) continue;
      const off = stepOf(p.id) - (p.score || 0);
      if (off) X.add(p.id, off, p.p, 'step');
    }
  },
  weapon: p => gunAt(stepOf(p.id)),

  onDie(d) {
    if (!X.host) return;
    if (d.w == 'fall') move(d.id, stepOf(d.id) - 1, 'fall');
    if (d.by && d.by != d.id && G.players.has(d.by)) move(d.by, stepOf(d.by) + 1, 'splat');
  },
  onHurt(d) {
    if (!X.host || !d.by || d.by == d.id || !melee(d.w)) return;
    const p = G.players.get(d.id), q = G.players.get(d.by);
    if (!p || !q || G.time - (sore.get(p.id) ?? -99) < AGAIN) return;
    const x = q.p.x - p.p.x, z = q.p.z - p.p.z, l = Math.hypot(x, z);
    if (l < .1 || (x * -Math.sin(p.yaw) + z * -Math.cos(p.yaw)) / l > -.35) return;
    sore.set(p.id, G.time);
    move(p.id, stepOf(p.id) - 1, 'back');
  },

  over(late) {
    for (const [id, n] of step) if (n >= TOP && G.players.has(id)) return { win: [id] };
    if (!late) return null;
    const l = X.people();
    const top = Math.max(0, ...l.map(p => stepOf(p.id)));
    return { win: l.filter(p => stepOf(p.id) == top).map(p => p.id) };
  },

  // with something to swing they have to get there first, and the one who is ahead is worth the walk
  bot(p) {
    if (!melee(p.w)) return null;
    let best = null, top = -1e9;
    for (const q of G.players.values()) {
      if (q === p || !q.alive || q.dummy) continue;
      const s = stepOf(q.id) * 1.5 - p.p.distanceTo(q.p);
      if (s > top) { top = s; best = q; }
    }
    return best && { go: best.p, at: best, run: p.p.distanceTo(best.p) > 5 };
  },

  hud(root) {
    root.innerHTML = `<div class="mo-cl"><div class="mo-cl-guns">${'<span></span>'.repeat(5)}</div>
<div class="mo-cl-track"><i></i><b>${CROWN}</b></div>
<div class="mo-cl-row"><b class="mo-cl-me"></b><span class="mo-cl-lead">${CROWN}<span></span><b></b></span></div></div>`;
    const q = s => root.querySelector(s);
    el = { box: q('.mo-cl'), slots: [...q('.mo-cl-guns').children], fill: q('.mo-cl-track i'), mark: q('.mo-cl-track b'), me: q('.mo-cl-me'), name: q('.mo-cl-lead span'), lead: q('.mo-cl-lead b') };
    shown = '';
  },
  draw() {
    if (!el || !order.length) return;
    const mine = stepOf(G.me), top = leader(), best = top ? stepOf(top.id) : 0;
    const name = !top ? '' : top.id == G.me ? 'You' : top.name, sig = mine + ' ' + best + ' ' + name;
    if (sig == shown) return;
    shown = sig;
    const now = Math.min(mine, TOP - 1), end = TOP - 1;
    // the one before, mine, two to come, and the hook at the end
    [now - 1, now, now + 1, now + 2, end].forEach((n, i) => {
      const s = el.slots[i], off = n < 0 || i != 1 && (n > end || i != 4 && n >= end) || i == 4 && now == end;
      s.hidden = off;
      s.className = ['was', 'now', 'next', 'next', 'last'][i];
      if (off) return;
      const key = `gun:${order[n]}:0`;
      if (!s.firstChild) s.append(pic(key, 116, true)); else setPic(s.firstChild, key, true);
      s.title = WEAPONS[order[n]].n;
    });
    el.fill.style.width = mine / TOP * 100 + '%';
    el.mark.style.left = best / TOP * 100 + '%';
    el.me.textContent = Math.min(mine + 1, TOP) + ' of ' + TOP;
    el.name.textContent = name;
    el.lead.textContent = Math.min(best + 1, TOP);
  },

  snapshot: () => ({ s: Object.fromEntries(step) }),
  restore(s) {
    if (!s?.s || typeof s.s != 'object') return;
    step.clear();
    for (const [id, n] of Object.entries(s.s).slice(0, 16)) step.set(id, count(n));
  },
};
