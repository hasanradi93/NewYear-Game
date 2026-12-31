import { el } from '../utilities/dom';
import { roundButton } from './button';
import { closeDialog, openDialog } from './dialog';

export interface Sheet {
  readonly root: HTMLDialogElement;
  open(): void;
  close(): void;
}

/** A folded note that slides up from the bottom. Focus stays inside, and Escape or a tap outside closes it. */
export function createSheet(title: string, content: Node[], onClose: () => void = () => undefined): Sheet {
  const close = (): void => closeDialog(root);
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
    open: () => openDialog(root),
    close,
  };
}
