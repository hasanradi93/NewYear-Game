import { easeInOut } from '@shared/animations/easing';
import { glowSprite } from '@shared/animations/sprites';
import { damp, TAU } from '@shared/utilities/math';
import { arrival, digitSprite, swing, type Hooks } from '../hiding/hooks';
import { PIXELS_PER_METRE } from './pictures';
import { mark, type MarkName } from './places';
import { hit, type Thing, type World } from './world';

/** Size of a golden number on the sign, in metres. */
export const NUMBER_SIZE = 0.68;
const START = 55;

export interface Tower {
  readonly things: Thing[];
  readonly x: number;
  /** One more number is home: the clock moves on by a minute. */
  tick(): void;
  /** Everything is back: the hands run to twelve and the bell rings. */
  midnight(seconds: number): Promise<void>;
  ring(power?: number): void;
  /** 0 is a normal evening, 1 lets the golden year shine. */
  shine: number;
}

export function createTower(world: World, hooks: Hooks): Tower {
  const { camera, sounds, sprites, timeline } = world;
  const face = mark('tower_clock');
  const bell = mark('tower_bell');
  const board = mark('tower_board');
  const places = hooks.all.map((_, index) => mark(`tower_hook${index}` as MarkName));
  let minutes = START;
  let shown = START;
  let spin = 0;
  let swingTime = 99;
  let swingPower = 0;
  let glow = 0;

  const ring = (power = 1): void => {
    swingTime = 0;
    swingPower = power;
    sounds.play('chime', bell.x, { volume: 0.75 * power, pitch: 1 });
  };

  const hand = (ctx: CanvasRenderingContext2D, angle: number, length: number, wide: number): void => {
    ctx.save();
    ctx.translate(face.x, face.y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-wide, length * 0.2);
    ctx.lineTo(-wide * 0.55, -length * 0.86);
    ctx.lineTo(0, -length);
    ctx.lineTo(wide * 0.55, -length * 0.86);
    ctx.lineTo(wide, length * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const clock: Thing = {
    near: 2.1,
    touch: (x, y) => hit(x, y, face, face.size * 0.5, face.size * 0.5, camera.reach),
    tap() {
      sounds.play('click', face.x);
      for (let i = 1; i < 6; i += 1) sounds.play('click', face.x, { delay: i * 0.13, pitch: i % 2 ? 0.8 : 1, volume: 0.6 });
      void timeline.play(world.calm ? 0.01 : 0.9, (t) => { spin = Math.sin(t * Math.PI) * 9; });
    },
    update(dt) {
      shown = damp(shown, minutes, 4, dt);
    },
    draw(ctx) {
      if (!camera.sees(face.x, 60)) return;
      const minute = ((shown + spin) / 60) * TAU;
      const radius = face.size * 0.46;
      ctx.fillStyle = 'rgba(120, 70, 40, 0.28)';
      ctx.translate(1.2, 1.6);
      hand(ctx, minute / 12 + (11 / 12) * TAU, radius * 0.52, 3);
      hand(ctx, minute, radius * 0.82, 2.2);
      ctx.translate(-1.2, -1.6);
      ctx.fillStyle = '#4a2a1c';
      hand(ctx, minute / 12 + (11 / 12) * TAU, radius * 0.52, 3);
      hand(ctx, minute, radius * 0.82, 2.2);
      ctx.fillStyle = '#e2a33a';
      ctx.beginPath();
      ctx.arc(face.x, face.y, 3.4, 0, TAU);
      ctx.fill();
    },
  };

  const bells: Thing = {
    near: 2.1,
    touch: (x, y) => hit(x, y, { x: bell.x, y: bell.y + bell.size * 0.25 }, bell.size * 0.6, bell.size * 0.4, camera.reach),
    tap: () => ring(),
    update(dt) {
      swingTime += dt;
    },
    draw(ctx) {
      if (!camera.sees(bell.x, 60)) return;
      const turn = swingTime > 5 ? 0 : Math.sin(swingTime * 6.4) * Math.exp(-swingTime * 0.8) * 0.62 * swingPower;
      sprites.draw(ctx, 'bell', bell.x, bell.y, { scale: (bell.size * 0.92) / PIXELS_PER_METRE, turn });
    },
  };

  const sign: Thing = {
    near: 2.2,
    touch: (x, y) => hit(x, y, board, board.size * 1.35, board.size * 0.42, 0),
    tap() {
      hooks.all.forEach((hook, index) => {
        hook.age = -index * 0.07;
        if (hook.filled) sounds.note(['G5', 'B5', 'D6', 'G6'][index]!, 0.6, index * 0.09);
      });
      sounds.play('click', board.x, { pitch: 1.4 });
    },
    update(dt) {
      glow = damp(glow, tower.shine, 5, dt);
    },
    draw(ctx, time) {
      if (!camera.sees(board.x, board.size * 1.6)) return;
      // At midnight the numbers grow until they no longer fit on their board.
      const tall = NUMBER_SIZE + glow * 0.22;
      hooks.all.forEach((hook, index) => {
        const place = places[index]!;
        if (hook.age < 0) hook.age = 0;
        if (!hook.filled) return;
        const beat = 1 + glow * 0.05 * Math.sin(time * 6 - index * 0.9);
        if (glow > 0.01) {
          const wide = place.size * (2.1 + 0.3 * Math.sin(time * 5 + index));
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.24 * glow;
          ctx.drawImage(glowSprite('255, 200, 96'), place.x - wide / 2, place.y - wide / 2, wide, wide);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }
        const drop = place.size * tall * 0.5;
        const turn = swing(hook);
        // The number hangs on its hook, so it turns around its upper edge.
        sprites.draw(ctx, digitSprite(hook.digit), place.x - Math.sin(turn) * drop, place.y - drop + Math.cos(turn) * drop, { scale: (place.size * tall * arrival(hook) * beat) / PIXELS_PER_METRE, turn });
      });
    },
  };

  const tower: Tower = {
    things: [clock, bells, sign],
    x: face.x,
    shine: 0,
    tick() {
      minutes += 1;
      sounds.play('click', face.x, { volume: 0.7 });
    },
    ring,
    async midnight(seconds) {
      const from = minutes;
      await timeline.play(seconds, (t) => { minutes = shown = from + (60 - from) * t; }, easeInOut);
    },
  };
  return tower;
}
