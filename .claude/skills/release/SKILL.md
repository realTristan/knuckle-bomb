---
name: release
description: Ship Monke Madness to the live page. Use whenever finished work should go live, when asked to release, deploy, push or "get it out", and after any fix a player is waiting for. Covers the build, the two quick checks, pushing to main, how the deploy works and what has broken it before.
---

# Release

Every push to `main` puts the game live in about a minute (`.github/workflows/pages.yml`). The relay is deployed from `relay/` by Cloudflare at the same push.

## The rule: release when it is ready, test afterwards

A finished piece goes out as soon as it starts. Long tests, polish and speed work come after, while people already play it. Never collect finished things for one big release and never hold one back for a test suite. The only question before a push is: **does the game start?**

Small releases are also the best bug finder: it is clear what broke.

## Steps

Run them from the root of the repository.

1. Types and lint. Both must print nothing.
   ```bash
   npx tsc --noEmit | grep ^src
   npx eslint --quiet src
   ```
2. Build. The output is committed, nothing is built on the server.
   ```bash
   node dev/build.js
   ```
   It writes `js/app/*.js`, `js/beat.js`, `app-<hash>.css` and the `index.html` of the root.
3. Commit sources and build output together. Look at `git status` first: never commit `node_modules` links (`node_modules`, `tools/node_modules`).
4. Two checks. They do not depend on each other, so run them side by side. `check.site.js` looks at the commit, not at the folder: commit first.
   ```bash
   node dev/check.site.js
   ```
   ```bash
   KB_BUILT=1 KB_SLOT=4 node dev/check.start.js 'match city,zombie stop'
   ```
   ```bash
   KB_BUILT=1 KB_SLOT=5 node dev/check.start.js 'zombie subway,horror forest'
   ```
   Wanted: `SITE OK`, a `pass` line for each pair, and `no errors`. Add the mode and map you changed to the list.
5. Push to `main`.
6. Look whether it went live: the check runs of the commit on GitHub, then the page itself. A failed deploy leaves the old version up, so a page that works proves nothing by itself: look for the change.

## What to say afterwards

What is new in plain words, and honestly what was not checked. Two things can never be checked without a person: how a sound sounds, and real online play over the relay. Say so when the release touches them.

## Raise a number when

| changed | raise |
|---|---|
| a message between pages, or a list its numbers point into (weapons, zombie kinds, maps) | `PROTOCOL` in `src/net/schema.ts` |
| how the relay talks | `RELAY_V` in `src/net/transport.ts` and `VERSION` in `relay/worker.js`, both |

Old saves and old pages need no support while the game is a prototype: no shims, no migration code. Somebody with an old page gets "Refresh the page".

## What has gone wrong before

- **A file missing from the deploy.** A new folder or style sheet that the workflow does not copy gives an unstyled page. The workflow copies `index.html *.css art js lib LICENSES.md`. Anything else the page needs has to be in one of those. `check.site.js` finds it.
- **A mode that could not start live** because of a missing import or a name declared twice. A start check of the city alone did not see it. Start the mode you touched, on its own map.
- **`G.start(mode)` in a check** plays the mode on whatever map is loaded. Use `G.maps.go(mode, map)`, as `check.start.js` does. A broken Zombies map once went out because of this.
- **A merge that dropped packs** from a baked list (`*.data.js`): the release had no zombies. After merging baked lists, play a late wave and look.
- **Conflict markers** in a file nobody opened: `git grep -ln '^<<<<<<<'` before building.
- **A page kept by the browser.** The style sheet has its hash in the name for that reason. Do not go back to one fixed name.
- **An old tab against a new one.** That is what `PROTOCOL` is for.
- Checks "time out" when many browsers run at once. Run one again alone before believing it.
