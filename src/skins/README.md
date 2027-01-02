# Weapon skins

A set is two files you write, `src/skins/a.ts` (the skins) and `tools/gear_a.js` (small meshes that move around the gun), and two that are made for you, `src/skins/a.gear.js` and `js/data/gear_a.*.bin`. Nothing else has to change, so several people can each make a set at the same time.

The place of a skin in the list is its number. It is saved and sent over the network: never move, insert or remove one. Names, `need` (price) and `rank` (1 early to 100 the proudest goal) are already in the list. The seven of set H have `tier` (1 Bronze to 7 Kong) instead: only that rank unlocks them. A skin without a `color` is not shown anywhere.

## Recipe

1. In `tools/gear_b.js` model 1 to 3 pieces (see `gear_a.js`): `b_bee: [() => parts, triangles, cell size]`. Names start with the letter of the set. Shapes come from `tools/forge.js`: `Sp` ball, `El` egg, `Cp` capsule, `Bx` box, `Cy` cylinder, `To` ring, `Tu` tube, `Poly` flat outline, `U` join, `Su` cut away, `In` overlap, `Of` grow, `Xf` move and turn. `P(shape, colour, {cl: 1 shiny, m: 1 metal, e: 1 glows, nl: 1 no outline})`, `nl` for small things like sprinkles and seeds, an outline would swallow them. Keep a piece to 200 to 700 triangles and about .1 to .4 m.
2. Bake: `cd tools && node gear.js b` (or `node gear.js b b_bee` for one). This needs `tools/node_modules` with three and meshoptimizer.
3. Fill in the skin in `src/skins/b.ts`.
4. Look: `node tools/sheet.js out.png '{"skins":[22],"guns":["shotgun","minigun","freeze","sniper"]}'`. Add `"t":2` for another moment. Redo what is weak.
5. Test: `node dev/test.skins.js b` (add `shots=out.png` for a picture of the set).

## Fields

| field | what |
| --- | --- |
| `color` | GLSL that ends in `return vec4(colour, flat);` with flat 0 = lit by the sun to 1 = glows by itself |
| `move` | GLSL that changes `p` in the vertex shader, outline included. Keep it under .04 m, pieces of a gun would come apart |
| `metal` | one GLSL expression for the colour of bare steel parts, can use `p`, `t`, `base` |
| `line` | colour of the outline. Only for things made of light, all others keep the ink |
| `help` | extra GLSL functions |
| `gear`, `at(o, i, t, b)` | names of the meshes, and where piece `i` is at time `t`. At most 8 pieces |
| `view` | `[forward, right, size]` changes the pieces in first person, where they must not hide the target |
| `sound(tools, q, n)`, `loud: [slow, quick]`, `hit(tools)` | see Sound below |

In `color`: `p` place in metres (z to the front, y up, x left), `no` which way the surface looks, `u` flat coordinates on the side that is looked at (no stretching on any gun), `hi` 0 at the bottom of the gun to 1 at the top, `base` its own colour, `t` seconds, `heat` 0 to 1 from firing, `sc` place on the screen, `q` coordinates unrolled along the gun. Write `#ff6fb5` for a colour.

`rim` is 0 where the surface faces you to 1 at the edge of the shape. Set `see` under 1 to look through it, for ghosts and light.

Set `relief` to a height in metres (about .005 to .04) and it gets real light and shadow. Set `shine` 0 to 1 for the white highlight.

Functions: `h1(v)` `h2(v)` random per cell, `ns(v)` soft noise, `vor(v, t)` cells (distance, distance to the edge, id), `hue(h)`, `ms(a)` sine from 0 to 1, `cut(d)` 1 inside a shape where `d < 0` with a clean edge, `inked(colour, d, width)` an ink line where `d` is 0, `rot(a)`, `seg(p, a, b)` distance to a line, `box(p, half, round)`.

In `move`: `p`, `n` outwards, `w` how much this part may move, `t`, `ms`, `h1`.

In `at`: `b` is the gun: `z0` back, `z1` front, `L` length, `m` middle, `c` height of its centre, `r` radius. Set `o.position`, `o.rotation`, `o.scale`. `b.sit(o, along, angle, up)` puts a piece on the surface of any gun, standing outwards: along 0 back to 1 front, angle 0 on top, 1.57 on the left, -1.57 on the right, the same numbers every time; turn it with `o.rotateY()` afterwards. Hide a piece with a scale of .001, not with `visible`. Make no new objects here, it runs every frame.

## Sound

`sound` comes on top of the gun's own shot, which steps back for it. It has to turn any gun into that thing: one idea that a kid can imitate with the mouth (ice: tyoooo, graffiti: tikka-tikka psssht, samurai: shhiiing), written in a comment above it. The comments of the others are the list of ideas that are taken.

Tools: `take` and all the others of the chapter Building blocks in `src/guns/README.md`, and `semi(n)`. Paint the whole thing in one `take`, the name starts with `*` and has to be its own.

- `q` false: a gun with time between two shots. Tell a small story of .4 to .8 s in two or three moments with gaps, the strongest not in the same instant as the shot. Tunes start on another note with `rate: semi([...][n % 4])`.
- `q` true: a quick gun, 5 to 10 times a second. One syllable of .05 to .15 s, and `n` makes the rhythm: a tune, a pattern of two sounds, rests (`return 0`), or one longer sound every third or fourth time. That is what keeps it from being a buzz. `n` counts from 0 and starts again after a pause.
- `loud: [for slow guns, for quick guns]`, about .4 for something that holds on to 2.5 for a knock, so that the gun stays within 2 dB of how loud it is without a skin. More than 2.5 only squashes it.
- `hit` is one tiny sound, under .15 s and about .8 loud, on top of my own hits.

## How it sends somebody off

`ends.js`: the skin on the weapon that did it picks the show in which the other monke goes. `WHO` has a line for each skin, by its number: which show, its colours, and what else that show takes (`bits` are gear pieces that fly out). A new skin gets a line there, at best with a show that exists; without one it is the plain pop. Nothing is sent over the network: everybody looks at the weapon of the knockout and at the killer's look.

A show in `ENDS` has `T` seconds (1.1 to 1.75, never more than 1.8: the monke is back after 2.5), `air` if it does not fall to the floor first, `props` to send for, `loud`, `sound` (one take in step with the picture) and `go(t, dt)`, every frame before the monke is posed. `late(t, dt)` comes after that, when the bones are in place. In both, `this` is the show:

- the real monke: `off` `rot` `size` `pivot` move it, `st` is what the animator gets (`fx: 'stun'`, `play: 'victory'` ...), `still` freezes the pose, `fade`, `hide()`, `bone(name)` before you move a bone. Everything you change this way is put back by itself
- its surface: `paint(colour, how much, shine, glow)`, `edge(colour, width)` of cuts, `crumble(k, size)`, `above(y)`, `bend(kind, ...)` 1 into a hole, 2 slices, 3 melting, 4 a ball, 5 a stiff piece, and `twin()` for a second one
- props for this frame: `prop(mesh, x, y, z, rx, ry, rz, size, colour)`, `stick(a, b, width, height, colour)`. What flies by itself: `toss`, `puffs`, `cubes`, `sparks`, `ring`, `spot`
- `at(t)` is true once when the clock passes `t`, `rate(n)` how many to make this frame for `n` a second. `p` feet, `c` middle, `r` to the right of the picture, `f` forwards, `sc` how big, `floor`

Cartoon only: no blood, and something funny at the end. No new lights or materials. At most four shows run at once, the next monke just pops.

For a preview: give the material of the body to `fadeable` of `src/monkes.ts` once, `stage(scene)`, `play({ g, body, anim, u: body.mat.userData.u }, skin, { p, yaw, cam, fx, floor })`, then each frame `begin()`, `show.step(dt)` until it is false, `end()`, and `show.stop()`. Pictures of all of them: `node dev/ends.shot.js out.png`.

## Good to know

- Only the skins people wear are built for the graphics card, each as its own program, and a gun is plain for the moment that takes. So a skin may use what it needs, but loops over many cells cost on an old laptop: one `vor` is fine, three are not.
- It must read at a glance from ten metres: two or three strong colours, one big idea, ink lines around the shapes. Small noise turns to mush.
- Something has to live: drip, blink, grow, orbit, breathe.
- Test on guns with very different shapes. Patterns from `u` and `hi` fit every gun, fixed heights do not.

## Worked example

`Donut` in `a.js`: `e` is the edge of the icing. `hi` puts it on top on every gun, two sines make the drips and `ms(t...)` lets them run. `relief` rises at that edge, so the icing has a thick rounded rim. `cut` paints it, `inked` draws the line. Then a grid of cells over `u`, each with a little turned `box` as a sprinkle.

```js
{
  name: 'Donut', need: 255, rank: 24,
  color: `float e=(hi-.42)*.5+.07*sin(p.z*9.+.5*sin(t))+.05*sin(p.z*23.+1.)*ms(t*1.3+p.z*3.)+.12*no.y;
    vec3 o=mix(#d98a3a,#f2b867,ns(u*14.)*.6+.3*no.y+.2);
    relief=.03*smoothstep(0.,.07,e);shine=e>0.?.8:.1;
    o=mix(o,#ff6fb5,cut(-e));o=inked(o,e,.012);
    return vec4(o,.1);`,
  gear: ['a_donut', 'a_donut', 'a_donut'],
  at(o, i, t, b) {
    const a = t * 1.1 + i * 2.1;
    o.position.set(Math.cos(a) * (b.r + .26), b.c + Math.sin(a) * (b.r + .26), b.m + (i - 1) * b.L * .28);
    o.rotation.set(t * 1.7 + i, t * 1.3, 0);
  },
  // nom, nom: somebody eats it with a full mouth
  loud: [1, 1],
  sound({ take }, q, n) {
    const nom = (p, t, f, d, v) => { p.noise('bandpass', 1500, 700, .04, v * .6, { dl: t, q: 1, grain: 3000 }); p.say('mom', [f, f * 1.25, f * .85], d, v, { dl: t, rough: .2 }); };
    if (q) return n % 2 ? 0 : take('*nom q', .13, p => nom(p, 0, 235, .125, 1), 1, { rate: [1, .85, 1.1, .8][(n >> 1) % 4] });
    take('*nom', .6, p => { nom(p, 0, 240, .15, 1); nom(p, .18, 205, .15, .9); p.say('mmm', [190, 260, 180], .22, .7, { dl: .36 }); });
  },
},
```
