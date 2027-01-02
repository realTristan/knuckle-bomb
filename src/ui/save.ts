// Makes the save file safe to use. cleanSave runs at start, after a transfer code and when the secret code is turned
// off; it builds a NEW object from known fields only. otherTab merges the save of a second browser tab (progress only
// goes up). Also the player's name box. A save brought over by code (transfer.ts) has a newer `era`: other tabs take
// it whole instead of merging their old numbers back into it.
// Careful: a field that is not listed in cleanSave disappears on the next load. A new field also needs a merge rule.

import * as road from '../road.ts';
import * as ranks from '../ranks.ts';
import * as trophies from '../trophies.ts';
import * as comfort from '../comfort.ts';
import * as keymap from '../keys.ts';
import * as options from '../options.ts';
import * as mastery from '../mastery.ts';
import * as stats from '../stats.ts';
import * as ups from '../upgrades.ts';
import * as seasons from '../season.ts';
import * as goals from '../goals.ts';
import * as story from '../adventure/progress.ts';
import * as hideout from '../hideout/items.ts';
import * as hints from '../hints.ts';
import * as creators from '../creators.ts';
import * as beta from '../beta.ts';
import { roll as newName, cleanName, STYLES, ownsTitle, paint as paintName } from '../names.ts';
import { clamp, SKINS, SHELF, WEAPONS, CHARS, FITS, GUNS } from '../core.ts';
import { EXTRA, LISTS } from '../extras/list.ts';
import { GOLD, goldOf } from '../skins/i.gold.ts';
import { G } from './ctx.ts';
import { LOAD, MODES, SLIDES, WHO } from './tables.ts';
import { home } from './onscreen.ts';

// ---------- names: js/names.js ----------
export function roll() {
  const d = G.save.data,
    old = d.name;
  do {
    d.name = newName();
  } while (d.name == old);
  G.save.write();
}
// typed. An empty box keeps the name you had
export function typed(i) {
  const d = G.save.data,
    n = cleanName(i.value),
    me = G.self();
  if (!n || n == d.name) {
    return;
  }
  d.name = n;
  if (me) {
    me.name = n;
  }
  G.save.write();
  names(i);
}
export function cleanSave() {
  const d: Record<string, any> = G.save.data || {},
    old: Record<string, any> = d.set && typeof d.set === 'object' ? d.set : {},
    set: Record<string, any> = {};
  const count = (v) => (Number.isFinite(+v) && typeof v !== 'object' ? clamp(Math.floor(+v), 0, 1e7) : 0);
  const all = d.all === true,
    { bananas, own } = road.clean(d);
  const { rank, runs } = ranks.clean(d),
    won = trophies.clean(d.won),
    owes = ranks.cleanOwes(d.owes);
  const creator = creators.clean(d.creator),
    fan = d.fan === true;
  // kept when everything else is reset at the full release, see beta.ts
  const mark = beta.clean(d.beta),
    seen = d.betaSeen === true;
  const has = (kind, v) => road.ownsIn({ rank, won, all, own, creator, fan, beta: mark }, kind, v);
  const part = (v, list, kind?) =>
    Number.isInteger(v) && list[v] && (list != SKINS || SHELF.includes(v)) && (!kind || has(kind, v)) ? v : 0;
  const load = [...new Set(Array.isArray(d.load) ? d.load : [])].filter(
    (k) => typeof k === 'string' && Object.hasOwn(WEAPONS, k) && !WEAPONS[k].power && has('gun', k),
  );
  for (const k of LOAD) {
    if (load.length < 3 && !load.includes(k)) {
      load.push(k);
    }
  }
  for (const [k, , lo, hi, , , def] of SLIDES) {
    set[k] = typeof old[k] === 'number' && isFinite(old[k]) ? clamp(old[k], lo, hi) : def;
  }
  set.invert = old.invert === true;
  set.pad = ['mouse', 'trackpad'].includes(old.pad) ? old.pad : '';
  set.aim = ['off', 'low', 'high'].includes(old.aim) ? old.aim : 'auto';
  set.autofire = old.autofire === true;
  set.blood = old.blood === true;
  set.chat = old.chat !== false;
  set.blind = comfort.KINDS.some((k) => k[0] === old.blind) ? old.blind : 'off';
  set.big = ['1', '2'].includes(old.big) ? old.big : '0';
  set.calm = old.calm === true;
  set.keys = keymap.clean(old.keys);
  Object.assign(set, options.clean(old));
  set.quality = ['low', 'high'].includes(old.quality) ? old.quality : 'auto';
  set.bots = ['easy', 'hard'].includes(old.bots) ? old.bots : 'medium';
  set.size = ['s', 'm'].includes(old.size) ? old.size : 'l';
  set.mode = Object.hasOwn(MODES, old.mode) ? old.mode : 'match';
  set.who = Object.hasOwn(WHO, old.who) ? old.who : 'bots';
  const skin = part(d.skin, SKINS, 'skin'),
    splatted = mastery.clean(d.mastery),
    counted = stats.clean(d.stats);
  // splats from before Blue Monk was there count too
  won.kos = Math.max(won.kos, Math.min(1e4, counted.kills + counted.zkills));
  G.save.data = {
    v: d.v,
    name: cleanName(d.name),
    char: part(d.char, CHARS),
    fit: part(d.fit, FITS, 'avatar'),
    tag: part(d.tag, STYLES, 'tag'),
    title:
      Number.isInteger(d.title) && ownsTitle({ ...d, own, rank, runs, creator, stats: counted, beta: mark }, d.title)
        ? d.title
        : 0,
    ...Object.fromEntries(EXTRA.map((k) => [k, part(d[k], LISTS[k], k)])),
    skin,
    skins: Object.fromEntries(
      GUNS.filter((k) => d.skins?.[k] !== undefined).map((k) => [
        k,
        d.skins[k] === GOLD && goldOf({ mastery: splatted }, k) ? GOLD : part(d.skins[k], SKINS, 'skin'),
      ]),
    ),
    mastery: splatted,
    stats: counted,
    load: load.slice(0, 3),
    bananas,
    own,
    ups: ups.clean(d.ups),
    wins: count(d.wins),
    matches: count(d.matches),
    all,
    // streak items switched off, so new ones are on
    streaksOff: [...new Set(Array.isArray(d.streaksOff) ? d.streaksOff : [])].filter(
      (k) => typeof k === 'string' && Object.hasOwn(WEAPONS, k) && WEAPONS[k].power,
    ),
    taught: d.taught === true,
    set,
    rank,
    runs,
    won,
    season: seasons.clean(d.season),
    goals: goals.clean(d.goals),
    story: story.clean(d.story),
    den: hideout.clean(d.den),
    ...(owes && { owes }),
    ...(creator && { creator }),
    ...(fan && { fan }),
    beta: mark,
    // the word about the beta tester rewards was said
    ...(seen && { betaSeen: seen }),
    ...(Number.isFinite(d.duelSkill) && { duelSkill: clamp(d.duelSkill, 0.05, 0.95) }),
    ...(Number.isFinite(d.era) && { era: d.era }),
    // weapons whose hint was shown
    hints: [...new Set(Array.isArray(d.hints) ? d.hints : [])].filter(
      (k) => typeof k === 'string' && Object.hasOwn(hints.HINTS, k),
    ),
  };
}
// the game open in two tabs: progress only ever goes up
export function otherTab(e) {
  if (e.key != 'knucklebomb' || !e.newValue) {
    return;
  }
  try {
    // only a change counts for the secret code: a tab that still has it open must not undo Turn off
    const d = JSON.parse(e.newValue),
      was = !!e.oldValue && JSON.parse(e.oldValue).all === true;
    if (was && d.all !== true && G.save.data.all) {
      G.save.data.all = false;
      cleanSave();
      if (G.screen == 'home') {
        home();
      }
      G.local('purse');
    }
    const me = G.save.data;
    if ((d.era || 0) !== (me.era || 0)) {
      if ((d.era || 0) > (me.era || 0)) {
        G.save.data = d;
        cleanSave();
        if (G.screen == 'home') {
          home();
        }
        G.local('purse');
      }
      return;
    }
    // a match closed in the other tab is still to be paid, or was paid there
    const owes = ranks.cleanOwes(d.owes);
    if (owes) {
      me.owes = owes;
    } else if (e.oldValue && JSON.parse(e.oldValue).owes) {
      delete me.owes;
    }
    if (Number.isFinite(d.duelSkill)) {
      me.duelSkill = clamp(d.duelSkill, 0.05, 0.95);
    }
    if (d.all === true && !was) {
      me.all = true;
    }
    // the creator record that changed last wins
    const other = creators.clean(d.creator);
    if (other && other.t > (me.creator?.t || 0)) {
      me.creator = other;
    }
    if (d.fan === true) {
      me.fan = true;
    }
    beta.merge(me, d);
    if (d.betaSeen === true) {
      me.betaSeen = true;
    }
    ranks.merge(me, d);
    trophies.merge(me, d);
    stats.merge(me, d.stats);
    // furniture bought in the other tab stays bought
    me.den = hideout.clean({ ...me.den, own: [...(me.den?.own || []), ...hideout.clean(d.den).own] });
    if (Array.isArray(d.own)) {
      me.own = road.clean({ own: [...me.own, ...d.own] }).own;
    }
    ups.merge(me.ups, d.ups);
    if (Array.isArray(d.hints)) {
      me.hints = [
        ...new Set([
          ...(me.hints || []),
          ...d.hints.filter((k) => typeof k === 'string' && Object.hasOwn(hints.HINTS, k)),
        ]),
      ];
    }
    seasons.merge(me, d.season);
    goals.merge(me, d.goals);
    mastery.merge(me, d.mastery);
    story.merge(me, d);
    for (const k of ['bananas', 'wins', 'matches']) {
      if (Number.isFinite(d[k])) {
        me[k] = Math.max(me[k], Math.min(1e7, Math.floor(d[k])));
      }
    }
  } catch {}
}
export const names = (but?) =>
  document.querySelectorAll<HTMLInputElement>('.myname').forEach((i) => {
    if (i != but) {
      i.value = G.save.data.name;
    }
    paintName(i, G.save.data);
  });
