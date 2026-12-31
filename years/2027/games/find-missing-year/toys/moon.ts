import { easeInOut, easeOutBack, linear } from '@shared/animations/easing';
import { glowSprite } from '@shared/animations/sprites';
import type { LookCamera } from '../player/camera';
import type { World } from '../village/world';

/** The moon hangs in the sky, so it hardly moves when we turn our head. */
const DEPTH = 0.3;
const PLACE = { x: 792, y: 186, radius: 34 };
/** The picture shows a moon with a radius of 80 pixels. */
const PIXELS = 80;

export interface Moon {
  /** How well a finger hits it, measured on the screen: 0 is the middle, 1 the edge. */
  touch(screenX: number, screenY: number): number;
  tap(): void;
  /** Open the eyes for some seconds. */
  wake(seconds: number): void;
  draw(ctx: CanvasRenderingContext2D, time: number): void;
}

/** Asleep until somebody wakes it up. Then it winks, as if it knew where the numbers are. */
export function createMoon(world: World): Moon {
  let awake = false;
  let bounce = 0;
  let turn = 0;
  let naps = 0;

  const place = (camera: LookCamera): { x: number; y: number } => ({ x: camera.screenX(PLACE.x, DEPTH), y: camera.screenY(PLACE.y, DEPTH) });

  const wake = (seconds: number): void => {
    naps += 1;
    const mine = naps;
    awake = true;
    world.timeline.after(seconds, () => {
      if (mine === naps) awake = false;
    });
  };

  return {
    wake,
    touch(screenX, screenY) {
      const { x, y } = place(world.camera);
      return Math.hypot(screenX - x, screenY - y) / Math.max(27, PLACE.radius * world.camera.scale * 1.15);
    },
    tap() {
      wake(3.2);
      for (const [index, note] of ['E5', 'G5', 'C6'].entries()) world.sounds.note(note, 0.5, index * 0.12);
      void world.timeline.play(0.5, (t) => { bounce = Math.sin(t * Math.PI) * 0.16; }, easeOutBack);
      void world.timeline.play(1.6, (t) => { turn = Math.sin(t * Math.PI * 3) * 0.12 * (1 - t); }, linear);
    },
    draw(ctx, time) {
      const { camera, sprites, calm } = world;
      const breath = calm ? 0 : Math.sin(time * 0.8) * 0.012;
      camera.enter(ctx, DEPTH);
      const glow = PLACE.radius * 7;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.34 + easeInOut(Math.abs(bounce) * 3) * 0.2;
      ctx.drawImage(glowSprite('190, 205, 255'), PLACE.x - glow / 2, PLACE.y - glow / 2, glow, glow);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      sprites.draw(ctx, awake ? 'moon_awake' : 'moon', PLACE.x, PLACE.y, { scale: (PLACE.radius / PIXELS) * (1 + bounce + breath), turn: -0.14 + turn });
    },
  };
}
