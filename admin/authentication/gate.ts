import { brand } from '@shared/configuration/brand';
import { el } from '@shared/utilities/dom';
import type { Access } from './sign-in';

const MESSAGES: Record<Exclude<Access['state'], 'open'>, string> = {
  'signed-out': 'This room is only for the person who sends the letters.',
  refused: 'This account cannot open the post office. You have been signed out.',
  offline: 'The database could not be reached. Check your connection and try again.',
};

export interface Gate {
  readonly root: HTMLElement;
  show(state: Exclude<Access['state'], 'open'>): void;
}

/** The locked door. It holds no data: everything behind it is loaded only after the server has said yes. */
export function createGate(onSignIn: () => Promise<string | null>): Gate {
  const text = el('p', { role: 'status' }, MESSAGES['signed-out']);
  const enter = el('button', {
    type: 'button',
    class: 'button',
    onclick: async () => {
      enter.disabled = true;
      const problem = await onSignIn();
      enter.disabled = false;
      if (problem) text.textContent = problem;
    },
  }, 'Sign in with Google');
  return {
    root: el('main', { class: 'gate' }, el('div', { class: 'gate__letter' }, el('h1', {}, 'The post office'), text, enter, el('p', { class: 'gate__studio' }, brand.studio))),
    show(state) {
      text.textContent = MESSAGES[state];
    },
  };
}
