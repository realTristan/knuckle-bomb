// The creator program: YouTube only, and the game checks the channel by itself. No server. Levels, rewards' numbers,
// reading a pasted link, the proof and the weekly look live here; the page is creatorsui.ts. CONTRACT.md "Creators".
// Imports nothing of the game: road.ts, names.ts and the save cleaning may all read it.
//
// The proof: a random 128 bit secret stays in the save. The fan link is ?c=<handle>-<code>, code = 8 hex digits of
// SHA-256 of the secret. Whoever can put that link into the channel description owns the channel.
// Careful: a network or quota error must never take anything away. A link that is gone or a lower count closes the
// rewards only after two weeks (settle).

// The YouTube Data API key. Public on purpose: it goes into the page, and Google locks it to the game's address
// (https://realtristan.github.io/*) and to the YouTube Data API v3. With '' the whole creator entry is hidden
export const KEY: string = 'AIzaSyDfoPqANKx4eaysP4SvbLl5ep2FpUZUd60';
export const API = 'https://www.googleapis.com/youtube/v3/channels';
// the owner's numbers and names: subscribers needed for each level
export const LEVELS = [
  { n: 1, name: 'Fresh Monke', at: 100 },
  { n: 2, name: 'Hype Monke', at: 1000 },
  { n: 3, name: 'Viral Monke', at: 10000 },
  { n: 4, name: 'Kong of Content', at: 50000 },
];
// the `cre` of what a fan link gives; 1 to 4 are the levels
export const FAN = 9;
export const DAY = 864e5,
  WEEK = 7 * DAY,
  GRACE = 14 * DAY;

// a made-up key for the tests, on this computer only
export function key() {
  try {
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      return localStorage.getItem('kb-yt-key') || KEY;
    }
  } catch {}
  return KEY;
}
export const live = () => !!key();

export const levelFor = (subs: number) => LEVELS.filter((l) => subs >= l.at).length;

const HANDLE = /^[a-z0-9_.-]{2,30}$/,
  ID = /^UC[A-Za-z0-9_-]{22}$/;
const named = (h: string) => HANDLE.test(h) || ID.test(h);

/** What somebody pasted to {handle} (a handle without @, or a channel id), or {why} in plain words. */
export function read(text: string): { handle?: string; why?: string } {
  const t = String(text || '').trim();
  const handle = (h: string) =>
    HANDLE.test(h.toLowerCase()) ? { handle: h.toLowerCase() } : { why: 'That handle does not look right' };
  if (!t) {
    return { why: '' };
  }
  if (t.startsWith('@')) {
    return handle(t.slice(1));
  }
  if (!/[./]/.test(t)) {
    return { why: 'Start a handle with @, or paste your channel link' };
  }
  let u: URL;
  try {
    u = new URL(/^[a-z]+:/i.test(t) ? t : 'https://' + t);
  } catch {
    return { why: 'That is not a link' };
  }
  if (u.protocol != 'https:') {
    return { why: 'Use the https link' };
  }
  if (u.hostname == 'youtu.be') {
    return { why: 'That is a video. Paste your channel link' };
  }
  if (!/^(www\.|m\.)?youtube\.com$/.test(u.hostname) || u.username || u.port) {
    return { why: 'That is not a YouTube link' };
  }
  const [a = '', b = ''] = u.pathname.split('/').filter(Boolean);
  if (a.startsWith('@')) {
    return handle(a.slice(1));
  }
  if (a == 'channel') {
    return ID.test(b) ? { handle: b } : { why: 'That channel link is cut off' };
  }
  return { why: 'Open your channel and paste its link with the @name' };
}

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
export const newSecret = () => hex(crypto.getRandomValues(new Uint8Array(16)));
export const codeOf = async (secret: string) =>
  hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)))).slice(0, 8);
/** The link of this page that a creator shares. Room links and other parameters stay. */
export function fanLink(handle: string, code: string) {
  const u = new URL(location.origin + location.pathname);
  u.searchParams.set('c', `${handle}-${code}`);
  return u.href;
}
/** The channel of a ?c= value, or nothing. Split at the last dash: handles may hold dashes. */
export function fanName(v: string) {
  const m = /^(.+)-[0-9a-f]{8}$/.exec(String(v || '').slice(0, 40));
  if (!m) {
    return '';
  }
  const h = ID.test(m[1]) ? m[1] : m[1].toLowerCase();
  return named(h) ? h : '';
}

export type Creator = {
  secret: string;
  handle: string;
  level: number;
  /** when it was last asked */
  at: number;
  /** since when the link or the count has been missing, 0 when all is well */
  lost: number;
  /** when this record last changed, for two tabs */
  t: number;
};
/** Anything out of a save to a safe record, or nothing. */
export function clean(x): Creator | undefined {
  if (!x || typeof x !== 'object' || !/^[0-9a-f]{32}$/.test(x.secret)) {
    return undefined;
  }
  const time = (v) => (Number.isFinite(v) && v > 0 ? v : 0),
    handle = typeof x.handle === 'string' && named(x.handle) ? x.handle : '';
  return {
    secret: x.secret,
    handle,
    level: handle && Number.isInteger(x.level) && x.level > 0 ? Math.min(x.level, LEVELS.length) : 0,
    at: time(x.at),
    lost: time(x.lost),
    t: time(x.t),
  };
}

export type Answer = { why: '' | 'offline' | 'quota' | 'missing' | 'nolink' | 'hidden' | 'few'; subs?: number };
/** Ask YouTube about one channel (1 unit of the daily quota). why '' is a pass. */
export async function ask(handle: string, code: string): Promise<Answer> {
  const u = new URL(API);
  u.searchParams.set('part', 'snippet,statistics');
  u.searchParams.set(ID.test(handle) ? 'id' : 'forHandle', ID.test(handle) ? handle : '@' + handle);
  u.searchParams.set('key', key());
  let r: Response, d: any;
  try {
    // the key only works with our address as the referrer, and the page sends none by itself
    r = await fetch(u, { referrerPolicy: 'origin', cache: 'no-store', signal: AbortSignal.timeout(12000) });
    d = await r.json();
  } catch {
    return { why: 'offline' };
  }
  if (!r.ok) {
    const why = String(d?.error?.errors?.[0]?.reason);
    return { why: r.status == 429 || /quota|limit/i.test(why) ? 'quota' : 'offline' };
  }
  const c = d?.items?.[0];
  if (!c) {
    return { why: 'missing' };
  }
  if (!new RegExp(`[?&]c=[A-Za-z0-9_.-]{2,30}-${code}`).test(String(c.snippet?.description))) {
    return { why: 'nolink' };
  }
  if (c.statistics?.hiddenSubscriberCount) {
    return { why: 'hidden' };
  }
  const subs = Number(c.statistics?.subscriberCount) || 0;
  return { why: levelFor(subs) ? '' : 'few', subs };
}
/** Take an answer into the record. Up at once, down only after two weeks. */
export function settle(c: Creator, a: Answer, now = Date.now()) {
  c.at = now;
  c.t = now;
  if (a.why == 'offline' || a.why == 'quota' || a.why == 'hidden') {
    return;
  }
  const level = a.why ? 0 : levelFor(a.subs);
  if (level >= c.level) {
    c.level = level;
    c.lost = 0;
  } else if (!c.lost) {
    c.lost = now;
  } else if (now - c.lost >= GRACE) {
    c.level = level;
    c.lost = 0;
  }
}
// the weekly look, and one right when the two weeks are over
export const due = (c: Creator | undefined, now = Date.now()) =>
  !!c?.level && (now - c.at >= WEEK || (!!c.lost && now - c.lost >= GRACE && now - c.at >= DAY));
