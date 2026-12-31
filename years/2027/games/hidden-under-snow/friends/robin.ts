import { easeInOut } from '@shared/animations/easing';
import { clamp, lerp } from '@shared/utilities/math';
import { SPRITE } from '../world/pictures';
import { createSprings } from '../world/springs';
import { drawShadow } from '../search/things';
import type { Place, World } from '../world/world';

/** The robin sits on a hand of the snowman and helps when the player is lost. */
export interface Robin {
  /** Land next to a hidden thing, peck at the snow and look at the player. */
  help(place: Place): void;
  /** The sneeze throws him out of the picture. He comes back later. */
  blowAway(): void;
  touches(x: number, y: number): boolean;
  poke(): void;
  readonly helping: boolean;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

export function createRobin(world: World): Robin {
  const { sprites, timeline, sounds, crumbs, snowman } = world;
  const pose = createSprings({ hop: 0, turn: 0, squash: 0 }, 260, 0.4);
  let at = { x: 0, y: 0 };
  let mode: 'perch' | 'fly' | 'ground' | 'away' = 'perch';
  let toRight = false;
  let flap = 0;
  /** Every new plan gets a new number, so an older plan knows that it is over. */
  let plan = 0;
  let helping = false;
  let nextFidget = 2;
  let tumble = 0;

  const size = (): number => world.layout.snowman.size;
  const perch = (): Place => {
    const hand = snowman.spot(world.layout.wide ? 'right hand' : 'left hand');
    return { x: hand.x, y: hand.y + (snowman.wears('mittens') ? -13 : -3) * size() };
  };

  const fly = async (target: () => Place, seconds: number): Promise<boolean> => {
    const mine = plan;
    const from = { ...at };
    mode = 'fly';
    toRight = target().x > from.x;
    await timeline.play(seconds, (t) => {
      if (mine !== plan) return;
      const to = target();
      at.x = lerp(from.x, to.x, t);
      at.y = lerp(from.y, to.y, t) - Math.sin(t * Math.PI) * 58 * size();
    }, easeInOut);
    return mine === plan;
  };

  const comeBack = async (seconds = 1.1): Promise<void> => {
    helping = false;
    if (await fly(perch, seconds)) {
      mode = 'perch';
      pose.kick('squash', 4);
    }
  };

  const peck = async (place: Place): Promise<void> => {
    const mine = plan;
    for (let i = 0; i < 4 && mine === plan; i += 1) {
      pose.to({ turn: 0.85 });
      await timeline.play(0.13, () => undefined);
      if (mine !== plan) return;
      const { size: thing } = world.layout;
      const x = place.x + (i % 2 ? 9 : -7) * thing;
      const y = place.y - 6 * thing + i * 4 * thing;
      world.field.clear(x, y, 13 * thing, 0.75);
      crumbs.burst(x, y, 13 * thing, 6);
      sounds.play('tap', { volume: 0.7, pitch: 1.5 + i * 0.1 });
      pose.to({ turn: -0.12 });
      await timeline.play(0.24, () => undefined);
    }
  };

  return {
    get helping() {
      return helping;
    },
    help(place) {
      if (mode !== 'perch') return;
      plan += 1;
      helping = true;
      const mine = plan;
      const side = place.x > world.layout.width * 0.3 ? -1 : 1;
      const beside = { x: place.x + side * 40 * size(), y: place.y + 8 * size() };
      void (async () => {
        if (!(await fly(() => beside, 0.95))) return;
        mode = 'ground';
        toRight = side < 0;
        pose.kick('squash', 4);
        await peck(place);
        if (mine !== plan) return;
        // One look at the player: here!
        sounds.note('E6', { instrument: 'whistle', strength: 0.5, seconds: 0.12 });
        sounds.note('A6', { instrument: 'whistle', strength: 0.5, seconds: 0.2, delay: 0.14 });
        pose.to({ turn: 0 });
        pose.kick('hop', 190);
        await timeline.play(1.5, () => undefined);
        if (mine === plan) await comeBack();
      })();
    },
    blowAway() {
      plan += 1;
      helping = false;
      const mine = plan;
      const from = { ...at };
      mode = 'away';
      sounds.play('yip', { volume: 0.45, pitch: 1.7 });
      const { width, height } = world.layout;
      void timeline.play(0.8, (t) => {
        at.x = from.x + (width * 0.75) * t;
        at.y = from.y + height * (0.34 * t * t - 0.18 * t);
        tumble = t * 13;
      }, (t) => t).then(() => {
        tumble = 0;
        timeline.after(2.2, () => {
          if (mine !== plan) return;
          at = { x: width + 40, y: height * 0.2 };
          void comeBack(1.5);
        });
      });
    },
    touches: (x, y) => mode !== 'away' && Math.hypot(x - at.x, y - at.y + 20 * size()) < 27 * size(),
    poke() {
      pose.kick('hop', 230);
      pose.kick('squash', 4);
      sounds.note(Math.random() < 0.5 ? 'G6' : 'E6', { instrument: 'whistle', strength: 0.5, seconds: 0.12 });
      sounds.note('C7', { instrument: 'whistle', strength: 0.45, seconds: 0.16, delay: 0.12 });
    },
    update(dt) {
      pose.update(dt);
      flap += dt;
      if (mode === 'perch') {
        at = perch();
        nextFidget -= dt;
        if (nextFidget <= 0) {
          nextFidget = 1.4 + Math.random() * 3.4;
          if (Math.random() < 0.5) toRight = !toRight;
          pose.kick('hop', 110);
          pose.kick('turn', (Math.random() - 0.5) * 6);
        }
      }
      if (mode !== 'ground') pose.goal.turn = 0;
    },
    draw(ctx) {
      if (mode === 'away' && tumble === 0) return;
      const scale = SPRITE * 0.80 * size();
      const flying = mode === 'fly' || mode === 'away';
      if (mode === 'ground') drawShadow(ctx, at.x, at.y + 2, 15 * size(), 0.3);
      const name = flying ? (Math.floor(flap * 15) % 2 ? 'robin_up' : 'robin_down') : 'robin';
      const { hop, turn, squash } = pose.now;
      sprites.draw(ctx, name, at.x, at.y - Math.max(0, hop) * size(), {
        scale, flip: toRight, turn: (toRight ? 1 : -1) * turn + tumble,
        stretchX: 1 + clamp(squash, -0.4, 0.4) * 0.4, stretchY: 1 - clamp(squash, -0.4, 0.4) * 0.5,
      });
    },
  };
}
