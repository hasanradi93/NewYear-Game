import type { GameKey } from '@shared/game-engine/keyboard';
import type { Diorama } from '../box/diorama';
import type { Garden } from '../garden/garden';
import { canTurn, isPath, neighbour, nextUseful, turnsLeft, type Cell, type DecorKind, type Side } from '../puzzle/puzzle';
import { AMBER, GOLD, PALE } from '../drawing/sprites';
import type { Sounds } from './sounds';

const DIRECTION: Record<Exclude<GameKey, 'action'>, Side> = { up: 0, right: 1, down: 2, left: 3 };

export interface PlayerEvents {
  /** A tile was turned. `useful` is false when it was right before. */
  onTurn(useful: boolean): void;
  onFox(): void;
  onGift(): void;
}

/** What the player can do: touch things, or move a golden frame with the arrow keys. */
export interface Player {
  /** From now on taps go to this garden. Null while the fox walks. */
  play(garden: Garden | null): void;
  press(x: number, y: number): void;
  hover(x: number, y: number): void;
  key(key: GameKey): void;
  /** Draw the golden frame of the keyboard. */
  frame(time: number): void;
}

export function createPlayer(set: Diorama, sounds: Sounds, events: PlayerEvents): Player {
  let garden: Garden | null = null;
  let framed: Cell | null = null;
  let hovered: Cell | null = null;

  const find = (x: number, y: number): Cell | null => {
    const place = set.eye.toGarden(x, y);
    const spot = garden?.layout.cellAt(place.x, place.z);
    return spot ? garden!.puzzle.cells[spot.row * garden!.puzzle.columns + spot.column]! : null;
  };

  /** Everything answers a touch, also the things that cannot turn. */
  const touch = (here: Garden, cell: Cell): void => {
    const tile = here.tile(cell);
    const [x, z] = [here.x(cell.index), here.z(cell.index)];
    if (canTurn(cell)) {
      const useful = turnsLeft(cell) > 0;
      cell.turn += 1;
      tile.hop(2.5);
      here.light.refresh();
      sounds.turn(x / 3);
      events.onTurn(useful);
      return;
    }
    tile.hop(1.3);
    if (cell.index === here.puzzle.start) events.onFox();
    else if (cell.index === here.puzzle.goal) events.onGift();
    else if (!isPath(cell.kind)) {
      sounds.friend(cell.kind as DecorKind, x / 3);
      set.dust.puff(x, 0.3, z, 6, 0.5);
    }
  };

  const choose = (cell: Cell | null): void => {
    if (framed && framed !== cell) garden?.tile(framed).glow(0);
    framed = cell;
    if (cell) garden?.tile(cell).glow(0.75);
  };

  return {
    play(next) {
      choose(null);
      hovered = null;
      garden = next;
    },
    press(x, y) {
      choose(null);
      const cell = find(x, y);
      if (cell && garden) touch(garden, cell);
      else {
        // Polite answer while the fox walks, and for taps beside the garden.
        const place = set.eye.toGarden(x, y);
        set.dust.sparks(place.x, 0.15, place.z, 5, 0.7);
      }
    },
    hover(x, y) {
      const cell = find(x, y);
      if (cell === hovered) return;
      if (hovered && hovered !== framed) garden?.tile(hovered).glow(0);
      hovered = cell && canTurn(cell) ? cell : null;
      if (hovered && hovered !== framed) garden?.tile(hovered).glow(0.35);
      set.stage.renderer.domElement.style.cursor = hovered ? 'pointer' : '';
    },
    key(key) {
      if (!garden) return;
      const { puzzle, layout } = garden;
      if (!framed) {
        choose(nextUseful(puzzle) ?? puzzle.cells[puzzle.way[1]!]!);
        if (key !== 'action') return;
      }
      if (key === 'action') {
        touch(garden, framed!);
        return;
      }
      const next = neighbour(puzzle, framed!.index, layout.sideOf(DIRECTION[key]));
      if (next >= 0) choose(puzzle.cells[next]!);
    },
    frame(time) {
      if (!framed || !garden) return;
      // A golden frame of little lamps runs around the chosen tile. They are solid, so they also show on bright snow.
      const [x, z] = [garden.x(framed.index), garden.z(framed.index)];
      for (let i = 0; i < 20; i += 1) {
        const at = (i / 20 + time * 0.07) % 1;
        const [side, along] = [Math.floor(at * 4), (at * 4) % 1 - 0.5];
        const [dx, dz] = side === 0 ? [along, -0.5] : side === 1 ? [0.5, along] : side === 2 ? [-along, 0.5] : [-0.5, -along];
        set.sprites.add('glow', x + dx, 0.14, z + dz, 0.3, GOLD, 0.6);
        set.sprites.add('bokeh', x + dx, 0.15, z + dz, i % 5 ? 0.095 : 0.14, i % 5 ? AMBER : PALE, 1, 0);
      }
    },
  };
}
