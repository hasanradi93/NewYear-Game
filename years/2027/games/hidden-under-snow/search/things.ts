import { easeInOut, easeOut } from '@shared/animations/easing';
import { clamp, lerp } from '@shared/utilities/math';
import type { RandomSource } from '@shared/utilities/random';
import type { Layout } from '../world/layout';
import { SPRITE, type Sprite, type Sprites } from '../world/pictures';
import type { Belonging } from '../snowman/snowman';
import type { Mound } from '../snow/snowfield';
import type { Place, World } from '../world/world';

/** Friends who sleep under the snow. They are only there to make people laugh. */
export type FriendName = 'hedgehog' | 'mouse' | 'frog' | 'mole' | 'fish';

/** Something under the snow. */
export interface Hidden {
  readonly kind: Belonging | FriendName;
  /** Belongs to the snowman and is needed to wake him. */
  readonly needed: boolean;
  /** Place as part of the play area, so it survives turning the phone. */
  readonly slot: number;
  readonly shiftX: number;
  readonly shiftY: number;
  readonly turn: number;
  x: number;
  y: number;
  /** Size of the round place that must be free of snow. */
  radius: number;
  found: boolean;
  /** Part that is free of snow, 0 to 1. */
  seen: number;
  /** 1 while the hand is near: a thing that is almost free wriggles. */
  excited: number;
}

/** Picture of each thing on the ground, its size, and the spot that shows a little colour through the snow. */
const LOOKS: Record<Hidden['kind'], { sprite: Sprite; scale: number; peekX: number; peekY: number }> = {
  nose: { sprite: 'carrot', scale: 1.12, peekX: -14, peekY: -4 },
  hat: { sprite: 'tophat', scale: 0.86, peekX: -8, peekY: -2 },
  scarf: { sprite: 'scarf', scale: 0.86, peekX: 22, peekY: -8 },
  mittens: { sprite: 'mittens', scale: 0.95, peekX: 14, peekY: -4 },
  buttons: { sprite: 'buttons', scale: 1.12, peekX: 6, peekY: 2 },
  hedgehog: { sprite: 'hog_sleep', scale: 1.05, peekX: 16, peekY: -46 },
  mouse: { sprite: 'cup', scale: 0.98, peekX: 6, peekY: -30 },
  frog: { sprite: 'frog', scale: 0.92, peekX: 2, peekY: -40 },
  mole: { sprite: 'molehill', scale: 1.05, peekX: 0, peekY: 0 },
  fish: { sprite: 'pond', scale: 0.98, peekX: -6, peekY: 2 },
};
/** Size of the little window in the snow above each hidden thing. */
const PEEK = 25;

const NEEDED: readonly Belonging[] = ['nose', 'hat', 'scarf', 'mittens', 'buttons'];
const FRIENDS: readonly FriendName[] = ['hedgehog', 'mouse', 'frog', 'mole', 'fish'];

/** Nine places, three by three on tall screens, five above four on wide ones. */
export function slotPlace(slot: number, wide: boolean): { x: number; y: number } {
  if (!wide) return { x: ((slot % 3) + 0.5) / 3, y: (Math.floor(slot / 3) + 0.5) / 3 };
  return slot < 5 ? { x: (slot + 0.5) / 5, y: 0.25 } : { x: (slot - 5 + 1) / 5, y: 0.77 };
}

/** Choose who and what hides where. Needed things never share a corner, so the search leads over the whole field. */
export function hideThings(random: RandomSource): Hidden[] {
  const corners = random.shuffle([0, 2, 4, 6, 8]);
  const edges = random.shuffle([1, 3, 5, 7]);
  const make = (kind: Hidden['kind'], needed: boolean, slot: number): Hidden => ({
    kind, needed, slot, found: false, x: 0, y: 0, radius: 0, seen: 0, excited: 0,
    shiftX: random.range(-0.13, 0.13),
    shiftY: random.range(-0.10, 0.10),
    turn: needed ? random.range(-0.28, 0.28) : 0,
  });
  const swap = random.chance(0.5);
  const needed = random.shuffle(NEEDED).map((kind, i) => make(kind, true, corners[i]!));
  const friends = random.shuffle(FRIENDS).slice(0, 4).map((kind, i) => make(kind, false, edges[i]!));
  // Sometimes one needed thing trades its place with a friend, so nobody learns the pattern.
  if (swap) {
    const [a, b] = [needed[0]!, friends[0]!];
    needed[0] = { ...a, slot: b.slot };
    friends[0] = { ...b, slot: a.slot };
  }
  return [...needed, ...friends];
}

/** Put everything in its place for this screen and return the soft hills that betray the hiding places. */
export function placeThings(things: readonly Hidden[], layout: Layout): Mound[] {
  const { play, size, wide } = layout;
  const mounds: Mound[] = [];
  for (const thing of things) {
    const at = slotPlace(thing.slot, wide);
    const cols = wide ? 5 : 3;
    const rows = wide ? 2 : 3;
    thing.x = play.left + (at.x + thing.shiftX / cols) * play.width;
    thing.y = play.top + (at.y + thing.shiftY / rows) * play.height + 8 * size;
    thing.radius = 38 * size;
    const { peekX, peekY } = LOOKS[thing.kind];
    mounds.push({ x: thing.x, y: thing.y, radius: 62 * size, height: 0.42 });
    if (!thing.found) mounds.push({ x: thing.x + peekX * size, y: thing.y + peekY * size, radius: PEEK * size, height: -1 });
  }
  return mounds;
}

/** Soft shadow on the ground, longer to the right because the sun is low on the left. */
export function drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, strength = 0.34): void {
  ctx.save();
  ctx.fillStyle = `rgba(38, 48, 110, ${strength * 0.5})`;
  for (const grow of [1, 0.78]) {
    ctx.beginPath();
    ctx.ellipse(x + size * 0.22, y, size * 1.05 * grow, size * 0.42 * grow, 0.05, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHidden(ctx: CanvasRenderingContext2D, sprites: Sprites, thing: Hidden, size: number, time: number): void {
  const { sprite, scale } = LOOKS[thing.kind];
  if (thing.kind !== 'fish') drawShadow(ctx, thing.x, thing.y + 6 * size, 40 * size);
  sprites.draw(ctx, sprite, thing.x, thing.y, { scale: SPRITE * scale * size, turn: thing.turn + Math.sin(time * 27) * 0.09 * thing.excited * clamp(thing.seen * 2.5) });
}

export interface Flight {
  draw(ctx: CanvasRenderingContext2D): void;
  readonly done: Promise<void>;
}

/** The thing hops out of the snow, turns around with a sparkle and flies to its owner. */
export function flyHome(thing: Hidden, world: World, target: () => Place): Flight {
  const { sprites, timeline, crumbs } = world;
  const { sprite, scale } = LOOKS[thing.kind];
  let hop = 0;
  let travel = 0;
  let stars = 0;

  const run = async (): Promise<void> => {
    await timeline.play(0.62, (t) => { hop = t; }, (t) => t);
    await timeline.play(0.62, (t) => { travel = t; }, easeInOut);
  };

  return {
    done: run(),
    draw(ctx) {
      const { size, snowman } = world.layout;
      const up = Math.sin(Math.min(1, hop * 1.25) * Math.PI * 0.62) * 74 * size;
      const end = target();
      const x = lerp(thing.x, end.x, travel);
      const y = lerp(thing.y - up, end.y, travel) - Math.sin(travel * Math.PI) * 46 * size;
      const spin = easeOut(hop) * Math.PI * 4;
      const large = lerp(0.6 + easeOut(Math.min(1, hop * 2)) * 0.72, 0.62 * (snowman.size / size), travel);
      // A trail of little stars, evenly spaced however fast the phone draws.
      for (const progress = (hop + travel) * 17; stars < progress && travel < 0.97; stars += 1) crumbs.star(x, y, 24 * size);
      if (travel === 0) drawShadow(ctx, thing.x, thing.y, 34 * size * (1 - hop * 0.3), 0.26);
      sprites.draw(ctx, sprite, x, y, { scale: SPRITE * scale * size * large, stretchX: Math.cos(spin), turn: thing.turn + travel * 0.6 });
    },
  };
}
