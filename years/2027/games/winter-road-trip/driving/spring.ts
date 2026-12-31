/** A value on a spring: pull it, push it, and it wobbles back to its target. */
export interface Spring {
  value: number;
  speed: number;
  target: number;
  step(dt: number): void;
}

const SLICE = 1 / 120;

/** Higher `stiffness` moves faster, lower `damping` wobbles longer. */
export function spring(stiffness: number, damping: number): Spring {
  return {
    value: 0,
    speed: 0,
    target: 0,
    step(dt) {
      for (let left = dt; left > 0; left -= SLICE) {
        const slice = Math.min(left, SLICE);
        this.speed += ((this.target - this.value) * stiffness - this.speed * damping) * slice;
        this.value += this.speed * slice;
      }
    },
  };
}
