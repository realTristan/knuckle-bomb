// The Extras tab of the locker: dances, trails, entrances, pets and kits, each shown on the monke on the stage.
//
// Used by src/locker/panel.ts (makeExtras once). It writes save.dance, trail, entry, pet, and for a kit fit and skin.
// Careful: leave() must run when the tab or the locker closes, or pet and trails stay on the stage.
import { FITS, SKINS, skinOf } from '../core.ts';
import { owns, priceOf, presOf, wonOf, creOf, betaOf, listed } from '../road.ts';
import * as beta from '../beta.ts';
import { HEAD as WON, SNAP } from '../trophies.ts';
import * as trophyui from '../trophyui.ts';
import { ROMAN } from '../prestige.ts';
import { openPrestige } from '../career.ts';
import { LISTS, KITS, danceKey } from './list.ts';
import { keyOf } from '../keys.ts';
import { art } from './pics.ts';
import { makeTrails, everyOf } from './trails.ts';
import { makeEntries } from './entries.ts';
import { makePet } from './pets.ts';
import { offer } from '../rightclick.ts';

const PARTS = [
  ['dance', 'Dances'],
  ['trail', 'Trails'],
  ['entry', 'Entrances'],
  ['pet', 'Pets'],
  ['kit', 'Kits'],
];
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
// api: G, cards (the list), lazy pictures, LOCK, BANANA, TICK, dress(fit, skin), wear() and done()
export function makeExtras(api) {
  const { G } = api,
    row = el('div', 'ex-parts');
  let part = 'dance',
    cards = [],
    kit = 0,
    scene = null,
    trails = null,
    entries = null,
    pet = null,
    tried = 0,
    t = 0,
    due = 0,
    again = 0,
    on = false;
  const out = {
    x: 0,
    y: 0,
    z: 0,
    hide: false,
    dance: null,
    fly: false,
    turn: 0,
    kneel: false,
    tall: 1,
    thin: 1,
    lean: 0,
    look: 0,
    crawl: false,
  };
  const pets = [];
  row.hidden = true;
  for (const [k, n] of PARTS) {
    const b = el('button', 'slot ex-part', n);
    b.dataset.part = k;
    b.dataset.snd = 'press';
    b.onclick = () => {
      part = k;
      kit = 0;
      api.dress();
      open();
    };
    row.append(b);
  }
  const worn = (k) => G.save.data[k] | 0;
  const has = (k, i) => !i || owns(k, String(i));
  const price = (k, i) => priceOf(k + ':' + i).toLocaleString('en-US');
  // what the stage shows: the one worn, one that is still to be won, or the kit being looked at
  const shown = (k) => {
    if (tried && part == k) {
      return tried;
    }
    if (part == 'kit') {
      if (kit && (k == 'trail' || k == 'dance')) {
        return KITS[kit - 1][k];
      }
      return k == 'pet' ? worn(k) : 0;
    }
    return part == k || k == 'pet' ? worn(k) : 0;
  };
  const pieces = (q) => [
    ['avatar', q.avatar],
    ['skin', q.skin],
    ['trail', q.trail],
    ['dance', q.dance],
  ];
  const isOn = (q) => {
    const d = G.save.data;
    return pieces(q).every(([k, i]) => {
      if (k == 'avatar') {
        return d.fit == i;
      }
      return k == 'skin' ? d.load.every((g) => skinOf(d, g) == i) : d[k] == i;
    });
  };
  function wearKit(n) {
    const d = G.save.data,
      q = KITS[n];
    kit = n + 1;
    for (const [k, i] of pieces(q)) {
      if (!owns(k, String(i))) {
        continue;
      }
      if (k == 'avatar') {
        d.fit = i;
      } else if (k == 'skin') {
        d.skin = i;
        d.skins = Object.fromEntries(d.load.map((g) => [g, i]));
      } else {
        d[k] = i;
      }
    }
    G.save.write();
    api.wear();
    // a locked piece is only tried on
    api.dress(q.avatar, q.skin);
    again = 0;
    refresh();
  }
  function tryOn(i) {
    tried = i;
    again = 0;
    t = 0;
    trails?.clear();
    entries?.clear();
    refresh();
  }
  function wear(i) {
    tried = 0;
    G.save.data[part] = i;
    G.save.write();
    api.wear();
    again = 0;
    t = 0;
    refresh();
  }
  function card(i, name) {
    const b = el('button', 'card ex-card'),
      s = el('span', 'cstat'),
      no = !has(part, i),
      pr = presOf(part, i),
      zh = wonOf(part, i),
      cre = creOf(part, i);
    b.append(art(part, i, api.pics.pic), el('span', 'cname', name), s);
    b.dataset.snd = no ? 'open' : 'equip';
    b.dataset.id = i;
    if (no && cre) {
      b.classList.add('locked');
      b.setAttribute('aria-label', `${name}, locked, Creators`);
      s.innerHTML = api.LOCK;
      s.append('Creators');
    } else if (no && zh) {
      b.classList.add('locked');
      b.dataset.snd = 'press';
      trophyui.locked(b, s, name, zh);
    } else if (no) {
      b.classList.add('locked');
      b.setAttribute('aria-label', `${name}, locked, ${pr ? 'Prestige ' + ROMAN[pr] : price(part, i) + ' bananas'}`);
      s.innerHTML = api.LOCK + (pr ? '' : api.BANANA);
      s.append(pr ? 'Prestige ' + ROMAN[pr] : price(part, i));
    }
    b.onclick = () => {
      if (!no) {
        return wear(i);
      }
      if (cre) {
        return G.creators.open();
      }
      if (zh) {
        return tryOn(i);
      }
      return pr ? openPrestige() : G.rewards.open(part + ':' + i);
    };
    offer(b, () => [
      !no && { icon: 'tick', text: 'Use it', go: () => wear(i) },
      no && { icon: 'mouse', text: 'Try it on', go: () => tryOn(i) },
      no && !zh && { icon: 'banana', text: 'How to get it', go: () => b.click() },
    ]);
    b._i = i;
    b._no = no;
    b._stat = s;
    return b;
  }
  function kitCard(q, n) {
    const b = el('button', 'card ex-card ex-kit'),
      s = el('span', 'cstat'),
      four = el('span', 'ex-four'),
      d = G.save.data;
    const cells = [
      api.pics.pic(`fit:${q.avatar}:${d.char}`, 116),
      api.pics.pic(`gun:${d.load[0]}:${q.skin}`, 116),
      art('trail', q.trail),
      art('dance', q.dance),
    ];
    const names = [FITS[q.avatar][0], SKINS[q.skin][0], LISTS.trail[q.trail][0], LISTS.dance[q.dance][0]];
    pieces(q).forEach(([k, i], at) => {
      const c = el('span', 'ex-piece'),
        box = el('i');
      box.append(cells[at]);
      if (!owns(k, String(i))) {
        c.classList.add('no');
        box.insertAdjacentHTML('beforeend', api.LOCK);
      }
      c.append(box, el('small', '', names[at]));
      four.append(c);
    });
    const head = el('span', 'ex-head');
    head.append(el('span', 'cname', q.n), s);
    b.append(head, four);
    b.dataset.snd = 'equip';
    b.dataset.id = n;
    b.setAttribute('aria-label', `${q.n} kit: ${names.join(', ')}`);
    b.onclick = () => wearKit(n);
    b._i = n;
    b._stat = s;
    return b;
  }
  function open() {
    on = true;
    t = 0;
    again = 0;
    tried = 0;
    api.pics.clear();
    cards =
      part == 'kit' ? KITS.map(kitCard) : LISTS[part].map(([n], i) => listed(part, i) && card(i, n)).filter(Boolean);
    // those of a prestige and those to win last, under their own headings
    const heads =
      part == 'kit'
        ? []
        : (
            [
              [presOf, 'Prestige'],
              [wonOf, WON],
              [creOf, 'Creators'],
              [(k, i) => +(wonOf(k, i) == SNAP), 'Creators'],
              [betaOf, beta.HEAD],
            ] as [typeof presOf, string][]
          ).map(([of, name]) => [cards.find((b) => of(part, b._i)), name]);
    api.cards.replaceChildren(
      ...cards.flatMap((b) => {
        const h = heads.find((q) => q[0] == b);
        if (!h) {
          return [b];
        }
        const note = h[1] == beta.HEAD ? [el('p', 'sectnote', beta.LINE)] : [];
        return [el('h3', 'sect', h[1]), ...note, b];
      }),
    );
    api.cards.scrollTop = 0;
    trails?.clear();
    entries?.clear();
    refresh();
  }
  function refresh() {
    for (const b of row.children) {
      b.setAttribute('aria-pressed', b.dataset.part == part);
    }
    for (const b of cards) {
      if (part == 'kit') {
        const q = KITS[b._i],
          mine = pieces(q).filter(([k, i]) => owns(k, String(i))).length,
          wearing = isOn(q);
        b.setAttribute('aria-pressed', kit ? kit == b._i + 1 : wearing);
        b._stat.innerHTML = wearing ? api.TICK : '';
        const have = mine == 4 ? 'Wear' : `${mine} of 4`;
        b._stat.append(wearing ? 'On' : have);
        continue;
      }
      const is = b._i == (tried || worn(part));
      b.setAttribute('aria-pressed', is);
      if (!b._no) {
        b._stat.innerHTML = b._i == worn(part) ? api.TICK + 'On' : '';
      }
    }
    api.done(label(), tried ? wonOf(part, tried) : 0);
  }
  // how to show off a dance, which is not seen by itself
  const how = () => {
    if (part != 'dance') {
      return '';
    }
    const press = G.input?.pad ? 'd-pad up' : 'press ' + keyOf('emote');
    return ', ' + (G.input?.touch ? 'in quick chat' : press);
  };
  // a kit with locked pieces says which the match will not have
  const kitName = (q) => {
    const tried = pieces(q)
      .filter(([k, i]) => !owns(k, String(i)))
      .map(([k]) => ({ avatar: 'outfit', skin: 'skin', trail: 'trail', dance: 'dance' })[k]);
    return q.n + (tried.length ? `, only tried on: ${tried.join(', ')}` : '');
  };
  const label = () => {
    if (part == 'kit') {
      return KITS[kit - 1] ? kitName(KITS[kit - 1]) : 'Kits';
    }
    if (tried) {
      return LISTS[part][tried][0];
    }
    return (LISTS[part][worn(part)]?.[0] || '') + (worn(part) ? how() : '');
  };

  // ---------- on the stage ----------
  // stage: the scene, at: where the monke stands (feet). Returns how to draw him
  function tick(dt, stage, at) {
    out.x = out.y = out.z = out.turn = out.lean = out.look = 0;
    out.tall = out.thin = 1;
    out.crawl = false;
    out.kneel = false;
    out.hide = false;
    out.dance = null;
    out.fly = false;
    if (!on) {
      return out;
    }
    if (!scene) {
      scene = stage;
      trails = makeTrails(scene);
      entries = makeEntries(scene);
    }
    t += dt;
    const trail = shown('trail'),
      dance = shown('dance'),
      ent = shown('entry'),
      kind = shown('pet');
    if (dance) {
      out.dance = danceKey(dance);
    }
    if (trail && (part != 'kit' || t % 6 > 3)) {
      out.dance = null;
      out.fly = true;
      out.y = 0.5 + Math.sin(t * 2.4) * 0.18;
      if ((due -= dt) <= 0) {
        due = everyOf(trail);
        trails.emit(trail, at.x + 0.45, at.y + out.y + 1.2, at.z - 0.3, 4.5, 0, 1.2, 1.2);
      }
    }
    trails.update(dt);
    if (ent && (again -= dt) <= 0) {
      again = 2.8;
      entries.play(ent, 'me', at.x, 0, at.z, 0.3, (n) => G.audio?.play?.(n, { own: 1, vol: 0.5 }));
    }
    entries.update(dt);
    const o = entries.off('me');
    if (o) {
      out.x = o.x;
      out.y = o.y;
      out.z = o.z;
      out.hide = o.hide;
      out.turn = o.turn;
      out.kneel = o.kneel;
      out.tall = o.tall;
      out.thin = o.thin;
      out.lean = o.lean;
      out.crawl = o.crawl;
      out.look = o.look;
    }
    if (pet?.kind != kind) {
      if (pet) {
        scene.remove(pet.g);
      }
      pet = kind ? (pets[kind] ||= makePet(kind)) : null;
      if (pet) {
        pet.reset();
        scene.add(pet.g);
      }
    }
    if (pet) {
      // it trots about beside him, and cheers now and then
      const away = part == 'pet' && t % 7 > 3.5,
        x = at.x + (away ? 1.9 : 1.15),
        z = at.z + (away ? 0.2 : 0.95);
      if (part == 'pet' && t % 7 < dt) {
        pet.cheer();
      }
      // now and then he looks elsewhere
      pet.seen = t % 7 < 3.5;
      pet.update(dt, x, away ? -0.3 : 0, z, part != 'pet', 0.35);
    }
    return out;
  }
  function leave() {
    on = false;
    kit = 0;
    tried = 0;
    row.hidden = true;
    trails?.clear();
    entries?.clear();
    if (pet) {
      scene.remove(pet.g);
      pet = null;
    }
  }
  return {
    row,
    open: () => {
      row.hidden = false;
      open();
    },
    refresh: () => {
      if (on) {
        refresh();
      }
    },
    tick,
    leave,
    label,
  };
}
