import { el } from '../utilities/dom';

let timer = 0;

/** A short confirmation such as "Wish copied". Screen readers hear it too. */
export function toast(message: string): void {
  const host = document.querySelector('dialog[open]') ?? document.body;
  document.querySelector('.toast')?.remove();
  const note = el('p', { class: 'toast', role: 'status' });
  host.append(note);
  requestAnimationFrame(() => {
    note.textContent = message;
    note.classList.add('toast--in');
  });
  window.clearTimeout(timer);
  timer = window.setTimeout(() => note.remove(), 2600);
}
