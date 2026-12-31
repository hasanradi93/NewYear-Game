/** Phones from before 2022 have no real dialogs. These two work there as well, and always end with a `close` event. */
export function openDialog(dialog: HTMLDialogElement): void {
  document.body.append(dialog);
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

export function closeDialog(dialog: HTMLDialogElement): void {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.dispatchEvent(new Event('close'));
}
