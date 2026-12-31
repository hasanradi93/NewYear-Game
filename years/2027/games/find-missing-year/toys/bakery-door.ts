import { easeInOut, easeOutBack, linear } from '@shared/animations/easing';
import { glowSprite } from '@shared/animations/sprites';
import { clamp } from '@shared/utilities/math';
import { PIXELS_PER_METRE } from '../village/pictures';
import { mark } from '../village/places';
import { hit, type Thing, type World } from '../village/world';

/** Knock on the bakery door: the baker looks out and offers fresh buns. */
export function createBakeryDoor(world: World): Thing {
  const { camera, glitter, sounds, sprites, timeline } = world;
  const door = mark('bakery_door');
  const { size } = door;
  const wide = 0.66 * size;
  const tall = 1.08 * size;
  const middle = { x: door.x + wide / 2, y: door.y - tall / 2 };
  let open = 0;
  let baker = 0;
  let nod = 0;
  let busy = false;

  const greet = async (): Promise<void> => {
    busy = true;
    sounds.play('tap', middle.x);
    sounds.play('tap', middle.x, { delay: 0.14 });
    await timeline.play(0.3, () => undefined, linear);
    sounds.play('click', middle.x, { pitch: 0.7 });
    await timeline.play(0.34, (t) => { open = t; }, easeInOut);
    sounds.note('G5', 0.6);
    sounds.note('C6', 0.6, 0.11);
    await timeline.play(0.42, (t) => { baker = t; }, easeOutBack);
    glitter.heart(middle.x + size * 0.12, middle.y - size * 0.3, size * 0.26);
    await timeline.play(1.5, (t) => { nod = Math.sin(t * Math.PI * 4) * 0.05; }, linear);
    nod = 0;
    await timeline.play(0.3, (t) => { baker = 1 - t; }, easeInOut);
    sounds.play('click', middle.x, { pitch: 0.6, delay: 0.24 });
    await timeline.play(0.34, (t) => { open = 1 - t; }, easeInOut);
    busy = false;
  };

  return {
    near: 3.2,
    touch: (px, py) => hit(px, py, middle, wide * 0.62, tall * 0.58, camera.reach),
    tap() {
      if (busy) sounds.play('tap', middle.x, { pitch: 1.2 });
      else void greet();
    },
    draw(ctx) {
      if (!camera.sees(middle.x, size)) return;
      const scale = size / PIXELS_PER_METRE;
      if (baker > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(door.x - 2, door.y - tall * 1.5, wide + 4, tall * 1.5 + 4);
        ctx.clip();
        sprites.draw(ctx, 'baker', middle.x + 1 + (1 - baker) * wide * 0.9, door.y - 1, { scale: scale * 0.9, turn: nod });
        ctx.restore();
      }
      // The door turns on its left side, so it becomes narrow.
      sprites.draw(ctx, 'door', door.x, door.y, { scale, stretchX: 1 - open * 0.82 });
      if (open > 0) {
        const light = size * 2.2;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp(open) * 0.34;
        ctx.drawImage(glowSprite('255, 176, 92'), middle.x - light / 2, middle.y - light * 0.3, light, light);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
    },
  };
}
