import { el } from '../utilities/dom';
import { roundButton } from './button';

export interface Sheet {
  readonly root: HTMLDialogElement;
  open(): void;
  close(): void;
}

/** A folded note that slides up from the bottom. Focus stays inside, and Escape or a tap outside closes it. */
export function createSheet(title: string, content: Node[], onClose: () => void = () => undefined): Sheet {
  const close = (): void => {
    if (root.open && typeof root.close === 'function') root.close();
    else finish();
  };
  const finish = (): void => {
    if (!root.isConnected) return;
    root.remove();
    onClose();
  };
  const root = el(
    'dialog',
    { class: 'sheet', 'aria-label': title },
    el('div', { class: 'sheet__paper' }, el('header', { class: 'sheet__head' }, el('h2', {}, title), roundButton('close', 'Close', close)), ...content),
  );
  root.addEventListener('close', finish);
  root.addEventListener('click', (event) => {
    if (event.target === root) close();
  });
  return {
    root,
    open() {
      document.body.append(root);
      if (typeof root.showModal === 'function') root.showModal();
      else root.setAttribute('open', '');
    },
    close,
  };
}
