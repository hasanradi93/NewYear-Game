import { el } from '@shared/utilities/dom';
import { button } from './button';

export interface Column<T> {
  title: string;
  /** Text shown in the cell. */
  text(row: T): string;
  /** Makes the column sortable. */
  sort?(row: T): number | string;
  numeric?: boolean;
  /** Long sentences may use several lines. Everything else stays on one. */
  wrap?: boolean;
}

export interface TableOptions<T> {
  columns: readonly Column<T>[];
  rows: readonly T[];
  caption: string;
  pageSize?: number;
  onRow?(row: T): void;
  empty?: string;
}

/** A plain, sortable table with pages. Cells are always text, so nothing typed by a visitor can become markup. */
export function table<T>(options: TableOptions<T>): HTMLElement {
  const { columns, caption, pageSize = 50, onRow } = options;
  let rows = [...options.rows];
  let page = 0;
  let sorted: { column: number; down: boolean } | null = null;
  const body = el('tbody');
  const pager = el('div', { class: 'pager' });

  const draw = (): void => {
    const visible = rows.slice(page * pageSize, (page + 1) * pageSize);
    body.replaceChildren(
      ...visible.map((row) => {
        const cells = columns.map((column, index) => {
          const text = column.text(row);
          const content = index === 0 && onRow ? el('button', { type: 'button', class: 'link', onclick: () => onRow(row) }, text) : text;
          return el('td', { class: column.numeric ? 'numeric' : column.wrap ? 'wrap' : '' }, content);
        });
        return el('tr', {}, ...cells);
      }),
    );
    if (visible.length === 0) body.append(el('tr', {}, el('td', { colspan: columns.length, class: 'quiet' }, options.empty ?? 'Nothing here yet.')));
    const pages = Math.ceil(rows.length / pageSize);
    pager.replaceChildren(
      ...(pages > 1
        ? [
            button('Previous', () => turn(-1), { disabled: page === 0 }),
            el('span', {}, `Page ${page + 1} of ${pages}`),
            button('Next', () => turn(1), { disabled: page >= pages - 1 }),
          ]
        : []),
    );
  };
  const turn = (step: number): void => {
    page += step;
    draw();
  };

  const heads = columns.map((column, index) => {
    const head = el('th', { scope: 'col', class: column.numeric ? 'numeric' : '' });
    const { sort } = column;
    if (!sort) head.append(column.title);
    else {
      head.append(
        el('button', {
          type: 'button',
          class: 'sort',
          onclick: () => {
            const down = sorted?.column === index ? !sorted.down : true;
            sorted = { column: index, down };
            rows = [...options.rows].sort((a, b) => compare(sort(a), sort(b)) * (down ? -1 : 1));
            for (const other of heads) other.removeAttribute('aria-sort');
            head.setAttribute('aria-sort', down ? 'descending' : 'ascending');
            page = 0;
            draw();
          },
        }, column.title),
      );
    }
    return head;
  });
  draw();
  return el('div', { class: 'table' }, el('div', { class: 'table__scroll', tabindex: '0', role: 'region', 'aria-label': caption }, el('table', {}, el('thead', {}, el('tr', {}, ...heads)), body)), pager);
}

const compare = (a: number | string, b: number | string): number => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)));
