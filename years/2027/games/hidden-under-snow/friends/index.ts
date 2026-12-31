import { easeInOut } from '@shared/animations/easing';
import { lerp } from '@shared/utilities/math';
import type { FriendName, Hidden } from '../search/things';
import type { World } from '../world/world';
import type { FriendAct } from './act';
import { fish } from './fish';
import { frog } from './frog';
import { hedgehog } from './hedgehog';
import { mole } from './mole';
import { mouse } from './mouse';

const acts: Record<FriendName, (thing: Hidden, world: World) => FriendAct> = { hedgehog, mouse, frog, mole, fish };

/** The sleepers that already woke up. They stay on the snow and answer every tap. */
export interface Friends {
  wake(thing: Hidden): void;
  /** Returns true when somebody was touched. */
  poke(x: number, y: number): boolean;
  /** The party at the end: everybody comes into the picture above `floor` and jumps, even those nobody found. */
  cheer(all: readonly Hidden[], floor: number): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

export function createFriends(world: World): Friends {
  const awake: { thing: Hidden; act: FriendAct; cooldown: number }[] = [];
  let time = 0;

  const self: Friends = {
    wake(thing) {
      const act = acts[thing.kind as FriendName](thing, world);
      awake.push({ thing, act, cooldown: 0.5 });
      awake.sort((a, b) => a.thing.y - b.thing.y);
      const { size } = world.layout;
      world.field.clear(thing.x, thing.y, thing.radius * 1.45);
      world.crumbs.burst(thing.x, thing.y, 34 * size, 18);
      act.wake();
    },
    poke(x, y) {
      const { size } = world.layout;
      const friend = awake.find(({ thing, act, cooldown }) => !act.gone && cooldown <= 0 && Math.hypot(x - thing.x - act.offsetX * size, (y - thing.y + 26 * size) * 0.85) < 52 * size);
      if (!friend) return false;
      friend.cooldown = 0.35;
      friend.act.poke();
      return true;
    },
    cheer(all, floor) {
      const { timeline, layout } = world;
      const jump = (delay: number): void => awake.forEach(({ act }, i) => timeline.after(delay + i * 0.12, () => act.gone || (act.cheer ?? act.poke)()));
      const sleepers = all.filter((thing) => !thing.needed);
      for (const thing of sleepers) {
        const from = thing.y;
        const to = Math.min(from, floor - 26 * layout.size);
        void timeline.play(0.9, (t) => { thing.y = lerp(from, to, t); }, easeInOut);
      }
      jump(0);
      sleepers.filter((thing) => !thing.found).forEach((thing, i) => timeline.after(0.95 + i * 0.32, () => {
        thing.found = true;
        self.wake(thing);
      }));
      timeline.after(2.9, () => jump(0));
    },
    update(dt) {
      time += dt;
      for (const friend of awake) {
        friend.cooldown -= dt;
        friend.act.update(dt);
      }
    },
    draw(ctx) {
      const { size } = world.layout;
      for (const { thing, act } of awake) {
        if (act.gone) continue;
        // Everybody breathes, each at his own pace.
        const breath = Math.sin(time * 2.4 + thing.slot * 1.7) * 0.018;
        ctx.save();
        ctx.translate(thing.x, thing.y);
        ctx.scale(size * (1 - breath), size * (1 + breath));
        act.draw(ctx);
        ctx.restore();
      }
    },
  };
  return self;
}
