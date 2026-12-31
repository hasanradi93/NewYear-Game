import { easeOutBack } from '@shared/animations/easing';
import type { SpriteLook } from '@shared/game-engine/atlas';
import type { GameContext } from '@shared/game-engine/contract';
import { clamp, damp } from '@shared/utilities/math';
import places from '../assets/places.json';
import type { Layout } from '../story/layout';
import type { Mood } from '../story/mood';
import { createCampfire } from './campfire';
import { loadLandArt, type LandArt, type Part } from './land-art';

export interface Land {
  resize(layout: Layout): void;
  update(dt: number, mood: Mood): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

type Look = { -readonly [Key in keyof SpriteLook]: SpriteLook[Key] };

/** Direction of the arm in the picture is straight up. Resting, it hangs beside the coat. */
const ARM_DOWN = 2.72;

/** The snowy hill with the camp fire, two friends and their dog. Its light follows the fire and the sky. */
export function createLand({ quality, reducedMotion }: GameContext, firstArt: LandArt): Land {
  let art = firstArt;
  let screen: Layout;
  const fire = createCampfire(reducedMotion, quality !== 'low');
  const look: Look = {};
  let aurora = 0;
  let clock = 0;
  let turn = 0;
  let lift = 0;
  let arm = 0;
  let armTurn = 0;
  let lean = 0;
  let joy = 0;
  let wag = 0;
  /** The dog was patted, the fire was stirred. Both fade by themselves. */
  let patted = 0;
  let stirred = 0;

  /** Screen pixels per picture pixel. After a rotation the old picture fills the screen until the new one is here. */
  const scale = (): number => (art.view === screen.view ? screen.landScale : screen.width / places[art.view].size[0]!);

  const at = (part: keyof (typeof places)['portrait']): [number, number] => {
    const { [part]: spot, size } = places[art.view];
    return [spot[0]! * scale(), screen.landBottom - (size[1]! - spot[1]!) * scale()];
  };

  /** Is a finger on this part right now? `reach` is in picture pixels. */
  const touched = ({ touch }: Mood, part: 'dog_head' | 'fire', reach: number): boolean => {
    const [x, y] = at(part);
    return touch.power > 0.94 && Math.hypot(touch.x - x, touch.y - y) < Math.max(34, reach * scale());
  };

  /** One part in moonlight, then the light of the fire and of the sky on top of it. */
  const put = (ctx: CanvasRenderingContext2D, part: Part, pose: Look = {}): void => {
    const [x, y] = at(part);
    Object.assign(look, { turn: 0, stretchX: 1, stretchY: 1, alpha: 1 }, pose, { scale: scale() });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    art.moon.draw(ctx, part, x, y, look);
    ctx.globalCompositeOperation = 'lighter';
    look.alpha = fire.light * 0.86;
    art.fire.draw(ctx, part, x, y, look);
    look.alpha = aurora;
    art.aurora.draw(ctx, part, x, y, look);
  };

  return {
    resize(next) {
      screen = next;
      if (next.view === art.view) return;
      loadLandArt(next.view).then((ready) => {
        if (screen.view === ready.view) art = ready;
      }).catch(() => undefined);
    },
    update(dt, mood) {
      clock += reducedMotion ? dt * 0.3 : dt;
      const [headX, headY] = at('small_head');
      const dx = mood.focus.x - headX;
      const dy = mood.focus.y - headY;
      turn = damp(turn, clamp(dx / (screen.width * 0.6), -1, 1) * 0.17, 3, dt);
      lift = damp(lift, clamp(-dy / (screen.height * 0.5)), 3, dt);
      arm = damp(arm, mood.point, 5, dt);
      armTurn = damp(armTurn, clamp(Math.atan2(dx, -dy), 0.5, 1.2), 5, dt);
      lean = damp(lean, mood.love, 1.6, dt);
      if (touched(mood, 'dog_head', 90)) patted = 1;
      if (touched(mood, 'fire', 95)) stirred = 1;
      patted = damp(patted, 0, 0.8, dt);
      stirred = damp(stirred, 0, 2.4, dt);
      joy = damp(joy, Math.max(mood.joy, patted * 1.4), 4, dt);
      wag += dt * (reducedMotion ? 2 : 4 + joy * 9);
      aurora = clamp(0.05 + mood.aurora * 0.44 + mood.pulse * 0.08 + 0.03 * Math.sin(clock * 0.9));
      fire.update(dt, Math.max(mood.pulse, stirred * 1.3));
    },
    draw(ctx) {
      ctx.save();
      put(ctx, 'scene');
      const [fireX, fireY] = at('fire');
      ctx.save();
      ctx.translate(fireX, fireY);
      fire.draw(ctx, (art.view === 'portrait' ? 92 : 57) * scale());
      ctx.restore();
      const breath = Math.sin(clock * 1.7) * 0.007;
      const other = Math.sin(clock * 1.5 + 1.3) * 0.008;
      const hop = 0.014 * joy * Math.abs(Math.sin(clock * 5));
      put(ctx, 'dog', { stretchY: 1 + breath });
      put(ctx, 'tail', { turn: Math.sin(wag * 1.6) * (0.2 + joy * 0.22) - 0.1 });
      put(ctx, 'dog_head', { turn: turn * 0.8 - 0.12 + 0.05 * Math.sin(clock * 0.8), stretchY: 1 - lift * 0.03 + hop });
      const raised = easeOutBack(clamp(arm));
      if (arm > 0.03) put(ctx, 'arm', { turn: ARM_DOWN + (armTurn - ARM_DOWN) * raised + Math.sin(clock * 3) * 0.025 * arm });
      put(ctx, 'tall_body', { stretchY: 1 + breath + hop * 0.5 });
      put(ctx, 'small_body', { stretchY: 1 + other + hop, turn: -lean * 0.07 });
      put(ctx, 'tall_head', { turn: turn * 0.85 + lean * 0.12 + 0.012 * Math.sin(clock * 1.1), stretchY: 1 - lift * 0.035 + hop });
      put(ctx, 'small_head', { turn: turn - lean * 0.36 + 0.016 * Math.sin(clock * 1.3 + 2), stretchY: 1 - lift * 0.03 + hop });
      ctx.restore();
    },
  };
}
