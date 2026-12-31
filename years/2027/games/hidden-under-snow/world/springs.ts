/** A group of numbers that travel to their targets like jelly: quick, a little too far, then calm. */
export interface Springs<Name extends string> {
  readonly now: Record<Name, number>;
  readonly goal: Record<Name, number>;
  /** Give new targets. Everything else keeps its target. */
  to(goals: Partial<Record<Name, number>>): void;
  /** Push a value without changing its target. */
  kick(name: Name, speed: number): void;
  update(dt: number): void;
}

/** `stiffness` above 200 is snappy, below 80 is lazy. `damping` 1 stops without any swing. */
export function createSprings<Name extends string>(start: Record<Name, number>, stiffness = 170, damping = 0.55): Springs<Name> {
  const names = Object.keys(start) as Name[];
  const now = { ...start };
  const goal = { ...start };
  const speed = Object.fromEntries(names.map((name) => [name, 0])) as Record<Name, number>;
  const friction = 2 * damping * Math.sqrt(stiffness);

  return {
    now,
    goal,
    to: (goals) => void Object.assign(goal, goals),
    kick: (name, amount) => void (speed[name] += amount),
    update(dt) {
      // Two small steps stay stable even when the phone drops frames.
      const step = dt / 2;
      for (const name of names) {
        for (let i = 0; i < 2; i += 1) {
          speed[name] += ((goal[name] - now[name]) * stiffness - speed[name] * friction) * step;
          now[name] += speed[name] * step;
        }
      }
    },
  };
}
