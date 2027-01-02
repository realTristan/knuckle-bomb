// A worker that only keeps time. Browsers nearly stop the clock of a tab nobody looks at, but not this one
setInterval(() => postMessage(0), 100);
