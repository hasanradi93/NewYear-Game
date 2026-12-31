import { easeOutBack, linear } from '@shared/animations/easing';
import { lerp, TAU } from '@shared/utilities/math';
import { PIXELS_PER_METRE } from '../village/pictures';
import { mark } from '../village/places';
import { hit, type Thing, type World } from '../village/world';

/** Half the width of the round on the ice, in village units. */
const WIDE = 122;

/** A penguin who learned to skate this morning. It leaves fine lines on the ice. */
export function createSkater(world: World): Thing {
  const { camera, glitter, sounds, sprites, timeline } = world;
  const middle = mark('pond');
  const back = mark('pond_far');
  const front = mark('pond_near');
  const at = { x: middle.x, y: middle.y, size: middle.size };
  const lines: { x: number; y: number; age: number }[] = [];
  let way = 2.4;
  let pace = 1;
  let sitting = false;
  let lift = 0;
  let spin = 0;
  let sinceLine = 0;

  const tumble = async (): Promise<void> => {
    sitting = true;
    sounds.play('boing', at.x);
    sounds.play('snowPuff', at.x, { delay: 0.38, volume: 0.7 });
    await timeline.play(0.42, (t) => { lift = Math.sin(t * Math.PI) * 0.55; spin = 0.01 + t * TAU; pace = 1 - t * 0.6; }, linear);
    spin = 0;
    glitter.puff(at.x, at.y, at.size * 0.3, 7);
    glitter.burst(at.x, at.y - at.size * 0.95, 7, 42);
    await timeline.play(0.9, (t) => { pace = 0.4 * (1 - t); }, linear);
    await timeline.play(0.7, () => undefined, linear);
    sounds.play('yip', at.x, { pitch: 1.25, volume: 0.6 });
    sitting = false;
    await timeline.play(0.5, (t) => { lift = Math.sin(t * Math.PI) * 0.22; pace = t; }, linear);
    lift = 0;
    pace = 1;
  };

  return {
    // Behind the swan on the far side of the pond, in front of it on the near side.
    get near() { return at.y > 621 ? 4.6 : 3.4; },
    touch: (px, py) => hit(px, py, { x: at.x, y: at.y - at.size * 0.5 }, at.size * 0.42, at.size * 0.6, camera.reach),
    tap() {
      if (!sitting) {
        void tumble();
        return;
      }
      sounds.play('boing', at.x, { pitch: 1.4, volume: 0.6 });
      void timeline.play(0.3, (t) => { lift = Math.sin(Math.min(1, t) * Math.PI) * 0.12; }, easeOutBack);
    },
    update(dt) {
      way += dt * 0.6 * pace * (world.calm ? 0.5 : 1);
      const depth = Math.sin(way) * 0.5 + 0.5;
      at.x = middle.x + Math.cos(way) * WIDE + Math.sin(way * 2) * 12;
      at.y = lerp(back.y, front.y, 0.12 + depth * 0.62);
      at.size = lerp(back.size, front.size, depth * 0.85);
      sinceLine += dt * pace;
      if (sinceLine > 0.08) {
        sinceLine = 0;
        lines.push({ x: at.x, y: at.y, age: 0 });
        if (lines.length > 24) lines.shift();
      }
      for (const line of lines) line.age += dt;
    },
    draw(ctx, time) {
      if (!camera.sees(middle.x, WIDE + 60)) return;
      ctx.strokeStyle = '#f2f8ff';
      ctx.lineWidth = 1.2;
      for (let i = 1; i < lines.length; i += 1) {
        const from = lines[i - 1]!;
        const to = lines[i]!;
        ctx.globalAlpha = Math.max(0, 0.55 - to.age * 0.3);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(24, 40, 100, 0.26)';
      ctx.beginPath();
      ctx.ellipse(at.x, at.y, at.size * 0.26, at.size * 0.06, 0, 0, TAU);
      ctx.fill();
      const left = Math.sin(way) > 0;
      const lean = sitting ? 0 : Math.sin(time * 3.2) * 0.09;
      sprites.draw(ctx, sitting && spin === 0 ? 'penguin_sit' : 'penguin', at.x, at.y - lift * at.size, { scale: at.size / PIXELS_PER_METRE, flip: left, turn: lean + (left ? -spin : spin) });
    },
  };
}
