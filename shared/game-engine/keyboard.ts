export type GameKey = 'left' | 'right' | 'up' | 'down' | 'action';

const KEYS: Record<string, GameKey> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'action',
  Enter: 'action',
};

export interface Keyboard {
  held(key: GameKey): boolean;
  destroy(): void;
}

/** Keyboard control for players who do not use touch or a mouse. */
export function trackKeyboard(onPress: (key: GameKey) => void = () => undefined): Keyboard {
  const held = new Set<GameKey>();

  const isTyping = (event: KeyboardEvent): boolean =>
    event.target instanceof HTMLElement && event.target.closest('button, a, input, textarea, dialog') !== null;

  const down = (event: KeyboardEvent): void => {
    const key = KEYS[event.code];
    if (!key || isTyping(event)) return;
    event.preventDefault();
    if (!event.repeat) onPress(key);
    held.add(key);
  };
  const up = (event: KeyboardEvent): void => {
    const key = KEYS[event.code];
    if (key) held.delete(key);
  };
  const release = (): void => held.clear();

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', release);
  return {
    held: (key) => held.has(key),
    destroy() {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', release);
    },
  };
}
