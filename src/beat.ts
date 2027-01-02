// A worker of its own (src/beat.ts), started by main.ts while an online player's tab is hidden: browsers nearly stop the
// timers of such a tab, but not a worker's. It only says "now" ten times a second.
setInterval(() => postMessage(0), 100);
