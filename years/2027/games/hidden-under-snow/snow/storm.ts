import type { RandomSource } from '@shared/utilities/random';
import { clamp, lerp } from '@shared/utilities/math';
import type { Hidden } from '../search/things';
import type { World } from '../world/world';

/** The big sneeze: tongues of wind run from his mouth over the snow and carry most of it away. */
export function blowStorm({ field, layout, crumbs, timeline, snowman }: World, things: readonly Hidden[], random: RandomSource): void {
  const { size, wide, width, height, play } = layout;
  const mouth = snowman.spot('mouth');
  const gusts = 12;

  /** Hidden things keep a small island of snow, so there is still something to find. */
  const free = (x: number, y: number, radius: number): number => {
    let room = radius;
    for (const thing of things) if (!thing.found) room = Math.min(room, Math.hypot(x - thing.x, y - thing.y) - 33 * size);
    return room;
  };

  for (let i = 0; i < gusts; i += 1) {
    const part = (i + random.range(0.2, 0.8)) / gusts;
    // On tall screens the wind blows down, on wide ones to the right.
    const end = wide ? { x: width * 1.05, y: lerp(play.top - height * 0.1, height * 1.1, part) } : { x: lerp(-width * 0.12, width * 1.12, part), y: height * random.range(0.9, 1.08) };
    const bend = random.range(-26, 26) * size;
    const reach = random.range(23, 42) * size;
    const seconds = random.range(0.42, 0.62);
    let before = 0;
    void timeline.play(seconds, (t) => {
      const length = Math.hypot(end.x - mouth.x, end.y - mouth.y);
      const steps = Math.max(1, Math.ceil(((t - before) * length) / (reach * 0.55)));
      const speed = length / seconds;
      const ax = (end.x - mouth.x) / length;
      const ay = (end.y - mouth.y) / length;
      for (let step = 1; step <= steps; step += 1) {
        const at = lerp(before, t, step / steps);
        const wave = Math.sin(at * 5 + i) * bend;
        const x = lerp(mouth.x, end.x, at) - ay * wave;
        const y = lerp(mouth.y, end.y, at) + ax * wave;
        const radius = free(x, y, reach * clamp(0.35 + at * 1.2));
        if (radius > 6 * size) field.clear(x, y, radius);
      }
      before = t;
      const x = lerp(mouth.x, end.x, t);
      const y = lerp(mouth.y, end.y, t);
      crumbs.powder(x, y, ax * speed * 0.55, ay * speed * 0.55, (54 + Math.random() * 60) * size, 0.7);
      if (Math.random() < 0.7) crumbs.crumb(x, y, ax * speed * (0.4 + Math.random() * 0.5), ay * speed * (0.4 + Math.random() * 0.5), (120 + Math.random() * 240) * size, (5 + Math.random() * 11) * size);
    }, (t) => t, i * 0.012);
  }
}
