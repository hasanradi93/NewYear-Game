import type { GameContext } from '@shared/game-engine/contract';
import { createThreeStage, type ThreeStage } from '@shared/game-engine/three-stage';
import type { Object3D } from 'three';
import { createBoard } from '../garden/board';
import { createEye, type Eye } from './camera';
import { createCase, type Case } from './case';
import { createDust, type Dust } from '../magic/dust';
import { createFirefly, type Firefly } from '../magic/firefly';
import { createFox, type Fox, type FoxEvents } from '../fox/fox';
import type { Garden } from '../garden/garden';
import { createGift, type Gift } from '../magic/gift';
import type { Parts } from '../drawing/models';
import type { Player } from '../story/player';
import { createPools } from '../drawing/pools';
import { createSnow } from '../magic/snow';
import { GOLD, PALE, createSprites, type Sprites } from '../drawing/sprites';
import { createWorld, type World } from '../drawing/world';

/** How many flakes and specks a phone can show without effort. */
const PLENTY = { high: { flakes: 230, specks: 220 }, medium: { flakes: 150, specks: 150 }, low: { flakes: 60, specks: 80 } } as const;

/** Everything one can see: the box on its velvet, the garden, the fox and the gift. */
export interface Diorama {
  readonly stage: ThreeStage;
  readonly eye: Eye;
  readonly world: World;
  readonly case: Case;
  readonly fox: Fox;
  readonly gift: Gift;
  readonly firefly: Firefly;
  readonly dust: Dust;
  readonly sprites: Sprites;
  /** How much it snows, 0 to 1. */
  snowing: number;
  /** Prepare every shader and shape once, unseen, so nothing stutters when the box opens. */
  warmUp(): Promise<void>;
  draw(dt: number, time: number, garden: Garden, player: Player): void;
  destroy(): void;
}

export function createDiorama(context: GameContext, parts: Parts, events: FoxEvents): Diorama {
  const { host, quality, random, reducedMotion } = context;
  const stage = createThreeStage(host, quality);
  const { flakes, specks } = PLENTY[quality];
  const pools = createPools();
  const world = createWorld(pools.texture);
  const board = createBoard(world, parts);
  const box = createCase(world, parts, random);
  const fox = createFox(world, parts, random, events);
  const gift = createGift(world, parts);
  const firefly = createFirefly(world, parts);
  const dust = createDust(specks);
  const sprites = createSprites(460);
  const snow = createSnow(world, box.inside, flakes);
  const eye = createEye(stage, reducedMotion);
  fox.visible = gift.visible = false; // they still sleep in the closed box
  stage.scene.add(box.root, board.root, fox.root, gift.root, firefly.root, snow.points, sprites.mesh);
  stage.onResize(({ height }) => {
    // The size of a flake in pixels, measured like the camera measures the garden.
    snow.pixels.value = (height * stage.renderer.getPixelRatio()) / (2 * Math.tan((stage.camera.fov * Math.PI) / 360));
  });

  const { uTime, uLamp } = world.uniforms;

  const self: Diorama = {
    stage, eye, world, fox, gift, firefly, dust, sprites,
    case: box,
    snowing: 0,
    async warmUp() {
      const { renderer, scene, camera } = stage;
      const hidden: Object3D[] = [];
      scene.traverse((node) => {
        if (!node.visible) hidden.push(node);
        node.visible = true;
      });
      // Only some browsers can compile beside the page. The others would complain about the question.
      if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera);
      else renderer.compile(scene, camera);
      renderer.render(scene, camera);
      for (const node of hidden) node.visible = false;
    },
    draw(dt, time, garden, player) {
      uTime.value = time;
      sprites.begin();
      pools.begin();
      garden.shine(time, pools, sprites);
      player.frame(time);
      box.update(dt, time, sprites);
      eye.update(dt, time);
      fox.mood.player.copy(stage.camera.position);
      fox.update(dt, time);
      const flame = fox.visible ? 0.92 + 0.08 * Math.sin(time * 9.1) * Math.sin(time * 5.3) : 0;
      uLamp.value.set(fox.lamp.x, fox.lamp.y, fox.lamp.z, flame * 1.15);
      sprites.at('glow', fox.lamp, 1.1, GOLD, flame * 0.42);
      sprites.at('glow', fox.lamp, 0.34, PALE, flame * 0.4);
      gift.update(dt, time, sprites);
      if (gift.visible) pools.add(gift.place.x, gift.place.z, 1.1, 0.2);
      firefly.update(dt, time, sprites);
      dust.update(dt, sprites);
      board.draw(garden.tiles, garden.light.tiles, garden.layout);
      snow.amount.value = self.snowing;
      pools.end();
      sprites.end();
      stage.render(dt);
    },
    destroy() {
      world.destroy();
      pools.texture.dispose();
      sprites.atlas.dispose();
      stage.destroy();
    },
  };
  return self;
}
