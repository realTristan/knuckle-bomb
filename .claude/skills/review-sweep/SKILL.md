---
name: review-sweep
description: Run a big review or bug hunt over the whole of Monke Madness, usually with a group of subagents that first only report and then a second group that fixes. Use when asked for a deep review, "find everything like this", a polish round, a cleanup, or whenever one reported problem smells like a pattern.
---

# Review sweep

Small problems kept slipping through because reviewers looked at the example and not at the pattern. This is the way that found them.

## No tunnel vision, also for one small bug

A reported problem is one example of a pattern. Before fixing: name the pattern in a sentence ("a shared damage number is counted in full for everybody", "a class name is used by two style sheets"), search for it everywhere, fix all places in the same change, and say which they were.

## Two rounds

**Round one only reports.** Reviewers do not write code. One topic each, small enough to look at everything in it. Good topics: weapons, vehicles, each mode, bots, movement, joining and leaving, every screen at every size, words, sounds, models, what a new player understands, speed, save and rewards.

**Round two fixes**, sorted by files, so that two fixers never share one. Each in a worktree of its own, committing often.

Only the one who leads runs the tests and releases. Otherwise everybody waits for the browser and results lie. Release finished parts as they come.

### What a reviewer gets

> 1. Make a **complete list by script from the code**, not from memory: every mode, map, weapon, screen, button, message, timer in your topic. Make a table, list against questions. Every cell gets ok, broken, missing or unsure after you looked at the code or the picture. An empty cell is a failure.
> 2. For every problem: where else is the same mistake? Report the pattern with all places.
> 3. Think like three people: one who plays for the first time and reads nothing; one on a slow laptop who joins a friend's room late; one who tries to break it.
> 4. Look at it in pictures where it can be seen.
> 5. Real problems only: follow the code until you are sure, or write "unsure".
>
> For each, worst first: breaks play, clearly bad, or polish. What the player sees and when. Cause with file and line. All places with the same. The fix in one or two sentences.

### What a fixer gets

> Find the real cause. Make it happen in a small script before the change and show that it is gone after. Fix all places of the pattern. Small and clear, delete what it makes useless, no fallback code that hides the cause. No test suites. Report in under 200 words: each bug with its cause, what you proved, what you could not prove, what is still open.

## Questions that found something every time

- Where is this feature missing? (table in the skill `game-mode`)
- What does the guest see, and who joins late? (skill `online`)
- What if the player is big, in a vehicle, in water, downed, or paused at that moment?
- What does one see in the first second, and does it say what to do?
- Does this look like the screen beside it? Is it a real model or boxes?
- Is anything here only half done: no sound, no animation, no model, no picture, boring?
- What happens the second time? Second match, second opening, second press of Esc.
- What is still there that nobody uses?

## Before and after

- Read what was reported before: a wish that was fulfilled once must not come back through an old branch or an eager agent. Keep a list of what people asked to have removed.
- Check every finding yourself before it is fixed, and look at every claimed fix. "Fixed" in a report is a claim. Partial fixes are the rule: search for the pattern again at the end.
- Merging: baked lists by key, never by text; `git grep -ln '^<<<<<<<'`; no `git commit -a` in the middle of a merge; then a start check of every mode.
- The closing report says what was not checked.
