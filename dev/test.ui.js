// Screens, HUD, locker, save file and sounds, driven by real clicks and keys.
// node dev/test.ui.js [part ...] [shots=folder]
// parts: menus even hud touch duel rounds block ride flow practice lost save secret road ranks locker fire hero sound backdrop (all by default)
const boot = require('./run.js');
const args = process.argv.slice(2),
  shots = args.find((a) => a.startsWith('shots='))?.slice(6);
const parts = args.filter((a) => !a.includes('=')),
  want = (k) => !parts.length || parts.includes(k);
let bad = 0;
// a run that stops half way is a failure too
const run = async (o, f) => {
  let done = false;
  await boot(o, async (...a) => {
    await f(...a);
    done = true;
  });
  if (!done) {
    bad++;
    console.log('FAIL  the run stopped early');
  }
};
const ok = (name, pass, note = '') => {
  if (!pass) bad++;
  console.log(
    (pass ? 'pass  ' : 'FAIL  ') + name + (pass || note === '' ? '' : '  ' + JSON.stringify(note).slice(0, 700)),
  );
};

// the last three are 1366, 1280 and 1024 wide windows at 150 percent zoom
const ROUND = [
  [800, 450],
  [1000, 600],
  [1366, 768],
  [1024, 768],
  [683, 400],
  [390, 844],
  [1920, 1080],
];
const SIZES = [
  [1920, 1080],
  [1708, 960],
  [1366, 768],
  [1024, 600],
  [844, 390],
  [390, 844],
  [911, 512],
  [853, 480],
  [683, 400],
];

// things on screen that touch each other, leave the window or are cut off
function check() {
  const W = innerWidth,
    H = innerHeight,
    out = [];
  const seen = (e) => e.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true });
  const sheet = document.querySelector('#maps:not([hidden])'),
    roots = sheet
      ? [sheet]
      : [
          ...document.querySelectorAll('#menu>:not([hidden])'),
          ...document.querySelectorAll('#hud:not([hidden]),#overlay:not([hidden]),#touch:not([hidden])'),
        ];
  const open = sheet ? 1 : document.querySelectorAll('#menu>:not([hidden])').length;
  if (open > 1) out.push('screens open ' + open);
  const name = (e) =>
    (e.id ? '#' + e.id : (e.className?.baseVal ?? '.' + [...e.classList].join('.'))) +
    ':' +
    (e.textContent || '').trim().slice(0, 18);
  const items = [];
  for (const r of roots)
    for (const e of r.querySelectorAll(
      'button,input,kbd,.box,.pic,h1,h2,h3,p,b,small,label,li,.nm,.lab,.myname,.roomcode,.tag,#toast,#hint,#dead,#banner,.sl,.ico,.nc,.news',
    )) {
      if (!seen(e) || e.closest('.dancers')) continue; // those stand shoulder to shoulder on the stage
      let b = e.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      // the road is longer than the window on purpose
      const scroll = e.closest('.crew,.scroll,.cards,.join,.tiles,.road'),
        rail = e.closest('.rail,.gl-season ol')?.getBoundingClientRect();
      if (rail && (b.left < rail.left + 1 || b.right > rail.right - 1)) continue;
      const text = [...e.childNodes].some((n) => n.nodeType == 3 && n.textContent.trim());
      if (text && e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).textOverflow != 'ellipsis')
        out.push('text cut ' + name(e));
      if (text) {
        const g = document.createRange();
        g.selectNodeContents(e);
        const t = g.getBoundingClientRect(),
          p = e.parentElement.getBoundingClientRect();
        if (t.width > p.width + 2 && !e.classList.contains('nm')) out.push('text wider than its box ' + name(e));
      }
      if ((b.left < -1 || b.right > W + 1) && !e.closest('.tabs,.ex-parts')) out.push('off the side ' + name(e));
      if (!scroll && (b.top < -1 || b.bottom > H + 1)) out.push('off the top or bottom ' + name(e));
      if (scroll && scroll.scrollWidth > scroll.clientWidth + 1 && getComputedStyle(scroll).overflowX != 'hidden')
        out.push('scrolls sideways ' + name(scroll));
      if (scroll) {
        const c = scroll.getBoundingClientRect();
        b = { left: b.left, right: b.right, top: Math.max(b.top, c.top), bottom: Math.min(b.bottom, c.bottom) };
        // a heading that stays in sight covers the cards that pass under it, and a list in the list cuts off its own
        if (!e.closest('.sect'))
          for (const q of scroll.querySelectorAll('.sect')) {
            const s = q.getBoundingClientRect();
            if (s.top <= c.top + 2) b.top = Math.max(b.top, s.bottom);
          }
        const own = e.closest('.picks,.gungrid')?.getBoundingClientRect();
        if (own) {
          b.top = Math.max(b.top, own.top);
          b.bottom = Math.min(b.bottom, own.bottom);
        }
        if (b.bottom - b.top < 2) continue;
      }
      const shell = e.parentElement
          .closest('.box,.btn,.card,.tile,.next,.gun,.tag,#dead,#hint,#toast')
          ?.getBoundingClientRect(),
        own = e.getBoundingClientRect();
      if (shell && (own.right > shell.right + 1 || own.left < shell.left - 1 || own.bottom > shell.bottom + 1))
        out.push('sticks out of its box ' + name(e));
      // a button keeps clear of the edge of the box it stands in, its thick shadow included
      if (e.matches('button')) {
        const s = getComputedStyle(e),
          deep = s.boxShadow.includes('inset') ? 0 : Math.max(0, +(s.boxShadow.match(/ 0px (\d+)px 0px/)?.[1] || 0));
        let q = e.parentElement;
        while (
          q &&
          q != document.body &&
          (getComputedStyle(q).backgroundColor == 'rgba(0, 0, 0, 0)' || q.matches('.scroll,.screen'))
        )
          q = q.parentElement;
        if (q && q != document.body && deep) {
          const c = q.getBoundingClientRect(),
            under = c.bottom - own.bottom - deep,
            over = own.top - c.top;
          if (c.width < W - 4 && under > -10 && under < 4 && over >= 0)
            out.push(`on the edge ${Math.round(under)} ${name(e)}`);
        }
      }
      if (e.matches('button') && r.id != 'touch' && e.getBoundingClientRect().height < 30)
        out.push('tiny button ' + name(e));
      items.push([e, b]);
    }
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) {
      const [a, p] = items[i],
        [b, q] = items[j];
      if (a.contains(b) || b.contains(a) || (a.closest('.sect') && b.closest('.sect'))) continue;
      // a number sits on its weapon picture on purpose
      if (a.closest('.sl,.slot') && a.closest('.sl,.slot') == b.closest('.sl,.slot')) continue;
      // and so do the lock and the tick on the road
      if (a.closest('.rw') && a.closest('.rw') == b.closest('.rw') && (a.closest('.mk') || b.closest('.mk'))) continue;
      const x = Math.min(p.right, q.right) - Math.max(p.left, q.left),
        y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
      if (x > 1.5 && y > 1.5) out.push(`overlap ${name(a)} / ${name(b)} ${x | 0}x${y | 0}`);
    }
  // every field says what goes in it, readable, and has a name for screen readers
  for (const e of document.querySelectorAll('input,textarea,select')) {
    if (!seen(e) || !e.getBoundingClientRect().width) continue;
    if (!e.getAttribute('aria-label') && ![...(e.labels || [])].some((l) => l.textContent.trim()))
      out.push('no label ' + name(e));
    if (/range|checkbox/.test(e.type)) continue;
    const s = getComputedStyle(e, '::placeholder'),
      x = document.createElement('canvas').getContext('2d'),
      c = getComputedStyle(e);
    if (!e.placeholder.trim()) {
      out.push('no placeholder ' + name(e));
      continue;
    }
    x.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    if (x.measureText(e.placeholder).width > e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 1)
      out.push('placeholder cut ' + name(e));
    const lum = (t) => {
      const [r, g, b] = t
        .match(/[\d.]+/g)
        .map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    };
    const a = lum(s.color),
      b = lum(c.backgroundColor);
    if (Math.max(a, b) / Math.min(a, b) < 4.5) out.push('faint placeholder ' + name(e));
  }
  // nothing may touch the round window of the scope
  const ring = document.querySelector('#lens:not([hidden]) g circle')?.getBoundingClientRect();
  if (ring)
    for (const e of document.querySelectorAll('#hud .box,#hud .sl,#tips span,#ride span,#toast,#hint,#banner')) {
      const b = e.getBoundingClientRect(),
        R = ring.width / 2,
        x = ring.left + R,
        y = ring.top + R;
      if (
        b.width &&
        seen(e) &&
        Math.hypot(x - Math.min(Math.max(x, b.left), b.right), y - Math.min(Math.max(y, b.top), b.bottom)) < R * 1.08
      )
        out.push('touches the scope ' + name(e));
    }
  const m = document.querySelector(
    '.home:not([hidden]),.results:not([hidden]),.pause:not([hidden]) .scroll,.settings:not([hidden]) .scroll',
  );
  if (m && m.scrollWidth > m.clientWidth + 1) out.push('wider than the window');
  return [...new Set(out)];
}
// buttons and fields: the same height in one row, big enough, one line, nothing cut, and the main one on screen
function uneven() {
  const out = new Set(),
    name = (e) => (e.textContent.trim() || e.placeholder || e.getAttribute('aria-label') || e.className).slice(0, 18);
  const l = [...document.querySelectorAll('#menu>:not([hidden]) :is(button,input,.myname),#touch:not([hidden]) button')]
    .filter((e) => e.offsetWidth && !/range|checkbox/.test(e.type))
    .map((e) => [e, e.getBoundingClientRect()])
    // scrolled out of its list: not to be seen
    .filter(([e, r]) => {
      const c = e.closest('.cards')?.getBoundingClientRect(),
        y = (r.top + r.bottom) / 2;
      return !c || (y > c.top && y < c.bottom);
    });
  for (const [a, r] of l) {
    if (a.matches('button,input') && Math.min(r.width, r.height) < 39.5)
      out.add(`small ${name(a)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (!a.matches('.holdfill,.myname,.gl-season button') && a.scrollWidth > a.clientWidth + 1)
      out.add('cut ' + name(a));
    // pictures with a name under them may take two lines and stand in a grid of their own
    if (
      a.matches('.card,.slot,.gun,.next,.tile,.rw,.mcard,.mode,.gl-season button') ||
      a.querySelector(':scope>small') ||
      a.closest('#touch')
    )
      continue;
    const g = document.createRange();
    g.selectNodeContents(a);
    const mid = [...g.getClientRects()].filter((q) => q.width > 1).map((q) => (q.top + q.bottom) / 2);
    if (Math.max(...mid) - Math.min(...mid) > 8) out.add('two lines ' + name(a));
    if (a.matches('.btn.yel.big') && !a.closest('.home, .results:not(.s2)') && r.bottom > innerHeight + 1)
      out.add('main button off the screen ' + name(a));
    for (const [b, q] of l) {
      if (
        b === a ||
        a.closest('.nav') ||
        b.matches('.card,.slot,.gun,.next,.tile,.rw,.mcard,.mode') ||
        a.closest('.rcode') ||
        q.left < r.right - 1 ||
        q.left - r.right > 60
      )
        continue;
      if (Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) < Math.min(r.height, q.height) / 2) continue;
      if (Math.abs(r.height - q.height) > 2 || Math.abs(r.top - q.top) > 2)
        out.add(`${name(a)} ${Math.round(r.height)} next to ${name(b)} ${Math.round(q.height)}`);
    }
  }
  return [...out];
}
const tick = (p, n = 3) =>
  p.evaluate(
    (n) =>
      new Promise((r) => {
        const f = () => (n-- > 0 ? requestAnimationFrame(f) : r());
        f();
      }),
    n,
  );
const screen = (p) => p.evaluate(() => G.screen);

// what a busy match puts in the HUD all at once
function busy(mode) {
  const me = G.self();
  me.meter = 60;
  me.score = 88;
  me.hp = 84;
  me.ammo[me.w] = 212;
  let i = 0;
  for (const q of G.players.values())
    if (q != me) {
      q.score = 99 - i++ * 7;
      q.crown = i == 1;
      q.name = 'Cosmic Dumpling';
    }
  G.chaos.active = null;
  G.chaos.next = { k: 'nuke', n: 'Golden banana rain', at: G.time + 12 };
  const ids = [...G.players.keys()].filter((k) => k != G.me);
  for (let k = 0; k < 4; k++)
    G.local('die', {
      id: ids[k % ids.length] ?? G.me,
      by: ids[(k + 1) % ids.length] ?? G.me,
      w: 'boomerang',
      head: true,
      p: [0, 1, 0],
      dir: [0, 1, 0],
      f: 0,
    });
  for (const q of G.players.values()) q.alive = true;
  // below the goal again, or the match would end
  window.setScores = () => {
    let i = 0;
    for (const q of G.players.values()) q.score = q == G.self() ? 88 : 99 - i++ * 7;
  };
  setScores();
  G.ui.toast('Cosmic Dumpling has the Golden Banana', '#ffcb1f');
  G.ui.banner(mode == 'dead' ? '' : 'You got the Golden Banana', '+1 a second');
  G.ui.hint = mode == 'dead' ? null : 'Drive';
}

// stop drawing the city while boxes are measured: this machine has no graphics card
const noDraw = async (p) => {
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
  await p.evaluate(() => {
    const r = G.gl.render.bind(G.gl);
    window.draw = false;
    G.gl.render = (s, c) => {
      if (draw || (s !== G.scene && !s.background)) r(s, c);
    };
  });
};
const looker =
  (p, sizes, tag = '') =>
  async (name) => {
    const all = [];
    for (const [w, h] of sizes) {
      await p.setViewportSize({ width: w, height: h });
      await tick(p, 3);
      const r = await p.evaluate(check);
      if (r.length) all.push([w + 'x' + h, ...r.slice(0, 5)]);
      if (!shots) continue;
      await p.evaluate(() => {
        draw = true;
      });
      await tick(p, 2);
      await p.screenshot({ path: `${shots}/${(tag + name).replace(/\W+/g, '_')}-${w}x${h}.png` });
      await p.evaluate(() => {
        draw = false;
      });
    }
    ok(`nothing overlaps: ${tag}${name}`, !all.length, all);
  };
// everything opened: nothing is locked and nothing new turns up in between
const allOpen = (p) =>
  p.evaluate(() => {
    G.save.data.all = true;
    G.setScreen('home');
  });
const openScreen = (p, s) => p.evaluate((s) => G.setScreen(s), s);

async function menus() {
  await run({ w: 1366, h: 768 }, async (p, er) => {
    await noDraw(p);
    const look = looker(p, SIZES);
    await look('home');
    for (const w of ['online', 'friends']) {
      await p.evaluate((w) => document.querySelector(`[data-who=${w}]`).click(), w);
      await look('home ' + w);
    }
    await p.evaluate(() => document.querySelector('.codes .btn').click());
    await look('home note');
    await p.evaluate(() => document.querySelector('[data-act=modes]').click());
    await look('modes');
    for (const m of ['duel', 'horror', 'zombie', 'practice']) {
      await p.evaluate((m) => document.querySelector(`.tiles [data-mode=${m}]`).click(), m);
      await look('mode ' + m);
    }
    await p.evaluate(() => {
      document.querySelector('.tiles [data-mode=match]').click();
      document.querySelector('.home [data-act=maps]').click();
    });
    await look('maps');
    await p.evaluate(() => document.querySelector('[data-act=nomap]').click());
    await openScreen(p, 'rank');
    await look('rank');
    // lobbies of every kind
    await p.evaluate(() => {
      Object.defineProperty(G.net, 'room', { configurable: true, get: () => window.fakeRoom || null });
      Object.defineProperty(G.net, 'code', { configurable: true, get: () => (window.fakeRoom ? 'WQMWK' : '') });
      window.lobby = (n, o) => {
        const s = o.duel ? 'duel' : o.kind || 'join';
        window.fakeRoom = {
          random: false,
          duel: false,
          host: true,
          bots: true,
          level: 'medium',
          people: Array.from({ length: n }, (x, i) => ({
            id: 'p' + i,
            me: !i,
            host: i == (o.host === false ? 1 : 0),
            name: 'Cosmic Dumpling 2',
            look: { char: i % 4, fit: i % 6 },
          })),
          ...o,
        };
        G.setScreen('home');
        G.setScreen(s);
      };
    });
    for (const [n, o] of [
      [1, {}],
      [8, {}],
      [4, { host: false }],
      [1, { duel: true }],
      [2, { duel: true }],
      [1, { random: true }],
      [1, { random: true, duel: true }],
      [4, { kind: 'zombie' }],
      [6, { kind: 'horror' }],
    ]) {
      await p.evaluate(([n, o]) => lobby(n, o), [n, o]);
      await look('lobby ' + n + ' ' + Object.keys(o));
    }
    await p.evaluate(() => {
      lobby(8, {});
      document.querySelector('.crew .ban').click();
    });
    await look('lobby asking');
    await p.evaluate(() => {
      document.querySelector('#room .blk .white').click();
      window.fakeRoom = null;
    });
    await openScreen(p, 'pad');
    await look('mouse or trackpad');
    await openScreen(p, 'settings');
    await look('settings');
    await p.evaluate(() => {
      document.querySelector('[data-v=trackpad]').click();
    });
    await look('settings for a trackpad');
    await openScreen(p, 'road');
    await look('rewards');
    await openScreen(p, 'locker');
    for (const k of ['skin', 'fit', 'gun', 'char', 'tag']) {
      await p.evaluate((k) => document.querySelector(`[data-tab=${k}]`).click(), k);
      await look('locker ' + k);
    }
    await p.evaluate(() => {
      G.setScreen('home');
      G.start('practice');
      G.setScreen('pause');
    });
    await look('pause practice');
    ok('no errors in the menus', !er.length, er);
  });
}
async function even() {
  const WIN = [
    [1920, 1080],
    [1366, 768],
    [1100, 620],
    [800, 450],
    [390, 844],
  ];
  const looks =
    (p, tag = '') =>
    async (name) => {
      const bad = [];
      for (const [w, h] of WIN) {
        await p.setViewportSize({ width: w, height: h });
        await tick(p, 2);
        const r = await p.evaluate(uneven);
        if (r.length) bad.push([w + 'x' + h, ...r]);
      }
      ok('even buttons: ' + tag + name, !bad.length, bad);
    };
  await run({ w: 1366, h: 768, url: '?net=local' }, async (p, er, { context, base }) => {
    await noDraw(p);
    const look = looks(p),
      leave = () =>
        p.evaluate(() => {
          G.net.leave();
          if (G.mode != 'menu') G.leave();
        });
    for (const s of ['home', 'pad', 'rank', 'settings', 'road']) {
      await openScreen(p, s);
      await look(s);
    }
    await openScreen(p, 'locker');
    for (const k of ['skin', 'fit', 'gun', 'char', 'tag']) {
      await p.evaluate((k) => document.querySelector(`[data-tab=${k}]`).click(), k);
      await look('locker ' + k);
    }
    const q = await context.newPage();
    await q.goto(base + '?net=local');
    await q.waitForFunction(() => window.G && G.ready, null, { timeout: 50000 });
    await noDraw(q);
    for (const k of ['match', 'duel']) {
      await p.bringToFront();
      await openScreen(p, k == 'duel' ? 'duel' : 'join');
      await p.evaluate((k) => G.net.host(false, k), k);
      await look(k + ' lobby');
      await q.evaluate((c) => G.net.join(c), await p.evaluate(() => G.net.code));
      await p.waitForFunction(() => G.net.room?.people.length == 2, null, { timeout: 15000 });
      await look(k + ' lobby with a friend');
      await q.bringToFront();
      await looks(q)(k + ' lobby of a friend');
      await p.bringToFront();
      await p.evaluate(() => G.net.start());
      await p.waitForFunction(() => G.online, null, { timeout: 15000 });
      await openScreen(p, 'pause');
      await look('pause online ' + k);
      await q.evaluate(() => {
        G.net.leave();
        if (G.mode != 'menu') G.leave();
      });
      await leave();
      await openScreen(p, k == 'duel' ? 'duel' : 'join');
      await p.evaluate((k) => G.net.quick(k), k);
      await wait(700);
      await look('searching ' + k);
      await leave();
    }
    ok('no errors from the lobbies', !er.length, er);
  });
  await run({ w: 1366, h: 768 }, async (p, er) => {
    await noDraw(p);
    const look = looks(p);
    await p.evaluate(() => {
      G.start('practice');
      G.setScreen('pause');
    });
    await look('pause practice');
    for (const m of ['match', 'duel']) {
      await p.evaluate((m) => {
        G.start(m);
        G.hitstop = () => {};
        G.freeze = 1e9;
        G.setScreen('pause');
      }, m);
      await look('pause ' + m);
      await p.evaluate((duel) => {
        window.begin = G.start;
        G.start = () => {};
        G.phase = 'results';
        const l = [...G.players.values()].filter((q) => !q.dummy).slice(0, duel ? 2 : 6);
        G.rules.results = {
          winner: G.me,
          next: 9,
          take: {
            from: 20,
            got: 59,
            parts: [
              ['Finish', 10],
              ['1st', 40],
            ],
            total: 109,
          },
          ranks: l.map((q, i) => ({
            id: q.id,
            name: q.name,
            look: q.look,
            splats: 9,
            deaths: 3,
            score: 100 - i,
            ...(duel && { rounds: 5 - i, dmg: 640 }),
          })),
        };
        G.setScreen('results');
      }, m == 'duel');
      await look('results ' + m);
      ok('the results stayed', (await screen(p)) == 'results');
      await p.evaluate(() => {
        G.start = begin;
      });
    }
    ok('no errors on the way', !er.length, er);
  });
}
// the same browser with a finger in place of a mouse
async function phone(p, er, { context, base }) {
  await p.close();
  const c = await context
      .browser()
      .newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }),
    q = await c.newPage();
  q.on('pageerror', (e) => er.push(e.message));
  await q.goto(base);
  await q.waitForFunction(() => window.G && G.ready, null, { timeout: 50000 });
  return q;
}
// the touch buttons for power and cars only show when they do something
const buttons = (p) =>
  p.evaluate(() => {
    const me = G.self();
    me.power = 'nuke';
    const v = G.vehicles?.list?.[0];
    window.keepBtn = setInterval(() => {
      if (v) v.p.copy(me.p);
    }, 20);
  });
async function hud(touch) {
  await run({ w: 1366, h: 768 }, async (p, er, o) => {
    if (touch) {
      p = await phone(p, er, o);
      ok('a phone is seen as one', await p.evaluate(() => G.input.touch && document.body.classList.contains('touch')));
    }
    await noDraw(p);
    const look = looker(
      p,
      touch
        ? [
            [844, 390],
            [390, 844],
            [1024, 768],
          ]
        : SIZES,
      touch ? 'touch ' : '',
    );
    await p.evaluate(() => {
      G.start('match');
      G.hitstop = () => {};
      G.freeze = 1e9;
    });
    await tick(p, 12);
    await look('first steps');
    if (!touch) {
      await p.setViewportSize({ width: 844, height: 390 });
      await tick(p, 2);
      await p.evaluate(() => {
        Object.assign(G.save.data.set, { pad: 'trackpad', autofire: true });
        G.start('match');
        G.freeze = 1e9;
      });
      await tick(p, 8);
      await look('first steps on a trackpad');
    }
    await p.evaluate(busy);
    await p.evaluate(() => {
      window.busyT = setInterval(() => {
        setScores();
        Object.assign(G.self(), {
          soak: 60,
          up: { speed: G.time + 9, jump: G.time + 11, shield: G.time + 9, fuel: G.time + 8, rage: G.time + 7 },
        });
        G.ui.toast('Cosmic Dumpling has the Golden Banana');
        G.ui.banner('You got the Golden Banana', '+1 a second');
      }, 300);
    });
    if (touch) {
      await buttons(p);
      await tick(p, 4);
      ok(
        'all touch buttons are out',
        await p.evaluate(() => [...document.querySelectorAll('#touch button')].every((b) => b.offsetWidth)),
        await p.evaluate(() =>
          [...document.querySelectorAll('#touch button')].filter((b) => !b.offsetWidth).map((b) => b.dataset.k),
        ),
      );
      ok('no key hint on a phone', await p.evaluate(() => !document.querySelector('#hint').offsetWidth));
    }
    await look('match');
    if (touch) {
      const u = await p.evaluate(uneven);
      ok('touch buttons are big enough', !u.length, u);
    }
    await p.evaluate(() => {
      const r = document.querySelector('#roomtag');
      r.querySelector('b').textContent = 'WQMWK';
      G.ui.hint = null;
      window.keepRoom = setInterval(() => {
        r.hidden = false;
      }, 20);
    });
    await look('match with room code');
    await p.evaluate(() => {
      window.realScope = G.fx.scope;
      G.fx.scope = () => realScope(1);
      G.fx.scope();
    });
    await looker(
      p,
      touch
        ? [
            [844, 390],
            [390, 844],
            [1024, 768],
          ]
        : ROUND,
      touch ? 'touch ' : '',
    )('match scope');
    ok('the scope was really there', await p.evaluate(() => !document.querySelector('#lens').hidden));
    await p.evaluate(() => {
      G.fx.scope = realScope;
      G.fx.scope(0);
    });
    await p.evaluate(() => {
      const m = G.self(),
        by = [...G.players.values()].find((q) => q != m);
      G.local('die', { id: m.id, by: by.id, w: 'boomerang', p: [0, 1, 0], dir: [0, 1, 0], f: 0 });
      m.alive = false;
      m.respawnAt = G.time + 2;
      setScores();
    });
    await look('splatted');
    await p.evaluate(() => {
      clearInterval(keepRoom);
      document.querySelector('#roomtag').hidden = true;
      G.self().alive = true;
      window.score = Object.getOwnPropertyDescriptor(G.input, 'score');
      Object.defineProperty(G.input, 'score', { configurable: true, get: () => true, set() {} });
    });
    if (!touch) await look('scores');
    await p.evaluate(() => {
      clearInterval(busyT);
      Object.defineProperty(G.input, 'score', score);
      G.input.score = false;
      G.setScreen('pause');
    });
    await look('pause match');
    await p.evaluate(() => {
      G.freeze = 0;
      G.setScreen(null);
      G.send('over', {
        ranks: G.rules.ranks().map((q) => ({ id: q.id, score: q.score, splats: q.splats, deaths: q.deaths })),
      });
      G.rules.results.take = {
        from: 1180,
        got: 104,
        parts: [
          ['Finish', 10],
          ['1st', 40],
        ],
        total: 154,
      };
    });
    await p.waitForFunction(() => G.screen == 'results', null, { timeout: 30000 });
    await p.waitForFunction(() => document.querySelector('.sum b').textContent == '+154', null, { timeout: 15000 });
    await look('results with bananas');
    ok(`no errors in the ${touch ? 'touch ' : ''}match`, !er.length, er);
  });
}

// only real clicks and keys from here on
const at = (p, sel) =>
  p.evaluate((s) => {
    const b = [...document.querySelectorAll(s)].find((e) => e.offsetWidth).getBoundingClientRect();
    return [b.left + b.width / 2, b.top + b.height / 2];
  }, sel);
const click = async (p, sel, o) => {
  const [x, y] = await at(p, sel);
  await p.mouse.click(x, y, o);
  await tick(p, 2);
};
const WEAPONS_BARE = new Set(['fish', 'gloves', 'bat', 'pan', 'hammer', 'yoyo']); // a slap is short, so it measures quieter
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const vis = (p) =>
  p.evaluate(() => [...document.querySelectorAll('#menu>:not([hidden])')].map((e) => e.dataset.s).join());
const act = (s, a) => `[data-s=${s}] [data-act=${a}]`;
const text = (p, s) => p.evaluate((s) => document.querySelector(s).textContent, s);

async function flow() {
  await run({ w: 1280, h: 720 }, async (p, er) => {
    await noDraw(p);
    const is = async (name, s) => {
      const a = await screen(p),
        b = await vis(p);
      ok(name, a === s && b === (s || ''), [a, b]);
    };
    await allOpen(p);
    await is('starts at home', 'home');
    await p.keyboard.press('Escape');
    await is('Esc at home stays', 'home');
    await p.evaluate(() => {
      G.save.data.set.pad = 'mouse';
    });
    for (const s of ['locker', 'road', 'rank', 'settings']) {
      const b = `#bar [data-act=${s}]`;
      await click(p, b);
      await is('home to ' + s, s);
      await p.keyboard.press('Escape');
      await tick(p, 2);
      await is(`Esc leaves ${s}`, 'home');
      await wait(420);
      await click(p, b, { clickCount: 2 });
      await is(`double click opens ${s} once`, s);
      await wait(420);
      await click(p, '#bar .nav [data-act=home]', { clickCount: 2 });
      await is(`double click on Play in ${s}`, 'home');
      await wait(420);
    }
    const old = await p.evaluate(() => document.querySelector('.home .myname').value);
    await click(p, act('home', 'roll'));
    ok(
      'the dice gives a new name',
      await p.evaluate((o) => {
        const n = document.querySelector('.home .myname').value;
        return n != o && JSON.parse(localStorage.monkemadness).name == n;
      }, old),
    );
    // a typed name: cleaned, kept, never emptied, and shown as text
    await click(p, '.home .myname', { clickCount: 3 });
    await p.keyboard.type('  <b>Zoe</b>   the Great One');
    await p.keyboard.press('Enter');
    ok(
      'a typed name is kept, 16 letters at most',
      await p
        .evaluate(() => JSON.parse(localStorage.monkemadness).name)
        .then((n) => n.startsWith('<b>Zoe') && n.length <= 16),
    );
    await click(p, '.home .myname', { clickCount: 3 });
    await p.keyboard.press('Delete');
    await p.keyboard.press('Enter');
    ok(
      'an empty box keeps the name you had',
      await p.evaluate(() => {
        const v = document.querySelector('.home .myname').value;
        return v.startsWith('<b>Zoe') && G.save.data.name == v && !document.querySelector('.myname b');
      }),
    );
    ok(
      'names are cleaned',
      await p.evaluate(async () => {
        const { cleanName: c, ownsTitle: o } = await import('./js/names.js');
        return (
          c('a\u202eb\n c') == 'ab c' &&
          c(5) == '' &&
          c('e' + '\u0301'.repeat(40)).length < 4 &&
          [...c('x'.repeat(99))].length == 16 &&
          !o({ all: true, rank: { best: 2 } }, 17) &&
          !o({ stats: { kills: 24 } }, 3) &&
          o({ stats: { kills: 25 } }, 3)
        );
      }),
    );
    await click(p, '.home [data-who=friends]');
    ok(
      'with friends there is a place for a code',
      await p.evaluate(() => !!document.querySelector('#code').offsetWidth),
    );
    await click(p, '#code');
    await p.evaluate(() => {
      const i = document.querySelector('#code');
      i.value = 'https://a.example/monke-madness/#room=qwbty';
      i.dispatchEvent(new Event('input', { bubbles: true }));
    });
    ok('a pasted link leaves the code', (await p.evaluate(() => document.querySelector('#code').value)) == 'QWBTY');
    await p.evaluate(() => {
      document.querySelector('#code').value = '';
    });
    await p.keyboard.type('a b1-c/room');
    ok('codes keep letters only', (await p.evaluate(() => document.querySelector('#code').value)) == 'ABCRO');
    await p.keyboard.press('Enter');
    await wait(150);
    ok('a code gives an answer', (await text(p, '#netmsg')).length > 5);
    await p.keyboard.press('Escape');
    ok('Esc clears the code', await p.evaluate(() => G.screen == 'home' && !document.querySelector('#code').value));
    await p.keyboard.press('Escape');
    await tick(p, 2);
    await is('and another one stays home', 'home');
    await p.evaluate(() => {
      location.hash = '#room=QWBTY';
    });
    await p
      .waitForFunction(() => G.screen == 'home' && document.querySelector('#netmsg').textContent, null, {
        timeout: 12000,
      })
      .catch(() => {});
    await is('a room link that fails ends at home', 'home');
    ok('and a reason', (await text(p, '#netmsg')).length > 5);
    await p.evaluate(() => G.local('net', { status: 'joining', why: '' }));
    await wait(60);
    await is('a search has its own screen', 'join');
    await p.keyboard.press('Escape');
    await tick(p, 2);
    ok(
      'Esc stops the search',
      await p.evaluate(() => G.screen == 'home' && !document.querySelector('#netmsg').textContent && !location.hash),
    );
    await p.evaluate(() => document.querySelector('[data-who=bots]').click());
    await p.keyboard.press('Escape');
    await tick(p, 2);
    await wait(420);
    await p.evaluate(() => {
      G.save.data.set.pad = '';
      location.hash = '#room=QWBTY';
    });
    await wait(300);
    await is('the first time a link asks for mouse or trackpad too', 'pad');
    await p.keyboard.press('Escape');
    await tick(p, 2);
    await wait(420);

    // the first Play asks what you play with, once
    await p.evaluate(() => {
      G.save.data.set.pad = '';
    });
    await click(p, act('home', 'go'));
    await is('the first Play asks: mouse or trackpad', 'pad');
    await p.keyboard.press('Escape');
    await tick(p, 2);
    await is('Esc goes home', 'home');
    ok('and nothing was chosen', (await p.evaluate(() => G.save.data.set.pad)) === '');
    await wait(420);
    await click(p, act('home', 'go'));
    await click(p, act('pad', 'trackpad'));
    await p
      .waitForFunction(() => G.screen === null && !document.querySelector('#curtain.shut'), null, { timeout: 6000 })
      .catch(() => {});
    await is('Trackpad starts the match', null);
    ok(
      'with auto fire, saved',
      await p.evaluate(() => {
        const s = JSON.parse(localStorage.monkemadness).set;
        return s.pad == 'trackpad' && s.autofire === true;
      }),
    );
    // one hint at a time, never two
    ok(
      'at most one hint shows',
      (await p.evaluate(() => document.querySelectorAll('#tips > :not([hidden])').length)) <= 1,
    );
    await p.keyboard.press('KeyP');
    await tick(p, 3);
    await click(p, act('pause', 'settings'));
    ok(
      'every key in the list is in the input code',
      (await p.evaluate(async () => {
        const t = (
            await Promise.all(
              ['input', 'input/keyboard', 'input/tables', 'input/weapons', 'input/state', 'input/mouse'].map((f) =>
                fetch(`js/${f}.js`).then((r) => r.text()),
              ),
            )
          ).join(),
          K = {
            W: 'KeyW',
            A: 'KeyA',
            S: 'KeyS',
            D: 'KeyD',
            Shift: 'ShiftLeft',
            Esc: 'Escape',
            Auto: 'clamp',
            1: 'Digit',
            2: 'Digit',
            3: 'Digit',
          };
        return [...document.querySelectorAll('.keys kbd:not(.m):not(.a)')]
          .map((k) => k.textContent)
          .filter((k) => k != 'T' && !/^(Space|Tab)$/.test(k) && !t.includes(K[k] || (k.length == 1 ? 'Key' + k : k)))
          .join();
      })) === '',
    );
    ok(
      'so do the keys',
      await p.evaluate(
        () =>
          /Look/.test(document.querySelector('.keys').textContent) && document.querySelectorAll('.keys .a').length == 4,
      ),
    );
    const saved = (f) => p.evaluate(`(${f})(JSON.parse(localStorage.monkemadness).set)`);
    for (const v of ['low', 'high', 'off', 'auto']) {
      await click(p, `[data-pick=aim][data-v=${v}]`);
      ok(
        'aim help ' + v,
        await saved(
          `s => s.aim == '${v}' && document.querySelector('[data-pick=aim][data-v=${v}]').getAttribute('aria-pressed') == 'true'`,
        ),
      );
    }
    for (const v of ['low', 'high', 'auto']) {
      await p.evaluate(() => document.querySelector('[data-pick=quality]').scrollIntoView());
      await click(p, `[data-pick=quality][data-v=${v}]`);
      ok(
        'graphics ' + v,
        await p.evaluate(
          (v) =>
            G.quality == v &&
            JSON.parse(localStorage.monkemadness).set.quality == v &&
            document.querySelector(`[data-pick=quality][data-v=${v}]`).getAttribute('aria-pressed') == 'true',
          v,
        ),
      );
    }
    await p.evaluate(() => document.querySelector('[data-pick=pad]').scrollIntoView());
    await click(p, '[data-v=mouse]');
    ok(
      'a mouse turns auto fire off',
      await saved(
        "s => s.pad == 'mouse' && !s.autofire && !document.querySelector('[data-set=autofire]').checked && document.querySelectorAll('.keys .m').length > 3",
      ),
    );
    await click(p, '[data-set=autofire]');
    ok('auto fire by hand', await saved("s => s.autofire && /Auto/.test(document.querySelector('.keys').textContent)"));
    await click(p, '[data-set=autofire]');
    await p.keyboard.press('Escape');
    await tick(p, 2);
    await wait(420);
    await click(p, act('pause', 'leave'));
    await wait(420);

    // play, die, come back
    await click(p, act('home', 'go'), { clickCount: 2 });
    await p
      .waitForFunction(() => G.screen === null && !document.querySelector('#curtain.shut'), null, { timeout: 6000 })
      .catch(() => {});
    await is('Play starts at once now', null);
    ok(
      'the goal is on screen',
      await p.evaluate(
        () =>
          /\/150/.test(document.querySelector('.goal').textContent) &&
          /Kill monkes/.test(document.querySelector('#banner').textContent) &&
          !document.querySelector('#banner').hidden,
      ),
    );
    await p.evaluate(() => {
      const me = G.self(),
        by = [...G.players.values()].find((q) => q != me);
      me.safe = 0;
      G.rules.hit(me, 999, { by, w: 'rpg' });
    });
    await p.waitForFunction(() => !document.querySelector('#dead').hidden, null, { timeout: 8000 });
    ok(
      'splatted, and by whom',
      await p.evaluate(
        () =>
          /Killed by/.test(document.querySelector('#dead').textContent) &&
          document.querySelector('#dead .dn').textContent.length > 2,
      ),
    );
    await p.waitForFunction(() => G.self().alive && document.querySelector('#dead').hidden, null, { timeout: 20000 });
    ok('back in the game', true);
    await p.keyboard.press('KeyP');
    await tick(p, 3);
    await is('pause', 'pause');
    const t0 = await p.evaluate(() => G.time);
    await wait(500);
    ok('pause stops the clock', (await p.evaluate(() => G.time)) - t0 < 0.05);
    await click(p, act('pause', 'locker'));
    await is('locker in the middle of a match', 'locker');
    await click(p, '[data-tab=char]');
    await click(p, '.card:nth-child(3)');
    ok('new look is worn at once', await p.evaluate(() => G.self().look.char == 2 && G.save.data.char == 2));
    await click(p, '.lkhead [data-act=back]');
    await is('back to pause', 'pause');
    ok('and the match is still there', await p.evaluate(() => G.mode == 'match' && G.players.size > 3));
    await p.evaluate(() => {
      window.seen = 0;
      const e = document.querySelector('#maps'),
        f = () => {
          if (!e.hidden) seen++;
          if (window.seen >= 0) requestAnimationFrame(f);
        };
      f();
    });
    await wait(420);
    await p.keyboard.press('Escape');
    await tick(p, 2);
    await is('Esc resumes', null);
    await wait(500);
    ok(
      'and the map picker does not flash',
      (await p.evaluate(() => {
        const n = seen;
        seen = -1;
        return n;
      })) === 0,
    );

    // the match ends while fire and jump are held down
    await p.mouse.move(640, 500);
    await p.mouse.down();
    await p.keyboard.down('Space');
    const count = () => p.evaluate(() => [G.save.data.wins, G.save.data.matches]),
      before = await count();
    await p.evaluate(() => {
      G.players.forEach((q) => {
        q.score = 20;
      });
      G.self().score = G.goal + 1;
      G.rules.take.t = 60; // a match under 40 s does not count
    });
    await p.waitForFunction(() => G.screen == 'results', null, { timeout: 25000, polling: 16 });
    await p.keyboard.down('Space');
    await p.keyboard.up('Space');
    await p.mouse.up();
    await click(p, act('results', 'again'));
    await is('results wait for you to let go', 'results');
    ok('you win', /You won/.test(await text(p, '.wintitle')));
    const after = await count();
    ok('one win and one match counted', after[0] == before[0] + 1 && after[1] == before[1] + 1, [before, after]);
    await p.evaluate(() => {
      G.setScreen('results');
      G.setScreen('results');
    });
    ok('showing results again counts nothing', String(await count()) == String(after));
    await wait(900);
    await click(p, act('results', 'again'));
    await p
      .waitForFunction(() => G.screen === null && !document.querySelector('#curtain.shut'), null, { timeout: 6000 })
      .catch(() => {});
    await is('Play again', null);
    ok('a clean match', await p.evaluate(() => G.self().score == 0 && G.phase == 'play' && G.time < 5));
    await p.keyboard.press('KeyP');
    await tick(p, 3);
    await wait(420);
    await click(p, act('pause', 'leave'));
    await is('Leave goes home', 'home');
    ok('the HUD is gone', await p.evaluate(() => document.querySelector('#hud').hidden && G.mode == 'menu'));
    await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.press('ArrowDown');
    ok(
      'arrow keys move a visible focus',
      await p.evaluate(
        () =>
          document.activeElement.matches('[data-act]:focus-visible') &&
          getComputedStyle(document.activeElement).outlineWidth == '4px',
      ),
    );
    ok('no errors while playing', !er.length, er);
  });
}

// the 1v1 screens, with made up numbers so they work without the rules of it
async function duel(touch) {
  await run({ w: 1366, h: 768 }, async (p, er, o) => {
    if (touch) p = await phone(p, er, o);
    await noDraw(p);
    const look = looker(
      p,
      touch
        ? [
            [844, 390],
            [390, 844],
            [1024, 768],
          ]
        : SIZES,
      touch ? 'touch ' : '',
    );
    await p.evaluate(() => {
      G.save.data.taught = true;
      G.start('match');
      G.hitstop = () => {};
      G.freeze = 1e9;
    });
    await tick(p, 8);
    const phase = (o) =>
      p.evaluate((o) => {
        const me = G.self(),
          he = [...G.players.values()].find((q) => q != me);
        G.mode = 'duel';
        for (const q of [...G.players.values()]) if (q != me && q != he) G.players.delete(q.id);
        he.name = 'Cosmic Dumpling';
        he.look = { char: 2, fit: 0, skin: 0 };
        me.hp = 64;
        he.hp = 22;
        me.alive = he.alive = true;
        const D = {
          round: 4,
          best: 5,
          wins: { [me.id]: 2, [he.id]: 1 },
          dmg: { [me.id]: 120, [he.id]: 80 },
          load: me.load,
          seed: 1,
          ...o,
        };
        Object.defineProperty(G.rules, 'duel', { configurable: true, value: D });
      }, o);
    await phase({ phase: 'ready', t: 2.4 });
    await look('1v1 round intro');
    ok(
      'the round counts down',
      await p.evaluate(
        () =>
          document.querySelector('#count').innerText.replace(/\s+/g, ' ') == 'ROUND 4 3' ||
          /Round 4/.test(document.querySelector('#count').textContent),
      ),
    );
    await phase({ phase: 'ready', t: 2.4, len: 41.2 });
    await tick(p, 2);
    ok(
      'a resumed round shows the clock it kept',
      (await p.evaluate(() => document.querySelector('.dclock').textContent)) == '0:42',
    );
    await phase({ phase: 'fight', t: 61 });
    await tick(p, 2);
    ok('then Go', await p.evaluate(() => document.querySelector('#count b').textContent == 'Go'));
    await wait(1200);
    await p.evaluate(() => {
      const r = document.querySelector('#roomtag');
      r.querySelector('b').textContent = 'WQMWK';
      window.keepRoom = setInterval(() => {
        r.hidden = false;
      }, 20);
    });
    await look('1v1 fight');
    ok(
      'both names, pips and health',
      await p.evaluate(() => {
        const f = [...document.querySelectorAll('.fighter')];
        return (
          f[1].querySelector('.nm').textContent == 'Cosmic Dumpling' &&
          f.map((e) => e.querySelectorAll('.pips .on').length).join() == '2,1' &&
          document.querySelector('.dclock').textContent == '1:01'
        );
      }),
    );
    ok(
      'no leaderboard, chaos, meter or goal',
      await p.evaluate(() =>
        ['#lb', '#chaos', '.pow', '.goal', '#feed'].every((s) => !document.querySelector(s).offsetWidth),
      ),
    );
    await p.evaluate(() => {
      G.player.zoom = 1;
      window.realScope = G.fx.scope;
      G.fx.scope = () => realScope(1);
      G.fx.scope();
    });
    await looker(
      p,
      touch
        ? [
            [844, 390],
            [390, 844],
            [1024, 768],
          ]
        : ROUND,
      touch ? 'touch ' : '',
    )('1v1 scope');
    ok('the scope was really there', await p.evaluate(() => !document.querySelector('#lens').hidden));
    await p.evaluate(() => {
      G.fx.scope = realScope;
      G.fx.scope(0);
    });
    await phase({ phase: 'fight', t: 61, away: 'x', waitT: 2.5, who: { x: { name: 'Cosmic Dumpling' } } });
    await look('1v1 waiting');
    ok(
      'waiting for somebody by name',
      await p.evaluate(() => /Waiting for Cosmic Dumpling8/.test(document.querySelector('#count').textContent)),
    );
    await phase({ phase: 'end', t: 1 });
    await p.evaluate(() => {
      const he = [...G.players.keys()].find((k) => k != G.me);
      window.keepEnd = setInterval(() => G.local('duelend', { n: 4, win: he, why: 'time' }), 300);
    });
    await wait(400);
    await look('1v1 round over');
    ok(
      'who won the round',
      await p.evaluate(() =>
        /Cosmic Dumpling wins the round.*120 to 80/.test(document.querySelector('#banner').textContent),
      ),
    );
    await p.evaluate(() => {
      clearInterval(keepEnd);
      clearInterval(keepRoom);
      document.querySelector('#roomtag').hidden = true;
      const me = G.self(),
        he = [...G.players.values()].find((q) => q != me);
      G.phase = 'results';
      G.rules.results = {
        winner: me.id,
        next: 9,
        take: {
          from: 20,
          got: 59,
          parts: [
            ['Finish', 10],
            ['1st', 40],
          ],
          total: 109,
        },
        ranks: [me, he].map((q, i) => ({
          id: q.id,
          name: q.name,
          look: q.look,
          splats: 5 - i,
          deaths: 3,
          score: 0,
          rounds: 5 - i * 2,
          dmg: 640 - i * 100,
        })),
      };
      G.setScreen('results');
    });
    await look('1v1 results');
    ok(
      'rounds and damage at the end',
      await p.evaluate(
        () =>
          /You won/.test(document.querySelector('.wintitle').textContent) &&
          /You5640/.test(document.querySelector('.ranks').textContent),
      ),
    );
    ok('no errors in 1v1', !er.length, er);
  });
}

// a real one against a bot
async function rounds() {
  await run({ w: 1100, h: 640 }, async (p, er) => {
    await noDraw(p);
    await allOpen(p);
    await p.evaluate(() => {
      G.save.data.set.pad = 'mouse';
    });
    await p.evaluate(() => {
      document.querySelector('.tiles [data-mode=duel]').click();
      document.querySelector('[data-who=bots]').click();
    });
    await click(p, act('home', 'go'));
    await p
      .waitForFunction(() => G.mode == 'duel' && G.screen === null && !document.querySelector('#curtain.shut'), null, {
        timeout: 6000,
      })
      .catch(() => {});
    ok('1v1 with a bot starts', await p.evaluate(() => G.mode == 'duel' && G.screen === null));
    await p.waitForFunction(
      () => !document.querySelector('#count').hidden && /Round 1/.test(document.querySelector('#count').textContent),
      null,
      { timeout: 15000 },
    );
    ok('the intro counts', true);
    ok(
      'two players, three weapons',
      await p.evaluate(
        () =>
          [...G.players.values()].filter((q) => !q.dummy).length == 2 &&
          document.querySelectorAll('.h-bm .sl:not([hidden]):not(.pow)').length == 3,
      ),
    );
    const fight = () => p.waitForFunction(() => G.rules.duel.phase == 'fight', null, { timeout: 20000 });
    const splat = (won) =>
      p.evaluate((won) => {
        const me = G.self(),
          he = [...G.players.values()].find((q) => q != me);
        G.rules.hit(won ? he : me, 999, { by: won ? me : he, w: 'rpg' });
      }, won);
    await fight();
    await splat(true);
    await p.waitForFunction(
      () =>
        /You win the round/.test(document.querySelector('#banner').textContent) &&
        !document.querySelector('#banner').hidden,
      null,
      { timeout: 8000 },
    );
    await tick(p, 3);
    ok(
      'a pip for the round',
      (await p.evaluate(() => document.querySelector('.fighter').querySelectorAll('.on').length)) == 1,
    );
    await p.waitForFunction(
      () => /Round 2/.test(document.querySelector('#count').textContent) && !document.querySelector('#count').hidden,
      null,
      { timeout: 15000 },
    );
    ok('the message is gone for round 2', await p.evaluate(() => document.querySelector('#banner').hidden));
    const load = await p.evaluate(() => G.self().load.join());
    await p.keyboard.press('KeyP');
    await tick(p, 2);
    await click(p, act('pause', 'locker'));
    await click(p, '[data-tab=gun]');
    await click(p, '.card:nth-of-type(5)');
    ok('the locker cannot swap weapons in a 1v1', (await p.evaluate(() => G.self().load.join())) == load);
    await p.keyboard.press('Escape');
    await tick(p, 2);
    await wait(420);
    await p.keyboard.press('Escape');
    await fight();
    await p.evaluate(() => {
      G.rules.duel.wins[G.me] = 4;
    });
    const wins = await p.evaluate(() => G.save.data.wins);
    await splat(true);
    await p.waitForFunction(() => G.screen == 'results', null, { timeout: 25000 });
    ok(
      'five rounds win it',
      await p.evaluate(
        () =>
          /You won/.test(document.querySelector('.wintitle').textContent) &&
          document.querySelector('.ranks .sc').textContent == '5',
      ),
    );
    ok('and count as one win', (await p.evaluate(() => G.save.data.wins)) == wins + 1);
    await wait(900);
    await click(p, act('results', 'again'));
    await p
      .waitForFunction(() => G.mode == 'duel' && G.screen === null && !document.querySelector('#curtain.shut'), null, {
        timeout: 6000,
      })
      .catch(() => {});
    ok(
      'Play again is a new 1v1',
      await p.evaluate(() => G.mode == 'duel' && G.screen === null && !G.rules.duel.wins[G.me]),
    );
    await p.keyboard.press('KeyP');
    await tick(p, 2);
    await wait(420);
    await click(p, act('pause', 'leave'));
    ok('and home again', (await screen(p)) == 'home');
    ok('no errors in the real 1v1', !er.length, er);
  });
}

// blocking somebody: how it looks with a full room, then for real between two tabs
const question = (s) => `[data-s=${s}] .blk`;
async function block() {
  await run({ w: 1366, h: 768 }, async (p, er) => {
    await noDraw(p);
    await allOpen(p);
    const look = looker(p, [[800, 450], ...SIZES]);
    const fake = () =>
      p.evaluate(() => {
        G.online = true;
        G.isHost = true;
        G.freeze = 1e9;
        G.start = () => {};
        let n = 0;
        for (const q of G.players.values())
          if (q.id != G.me && n++ < 6) {
            q.bot = false;
            q.name = 'Cosmic Dumpling';
          }
        Object.defineProperty(G.net, 'peers', {
          configurable: true,
          get: () => [...G.players.values()].filter((q) => !q.bot && q.id != G.me).map((q) => ({ id: q.id })),
        });
        Object.defineProperty(G.net, 'code', { configurable: true, get: () => 'WQMWK' });
        G.net.block = (id) => ((window.was = id), G.players.delete(id));
      });
    const ask = (s) => p.evaluate((s) => document.querySelector(`[data-s=${s}] .ban`).click(), s),
      sure = (s, c) => p.evaluate(([q, c]) => document.querySelector(`${q} .btn.${c}`).click(), [question(s), c]);
    await p.evaluate(() => {
      G.start('match');
      G.hitstop = () => {};
    });
    await tick(p, 6);
    await fake();
    await openScreen(p, 'pause');
    await look('pause with players');
    const btn = await p.evaluate(() =>
      [...document.querySelectorAll('[data-s=pause] .ban')].map((b) => [
        b.offsetWidth,
        b.offsetHeight,
        b.getAttribute('aria-label'),
        !!b.querySelector('svg'),
        b.textContent,
      ]),
    );
    ok(
      'a button for each real player, never bots or you',
      btn.length == 6 &&
        (await p.evaluate(
          () =>
            G.players.size > 7 &&
            ![...document.querySelectorAll('.ban')].some(
              (b) => b.dataset.id == G.me || G.players.get(b.dataset.id).bot,
            ),
        )),
      btn.length,
    );
    ok(
      'big, drawn and named',
      btn.every((b) => b[0] >= 40 && b[1] >= 40 && b[2] == 'Block Cosmic Dumpling' && b[3] && !b[4]),
      btn[0],
    );
    await p.evaluate((s) => {
      document.querySelector('[data-s=pause] .ban').click();
      document.querySelector(s + ' .btn.pink').click();
    }, question('pause'));
    ok(
      'a double click does not answer',
      await p.evaluate((s) => !window.was && !!document.querySelector(s + ' .btn.pink'), question('pause')),
    );
    await look('pause asking');
    // the clock stands still, or the answer would be gone before all sizes are checked
    await sure('pause', 'pink');
    await p.evaluate(() => {
      const t = performance.now();
      performance.now = () => t;
    });
    await look('pause blocked');
    ok(
      'it says that it worked',
      await p.evaluate(
        (q) => !!window.was && document.querySelector(q).textContent == 'Blocked Cosmic Dumpling',
        question('pause'),
      ),
    );
    await p.evaluate(() => {
      delete performance.now;
    });
    await tick(p, 3);
    const over = (duel) =>
      p.evaluate((duel) => {
        G.mode = duel ? 'duel' : 'match';
        G.phase = 'results';
        const l = [...G.players.values()]
          .filter((q) => !q.dummy)
          .sort((a, b) => (b.id == G.me) - (a.id == G.me))
          .slice(0, duel ? 2 : 8);
        G.rules.results = {
          winner: G.me,
          next: 9,
          take: {
            from: 20,
            got: 59,
            parts: [
              ['Finish', 10],
              ['1st', 40],
            ],
            total: 109,
          },
          ranks: l.map((q, i) => ({
            id: q.id,
            name: q.name,
            look: q.look,
            splats: 9,
            deaths: 3,
            score: 100 - i,
            ...(duel && { rounds: 5 - i, dmg: 1640 }),
          })),
        };
        G.setScreen('home');
        G.setScreen('results');
      }, duel);
    for (const d of [0, 1]) {
      const n = d ? '1v1 results' : 'results';
      await p.waitForFunction(() => document.querySelector('.blk').hidden, null, { timeout: 8000 });
      await p.evaluate(() => {
        window.was = 0;
      });
      await over(d);
      await look(n + ' with players');
      ok(
        'block buttons on the ' + n,
        (await p.evaluate(() => document.querySelectorAll('.ranks .ban').length)) == (d ? 1 : 5),
      );
      await wait(850);
      /* results ignore the first clicks */ await ask('results');
      await look(n + ' asking');
      await wait(400);
      await sure('results', 'pink');
      ok(
        'and they work',
        await p.evaluate(
          (q) => !!window.was && /^Blocked/.test(document.querySelector(q).textContent),
          question('results'),
        ),
      );
    }
    ok('no errors around blocking', !er.length, er);
  });
  await run({ w: 800, h: 450, url: '?net=local' }, async (p, er, { context, base }) => {
    const q = await context.newPage();
    q.on('pageerror', (e) => er.push(e.message));
    await q.goto(base + '?net=local');
    await q.waitForFunction(() => window.G && G.ready, null, { timeout: 50000 });
    await noDraw(p);
    await noDraw(q);
    const meet = async (kind) => {
      await p.evaluate((k) => G.net.host(false, k), kind);
      const code = await p.evaluate(() => G.net.code);
      await q.evaluate((c) => G.net.join(c), code);
      await p.waitForFunction(() => G.net.room?.people.length == 2, null, { timeout: 15000 });
      await p.evaluate(() => G.net.start());
      for (const x of [p, q]) await x.waitForFunction(() => G.net.peers.length == 1, null, { timeout: 15000 });
      return q.evaluate(() => G.net.peers[0].id);
    };
    await meet('match');
    await p.evaluate(() => {
      G.setScreen(null);
      G.setScreen('pause');
    });
    await p.waitForFunction(() => document.querySelector('[data-s=pause] .ban'));
    await wait(450);
    const name = await q.evaluate(() => G.self().name);
    ok(
      'the real player is listed',
      (await p.evaluate(() => [...document.querySelectorAll('.plist .nm')].map((e) => e.textContent).join())) ==
        (await p.evaluate(() => G.players.get(G.net.peers[0].id).name)),
      name,
    );
    await p.evaluate(() => {
      window.said = [];
      const u = G.audio.ui;
      G.audio.ui = (n) => {
        said.push(n);
        u(n);
      };
    });
    await click(p, '[data-s=pause] .ban');
    ok(
      'it asks first, with sounds',
      await p.evaluate(
        (s) =>
          /^Block .+\?/.test(document.querySelector(s).textContent) &&
          said.join() == 'hover,press' &&
          !G.net.blocked.size,
        question('pause'),
      ),
      await p.evaluate(() => said),
    );
    await p.keyboard.press('Escape');
    await tick(p, 2);
    ok(
      'Esc only takes the question away',
      (await screen(p)) == 'pause' &&
        (await p.evaluate(() => document.activeElement.matches('.ban') && !G.net.blocked.size)),
    );
    await p.keyboard.press('Enter');
    await tick(p, 2);
    ok('the keyboard starts on Cancel', (await p.evaluate(() => document.activeElement.textContent)) == 'Cancel');
    await wait(450);
    await click(p, question('pause') + ' .pink');
    ok(
      'blocked for real',
      await p.evaluate(
        (s) => G.net.blocked.size == 1 && !G.net.peers.length && /^Blocked/.test(document.querySelector(s).textContent),
        question('pause'),
      ),
    );
    await p.waitForFunction(() => document.querySelector('.people').hidden, null, { timeout: 8000 });
    ok('then the list is gone', true);
    await q.waitForFunction(() => !G.online, null, { timeout: 15000 });
    ok('the other one is out', true);
    // now the guest blocks the one who made the room, in a 1v1
    await p.evaluate(() => G.net.leave());
    await q.evaluate(() => {
      G.net.leave();
      if (G.mode != 'menu') G.leave();
    });
    await meet('duel');
    await q.evaluate(() => {
      G.setScreen('pause');
    });
    await q.waitForFunction(() => document.querySelector('[data-s=pause] .ban'));
    await q.bringToFront();
    await wait(450);
    await click(q, '[data-s=pause] .ban');
    await wait(450);
    await click(q, question('pause') + ' .pink');
    await wait(200);
    ok(
      'blocking the owner leads to the menu and says so',
      await q.evaluate(
        () => G.mode == 'menu' && G.screen == 'home' && /^Blocked /.test(document.querySelector('#netmsg').textContent),
      ),
      await q.evaluate(() => [G.mode, G.screen, document.querySelector('#netmsg').textContent]),
    );
    if (shots) await q.screenshot({ path: shots + '/blocked-owner.png' });
    ok('no errors between two tabs', !er.length, er);
  });
}

// the hints fit the thing you sit in
async function ride() {
  await run({ url: '?skip=bots', w: 800, h: 450 }, async (p, er) => {
    // bots would take the rides
    await noDraw(p);
    const look = looker(p, [[800, 450], ...SIZES]);
    await p.evaluate(() => {
      G.start('match');
    });
    await tick(p, 6);
    // keys come one after the other: a ride's panel is read whole while it is up
    const seen = () =>
      p.evaluate(() =>
        [...document.querySelectorAll('#ride span,#tips span,#hint')]
          .filter((e) => e.offsetWidth || e.closest('#ride:not([hidden])'))
          .map((e) => e.querySelector('b').textContent)
          .join(),
      );
    ok('on foot: one hint at a time', (await seen()) === 'Move', await seen());
    const want = {
      buggy: 'Drive,Boost,Drift,Fire,Horn,Get out',
      tank: 'Drive,Fire,Horn,Get out',
      chopper: 'Fly,Up,Down,Fire,Bomb,Horn,Get out',
    };
    for (const k in want) {
      // in and out with the real E key
      const at = () =>
        p.evaluate((k) => {
          const v = G.vehicles.list.find((v) => v.kind == k && !v.dead),
            me = G.self();
          if (v && !G.vehicles.of(me.id)) {
            if (v.driver) return;
            me.alive = true;
            me.hp = 100;
            me.p.copy(v.p);
            me.p.x += 3;
            G.player.teleport?.(me.p.clone(), me.yaw);
          }
          return !!v;
        }, k);
      for (let i = 0; i < 12 && !(await p.evaluate(() => !!G.vehicles.of(G.me))); i++) {
        await at();
        await p.keyboard.press('KeyE');
        await tick(p, 4);
      }
      ok('in the ' + k, (await p.evaluate(() => G.vehicles.of(G.me)?.kind)) == k);
      ok(k + ' hints', (await seen()) == want[k], await seen());
      await p.evaluate(() => {
        G.freeze = 1e9;
        window.pn = performance.now.bind(performance);
        const t = pn();
        performance.now = () => t;
      });
      await look('hints in the ' + k);
      await p.evaluate(() => {
        delete performance.now;
        G.freeze = 0;
      });
      await p.waitForFunction(() => document.querySelector('#ride').hidden, null, { timeout: 20000 });
      ok('they go away', (await seen()) === '', await seen());
      for (let i = 0; i < 8 && (await p.evaluate(() => !!G.vehicles.of(G.me))); i++) {
        await p.keyboard.press('KeyE');
        await tick(p, 4);
      }
      ok(
        'out again, no ride hints',
        await p.evaluate(() => !G.vehicles.of(G.me) && document.querySelector('#ride').hidden),
      );
    }
    ok('no errors in the rides', !er.length, er);
  });
}

// the secret code on the home page
async function secret() {
  await run({ w: 800, h: 450 }, async (p, er) => {
    await noDraw(p);
    const look = looker(p, [[800, 450], ...SIZES]),
      has = () => p.evaluate(() => G.save.data.all),
      box = '.secret input';
    await look('home with the code box');
    const type = async (t) => {
      await p.fill(box, t);
      await p.press(box, 'Enter');
    };
    await type('banana');
    ok('a wrong code opens nothing', !(await has()) && (await p.getAttribute(box, 'placeholder')) == 'Wrong code');
    await look('wrong code');
    await p.waitForFunction(() => document.querySelector('.secret input').placeholder == 'Secret code');
    await p.click(box);
    await p.keyboard.type('mwasdjp ');
    ok('typing does not play the game', (await screen(p)) == 'home');
    await p.fill(box, '');
    await p.evaluate(() => {
      G.save.data.all = true;
      G.save.write();
    });
    await p.reload();
    await p.waitForFunction(() => window.G && G.ready, null, { timeout: 60000 });
    ok(
      'kept in the save, and the box is gone',
      (await has()) && (await p.evaluate(() => document.querySelector('.secret').hidden)),
    );
    await p.evaluate(() => G.setScreen('locker'));
    await wait(450);
    // each gun its own skin
    await click(p, '[data-tab=skin]');
    const press = (s) => p.evaluate((s) => document.querySelector(s).click(), s),
      dress = async (g, s) => {
        await press(`.picks .slot:nth-child(${g})`);
        await press(`.card[data-id="${s}"]`);
      };
    await dress(1, 3);
    await dress(2, 1);
    await dress(4, 5);
    const each = () =>
      p.evaluate(async () => {
        const c = await import('./js/core.js'),
          d = G.save.data;
        return [...d.load, 'rpg'].map((k) => c.skinOf(d, k)) + '';
      });
    ok('each gun keeps its own skin', (await each()) == '3,1,0,5', await each());
    ok(
      'and is saved',
      (await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.monkemadness).skins))) ==
        '{"minigun":3,"shotgun":1,"rpg":5}',
    );
    await press('.every button');
    await tick(p, 3);
    await p.evaluate(() => document.querySelector('.popover .btn.yel')?.click());
    await tick(p, 2);
    ok('one skin for all guns', (await each()) == '5,5,5,5', await each());
    for (const t of ['skin', 'fit']) {
      await click(p, `[data-tab=${t}]`);
      ok(
        'nothing locked: ' + t,
        await p.evaluate(
          () =>
            ![...document.querySelectorAll('.card.locked')].some((c) => !c.textContent.includes('Reach')) &&
            document.querySelectorAll('.card').length > 5,
        ),
      );
    }
    ok('no errors with the code', !er.length, er);
  });
}

async function practice() {
  await run({ w: 1100, h: 640 }, async (p, er) => {
    await noDraw(p);
    await p.evaluate(() => document.querySelector('.tiles [data-mode=practice]').click());
    await click(p, act('home', 'go'));
    await click(p, act('pad', 'mouse'));
    await tick(p, 4);
    ok('practice starts', (await screen(p)) === null);
    await p.keyboard.press('KeyP');
    await tick(p, 3);
    await wait(600);
    await click(p, '.gun[data-k=sniper]');
    ok(
      'pick a weapon',
      await p.evaluate(
        () =>
          G.self().load.includes('sniper') &&
          document.querySelector('[data-k=sniper]').getAttribute('aria-pressed') == 'true',
      ),
    );
    const fighters = () => p.evaluate(() => [...G.players.values()].filter((q) => q.bot && !q.dummy).length),
      show = (s) => p.evaluate((s) => document.querySelector(s).scrollIntoView(), s);
    await show('#bots');
    await click(p, '#bots');
    ok('sparring bots come', (await fighters()) > 0);
    await click(p, '#bots');
    ok('and go', (await fighters()) == 0);
    await show('[data-s=pause] [data-act=locker]');
    await click(p, act('pause', 'locker'));
    await click(p, '[data-tab=char]');
    await click(p, '.card:nth-child(2)');
    ok('new clothes keep the practice weapon', await p.evaluate(() => G.self().load.includes('sniper')));
    await p.keyboard.press('Escape');
    await tick(p, 2);
    await show('.chips .btn');
    await wait(420);
    await click(p, '.chips .btn');
    await tick(p, 3);
    ok('chaos on demand', (await screen(p)) === null && (await p.evaluate(() => !!(G.chaos.active || G.chaos.warn))));
    await p.keyboard.press('KeyP');
    await tick(p, 3);
    await show('[data-act=resetarena]');
    await wait(420);
    await click(p, '[data-act=resetarena]');
    await tick(p, 3);
    ok('reset arena', (await screen(p)) === null && (await p.evaluate(() => G.mode == 'practice')));
    await p.keyboard.press('KeyP');
    await tick(p, 3);
    await show('[data-s=pause] [data-act=leave]');
    await wait(420);
    await click(p, act('pause', 'leave'));
    ok('back to the menu', (await screen(p)) == 'home');
    // writes to the page while nothing much happens
    await p.evaluate(() => {
      G.start('match');
    });
    await tick(p, 20);
    await wait(3000);
    const w = await p.evaluate(
      () =>
        new Promise((r) => {
          let n = 0,
            f = 0;
          const o = new MutationObserver((l) => {
            n += l.length;
          });
          o.observe(document.querySelector('#hud'), {
            subtree: true,
            childList: true,
            attributes: true,
            characterData: true,
          });
          const t = () => {
            if (++f < 60) requestAnimationFrame(t);
            else {
              o.disconnect();
              r(n / 60);
            }
          };
          t();
        }),
    );
    ok('few page writes a frame', w < 3, w);
    ok('no errors in practice', !er.length, er);
  });
}
// the graphics card drops the picture
async function lost() {
  await run({ w: 900, h: 560 }, async (p, er) => {
    await p.evaluate(() => G.start('match'));
    await tick(p, 4);
    await p.evaluate(() => {
      window.lose = G.gl.getContext().getExtension('WEBGL_lose_context');
      lose.loseContext();
    });
    await wait(300);
    ok(
      'a lost picture pauses and offers Reload',
      await p.evaluate(
        () =>
          !document.querySelector('#overlay').hidden &&
          document.activeElement.textContent == 'Reload' &&
          G.screen == 'pause',
      ),
    );
    await p.keyboard.press('Escape');
    ok('Esc does not play on blind', (await screen(p)) == 'pause');
    if (shots) await p.screenshot({ path: shots + '/lost.png' });
    await p.evaluate(() => lose.restoreContext());
    await wait(800);
    ok(
      'the picture comes back',
      await p.evaluate(() => document.querySelector('#overlay').hidden && !document.querySelector('#menu').inert),
    );
    await p.evaluate(() => G.setScreen(null));
    await tick(p, 4);
    const lit = await p.evaluate(() => {
      const c = document.createElement('canvas'),
        x = c.getContext('2d'),
        s = new Set();
      c.width = 60;
      c.height = 40;
      G.gl.render(G.scene, G.cam);
      x.drawImage(G.gl.domElement, 0, 0, 60, 40);
      const d = x.getImageData(0, 0, 60, 40).data;
      for (let i = 0; i < d.length; i += 4) s.add([d[i] >> 4, d[i + 1] >> 4, d[i + 2] >> 4].join());
      return s.size;
    });
    ok('and it is drawn again', lit > 15, lit);
    if (shots) await p.screenshot({ path: shots + '/restored.png' });
    await p.evaluate(() => lose.loseContext());
    await wait(300);
    await Promise.all([p.waitForNavigation({ timeout: 20000 }), p.keyboard.press('Enter')]);
    await p.waitForFunction(() => window.G && G.ready, null, { timeout: 30000 });
    ok('Reload works from the keyboard', (await screen(p)) == 'home');
    const real = er.filter((e) => !/context|WebGL|shader|program/i.test(e));
    ok('no other errors', !real.length, real);
    er.length = 0;
  });
}

// broken and hostile save files
async function save() {
  let bad = [
    'null',
    '5',
    '"x"',
    '[]',
    '{',
    '{"set":null,"load":null}',
    '{"load":5,"char":"abc","fit":99,"skin":-3,"splats":"many","wins":null,"bananas":"x","own":7,"set":{"pad":"foot","aim":7,"autofire":"yes","quality":{}}}',
    '{"splats":1e999,"wins":-5,"bananas":-9,"own":[null,{},"gun:<b>"],"load":["nuke","toString","rpg","rpg",{}],"set":{"vol":"loud","fov":1e9,"sens":null,"music":-4,"shake":[],"freeze":{}}}',
    '{"fit":5,"skin":7,"wins":2,"splats":50,"bananas":1e300,"own":["skin:1","gun:nothere"],"nameIx":[1e9,"a"],"name":"<img src=x onerror=alert(1)>"}',
    '{"splats":1e300,"wins":1e300,"nameIx":[3,3],"skin":7,"fit":5,"char":1.5,"load":["sniper"]}',
    '{"splats":40,"skin":1,"skins":[2,7,"x",null,-1,1.5,{}]}',
    '{"skins":5}',
  ];
  await run({ w: 900, h: 560 }, async (p, er, { context, base }) => {
    await p.close();
    const open = async (url, f, v) => {
      const c = await context.browser().newContext({ viewport: { width: 900, height: 560 } }),
        q = await c.newPage();
      q.on('pageerror', (e) => er.push(e.message));
      await q.addInitScript(f, v);
      await q.goto(base + url);
      await q.waitForFunction(() => window.G && G.ready, null, { timeout: 50000 });
      return q;
    };
    bad = bad.map((b) => b.replace(/^\{(?=")/, '{"v":2,'));
    const q = await open(
      '',
      (v) => {
        if (!sessionStorage.in) {
          sessionStorage.in = 1;
          localStorage.setItem('monkemadness', v);
        }
      },
      bad[7],
    );
    ok('starts with a broken save', (await screen(q)) == 'home');
    await noDraw(q);
    for (const b of bad) {
      // the cleaning code runs again for each
      const r = await q.evaluate(async (b) => {
        const { SKINS, SHELF } = await import('./js/core.js');
        localStorage.setItem('monkemadness', b);
        G.save.load();
        G.ui.cleanSave();
        const d = G.save.data,
          s = d.set,
          wrong = [],
          int = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi;
        if (!int(d.char, 7) || !int(d.fit, 34) || !int(d.skin, 49) || Object.values(d.skins).some((x) => !int(x, 49)))
          wrong.push('look');
        if (!int(d.wins, 1e7)) wrong.push('progress ' + d.wins);
        if (
          d.load.length != 3 ||
          new Set(d.load).size != 3 ||
          d.load.some((k) => ['nuke', 'piano', 'blackhole'].includes(k))
        )
          wrong.push('load ' + d.load);
        for (const k of ['vol', 'music', 'sens', 'fov', 'shake', 'freeze']) if (!Number.isFinite(s[k])) wrong.push(k);
        if (s.fov > 110 || s.vol > 1 || s.music < 0) wrong.push('range');
        if (s.pad !== '' || s.aim != 'auto' || s.autofire !== false || s.quality != 'auto') wrong.push('controls');
        if (!int(d.bananas, 1e7) || !d.own.every((k) => /^\w+:\w+$/.test(k)))
          wrong.push('bananas ' + d.bananas + ' ' + d.own);
        const { owns } = G.rewards.road;
        if (
          !owns('skin', d.skin) ||
          Object.values(d.skins).some((x) => !owns('skin', x)) ||
          !owns('avatar', d.fit) ||
          d.load.some((k) => !owns('gun', k))
        )
          wrong.push('wears something locked');
        for (const x of ['home', 'settings', 'locker', 'road', 'home']) G.setScreen(x);
        G.start('match');
        await new Promise((r) => setTimeout(r, 60));
        G.leave();
        if (document.querySelector('img[onerror]')) wrong.push('name');
        return wrong;
      }, b);
      ok('save file ' + b.slice(0, 46), !r.length, r);
    }
    ok(
      'good settings are kept',
      await q.evaluate(() => {
        localStorage.setItem(
          'monkemadness',
          '{"set":{"pad":"trackpad","aim":"high","autofire":true,"quality":"low","sens":2}}',
        );
        G.save.load();
        G.ui.cleanSave();
        const s = G.save.data.set;
        return s.pad == 'trackpad' && s.aim == 'high' && s.autofire && s.quality == 'low' && s.sens == 2;
      }),
    );
    ok(
      'two tabs',
      await q.evaluate(() => {
        const d = G.save.data;
        d.bananas = 50;
        dispatchEvent(
          new StorageEvent('storage', { key: 'monkemadness', newValue: '{"bananas":700,"own":["skin:2"],"wins":"x"}' }),
        );
        return d.bananas == 700 && d.own.includes('skin:2') && d.own.includes('gun:minigun') && d.wins == 0;
      }),
    );
    await q.close();
    const z = await open('#room=qwbty', () => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('no', 'SecurityError');
        },
      });
    });
    await wait(500);
    ok(
      'works without storage',
      await z.evaluate(() => {
        G.start('match');
        G.leave();
        return G.screen == 'home';
      }),
    );
    ok('the link fills in the code', (await z.evaluate(() => document.querySelector('#code').value)) == 'QWBTY');
    ok('no errors from save files', !er.length, er);
  });
}

// bananas open things: the rewards page, the picture after a match, and using each kind
async function road() {
  await run({ w: 1280, h: 760 }, async (p, er) => {
    await noDraw(p);
    const look = looker(p, SIZES),
      is = async (name, s) => ok(name, (await screen(p)) === s, await screen(p));
    // exactly enough for the first n things
    const have = (n, more = 0) =>
      p.evaluate(
        ([n, more]) => {
          const d = G.save.data,
            R = G.rewards.road,
            l = R.items();
          Object.assign(d, {
            all: false,
            ups: {},
            own: [...R.START, ...l.slice(0, n).map((x) => x.id)],
            bananas: (n ? l[n - 1].price : 0) + more,
            load: ['minigun', 'shotgun', 'boomerang'],
            skin: 0,
            fit: 0,
            skins: {},
          });
          R.fresh.length = 0;
          G.setScreen('home');
        },
        [n, more],
      );
    const n = await p.evaluate(() => G.rewards.road.items().length),
      chosen = () => p.evaluate(() => document.querySelector('.rw[aria-current=true]').dataset.id);
    await have(4, 5);
    await look('home with the next one');
    ok(
      'home shows the next one',
      await p.evaluate(() => document.querySelector('.next').textContent.includes(G.rewards.road.next().name)),
    );
    await p.setViewportSize({ width: 1280, height: 760 });
    await tick(p, 2);
    await click(p, '.home .next');
    await is('and opens the road', 'road');
    await wait(900);
    const mid = () =>
      p.evaluate(() => {
        const b = document.querySelector('.rw[aria-current=true]').getBoundingClientRect();
        return Math.abs(b.left + b.width / 2 - innerWidth / 2);
      });
    ok(
      'at the next unlock',
      await p.evaluate(
        () =>
          document.querySelector('.rw[aria-current=true]').dataset.id == G.rewards.road.next().id &&
          document.querySelector('.info h3').textContent == G.rewards.road.next().name,
      ),
    );
    ok(
      'everything is on it, four are yours',
      await p.evaluate(
        (n) =>
          document.querySelectorAll('.rw').length == n &&
          document.querySelectorAll('.rail .yours').length == 4 &&
          document.querySelectorAll('.rail .soon').length == 1,
        n,
      ),
    );
    ok('pictures only near the window', (await p.evaluate(() => document.querySelectorAll('.rail .pic').length)) < n);
    const sl = () => p.evaluate(() => document.querySelector('.rail').scrollLeft),
      box = await p.evaluate(() => {
        const b = document.querySelector('.rail').getBoundingClientRect();
        return [b.left + b.width / 2, b.top + 60];
      });
    let was = await sl();
    await p.mouse.move(...box);
    await p.mouse.wheel(0, 400);
    await wait(300);
    ok('the wheel scrolls it', (await sl()) > was + 100, [was, await sl()]);
    was = await sl();
    const c0 = await chosen();
    await p.mouse.down();
    await p.mouse.move(box[0] + 150, box[1], { steps: 6 });
    await wait(150);
    await p.mouse.up();
    await wait(200);
    ok('so does pulling', (await sl()) < was - 100, [was, await sl()]);
    ok('a pull chooses nothing', (await chosen()) == c0);
    await p.evaluate(() => G.rewards.open());
    await wait(500);
    await p.evaluate(() => document.querySelector('.rw[aria-current=true]').focus());
    await p.keyboard.press('ArrowRight');
    await wait(900);
    ok('arrow keys go along it', (await chosen()) != c0 && (await mid()) < 200, [await chosen(), await mid()]);
    await look('rewards locked');
    await p.evaluate(() => G.rewards.open());
    await wait(300);
    await look('rewards next');
    await p.keyboard.press('Escape');
    await is('Esc goes back', 'home');

    // each kind opens, and can be used
    await have(n);
    const use = async (kind) => {
      await p.evaluate((k) => {
        const R = G.rewards.road;
        G.rewards.open(R.items().find((x) => x.kind == k).id);
      }, kind);
      await wait(450);
      if (await p.$('.info .btn')) await p.click('.info .btn');
      return p.evaluate((k) => {
        const d = G.save.data,
          x = G.rewards.road.items().find((x) => x.kind == k),
          b = document.querySelector('.info .btn');
        return {
          btn: b && b.textContent,
          on:
            k == 'gun'
              ? d.load[0] == x.key && d.load.length == 3
              : k == 'skin'
                ? d.load.every((g) => d.skins[g] == x.key)
                : d.fit == x.key,
        };
      }, kind);
    };
    for (const k of ['gun', 'skin', 'avatar']) {
      const r = await use(k);
      ok('use a ' + k, r.btn == 'In use' && r.on, r);
      if (k == 'gun') await look('rewards in use');
    }
    for (const k of ['power', 'streak']) {
      const r = await use(k);
      ok(`a ${k} has nothing to press`, !r.btn, r);
    }

    // the locker: a locked thing leads to its place on the road
    await have(0);
    await p.evaluate(() => {
      G.setScreen('locker');
      document.querySelector('[data-tab=gun]').click();
    });
    await look('locker with locks');
    const load = await p.evaluate(() => G.save.data.load.join());
    await p.evaluate(() => document.querySelector('.card.locked').click());
    await is('a locked gun opens the road', 'road');
    ok('and was not taken', (await p.evaluate(() => G.save.data.load.join())) == load);
    ok('at the right place', /^gun:/.test(await chosen()));
    await p.keyboard.press('Escape');
    await is('Esc on the road goes home', 'home');
    ok(
      'a loadout you do not own falls back',
      await p.evaluate(() => {
        Object.assign(G.save.data, { load: ['rpg', 'bees', 'nuke'], skin: 3, fit: 2 });
        G.ui.cleanSave();
        const q = G.save.data;
        return q.load.join() == 'minigun,shotgun,boomerang' && !q.skin && !q.fit;
      }),
    );

    // a whole match, a few bananas before the first unlock
    await have(0);
    await p.evaluate(() => {
      G.save.data.bananas = G.rewards.road.items()[0].price - 3;
      G.save.data.set.pad = 'mouse';
      G.start('match');
      G.freeze = 1e9;
    });
    await tick(p, 4);
    const at0 = await p.evaluate(() => G.save.data.bananas);
    await p.evaluate(() => G.rules.addScore(G.me, 7, 'splat'));
    await tick(p, 2);
    ok(
      'a splat pays at once',
      (await p.evaluate(() => G.save.data.bananas + document.querySelector('.gain').textContent)) == at0 + 7 + '+7',
    );
    await p.evaluate(() =>
      G.rules.addScore(
        [...G.players.keys()].find((k) => k != G.me),
        7,
        'splat',
      ),
    );
    ok("somebody else's does not", (await p.evaluate(() => G.save.data.bananas)) == at0 + 7);
    await p.evaluate(() => {
      G.freeze = 0;
      G.rules.take.t = 99;
      G.players.forEach((q) => {
        q.score = 20;
      });
      G.self().score = G.goal + 1;
      G.rules.take.t = 60; // a match under 40 s does not count
    });
    await p.waitForFunction(() => G.screen == 'results', null, { timeout: 25000 });
    ok(
      'finish and first place on top',
      await p.evaluate(
        () => G.rules.results.take.total >= 57 && /Finish/.test(document.querySelector('.earn .mine').textContent),
      ),
    );
    await p.waitForSelector('.news .btn', { timeout: 15000 });
    await look('results can unlock');
    await wait(900);
    await click(p, '.news .btn');
    await is('which goes to the road', 'road');
    await wait(400);
    await look('rewards can unlock');
    await click(p, '.info .buy');
    await wait(300);
    await p.evaluate(() => document.querySelector('.popover .btn.yel')?.click());
    await p.waitForFunction(() => G.screen == 'unlocked', null, { timeout: 15000 });
    await wait(700);
    ok(
      'the picture of the first one',
      await p.evaluate(() => document.querySelector('.mid h1').textContent == G.rewards.road.items()[0].name),
    );
    await look('unlocked');
    for (let i = 0; i < 4 && (await screen(p)) == 'unlocked'; i++) {
      await wait(650);
      await p.evaluate(() => [...document.querySelectorAll('.unlocked .row .btn')].at(-1).click());
      await tick(p, 3);
    }
    await is('then the road again', 'road');
    await p.keyboard.press('Escape');
    await is('and the results', 'results');
    const b1 = await p.evaluate(() => G.save.data.bananas);
    await wait(1200);
    ok('which pay nothing twice', (await p.evaluate(() => G.save.data.bananas)) == b1);
    ok('and nothing is shown twice', (await screen(p)) != 'unlocked');
    ok(
      'and it is saved',
      await p.evaluate(() => {
        const d = JSON.parse(localStorage.monkemadness);
        return d.bananas == G.save.data.bananas && d.own.length == G.save.data.own.length;
      }),
    );
    await p.evaluate(() => G.leave());
    await tick(p, 3);
    // practice: everything to try, nothing to earn
    const b2 = await p.evaluate(() => G.save.data.bananas);
    await p.evaluate(() => {
      G.start('practice');
      G.rules.addScore(G.me, 7, 'splat');
    });
    await tick(p, 3);
    ok('practice pays nothing', (await p.evaluate(() => G.save.data.bananas)) == b2);
    ok(
      'but has every power up',
      await p.evaluate(() => G.rules.powers().length == G.rewards.road.owned('power', true).length),
    );
    await p.evaluate(() => {
      G.leave();
      G.start('match');
    });
    await tick(p, 3);
    ok(
      'a match has those that somebody here opened',
      await p.evaluate(() => {
        const mine = G.rewards.road.owned('power').length,
          was = G.rules.powers().length,
          q = [...G.players.values()].find((q) => q.id != G.me);
        q.brings = ['ghost', 'nothere'];
        const bot = G.rules.powers().length;
        q.bot = false;
        const now = G.rules.powers();
        q.bot = true;
        return was == mine && bot == mine && now.includes('ghost') && !now.includes('nothere');
      }),
    );
    await p.evaluate(() => G.leave());
    await tick(p, 2);
    await have(n);
    await look('home with everything');
    await p.evaluate(() => G.rewards.open());
    await look('rewards at the end');
    ok('no errors on the road', !er.length, er);
  });
}

// throw everything about
async function locker() {
  await run({ w: 1100, h: 640 }, async (p, er) => {
    await noDraw(p);
    await allOpen(p);
    await click(p, act('home', 'locker'));
    await tick(p, 10);
    const box = await p.evaluate(() => {
      const b = document.querySelector('#lkstage').getBoundingClientRect();
      return [b.left, b.top, b.width, b.height];
    });
    const state = () => p.evaluate(() => G.locker.state()),
      rest = async () => {
        for (let i = 0; i < 60 && (await state()).some((o) => o.mode != 'rest'); i++) await tick(p, 10);
        return (await state()).every((o) => o.mode == 'rest');
      };
    const inside = (s) =>
      s.every((o) => isFinite(o.x + o.y) && Math.abs(o.x) <= o.hw + 1 && o.y > -1.5 && o.y < o.top + 2.5);
    const mx = box[0] + box[2] * 0.28,
      gx = box[0] + box[2] * 0.72,
      my = box[1] + box[3] * 0.55;
    let fine = true,
      flew = false;
    for (const [x, tx, ty] of [
      [mx, 900, -300],
      [gx, -200, 200],
      [mx, 300, 900],
      [gx, 2000, -500],
    ]) {
      await rest();
      await p.mouse.move(x, my);
      await p.mouse.down();
      for (let i = 1; i < 7; i++) {
        await p.mouse.move(x + ((tx - x) * i) / 6, my + ((ty - my) * i) / 6);
        fine &&= inside(await state());
      }
      await p.mouse.up();
      await tick(p, 2);
      for (let i = 0; i < 6; i++) {
        const s = await state();
        fine &&= inside(s);
        flew ||= s.some((o) => o.mode == 'fly');
        await tick(p, 4);
      }
    }
    ok('things fly', flew);
    ok('and never leave the stage', fine, await state());
    ok('everything lands back on its stand', await rest(), await state());
    await p.mouse.move(mx, my);
    await p.mouse.down();
    await p.mouse.move(mx + 30, my - 250, { steps: 4 });
    await tick(p, 2);
    await p.evaluate(() => dispatchEvent(new Event('blur')));
    await tick(p, 2);
    ok(
      'losing the window lets go',
      (await state()).every((o) => o.mode != 'held'),
      await state(),
    );
    await p.mouse.up();
    await rest();
    await p.mouse.move(gx, my);
    await p.mouse.down();
    await p.mouse.move(gx + 30, my - 250, { steps: 4 });
    await p.keyboard.press('Escape');
    await tick(p, 2);
    await p.mouse.up();
    ok('Esc while holding one', (await screen(p)) == 'home');
    await wait(420);
    await click(p, act('home', 'locker'));
    ok(
      'and it is back on its stand',
      (await state()).every((o) => o.mode == 'rest'),
    );
    await p.setViewportSize({ width: 500, height: 800 });
    await tick(p, 5);
    await p.setViewportSize({ width: 1100, height: 640 });
    await tick(p, 5);
    for (let i = 0; i < 20; i++)
      await p.evaluate((i) => {
        document.querySelectorAll('.tab')[i % 4].click();
        document.querySelectorAll('.card')[i % 4].click();
      }, i);
    // pictures come when they scroll into view
    await p.waitForFunction(
      () => {
        const l = [...document.querySelectorAll('.card .pic')].filter((c) => !c.dataset.ready);
        l[0]?.scrollIntoView();
        return !l.length;
      },
      null,
      { timeout: 40000 },
    );
    ok(
      'every card has a picture',
      await p.evaluate(() =>
        [...document.querySelectorAll('.card .pic')].every((c) =>
          c
            .getContext('2d')
            .getImageData(0, 0, c.width, c.height)
            .data.some((v, i) => i % 4 == 3 && v > 200),
        ),
      ),
    );
    await p.evaluate(() => document.querySelector('[data-s=locker] .btn').focus());
    await p.keyboard.press('Tab');
    ok(
      'keys reach the locker',
      await p.evaluate(() => !!document.activeElement.closest('[data-s=locker]')),
      await p.evaluate(() => document.activeElement.outerHTML.slice(0, 120)),
    );
    ok('no errors in the locker', !er.length, er);
  });
}
// the Fire button: hold, tap, and every way to let go
async function fire() {
  await run({ w: 1100, h: 640 }, async (p, er) => {
    await noDraw(p);
    await allOpen(p);
    await click(p, act('home', 'locker'));
    await tick(p, 4);
    await p.evaluate(() => {
      window.heard = [];
      const f = G.audio.play;
      G.audio.play = (n, o) => {
        heard.push([n, o?.pitch || 1]);
        f(n, o);
      };
    });
    const F = () =>
      p.evaluate(() => {
        const k = getComputedStyle(document.querySelector('#lkfire')).getPropertyValue('--k');
        return { ...G.locker.fire, css: +k, back: G.locker.state()[1].back };
      });
    const snap = async (n) => {
      if (!shots) return;
      await p.evaluate(() => {
        draw = true;
      });
      await tick(p, 2);
      await p.screenshot({ path: `${shots}/${n}.png` });
      await p.evaluate(() => {
        draw = false;
      });
    };
    const full = () => p.waitForFunction(() => !G.locker.fire.on && G.locker.fire.k == 1, null, { timeout: 6000 }),
      [x, y] = await at(p, '#lkfire');
    await p.mouse.click(x, y);
    await tick(p, 2);
    let f = await F();
    ok('a tap is a short pop', !f.on && f.shots > 0 && f.shots < 12, f);
    // your own monke is the target
    await full();
    await p.mouse.move(x, y);
    await p.mouse.down();
    const seen = new Set();
    let gone = 0;
    for (let i = 0; i < 24; i++) {
      await wait(100);
      const m = await p.evaluate(() => G.locker.state()[0]);
      seen.add(m.mode);
      gone = Math.max(gone, Math.hypot(m.x + 1.9, m.y - 1.5));
    }
    await p.mouse.up();
    ok('shots knock your monke about', seen.has('fly') && gone > 1, [...seen].join() + ' ' + gone.toFixed(1));
    await p.waitForFunction(() => G.locker.state()[0].mode == 'rest', null, { timeout: 15000 }).catch(() => {});
    ok('and he gets up again', (await p.evaluate(() => G.locker.state()[0].mode)) == 'rest');
    await full();
    await p.mouse.move(x, y);
    await p.mouse.down();
    await wait(1500);
    f = await F();
    ok('holding keeps firing', f.on && f.shots > 15 && f.k < 0.8 && f.k > 0.4, f);
    ok('the fill follows', Math.abs(f.css - f.k) < 0.03, f);
    ok('the gun is pushed back', f.back > 0.1, f);
    await snap('fire');
    await p.waitForFunction(() => !G.locker.fire.on, null, { timeout: 8000 });
    f = await F();
    ok('it runs out by itself', f.k < 0.3, f);
    const pitch = await p.evaluate(() => heard.filter((h) => h[0] == 'minigun').map((h) => h[1]));
    ok('and the pitch climbs near the end', pitch[0] == 1 && Math.max(...pitch) > 1.4, Math.max(...pitch));
    const s0 = (await F()).shots;
    await wait(300);
    ok('still holding does not start again', (await F()).shots == s0);
    await p.mouse.up();
    const stops = async (name, go) => {
      await full();
      await p.mouse.move(x, y);
      await p.mouse.down();
      await wait(150);
      const was = (await F()).on;
      await go();
      await tick(p, 1);
      f = await F();
      ok(name + ' stops it', was && !f.on, [was, f]);
      await p.mouse.up();
    };
    await stops('letting go', () => p.mouse.up());
    await stops('sliding off', () => p.mouse.move(x, y - 200));
    await stops('another window', () => p.evaluate(() => dispatchEvent(new Event('blur'))));
    await p.evaluate(() => document.querySelector('#lkfire').focus());
    for (const k of ['Space', 'Enter']) {
      await full();
      await p.keyboard.down(k);
      await wait(400);
      await p.keyboard.down(k);
      f = await F();
      await p.keyboard.up(k);
      ok('hold ' + k, f.on && !(await F()).on, f);
    }
    await stops('closing the locker', () => p.keyboard.press('Escape'));
    ok('and the locker closed', (await screen(p)) == 'home');
    await wait(420);
    // every gun at its own speed
    await click(p, act('home', 'locker'));
    await click(p, '[data-tab=gun]');
    const n = await p.evaluate(() => document.querySelectorAll('.card').length),
      slow = [];
    for (let i = 0; i < n; i++) {
      await p.evaluate((i) => {
        document.querySelectorAll('.card')[i].click();
      }, i);
      await full();
      const a = (await F()).shots;
      await p.evaluate(() => {
        heard.length = 0;
      });
      await p.mouse.move(x, y);
      await p.mouse.down();
      await wait(350);
      await snap('fire-' + i);
      await p.mouse.up();
      const k = (await F()).shots - a,
        [id, snd] = await p.evaluate(() => [G.save.data.load[0], heard.map((h) => h[0])]);
      if (k < 1 || !snd.includes(id)) slow.push([id, k]);
    }
    ok('all ' + n + ' guns fire with their own sound', !slow.length, slow);
    ok('no errors while firing', !er.length, er);
  });
}

async function sound() {
  await run({ w: 900, h: 560 }, async (p, er) => {
    await noDraw(p);
    // nothing may clip, and everything must end
    const r = await p.evaluate(async () => {
      const T = G.audio.test,
        out = {},
        loud = (b) => {
          let m = 0;
          for (let c = 0; c < 2; c++) for (const v of b.getChannelData(c)) m = Math.max(m, Math.abs(v));
          return m;
        };
      const all = [...new Set([...T.names(), ...T.ui()])],
        a = await T.render(
          all.length * 0.12 + 5,
          all.map((n, i) => [i * 0.12, () => T.sound(n, 1.5)]),
        );
      out.peak = loud(a.out);
      out.n = all.length;
      const d = a.out.getChannelData(0);
      out.tail = 0;
      for (let i = d.length - 20000; i < d.length; i++) out.tail = Math.max(out.tail, Math.abs(d[i]));
      const q = [];
      for (let i = 0; i < 60; i++)
        q.push([
          i * 0.03,
          () => {
            for (const n of ['boom', 'bigboom', 'minigun', 'siren', 'yell']) T.sound(n, 1.5);
          },
        ]);
      out.pile = loud((await T.render(4, q)).out);
      return out;
    });
    ok(`${r.n} sounds stay under the ceiling`, r.peak > 0.1 && r.peak < 0.9 && r.pile < 0.9, r);
    ok('and all stop', r.tail < 0.01, r);
    // every gun with a few skins: heard, never too loud. dev/test.skins.js tries every skin
    const sk = await p.evaluate(async () => {
      const T = G.audio.test,
        bad = [],
        { WEAPONS } = await import('./js/core.js');
      const body = async (g, s) => {
        const { out } = await T.render(
          1,
          [0, 0.05, 0.1, 0.15].map((t) => [t, () => T.sound(g, 1.3, s)]),
        );
        let m = 0,
          e = 0,
          lo = 0;
        /* ears hardly hear deep bass */ for (const v of out.getChannelData(0)) {
          m = Math.max(m, Math.abs(v));
          lo += (v - lo) * 0.055;
          e += (v - lo) ** 2;
        }
        return [m, Math.sqrt(e)];
      };
      for (const g in WEAPONS)
        if (!WEAPONS[g].power) {
          const plain = await body(g, 0);
          for (const s of [1, 3, 6, 7]) {
            const [m, e] = await body(g, s);
            if (m > 0.9 || m < 0.1 || e > plain[1] * 3 || e < plain[1] * 0.38) bad.push([g, s, m, e / plain[1]]);
          }
        }
      return bad;
    });
    ok('skin sounds are loud enough and not too loud', !sk.length, sk);
    // weapons: as loud as each other, no two alike, each skin heard, and a fight of 8 stays clean
    const s = await p.evaluate(async () => {
      const E = await import('./dev/ear.js'),
        T = G.audio.test,
        defs = G.weapons.defs,
        { WEAPONS, SKINS } = await import('./js/core.js'),
        all = await E.survey(T, defs),
        skins = {};
      for (const g in WEAPONS)
        if (!WEAPONS[g].power) {
          const plain = await E.shots(T, g, defs);
          skins[g] = [];
          const at = 4 * Object.keys(skins).length;
          for (let j = 0; j < 4; j++) {
            const s = 1 + ((at + j) % (SKINS.length - 1));
            const a = await E.shots(T, g, defs, { skin: s });
            skins[g].push([E.apart(a, plain).all, a.loud - plain.loud, s]);
          }
        }
      const fights = [
          ['minigun', 'smg', 'smgs', 'rifle', 'flame', 'duals', 'freeze', 'burst'],
          ['minigun', 'minigun', 'smg', 'smg', 'smgs', 'smgs', 'flame', 'flame'],
          ['rifle', 'rpg', 'shotgun', 'sniper', 'handcannon', 'boombox', 'bees', 'pistol'],
        ],
        crowd = [];
      for (const f of fights)
        crowd.push({
          all: await E.crowd(T, defs, f),
          others: await E.crowd(T, defs, [null, ...f.slice(1)]),
          busy: await E.crowd(T, defs, f, ['boom', 'hurt', 'head']),
        });
      const far = {};
      for (const g of ['shotgun', 'minigun', 'pistol']) {
        far[g] = [];
        for (const d of [0, 5, 20, 45]) {
          const a = await E.shots(T, g, defs, { far: d });
          far[g].push([a.loud, a.pitch]);
        }
      }
      const top = {};
      for (const n of ['hit', 'head', 'hurt', 'pop', 'boom', 'reload', 'loaded', 'empty'])
        top[n] = E.listen((await T.render(2, [[0.02, () => T.sound(n)]])).out).loud;
      return {
        ...all,
        pairs: all.pairs.slice(0, 12),
        median: all.pairs[all.pairs.length >> 1].all,
        skins,
        crowd,
        far,
        top,
      };
    });
    const n1 = (v, d = 1) => v.toFixed(d).padStart(d + 5);
    console.log(
      `weapon        dB     low    peak seconds    Hz  sources   (dB from the middle one, ${s.mid.toFixed(1)})`,
    );
    for (const g of s.guns)
      console.log(
        g.n.padEnd(11) +
          n1(g.loud) +
          '  ' +
          n1(g.low) +
          ' ' +
          n1(g.peak, 2) +
          ' ' +
          n1(g.long, 2) +
          n1(g.pitch, 0).padStart(7) +
          n1(g.cost, 0),
      );
    console.log('closest pairs (pitch, shape, all), median ' + s.median.toFixed(2));
    for (const q of s.pairs) console.log(`  ${q.a} ${q.b}`.padEnd(26) + n1(q.pitch, 3) + n1(q.shape, 3) + n1(q.all, 3));
    console.log('skins: how different / dB louder');
    for (const g in s.skins)
      console.log('  ' + g.padEnd(11) + s.skins[g].map(([a, l]) => a.toFixed(2) + '/' + l.toFixed(1)).join('  '));
    for (const c of s.crowd)
      for (const k in c)
        console.log(
          ('  fight, ' + k).padEnd(16) +
            Object.entries(c[k])
              .map(([a, v]) => a + ' ' + +v.toFixed(3))
              .join('  '),
        );
    console.log(
      'at 0, 5, 20, 45 m, dB/Hz ',
      JSON.stringify(s.far, (_, v) => (typeof v == 'number' ? Math.round(v) : v)),
    );
    console.log(
      'alone, dB ',
      JSON.stringify(s.top, (_, v) => (typeof v == 'number' ? +v.toFixed(1) : v)),
    );
    const odd = s.guns.filter(
      (g) => Math.abs(g.loud) > (WEAPONS_BARE.has(g.n) ? 7.6 : 6.9) || g.peak > 0.9 || g.cost > 14,
    );
    ok('weapons are about as loud as each other', !odd.length, odd);
    const twins = s.pairs.filter((q) => q.all < 0.1);
    ok('no two weapons sound alike', !twins.length, twins);
    const mute = Object.entries(s.skins)
      .flatMap(([g, l]) => l.map(([a, d], i) => [g, l[i][2], a, d]))
      .filter((q) => q[2] < 0.02 || Math.abs(q[3]) > 8.1);
    ok('every skin is heard on every weapon', !mute.length, mute);
    ok(
      '8 firing at once do not clip and all stop',
      s.crowd.every(
        (c) =>
          [c.all, c.others, c.busy].every((v) => v.peak < 0.9 && v.hot < 0.15 && v.sources < 170 && v.voices < 31) &&
          c.all.tail < 0.01,
      ),
      s.crowd,
    );
    ok(
      'mine is louder than everybody else',
      s.crowd.every((c) => c.all.loud > c.others.loud),
      s.crowd.map((c) => [c.all.loud, c.others.loud]),
    );
    ok(
      'far shots are quieter',
      Object.values(s.far).every((l) => l[1][0] > l[3][0] && l[0][0] > l[1][0]),
      s.far,
    );
    await p.evaluate(() => {
      window.said = [];
      const u = G.audio.ui;
      G.audio.ui = (n) => {
        said.push(n);
        u(n);
      };
    });
    const quiet = [],
      press = [];
    for (const s of ['home', 'pad', 'rank', 'settings', 'locker', 'road']) {
      await p.evaluate((s) => G.setScreen(s), s);
      await tick(p, 2);
      for (const [i, b] of (await p.$$(`[data-s=${s}] button, [data-s=${s}] input`)).entries()) {
        const q = await b.boundingBox();
        if (
          !q ||
          (await b.isDisabled()) ||
          !(await b.evaluate(
            (e, [x, y]) => {
              const t = document.elementFromPoint(x, y);
              return t && (e.contains(t) || t.closest('.slide')?.contains(e));
            },
            [q.x + q.width / 2, q.y + q.height / 2],
          ))
        )
          continue;
        await p.mouse.move(2, 300);
        await p.evaluate(() => {
          said.length = 0;
        });
        await p.mouse.move(q.x + q.width / 2, q.y + q.height / 2);
        const n = await p.evaluate(() => said.filter((x) => x == 'hover').length);
        if (n != 1) quiet.push([s, i, n]);
      }
    }
    ok('every control has one hover sound', !quiet.length, quiet);
    for (const [s, sel] of [
      ['home', '[data-act=roll]'],
      ['locker', '.card'],
      ['locker', '[data-tab=gun]'],
      ['locker', '.slot'],
      ['settings', '[data-v=high]'],
      ['settings', '[data-set=autofire]'],
      ['settings', '.tog span'],
      ['home', '[data-act=settings]'],
    ]) {
      await p.evaluate((s) => G.setScreen(s), s);
      if (sel == '.slot') await click(p, '[data-tab=gun]');
      await p.evaluate(() => {
        said.length = 0;
      });
      await click(p, `[data-s=${s}] ${sel}`);
      const n = await p.evaluate(() => said.filter((x) => x != 'hover'));
      if (n.length != 1) press.push([s, sel, n]);
    }
    ok('and one press sound', !press.length, press);
    const st = () => p.evaluate(() => G.audio.stats().state);
    ok('sound is awake after the first click', (await st()) == 'running');
    await p.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await wait(300);
    ok('quiet in a hidden tab', (await st()) == 'suspended');
    await p.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await wait(400);
    ok('music returns with the tab', (await st()) == 'running');
    // three seconds of blasts in a row
    await p.evaluate(() => {
      G.start('match');
      G.setScreen('settings');
    });
    const f = await p.evaluate(async () => {
      const fx = await import('./js/fx.js'),
        L = G.scene.children.find((o) => o.isPointLight && 'power0' in o);
      let was = 0,
        n = 0;
      for (let i = 0; i < 90; i++) {
        if (i % 4 == 0) G.fx.explode(G.cam.position.clone().addScalar(6), 4, { quiet: 1 });
        const a = L.power0;
        if (a > was * 1.5 + 30) n++;
        G.raw = 1 / 30;
        fx.update(G, 1 / 30);
        was = L.power0;
      }
      return n / 3;
    });
    ok('at most three flashes a second', f > 0 && f <= 3, f);
    ok('no errors with sound', !er.length, er);
  });
}

module.exports = { run, ok, tick, screen, check };
// fling the monke on the home page
async function hero() {
  const film = (p) =>
    p
      .evaluate(() => {
        // pictures on demand, so a throw takes the same steps on every machine
        let cb = null,
          now = performance.now();
        // drawing is most of the time here, and nothing below looks at the picture
        G.gl.render = () => {};
        window.requestAnimationFrame = (f) => {
          cb = f;
          return 1;
        };
        window.go = (n) => {
          for (; n--;) {
            now += 16;
            const f = cb;
            cb = null;
            f?.(now);
          }
          return G.hero();
        };
        // on until he is in this mode, and every mode on the way there
        window.until = (m, max = 500) => {
          const seen = [];
          while (max-- && G.hero().mode != m) {
            const s = go(1);
            if (seen.at(-1) != s.mode) seen.push(s.mode);
          }
          return seen;
        };
      })
      .then(() => p.waitForTimeout(200))
      .then(() => p.evaluate(() => go(2)));
  const fling = async (p, s, dx, dy) => {
    await p.mouse.move(s.x, s.y);
    await p.mouse.down();
    await p.mouse.move(s.x - 20, s.y - 20, { steps: 3 });
    await p.evaluate(() => go(4));
    for (let i = 1; i < 5; i++) await p.mouse.move(s.x - 20 + (dx * i) / 4, s.y - 20 + (dy * i) / 4);
    await p.mouse.up();
  };
  for (const [w, h] of [
    [800, 450],
    [390, 844],
  ])
    await run({ w, h }, async (p) => {
      const at = w + 'x' + h + ' ',
        s = await film(p),
        cls = () => p.evaluate(() => document.querySelector('.home').className);
      await p.mouse.move(s.x, s.y);
      const on = await cls();
      await p.mouse.move(6, h - 6);
      ok(at + 'grab cursor only over the monke', /over/.test(on) && !/over/.test(await cls()), on);
      await p.mouse.move(s.x, s.y);
      await p.mouse.down();
      await p.mouse.up();
      ok(at + 'a click only pokes him', (await p.evaluate(() => go(3))).mode == 'rest');
      await p.evaluate(() => go(60));
      await fling(p, s, w > h ? -60 : 60, -40);
      const fly = await p.evaluate(() => go(2)),
        seen = await p.evaluate(() => until('rest')),
        back = await p.evaluate(() => go(90));
      ok(
        at + 'he flies, catches himself and jets back to his place',
        fly.mode == 'fly' &&
          /jet,drop,rest$/.test(seen.join()) &&
          Math.hypot(back.x - s.x, back.y - s.y) < 14 &&
          !back.lit &&
          !back.puffs,
        { fly, seen, back, s },
      );
      await fling(p, s, w > h ? -500 : 300, 0);
      await p.evaluate(() => until('jet'));
      const m = await p.evaluate(() => go(70));
      await p.mouse.move(m.x, m.y);
      const free = await p.evaluate(
        ([x, y]) => !document.elementFromPoint(x, y)?.closest('button,input,a'),
        [m.x, m.y],
      );
      await p.mouse.down();
      const again = await p.evaluate(() => go(2));
      await p.mouse.up();
      ok(
        at + (free ? 'grabbed again on the way back' : 'a button in front of him wins'),
        (again.mode == 'held') == free,
        again,
      );
      // leave in the middle of it
      await p.evaluate(() => {
        G.setScreen('settings');
        go(3);
        G.setScreen('home');
        go(2);
      });
      const home = await p.evaluate(() => G.hero());
      ok(
        at + 'back in his place after another screen',
        home.mode == 'rest' && !home.lit && !home.puffs && Math.hypot(home.x - s.x, home.y - s.y) < 14,
        home,
      );
      await fling(p, s, w > h ? -60 : 60, -40);
      await p.evaluate(() => go(5));
      await p.evaluate(() => {
        G.save.data.set.pad = 'mouse';
      });
      await p.click('[data-act=go]');
      await p
        .waitForFunction(() => G.screen == null && !document.querySelector('#curtain.shut'), null, { timeout: 6000 })
        .catch(() => {});
      await p.evaluate(() => go(5));
      ok(
        at + 'Play works while he flies',
        await p.evaluate(() => G.mode == 'match' && G.screen == null && G.hero().mode == 'rest'),
      );
    });
}

// everybody in a lobby is to be seen on their card, in both kinds of lobby
async function crew() {
  await run({ w: 900, h: 600 }, async (p, er) => {
    await p.evaluate(() => {
      Object.defineProperty(G.net, 'room', { configurable: true, get: () => window.fakeRoom || null });
      Object.defineProperty(G.net, 'code', { configurable: true, get: () => (window.fakeRoom ? 'WQMWK' : '') });
    });
    for (const duel of [false, true, false, true])
      for (const n of [1, 2]) {
        await p.evaluate(
          ([duel, n]) => {
            window.fakeRoom = {
              random: false,
              duel,
              host: true,
              bots: false,
              people: Array.from({ length: n }, (x, i) => ({
                id: 'p' + i,
                me: !i,
                host: !i,
                name: 'Waffle',
                look: { char: i, fit: i },
              })),
            };
            G.setScreen('home');
            G.setScreen(duel ? 'duel' : 'join');
          },
          [duel, n],
        );
        await p.waitForTimeout(700);
        const ink = await p.evaluate(() =>
          [...document.querySelectorAll('.dancers canvas')]
            .filter((c) => c.offsetWidth)
            .map((c) => {
              const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
              let k = 0;
              for (let i = 3; i < d.length; i += 16) k += d[i] > 20;
              return k;
            }),
        );
        ok(
          `${n} to be seen in a ${duel ? '1v1' : 'friends'} lobby`,
          ink.length == n && ink.every((k) => k > 1200),
          ink,
        );
      }
    ok('no errors in the lobbies', !er.length, er);
  });
}

// ranks and streaks: the points, one pay for a match, the rank skins and the screens
async function ranks() {
  await run({ w: 1280, h: 760 }, async (p, er) => {
    await noDraw(p);
    const look = looker(p, SIZES);
    const r = await p.evaluate(async () => {
      const K = await import('./js/ranks.js'),
        wrong = [],
        is = (name, a, b) => {
          if (JSON.stringify(a) != JSON.stringify(b)) wrong.push([name, a, b]);
        };
      const play = (d, o) =>
        K.after(d, { mode: 'match', of: 8, place: 1, people: false, level: 'medium', day: '2026-03-01', ...o });
      const at = (pts, best) => ({ rank: { pts, best, wins: 0, games: 0 }, runs: K.clean({}).runs }),
        got = (pts, o) => play(at(pts, K.rankOf(pts).i), o).pts - pts;
      is(
        'the table for eight',
        [1, 2, 3, 4, 5, 6, 7, 8].map((place) => got(600, { place, people: true })),
        [43, 30, 19, 8, -2, -10, -16, -22],
      );
      is(
        'easy, medium, hard',
        ['easy', 'medium', 'hard'].map((level) => got(600, { level })),
        [12, 27, 37],
      );
      is('fewer players', [got(600, { of: 2 }), got(600, { of: 2, place: 2 })], [27, -14]);
      is(
        'a 1v1',
        [
          got(600, { mode: 'duel', won: true, people: true }),
          got(600, { mode: 'duel', people: true }),
          got(600, { mode: 'duel', draw: true }),
        ],
        [35, -20, 0],
      );
      is(
        'weak bots and losses at the top',
        [got(3500, { level: 'easy' }), got(3500, {}), got(3500, { place: 8, people: true })],
        [3, 12, -33],
      );
      is('horror', [got(600, { mode: 'horror', won: true, people: true }), got(600, { mode: 'horror' })], [15, 0]);
      is('practice', play(at(0, 0), { mode: 'practice' }), null);
      is('Wood loses nothing', got(50, { place: 8 }), 0);
      is('Bronze loses half', got(300, { place: 8 }), -7);
      is(
        'never below a rank you reached',
        [play(at(841, 3), { place: 8 }).pts, play(at(840, 3), { place: 8 }).pts],
        [840, 840],
      );
      const d = at(0, 0);
      is(
        'wins in a row',
        [1, 2, 3, 4, 5, 6, 7].map(() => play(d, {}).lines[1]?.[1] || 0),
        [0, 6, 9, 12, 15, 15, 15],
      );
      is('a loss ends them', (play(d, { place: 2 }), [d.runs.win, d.runs.winBest]), [0, 7]);
      const e = at(175, 0),
        up = play(e, {});
      is(
        'a new rank and its skin',
        [up.up, up.skin, e.rank.best, K.rankOf(e.rank.pts).label],
        [1, K.SKINS[1], 1, 'Bronze III'],
      );
      const f = at(0, 0),
        days = (day) => (play(f, { day }), f.runs.days);
      is(
        'days in a row',
        ['2026-02-27', '2026-02-28', '2026-02-28', '2026-03-01', '2026-03-04'].map(days),
        [1, 2, 2, 3, 1],
      );
      is('the best days stay', f.runs.daysBest, 3);
      is('days shown', [K.daysNow(f, '2026-03-05'), K.daysNow(f, '2026-03-06')], [1, 0]);
      is('knockouts', [1, 2, 3].map(() => K.knock(f)).concat((K.down(f), K.knock(f)), f.runs.koBest), [
        true,
        true,
        true,
        false,
        3,
      ]);
      is(
        'a broken save',
        (({ pts, best, wins, games }) => ({ pts, best, wins, games }))(
          K.clean({ rank: { pts: 'x', best: 99 }, runs: { day: 7, win: -2 } }).rank,
        ),
        { pts: 4320, best: 7, wins: 0, games: 0 },
      );
      return wrong;
    });
    ok('the points and streaks', !r.length, r);

    const rank = (pts, best) =>
      p.evaluate(
        ([pts, best]) => {
          Object.assign(G.save.data, { all: false, rank: { pts, best, wins: 0, games: 0 } });
          G.save.data.set.pad = 'mouse';
          G.setScreen('home');
        },
        [pts, best],
      );
    await rank(620, 2);
    await look('home with a rank');
    await openScreen(p, 'rank');
    await look('rank');
    await rank(4700, 7);
    await openScreen(p, 'rank');
    await look('rank Kong');
    await rank(0, 0);
    await p.evaluate(() => {
      G.setScreen('locker');
      document.querySelector('[data-tab=skin]').click();
    });
    const gold = () =>
      p.evaluate(async () => {
        const { SKINS } = await import('./js/ranks.js'),
          c = document.querySelector(`.card[data-id="${SKINS[3]}"]`);
        return { locked: c.classList.contains('locked'), words: c.querySelector('.cstat').textContent };
      });
    ok('a rank skin is locked', JSON.stringify(await gold()) == '{"locked":true,"words":"Reach Gold"}', await gold());
    await look('locker with rank skins');
    ok(
      'and cannot be worn',
      await p.evaluate(async () => {
        const { SKINS } = await import('./js/ranks.js');
        G.save.data.skin = SKINS[3];
        G.ui.cleanSave();
        return G.save.data.skin == 0;
      }),
    );
    await rank(900, 3);
    await p.evaluate(() => {
      G.setScreen('locker');
      document.querySelector('[data-tab=skin]').click();
    });
    ok('then owned', !(await gold()).locked);

    // a whole match into a new rank: paid once, whatever happens after
    await rank(175, 0);
    await p.evaluate(() => {
      G.start('match');
      G.freeze = 1e9;
    });
    await tick(p, 4);
    await p.evaluate(() => {
      G.freeze = 0;
      G.rules.take.t = 99;
      G.players.forEach((q) => {
        q.score = 20;
      });
      G.self().score = G.goal + 1;
      G.rules.take.t = 60; // a match under 40 s does not count
    });
    await p.waitForFunction(() => G.screen == 'results', null, { timeout: 25000 });
    const paid = await p.evaluate(() => G.save.data.rank.pts);
    ok('the match is paid', paid > 175 && (await p.evaluate(() => G.save.data.rank.games == 1)), paid);
    await p.evaluate(() => G.local('over', {}));
    ok('only once', (await p.evaluate(() => G.save.data.rank.pts)) == paid);
    await p.waitForFunction(() => G.screen == 'unlocked', null, { timeout: 20000 });
    const shown = [];
    for (let i = 0; i < 4 && (await screen(p)) == 'unlocked'; i++) {
      await wait(650);
      shown.push(await p.evaluate(() => document.querySelector('.mid h1').textContent));
      await p.evaluate(() => [...document.querySelectorAll('.unlocked .row .btn')].at(-1).click());
      await tick(p, 3);
    }
    ok(
      'the new skin is shown',
      shown.includes(
        await p.evaluate(async () => {
          const { SKINS } = await import('./js/ranks.js'),
            { SKINS: all } = await import('./js/core.js');
          return all[SKINS[1]][0];
        }),
      ),
      shown,
    );
    await look('results with a new rank');
    await p.evaluate(() => {
      G.leave();
      G.start('match');
      G.time = 100;
      G.setScreen('pause');
      document.querySelector('[data-s=pause] [data-act=leave]').click();
    });
    ok('leaving a match early costs nothing', (await p.evaluate(() => G.save.data.rank.pts)) == paid);
    await p.evaluate(() => {
      G.start('duel');
      G.time = 100;
      G.rules.take.t = 99;
      G.setScreen('pause');
      document.querySelector('[data-s=pause] [data-act=leave]').click();
    });
    {
      const k = await p.evaluate(() => G.save.data.rank);
      ok('leaving a 1v1 is a loss', k.games == 2 && k.pts >= 180, k);
    }
    await p.evaluate(() => {
      G.start('match');
      G.hitstop = () => {};
      G.freeze = 1e9;
    });
    await tick(p, 3);
    await p.evaluate(() => {
      dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab' }));
    });
    await look('scores with ranks');
    ok('no errors with ranks', !er.length, er);
  });
}

// the map behind the menus: the one asked for, a random one after practice
async function backdrop() {
  await run({ w: 900, h: 560, url: '?bg=temple' }, async (p, er) => {
    // the map that is built, and how much of it one picture draws
    const picture = () =>
      p.evaluate(() => {
        G.gl.render(G.scene, G.cam);
        return { screen: G.screen, map: G.world.map.id, tris: G.gl.info.render.triangles };
      });
    const first = await picture();
    ok(
      '?bg=temple shows that map behind the menu',
      first.screen == 'home' &&
        first.map == 'temple' &&
        (await p.evaluate(() => G.maps.behind() == 'temple')) &&
        first.tris > 1000,
      first,
    );
    // as if I came out of practice again and again
    const draws = await p.evaluate(async () => {
      await G.maps.all();
      return Array.from({ length: 60 }, () => {
        G.was = 'practice';
        const id = G.maps.behind();
        return G.maps.known(id) ? id : 'unknown ' + id;
      });
    });
    ok(
      'the random choice uses many maps and only known ones',
      new Set(draws).size > 3 && !draws.some((id) => id.startsWith('unknown')),
      [...new Set(draws)],
    );
    await p.evaluate(() => G.start('practice'));
    await tick(p, 4);
    await p.evaluate(() => G.leave());
    await tick(p, 4);
    const after = await picture();
    ok(
      'after practice there is still a picture',
      after.screen == 'home' && after.map != 'yard' && after.tris > 1000,
      after,
    );
    ok('no errors behind the menu', !er.length, er);
  });
}

(async () => {
  if (want('menus')) await menus();
  if (want('even')) await even();
  if (want('hud')) await hud();
  if (want('touch')) await hud(true);
  for (const [k, f] of Object.entries({
    crew,
    duel,
    rounds,
    block,
    ride,
    flow,
    practice,
    lost,
    save,
    secret,
    road,
    ranks,
    locker,
    fire,
    hero,
    sound,
    backdrop,
  }))
    if (want(k)) await f();
  if (want('duel')) await duel(true);
  console.log(bad ? bad + ' FAILED' : 'ALL PASS');
  process.exitCode = bad ? 1 : 0;
})();
