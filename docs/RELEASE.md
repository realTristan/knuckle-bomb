# From the prototype to the full release

Today everything a player has (bananas, rank, skins, stats, creator level) is kept in `localStorage`, in the browser.
Anybody can open the browser tools and give themselves anything. That is fine for a prototype, and it is the reason for
the reset below: none of those numbers can be trusted once other people see them.

## What happens at the full release

1. Progress moves to a server, which counts it. The browser only shows what the server says.
2. **Every account starts from zero.** Nothing from the old save is taken over.
3. **One thing is carried over: the beta tester mark**, `beta` in the save (`src/beta.ts`). It is the time of the first
   start. Whoever has it gets the four beta tester rewards, which nobody can get afterwards: the weapon skin **Prototype**, the
   outfit **Crash test**, the pet **Bug** and the title **Beta tester**.

Changing the mark by hand before the release is no problem: whoever does that is playing the beta.

## How the mark moves over

1. On the first start of the released game the page finds an old save, sends only `beta` to the server, and says what the
   player gets. Then the old save is cleared.
2. The server writes the mark down once for that account. From then on only the server's answer counts.
3. This is open for a short time after the release (30 days, say), then the server takes no more. A mark that says
   it began after the release day is never taken.

Somebody can still type a fake mark into an empty browser during those 30 days. All it gives is looks, never bananas,
rank or strength.

## Keep in mind before the release

- `localStorage` belongs to one web address. If the game moves to another one, the new page cannot see the old saves. The
  old address must then stay up and hand the mark over (a link to the new page that carries it).
- A browser that is cleared, or another computer, has no mark. "Move to another device" takes it along.
- Show players a notice a few weeks ahead: everything starts fresh, beta testers keep their rewards.
- Also decide then: the secret code (it should go), creator levels (checked again by the server), ranks and seasons.
