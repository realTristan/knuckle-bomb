// Every page: frenzy, team wipe and the sparks that mark a side in a frenzy.
import { clamp, V } from '../../core.ts';
import { GIFTS, X, G, until, FRENZY, mineTeam, sparkT, setSparkT, wild, spot } from './state.ts';

// ---------- heard by everybody ----------
function gift(p, i) {
  const k = GIFTS[(X.seed + i) % GIFTS.length];
  p.fuel = 1;
  p.hp = p.maxHp;
  if (!p.power && G.net?.opts.strk !== false && G.weapons.defs?.[k]) {
    G.rules.give(p, k);
  }
}
// A meter was full (`tfz`)
export function frenzy(d) {
  const t = d.i;
  if (t !== 0 && t !== 1) {
    return;
  }
  until[t] = G.time + clamp(d.n | 0, 0, FRENZY);
  let i = 0;
  for (const p of G.players.values()) {
    if (p.dummy || X.team(p) !== t) {
      continue;
    }
    if (p.alive) {
      if (G.mine(p)) {
        gift(p, i);
      }
      G.fx?.confetti?.(V(p.p.x, p.p.y + 2, p.p.z), 25);
      G.fx?.ring?.(V(p.p.x, p.p.y + 0.3, p.p.z), 5, 0.5, X.TEAMC[t]);
    }
    i++;
  }
  fireworks(t);
  const ours = t == mineTeam();
  X.say(ours ? 'Team frenzy!' : 'Enemy frenzy!', ours ? 'Fast, armed, double bananas' : 'Watch out');
  X.sound('chaos');
  if (ours) {
    G.fx?.shake?.(0.6);
  }
}
function fireworks(t) {
  const at = X.side(t);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    G.fx?.explode?.(V(at.x + Math.sin(a) * 6, at.y + 9 + i, at.z + Math.cos(a) * 6), 4, {
      c: X.TEAMC[t],
      c2: '#ffcb1f',
      quiet: i > 0,
    });
  }
}
// A whole side went down (`tw`)
export function onWipe(d) {
  const t = d.i;
  if (t !== 0 && t !== 1) {
    return;
  }
  X.say(t == mineTeam() ? 'Team wiped!' : 'Your team is down', t == mineTeam() ? 'Bonus bananas' : '');
  X.sound(t == mineTeam() ? 'win' : 'lose');
  G.fx?.shake?.(0.5);
  for (const p of G.players.values()) {
    if (p.alive && !p.dummy && X.team(p) === t) {
      G.fx?.confetti?.(V(p.p.x, p.p.y + 2, p.p.z), 30);
    }
  }
}
// gold sparks on the feet of everybody in a frenzy, so both sides can tell
export function sparks(dt) {
  if (setSparkT(sparkT - dt) > 0) {
    return;
  }
  setSparkT(0.15);
  for (const p of G.players.values()) {
    if (!p.alive || p.dummy || p.id === G.me || !wild(X.team(p))) {
      continue;
    }
    G.fx?.puff?.({ p: spot.set(p.p.x, p.p.y + 0.4, p.p.z), s: 0.3, c: '#fff3c0', c2: '#ffcb1f', life: 0.5 });
  }
}
