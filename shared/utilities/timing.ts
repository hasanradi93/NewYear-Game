export const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

/** Run `task` when the browser is idle, or soon after on browsers without idle callbacks. */
export function whenIdle(task: () => void, timeout = 1200): void {
  if ('requestIdleCallback' in window) window.requestIdleCallback(task, { timeout });
  else setTimeout(task, 200);
}

/**
 * Long work in small portions, so pictures keep moving: `await breathe()` rests as soon as a portion is used up.
 * The rest ends when the browser has time, at the latest after a tenth of a second.
 */
export function createBreather(portion = 6): () => Promise<void> {
  let started = performance.now();
  return async () => {
    if (performance.now() - started < portion) return;
    await new Promise<void>((resolve) => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 100 });
      else setTimeout(resolve, 12);
    });
    started = performance.now();
  };
}

/** Resolve with the promise, or with `fallback` if it takes longer than `ms`. */
export async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([promise, wait(ms).then(() => fallback)]);
}
