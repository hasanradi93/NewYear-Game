import { trackKeyboard } from '@shared/game-engine/keyboard';
import { trackPointer } from '@shared/game-engine/pointer';
import { easeInOut } from '@shared/animations/easing';
import { clamp, damp, lerp } from '@shared/utilities/math';
import { SPRITE } from '../world/pictures';
import type { Place, World } from '../world/world';

export interface BrushTarget {
  /** False while nobody may play: behind the ticket, in a pause, during the ending. */
  active(): boolean;
  /** The finger came down. Returns true when somebody under it gave an answer. */
  press(x: number, y: number): boolean;
  /** Snow was moved here. */
  stroke(x: number, y: number): void;
}

export interface Brush {
  /** The last place of finger, mouse or key-driven brush. */
  readonly at: Readonly<Place>;
  /** Where the hand is, or null when it does not touch the snow. */
  readonly hand: Place | null;
  /** Wipe a small zigzag, so everybody understands without reading. The find itself is left to the player. */
  show(place: Place): void;
  update(dt: number): void;
  /** The brush itself, for players with a mouse or keys. */
  draw(ctx: CanvasRenderingContext2D): void;
  destroy(): void;
}

/** Turns finger, mouse and arrow keys into strokes through the snow, with flying crumbs and a matching sound. */
export function createBrush(host: HTMLElement, world: World, target: BrushTarget): Brush {
  const { crumbs, sounds, sprites, timeline } = world;
  const mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const at: Place = { x: -200, y: -200 };
  const from: Place = { x: 0, y: 0 };
  const speed: Place = { x: 0, y: 0 };
  let pressed = false;
  let pace = 0;
  let snow = 0;
  let loose = 0;
  let travelled = 0;
  let visible = false;
  let lift = 1;
  /** Arrow keys were used last. */
  let keys = false;
  let showing = false;

  const pan = (x: number): number => (x / world.layout.width) * 1.6 - 0.8;
  const put = (place: Place, x: number, y: number): void => {
    place.x = x;
    place.y = y;
  };

  const press = (x: number, y: number): void => {
    pressed = true;
    put(from, x, y);
    if (target.press(x, y)) return;
    const { brush, size } = world.layout;
    const moved = world.field.wipe(x, y, x, y, brush * 0.86);
    if (moved > 0.05) {
      crumbs.burst(x, y, brush * 0.62, 7);
      sounds.poke(pan(x));
    } else {
      crumbs.star(x, y, 22 * size);
      sounds.play('tap', { volume: 0.3, pan: pan(x) });
    }
    target.stroke(x, y);
  };

  /** Snow flies to where the hand goes, and a little to both sides. */
  const scatter = (x: number, y: number, dx: number, dy: number, moved: number): void => {
    const { size, brush } = world.layout;
    const length = Math.hypot(dx, dy) || 1;
    const ax = dx / length;
    const ay = dy / length;
    const push = clamp(pace / (900 * size), 0.15, 1.1) * 330 * size;
    // A very fast hand spreads its crumbs over a longer way, so there are never too many at once.
    loose += (length / (10 * size + pace * 0.011)) * clamp(moved * 1.6);
    for (; loose >= 1; loose -= 1) {
      const side = Math.random() * 2 - 1;
      const px = x + (ax * 0.55 - ay * side * 0.8) * brush;
      const py = y + (ay * 0.55 + ax * side * 0.8) * brush;
      const ahead = push * (0.5 + Math.random() * 0.8);
      const vx = ax * ahead - ay * side * push * 0.65;
      const vy = ay * ahead + ax * side * push * 0.65;
      crumbs.crumb(px, py, vx, vy, (70 + Math.random() * 190) * size, (4 + Math.random() ** 2 * 11) * size);
      if (Math.random() < 0.55) crumbs.powder(px, py, vx * 0.45, vy * 0.45 - 16 * size, (24 + Math.random() * 30) * size);
    }
  };

  const drag = (x: number, y: number): void => {
    const dx = x - from.x;
    const dy = y - from.y;
    const { brush } = world.layout;
    // Very small steps wait for each other, so a slow hand does not dig deeper than a fast one.
    if (Math.hypot(dx, dy) < brush * 0.2) return;
    const moved = world.field.wipe(from.x, from.y, x, y, brush);
    snow = Math.max(snow, clamp(moved * 1.5));
    travelled += Math.hypot(dx, dy);
    scatter(x, y, dx, dy, moved);
    put(from, x, y);
    if (!showing) target.stroke(x, y);
  };

  const stopPointer = trackPointer(host, {
    down({ x, y }) {
      if (!target.active()) return;
      keys = false;
      showing = false;
      visible = mouse;
      put(at, x, y);
      press(x, y);
    },
    move({ x, y }, isDown) {
      if (showing || !target.active()) return;
      visible = mouse;
      keys = false;
      put(at, x, y);
      if (isDown && pressed) drag(x, y);
    },
    up: () => { pressed = false; },
  });
  const keyboard = trackKeyboard((key) => {
    if (!target.active()) return;
    if (!visible || at.x < 0) {
      const { play } = world.layout;
      put(at, play.left + play.width / 2, play.top + play.height / 2);
    }
    visible = true;
    keys = true;
    showing = false;
    if (key !== 'action') return;
    press(at.x, at.y);
    pressed = false;
  });
  if (mouse) host.style.cursor = 'none';

  const moveByKeys = (dt: number): void => {
    const { width, height, size, field } = world.layout;
    const goalX = Number(keyboard.held('right')) - Number(keyboard.held('left'));
    const goalY = Number(keyboard.held('down')) - Number(keyboard.held('up'));
    speed.x = damp(speed.x, goalX * 520 * size, 9, dt);
    speed.y = damp(speed.y, goalY * 520 * size, 9, dt);
    const moving = goalX !== 0 || goalY !== 0;
    if (moving && !pressed) put(from, at.x, at.y);
    pressed = moving;
    put(at, clamp(at.x + speed.x * dt, 0, width), clamp(at.y + speed.y * dt, field.top + 20, height));
    if (moving) drag(at.x, at.y);
  };

  return {
    at,
    get hand() {
      return pressed ? at : null;
    },
    show(place) {
      if (showing || pressed) return;
      showing = true;
      visible = true;
      const { size } = world.layout;
      void timeline.play(1.5, (t) => {
        if (!showing) return;
        const down = t > 0.24 && t < 0.86;
        const swing = Math.sin(clamp((t - 0.24) / 0.62) * Math.PI * 4);
        put(at, place.x + swing * 32 * size, lerp(place.y - 30 * size, place.y - 6 * size, clamp((t - 0.24) / 0.62)));
        if (down && !pressed) put(from, at.x, at.y);
        pressed = down;
        if (down) drag(at.x, at.y);
      }, (t) => t).then(() => {
        if (!showing) return;
        showing = false;
        pressed = false;
        visible = mouse;
      });
    },
    update(dt) {
      if (keys && target.active()) moveByKeys(dt);
      pace = damp(pace, dt > 0 ? travelled / dt : 0, 14, dt);
      travelled = 0;
      snow = damp(snow, 0, 7, dt);
      lift = damp(lift, pressed ? 0 : 1, 16, dt);
      sounds.brush(pressed ? pace / (1000 * world.layout.size) : 0, snow);
    },
    draw(ctx) {
      if (!visible || !target.active()) return;
      const { size } = world.layout;
      const wiggle = pressed ? Math.sin(at.x * 0.05 + at.y * 0.05) * 0.07 : 0;
      ctx.fillStyle = 'rgba(70, 88, 160, 0.28)';
      ctx.beginPath();
      ctx.ellipse(at.x + (6 + lift * 12) * size, at.y + (5 + lift * 5) * size, 34 * size, 11 * size, 0.1, 0, 7);
      ctx.fill();
      sprites.draw(ctx, 'brush', at.x, at.y - lift * 13 * size, { scale: SPRITE * 1.1 * size, turn: wiggle - easeInOut(lift) * 0.08 });
    },
    destroy() {
      stopPointer();
      keyboard.destroy();
      host.style.cursor = '';
    },
  };
}
