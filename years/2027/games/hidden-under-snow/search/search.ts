import type { GameHud } from '@shared/game-engine/contract';
import { glowSprite } from '@shared/animations/sprites';
import { clamp } from '@shared/utilities/math';
import type { Friends } from '../friends';
import type { Mood } from '../snowman/mood';
import type { Robin } from '../friends/robin';
import type { Belonging } from '../snowman/snowman';
import { drawHidden, flyHome, type Flight, type Hidden } from './things';
import type { World } from '../world/world';

/** The search under the snow: what was found, what happens then, and help for players who are stuck. */
export interface Search {
  /** Things that reached the snowman. */
  readonly home: number;
  /** The next thing the snowman needs, or null when everything was found. */
  readonly next: Hidden | null;
  /** Snow moved here, so look what became visible. */
  look(x: number, y: number): void;
  update(dt: number): void;
  /** Things that still lie on the ground. */
  drawBelow(ctx: CanvasRenderingContext2D): void;
  /** Things in the air, and the glow that helps. */
  drawAbove(ctx: CanvasRenderingContext2D): void;
}

/** This much of a thing must be free of snow. */
const ENOUGH = 0.55;
/** Seconds without success before the robin helps, and before the snow begins to glow. */
const HELP = 11;
const GLOW = 20;

export function createSearch(world: World, things: readonly Hidden[], friends: Friends, robin: Robin, mood: Mood, hud: GameHud): Search {
  const { sounds, crumbs, snowman, sprites } = world;
  const needed = things.filter((thing) => thing.needed);
  const flights = new Set<Flight>();
  const glow = glowSprite('255, 160, 44');
  let found = 0;
  let home = 0;
  let quiet = 0;
  let time = 0;
  let hinted = false;
  let nextStar = 0;

  const next = (): Hidden | null => needed.find((thing) => !thing.found) ?? null;

  const bringHome = async (thing: Hidden): Promise<void> => {
    const { size, width } = world.layout;
    const belonging = thing.kind as Belonging;
    world.field.clear(thing.x, thing.y, thing.radius * 1.5);
    crumbs.burst(thing.x, thing.y, 40 * size, 22);
    sounds.found(found, (thing.x / width) * 1.4 - 0.7);
    found += 1;
    if (found === 1) hud.hint(null);
    const flight = flyHome(thing, world, () => snowman.spot(belonging));
    flights.add(flight);
    await flight.done;
    flights.delete(flight);
    snowman.wear(belonging);
    sounds.land();
    snowman.pose.kick('squash', 3);
    const place = snowman.spot(belonging);
    for (let i = 0; i < 9; i += 1) crumbs.star(place.x, place.y, 30 * world.layout.snowman.size);
    home += 1;
    hud.setProgress(home, needed.length);
    mood.receive(belonging);
  };

  const check = (thing: Hidden): void => {
    thing.seen = world.field.cleared(thing.x, thing.y, thing.radius);
    if (thing.seen < ENOUGH) return;
    thing.found = true;
    quiet = 0;
    if (thing.needed) void bringHome(thing);
    else friends.wake(thing);
  };

  return {
    get home() {
      return home;
    },
    get next() {
      return next();
    },
    look(x, y) {
      const reach = world.layout.brush * 1.2;
      for (const thing of things) {
        if (thing.found || Math.hypot(x - thing.x, y - thing.y) > thing.radius + reach) continue;
        thing.excited = 1;
        check(thing);
      }
    },
    update(dt) {
      time += dt;
      for (const thing of things) thing.excited = Math.max(0, thing.excited - dt * 2.4);
      const goal = next();
      if (!goal || mood.busy) return;
      quiet += dt;
      if (quiet > HELP && quiet < GLOW && !robin.helping) {
        robin.help(goal);
        quiet = Math.max(quiet, HELP + 3);
      }
      if (quiet > GLOW && !hinted) {
        hinted = true;
        hud.hint('Something glows under the snow', 5);
      }
      nextStar -= dt;
      if (quiet > GLOW && nextStar <= 0) {
        nextStar = 0.16;
        crumbs.star(goal.x, goal.y, 44 * world.layout.size);
      }
      // Pecking opens the snow a little, so look again.
      if (robin.helping) check(goal);
    },
    drawBelow(ctx) {
      for (const thing of things) if (!thing.found) drawHidden(ctx, sprites, thing, world.layout.size, time);
    },
    drawAbove(ctx) {
      const goal = next();
      const strength = clamp((quiet - GLOW) / 1.5) * (0.8 + Math.sin(time * 4.2) * 0.2);
      if (goal && strength > 0) {
        const size = (190 + Math.sin(time * 4.2) * 16) * world.layout.size;
        ctx.globalAlpha = strength;
        ctx.drawImage(glow, goal.x - size / 2, goal.y - size / 2, size, size);
        ctx.globalAlpha = 1;
      }
      for (const flight of flights) flight.draw(ctx);
    },
  };
}
