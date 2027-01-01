import * as THREE from 'three';
import { V, clamp, WEAPONS } from './core.js';
import { pic, setPic, showMonke, snapSome, nextUnlock } from './locker.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
let G, me, hud, menu;

// ---------- names are rolled from two fixed lists, never typed ----------
export const NAMES = [
  ['Wobbly', 'Turbo', 'Sneaky', 'Fuzzy', 'Jumpy', 'Sleepy', 'Crispy', 'Zippy', 'Bouncy', 'Grumpy', 'Cosmic', 'Speedy',
    'Dizzy', 'Mighty', 'Spicy', 'Cheesy', 'Funky', 'Lucky', 'Rusty', 'Noisy', 'Fancy', 'Giddy', 'Groovy', 'Mellow'],
  ['Mango', 'Waffle', 'Noodle', 'Crouton', 'Biscuit', 'Pretzel', 'Taco', 'Turnip', 'Coconut', 'Pancake', 'Walnut', 'Dumpling',
    'Radish', 'Toaster', 'Kazoo', 'Teapot', 'Bagel', 'Lemon', 'Yoyo', 'Papaya', 'Muffin', 'Gumball', 'Pinata', 'Rocket'],
];
const okName = a => Array.isArray(a) && NAMES.every((l, i) => Number.isInteger(a[i]) && a[i] >= 0 && a[i] < l.length);
export const nameOf = a => okName(a) ? NAMES[0][a[0]] + ' ' + NAMES[1][a[1]] : 'Mystery Monke';
function roll() {
  const d = G.save.data, old = d.name;
  do d.nameIx = NAMES.map(l => Math.random() * l.length | 0); while (nameOf(d.nameIx) == old);
  d.name = nameOf(d.nameIx);
  G.save.write();
}

// ---------- drawn icons ----------
const ICONS = {
  banana: '<path d="M5 3c1 8 5 13 14 13 1 0 2 1 1 2-2 2-5 3-8 3C6 21 2 16 2 10c0-3 1-5 1-7z"/>',
  crown: '<path d="M3 20V7l5 5 4-8 4 8 5-5v13z"/>',
  clock: '<circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 7v5.500l3.500 2" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  heart: '<path d="M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13z"/>',
  jet: '<path d="M12 1c5 4 7 8 7 13a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 1-6 1-9z"/>',
  head: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6" stroke="currentColor" stroke-width="3"/>',
  dice: '<rect x="2.500" y="2.500" width="19" height="19" rx="5"/><g fill="var(--hole,#fff)"><circle cx="8" cy="8" r="2"/><circle cx="16" cy="8" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="8" cy="16" r="2"/><circle cx="16" cy="16" r="2"/></g>',
  tick: '<path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 4.500H6A2 2 0 0 0 4 6.500V16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M12 3v7" stroke="currentColor" stroke-width="2.600"/>',
  car: '<path d="M2 17v-5l3-1 3-5h8l3 5 3 1v5h-2a3 3 0 0 0-6 0h-4a3 3 0 0 0-6 0z"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="18" r="2.2"/>',
  bolt: '<path d="M14 1 4 14h6l-2 9L20 9h-7z"/>',
  inf: '<path d="M8 8a4 4 0 1 0 0 8c4 0 4-8 8-8a4 4 0 1 1 0 8c-4 0-4-8-8-8z" fill="none" stroke="currentColor" stroke-width="3"/>',
};
ICONS.lmb = ICONS.mouse + '<path d="M5 10V9a7 7 0 0 1 7-7v8z"/>';
ICONS.rmb = ICONS.mouse + '<path d="M19 10V9a7 7 0 0 0-7-7v8z"/>';
ICONS.wheel = ICONS.mouse + '<rect x="10" y="5" width="4" height="7" rx="2"/>';
const ico = (k, c = '') => `<svg class="ico ${c}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[k]}</svg>`;
const cap = k => ICONS[k] ? `<kbd class="m">${ico(k)}</kbd>` : `<kbd>${k}</kbd>`;

const el = (t, c, txt) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (txt != null) e.textContent = txt;
  return e;
};
// write to the page only when something changed
const T = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
const H = (e, v) => { if (e._h !== v) { e._h = v; e.hidden = v; } };
const C = (e, c, on) => { const k = '_c' + c; on = !!on; if (e[k] !== on) { e[k] = on; e.classList.toggle(c, on); } };
const B = (e, v) => {
  v = Math.round(clamp(v, 0, 1) * 200) / 2;
  if (e._b !== v) { e._b = v; e.style.transform = `translateX(${v - 100}%)`; }
};
const bar = (id, c = '') => `<div class="bar ${c}"><i id="${id}"></i></div>`;
const num = n => Math.round(n || 0).toLocaleString('en-US');
const TINT = ['#9cc4ff', '#ff9cc4', '#c9a8ff', '#ffbd80'];
const tint = p => TINT[p?.look?.char | 0] || '#fff';

// ---------- screens ----------
const KEYS = [['Move', ['W', 'A', 'S', 'D']], ['Jump, hold to fly', ['Space']], ['Slide, slam', ['Shift']], ['Fire', ['lmb']],
  ['Aim', ['rmb']], ['Fling', ['F']], ['Use, drive', ['E']], ['Power weapon', ['Q']], ['Weapons', ['1', '2', '3', 'wheel']],
  ['Reload', ['R']], ['Emote', ['G']], ['Scores', ['Tab']], ['Pause', ['Esc']]];
const SLIDES = [['vol', 'Volume', 0, 1, .05, v => Math.round(v * 100)], ['music', 'Music', 0, 1, .05, v => Math.round(v * 100)],
  ['sens', 'Mouse speed', .2, 3, .1, v => v.toFixed(1)], ['fov', 'Field of view', 70, 110, 1, v => v],
  ['shake', 'Screen shake', 0, 1.5, .1, v => Math.round(v * 100)], ['freeze', 'Freeze on hit', 0, 2, .1, v => Math.round(v * 100)]];
// three you chose, one from a crate, then the power weapon
const SLOT = [0, 1, 2, 3], POW = 4;

const HTML = `
<section class="screen home" data-s="home" hidden>
  <header><h1 class="logo">Knuckle<br>Bomb</h1>
    <div class="who"><span class="myname"></span><button class="btn yel sq" data-act="roll" aria-label="Roll a new name">${ico('dice')}</button></div></header>
  <div class="gap"></div>
  <footer><nav><div class="row two"><button class="btn yel big" data-act="play" data-snd="start">Play</button>
    <button class="btn pink big" data-act="online" data-snd="start">Play online</button></div>
    <div class="row"><button class="btn white" data-act="join" data-snd="open">Friends</button>
    <button class="btn white" data-act="practice" data-snd="start">Practice</button>
    <button class="btn white" data-act="locker" data-snd="open">Locker</button>
    <button class="btn white" data-act="settings" data-snd="open">Settings</button></div></nav>
    <button class="next" data-act="locker" data-snd="open"></button></footer>
</section>
<section class="screen join" data-s="join" hidden>
  <header class="top"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Play online</h2>
    <div class="who"><span class="myname"></span><button class="btn yel sq" data-act="roll" aria-label="Roll a new name">${ico('dice')}</button></div></header>
  <div class="trio">
    <div class="tile yel"><h3>Quick play</h3><p>Random players</p><button class="btn ink" data-act="quick" data-snd="start">Find a match</button></div>
    <div class="tile pink"><h3>Friends</h3><p>Share a code</p><button class="btn ink" data-act="make">Make a room</button></div>
    <form class="tile cyan"><h3>Join a room</h3><label for="code">Room code</label>
      <input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go">
      <button class="btn ink" type="submit" data-snd="start">Join</button></form>
  </div>
  <div class="status" role="status"><p id="netmsg"></p></div>
  <div id="room" hidden><span class="lab">Room code</span><b class="roomcode"></b>
    <div class="row"><button class="btn white" data-act="copy">${ico('copy')}<span class="copytxt">Copy link</span></button>
    <button class="btn yel big" data-act="enter" data-snd="start">Play</button></div></div>
</section>
<section class="screen panel settings" data-s="settings" hidden>
  <header class="top"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Settings</h2></header>
  <div class="scroll"><div class="cols"><div class="sliders">${SLIDES.map(([k, n, a, b, s]) =>
    `<label class="slide"><span>${n}</span><input type="range" data-set="${k}" min="${a}" max="${b}" step="${s}"><output></output></label>`).join('')}
    <label class="slide tog"><span>Invert up and down</span><input type="checkbox" role="switch" data-set="invert"></label></div>
    <dl class="keys">${KEYS.map(([n, k]) => `<div><dt>${n}</dt><dd>${k.map(cap).join('')}</dd></div>`).join('')}</dl></div></div>
</section>
<section class="screen panel pause" data-s="pause" hidden>
  <div class="scroll"><div class="pcols"><div class="pmain"><h2>Paused</h2>
    <div id="pcode" hidden><span class="lab">Room code</span><b class="roomcode"></b><button class="btn white" data-act="copy">${ico('copy')}<span class="copytxt">Copy link</span></button></div>
    <button class="btn yel big" data-act="resume" data-snd="start">Resume</button>
    <button class="btn white" data-act="locker" data-snd="open">Locker</button>
    <button class="btn white" data-act="settings" data-snd="open">Settings</button>
    <button class="btn white" data-act="leave" data-snd="back">Leave</button></div>
    <div class="toys" hidden><h3>Weapons</h3><div class="gungrid"></div>
      <h3>Chaos</h3><div class="chips"></div>
      <h3>Arena</h3><div class="row"><label class="slide tog"><span>Sparring bots</span><input type="checkbox" role="switch" id="bots"></label>
      <button class="btn white" data-act="resetarena" data-snd="start">Reset arena</button></div></div></div></div>
</section>
<section class="screen results" data-s="results" hidden>
  <h1 class="wintitle"></h1><div class="gap"></div>
  <div class="sheet"><div class="scroll"><div class="rcols"><div><h3>Leaderboard</h3><ol class="ranks"></ol></div>
    <div class="earn"><h3>You</h3><div class="mine"></div><div class="news"></div>
    <div class="row"><button class="btn yel big" data-act="again" data-snd="start">Play again</button>
    <button class="btn white" data-act="leave" data-snd="back">Menu</button></div><p class="nextin"></p></div></div></div></div>
</section>
<section class="screen locker" data-s="locker" hidden></section>`;

const HUD = `
<div class="h-tl"><ol id="lb" class="box"></ol></div>
<div class="h-top"><div class="box goal"><div class="gt"><b>First to 100</b><span class="lead">${ico('crown')}<b id="hi"></b></span>
  <span class="mine">${ico('banana')}<b id="my"></b></span></div><div class="bar"><i id="hib"></i><i id="myb"></i></div></div>
  <div id="banner" hidden><b></b><span></span></div></div>
<div class="h-tr"><div id="roomtag" class="box" hidden><span>Room code</span><b></b></div><div id="clock" class="box">${ico('clock')}<b></b></div><div id="chaos" class="box"><span></span><b></b></div><ul id="feed"></ul></div>
<div id="dead" hidden><b class="dt"></b><div class="dk"><span class="dn"></span></div><b class="ds"></b></div>
<div class="h-low"><div id="hint" hidden><kbd></kbd><b></b></div><div id="toast" hidden></div><div id="tips" hidden><span data-tip="move">${['W', 'A', 'S', 'D'].map(cap).join('')}<b>Move</b></span>
  <span data-tip="fling">${cap('F')}<b>Fling</b></span><span data-tip="fire">${cap('lmb')}<b>Fire</b></span></div></div>
<div class="h-bl box"><div>${ico('heart', 'hp')}${bar('hpb', 'white')}<b id="hpn"></b></div><div>${ico('jet', 'fuel')}${ico('bolt', 'boost')}${bar('fub', 'cyan')}<b></b></div></div>
<div class="h-bm"></div>
<div class="h-br box"><span id="wn"></span><div>${ico('car')}<b id="am"></b></div></div>
<div id="tab" class="box" hidden><h2></h2><div class="thead"><span>Monke</span><span>Splats</span><span>Splatted</span><span>Bananas</span></div><ol></ol></div>`;

let E = {};
function build() {
  menu.innerHTML = HTML;
  hud.innerHTML = HUD;
  for (const i of ['hi', 'my', 'hib', 'myb', 'lb', 'banner', 'toast', 'clock', 'chaos', 'feed', 'hint', 'dead', 'tips', 'hpb', 'hpn', 'fub', 'wn', 'am', 'tab'])
    E[i] = $('#' + i);
  E.lead = $('.lead'); E.mine = $('.goal .mine'); E.goal = $('.goal .gt b');
  E.clockT = $('#clock b'); E.chaosN = $('#chaos span'); E.chaosT = $('#chaos b');
  E.room = $('#roomtag'); E.roomT = $('#roomtag b');
  E.hintK = $('#hint kbd'); E.hintT = $('#hint b');
  E.dt = $('.dt'); E.dk = $('.dk'); E.dn = $('.dn'); E.ds = $('.ds');
  E.nextin = $('.nextin'); E.hpBox = $('.h-bl'); E.br = $('.h-br');
  E.rows = [0, 1, 2, 3, 4].map(() => {
    const li = el('li'), r = el('b', 'rk'), n = el('span', 'nm'), c = el('span', 'cr'), s = el('b', 'sc');
    c.innerHTML = ico('crown');
    li.append(r, n, c, s); E.lb.append(li);
    return { li, r, n, c, s };
  });
  E.slots = [...SLOT, POW].map(i => {
    const d = el('div', i < POW ? 'sl' : 'sl pow'), k = el('b', '', i < POW ? i + 1 : 'Q');
    const p = document.createElement('canvas');
    p.width = 116; p.height = 95; p.className = 'pic';
    const m = el('i', 'meter');
    if (i == POW) d.append(m);
    d.append(p, k);
    if (i == POW) { const b = el('span', 'mb'); b.innerHTML = ico('banana'); d.append(b); }
    $('.h-bm').append(d);
    return { d, p, m };
  });
  E.tipEl = Object.fromEntries([...E.tips.children].map(e => [e.dataset.tip, e]));
  for (const i of menu.querySelectorAll('input[data-set]')) {
    i.addEventListener('input', () => {
      const k = i.dataset.set;
      G.save.data.set[k] = i.type == 'checkbox' ? i.checked : +i.value;
      showSet(i); applySet(k);
    });
    i.addEventListener('change', () => G.save.write());
  }
  $('.join form').addEventListener('submit', e => { e.preventDefault(); joinCode(); });
  $('#code').addEventListener('input', e => {
    // a pasted link works too
    const raw = e.target.value, v = (/room=([a-z]{5})/i.exec(raw)?.[1] || raw).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
    if (v != e.target.value) e.target.value = v;
  });
  $('#bots').addEventListener('change', e => { botsOn = e.target.checked; sparring(); });
}
function showSet(i) {
  const k = i.dataset.set, v = G.save.data.set[k], d = SLIDES.find(s => s[0] == k);
  if (!d) { i.checked = !!v; return; }
  i.value = v;
  i.style.setProperty('--f', (v - d[2]) / (d[3] - d[2]) * 100 + '%');
  i.nextElementSibling.textContent = d[5](+v);
}
function applySet(k) {
  const s = G.save.data.set;
  if (k == 'vol' || k == 'music') G.audio?.setVol?.(s.vol, s.music);
  if (k == 'fov' && G.cam && G.mode == 'menu') return;
  if (k == 'fov' && G.cam) { G.cam.fov = s.fov; G.cam.updateProjectionMatrix(); }
}

// ---------- one sound rule for every control ----------
const HOT = 'button,input,[role=switch],.slide';
function sounds() {
  let over = null, lastTick = 0;
  const ui = n => G.audio?.ui?.(n);
  const inside = e => e.target.closest?.(HOT);
  document.addEventListener('pointerover', e => {
    const b = inside(e);
    if (b != over) { over = b; if (b && !b.disabled) ui('hover'); }
  });
  document.addEventListener('focusin', e => { if (inside(e) && e.target.matches(':focus-visible') && inside(e) != over) ui('hover'); });
  document.addEventListener('click', e => {
    const b = e.target.closest?.('button');
    if (b) { if (b.dataset.snd != 'none') ui(b.dataset.snd || 'press'); } else if (e.target.matches?.('input[type=checkbox]')) ui('press');
  }, true);
  document.addEventListener('input', e => {
    if (e.target.type == 'range' && performance.now() - lastTick > 60) { lastTick = performance.now(); ui('hover'); }
  });
  const wake = () => G.audio?.unlock?.();
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);
}

// ---------- moving between screens ----------
let keys = false, from = 'home', cur = null, botsOn = false, made = false;
function back() {
  if (cur == 'join') leaveNet();
  G.setScreen(cur == 'locker' || cur == 'settings' ? from : cur == 'pause' ? null : 'home');
}
function onScreen(s) {
  if ((s == 'locker' || s == 'settings') && ['home', 'pause', 'results'].includes(cur)) from = cur;
  cur = s;
  for (const e of menu.children) e.hidden = e.dataset.s != s;
  hud.hidden = !!s || G.mode == 'menu';
  E.tab.hidden = true; E.tab._h = true;
  if (s != 'results') dropPodium();
  if (s == 'home') home();
  if (s == 'join') { joinNote(''); names(); hud.hidden = true; }
  if (s == 'settings') menu.querySelectorAll('input[data-set]').forEach(showSet);
  if (s == 'pause') pause();
  if (s == 'results') results();
  const sec = s && $(`[data-s=${s}]`, menu);
  if (sec) {
    sec.querySelectorAll('.scroll').forEach(e => { e.scrollTop = 0; });
    if (keys) (s == 'locker' ? $('.tab[aria-selected=true]', sec) : [...sec.querySelectorAll('.btn.yel.big')].find(b => b.offsetWidth) || $('.btn', sec))?.focus({ preventScroll: true });
  } else document.activeElement?.blur?.();
}
const names = () => menu.querySelectorAll('.myname').forEach(e => { e.textContent = G.save.data.name; });
function home() {
  names();
  const n = nextUnlock(), b = $('.next');
  b.hidden = !n;
  if (!n) return;
  const t = el('span', 'nt'), c = el('span', 'nc', num(n.have) + ' / ' + num(n.need) + ' ' + n.unit);
  const br = el('span', 'bar'), f = el('i');
  f.style.transform = `translateX(${(n.have / n.need - 1) * 100}%)`;
  br.append(f);
  t.append(el('small', '', 'Next unlock'), el('b', '', n.name), br, c);
  b.replaceChildren(pic(n.key, 232, 1), t);
}
const play = mode => {
  G.start(mode);
  if (mode == 'practice') sparring();
};
function quick() {
  if (G.screen != 'join') G.setScreen('join');
  net(() => G.net.quick());
}
function leaveNet() { made = false; try { G.net?.leave?.(); } catch {} }

const ACT = {
  play: () => play('match'),
  online: quick,
  practice() { leaveNet(); play('practice'); },
  join: () => G.setScreen('join'),
  locker: () => G.setScreen('locker'),
  settings: () => G.setScreen('settings'),
  back,
  resume: () => G.setScreen(null),
  leave() { leaveNet(); if (G.mode != 'menu') G.leave(); },
  roll(b) {
    roll(); names();
    b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
  },
  again() { again(); },
  quick,
  make() { made = true; net(() => G.net.host(false)); },
  enter: () => G.setScreen(null),
  copy,
  resetarena() { G.start('practice'); sparring(); },
};
function onClick(e) {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) ACT[b.dataset.act]?.(b);
}
function onKey(e) {
  keys = true;
  if (!G.screen || e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = e.target.matches?.('input:not([type=range]):not([type=checkbox])');
  if (e.code == 'Escape' || e.code == 'KeyP' && G.screen == 'pause') {
    if (typing && e.target.value) { e.target.value = ''; e.preventDefault(); return; }
    if (e.repeat || G.screen == 'home' || G.screen == 'results') return;
    e.preventDefault(); e.stopImmediatePropagation();
    G.audio?.ui?.('back');
    back();
    return;
  }
  // arrows move to the closest control in that direction
  const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
  if (!D || typing || e.target.type == 'range' && D[0] || e.target.getAttribute?.('role') == 'tab' && D[0]) return;
  const sec = $(`[data-s=${G.screen}]`, menu), at = document.activeElement?.getBoundingClientRect();
  if (!sec || !at) return;
  e.preventDefault();
  if (!sec.contains(document.activeElement)) { ($('.btn.yel.big', sec) || $('button', sec))?.focus(); return; }
  let best = null, bd = 1e9;
  for (const q of sec.querySelectorAll('button,input')) {
    if (q == document.activeElement || q.disabled) continue;
    const r = q.getBoundingClientRect();
    if (!r.width) continue;
    const x = r.left + r.width / 2 - at.left - at.width / 2, y = r.top + r.height / 2 - at.top - at.height / 2;
    const f = x * D[0] + y * D[1], s = Math.abs(x * D[1]) + Math.abs(y * D[0]);
    if (f > 4 && f + s * 2 < bd) { bd = f + s * 2; best = q; }
  }
  best?.focus();
}

// ---------- online ----------
function joinNote(t, bad) {
  T($('#netmsg'), t);
  C($('#netmsg'), 'bad', bad);
  netLook();
}
const WHY = {
  full: 'That room is full', 'not found': 'No room with that code', version: 'Refresh the page to update',
  many: 'Too many tries. Wait a minute', today: 'Online play is full for today', removed: 'You were taken out of that room',
  unavailable: 'Online play is not open yet',
};
const SAY = { finding: 'Looking for monkes', joining: 'Joining', waiting: 'Waiting for a free spot' };
function onNet({ status, why }) {
  // thrown out of a match: say why
  if (status == 'failed' && G.screen == 'home') G.setScreen('join');
  if (status == 'failed') { joinNote(WHY[why] || 'Could not connect. Try again', 1); if (G.screen == 'join') G.audio?.ui?.('error'); }
  else joinNote(SAY[status] || '');
  C($('.join'), 'busy', status in SAY);
}
function net(f) {
  const off = () => onNet({ status: 'failed', why: 'offline' });
  if (!G.net || G.noNet) return onNet({ status: 'failed', why: 'unavailable' });
  try { Promise.resolve(f()).catch(off); } catch { off(); }
}
function joinCode() {
  const c = $('#code').value;
  if (c.length < 5) { G.audio?.ui?.('error'); $('#code').focus(); return joinNote('Codes have 5 letters', 1); }
  net(() => G.net.join(c));
}
function netLook() {
  const code = String(G.net?.code || '').slice(0, 5), on = !!code && G.online;
  menu.querySelectorAll('.roomcode').forEach(e => T(e, code));
  H($('#pcode'), !on);
  // a fresh room waits here so you can send the link before you play
  H($('#room'), !on); H($('.trio'), on); H($('.status'), on);
  // a room you made shows its code until somebody joins
  const alone = on && made && ![...G.players.values()].some(p => !p.bot && p.id != G.me);
  H(E.room, !alone);
  if (alone) T(E.roomT, code);
}
let copied = 0;
async function copy() {
  const code = String(G.net?.link || G.net?.code || '');
  let ok = false;
  try { await navigator.clipboard.writeText(code); ok = true; } catch {
    const t = el('textarea');
    t.value = code; t.className = 'off';
    document.body.append(t); t.select();
    try { ok = document.execCommand('copy'); } catch {}
    t.remove();
  }
  menu.querySelectorAll('.copytxt').forEach(e => { e.textContent = ok ? 'Copied' : 'Copy link'; });
  clearTimeout(copied);
  copied = setTimeout(() => menu.querySelectorAll('.copytxt').forEach(e => { e.textContent = 'Copy link'; }), 1600);
}

// ---------- pause and the practice toys ----------
function pause() {
  const prac = G.mode == 'practice', sec = $('[data-s=pause]');
  C(sec, 'prac', prac);
  netLook();
  // the locker stops the game loop, which the others in an online match would notice
  $('.pmain [data-act=locker]').hidden = G.online;
  $('.toys').hidden = !prac;
  if (!prac) return;
  const grid = $('.gungrid'), chips = $('.chips');
  if (!grid.children.length) for (const k in WEAPONS) {
    const b = el('button', 'gun');
    b.dataset.snd = 'equip'; b.dataset.k = k;
    b.append(pic(`gun:${k}:0`, 116), el('span', '', WEAPONS[k].n));
    b.onclick = () => { arm(k); marks(); };
    grid.append(b);
  }
  marks();
  const list = chaosList();
  if (chips.children.length != list.length) chips.replaceChildren(...list.map(([k, n]) => {
    const b = el('button', 'btn white', n);
    b.dataset.snd = 'start';
    b.onclick = () => { G.setScreen(null); G.chaos.start(k); };
    return b;
  }));
  $('.chips').previousElementSibling.hidden = !list.length;
  $('#bots').checked = botsOn;
}
function chaosList() {
  const l = G.chaos?.list || [];
  return (Array.isArray(l) ? l.map(x => typeof x == 'string' ? [x, x] : [x.k, x.n]) : Object.entries(l).map(([k, x]) => [k, x.n || k]));
}
function marks() {
  const p = G.self();
  for (const b of $('.gungrid').children) b.setAttribute('aria-pressed', !!p && (p.w == b.dataset.k || p.power == b.dataset.k));
}
function arm(k) {
  const p = G.self();
  if (!p) return;
  if (WEAPONS[k].power) { G.weapons?.give ? G.weapons.give(p, k) : p.power = k; return; }
  if (!p.load.includes(k)) p.load[Math.max(0, p.load.indexOf(p.w))] = k;
  G.weapons?.select ? G.weapons.select(k) : p.w = k;
}
function sparring() {
  const bots = [...G.players.values()].filter(p => p.bot && !p.dummy);
  if (botsOn) { if (!bots.length) G.bots?.fill?.(3); } else for (const b of bots) G.bots?.remove?.(b.id);
}

// ---------- results ----------
let podium = null, rows = [];
function ranksNow() {
  const r = G.rules?.results, l = (Array.isArray(r) ? r : r?.ranks) || G.rules?.ranks?.() || [...G.players.values()].sort((a, b) => b.score - a.score);
  return l.map(x => {
    const p = typeof x == 'object' ? x : { id: x }, live = G.players.get(p.id);
    return { id: p.id, name: p.name || live?.name || 'Monke', score: p.score ?? p.n ?? live?.score ?? 0,
      splats: p.splats ?? live?.splats ?? 0, deaths: p.deaths ?? live?.deaths ?? 0, look: p.look || live?.look || { char: 0, fit: 0, skin: 0 } };
  });
}
function rankRow(p, i) {
  const li = el('li', p.id == G.me ? 'me' : ''), n = el('span', 'nm', p.id == G.me ? 'You' : p.name), c = el('span', 'cr');
  n.style.color = p.id == G.me ? '' : tint(p);
  if (!i) c.innerHTML = ico('crown');
  li.append(el('b', 'rk', i + 1), n, c, el('b', 'sc', num(p.score)));
  return li;
}
function stat(n, t) { const d = el('div'); d.append(el('b', '', num(n)), el('span', '', t)); return d; }
function results() {
  rows = ranksNow();
  const win = rows[0], at = rows.findIndex(p => p.id == G.me), mine = rows[at];
  $('.wintitle').textContent = !win ? 'Match over' : win.id == G.me ? 'You win!' : win.name + ' wins!';
  const show = rows.map((p, i) => [p, i]).filter(([, i]) => i < 5 || i == at);
  if (show.length > 5) show.splice(4, 1);
  $('.ranks').replaceChildren(...show.map(([p, i]) => rankRow(p, i)));
  $('.mine', $('.earn')).replaceChildren(...mine ? [stat(mine.score, 'bananas'), stat(mine.splats, mine.splats == 1 ? 'splat' : 'splats'),
    stat(mine.deaths, 'splatted')] : []);
  const d = G.save.data;
  const news = (G.rules?.results?.unlocks || []).map(u => [u.n, u.kind == 'skin' ? `gun:${d.load[0]}:${u.i}` : `fit:${u.i}:${d.char}`]);
  const box = $('.news');
  C(box, 'won', news.length);
  if (news.length) {
    box.replaceChildren(...news.slice(0, 3).map(([n, k]) => {
      const c = el('div', 'new'); c.append(pic(k, 232, 1), el('small', '', 'Unlocked'), el('b', '', n)); return c;
    }));
    G.audio?.play?.('levelup', { own: 1 });
  } else {
    const n = nextUnlock();
    if (n) {
      const t = el('div', 'nt'), br = el('div', 'bar'), f = el('i');
      f.style.transform = `translateX(${(n.have / n.need - 1) * 100}%)`;
      br.append(f);
      t.append(el('b', '', n.name), br, el('span', 'nc', num(n.have) + ' / ' + num(n.need) + ' ' + n.unit));
      box.replaceChildren(pic(n.key, 232, 1), t);
    } else box.replaceChildren();
  }
  $('[data-act=again]').hidden = G.online;
  makePodium(rows.slice(0, 3));
}
function again() {
  if (G.rules?.rematch) G.rules.rematch(); else play('match');
}
const WIN = { play: 'victory' }, SAD = { play: 'sad' }, IDLE = { play: 'rest' };
function makePodium(top) {
  dropPodium();
  const g = new THREE.Group(), SIZE = [[0, 3, 0], [-3.9, 1.8, .2], [3.9, 1.1, .2]], COL = ['#ffcb1f', '#ee2f78', '#2f6df6'];
  const own = [];
  const box = (w, h, d, c, x, y, z) => {
    const q = new THREE.BoxGeometry(w, h, d), m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ color: c }));
    const k = new THREE.BoxGeometry(w + .14, h + .14, d + .14);
    const ink = new THREE.Mesh(k, new THREE.MeshBasicMaterial({ color: '#1c1230', side: THREE.BackSide }));
    m.position.set(x, y, z); m.add(ink); g.add(m); own.push(m, ink);
  };
  box(15, .6, 7, '#7c3df0', 0, -.3, 0);
  const who = top.map((p, i) => {
    const [x, h, z] = SIZE[i];
    box(3.6, h, 3.4, COL[i], x, h / 2, z); box(3.7, .3, 3.5, '#fff6e6', x, h + .15, z);
    const m = showMonke(p.look);
    m.g.position.set(x, h + .3, z); m.g.rotation.y = -x * .06; m.y = h + .3; m.i = i;
    g.add(m.g);
    return m;
  });
  g.position.set(0, 52, 0);
  G.scene.add(g);
  // the first person gun hangs on the camera, and this is not the moment for it
  const hid = G.cam.children.filter(c => c.visible && !c.isLight);
  podium = { g, who, own, hid, t: 0, next: .3 };
}
function dropPodium() {
  if (!podium) return;
  for (const m of podium.who) m.drop();
  for (const c of podium.hid) c.visible = true;
  for (const m of podium.own) { m.geometry.dispose(); m.material.dispose(); }
  podium.g.removeFromParent();
  podium = null;
  if (G.cam.view) { G.cam.clearViewOffset(); G.cam.updateProjectionMatrix(); }
}
function podiumFrame(raw) {
  const q = podium;
  q.t += raw;
  for (const c of q.hid) c.visible = false;
  for (const m of q.who) {
    const t = q.t * (m.i ? 5 : 8) + m.i * 2, k = calm ? 0 : m.i == 2 ? 0 : 1;
    if (!m.anim) {
      // stand-in hop until the rigged bodies arrive
      const j = Math.abs(Math.sin(t)) * k;
      m.g.position.y = m.y + j * (m.i ? .25 : .7);
      m.g.scale.set(1 - j * .05, 1 + j * .08, 1 - j * .05);
    }
    m.tick(raw, m.i == 2 ? SAD : WIN);
  }
  if ((q.next -= raw) < 0 && !calm && q.t < 9) {
    q.next = .5;
    G.fx?.confetti?.(V((Math.random() - .5) * 12, 60, 1));
  }
  // measure only when the window changes
  if (q.w != G.W || q.h != G.H) {
    q.w = G.W; q.h = G.H;
    q.top = $('.results .gap').offsetTop; q.sh = Math.max(120, $('.results .gap').offsetHeight);
  }
  const c = G.cam, sh = q.sh;
  const a = G.W / sh, k = Math.tan(17 * Math.PI / 180), dist = Math.max(4.1 / k, 6.2 / (k * a));
  c.fov = 34; c.aspect = a;
  c.position.set(Math.sin(q.t * .25) * (calm ? 0 : 1.2), 52 + 4.8, dist);
  c.lookAt(0, 52 + 3.1, 0);
  c.setViewOffset(G.W, sh, 0, -q.top, G.W, G.H);
}

// ---------- the city behind the menus ----------
let hero = null, orbit = 0, menuCam = false;
function menuFrame(raw) {
  const c = G.cam, s = G.screen;
  orbit += raw * (calm ? 0 : .05);
  c.position.set(Math.sin(orbit) * 38, 15, Math.cos(orbit) * 38);
  c.lookAt(0, 7, 0);
  const fov = G.W < G.H ? 62 : 48;
  if (c.fov != fov || !menuCam) { c.fov = fov; c.aspect = G.W / G.H; c.updateProjectionMatrix(); menuCam = true; }
  const d = G.save.data;
  if (!hero) { hero = showMonke(d); hero.t = 0; c.add(hero.g); }
  hero.set(d);
  hero.g.visible = s == 'home';
  if (s != 'home') return;
  hero.t += raw;
  const tall = G.W < G.H, k = Math.tan(c.fov * Math.PI / 360), bob = calm ? 0 : (Math.sin(hero.t * 1.3) + 1) * .05;
  if (hero.w != G.W || hero.h != G.H || hero.n != $next.hidden) {
    // it stands in the free space: above the card on the right, or above the buttons on a phone
    hero.w = G.W; hero.h = G.H; hero.n = $next.hidden;
    const who = $('.home .who').getBoundingClientRect(), card = $next.hidden ? null : $next.getBoundingClientRect();
    const top = who.bottom + 12, low = (card ? card.top : tall ? $('.home nav').getBoundingClientRect().top : G.H - 30) - 12;
    const x = tall ? G.W / 2 : card ? (card.left + card.right) / 2 : G.W * .78;
    const px = Math.max(90, low - top);
    hero.z = Math.max(6.5, 4 * G.H / px / (2 * k));
    hero.y = (1 - 2 * low / G.H) * k * hero.z + .06;
    hero.x = (2 * x / G.W - 1) * k * c.aspect * hero.z;
  }
  hero.g.position.set(hero.x, hero.y + bob, -hero.z);
  hero.g.rotation.set(0, (tall ? 0 : -.45) + (calm ? 0 : Math.sin(hero.t * .7) * .15), calm ? 0 : Math.sin(hero.t * 1.1) * .03);
  hero.tick(raw, IDLE);
}
function leaveMenuCam() {
  menuCam = false;
  if (hero) { hero.drop(); hero = null; }
  G.cam.fov = G.save.data.set.fov; G.cam.aspect = G.W / G.H; G.cam.updateProjectionMatrix();
}

// ---------- HUD ----------
let lbT = 0, feed = [], bannerT = 0, toastT = 0, killer = null, tips = null, startP = V(), lastHp = 100, tabSig = '';
const live = () => G.rules?.ranks?.() || [...G.players.values()].filter(p => !p.dummy).sort((a, b) => b.score - a.score);
function board() {
  const l = live().filter(p => !p.dummy), at = l.indexOf(me);
  for (let i = 0; i < 5; i++) {
    const r = E.rows[i], n = i == 4 && at > 4 ? at : i, p = l[n];
    H(r.li, !p || l.length < 2);
    if (!p) continue;
    T(r.r, String(n + 1)); T(r.n, p == me ? 'You' : p.name); T(r.s, String(Math.floor(p.score)));
    H(r.c, !p.crown); C(r.li, 'me', p == me); C(r.li, 'gold', p.golden);
    const c = p == me ? '#fff' : tint(p);
    if (r.col !== c) { r.col = c; r.n.style.color = c; }
  }
  H(E.lb, l.length < 2);
  const top = l[0] == me ? null : l[0];
  T(E.my, String(Math.floor(me.score))); T(E.hi, top ? String(Math.floor(top.score)) : '');
  H(E.lead, !top || G.mode != 'match');
  B(E.myb, me.score / G.goal); B(E.hib, top ? top.score / G.goal : 0);
  // Tab: everyone
  if (E.tab._h) return;
  T($('h2', E.tab), G.mode == 'practice' ? 'Practice' : 'First to ' + G.goal);
  const sig = l.map(p => [p.id, p.score | 0, p.splats, p.deaths, p.crown]).join();
  if (sig == tabSig) return;
  tabSig = sig;
  $('ol', E.tab).replaceChildren(...l.slice(0, 12).map((p, i) => {
    const li = el('li', p == me ? 'me' : ''), n = el('span', 'nm');
    const t = el('span', '', p == me ? 'You' : p.name);
    t.style.color = p == me ? '' : tint(p);
    n.append(el('b', 'rk', i + 1), t);
    if (p.crown) n.insertAdjacentHTML('beforeend', ico('crown'));
    li.append(n, el('b', '', p.splats), el('b', '', p.deaths), el('b', 'sc', Math.floor(p.score)));
    return li;
  }));
}
const clockTxt = s => (s / 60 | 0) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function ammoOf(p) {
  let a = p.ammo?.[p.w];
  if (a && typeof a == 'object') a = a.n ?? a.mag ?? a.left;
  return typeof a == 'number' && isFinite(a) ? Math.max(0, Math.ceil(a)) : null;
}
function hudFrame(raw) {
  me = G.self();
  if (!me) return;
  const now = performance.now(), I = G.input || {};
  H(E.tab, !I.score); C(hud, 'tabbed', I.score);
  if ((lbT -= raw) < 0 || I.score && E.tab._was != I.score) { lbT = .2; board(); }
  E.tab._was = I.score;
  const match = G.mode == 'match', left = Math.max(0, G.endsAt - G.time);
  H($clock, !match);
  if (match) { T(E.clockT, clockTxt(left)); C($clock, 'hot', left < 30); }
  T(E.goal, match ? 'First to ' + G.goal : 'Practice');
  const on = G.chaos?.active, nx = G.chaos?.next;
  H(E.chaos, !on && !(nx && match));
  if (on) {
    T(E.chaosN, on.n); T(E.chaosT, on.end - G.time < 200 ? String(Math.max(0, Math.ceil(on.end - G.time))) : 'Now'); C(E.chaos, 'on', 1);
  } else if (nx && match) {
    const s = Math.max(0, Math.ceil(nx.at - G.time));
    T(E.chaosN, nx.n); T(E.chaosT, 'in ' + s); C(E.chaos, 'on', s <= 5);
  }
  // body
  const hp = Math.max(0, Math.ceil(me.hp));
  B(E.hpb, hp / me.maxHp); T(E.hpn, String(hp)); C(E.hpBox, 'low', me.alive && hp < me.maxHp * .3);
  if (hp < lastHp - 1 && !calm) kick(E.hpBox, 'hit');
  lastHp = hp;
  const car = me.alive && G.vehicles?.of?.(me.id) || null;
  B(E.fub, car ? car.fuel : me.fuel); C(hud, 'driving', car);
  // weapons
  // in a car the ammo box shows what the car can still take
  const a = car ? Math.max(0, Math.ceil(car.hp)) : ammoOf(me);
  T(E.wn, car ? car.kind[0].toUpperCase() + car.kind.slice(1) : WEAPONS[me.w]?.n || '');
  if (a == null) { if (E.am._t !== 'inf') { E.am._t = 'inf'; E.am.innerHTML = ico('inf'); } } else T(E.am, String(a));
  C(E.br, 'low', car ? car.hp < car.maxHp * .3 : a === 0);
  for (let i = 0; i < POW; i++) {
    const s = E.slots[i], k = me.load[i];
    H(s.d, !k); C(s.d, 'on', k == me.w);
    if (k) setPic(s.p, `gun:${k}:${me.look.skin | 0}`, 1);
  }
  const P = E.slots[POW], m = Math.round(clamp(me.power ? 100 : me.meter, 0, 100));
  C(P.d, 'full', m >= 100); C(P.d, 'has', me.power); C(P.d, 'on', !!me.power && me.w == me.power);
  if (P.v !== m) { P.v = m; P.m.style.transform = `scaleY(${m / 100})`; }
  if (me.power) setPic(P.p, `gun:${me.power}:0`, 1);
  // messages
  if (bannerT && now > bannerT) { bannerT = 0; H(E.banner, true); }
  if (toastT && now > toastT) { toastT = 0; H(E.toast, true); }
  while (feed.length && now > feed[0].t) feed.shift().e.remove();
  // what E does here
  const h = me.alive && !I.score ? G.ui.hint || nearby() : null;
  H(E.hint, !h);
  if (h) { T(E.hintK, h.key || 'E'); T(E.hintT, h.text || h); }
  // waiting to come back
  H(E.dead, me.alive); H($low, !me.alive); H(E.banner, !me.alive || !bannerT);
  if (!me.alive) {
    const s = Math.max(0, me.respawnAt - G.time);
    T(E.ds, s > .05 ? 'Back in ' + Math.ceil(s) : 'Here we go');
  } else killer = null;
  if (tips) tipFrame(I);
}
let rideT = 0, $clock, $low, $next;
function kick(e, c) { e.classList.remove(c); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add(c))); }
function nearby() {
  if (G.vehicles?.of?.(me.id)) {
    rideT ||= performance.now();
    return performance.now() - rideT < 4000 ? 'Get out' : null;
  }
  rideT = 0;
  for (const v of G.vehicles?.list || []) {
    const p = v.p || v.pos;
    if (p && !v.driver && !v.dead && p.distanceToSquared(me.p) < 20) return v.kind == 'chopper' ? 'Fly' : 'Drive';
  }
  return null;
}
function tipFrame(I) {
  if (tips.move && me.p.distanceToSquared(startP) > 16) done('move');
  if (tips.fling && I.flingHit) done('fling');
  if (tips.fire && I.fireHit) done('fire');
}
function done(k) {
  delete tips[k];
  E.tipEl[k].classList.add('bye');
  setTimeout(() => { E.tipEl[k].hidden = true; }, 350);
  if (!Object.keys(tips).length) { tips = null; G.save.data.taught = true; G.save.write(); setTimeout(() => H(E.tips, true), 360); }
}
function splat({ id, by, w, head }) {
  const a = G.players.get(by), b = G.players.get(id);
  if (!b) return;
  if (id == G.me) {
    killer = by;
    T(E.dt, by == G.me || !a ? 'Splatted' : 'Splatted by');
    T(E.dn, by == G.me || !a ? 'Your own fault' : a.name);
    E.dn.style.color = a && by != G.me ? tint(a) : '#fff';
    E.dk.querySelector('canvas')?.remove();
    if (a && WEAPONS[w]) E.dk.append(pic(`gun:${w}:0`, 116, 1));
  }
  const li = el('li', id == G.me || by == G.me ? 'me' : ''), N = p => {
    const s = el('span', 'nm', p.id == G.me ? 'You' : p.name);
    if (p.id != G.me) s.style.color = tint(p);
    return s;
  };
  if (a && a != b) li.append(N(a));
  if (WEAPONS[w]) li.append(pic(`gun:${w}:0`, 116, 1));
  if (head) li.insertAdjacentHTML('beforeend', ico('head'));
  li.append(N(b));
  E.feed.append(li);
  feed.push({ e: li, t: performance.now() + 5000 });
  if (feed.length > 4) feed.shift().e.remove();
}
function toast(t, c) {
  T(E.toast, String(t)); E.toast.style.color = c || '';
  H(E.toast, false); toastT = performance.now() + 2200;
  if (!calm) kick(E.toast, 'in');
}
function banner(t, sub) {
  T(E.banner.firstChild, String(t)); T(E.banner.lastChild, sub ? String(sub) : ''); H(E.banner.lastChild, !sub);
  H(E.banner, false); bannerT = performance.now() + 2600;
  if (!calm) kick(E.banner, 'in');
}
function started({ mode }) {
  for (const f of feed) f.e.remove();
  feed = []; bannerT = toastT = 0; killer = null; lbT = 0; lastHp = 100; tabSig = '';
  H(E.banner, true); H(E.toast, true); H(E.dead, true); H(E.hint, true);
  leaveMenuCam();
  me = G.self();
  const d = G.save.data;
  tips = null;
  if (!d.taught && !d.matches && !G.input?.touch) {
    tips = { move: 1, fling: 1, fire: 1 };
    for (const k in tips) { E.tipEl[k].hidden = false; E.tipEl[k].classList.remove('bye'); }
    startP.copy(me?.p || V());
    // spawning moves you, so measure from where you land
    setTimeout(() => { if (G.self()) startP.copy(G.self().p); }, 400);
  }
  H(E.tips, !tips);
  if (mode == 'match') banner('First to ' + G.goal, 'Splat monkes, grab bananas');
}

// ---------- module ----------
export function init(g) {
  G = g;
  menu = $('#menu'); hud = $('#hud');
  build();
  $clock = E.clock; $low = $('.h-low'); $next = $('.next');
  document.body.classList.toggle('touch', !!G.input?.touch);
  const d = G.save.data;
  if (!okName(d.nameIx)) roll(); else d.name = nameOf(d.nameIx);
  G.ui = { toast, banner, back, hint: null, nameOf, NAMES, get killer() { return killer; } };
  menu.addEventListener('click', onClick);
  addEventListener('keydown', onKey, true);
  addEventListener('pointerdown', () => { keys = false; }, true);
  sounds();
  applySet('vol');
  G.on('screen', ({ s }) => onScreen(s));
  G.on('started', started);
  G.on('die', splat);
  G.on('net', e => setTimeout(onNet, 0, e));
}
export function reset(g, mode) {
  for (const f of feed) f.e.remove();
  feed = []; tips = null; G.ui.hint = null;
  dropPodium();
  if (mode == 'menu') { botsOn = false; H(E.tips, true); }
}
let netT = 0;
export function update(g, dt) {
  const raw = G.raw;
  snapSome();
  // alone, a menu really pauses the game
  if (G.screen && G.screen != 'results' && !G.online && G.mode != 'menu' && G.phase == 'play') G.freeze = Math.max(G.freeze, .1);
  if (G.mode == 'menu') menuFrame(raw);
  else if (podium && G.screen == 'results') podiumFrame(raw);
  else if (!G.screen) hudFrame(raw);
  if (G.screen == 'results') T(E.nextin, 'Next match in ' + (G.rules?.results?.next ?? 0));
  if ((netT -= raw) < 0 && G.mode != 'menu') { netT = .3; netLook(); }
}
