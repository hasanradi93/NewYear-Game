export const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

/** Run `task` when the browser is idle, or soon after on browsers without idle callbacks. */
export function whenIdle(task: () => void, timeout = 1200): void {
  if ('requestIdleCallback' in window) window.requestIdleCallback(task, { timeout });
  else setTimeout(task, 200);
}

/** Resolve with the promise, or with `fallback` if it takes longer than `ms`. */
export async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([promise, wait(ms).then(() => fallback)]);
}
