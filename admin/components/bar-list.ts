import { el } from '@shared/utilities/dom';
import { explain, type TooltipRow } from './tooltip';

export interface Bar {
  label: string;
  value: number;
  /** Text at the end of the bar. */
  figure: string;
  /** Length of the whole that the value is a part of. Draws a pale track behind the bar. */
  whole?: number;
  details?: TooltipRow[];
}

export interface BarListOptions {
  bars: readonly Bar[];
  /** Colour variables, one for all bars or one per bar for ordered steps. */
  colours?: readonly string[];
  empty?: string;
}

/** Horizontal bars, longest first, with the name on the left and one number at the end. */
export function barList({ bars, colours = ['--series-1'], empty = 'Nothing here yet.' }: BarListOptions): HTMLElement {
  if (bars.length === 0) return el('p', { class: 'quiet' }, empty);
  const longest = Math.max(1, ...bars.map((bar) => bar.whole ?? bar.value));
  return el(
    'ul',
    { class: 'bars' },
    ...bars.map((bar, index) => {
      const width = (value: number): string => `${(value / longest) * 100}%`;
      const row = el(
        'li',
        { class: 'bars__row', tabindex: '0', 'aria-label': `${bar.label}: ${bar.figure}` },
        el('span', { class: 'bars__label' }, bar.label),
        el(
          'span',
          { class: 'bars__space' },
          bar.whole === undefined ? null : el('i', { class: 'bars__track', vars: { '--width': width(bar.whole) } }),
          el('i', { class: 'bars__bar', vars: { '--width': width(bar.value), '--fill': `var(${colours[index] ?? colours[0]})` } }),
        ),
        el('span', { class: 'bars__figure' }, bar.figure),
      );
      explain(row, () => ({ title: bar.label, rows: bar.details ?? [{ value: bar.figure, label: '' }] }));
      return row;
    }),
  );
}
