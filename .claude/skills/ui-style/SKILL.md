---
name: ui-style
description: The look and behaviour of every screen, button, dialog, card, icon and word in Monke Madness. Use before adding or changing any UI, when something looks misaligned, bloated, cut off, hard to read or unlike the rest, and for tooltips, confirmations, right click menus, cursors, loading and empty states, phones and results screens.
---

# UI style

The look: dark purple panels, thick ink outlines, big Bungee words, one yellow thing to press, real pictures of the game. Calm. Goofy comes from the monkes, not from clutter.

## Hard rules

Each of these was broken once and sent back by a player.

1. **Drawn icons only** (`icon(name)` in `src/icons.ts`). No emojis, no typed arrows, crosses or triangles, no en or em dash, also not as decoration.
2. **Few words.** A label has one to three. No sentence explains what one can see. If something needs a paragraph, change the thing. No remarks about the technology.
3. **One style.** Panels `var(--panel)`, rims `var(--ink)` 4 px, corners 12 to 24 px. No white buttons, no pale see-through outlines, no thin light font with a thick rim, no browser look (scroll bars, pointers, `<details>` triangle, context menu).
4. **No loose lines.** A line only where it separates two things in one card. No dash above a title, no border under a single row.
5. **Nothing overlaps, nothing is cut, nothing nearly touches.** A name that does not fit wraps or shrinks; it never runs out of its button.
6. **Neighbours are the same height.** Input, button, copy button and badge in one row: equal. Two buttons side by side: proportional to what they do.
7. **Contrast.** White on yellow is unreadable: ink on yellow. Text on a picture needs a dark ground. At least 13 px.
8. **Every button makes a sound** (`data-snd`). A button with only a picture has `data-tip` and `aria-label`.
9. **Done, the X and Esc are the same.** They close this one thing and not what is behind it.
10. **Ask before what costs or cannot be undone**: `sure(button, { title, yes, bad })` from `src/pop.ts`. Never `window.confirm`.
11. **For 16 and older.** Cool and silly. No baby talk, no "yay, little monke".

Colours: `--ink #1c1230 --panel #231a3a --soft #3a2a66 --line #4a3c6e --yel #ffcb1f --pink #ee2f78 --blue #2459e0 --cyan #4be1ff --dim #d5cbee`. Yellow is the one thing to do or what is picked. Pink is loud or dangerous. Fonts: Bungee for titles and buttons, Figtree for the rest.

## What exists already: use it

| need | |
|---|---|
| a button | `.btn` (`.ghost`, `.pink`, `.sm`, `.sq`), `.x` for the cross |
| tooltip | `data-tip="..."`, `{left}` stands for the key the player set |
| question | `sure()` |
| right click | `offer(element, () => [{ icon, text, go, red }])` from `src/rightclick.ts`. Without it a button offers what it does, a text box copy and paste, a row (`li`) all its buttons |
| cursor | `var(--arrow) --point --open --hold --beam --not`. Never `cursor:pointer` |
| sideways row | `src/drag.ts`: pulled with the mouse, turned with the wheel |
| waiting | `waiting('Loading')` from `src/loading.ts` |
| short message | `G.ui.toast(text)`, `G.ui.banner(text, sub)` |
| bananas | the banana picture and the number |
| picture of a weapon, skin, monke | `G.locker.pic(key)` |

A screen is a `section` with `data-s` in `src/ui/markup.ts`. Styles in `src/styles/`; a new file needs its `<link>` in `src/index.html`.

## Think before drawing

- **What does one come here to do?** That is the big thing. The rest gets smaller or moves one level down. Options a host changes once sit behind one button for match settings, not in the lobby.
- **Everything the player asks next has to be visible**: how many bananas do I have, does this count for rank, what opens this, where do I go. Show it where the question comes up.
- **In a match, point instead of writing.** A beam, an arrow at the edge, a glowing thing beats a card. Never cover the middle, the hearts or the ammo. One message at a time.
- **No waiting without a sign, no dead click.** Pressed: something moves within a tenth of a second. Loading: banana, and a bar when there is a number. Failed: what happened and a button to try again. Empty: what to do to fill it.
- **Explain by showing.** A preview that moves, a picture of the real thing. Pictures on cards are taken in the game and retaken when the game changes.
- **Same thing, same place, same name** on all screens: the bar on top at the same height, the same word for the same action.
- Wasted space is as bad as clutter: a card with one small word in the middle gets smaller or says more.

## Pitfalls in the code

- Class names are global. `done up next off boss tile cost nana shut dn` have each broken another screen. `grep -rn "\.name\b" src/styles` first, or put it under the class of the screen.
- `#hud .ico` and other rules with an id win over classes.
- `[hidden]` is `display:none!important`. `<canvas>` has a global rule too.
- `input.onkeydown = (e) => cond && f()` returns false and swallows all keys: nobody can type. Use braces.
- A dialog that is rebuilt while it opens flickers. Build once, then change text.
- `user-select`, `touch-action` and a transparent layer above are the usual reasons for "I cannot click or type".
- Names typed by others are `textContent`, never `innerHTML`.
- Blurry text: a scaled layer or a fraction of a pixel. Round positions.

## Look at it

Sizes: 1280x720, 1000x600, 844x390, 667x375, 390x844. With the longest name ("STORMCALLER", 16 letters), with 0 and 1,234,567 bananas, everything locked and everything open, one player and twelve.

```bash
node dev/test.ui.js bar flow
```

The first comment of `dev/test.ui.js` lists its parts. Then look at a picture yourself and ask: does this look as if the same person made it as the screen before? Open, close and open again. Type, drag, scroll with the wheel, press Esc, right click.
