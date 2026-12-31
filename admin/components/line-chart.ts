import { el, svg } from '@shared/utilities/dom';
import { compact, number } from './format';
import { hideTooltip, showTooltip } from './tooltip';

export interface Line {
  name: string;
  /** Colour variable. */
  colour: string;
  /** May be shorter than the positions: days that have not happened yet are not drawn. */
  values: readonly number[];
  /** Fill softly below the line. */
  area?: boolean;
}

export interface LineChartOptions {
  title: string;
  lines: readonly Line[];
  /** Full name of every position, shown in the readout. */
  positions: readonly string[];
  /** Short names below the chart. */
  tick(index: number): string;
}

const HEIGHT = 250;
const EDGE = { top: 14, right: 14, bottom: 28, left: 42 };

/** A clean top value and step, such as 0 / 50 / 100 / 150 / 200. */
export function scale(highest: number): { top: number; step: number } {
  const rough = Math.max(1, highest) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((value) => value >= rough) ?? rough);
  const whole = Math.ceil(step);
  return { top: Math.ceil(Math.max(1, highest) / whole) * whole, step: whole };
}

/** Lines over time with one readout for all lines. Works with a mouse, a finger and the arrow keys. */
export function lineChart(options: LineChartOptions): HTMLElement {
  const { lines, positions, title } = options;
  const count = positions.length;
  const { top, step } = scale(Math.max(...lines.map((line) => line.values.reduce((high, value) => Math.max(high, value), 0))));
  const holder = el('div', { class: 'chart', tabindex: '0', role: 'img', 'aria-label': `${title}. Use the arrow keys to read the values.` });
  let width = 0;
  let current = -1;

  const x = (index: number): number => EDGE.left + (count === 1 ? 0.5 : index / (count - 1)) * (width - EDGE.left - EDGE.right);
  const y = (value: number): number => HEIGHT - EDGE.bottom - (value / top) * (HEIGHT - EDGE.top - EDGE.bottom);
  const cross = svg('g', { class: 'chart__cross' });

  const read = (index: number): void => {
    current = Math.min(count - 1, Math.max(0, index));
    const at = x(current);
    cross.replaceChildren(
      svg('line', { x1: at, x2: at, y1: EDGE.top, y2: HEIGHT - EDGE.bottom }),
      ...lines.flatMap((line) => {
        const value = line.values[current];
        return value === undefined ? [] : [svg('circle', { cx: at, cy: y(value), r: 4.5, style: `fill: var(${line.colour})` })];
      }),
    );
    const area = holder.getBoundingClientRect();
    const text = (value: number | undefined): string => (value === undefined ? 'Not yet' : number(value));
    const rows = lines.map((line) => ({ value: text(line.values[current]), label: line.name, colour: line.colour }));
    showTooltip({ x: area.left + at, y: area.top + 40 }, positions[current] ?? '', rows);
  };
  const leave = (): void => {
    current = -1;
    cross.replaceChildren();
    hideTooltip();
  };

  const draw = (): void => {
    const levels = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
    const every = Math.max(1, Math.ceil(count / Math.max(2, Math.floor((width - 60) / 76))));
    const grid = levels.flatMap((level) => [
      svg('line', { class: level === 0 ? 'chart__axis' : 'chart__grid', x1: EDGE.left, x2: width - EDGE.right, y1: y(level), y2: y(level) }),
      svg('text', { x: EDGE.left - 8, y: y(level) + 4, 'text-anchor': 'end' }, compact(level)),
    ]);
    const anchor = (index: number): string => (count > 1 && index === 0 ? 'start' : count > 1 && x(index) > width - 34 ? 'end' : 'middle');
    const names = positions.flatMap((_, index) => (index % every === 0 ? [svg('text', { x: x(index), y: HEIGHT - 8, 'text-anchor': anchor(index) }, options.tick(index))] : []));
    const paths = lines.flatMap((line) => {
      const points = line.values.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`);
      const drawn = [svg('polyline', { class: 'chart__line', points: points.join(' '), style: `stroke: var(${line.colour})` })];
      if (count === 1) drawn.push(svg('circle', { cx: x(0), cy: y(line.values[0] ?? 0), r: 4.5, style: `fill: var(${line.colour})` }));
      if (line.area) drawn.unshift(svg('polygon', { class: 'chart__area', points: `${x(0)},${y(0)} ${points.join(' ')} ${x(line.values.length - 1)},${y(0)}`, style: `fill: var(${line.colour})` }));
      return drawn;
    });
    holder.replaceChildren(svg('svg', { width, height: HEIGHT, viewBox: `0 0 ${width} ${HEIGHT}`, 'aria-hidden': 'true' }, ...grid, ...names, ...paths, cross));
  };

  holder.addEventListener('pointermove', (event) => {
    const inside = event.clientX - holder.getBoundingClientRect().left;
    read(Math.round(((inside - EDGE.left) / Math.max(1, width - EDGE.left - EDGE.right)) * (count - 1)));
  });
  holder.addEventListener('pointerleave', leave);
  holder.addEventListener('blur', leave);
  holder.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    read(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  new ResizeObserver(() => {
    if (holder.clientWidth === 0 || holder.clientWidth === width) return;
    width = holder.clientWidth;
    draw();
  }).observe(holder);

  const legend = lines.length > 1 ? el('ul', { class: 'legend' }, ...lines.map((line) => el('li', {}, el('i', { vars: { '--key': `var(${line.colour})` } }), line.name))) : null;
  return el('div', {}, legend, holder);
}
