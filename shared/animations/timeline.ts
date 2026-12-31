import { easeInOut, type Easing } from './easing';

interface Job {
  delay: number;
  time: number;
  duration: number;
  ease: Easing;
  update: (value: number) => void;
  done: () => void;
}

/**
 * Animations driven by the game loop. They pause with the game and disappear
 * with it, so a finished game never leaves a timer running.
 */
export interface Timeline {
  /** Animate from 0 to 1. Resolves at the end. */
  play(seconds: number, update: (value: number) => void, ease?: Easing, delay?: number): Promise<void>;
  after(seconds: number, action: () => void): void;
  update(dt: number): void;
  clear(): void;
}

export function createTimeline(): Timeline {
  let jobs: Job[] = [];

  return {
    play(seconds, update, ease = easeInOut, delay = 0) {
      return new Promise((resolve) => {
        jobs.push({ delay, time: 0, duration: Math.max(seconds, 0.0001), ease, update, done: resolve });
      });
    },
    after(seconds, action) {
      jobs.push({ delay: seconds, time: 0, duration: 0.0001, ease: (t) => t, update: () => undefined, done: action });
    },
    update(dt) {
      if (jobs.length === 0) return;
      const finished: Job[] = [];
      for (const job of jobs) {
        if (job.delay > 0) {
          job.delay -= dt;
          if (job.delay > 0) continue;
          job.time = -job.delay;
        } else {
          job.time += dt;
        }
        const progress = Math.min(1, job.time / job.duration);
        job.update(job.ease(progress));
        if (progress >= 1) finished.push(job);
      }
      if (finished.length === 0) return;
      jobs = jobs.filter((job) => !finished.includes(job));
      for (const job of finished) job.done();
    },
    clear() {
      jobs = [];
    },
  };
}
