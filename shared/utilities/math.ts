export const TAU = Math.PI * 2;

export const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

export const lerp = (from: number, to: number, amount: number): number => from + (to - from) * amount;

/** Frame-rate independent smoothing: higher `speed` follows the target faster. */
export const damp = (from: number, to: number, speed: number, dt: number): number =>
  lerp(from, to, 1 - Math.exp(-speed * dt));

export const smoothstep = (min: number, max: number, value: number): number => {
  const t = clamp((value - min) / (max - min));
  return t * t * (3 - 2 * t);
};

export const mapRange = (value: number, inMin: number, inMax: number, outMin: number, outMax: number): number =>
  lerp(outMin, outMax, clamp((value - inMin) / (inMax - inMin)));

export const distance = (ax: number, ay: number, bx: number, by: number): number => Math.hypot(bx - ax, by - ay);

/** Wrap an angle to the range -PI..PI. */
export const wrapAngle = (angle: number): number => angle - TAU * Math.round(angle / TAU);
