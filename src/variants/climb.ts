// Gun climb: sixteen weapons, the same order for everybody. A splat hands you the next one, the last is the golden
// plunger: one hook splats. A swing in the back or a fall off the map costs one. The host keeps the steps, every page has them.
import * as THREE from 'three';
import { V, WEAPONS, PAL } from '../core.ts';
import { MORE } from '../guns/index.ts';
import { pic, setPic } from '../locker.ts';
import { crownMesh } from './tower.ts';
import { icon } from '../icons.ts';

// one list for each feel, and the order the feels come in, so the next one is always something else
const FEEL = {
  a: ['minigun', 'rifle', 'smg', 'smgs', 'duals', 'pistol', 'burst'],
  b: ['rpg', 'grenade', 'coconut', 'fireworks', 'chicken', 'pizza', 'disco', 'toaster', 'buzzsaw'],
  c: ['sniper', 'bow', 'crossbow', 'railgun', 'handcannon', 'laser'],
  d: ['shotgun', 'confetti', 'flame', 'boombox', 'slingshot', 'glove'],
  e: [
    'boomerang',
    'jam',
    'bees',
    'snowball',
    'yoyo',
    'lightning',
    'paintball',
    'sticky',
    'flush',
    'magnet',
    'bed',
    'tape',
    'hotwash',
    'tongue',
  ],
  f: [
    'claws',
    'pan',
    'bat',
    'fish',
    'hammer',
    'katana',
    'cleaver',
    'scythe',
    'stopsign',
    'guitar',
    'sledge',
    'glowstick',
    'knives',
    'chainsaw',
  ],
};
const PATTERN = 'abedfcbefadecfb',
  LAST = 'plunger',
  TOP = PATTERN.length + 1,
  HOOK = TOP - 1;
const AGAIN = 2.5,
  FAR = 5,
  DRY = 3,
  LEADS = 3,
  LATE = 20;
const CROWN = icon('crown', '');
const OOPS = {
  fall: ['Gravity took your gun', 'Butterfingers', 'The floor wins'],
  back: ['Bonked. Gun gone', 'Yoinked', 'Right in the behind'],
};

let X,
  G,
  order = [],
  el = null,
  shown = '',
  watching = false,
  king = '',
  kit = null;
const step = new Map(),
  sore = new Map(),
  dry = new Map(),
  here = new Set(),
  A = V();

const stepOf = (id) => step.get(id) || 0;
const gunAt = (n) => order[Math.min(n, order.length - 1)];
const gunName = (n) => WEAPONS[gunAt(n)]?.n || '';
const melee = (w) => w == 'glove' || !!MORE[w]?.melee;
const count = (n) => (Number.isInteger(n) ? Math.max(0, Math.min(TOP, n)) : 0);
const oneOf = (l) => l[(Math.random() * l.length) | 0];
const bestStep = (not?) => {
  let top = 0;
  for (const p of X.people()) {
    if (p.id != not) {
      top = Math.max(top, stepOf(p.id));
    }
  }
  return top;
};

function draft(seed) {
  const r = X.rng(seed),
    left: Record<string, string[]> = {};
  for (const k in FEEL) {
    left[k] = FEEL[k].filter((w) => G.weapons.defs?.[w]);
  }
  const out = [];
  for (const f of PATTERN) {
    const l = left[f].length ? left[f] : Object.values(left).find((q) => q.length);
    if (l) {
      out.push(l.splice((r() * l.length) | 0, 1)[0]);
    }
  }
  out.push(LAST);
  return out;
}
function leader() {
  let best = null,
    top = -1;
  for (const p of X.people()) {
    const n = stepOf(p.id);
    if (n > top || (n == top && p.id == G.me)) {
      top = n;
      best = p;
    }
  }
  return best;
}

// ---------- host ----------
function move(a, n, k, b?) {
  n = count(n);
  if (n != stepOf(a)) {
    X.send('cstep', { a, n, k, b });
  }
}
// a splat climbs. Far behind, or taking down the one in front, climbs two
function gain(id, victim, w) {
  const at = stepOf(id),
    v = stepOf(victim);
  dry.delete(id);
  // only the hook itself wins, not a rocket that was still flying
  if (at >= HOOK) {
    if (w == LAST || w == 'fall') {
      move(id, TOP, 'win');
    }
    return;
  }
  const down = v >= LEADS && v > bestStep(victim),
    far = bestStep(id) - at >= FAR;
  let why = far ? 'double' : 'splat';
  if (down) {
    why = 'leader';
  }
  move(id, Math.min(HOOK, at + (down || far ? 2 : 1)), why);
}
// splatted over and over and far behind: have one for free
function pity(id) {
  const n = (dry.get(id) || 0) + 1;
  dry.set(id, n);
  if (n < DRY || bestStep(id) - stepOf(id) < 3) {
    return;
  }
  dry.delete(id);
  move(id, stepOf(id) + 1, 'pity');
}
// who joins late starts just behind the middle of the field, not at the bottom
function catchUp(p) {
  if (here.has(p.id)) {
    return;
  }
  here.add(p.id);
  if (!X.host || G.time < LATE || stepOf(p.id)) {
    return;
  }
  const others = X.people()
    .filter((q) => q !== p)
    .map((q) => stepOf(q.id))
    .sort((a, b) => a - b);
  if (others.length) {
    move(p.id, others[others.length >> 1] - 1, 'late');
  }
}

// ---------- every page ----------
function bump(c) {
  if (!el) {
    return;
  }
  el.box.classList.remove('up', 'down');
  void el.box.offsetWidth;
  el.box.classList.add(c);
}
// the line under the new gun's name, by how the step up was earned
const WHY_UP: Record<string, string> = {
  leader: 'Leader down, two up',
  double: 'Catching up, two up',
  pity: 'A free one',
};
// how the leader is called on my screen
function nameOf(p) {
  if (!p) {
    return '';
  }
  return p.id == G.me ? 'You' : p.name;
}
function mineUp(p, n, k) {
  bump('up');
  X.sound('levelup');
  if (n < HOOK) {
    X.say(
      gunName(n),
      WHY_UP[k] || '',
    );
  }
  A.copy(p.p).y += 0.3;
  G.fx?.ring?.(A, 3, 0.35, PAL.yel, 1);
  A.y += 2.5;
  G.fx?.confetti?.(A, 14);
  G.fx?.punch?.(0.25);
}
function mineDown(k) {
  bump('down');
  G.ui?.toast?.(oneOf(OOPS[k] || OOPS.fall), PAL.pink);
  X.sound('boing');
  X.sound('lose');
  G.fx?.shake?.(0.35);
}
// the last gun is everybody's business
function hooked(p) {
  X.say('Golden plunger', p.id == G.me ? 'One hook wins' : 'Stop ' + p.name);
  G.audio?.play?.('siren', { own: 1 });
  A.copy(p.p).y += 1;
  G.fx?.ring?.(A, 9, 0.6, PAL.yel, 1);
}
function won(p) {
  X.say(p.id == G.me ? 'You win' : p.name + ' wins', 'Plunged');
  for (let i = 0; i < 5; i++) {
    A.set(p.p.x + Math.cos(i * 1.26) * 5, p.p.y + 2 + (i % 3) * 2, p.p.z + Math.sin(i * 1.26) * 5);
    G.fx?.explode?.(A, 3.5);
    G.fx?.confetti?.(A, 40);
  }
  G.fx?.shake?.(0.6);
  X.sound('crown');
}
function newLeader() {
  const p = leader();
  if (!p || stepOf(p.id) < LEADS || p.id == king || stepOf(p.id) <= bestStep(p.id)) {
    return;
  }
  king = p.id;
  // the crown and the row under the guns say who
  X.sound('crown');
}

// a crown over the one in front, a beam on whoever holds the plunger
function make() {
  if (kit) {
    return kit;
  }
  const geo = new THREE.CylinderGeometry(0.6, 0.6, 40, 12, 1, true).translate(0, 25, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: PAL.yel,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beams = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.shared = true;
    return m;
  });
  const crown = crownMesh();
  crown.scale.setScalar(0.55);
  return (kit = { beams, crown });
}
function marks() {
  let n = 0;
  for (const p of G.players.values()) {
    if (p.id == G.me || !p.alive || p.dummy || stepOf(p.id) != HOOK || n >= kit.beams.length) {
      continue;
    }
    const m = kit.beams[n++];
    m.visible = true;
    m.position.copy(p.p);
  }
  for (; n < kit.beams.length; n++) {
    kit.beams[n].visible = false;
  }
  const p = king && king != G.me && G.players.get(king);
  kit.crown.visible = !!p && p.alive;
  if (!kit.crown.visible) {
    return;
  }
  kit.crown.position.set(p.p.x, p.p.y + 4.3 * p.scale, p.p.z);
  kit.crown.rotation.y = G.time * 2;
}

export default {
  delay: 2,
  on: {
    cstep(d) {
      const p = G.players.get(d.a),
        was = stepOf(d.a),
        n = count(d.n);
      step.set(d.a, n);
      if (!p || n == was) {
        return;
      }
      const mine = p.id == G.me,
        up = n > was;
      A.copy(p.p).y += 3.6 * p.scale;
      // a fresh gun comes with a full clip and full health
      if (G.mine(p)) {
        delete p.ammo[gunAt(n)];
        if (up && p.alive) {
          p.hp = p.maxHp;
        }
      }
      if (d.k == 'late') {
        return;
      }
      if (mine) {
        if (up) {
      mineUp(p, n, d.k);
    } else {
      mineDown(d.k);
    }
      } else {
        const oops = d.k == 'back' ? 'Bonk' : 'Oops';
    G.fx?.pop?.(up ? 'Up' : oops, A, up ? 24 : 32, up ? PAL.cyan : PAL.pink, !up);
        if (up) {
          G.fx?.ring?.(A, 1.4, 0.35, PAL.cyan, 1);
        } else {
          X.sound('boing', p);
        }
      }
      if (d.k == 'back' && d.b == G.me) {
        G.ui?.toast?.('You bonked ' + p.name, PAL.yel);
      }
      if (n == HOOK && up) {
        hooked(p);
      }
      if (n == TOP) {
        won(p);
      }
      newLeader();
    },
  },

  start(x) {
    X = x;
    G = x.G;
    step.clear();
    sore.clear();
    dry.clear();
    here.clear();
    shown = '';
    king = '';
    order = draft(X.seed);
    for (const w of order) {
      G.assets?.want?.(w);
    }
    const K = make();
    for (const m of [...K.beams, K.crown]) {
      m.visible = false;
      X.layer.add(m);
    }
    // no rides: a splat from one would climb nothing
    G.vehicles?.clear?.(1e9);
    X.say('Gun climb', 'Splat to swap guns, plunger wins');
    if (watching) {
      return;
    }
    watching = true;
    // a match that turns into a room gives me another id
    G.on('renamed', (d) => {
      if (king == d.from) {
        king = d.to;
      }
      if (here.delete(d.from)) {
        here.add(d.to);
      }
      if (step.has(d.from)) {
        step.set(d.to, step.get(d.from));
        step.delete(d.from);
      }
    });
  },
  stop() {
    step.clear();
    sore.clear();
    dry.clear();
    here.clear();
    el = null;
    shown = '';
    king = '';
  },

  update() {
    G.vehicles?.clear?.(1e9);
    // every page notes who was there from the start, so whoever takes over as host knows too
    for (const p of G.players.values()) {
      if (!p.dummy) {
        catchUp(p);
      }
    }
    if (!X.host) {
      return;
    }
    for (const p of G.players.values()) {
      if (p.dummy) {
        continue;
      }
      // the score is the step, whatever else tried to add to it
      const off = stepOf(p.id) - (p.score || 0);
      if (off) {
        X.add(p.id, off, p.p, 'step');
      }
    }
  },
  weapon: (p) => gunAt(stepOf(p.id)),

  onDie(d) {
    if (!X.host) {
      return;
    }
    if (d.by && d.by != d.id && G.players.has(d.by)) {
      gain(d.by, d.id, d.w);
    }
    if (d.w == 'fall') {
      move(d.id, stepOf(d.id) - 1, 'fall');
    } else {
      pity(d.id);
    }
  },
  onHurt(d) {
    if (!d.by || d.by == d.id) {
      return;
    }
    const p = G.players.get(d.id),
      q = G.players.get(d.by);
    if (!p || !q) {
      return;
    }
    // the golden plunger: one hook is enough. Whoever owns the one it hit finishes it
    if (d.w == LAST) {
      if (d.hp > 0 && stepOf(q.id) == HOOK && G.mine(p)) {
        G.rules.hit(p, 400, { by: q, w: LAST });
      }
      return;
    }
    if (!X.host || !melee(d.w) || G.time - (sore.get(p.id) ?? -99) < AGAIN) {
      return;
    }
    const x = q.p.x - p.p.x,
      z = q.p.z - p.p.z,
      l = Math.hypot(x, z);
    if (l < 0.1 || (x * -Math.sin(p.yaw) + z * -Math.cos(p.yaw)) / l > -0.35) {
      return;
    }
    sore.set(p.id, G.time);
    move(p.id, stepOf(p.id) - 1, 'back', q.id);
  },

  over(late) {
    for (const [id, n] of step) {
      if (n >= TOP && G.players.has(id)) {
        return { win: [id] };
      }
    }
    if (!late) {
      return null;
    }
    const top = bestStep();
    return {
      win: X.people()
        .filter((p) => stepOf(p.id) == top)
        .map((p) => p.id),
    };
  },

  // the one with the plunger is hunted by all. With something to swing they have to get there first
  bot(p) {
    let best = null,
      top = -1e9;
    for (const q of G.players.values()) {
      if (q === p || !q.alive || q.dummy) {
        continue;
      }
      const s = stepOf(q.id);
      if (s < HOOK && !melee(p.w)) {
        continue;
      }
      const worth = (s == HOOK ? 100 : s * 1.5) - p.p.distanceTo(q.p);
      if (worth > top) {
        top = worth;
        best = q;
      }
    }
    return best && { go: best.p, at: best, run: p.p.distanceTo(best.p) > 5 };
  },

  hud(root) {
    root.innerHTML = `<div class="mo-cl"><div class="mo-cl-guns">${'<span></span>'.repeat(5)}</div><div class="mo-cl-next"></div>
<div class="mo-cl-track" style="--bit:${100 / TOP}%"><i></i><b>${CROWN}</b></div>
<div class="mo-cl-row"><b class="mo-cl-me"></b><span class="mo-cl-lead">${CROWN}<span></span><b></b></span></div></div>`;
    const q = (s) => root.querySelector(s);
    el = {
      box: q('.mo-cl'),
      slots: [...q('.mo-cl-guns').children],
      next: q('.mo-cl-next'),
      fill: q('.mo-cl-track i'),
      mark: q('.mo-cl-track b'),
      me: q('.mo-cl-me'),
      name: q('.mo-cl-lead span'),
      lead: q('.mo-cl-lead b'),
    };
    shown = '';
  },
  draw() {
    if (!order.length) {
      return;
    }
    marks();
    if (!el) {
      return;
    }
    const mine = stepOf(G.me),
      top = leader(),
      best = top ? stepOf(top.id) : 0;
    const name = nameOf(top),
      sig = mine + ' ' + best + ' ' + name;
    if (sig == shown) {
      return;
    }
    shown = sig;
    const now = Math.min(mine, HOOK);
    // the one before, mine, two to come, and the hook at the end
    [now - 1, now, now + 1, now + 2, HOOK].forEach((n, i) => {
      const s = el.slots[i],
        off = n < 0 || (i != 1 && (n > HOOK || (i != 4 && n >= HOOK))) || (i == 4 && now == HOOK);
      s.hidden = off;
      s.className = ['was', 'now', 'next', 'next', 'last'][i];
      if (off) {
        return;
      }
      const key = `gun:${order[n]}:0`;
      if (!s.firstChild) {
        s.append(pic(key, 116, true));
      } else {
        setPic(s.firstChild, key, true);
      }
      s.dataset.tip = WEAPONS[order[n]].n;
    });
    el.next.textContent = now == HOOK ? 'One hook wins' : '';
    el.next.hidden = now != HOOK;
    el.fill.style.width = (mine / TOP) * 100 + '%';
    el.mark.style.left = (best / TOP) * 100 + '%';
    el.me.textContent = Math.min(mine + 1, TOP) + '/' + TOP;
    el.name.textContent = name;
    el.lead.textContent = Math.min(best + 1, TOP);
  },

  snapshot: () => ({ s: Object.fromEntries(step) }),
  restore(s) {
    if (!s?.s || typeof s.s !== 'object') {
      return;
    }
    step.clear();
    for (const [id, n] of Object.entries(s.s).slice(0, 16)) {
      step.set(id, count(n));
    }
    const p = leader();
    king = p && stepOf(p.id) >= LEADS ? p.id : '';
  },
};
