// What the touch buttons show right now: which are there, their word and picture, the reload ring.
// Called every frame from update while playing on a phone.
// Careful: a new ride, Horror role or streak item that uses the zoom or power button needs its picture and name here.
import * as hold from '../ui/hold.ts';
import { G, clamp } from '../core.ts';
import { clipOf } from '../upgrades.ts';
import { touch, S } from './state.ts';
import { learn, seen } from '../hints.ts';
import { LAMP, PUPPET, ICON, LABEL, ALT, HORN } from './touch-icons.ts';

/** Show the buttons only while playing; hiding lets go of all fingers. */
export function showTouch() {
  if (!touch.el) {
    return;
  }
  touch.el.hidden = !G.canPlay();
  if (touch.el.hidden) {
    touch.free();
  }
}

// these only show up when they would do something
const some: Record<string, any> = {};

let horn = false;

let fill = '';

let filled = 0;

let altAs = 'alt';

let lampAs: string | false = false;

let sneakAs = false;

let sneaked = false;

// how full the ring on the fire button is (1 = full) when not in a tank: the reload, else the clip
function ammoLeft(p, ride: boolean, D, rel: number) {
  if (ride || !D) {
    return 1;
  }
  if (rel >= 0) {
    return rel;
  }
  return D.clip ? (p.ammo[p.w] ?? clipOf(p)) / clipOf(p) : 1;
}

// the word under the use button: what a press would do
function useWord(p, ride: boolean, near: boolean) {
  if (ride && !G.variant?.locked) {
    return 'Get out';
  }
  if (!near) {
    return '';
  }
  return G.vehicles?.reach?.(p)?.kind == 'chopper' ? 'Fly' : 'Drive';
}

// what the second round button does right now: a key of ALT, or 'alt' for plain zoom
function altAction(p, ride: boolean, kind: string) {
  if (kind == 'mech') {
    return 'swarm';
  }
  if (ride) {
    return 'bomb';
  }
  const role = G.horror?.on && G.horror.role(G.me);
  if (role == 'monster') {
    return { stalk: 'step', howl: 'scream', puppet: 'string' }[G.horror.s?.kind] || 'lunge';
  }
  if (role == 'runner') {
    return 'peel';
  }
  return p?.giantT > G.time ? 'giant' : 'alt';
}

// the third round button is a lamp for runners and a puppet for the puppeteer in Horror
function dressPower(as: string | false) {
  const b = part('power'),
    look = { lamp: [LAMP, 'Light on or off'], puppet: [PUPPET, 'Puppet'] }[as || ''] || [ICON.power, LABEL.power];
  (b.firstChild as HTMLElement).innerHTML = look[0];
  b.setAttribute('aria-label', look[1]);
}

/** Every frame on a phone: which buttons show and what they say. */
export function touchLook() {
  const p = G.self(),
    ride = !!G.vehicles?.of?.(G.me);
  const near = ride
    ? !G.variant?.locked
    : !!p?.alive && !(p.stun > 0) && !G.vehicles?.why?.(p) && !!G.vehicles?.reach?.(p);
  const D = G.weapons?.defs?.[p?.w],
    rel = p ? (G.weapons?.reloading?.(p) ?? -1) : -1;
  const tank = ride && G.vehicles.of(G.me).kind == 'tank' && G.vehicles.of(G.me);
  const left = tank ? clamp(1 - (tank.gunT || 0) / 1.25, 0, 1) : ammoLeft(p, ride, D, rel);
  const k = left.toFixed(2);
  if (k != fill) {
    fill = k;
    touch.fireEl.style.setProperty('--k', k);
  }
  // a hint about another button is not for this one, and a kart holds on to its driver
  const h = G.ui?.now,
    use = !!h && !(h as any).act && (h as any).key !== '' && !G.vehicles?.of?.(G.me);
  show('use', !(ride && G.variant?.locked) && (near || use || !!G.horror?.prompt?.()));
  // the button under the finger fills too, as the ring at the crosshair does (ui/hold.ts)
  const f = use && (h as any).hold ? Math.round(((h as any).f || 0) * 100) : 0;
  if (f !== filled) {
    filled = f;
    part('use').style.background = f ? `conic-gradient(var(--yel) ${f}%,var(--panel) 0)` : '';
  }
  // no keys to read here, so the button says its word
  // (a hint stands at the crosshair with its word, so the button does not say it twice)
  word('use', use ? '' : useWord(p, ride, near));
  // the word under the button until it was used once
  sneaked ||= !!p?.sneak;
  word('slide', !sneaked && G.horror?.on && G.horror.role(G.me) == 'runner' ? 'Sneak' : '');
  const lamp = G.horror?.on && G.horror.role(G.me) == 'runner';
  show('power', !ride && !!p?.alive && (lamp || !!p.power || !!G.horror?.puppeteer?.()));
  const puppeteer = G.horror?.puppeteer?.() ? 'puppet' : false,
    as2 = lamp ? 'lamp' : puppeteer;
  if (as2 != lampAs) {
    lampAs = as2;
    dressPower(as2);
  }
  // the slide button sneaks there
  if (lamp != sneakAs) {
    sneakAs = lamp;
    const b = part('slide');
    (b.firstChild as HTMLElement).innerHTML = lamp ? ALT.step[1] : ICON.slide;
    b.setAttribute('aria-label', lamp ? 'Sneak' : LABEL.slide);
  }
  const car = ride && G.vehicles.of(G.me),
    kind = car && car.kind;
  if (ride != horn) {
    horn = ride;
    const b = part('swap');
    (b.firstChild as HTMLElement).innerHTML = ride ? HORN : ICON.swap;
    b.setAttribute('aria-label', ride ? 'Horn' : LABEL.swap);
  }
  // how far along the big gun is: the tank on the fire button, bomb and missiles on the other one
  const reload = { chopper: 0.9, mech: 5 }[kind],
    ready = reload ? 1 - (car.bombT || 0) / reload : null;
  const alt = part('alt');
  alt.classList.toggle('holdfill', ready != null);
  if (ready != null) {
    alt.style.setProperty('--k', clamp(ready, 0, 1).toFixed(2));
  }
  // a ghost has the one button, Boo
  show('alt', ride ? kind == 'chopper' || kind == 'mech' : !(G.horror?.on && G.horror.role(G.me) == 'ghost'));
  // the zoom button does other things in Horror and in the chopper
  const as = altAction(p, ride, kind);
  if (as != altAs) {
    altAs = as;
    const b = part('alt');
    (b.firstChild as HTMLElement).innerHTML = ALT[as]?.[1] || ICON.alt;
    b.setAttribute('aria-label', ALT[as]?.[0] || LABEL.alt);
  }
  const on = !ride && !!G.player?.zoom;
  if (on != S.lit) {
    S.lit = on;
    part('alt').classList.toggle('on', on);
  }
  intro();
}

// a new finger sees no keys: until each is used once, its button says its word, a faint stick shows where to move, and
// the goal box says that it opens the scores
const TAGS = { fire: 'Fire', jump: 'Jump', slide: 'Slide', fling: 'Fling', alt: 'Zoom', swap: 'Swap' };
let tagged = '';
function intro() {
  const on = !G.save.data.taught && !G.horror?.on;
  if (on && (touch.x || touch.y)) {
    learn('b_move');
  }
  if (on && G.input.score) {
    learn('b_score');
  }
  const sig = on ? Object.keys(TAGS).filter((k) => !seen('b_' + k)) : [],
    // out of the way while a prompt stands at the crosshair
    ghost = on && !seen('b_move') && !hold.up(),
    score = on && !seen('b_score') && G.mode == 'match';
  const s = `${sig}|${ghost}|${score}`;
  if (s === tagged) {
    return;
  }
  tagged = s;
  for (const k in TAGS) {
    const b = part(k);
    let t = b.querySelector('em');
    if (!t && sig.includes(k)) {
      t = b.appendChild(document.createElement('em'));
      t.textContent = TAGS[k];
    }
    if (t) {
      t.hidden = !sig.includes(k);
    }
  }
  (touch.el.querySelector('#ghost') as HTMLElement).hidden = !ghost;
  document.querySelector('#hud')?.classList.toggle('tapme', score);
}

// one of the round buttons on the screen, by its data-k
const part = (k: string) => touch.el.querySelector(`[data-k=${k}]`) as TouchButton;

/** A round button of the touch screen. pid: the finger on it. at: when the zoom press began, -1 for a tap that switched it off. */
export type TouchButton = HTMLElement & { pid?: number; at?: number };

const said: Record<string, any> = {};

function word(k, w) {
  if (said[k] === w) {
    return;
  }
  said[k] = w;
  const b = part(k),
    t = b.querySelector('b') || b.appendChild(document.createElement('b'));
  t.textContent = w;
  t.hidden = !w;
}

function show(k, on) {
  if (some[k] === on) {
    return;
  }
  some[k] = on;
  part(k).hidden = !on;
  if (!on && k in touch) {
    touch[k] = false;
  }
}
