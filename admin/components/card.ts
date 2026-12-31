import { el } from '@shared/utilities/dom';
import { button } from './button';
import { table, type Column } from './table';

export interface CardOptions {
  title: string;
  note?: string;
  wide?: boolean;
}

export const card = ({ title, note, wide }: CardOptions, ...content: (Node | null)[]): HTMLElement =>
  el('section', { class: wide ? 'card card--wide' : 'card' }, el('header', { class: 'card__head' }, el('div', {}, el('h3', {}, title), note ? el('p', { class: 'quiet' }, note) : null)), ...content);

/** A chart with its numbers one press away, for screen readers and for exact reading. */
export function chartCard<T>(options: CardOptions, chart: Node, columns: readonly Column<T>[], rows: readonly T[]): HTMLElement {
  const numbers = table({ columns, rows, caption: `${options.title}, as a table` });
  numbers.hidden = true;
  const holder = el('div', {}, chart);
  const toggle = button('Show table', () => {
    numbers.hidden = !numbers.hidden;
    holder.hidden = !numbers.hidden;
    toggle.textContent = numbers.hidden ? 'Show table' : 'Show chart';
  });
  const root = card(options, holder, numbers);
  root.querySelector('.card__head')?.append(toggle);
  return root;
}

export interface Tile {
  label: string;
  value: string;
  note?: string;
}

export const tiles = (items: readonly Tile[]): HTMLElement =>
  el('dl', { class: 'tiles' }, ...items.map((item) => el('div', { class: 'tile' }, el('dt', {}, item.label), el('dd', {}, item.value), item.note ? el('dd', { class: 'quiet' }, item.note) : null)));
