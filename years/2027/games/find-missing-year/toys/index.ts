import type { Disguise } from '../hiding/disguises';
import type { Lights } from '../effects/lights';
import { createSmoke } from '../effects/smoke';
import { mark } from '../village/places';
import { hit, type Thing, type World } from '../village/world';
import { createBakeryDoor } from './bakery-door';
import { createCat, createOwl } from './cat-and-owl';
import { createMailbox } from './mailbox';
import { createOrdinary } from './ordinary';
import { createSkater } from './skater';
import { createSnowman } from './snowman';
import { createTrinket } from './trinket';

const SCALE = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'];

/** The big tree between the houses: a tap runs up its lights like fingers over a harp. */
function createPartyTree(world: World, lights: Lights): Thing {
  const middle = mark('tree_middle');
  const star = mark('tree_star');
  return {
    near: 4.2,
    touch: (x, y) => hit(x, y, { x: star.x, y: middle.y }, middle.size * 0.85, middle.size * 1.3, 0) + 0.12,
    tap() {
      lights.flash(2.2);
      SCALE.forEach((note, index) => {
        world.sounds.note(note, 0.5, index * 0.07);
        world.timeline.after(index * 0.07, () => {
          const up = index / (SCALE.length - 1);
          world.glitter.burst(star.x + Math.sin(index * 2.3) * 46 * (1 - up), middle.y + 60 - up * 170, 4, 70);
        });
      });
    },
  };
}

/** A present that somebody forgot. Every tap lets a little more of the surprise out. */
function createGift(world: World): Thing {
  return createTrinket(world, {
    sprite: 'gift_teal', place: 'gifts', near: 6, middle: [0, -0.35], wide: 0.42, tall: 0.45, scale: 0.92,
    answer(x, y) {
      world.sounds.play('gift', x, { volume: 0.7 });
      world.glitter.burst(x, y - 20, 16, 130);
    },
  });
}

/** Everything in the village that is not a hidden number and still answers a tap. */
export function createToys(world: World, lights: Lights, ordinary: readonly Disguise[]): Thing[] {
  const chimneys = ['hut_chimney', 'mint_chimney', 'sky_chimney', 'mustard_chimney', 'cabin_chimney', 'chimney_top'] as const;
  return [
    ...chimneys.map((name) => createSmoke(world, name, 2.6)),
    ...ordinary.map((disguise) => createOrdinary(world, disguise)),
    createPartyTree(world, lights),
    createGift(world),
    createSnowman(world),
    createMailbox(world),
    createBakeryDoor(world),
    createCat(world),
    createOwl(world),
    createSkater(world),
  ];
}
