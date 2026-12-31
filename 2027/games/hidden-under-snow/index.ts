import type { CreateGame } from '@shared/game-engine/contract';

/** Placeholder until the real game is finished: three taps end it. */
const createGame: CreateGame = async ({ host, hud, complete }) => {
  let taps = 0;
  const onTap = (): void => {
    taps += 1;
    hud.setProgress(taps, 3);
    if (taps === 3) complete();
  };
  return {
    start() {
      hud.setProgress(0, 3);
      hud.hint('Tap three times');
      host.addEventListener('click', onTap);
    },
    pause: () => undefined,
    resume: () => undefined,
    destroy: () => host.removeEventListener('click', onTap),
    inspect: () => ({ taps }),
  };
};

export default createGame;
