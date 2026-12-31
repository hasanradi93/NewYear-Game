import { easeIn, easeOutBack, easeOutElastic, linear } from '@shared/animations/easing';
import { PIXELS_PER_METRE } from '../village/pictures';
import { mark } from '../village/places';
import { hit, type Thing, type World } from '../village/world';

const NECK = 1.02;

/** A polite snowman under a roof with too much snow on it. */
export function createSnowman(world: World): Thing {
  const { camera, glitter, sounds, sprites, timeline } = world;
  const { x, y, size } = mark('snowman');
  const eave = mark('cabin_eave');
  const crown = y - size * (NECK + 0.62);
  let tilt = 0;
  let squash = 0;
  let falling: number | null = null;
  let buried = 0;
  let busy = false;

  /** The roof lets go of its snow. It lands exactly on the hat. */
  const avalanche = async (): Promise<void> => {
    busy = true;
    sounds.play('whoosh', x, { pitch: 1.3, volume: 0.5 });
    await timeline.play(0.42, (t) => { falling = t; }, easeIn);
    falling = null;
    sounds.play('snowPuff', x);
    sounds.play('boing', x, { pitch: 0.75, volume: 0.6, delay: 0.05 });
    glitter.puff(x, crown, size * 0.5, 14);
    void timeline.play(0.9, (t) => { squash = (1 - t) * 0.24; }, easeOutElastic);
    await timeline.play(0.2, (t) => { buried = t; }, easeOutBack);
    await timeline.play(1.1, () => undefined, linear);
    // Shake it off, like a wet dog.
    sounds.play('crunch', x);
    await timeline.play(0.7, (t) => {
      tilt = Math.sin(t * 34) * 0.24 * (1 - t);
      buried = Math.max(0, 1 - t * 2.4);
      if (buried > 0) glitter.puff(x, crown + size * 0.1, size * 0.22, 1);
    }, linear);
    tilt = 0;
    busy = false;
  };

  return {
    near: 5,
    touch: (px, py) => hit(px, py, { x, y: y - size * 0.8 }, size * 0.5, size * 0.95, camera.reach),
    tap() {
      if (!busy) {
        void avalanche();
        return;
      }
      sounds.play('snowPuff', x, { pitch: 1.3, volume: 0.6 });
      glitter.puff(x, y - size * 0.6, size * 0.25, 5);
    },
    draw(ctx, time) {
      if (!camera.sees(x, size * 1.5)) return;
      const scale = size / PIXELS_PER_METRE;
      const look = Math.sin(time * 0.7) * 0.05;
      sprites.draw(ctx, 'snowman', x, y, { scale, stretchX: 1 + squash * 0.7, stretchY: 1 - squash });
      const neck = y - size * NECK * (1 - squash);
      sprites.draw(ctx, 'snowman_head', x, neck, { scale, turn: look + tilt });
      if (buried > 0) sprites.draw(ctx, 'heap', x, neck - size * 0.5, { scale: scale * 0.82 * buried, turn: tilt });
      if (falling !== null) sprites.draw(ctx, 'heap', eave.x + (x - eave.x) * falling, eave.y + (crown - eave.y) * falling, { scale: scale * 0.8, turn: falling * 0.7 });
    },
  };
}
