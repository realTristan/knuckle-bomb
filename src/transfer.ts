// Move to another computer: the whole save as one code (or a file), and back. Nothing is sent anywhere.
// MM1.<the save, deflated, base64url>.<checksum>
//
// Called by: main.ts (init adds the button to Settings). Own page only. "Replace" writes the other save and reloads.
// Careful: what is read is untrusted, it must go through the same cleaning as the stored save (checked) and the size
// limits above stay. The panel closes with its screen: a hidden one once kept eating keys.
import { copyText } from './matchcode.ts';
import { icon } from './icons.ts';

const HEAD = 'MM1',
  LONGEST = 4e5,
  BIGGEST = 2e6;
const sum = (bytes) => {
  let h = 2166136261;
  for (const b of bytes) {
    h = Math.imul(h ^ b, 16777619) >>> 0;
  }
  return h.toString(36);
};
async function read(stream, most) {
  const r = stream.getReader(),
    parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) {
      break;
    }
    if ((n += value.length) > most) {
      r.cancel();
      throw new Error('too big');
    }
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
/** Save to code. */
export async function pack(data) {
  const z = await read(
    new Blob([JSON.stringify(data)]).stream().pipeThrough(new CompressionStream('deflate-raw')),
    BIGGEST,
  );
  let s = '';
  for (let i = 0; i < z.length; i += 8192) {
    s += String.fromCharCode(...z.subarray(i, i + 8192));
  }
  return `${HEAD}.${btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.${sum(z)}`;
}
/** Code to save. Throws on anything damaged or too big. */
export async function unpack(code) {
  const t = String(code).replace(/\s+/g, '');
  const m = t.length <= LONGEST && /^MM1\.([\w-]+)\.([0-9a-z]{1,7})$/.exec(t);
  if (!m) {
    throw new Error('not a code');
  }
  const z = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  if (sum(z) != m[2]) {
    throw new Error('damaged');
  }
  const out = await read(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw')), BIGGEST);
  return JSON.parse(new TextDecoder().decode(out));
}

let G, panel, opener;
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
const button = (c, txt, snd, f) => {
  const b = el('button', 'btn ' + c, txt);
  b.type = 'button';
  b.dataset.snd = snd;
  b.onclick = f;
  return b;
};
const CROSS = icon('cross');
const MOVE =
  '<svg viewBox="0 0 32 32" aria-hidden="true" stroke="#1c1230" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"><rect x="2" y="5" width="19" height="14" rx="3" fill="#4be1ff"/><path d="M8 24h7M11.500 19v5" fill="none"/><path d="M14 13h9V9l7 8-7 8v-4h-9z" fill="#ffcb1f"/></svg>';

// the other save as the game would keep it. Goes through the same cleaning as the one in this browser
function checked(other) {
  const mine = G.save.data;
  if (!other || typeof other !== 'object' || other.v !== mine.v) {
    throw new Error('other version');
  }
  try {
    G.save.data = { ...other, set: { ...mine.set, ...other.set } };
    G.ui.cleanSave();
    G.save.data.name ||= mine.name;
    return G.save.data;
  } finally {
    G.save.data = mine;
  }
}
const about = (d) => `${d.name}, ${d.bananas.toLocaleString('en-US')} bananas, ${d.own.length} things`;

function open(on) {
  panel.hidden = !on;
  if (on) {
    start();
    panel.querySelector('.gl-body .btn').focus({ preventScroll: true });
  } else if (G.screen == 'settings') {
    opener.focus({ preventScroll: true });
  }
}
function start() {
  const body = panel.querySelector('.gl-body');
  const out = el('textarea', 'gl-code'),
    give = el('div', 'gl-row'),
    say = el('p', 'gl-say');
  out.readOnly = true;
  out.hidden = true;
  out.setAttribute('aria-label', 'Your code');
  say.setAttribute('role', 'status');
  const copy = button('white', 'Copy', 'press', async () => {
    copy.textContent = (await copyText(out.value)) ? 'Copied' : 'No luck';
    setTimeout(() => {
      copy.textContent = 'Copy';
    }, 1400);
  });
  const save = button('white', 'Download', 'press', () => {
    const a = el('a'),
      url = URL.createObjectURL(new Blob([out.value], { type: 'text/plain' }));
    a.href = url;
    a.download = 'monke-madness-save.txt';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  });
  copy.hidden = save.hidden = true;
  const make = button('yel', 'Make code', 'start', async () => {
    try {
      out.value = await pack(G.save.data);
    } catch {
      say.textContent = 'This browser cannot do it';
      return;
    }
    out.hidden = copy.hidden = save.hidden = false;
    make.hidden = true;
    out.select();
  });
  give.append(make, copy, save);

  const in_ = el('textarea', 'gl-code'),
    take = el('div', 'gl-row'),
    file = el('input');
  in_.placeholder = 'Paste a code';
  in_.spellcheck = false;
  in_.setAttribute('aria-label', 'Code from the other computer');
  file.type = 'file';
  file.accept = '.txt,text/plain';
  file.hidden = true;
  const load = async () => {
    say.textContent = '';
    let d;
    try {
      d = checked(await unpack(in_.value));
    } catch (e) {
      say.textContent = e.message == 'other version' ? 'That code is from another version' : 'That code does not work';
      G.audio?.ui?.('error');
      return;
    }
    ask(d);
  };
  file.onchange = async () => {
    const f = file.files[0];
    file.value = '';
    if (!f || f.size > LONGEST) {
      if (f) {
        say.textContent = 'That file is not a code';
      }
      return;
    }
    in_.value = await f.text();
    load();
  };
  take.append(
    button('white', 'Load', 'press', load),
    button('white', 'Open file', 'press', () => file.click()),
    file,
  );
  body.replaceChildren(el('h4', '', 'Your code'), out, give, el('h4', '', 'Bring one here'), in_, take, say);
}
function ask(d) {
  const body = panel.querySelector('.gl-body'),
    row = el('div', 'gl-row'),
    now = el('p', 'gl-who'),
    next = el('p', 'gl-who gl-next');
  now.append(el('small', '', 'Here now'), el('b', '', about(G.save.data)));
  next.append(el('small', '', 'From the code'), el('b', '', about(d)));
  const no = button('white', 'Keep mine', 'back', start);
  row.append(
    button('pink', 'Replace', 'start', () => {
      // newer than anything another tab holds: they take it whole
      d.era = Date.now();
      G.save.data = d;
      G.save.write();
      location.reload();
    }),
    no,
  );
  body.replaceChildren(el('h4', '', 'Replace your progress?'), now, next, row);
  no.focus({ preventScroll: true });
}

// one control on or back, round and round
export function walk(box: HTMLElement, by: number) {
  const l = [...box.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea')].filter((b) => b.offsetWidth),
    i = l.indexOf(document.activeElement as HTMLElement);
  l.at((Math.max(i, 0) + by) % l.length)?.focus();
}

/** The Move button and its panel. */
export function init(g, menu) {
  G = g;
  panel = el('div', 'gl-panel gl-move');
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Move to another computer');
  panel.innerHTML = `<div class="gl-sheet"><header class="gl-top">${MOVE}<h2>Move</h2><button class="btn sq gl-x" type="button" data-snd="back" aria-label="Close">${CROSS}</button></header><div class="gl-body"></div></div>`;
  panel.querySelector('.gl-x').onclick = () => open(false);
  panel.addEventListener('click', (e) => {
    if (e.target == panel) {
      G.audio?.ui?.('back');
      open(false);
    }
  });
  menu.append(panel);
  // before the keys of the menu, which come after this
  addEventListener(
    'keydown',
    (e) => {
      if (panel.hidden) {
        return;
      }
      // the arrows stay in here. A gamepad has no Tab, its arrows walk the same way
      if (e.code.startsWith('Arrow')) {
        if (!e.isTrusted) {
          e.preventDefault();
          walk(panel, e.code == 'ArrowUp' || e.code == 'ArrowLeft' ? -1 : 1);
        }
        return e.stopImmediatePropagation();
      }
      if (e.code == 'Tab') {
        const l = [...panel.querySelectorAll('button,textarea')].filter((b) => b.offsetWidth),
          i = l.indexOf(document.activeElement);
        if (i < 0 || i == (e.shiftKey ? 0 : l.length - 1)) {
          e.preventDefault();
          l.at(e.shiftKey ? -1 : 0)?.focus();
        }
        return;
      }
      if (e.code != 'Escape') {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      G.audio?.ui?.('back');
      open(false);
    },
    true,
  );
  const btn = (opener = button('white gl-movebtn', '', 'open', () => open(true)));
  btn.innerHTML = MOVE;
  btn.append('Move to another computer');
  menu.querySelector('.settings .scroll').append(btn);
  // in a match the save is busy
  G.on('screen', ({ s }) => {
    if (s == 'settings') {
      btn.hidden = G.mode != 'menu';
    } else if (!panel.hidden) {
      open(false);
    }
  });
  // a match starting under the panel must not leave it eating keys
  G.on('started', () => panel.hidden || open(false));
}
