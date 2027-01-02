// The results screen: the top three big on a stage with the map they played behind them, one headline, the ranking on the left,
// what you got on the right. It comes in beats, and any key skips to the end.
import * as THREE from 'three';
import { V, clamp } from './core.ts';
import { showMonke, BANANA } from './locker.ts';
import * as rewards from './rewards.ts';
import * as career from './career.ts';
import * as trophyui from './trophyui.ts';
import * as stats from './stats.ts';
import * as mastery from './mastery.ts';
import * as fights from './fights.ts';
import * as goalsui from './goalsui.ts';
import { calm } from './comfort.ts';
import { danceKey } from './extras/list.ts';
import { icon } from './icons.ts';

// the screen itself, js/ui.js puts it into the menu
export const HTML = `
<section class="screen results" data-s="results" hidden>
  <div class="rs-tags" aria-hidden="true"></div>
  <div class="rs-head"><h1 class="wintitle"></h1></div>
  <div class="rs-l"><div class="rlist rs-card"><h3 class="lbn">Leaderboard</h3><ol class="ranks"></ol><div class="blk" role="status" hidden></div></div></div>
  <div class="rs-r"><div class="earn rs-card"><div class="mine"></div><div class="rankbox" hidden></div><div class="news"></div></div></div>
  <div class="rfoot"><p class="nextin"></p><div class="row"><button class="btn white" data-act="leave" data-snd="back">Menu</button><button class="btn yel big" data-act="again" data-snd="start">Again</button></div></div>
</section>`;

// when each part comes, in seconds: the monkes land, the headline, the cards and the counting, the stamp
const HEAD = 1,
  CARDS = 1.5,
  STAMP = 2.8,
  DONE = 3.2;
const TAN = Math.tan((17 * Math.PI) / 180);
// one frame for every kind of a game: metres across and up, and what the camera looks at over the floor of the stage
const ACROSS = 6.8,
  HIGH = 6.1,
  MID = 1.9;
// place on the stage by how many stand there: [x, z, height of the step, colour], the winner first
const GOLD = '#ffcb1f',
  PINK = '#ee2f78',
  BLUE = '#2f6df6',
  TEAL = '#2fbf9f';
const SPOTS = {
  1: [[0, 0.6, 0.8, GOLD]],
  2: [
    [-1.5, 0.7, 0.8, GOLD],
    [1.5, 0, 0.55, BLUE],
  ],
  3: [
    [0, 0.9, 0.85, GOLD],
    [-2.3, -0.1, 0.65, PINK],
    [2.3, -0.3, 0.55, BLUE],
  ],
  4: [
    [-0.85, 0.7, 0.85, GOLD],
    [0.85, 0.5, 0.65, PINK],
    [-2.5, -0.4, 0.55, BLUE],
    [2.5, -0.6, 0.55, TEAL],
  ],
};
// everybody celebrates in their own way, unless they brought a dance
const CHEER = [
  { play: 'victory' },
  { play: 'dance', dance: 'floss' },
  { play: 'dance', dance: 'twist' },
  { play: 'dance', dance: 'disco' },
];
const SAD = { play: 'sad' };

const $ = (s, r = document) => r.querySelector(s);
const el = (t, c?, txt?) => {
  const e = document.createElement(t);
  if (c) {
    e.className = c;
  }
  if (txt != null) {
    e.textContent = txt;
  }
  return e;
};
const num = (n) => Math.round(n || 0).toLocaleString('en-US');
const nth = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
let G,
  root,
  ui,
  stage = null,
  rows = [],
  held = null,
  seen = null,
  total = 0;

// ---------- who came where ----------
function ranksNow() {
  if (G.mode == 'duel' && !G.cup?.on) {
    return duelRanks();
  }
  if (G.mode == 'zombie') {
    return zombieRanks();
  }
  const r = G.rules?.results,
    l =
      (Array.isArray(r) ? r : r?.ranks) ||
      G.rules?.ranks?.() ||
      [...G.players.values()].sort((a, b) => b.score - a.score);
  return l.map((x) => {
    const p = typeof x === 'object' ? x : { id: x },
      live = G.players.get(p.id);
    return {
      id: p.id,
      name: p.name || live?.name || 'Monke',
      score: p.score ?? p.n ?? live?.score ?? 0,
      splats: p.splats ?? live?.splats ?? 0,
      deaths: p.deaths ?? live?.deaths ?? 0,
      look: p.look || live?.look || { char: 0, fit: 0, skin: 0 },
    };
  });
}
// in Zombies everybody is on one side, so the splats alone give the order
function zombieRanks() {
  const n = G.zombies?.s?.splats || {};
  return [...G.players.values()]
    .filter((p) => !p.dummy)
    .map((p) => ({ id: p.id, name: p.name, look: p.look, score: n[p.id] | 0, deaths: p.deaths | 0 }))
    .sort((a, b) => b.score - a.score);
}
// the two of a 1v1: rounds first, then damage
function duelRanks() {
  const r = G.rules?.results,
    D = G.rules?.duel || {},
    l = r?.ranks || [...G.players.values()].filter((p) => !p.dummy),
    w = r?.winner;
  return l
    .map((x) => {
      const live = G.players.get(x.id);
      return {
        id: x.id,
        name: x.name || live?.name || 'Monke',
        look: x.look || live?.look || { char: 0, fit: 0, skin: 0 },
        splats: x.splats ?? live?.splats ?? 0,
        deaths: x.deaths ?? live?.deaths ?? 0,
        score: x.rounds ?? D.wins?.[x.id] ?? 0,
        dmg: Math.round(x.dmg ?? D.total?.[x.id] ?? D.dmg?.[x.id] ?? 0),
      };
    })
    .sort((a, b) => (b.id == w) - (a.id == w) || b.score - a.score || b.dmg - a.dmg);
}

// ---------- the headline ----------
// how another kind of a match ended
function wonBy() {
  const k = G.rules.results?.kind,
    t = k?.team;
  if (!k) {
    return '';
  }
  if (G.variants.sides) {
    const s = k.score || [0, 0];
    if (t < 0) {
      return `A draw ${s[0]}-${s[1]}`;
    }
    // level on points: the bananas decided it
    return (
      (t == G.variants.team(G.me) ? 'Your team won' : G.variants.TEAMN[t] + ' won') +
      (s[0] == s[1] ? ' on bananas' : ` ${s[t]}-${s[1 - t]}`)
    );
  }
  if (G.variants.id == 'boss') {
    return k.win.length ? 'Mech destroyed!' : 'The mech won';
  }
  const l = k.win.map((i) => G.players.get(i)).filter(Boolean);
  return k.win.includes(G.me)
    ? l.length > 1
      ? 'Shared win'
      : 'You won'
    : l.length == 1
      ? l[0].name + ' won'
      : l.length
        ? 'Match over'
        : 'You lost';
}
// words, with the one number that can be a record in the middle
function headline(esc) {
  const h = $('.wintitle', root),
    zombie = G.mode == 'zombie';
  let a = '',
    n = '',
    b = '';
  if (zombie) {
    const waves = held ?? Math.max(0, (G.zombies?.s?.wave | 0) - 1);
    if (esc) {
      [a, n] = [esc.me ? 'Escaped! ' : 'Left behind! ', 'Wave ' + esc.wave];
    } else if (waves) {
      [n, b] = [String(waves), waves == 1 ? ' wave held' : ' waves held'];
    } else {
      a = 'Overrun!';
    }
  } else {
    const win = rows[0],
      at = rows.findIndex((p) => p.id == G.me);
    a =
      wonBy() ||
      (!win
        ? 'Match over'
        : G.mode == 'horror'
          ? G.rules.results?.won
            ? 'You won'
            : 'Game over'
          : win.id == G.me
            ? 'You won'
            : G.mode == 'duel' && at >= 0
              ? 'You lost'
              : at > 0
                ? nth(at + 1) + ' place'
                : win.name + ' won');
  }
  h.replaceChildren(a);
  if (zombie && G.zombies?.hardcore) {
    const skull = el('span', 'rs-hard');
    skull.innerHTML = icon('flame', 'ico');
    skull.setAttribute('role', 'img');
    skull.setAttribute('aria-label', 'Hardcore');
    h.prepend(skull);
  }
  if (!n) {
    return;
  }
  const q = el('span', 'rs-num', n);
  if (!esc && stats.isRecord()) {
    q.append(el('span', 'newrec', 'Record'));
  }
  h.append(q, b);
}

// ---------- the ranking ----------
// my own row opens into the rest of my numbers
function numbers(p) {
  const r = G.rules.results,
    l = [],
    live = G.players.get(p.id);
  if (G.mode == 'zombie') {
    const [best, hard] = stats.bests();
    l.push(['Deaths', live?.deaths ?? p.deaths], ['Best wave', best]);
    if (hard) {
      l.push(['Hardcore best', hard]);
    }
  } else {
    l.push(['Kills', p.splats ?? live?.splats ?? 0], ['Deaths', p.deaths ?? live?.deaths ?? 0]);
    if (career.lifeBest()) {
      l.push(['Best streak', career.lifeBest()]);
    }
    if (p.dmg != null && G.mode == 'duel') {
      l.push(['Damage', p.dmg]);
    }
  }
  const t = r?.take;
  if (t?.parts?.length) {
    l.push(['Collected', t.got], ...t.parts);
  }
  return l;
}
function own(li, p) {
  const b = el('button', 'rs-more'),
    box = el('li', 'rs-nums'),
    dl = el('dl');
  b.type = 'button';
  b.dataset.snd = 'press';
  b.dataset.tip = 'My numbers';
  b.innerHTML = icon('next', 'ico');
  b.setAttribute('aria-label', 'My numbers');
  b.setAttribute('aria-expanded', 'false');
  box.hidden = true;
  box.append(dl);
  const flip = () => {
    box.hidden = !box.hidden;
    b.setAttribute('aria-expanded', !box.hidden);
    if (box.hidden) {
      return;
    }
    dl.replaceChildren(...numbers(p).flatMap(([name, n]) => [el('dt', '', name), el('dd', '', num(n))]));
    box.scrollIntoView({ block: 'nearest' });
  };
  b.onclick = flip;
  li.onclick = (e) => {
    if (!e.target.closest('button')) {
      G.audio?.ui?.('press');
      flip();
    }
  };
  li.append(b);
  return box;
}
function rankRow(p, i) {
  const li = el('li', p.id == G.me ? 'me' : ''),
    n = el('span', 'nm', p.id == G.me ? 'You' : p.name),
    c = el('span', 'cr');
  ui.nick(n, p, p.id == G.me ? '' : ui.tint(p));
  if (!i) {
    c.innerHTML = icon('crown', 'ico');
  }
  const q = G.players.get(p.id),
    r = el('span', 'nr');
  if (q) {
    r.innerHTML = career.badge(career.rankIx(q), 0, career.prIx(q));
  }
  r.append(n);
  const sc = el('b', 'sc', num(p.score));
  li.append(el('b', 'rk', i + 1), r, c, sc);
  if (p.dmg != null) {
    li.append(el('b', 'dm', num(p.dmg)));
  }
  if (ui.reals().some((q) => q.id == p.id)) {
    li.append(ui.banButton(p));
  }
  return li;
}
function ranking(duel, rounds) {
  const zombie = G.mode == 'zombie',
    at = rows.findIndex((p) => p.id == G.me),
    reals = ui.reals();
  const show = rows.map((p, i) => [p, i]).filter(([p, i]) => i < 5 || i == at || reals.some((q) => q.id == p.id));
  if (!reals.length && show.length > 5) {
    show.splice(4, 1);
  }
  const list = $('.ranks', root),
    lbn = $('.lbn', root);
  root.classList.toggle('two', !!(duel || rounds));
  root.classList.toggle('rs-nanas', !(zombie || duel || rounds));
  list.classList.toggle('soc', !!reals.length);
  if (duel || rounds) {
    lbn.replaceChildren(el('span', '', 'Rounds'), el('span', '', duel ? 'Damage' : 'Bananas'));
  } else if (zombie) {
    lbn.textContent = 'Kills';
  } else {
    lbn.innerHTML = BANANA;
    lbn.setAttribute('aria-label', 'Bananas');
  }
  list.replaceChildren(
    ...show.flatMap(([p, i]) => {
      const li = rankRow(p, i);
      return p.id == G.me ? [li, own(li, p)] : [li];
    }),
  );
}

// ---------- the stage ----------
// who stands up there, and who looks sorry for themselves
function cast(esc) {
  const w = G.rules.results,
    k = w?.kind;
  if (G.mode == 'zombie') {
    if (!esc) {
      return rows.slice(0, 3).map((p) => [p, true]);
    }
    return rows
      .map((p) => [p, !esc.got.includes(p.id)])
      .sort((a, b) => a[1] - b[1])
      .slice(0, 4);
  }
  if (G.mode == 'duel' && !G.cup?.on) {
    return rows.slice(0, 2).map((p, i) => [p, i > 0 && w?.winner != null]);
  }
  if (k && G.variants.sides && k.team >= 0) {
    return rows
      .filter((p) => G.variants.team(p.id) == k.team)
      .slice(0, 4)
      .map((p) => [p, false]);
  }
  if (k && !G.variants.sides) {
    return rows.slice(0, 3).map((p) => [p, !k.win.includes(p.id)]);
  }
  return rows.slice(0, 3).map((p) => [p, false]);
}
function build(esc) {
  drop();
  let who = cast(esc);
  if (!who.length) {
    who = rows.slice(0, 3).map((p) => [p, false]);
  }
  const g = new THREE.Group(),
    own = [],
    spots = SPOTS[who.length] || SPOTS[3];
  const disc = (r, h, color, x, y, z) => {
    const q = new THREE.CylinderGeometry(r, r * 1.04, h, 24),
      m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ color }));
    const ink = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.07, r * 1.04 + 0.07, h + 0.1, 24),
      new THREE.MeshBasicMaterial({ color: '#1c1230', side: THREE.BackSide }),
    );
    m.position.set(x, y, z);
    m.add(ink);
    g.add(m);
    own.push(m, ink);
    return m;
  };
  disc(3.6, 0.5, '#7c3df0', 0, -0.26, 0).scale.z = 0.65;
  const list = who.map(([p, sorry], i) => {
    const [x, z, h, c] = spots[i];
    disc(1, h, c, x, h / 2, z);
    disc(0.9, 0.1, '#fff6e6', x, h + 0.05, z);
    const m = showMonke(p.look),
      dance = !sorry && danceKey(p.look?.dance);
    m.g.position.set(x, h + 0.1, z);
    m.g.rotation.y = -x * 0.09;
    g.add(m.g);
    // plain white on a solid plate: a painted name would eat it
    const tag = el('b');
    tag.append(el('span', '', p.id == G.me ? 'You' : p.name));
    // those behind land first, the winner last
    return Object.assign(m, {
      at: 0.75 - i * 0.15,
      x,
      z,
      y: h + 0.1,
      i,
      sorry,
      tag,
      landed: false,
      s: sorry ? { ...SAD } : dance ? { play: 'dance', dance } : { ...CHEER[i] },
    });
  });
  $('.rs-tags', root).replaceChildren(...list.map((m) => m.tag));
  // somebody got away: the ride hangs behind them
  const car = esc ? G.escape.model?.() : null;
  if (car) {
    car.g.rotation.y = 1.25;
    car.box = new THREE.Box3().setFromObject(car.g);
    car.g.position.set(3.8, 0.2, -14);
    car.g.scale.setScalar(0.85);
    g.add(car.g);
  }
  const at = spot();
  g.position.set(at.x, at.y, at.z);
  g.rotation.y = at.a;
  G.scene.add(g);
  // the first person gun hangs on the camera, and this is not the moment for it
  const hid = G.cam.children.filter((c) => c.visible && !c.isLight);
  stage = {
    g,
    who: list,
    own,
    hid,
    car,
    at,
    near: G.cam.near,
    light: G.world.env?.hemi.intensity,
    apart: [3, 3, 2.3, 1.65][who.length - 1] || 2.3,
    fog: G.scene.fog && [G.scene.fog.near, G.scene.fog.far],
    t: 0,
    next: 1,
    cheer: list.some((m) => !m.sorry),
    look: 0,
    box: null,
  };
}
export function drop() {
  G.rsHold = false;
  if (!stage) {
    return;
  }
  for (const m of stage.who) {
    m.drop();
  }
  for (const c of stage.hid) {
    c.visible = true;
  }
  for (const m of stage.own) {
    m.geometry.dispose();
    m.material.dispose();
  }
  stage.car?.drop();
  stage.g.removeFromParent();
  if (stage.fog) {
    [G.scene.fog.near, G.scene.fog.far] = stage.fog;
  }
  G.cam.near = stage.near;
  if (G.world.env) {
    G.world.env.hemi.intensity = stage.light;
  }
  G.world.env?.sky.scale.setScalar(1);
  stage = null;
  $('.rs-tags', root).replaceChildren();
  if (G.cam.view) {
    G.cam.clearViewOffset();
    G.cam.updateProjectionMatrix();
  }
}
// where on the map the stage hangs: looked for from all round, for the view with the most built things behind it and
// nothing in the way. The stage is clear of blocks, the camera looks level across the map
function spot() {
  const found = [];
  const W = G.world,
    deep = W.map.deep,
    edge = Math.max(W.bounds.x, W.bounds.z),
    D = 13;
  const o = V(),
    d = V();
  for (let i = 0; i < 12; i++) {
    for (const far of [0.75, 1, 1.25]) {
      for (const up of [6, 10, 15, 21]) {
        const a = (i * Math.PI) / 6,
          sin = Math.sin(a),
          cos = Math.cos(a),
          R = edge * far;
        const y = Math.max(up, (deep || 0) + 5),
          x = sin * R,
          z = cos * R;
        let score = 0;
        o.set(x + sin * D, y + MID + 0.5, z + cos * D);
        // the lower half of the picture counts, and above it only a little sky is wanted
        for (const [pitch, worth] of [
          [0.1, -0.2],
          [-0.02, 0.5],
          [-0.1, 1],
          [-0.19, 1],
          [-0.27, 0.7],
        ]) {
          for (let k = -3; k <= 3; k++) {
            const yaw = a + k * 0.13;
            d.set(-Math.sin(yaw), pitch, -Math.cos(yaw)).normalize();
            const h = W.ray(o, d, 130);
            if (!h || h.kind == 'bound') {
              continue;
            }
            // nothing big right behind the heads either
            if (h.t < D + 5 || (pitch > -0.05 && Math.abs(k) < 2 && h.t < D + 12)) {
              score -= 8;
            } else if (h.kind == 'block') {
              score += worth * (h.t < 60 + D ? 1 : 0.4);
            } else if (!deep && worth > 0) {
              score += 0.1;
            }
          }
        }
        // room for the stage itself
        for (let j = -5; j <= 5; j += 2.5) {
          for (let h = 0; h <= 5; h += 1) {
            for (const b of [-2, 0, 2]) {
              if (W.solid(x + cos * j + sin * b, y + h, z - sin * j + cos * b)) {
                score -= 3;
              }
            }
          }
        }
        found.push({ score, x, y, z, a });
      }
    }
  }
  found.sort((a, b) => b.score - a.score);
  return found.slice(0, 10).find(open) || found[0];
}
// blocks are not all there is: poles, wires and trees are plain meshes. None may stand where the monkes do
function open({ x, y, z, a }) {
  const ray = new THREE.Raycaster(),
    from = V(),
    to = V(),
    sin = Math.sin(a),
    cos = Math.cos(a),
    D = 13;
  const things = [];
  G.scene.traverseVisible((m) => {
    if (
      m.isMesh &&
      !m.isSkinnedMesh &&
      m.material.depthWrite !== false &&
      m.material.side !== THREE.BackSide &&
      m.geometry.attributes.position
    ) {
      things.push(m);
    }
  });
  from.set(x + sin * D, y + MID + 0.5, z + cos * D);
  ray.camera = G.cam;
  for (const j of [-2.6, -1.3, 0, 1.3, 2.6]) {
    for (const h of [1.2, 2.6, 4]) {
      to.set(x + cos * j, y + h, z - sin * j).sub(from);
      ray.far = to.length() + (h > 2 ? 12 : 1.5);
      ray.near = D - 3;
      ray.set(from, to.normalize());
      if (ray.intersectObjects(things, false).length) {
        return false;
      }
    }
  }
  return true;
}
// the free space between the cards, on the screen. The same for every game: as if both cards were always there
function space() {
  const W = G.W,
    H = G.H,
    box = (s) => $(s, root).getBoundingClientRect();
  const head = box('.rs-head'),
    foot = box('.rfoot'),
    l = box('.rs-l'),
    r = box('.rs-r');
  if (W < H) {
    return { x0: 0, x1: W, y0: head.bottom, y1: (l.height ? l.top : r.height ? r.top : foot.top) - 10 };
  }
  const h1 = $('.wintitle', root),
    card = Math.max($('.rlist', root).offsetWidth, $('.pt-res', root)?.offsetWidth || 0),
    x0 = l.left + card + 8;
  // the vote sits under the ranking, left of all this. A name plate is two lines at most
  const tag = $('.rs-tags b', root),
    th = tag ? parseFloat(getComputedStyle(tag).fontSize) * 2.3 + 10 : 0;
  return {
    x0,
    x1: W - x0,
    y0: head.top + parseFloat(getComputedStyle(h1).fontSize) * 1.7,
    y1: H - 14,
    head: head.bottom,
    row: box('.rfoot .row'),
    th,
  };
}
const P = V();
export function frame(raw) {
  const r = G.rules?.results;
  if (r) {
    countdown(r);
  }
  const q = stage;
  if (!q) {
    return;
  }
  const was = q.t;
  q.t += raw;
  beats(was, q.t);
  for (const c of q.hid) {
    c.visible = false;
  }
  for (const m of q.who) {
    const fall = calm ? 0 : clamp((m.at - q.t) / 0.45, 0, 1);
    if (m.s.play == 'dance') {
      m.s.beat = G.audio?.beat ?? 0;
    }
    m.g.position.y = m.y + fall * fall * 9;
    m.g.visible = calm || q.t > m.at - 0.45;
    if (!m.landed && !fall) {
      m.landed = true;
      if (q.t < 2 && !calm) {
        G.audio?.play?.('land', { own: 1, pitch: 1 - m.i * 0.08 });
      }
    }
    // a squash as they hit the step
    const sq = calm ? 0 : Math.max(0, 1 - Math.abs(q.t - m.at - 0.08) / 0.1);
    m.g.scale.set(1 + sq * 0.18, 1 - sq * 0.2, 1 + sq * 0.18);
    m.tick(raw, fall ? SAD : m.s);
  }
  if (q.car?.spin && !calm) {
    q.car.spin.rotation.y += 14 * raw;
    q.car.tail.rotation.x += 22 * raw;
  }
  if ((q.next -= raw) < 0 && q.cheer && !calm && q.t < 9) {
    q.next = 0.5;
    G.fx?.confetti?.(q.g.localToWorld(V((Math.random() - 0.5) * 8, 6, -1)));
  }
  if ((q.look -= raw) < 0 || q.w != G.W || q.h != G.H) {
    q.look = 0.25;
    q.w = G.W;
    q.h = G.H;
    q.box = space();
  }
  const b = q.box,
    c = G.cam,
    S = q.at;
  const cx = (b.x0 + b.x1) / 2;
  let y1 = b.y1,
    px,
    dist,
    cy;
  for (let i = 0; i < 8; i++) {
    // pixels for one metre: as big as the space allows. The floor of the stage stands on the bottom of it
    px = Math.max(12, Math.min((b.x1 - b.x0) / ACROSS, (y1 - b.y0) / HIGH));
    dist = G.H / (2 * px * TAN);
    cy = y1 - Math.max(0, y1 - b.y0 - HIGH * px) * 0.4 - (MID + 0.4) * px;
    if (!b.row || cx + 3.5 * px < b.row.left) {
      break;
    }
    // the name on the lowest block, which has to end over the buttons
    const over = cy + ((MID + 0.5 - 0.55) / (dist - 0.95) - 0.5 / dist) * px * dist + 5 + b.th - (b.row.top - 6);
    if (over < 1) {
      break;
    }
    y1 -= over;
  }
  const sway = calm ? 0 : Math.sin(q.t * 0.25) * 0.5;
  // whatever stands between the camera and the stage is simply not drawn
  c.fov = 34;
  c.aspect = G.W / G.H;
  c.near = Math.max(1, dist - 3.4);
  // a touch from above, so the horizon runs behind their chests
  P.set(sway, MID + 0.5, dist);
  q.g.localToWorld(P);
  c.position.copy(P);
  P.set(0, MID, 0);
  q.g.localToWorld(P);
  c.lookAt(P);
  c.setViewOffset(G.W, G.H, G.W / 2 - cx, G.H / 2 - cy, G.W, G.H);
  c.updateMatrixWorld();
  // the chopper hangs between the headline and the heads, as big as fits there
  if (q.car?.spin && b.head) {
    const { min, max } = q.car.box,
      top = b.head + 12,
      room = cy - (4.2 - MID) * px - top;
    const size = clamp(room / (((max.y - min.y) * px * dist) / (dist + 14)), 0.4, 0.85);
    const high = MID + 0.5 - ((top - cy) / (px * dist) + 0.5 / dist) * (dist + 14 - max.z * size);
    q.car.g.scale.setScalar(size);
    q.car.g.position.y = high - max.y * size - 0.25 + (calm ? 0 : Math.sin(q.t * 1.7) * 0.25);
  }
  // the dome of the sky is small and sits round the camera: it has to stay past the near edge
  G.world.env?.sky.scale.setScalar(20);
  // the haze of the map stays far off, whatever it is during the game
  if (q.fog) {
    G.scene.fog.near = dist + 45;
    G.scene.fog.far = dist + 220;
  }
  const hemi = G.world.env?.hemi;
  if (hemi) {
    hemi.intensity = Math.max(hemi.intensity, 1.35);
  }
  // each name on the front of its own block, just as far under the feet
  const most = Math.round(clamp(q.apart * px - 4, 60, 210));
  for (const m of q.who) {
    P.set(m.x, m.y, m.z + 0.95);
    q.g.localToWorld(P).project(c);
    const x = clamp(((P.x + 1) / 2) * G.W, b.x0 + most / 2, Math.max(b.x0 + most / 2, b.x1 - most / 2));
    const y = Math.min(((1 - P.y) / 2) * G.H + 5, G.H - 36);
    m.tag.style.transform = `translate(${x}px,${y}px) translateX(-50%)`;
    if (m.most !== most) {
      m.tag.style.maxWidth = (m.most = most) + 'px';
    }
  }
}

// ---------- the beats ----------
function beats(was, t) {
  const passed = (x) => was < x && t >= x;
  if (passed(HEAD)) {
    root.classList.add('s1');
    G.audio?.play?.('boom', { own: 1, vol: 0.35, pitch: 1.5 });
  }
  if (passed(CARDS)) {
    root.classList.add('s2');
    G.rsHold = false;
    if ($('.zh-won', root)) {
      G.audio?.play?.('crown', { own: 1 });
    }
  }
  if (passed(STAMP)) {
    root.classList.add('s3');
    if ($('.newrec', root)) {
      G.audio?.play?.('crown', { own: 1 });
      G.fx?.shake?.(0.25);
    }
  }
}
const running = () => !!stage && G.screen == 'results' && stage.t < DONE;
// straight to the end of it
function skip() {
  root.classList.add('s1', 's2', 's3');
  G.rsHold = false;
  rewards.rush();
  career.rush();
  if (stage) {
    stage.t = Math.max(stage.t, DONE);
  }
}
// the time to the next one, in the button that starts it
function countdown(r) {
  const more = $('[data-act=again]', root),
    t = $('.nextin', root),
    n = r.next ?? 0;
  const back = G.mode == 'duel' && G.online && !ui.rival(),
    ring = !more.hidden && !back;
  const words =
    (G.mode == 'zombie'
      ? 'Next game in '
      : G.mode != 'duel'
        ? 'Next match in '
        : back
          ? 'Back to the lobby in '
          : 'Next fight in ') + n;
  if (t.textContent != words) {
    t.textContent = words;
  }
  t.classList.toggle('rs-quiet', ring);
  total = Math.max(total, G.rules.resT || n, 1);
  if (!ring) {
    return void delete more.dataset.n;
  }
  if (more.dataset.n != n) {
    more.dataset.n = n;
  }
  more.style.setProperty('--k', clamp((G.rules.resT ?? n) / total, 0, 1).toFixed(3));
  if (G.mode == 'duel' && !G.cup?.on) {
    fights.againLook(G, more);
  }
}

// ---------- show ----------
export function show() {
  const r = G.rules?.results,
    fresh = r !== seen;
  seen = r;
  rows = ranksNow();
  const duel = G.mode == 'duel' && !G.cup?.on,
    zombie = G.mode == 'zombie';
  // a kind decided by rounds shows them, beside the bananas
  const rounds = r?.kind && G.variant?.tally;
  if (rounds) {
    const won = (p) => +r.kind.win.includes(p.id);
    rows = rows
      .map((p) => ({ ...p, score: rounds(p.id), dmg: p.score }))
      .sort((a, b) => won(b) - won(a) || b.score - a.score || b.dmg - a.dmg);
  }
  const esc = zombie ? G.escape?.result() : null;
  root.classList.remove('s1', 's2', 's3');
  if (fresh) {
    total = 0;
  }
  headline(esc);
  ranking(duel, rounds);
  const earn = $('.earn', root);
  rewards.takeHome($('.mine', earn), $('.news', earn));
  career.panel($('.rankbox', earn));
  goalsui.results(earn);
  mastery.results(earn, BANANA);
  trophyui.results(earn, career.justWon());
  earn.hidden =
    !$('.mine', earn).childElementCount &&
    $('.rankbox', earn).hidden &&
    !$('.gl-res', earn) &&
    !$('.ms-news', earn) &&
    !$('.zh-res', earn);
  const more = $('[data-act=again]', root);
  // a 1v1 has its rematch online too, both press it
  more.hidden = G.online && !duel;
  more.textContent = duel ? 'Rematch' : 'Again';
  more.classList.remove('fg-asked', 'fg-ready');
  delete more.dataset.n;
  fights.setPanel(G, $('.wintitle', root));
  $('.rfoot [data-act=leave]', root).textContent = 'Menu';
  build(esc);
  G.rsHold = fresh && !calm;
  // back from the road or the settings: it is all there already
  if (!fresh || calm) {
    for (const m of stage.who) {
      m.landed = true;
    }
    skip();
  }
}

export function init(g, menu, c) {
  G = g;
  ui = c;
  root = $('.results', menu);
  G.on('zover', (e) => {
    held = e.n;
  });
  G.on('started', () => {
    held = null;
    seen = null;
  });
  // any key skips to the end, and presses nothing on the way
  addEventListener(
    'keydown',
    (e) => {
      if (!running() || e.code == 'Tab' || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) {
        skip();
      }
    },
    true,
  );
  root.addEventListener('pointerdown', () => {
    if (running()) {
      skip();
    }
  });
}
