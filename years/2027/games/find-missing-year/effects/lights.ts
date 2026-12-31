import { glowSprite } from '@shared/animations/sprites';
import { bulbColours, bulbs } from '../village/places';
import type { Thing, World } from '../village/world';

export interface Lights extends Thing {
  /** Let every string of lights flicker happily for some seconds. */
  flash(seconds: number): void;
  /** 0 is a normal evening, 1 is midnight: everything is bright. */
  shine: number;
}

/** The party lights were painted with the village. This adds their glow, so that they blink. */
export function createLights(world: World): Lights {
  const sprites = bulbColours.map((colour) => glowSprite(colour));
  const lamps = bulbs.map((bulb, index) => ({ ...bulb, phase: (index % 4) * 1.57, sprite: sprites[bulb.colour] ?? glowSprite('255, 210, 122') }));
  const pace = world.calm ? 0.6 : 1.5;
  let party = 0;

  const lights: Lights = {
    near: 2.9,
    shine: 0,
    flash(seconds) {
      party = Math.max(party, seconds);
    },
    update(dt) {
      party = Math.max(0, party - dt);
    },
    draw(ctx, time) {
      const { camera, calm } = world;
      const wild = !calm && (party > 0 || lights.shine > 0);
      const speed = wild ? 9 : pace;
      const base = wild ? 0.6 : 0.42;
      ctx.globalCompositeOperation = 'lighter';
      for (const lamp of lamps) {
        if (!camera.sees(lamp.x, 14)) continue;
        const wave = Math.sin(time * speed + lamp.phase + (wild ? lamp.x * 0.03 : 0));
        const strength = base + 0.4 * wave;
        if (strength <= 0.04) continue;
        const size = 15 + strength * 13 + lights.shine * 6;
        ctx.globalAlpha = Math.min(1, strength);
        ctx.drawImage(lamp.sprite, lamp.x - size / 2, lamp.y - size / 2, size, size);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    },
  };
  return lights;
}
