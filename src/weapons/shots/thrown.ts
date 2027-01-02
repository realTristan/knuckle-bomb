// The disco ball, the jam jar, the boomerang, the boxing glove and the plunger. See blasts.ts for what a behaviour is.
// Careful: glove and plunger pull or punch the shooter or the target, which only works for players this page simulates.
import { G, rr, clamp } from '../../core.ts';
import { sweep, bounce, boom, owner, strike, hitCar, face, reel } from './hit.ts';
import { spark, sound, prey, gap, smoke, UP, burst, eyeOf, rayWorld, rayPlayers, centre } from '../util.ts';
import { vv, d2, d3, d1 } from './scratch.ts';
import { turn, bonk, rope } from './bits.ts';
import { drop, owners, crumble } from './flight.ts';
import { hurt, hurtVehicle, plainly, shove } from '../combat.ts';

export const THROWN: Record<string, any> = {
  disco: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(23);
      s.v.y += 4;
      s.life = 3;
      s.r = 0.38;
      s.fuse = 9;
    },
    step(s, dt) {
      s.v.y -= 20 * G.grav * dt;
      const h = sweep(s, dt);
      s.fuse -= dt;
      s.g.rotation.set(0, s.t * 7, 0);
      s.g.scale.setScalar(s.fuse < 0.5 ? 1 + 0.25 * Math.abs(Math.sin(s.fuse * 24)) : 1);
      if ((s.tick -= dt) < 0) {
        s.tick = 0.07;
        spark(s.p, {
          v: vv.set(rr(-7, 7), rr(-2, 7), rr(-7, 7)),
          c: ['#ee2f78', '#4be1ff', '#ffcb1f'][s.n++ % 3],
          life: 0.25,
        });
      }
      if (h?.pl || h?.veh) {
        s.fuse = 0;
      }
      if (h?.wall) {
        bounce(s, h.wall.n, 0.45, 0.7);
        if (s.fuse > 1) {
          s.fuse = 0.7;
          sound('disco', s.p, { vol: 0.5 });
        }
      }
      if (s.fuse <= 0 || s.t > s.life) {
        boom(s, 6, 42, { knock: 0.35 });
      }
    },
  },
  jam: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(17);
      s.v.y += 5;
      s.life = 7;
      s.r = 0.45;
      s.yaw = Math.atan2(s.d.x, s.d.z);
      s.hop = 0;
    },
    step(s, dt) {
      if (!s.state) {
        // thrown through the air
        s.v.y -= 22 * G.grav * dt;
        const h = sweep(s, dt);
        s.g.rotation.set(s.t * 9, s.yaw, 0);
        if (h?.pl || h?.veh) {
          return boom(s, 3.2, 78, { direct: h.pl?.id });
        }
        if (h?.wall) {
          if (h.wall.n.y > 0.5) {
            s.state = 1;
            s.v.set(0, 3, 0);
            s.p.y -= s.r;
            sound('jam', s.p);
          } else {
            bounce(s, h.wall.n, 0.3);
          }
        }
      } else {
        // legs out, run at somebody
        if ((s.tick -= dt) < 0) {
          s.tick = 0.25;
          s.target = prey(s.p, s.by, 40)?.id;
        }
        const q = G.target(s.target),
          near = q?.alive ? gap(d2.copy(s.p).setY(s.p.y + 0.5), q) : 99;
        if (q?.alive) {
          const a = Math.atan2(q.p.x - s.p.x, q.p.z - s.p.z);
          s.yaw += Math.atan2(Math.sin(a - s.yaw), Math.cos(a - s.yaw)) * Math.min(1, dt * 9);
        }
        const sp = q ? 12.5 : 5;
        s.v.x = Math.sin(s.yaw) * sp;
        s.v.z = Math.cos(s.yaw) * sp;
        s.v.y -= 26 * G.grav * dt;
        d3.copy(s.v);
        s.p.addScaledVector(s.v, dt);
        const c = G.world?.collide?.(s.p, 0.4, 1, s.v);
        let g = c?.ground;
        const fl = G.world?.ground?.(s.p.x, s.p.z, s.p.y + 0.4) ?? 0;
        if (s.p.y <= fl + 0.02) {
          s.p.y = fl;
          if (s.v.y < 0) {
            s.v.y = 0;
          }
          g = true;
        }
        const stuck = Math.hypot(s.v.x, s.v.z) < sp * 0.5;
        if (g && (stuck || (q && q.p.y > s.p.y + 1.5 && near < 6))) {
          s.v.y = stuck ? 10 : 12;
        }
        s.hop += dt * 17;
        s.g.rotation.set(0, s.yaw, Math.sin(s.hop) * 0.22);
        if (Math.abs(Math.sin(s.hop)) < 0.25 && g && s.n != ((s.hop / 3.14) | 0)) {
          s.n = (s.hop / 3.14) | 0;
          d3.copy(s.p).y += 0.1;
          smoke(d3, { s: 0.16, c: '#fff6e8', c2: '#c9b199', life: 0.3 });
          sound('tap', s.p, { vol: 0.4 });
        }
        if (near < 1.1 || s.t > s.life) {
          return boom(s, 3.2, 78, { direct: near < 1.1 ? q.id : null });
        }
      }
    },
    draw(s) {
      s.g.position.y += s.state ? 0.62 + Math.abs(Math.sin(s.hop)) * 0.16 : 0;
      const k = s.t > s.life - 1.2 ? 1 + 0.14 * Math.sin(s.t * 40) : 1;
      s.g.scale.setScalar(k);
    },
    shot(s) {
      s.p.y += 0.4;
      boom(s, 3.2, 78);
    },
    size: 0.6,
    up: 0.55,
  },
  boomerang: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(34);
      s.life = 4;
      s.r = 0.42;
      s.back = false;
      d1.crossVectors(s.d, UP).normalize();
      s.side = d1.clone();
    },
    step(s, dt) {
      const o = owner(s);
      if (!s.back) {
        s.v.addScaledVector(s.side, dt * (s.t < 0.3 ? 15 : -30));
        const h = sweep(s, dt);
        if (h?.pl || h?.veh) {
          strike(s, h, 40, 9, 1.5);
          sound('hit', s.p);
          if (h.veh) {
            turn(s);
          }
          s.hit.push(h.veh || h.pl.id);
        } else if (h?.wall) {
          bounce(s, h.wall.n, 0.6);
          turn(s);
          sound('tap', s.p);
          burst(spark, s.p, 5, 6, 5, () => ({}));
        } else if (s.t > 0.62) {
          turn(s);
        }
      } else {
        if (!o?.alive || s.t > s.life) {
          return drop(s);
        }
        eyeOf(o, d2).y -= 0.4;
        const l = d2.sub(s.p).length();
        if (l < 1.5 + dt * 20) {
          s.caught = true;
          return drop(s);
        }
        s.v.lerp(d2.multiplyScalar((30 + s.t * 9) / l), Math.min(1, dt * (6 + s.t * 5)));
        const h = sweep(s, dt, { ghost: true });
        if (h?.pl || h?.veh) {
          strike(s, h, 40, 9, 1.5);
          s.hit.push(h.veh || h.pl.id);
          sound('hit', s.p);
        }
      }
      if ((s.tick -= dt) < 0) {
        s.tick = 0.16;
        sound('boomerang_spin', s.p, { vol: 0.5 });
      }
      spark(s.g.position, { v: d3.copy(s.v).multiplyScalar(-0.1), s: 0.5, c: '#ffe27a', life: 0.13, g: 0 });
      s.g.rotation.set(1.57, 0, 0);
      s.g.rotateX(s.t * 24);
    },
    end(s) {
      const k = owners.get(s.by);
      if (!k || k.out !== s) {
        return;
      }
      k.out = null;
      // the cooldown is that of what is in the hand, which may be something else by now
      const o = owner(s),
        held = o?.w == 'boomerang';
      if (s.caught) {
        if (held) {
          k.cool = 0;
        }
        k.caughtT = G.time;
        if (o) {
          sound('boomerang', o.p, { own: s.by === G.me, pitch: 1.5 });
        }
      } else if (held) {
        k.cool = Math.max(k.cool, 0.5);
      }
    },
  },
  // extends out of the glove gun and snaps back
  glove: {
    start(s) {
      s.life = 0.42;
      s.r = 0.42;
      s.len = 0;
    },
    step(s, dt) {
      const o = owner(s);
      if (!o?.alive) {
        return drop(s);
      }
      eyeOf(o, s.p);
      if (!s.state) {
        const to = Math.min(13, s.len + 95 * dt),
          w = rayWorld(s.p, s.d, to + 0.4),
          far = w.kind != 'none' && w.t < to + 0.4 ? Math.max(0, w.t - 0.4) : 1e9;
        const wb = w.b,
          wraw = w.raw,
          c = hitCar(s.p, s.d, Math.min(to, far), s.by),
          cv = c?.v;
        const h = c ? null : rayPlayers(s.p, s.d, Math.min(to, far), s.by, 0.5);
        if (c || h) {
          s.len = h ? h.t : c.t;
          s.state = 1;
          d3.copy(s.p).addScaledVector(s.d, s.len);
          if (h && s.mine) {
            hurt(
              h.pl,
              50,
              s.by,
              'glove',
              d2
                .copy(s.d)
                .setY(Math.max(s.d.y, 0) + 0.42)
                .normalize(),
              { knock: 36 },
            );
          }
          if (cv && s.mine) {
            hurtVehicle(cv, 50, s.by, 'glove');
          }
          bonk(d3);
        } else if (far <= to) {
          s.len = far;
          s.state = 1;
          d3.copy(s.p).addScaledVector(s.d, far);
          bonk(d3);
          if (s.mine) {
            if (wraw && wb) {
              plainly(() => G.world?.chip?.(wraw, 60, true));
            }
            if (far < 5) {
              shove(o, d2.copy(s.d).multiplyScalar(-15));
            } // punch a wall and fly off it
          }
        } else {
          s.len = to;
          if (to >= 13) {
            s.state = 1;
          }
        }
      } else if ((s.len -= 52 * dt) <= 0) {
        return drop(s);
      }
      s.p.addScaledVector(s.d, s.len);
    },
    draw(s) {
      rope(s);
      face(s, s.d);
    },
  },
  // flies out on a rope, sticks, then somebody gets yanked
  plunger: {
    start(s) {
      s.v.copy(s.d).multiplyScalar(68);
      s.life = 0.75;
      s.r = 0.2;
      s.stuck = 0;
    },
    step(s, dt) {
      const o = owner(s);
      if (!o?.alive) {
        return drop(s);
      }
      if (s.state == 1) {
        // pulling the owner
        if (reel(s, o, dt)) {
          drop(s);
        }
      } else if (s.state == 2) {
        // the monke is on its way to you
        s.stuck += dt;
        const q = G.target(s.target);
        if (!q?.alive || s.stuck > 0.45) {
          return drop(s);
        }
        centre(q, s.p);
      } else {
        const h = sweep(s, dt);
        face(s, s.v);
        if (h?.pl) {
          s.state = 2;
          s.target = h.pl.id;
          centre(h.pl, d2);
          eyeOf(o, d3).sub(d2);
          const l = d3.length();
          d3.normalize();
          d3.y += 0.3;
          d3.normalize();
          if (s.mine) {
            hurt(h.pl, 35, s.by, 'plunger', d3, { knock: clamp(l * 1.7, 8, 30) });
          }
          sound('plunger', s.p, { pitch: 1.3 });
          crumble(s);
        } else if (h?.veh) {
          if (s.mine) {
            hurtVehicle(h.veh, 30, s.by, 'plunger');
          }
          s.state = 1;
        } else if (h?.wall) {
          s.state = 1;
          sound('plunger', s.p, { pitch: 0.8 });
          crumble(s, 0.5);
          burst(smoke, s.p, 6, 3, 2, () => ({ s: 0.2, c: '#fff6e8', c2: '#c9b199', life: 0.3 }));
        } else if (s.t > s.life) {
          drop(s);
        }
      }
    },
    draw(s) {
      rope(s);
    },
  },
};
