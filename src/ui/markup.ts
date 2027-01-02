// The HTML of every menu page (HTML) and of the HUD (HUD), as strings. ui/build.ts puts them into the page once and
// then looks elements up by id and class, so a renamed id or class must be changed there too.

import * as options from '../options.ts';
import * as res from '../results.ts';
import { icon } from '../icons.ts';
import { NAMEBOX } from '../names.ts';
import { HALL, MODES, PICKS, RANKED, SLIDES, TIPS, WHO, tag } from './tables.ts';
import { ARROWS, bar, cap, ico } from './dom.ts';

const picks = (k) => {
  const [, n, l] = PICKS.find((p) => p[0] == k);
  return `<div class="seg" role="group" aria-label="${n}"><span>${n}</span><div>${l.map(([v, t]) => `<button data-pick="${k}" data-v="${v}"${TIPS[k + ' ' + v] ? ` data-tip="${TIPS[k + ' ' + v]}"` : ''}>${t}</button>`).join('')}</div></div>`;
};
export const PLUS = icon('plus');
const HARD = `${icon('flame')}Hardcore`;
const GEAR = icon('gear');
const PAD = {
  mouse:
    '<svg viewBox="0 0 200 170" aria-hidden="true"><path d="M100 30C100 8 128 22 128 2" fill="none" stroke="#1c1230" stroke-width="8" stroke-linecap="round"/><rect x="54" y="30" width="92" height="132" rx="46" fill="#fff" stroke="#1c1230" stroke-width="8"/><path d="M58 84V76a42 42 0 0 1 42-42v50z" fill="#ee2f78"/><path d="M54 88h92M100 32v56" stroke="#1c1230" stroke-width="8"/><rect x="90" y="50" width="20" height="34" rx="10" fill="#ffcb1f" stroke="#1c1230" stroke-width="7"/></svg>',
  trackpad:
    '<svg viewBox="0 0 200 170" aria-hidden="true"><path d="M34 10h132a10 10 0 0 1 10 10v62H24V20a10 10 0 0 1 10-10z" fill="#2f6df6" stroke="#1c1230" stroke-width="8" stroke-linejoin="round"/><path d="M24 82h152l18 70a8 8 0 0 1-8 10H14a8 8 0 0 1-8-10z" fill="#fff" stroke="#1c1230" stroke-width="8" stroke-linejoin="round"/><path d="M40 97h120M36 110h128" stroke="#1c1230" stroke-width="7" stroke-dasharray="13 8"/><path d="M73 124h54l6 26H67z" fill="#ee2f78" stroke="#1c1230" stroke-width="7" stroke-linejoin="round"/></svg>',
};
// one line of the settings with a slider, and one with a switch
const tip = (t) => (t ? ` data-tip="${t}"` : '');
const slide = (k, t?) => {
  const [, n, a, b, s] = SLIDES.find((q) => q[0] == k);
  return `<label class="slide"${tip(t)}><span>${n}</span><input type="range" data-set="${k}" min="${a}" max="${b}" step="${s}"><output></output></label>`;
};
const tog = (k, n, t?) =>
  `<label class="slide tog"${tip(t)}><span>${n}</span><input type="checkbox" role="switch" data-set="${k}"></label>`;
const SECRET =
  '<form class="secret"><input aria-label="Secret code" placeholder="Secret code" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go"></form><div class="allopen" hidden><span>All unlocked</span><button type="button" data-act="lockall" data-snd="press">Turn off</button></div>';
const group = (n, ...rows) => `<div class="sliders cfg-group"><h3>${n}</h3>${rows.join('')}</div>`;

const CODE = (id) =>
  `<form class="codes"><input ${id} aria-label="Room code" placeholder="Code" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button class="btn white" type="submit" data-snd="start">Join</button></form>`;
// the tiles are out of sight at first: lazy, so they do not hold up the menu. main.ts fetches them once it stands
const art = (k) => `<img src="art/${k}.webp" alt="" loading="lazy" draggable="false">`;
export const HTML = `
<section class="screen home" data-s="home" hidden>
  <div id="bar"><h1 class="logo">Monke <br>Madness</h1>
    <nav class="nav">${[
      ['home', 'Play'],
      ['locker', 'Locker'],
      ['road', 'Rewards'],
      ['rank', 'Rank'],
    ]
      .map(([k, n]) => `<button data-act="${k}" data-to="${k}" data-snd="open">${n}</button>`)
      .join('')}</nav>
    <button class="bunch" data-act="road" data-snd="open" data-tip="Bananas you won. Spend them here">${ico('banana')}<b></b></button>
    <div class="who"><div class="myid"><button class="myrank" data-act="rank" data-snd="open"></button>${NAMEBOX}<button class="roll" data-act="roll" aria-label="Roll a new name" data-tip="Random name">${ico('dice')}</button></div>
      <button class="btn ink sq dn-homebtn" data-act="den" data-snd="open" aria-label="Hideout" data-tip="Your hideout"><svg viewBox="0 0 24 24" aria-hidden="true" stroke="#1c1230" stroke-width="1.6" stroke-linejoin="round"><path d="M10.5 13h3l1 10h-5z" fill="#e0a463"/><path d="M5 9h14v7H5z" fill="#ffcb1f"/><path d="M3 10l9-8 9 8z" fill="#ee2f78"/><path d="M10 16v-3a2 2 0 0 1 4 0v3z" fill="#1c1230"/></svg></button>
      <button class="btn ink sq gear" data-act="settings" data-to="settings" data-snd="open" aria-label="Settings">${GEAR}</button></div></div>
  <div class="tiles" hidden><div class="tmain">${Object.entries(MODES)
    .map(
      ([k, [n, t]]) =>
        `<button class="mode" data-act="mode" data-mode="${k}" data-snd="equip" data-tip="${t}">${art(k)}<em${RANKED.includes(k) ? '' : ' class="no"'}>${tag(k)}</em><span><b>${n}</b></span></button>`,
    )
    .join('')}</div><div class="tkinds">${Object.entries(options.KINDS)
    .map(
      ([k, { name, text }]) =>
        `<button class="mode" data-act="mode" data-mode="match" data-kind="${k}" data-snd="equip" data-tip="${text}">${art(k)}<span><b>${name}</b></span></button>`,
    )
    .join('')}</div></div>
  <div class="above" aria-hidden="true" hidden></div>
  <div class="corner">${SECRET}
    <button class="next" data-act="road" data-snd="open" data-tip="Next unlock"></button></div>
  <aside class="side"><button class="mode now" data-act="modes" data-snd="open"><img alt="" draggable="false"><em></em><span><b></b><small></small></span><i>Change</i></button>
    <div class="seg with" role="group" aria-label="Play with"><div>${Object.entries(WHO)
      .map(([k, n]) => `<button data-act="who" data-who="${k}" data-tip="${TIPS['who ' + k]}">${n}</button>`)
      .join('')}</div></div>
    ${picks('bots')}<button class="mapb" type="button" data-act="maps" data-snd="open"></button><div class="zh-chip" hidden></div>${CODE('id="code"')}
    <div class="status" role="status"><p id="netmsg"></p><button class="btn white" data-act="refresh" data-snd="start" hidden>Refresh</button></div>
    <div class="gorow"><button class="btn yel big" data-act="go" data-snd="start">Play</button><button class="btn ink sq optb" data-act="opts" data-snd="open" aria-label="Match settings">${ico('dials')}</button></div><div class="opts" role="group" aria-label="Match settings" hidden></div></aside>
</section>
${Object.entries(HALL)
  .map(
    ([s, k]) =>
      `<section class="screen join" data-s="${s}" hidden><header class="top"><button class="btn white" data-act="back" data-snd="back">Leave</button><h2>${k == 'match' ? 'Lobby' : MODES[k][0]}</h2></header></section>`,
  )
  .join('')}
<div id="room" hidden><div class="floor"></div><ul class="dancers" aria-hidden="true"></ul>
  <div class="rcode"><div><span class="lab">Room code</span><b class="roomcode"></b></div><button class="btn white" data-act="copy">${ico('copy')}<span class="copytxt">Copy link</span></button></div>
  <aside class="side"><ul class="crew"></ul><div class="blk" role="status" hidden></div>
    <div class="lset"><button class="mapb" type="button" data-act="maps" data-snd="open"></button><div class="withbots"><span>Bots</span><div class="seg" role="group" aria-label="Bots">${[['', 'Off'], ...PICKS.find((p) => p[0] == 'bots')[2]].map(([v, n]) => `<button type="button" data-lbots="${v}" data-snd="press">${n}</button>`).join('')}</div></div></div>
    <p class="hcmark" hidden>${HARD}</p><p class="rsay" role="status"></p>
    <div class="gorow"><button class="btn yel big" data-act="enter" data-snd="start">Start</button><button class="btn ink sq optb" data-act="opts" data-snd="open" aria-label="Match settings">${ico('dials')}</button></div><div class="opts" role="group" aria-label="Match settings" hidden></div></aside></div>
<div id="maps" role="dialog" aria-label="Map" hidden><div class="sheet"><header class="top"><h2>Map</h2><button class="btn sq gl-x" type="button" data-act="nomap" data-snd="back" aria-label="Close">${icon('cross')}</button></header>
  ${picks('size')}
  <div class="scroll"><div class="maps"></div></div></div></div>
<section class="screen pad" data-s="pad" hidden>
  <header class="top"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Mouse or trackpad?</h2></header>
  <div class="duo"><button class="tile yel" data-act="mouse" data-snd="start">${PAD.mouse}<b>Mouse</b></button>
    <button class="tile cyan" data-act="trackpad" data-snd="start">${PAD.trackpad}<b>Trackpad</b></button></div>
</section>
<section class="screen panel settings" data-s="settings" hidden>
  <header class="top"><button class="btn white" data-act="back" data-snd="back">Back</button><h2>Settings</h2></header>
  <div class="scroll"><div class="cols cfg">${[
    group(
      'Controls',
      picks('pad'),
      slide('sens'),
      picks('aim'),
      tog('autofire', 'Auto fire', 'Shoots when your aim is on somebody'),
      tog('invert', 'Invert up and down'),
      '<button class="btn ink cfk-open" data-act="keys" data-snd="open">Keys</button>',
    ),
    group(
      'Picture',
      picks('quality'),
      slide('fov', 'How much you see at once'),
      slide('freeze', 'A tiny stop when a hit lands, offline only'),
      slide('shake'),
      tog('blood', 'Blood', 'Red drops, only on your screen'),
    ),
    group('Sound', slide('vol'), slide('music')),
    group('Game', picks('bots'), tog('chat', 'Quick chat', 'Short lines and stickers')),
    group('Accessibility', picks('blind'), picks('big'), tog('calm', 'Less motion', 'Calmer screens and effects')),
  ].join('')}</div>
    <div class="cfk" hidden><div class="cfk-top"><h3>Keys</h3><button class="btn ink cfk-reset" type="button">Reset</button><button class="btn yel" data-act="keysdone" data-snd="back">Done</button></div><dl class="keys"></dl></div></div>
</section>
<section class="screen panel pause" data-s="pause" hidden>
  <div class="scroll"><div class="pcols"><div class="pmain"><h2>Paused</h2><p class="goeson" hidden>The game goes on</p>
    <div id="pcode" hidden><div><span class="lab">Room code</span><b class="roomcode"></b></div><button class="btn white" data-act="copy">${ico('copy')}<span class="copytxt">Copy link</span></button></div>
    <button class="btn yel big" data-act="resume" data-snd="start">Resume</button>
    <button class="btn white" data-act="locker" data-snd="open">Locker</button>
    <button class="btn white" data-act="settings" data-snd="open">Settings</button>
    <button class="btn white" data-act="restart" data-snd="start" hidden>Restart</button>
    <button class="btn white" data-act="leave" data-snd="back">Leave</button><p class="leaving" hidden></p></div>
    <div class="people" hidden><h3>Players</h3><ul class="plist"></ul><div class="blk" role="status" hidden></div></div>
    <div class="toys" hidden><h3>Weapons</h3><div class="gungrid"></div>
      <h3>Chaos</h3><div class="chips"></div>
      <h3>Arena</h3><div class="row"><label class="slide tog"><span>Sparring bots</span><input type="checkbox" role="switch" id="bots"></label>
      <button class="btn white" data-act="resetarena" data-snd="start">Reset arena</button></div></div></div></div>
</section>
${res.HTML}
<section class="screen locker" data-s="locker" hidden></section>`;

export const HUD = `
<div class="h-tl"><ol id="lb" class="box"></ol></div>
<div class="h-top"><div class="box goal"><div class="gt"><span class="gc"></span><span class="lead">${ico('crown')}<b id="hi"></b></span>
  <span class="mine">${ico('banana')}<b id="my"></b><small class="gn"></small></span></div><div class="bar"><i id="hib"></i><i id="myb"></i></div></div>
  <div class="h-duel" hidden>${[0, 1].map(() => '<div class="box fighter"><span class="face"></span><div><span class="nr"><i></i><span class="nm"></span></span><span class="pips"><i></i><i></i><i></i><i></i><i></i></span></div><div class="bar"><i></i></div></div>').join(`<div class="box dclock"><b></b></div>`)}</div>
  <div id="banner" hidden><b></b><span></span></div></div>
<div class="h-tr"><div id="roomtag" class="box" hidden><span>Room code</span><b></b></div><div id="clock" class="box">${ico('clock')}<b></b></div><div id="chaos" class="box"><span></span><b></b></div><div class="box hcmark" hidden>${HARD}</div><ul id="feed"></ul></div>
<div id="count" hidden><span></span><b></b></div>
<div id="dead" hidden><b class="dt"></b><div class="dk"><span class="dn"></span></div><b class="ds"></b></div>
<div class="h-low"><div id="hint" hidden><kbd></kbd><b></b></div><div id="toast" hidden></div><div id="ride" hidden></div><div id="tips" hidden><span data-tip="move">${['W', 'A', 'S', 'D'].map(cap).join('')}<b>Move</b></span>
  <span data-tip="look">${ARROWS.map(cap).join('')}<b>Look</b></span><span data-tip="fly">${cap('Space')}<b>Hold to fly</b></span><span data-tip="zoom"><b></b></span><span data-tip="fling">${cap('F')}<b>Fling</b></span><span data-tip="fire">${cap('lmb')}<b>Fire</b></span>${['reload', 'swap', 'score', 'chat', 'emote'].map((k) => `<span data-tip="${k}"></span>`).join('')}</div></div>
<div class="h-bl box"><div>${ico('heart', 'hp')}${bar('hpb', 'white')}<b id="hpn"></b></div><div>${ico('flame', 'fuel')}${ico('bolt', 'boost')}${bar('fub', 'cyan')}<b></b></div></div>
<div class="h-bm"></div>
<div class="h-ab" hidden>${[
  ['dash', 'slide', 'Dash', '<path d="M3 5l8 7-8 7M12 5l8 7-8 7"/>'],
  ['swarm', 'zoom', 'Missiles', '<path d="M12 2c3 3 4 6 4 10v3H8v-3c0-4 1-7 4-10zM8 12l-3 5h3M16 12l3 5h-3M12 18v4"/>'],
]
  .map(
    (a) =>
      `<div data-a="${a[0]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${a[3]}</svg><b>${a[2]}</b><i></i></div>`,
  )
  .join('')}</div>
<div class="h-br box"><span id="wn"></span><div>${ico('car')}<b id="am"></b><b id="res" hidden></b></div></div>
<div id="tab" class="box" hidden><h2></h2><div class="thead"><span>Monke</span><span>Kills</span><span>Deaths</span><span>Bananas</span></div><ol></ol></div>`;
