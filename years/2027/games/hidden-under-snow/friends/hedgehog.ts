import { TAU } from '@shared/utilities/math';
import { SPRITE } from '../world/pictures';
import { drawShadow, type Hidden } from '../search/things';
import type { World } from '../world/world';
import { body, type FriendAct } from './act';

/** Yawns, rolls into a ball and rolls right through the snow, which clears a path. */
export function hedgehog(thing: Hidden, world: World): FriendAct {
  const { sprites, timeline, sounds, crumbs } = world;
  const pose = body();
  let state: 'yawn' | 'ball' = 'yawn';
  let gone = false;
  let leaving = false;
  let party = false;
  let travelled = 0;
  let somersault = 0;

  const leave = async (): Promise<void> => {
    if (leaving || party) return;
    leaving = true;
    pose.kick('squash', 6);
    await timeline.play(0.2, () => undefined);
    state = 'ball';
    sounds.play('pop', { volume: 0.6, pitch: 0.8 });
    pose.kick('rise', 330);
    await timeline.play(0.45, () => undefined);
    const start = thing.x;
    const goal = start < world.layout.width / 2 ? world.layout.width + 90 : -90;
    let step = 0;
    await timeline.play(2.1, (t) => {
      const { size, brush, width } = world.layout;
      const before = travelled;
      travelled = ((goal - start) * t * t * (1.6 - 0.6 * t)) / size;
      const x = thing.x + travelled * size;
      const y = thing.y - 14 * size + Math.sin(t * 9) * 16 * size;
      world.field.wipe(thing.x + before * size, y, x, y, brush * 0.62);
      if (t * 9 > step) {
        step += 1;
        sounds.play('crunch', { volume: 0.5, pitch: 0.8 + step * 0.05, pan: (x / width) * 2 - 1 });
        crumbs.burst(x, y, 20 * size, 6);
      }
    }, (t) => t);
    gone = true;
  };

  return {
    get gone() { return gone; },
    get offsetX() { return travelled; },
    wake() {
      pose.kick('rise', 260);
      sounds.play('squeak', { volume: 0.4, pitch: 0.6 });
      timeline.after(0.5, () => {
        pose.to({ squash: -0.24 });
        sounds.note('E5', { instrument: 'whistle', strength: 0.3, seconds: 0.35 });
        sounds.note('A4', { instrument: 'whistle', strength: 0.3, seconds: 0.6, delay: 0.3 });
      });
      timeline.after(1.4, () => pose.to({ squash: 0 }));
      timeline.after(2.0, () => void leave());
    },
    poke: () => void leave(),
    cheer() {
      // Nobody leaves the party: he only turns a somersault.
      if (leaving) return;
      party = true;
      state = 'ball';
      pose.kick('rise', 380);
      void timeline.play(0.6, (t) => { somersault = t * TAU; }).then(() => {
        somersault = 0;
        state = 'yawn';
      });
    },
    update: (dt) => pose.update(dt),
    draw(ctx) {
      const { rise, squash } = pose.now;
      const wobble = leaving ? Math.sin(travelled * 0.05) * 7 : 0;
      drawShadow(ctx, travelled, 6 + wobble, 40);
      if (state === 'ball') sprites.draw(ctx, 'hog_ball', travelled, -27 - Math.max(0, rise) + wobble, { scale: SPRITE * 1.05, turn: travelled / 30 + somersault });
      else sprites.draw(ctx, 'hog_yawn', 0, -Math.max(0, rise), { scale: SPRITE * 1.05, stretchX: 1 + squash * 0.5, stretchY: 1 - squash * 0.6 });
    },
  };
}
