export interface Loop {
  start(): void;
  stop(): void;
  readonly running: boolean;
}

/** Longest step a game ever sees, so nothing tunnels or jumps after a slow frame. */
const MAX_STEP = 1 / 20;

/** A frame loop that hands the game seconds since the last frame and total seconds. */
export function createLoop(update: (dt: number, elapsed: number) => void): Loop {
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let running = false;

  const tick = (now: number): void => {
    if (!running) return;
    // The first picture can carry a time from just before the start, so a step is never negative.
    const dt = Math.max(0, Math.min((now - last) / 1000, MAX_STEP));
    last = now;
    elapsed += dt;
    update(dt, elapsed);
    if (running) frame = requestAnimationFrame(tick);
  };

  return {
    get running() {
      return running;
    },
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(frame);
    },
  };
}
