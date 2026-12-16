// The small films on the page: a script of steps that plays only while you
// can see it, and stops where it is when you can't.

// One slow frame moves the film on by at most this much, so it never jumps.
const MAX_STEP_MS = 250;

/** A clock that only runs while a film is playing, so pausing freezes it. */
export function makeClock() {
  let playing = false;
  let now = 0;
  let last = 0;
  let raf = 0;
  let waiters = [];

  function tick(ts) {
    raf = 0;
    if (!playing) return;
    if (last) now += Math.min(ts - last, MAX_STEP_MS);
    last = ts;
    const due = waiters.filter((w) => w.at <= now);
    waiters = waiters.filter((w) => w.at > now);
    due.forEach((w) => w.resolve());
    raf = requestAnimationFrame(tick);
  }
  return {
    wait(ms) {
      return new Promise((resolve) => waiters.push({ at: now + ms, resolve }));
    },
    play() {
      if (playing) return;
      playing = true;
      last = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    },
    pause() {
      playing = false;
    },
  };
}

/** Plays `film` again and again while `el` is on screen. */
export function loopOnScreen(el, clock, film, threshold = 0.25) {
  let running = false;
  async function run() {
    if (running) return;
    running = true;
    for (;;) await film();
  }

  let onScreen = false;
  const sync = () => (onScreen && !document.hidden ? clock.play() : clock.pause());
  new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) run().catch((err) => console.warn('film:', err));
      sync();
    },
    { threshold },
  ).observe(el);
  document.addEventListener('visibilitychange', sync);
}
