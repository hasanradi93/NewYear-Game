import { el } from '@shared/utilities/dom';

export interface TooltipRow {
  value: string;
  label: string;
  /** CSS colour variable of the series, for the short line in front of the row. */
  colour?: string;
}

let box: HTMLElement | null = null;

/** One small readout for every chart. Values lead, names follow. All text is plain text, never HTML. */
export function showTooltip(anchor: { x: number; y: number }, title: string, rows: readonly TooltipRow[]): void {
  box ??= el('div', { class: 'tooltip', role: 'presentation' });
  if (!box.isConnected) document.body.append(box);
  box.replaceChildren(
    el('p', { class: 'tooltip__title' }, title),
    ...rows.map((row) =>
      el('p', { class: 'tooltip__row' }, row.colour ? el('i', { vars: { '--key': `var(${row.colour})` } }) : null, el('b', {}, row.value), el('span', {}, row.label)),
    ),
  );
  const { width, height } = box.getBoundingClientRect();
  const left = Math.min(Math.max(8, anchor.x + 14), window.innerWidth - width - 8);
  const above = anchor.y - height - 12;
  box.style.transform = `translate(${Math.round(left)}px, ${Math.round(above > 8 ? above : anchor.y + 16)}px)`;
}

export function hideTooltip(): void {
  box?.remove();
}

/** Show the same details for a mouse, a finger and the keyboard. */
export function explain(target: Element, describe: () => { title: string; rows: TooltipRow[] }): void {
  const show = (event: Event): void => {
    const { title, rows } = describe();
    const area = target.getBoundingClientRect();
    const point = event instanceof PointerEvent ? { x: event.clientX, y: event.clientY } : { x: area.left + area.width / 2, y: area.top };
    showTooltip(point, title, rows);
  };
  target.addEventListener('pointermove', show);
  target.addEventListener('focus', show);
  target.addEventListener('pointerleave', hideTooltip);
  target.addEventListener('blur', hideTooltip);
}
