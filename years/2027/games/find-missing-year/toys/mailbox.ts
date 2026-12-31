import { easeOutBack, linear } from '@shared/animations/easing';
import { lerp } from '@shared/utilities/math';
import { PIXELS_PER_METRE } from '../village/pictures';
import { mark } from '../village/places';
import { hit, type Thing, type World } from '../village/world';

interface Letter {
  x: number;
  y: number;
  fromX: number;
  toX: number;
  toY: number;
  high: number;
  turn: number;
  /** 0 is in the box, 1 lies in the snow. */
  way: number;
  fade: number;
}

/** Too many New Year wishes for one mailbox: every tap makes it spit out letters. */
export function createMailbox(world: World): Thing {
  const { camera, glitter, sounds, sprites, timeline } = world;
  const { x, y, size } = mark('mailbox');
  const slot = y - size * 0.88;
  let letters: Letter[] = [];
  let shake = 0;
  let bulge = 0;

  const spit = async (index: number): Promise<void> => {
    const side = Math.random() < 0.5 ? -1 : 1;
    const letter: Letter = { x, y: slot, fromX: x, toX: x + side * size * (0.45 + Math.random() * 0.65), toY: y + size * (0.12 + Math.random() * 0.2), high: size * (0.5 + Math.random() * 0.4), turn: 0, way: 0, fade: 1 };
    await timeline.play(0.01, () => undefined, linear, index * 0.17);
    letters.push(letter);
    sounds.play('paper', x, { pitch: 1.1 + index * 0.12 });
    const spin = side * (4 + Math.random() * 3);
    await timeline.play(0.85, (t) => {
      letter.way = t;
      letter.x = lerp(letter.fromX, letter.toX, t);
      letter.y = lerp(slot, letter.toY, t * t) - Math.sin(t * Math.PI) * letter.high;
      letter.turn = spin * (1 - t) ** 2;
    }, linear);
    glitter.puff(letter.x, letter.y, size * 0.13, 3);
    await timeline.play(0.8, (t) => { letter.fade = 1 - t; }, linear, 2.4);
    letters = letters.filter((other) => other !== letter);
  };

  return {
    near: 6.2,
    touch: (px, py) => hit(px, py, { x, y: y - size * 0.7 }, size * 0.34, size * 0.7, camera.reach),
    tap() {
      sounds.play('boing', x, { pitch: 0.8, volume: 0.6 });
      void timeline.play(0.7, (t) => { shake = Math.sin(t * 26) * (1 - t) * 0.09; }, linear);
      void timeline.play(0.5, (t) => { bulge = (1 - t) * 0.16; }, easeOutBack);
      if (letters.length < 9) for (let i = 0; i < 3; i += 1) void spit(i);
    },
    draw(ctx) {
      if (!camera.sees(x, size * 1.6)) return;
      const scale = size / PIXELS_PER_METRE;
      sprites.draw(ctx, letters.length > 0 ? 'mailbox' : 'mailbox_full', x, y, { scale, turn: shake, stretchX: 1 + bulge, stretchY: 1 - bulge * 0.5 });
      for (const letter of letters) sprites.draw(ctx, 'letter', letter.x, letter.y, { scale: scale * lerp(0.45, 0.95, Math.min(1, letter.way * 3)), turn: letter.turn, alpha: letter.fade });
    },
  };
}
