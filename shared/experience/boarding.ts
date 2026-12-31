import { withTimeout } from '../utilities/timing';
import type { GameSession } from './game-session';

/** `offline`: the website does not answer right now. `broken`: this device cannot play this game. */
export type Boarding = GameSession | 'offline' | 'broken';

export interface Boarder {
  readonly session: GameSession | null;
  /** Waits until the game can begin. May be called again after `offline`. */
  board(): Promise<Boarding>;
  destroy(): void;
}

const PATIENCE = 6000;

/** Tells a lost connection from a game that does not work here. */
async function siteAnswers(): Promise<boolean> {
  const question = fetch(window.location.pathname, { method: 'HEAD', cache: 'no-store' }).then((answer) => answer.ok, () => false);
  return withTimeout(question, PATIENCE, false);
}

/** Loads a game while the player reads the ticket. A short break in the connection gets a second chance. */
export function createBoarder(start: () => GameSession, answers: () => Promise<boolean> = siteAnswers): Boarder {
  const open = (): GameSession => {
    const next = start();
    next.ready.catch(() => undefined);
    return next;
  };
  let session: GameSession | null = open();
  return {
    get session() {
      return session;
    },
    async board() {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const current = session ?? open();
        session = current;
        try {
          await current.ready;
          return current;
        } catch (error) {
          console.warn('The game could not start', error);
          current.destroy();
          session = null;
        }
        if (!(await answers())) return 'offline';
      }
      return 'broken';
    },
    destroy() {
      session?.destroy();
      session = null;
    },
  };
}
