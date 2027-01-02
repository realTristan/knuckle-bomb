// The lobby: room code and link, who is there (the dancers), bots and map choice, Start. party() is drawn again by
// netLook (ui/online.ts) every 0.3 s, so it must be cheap and change only what changed.

import * as options from '../options.ts';
import * as career from '../career.ts';
import { picOf, NAMES as MAPN } from '../maps/list.ts';
import { clearCrew, dancer } from '../crew.ts';
import { calm } from '../comfort.ts';
import { pic } from '../locker.ts';
import { titleOf } from '../names.ts';
import { $, C, H, T, el, nick } from './dom.ts';
import { G, menu } from './ctx.ts';
import { banButton, blk } from './block.ts';
import { UI } from './state.ts';
import { noteT } from './online.ts';
import { drawOpts } from './options.ts';
import { lobbySides, sideTag } from './sides.ts';
import { mapSheet } from './mapsheet.ts';
import { PLUS } from './markup.ts';

// who is in the lobby, and what its host can set
let crewSig = '';
// the button with the picked map. Guests see it, but cannot press it
export const mapIn = (id) => {
  const s = el('span', 'mpic');
  s.innerHTML = picOf(id);
  return [s, el('b', '', MAPN[id] || 'Random map')];
};
export function mapName(b, id, free, size) {
  const sig = id + free + size,
    big = { s: 'Small', m: 'Medium' }[size];
  if (b.sig === sig) {
    return;
  }
  b.sig = sig;
  b.disabled = !free;
  if (free) {
    delete b.dataset.tip;
  } else {
    b.dataset.tip = 'The host picks the map';
  }
  b.setAttribute('aria-label', 'Map: ' + (MAPN[id] || 'Random') + (big ? ', ' + big : ''));
  const [p, name] = mapIn(id);
  if (big) {
    name.append(el('small', '', big));
  }
  b.replaceChildren(p, name, ...(free ? [el('span', 'chg', 'Change')] : []));
}
export function party(r) {
  const box = $('#room'),
    n = r ? r.people.length : 0,
    chief = r?.people.find((p) => p.host),
    go = $('[data-act=enter]', box),
    zombie = !!r && G.net.kind == 'zombie',
    stuck = !!r?.host && !r.random && n < 2 && !zombie && (r.duel || !r.bots);
  C(box, 'hunt', r?.random);
  C(box, 'many', n > 4);
  for (const e of menu.querySelectorAll('.join')) {
    C(e, 'inroom', r);
  }
  H($('.rcode', box), !!r?.random);
  H($('.crew', box), !r || r.random || !!blk);
  H($('.withbots', box), !r || r.random || r.duel || !!blk);
  H($('.rsay', box), !r || r.random);
  H(go, !r?.host);
  T($('.join[data-s=join] h2'), (r && options.KINDS[r.opts?.kind]?.name) || 'Lobby');
  T(go, startWords(r));
  if (go.disabled != stuck) {
    go.disabled = stuck;
  }
  if (stuck) {
    go.dataset.tip = 'Needs two players';
  } else {
    delete go.dataset.tip;
  }
  if (UI.note && performance.now() > noteT) {
    UI.note = '';
  }
  T($('.rsay', box), lobbyLine(r, chief, stuck));
  // in Zombies the level is the difficulty, bots or not, and the first button only says whether there are bots
  T($('.withbots>span', box), zombie ? 'Difficulty' : 'Bots');
  for (const b of menu.querySelectorAll('[data-lbots]')) {
    const v = b.dataset.lbots;
    if (!v) {
      T(b, zombie ? 'No bots' : 'Off');
    }
    b.setAttribute('aria-pressed', !!r && botsPicked(r, v, zombie));
    b.disabled = !r?.host;
    if (b.disabled) {
      b.dataset.tip = 'The host picks';
    } else {
      delete b.dataset.tip;
    }
  }
  drawOpts();
  // how good the bots are: the host picks, the others only see it. A 1v1 lobby has none
  const lv = $('.lset .seg', box);
  H(lv, !r || (r.duel && !r.random) || (!r.host && (r.random || (!r.bots && !r.zombie))));
  H($('.hcmark', box), !(r?.zombie && r.opts?.hardcore));
  const mine = $('.mapb', box);
  H(mine, !r || r.random || !!blk);
  if (r && !r.random) {
    mapName(mine, r.map, r.host, options.KINDS[r.opts?.kind]?.rounds ? 'l' : r.size);
  }
  // the lobby closed, began, or belongs to somebody else
  if (!$('#maps').hidden && (r ? !r.host : UI.asking || UI.cur != 'home')) {
    mapSheet(false);
  }
  // seen from another tab: how many are here, or that it began
  const t = tabMark(r, n) + 'Monke Madness';
  if (t != UI.title) {
    document.title = UI.title = t;
  }
  const sides = lobbySides(r);
  const sig = r ? JSON.stringify([r.people, sides && [...sides]]) : '';
  if (sig == crewSig) {
    return G.party?.lobby(r);
  }
  crewSig = sig;
  clearCrew();
  const all = r && !r.random ? r.people : [];
  C($('.dancers', box), 'two', all.length > 3);
  $('.dancers', box).replaceChildren(
    ...all.map((p, i) => {
      const li = el('li');
      li.append(
        calm ? pic(`fit:${p.look.fit | 0}:${p.look.char | 0}`, 232, 1) : dancer(p.look, i),
        plate(el('div'), p.name, p.look, p.me ? career.mine().i : p.rank | 0, 0, p.me ? career.mine().pr : p.pr | 0),
      );
      stand(li, i, all.length);
      if (sides) {
        li.style.setProperty('--side', G.variants.TEAMC[sides.get(p.id)]);
        li.classList.add('sided');
      }
      return li;
    }),
  );
  const rows = all.map((p) => {
    const li = el('li', p.me ? 'me' : ''),
      name = el('b'),
      word = el('span', '', p.name),
      title = titleOf(p.look.title);
    nick(word, p, '');
    name.append(word);
    if (title) {
      name.append(el('i', 'ttl', title));
    }
    li.innerHTML = career.badge(p.me ? career.mine().i : p.rank | 0, 0, p.me ? career.mine().pr : p.pr | 0);
    li.dataset.id = p.id;
    li.append(name, el('small', '', roleWords(p)));
    if (sides) {
      li.append(sideTag(p, sides.get(p.id)));
    }
    if (!p.me) {
      li.append(banButton(p));
    }
    return li;
  });
  for (let i = n; all.length && i < Math.min(r.duel ? 2 : 4, n + 1); i++) {
    const li = el('li', 'free'),
      b = el('button');
    b.type = 'button';
    b.dataset.act = 'copy';
    b.textContent = '';
    const word = el('span', 'copytxt', 'Invite a friend');
    word.dataset.say = 'Invite a friend';
    b.append(word);
    b.insertAdjacentHTML('afterbegin', PLUS);
    li.append(b);
    rows.push(li);
  }
  // side by side: Blue above Orange
  if (sides) {
    const at = (li) => (li.dataset.side ? +li.dataset.side : 2);
    rows.forEach((li, i) => all[i] && (li.dataset.side = String(sides.get(all[i].id))));
    rows.sort((a, b) => at(a) - at(b));
  }
  $('.crew', box).replaceChildren(...rows);
  G.party?.lobby(r);
}
let copied = 0;
export async function copy() {
  const code = String(G.net?.link || G.net?.code || '');
  let ok = false;
  try {
    await navigator.clipboard.writeText(code);
    ok = true;
  } catch {
    const t = el('textarea');
    t.value = code;
    t.className = 'hidden-copy';
    document.body.append(t);
    t.select();
    try {
      ok = document.execCommand('copy');
    } catch {}
    t.remove();
  }
  menu.querySelectorAll('.copytxt').forEach((e) => {
    e.textContent = ok ? 'Copied' : 'No luck';
  });
  clearTimeout(copied);
  copied = setTimeout(
    () =>
      menu.querySelectorAll('.copytxt').forEach((e) => {
        e.textContent = e.dataset.say || 'Copy link';
      }),
    1600,
  );
  // on a phone the link can go straight to a chat, without leaving the page
  if (G.input?.touch && G.net?.link) {
    navigator.share?.({ url: G.net.link }).catch(() => {});
  }
}
// rank, name and title, to stand over a head
export function plate(e, name, look, rank, step, pr) {
  const b = el('b', '', name),
    w = el('span'),
    t = titleOf(look.title);
  e.classList.add('plate');
  e.innerHTML = career.badge(rank, step, pr);
  nick(b, { look }, '');
  w.append(b);
  if (t) {
    w.append(el('i', 'ttl', t));
  }
  e.append(w);
  return e;
}
// where somebody stands on the stage: one row, or two with the back one a little to the side
function stand(li, i, n) {
  const two = n > 3,
    front = two ? n >> 1 : n,
    back = i >= front,
    m = back ? n - front : front,
    gap = two ? 23 : 31;
  const side = Number(two && !(n % 2)) * (back ? -5 : 5),
    s = li.style;
  s.left = 50 + (back ? i - front - (m - 1) / 2 : i - (m - 1) / 2) * gap + side + '%';
  s.bottom = [26, 26, 4, 74][Number(two) * 2 + Number(back)] + '%';
  s.zIndex = back ? 0 : 1;
}

// the big button of a lobby
function startWords(r) {
  if (!r?.random) {
    return 'Start';
  }
  return r.duel ? 'Fight a bot' : 'Play with bots';
}

// the one line of a lobby: news first, then what it waits for
function lobbyLine(r, chief, stuck) {
  if (!r) {
    return '';
  }
  if (UI.note) {
    return UI.note;
  }
  if (G.net.viewer) {
    return 'Waiting for the next match';
  }
  if (!r.host) {
    return `Waiting for ${chief?.name || 'the host'} to start`;
  }
  if (!stuck) {
    return '';
  }
  return r.duel ? 'Waiting for a friend' : 'Waiting for friends';
}

// which of Off / Easy / Medium / Hard is pressed
function botsPicked(r, v, zombie) {
  if (!zombie) {
    return v == (r.bots ? r.level : '');
  }
  return v ? v == r.level : !r.bots;
}

// in front of the title of the browser tab
function tabMark(r, n) {
  if (r && n > 1) {
    return `(${n}) `;
  }
  return document.hidden && G.online && !r ? 'Go! ' : '';
}

// what stands behind a name in the lobby list
function roleWords(p) {
  if (p.me) {
    return p.host ? 'You, host' : 'You';
  }
  return p.host ? 'Host' : '';
}
