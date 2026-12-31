import { el } from '@shared/utilities/dom';
import { everything, type Filter } from '../analytics/slice';

export interface Choice {
  value: string;
  label: string;
}

export interface FilterBarOptions {
  years: readonly number[];
  year: number;
  games: readonly Choice[];
  countries: readonly Choice[];
  devices: readonly Choice[];
  sources: readonly Choice[];
  onYear(year: number): void;
  onChange(filter: Filter): void;
}

export interface FilterBar {
  readonly root: HTMLElement;
  readonly filter: Filter;
}

const DAY = 86_400_000;
const midnight = (time = Date.now()): number => new Date(time).setHours(0, 0, 0, 0);

const PERIODS: { value: string; label: string; range(): [number, number] }[] = [
  { value: 'all', label: 'All time', range: () => [everything.from, everything.to] },
  { value: 'today', label: 'Today', range: () => [midnight(), everything.to] },
  { value: 'yesterday', label: 'Yesterday', range: () => [midnight(midnight() - 1), midnight()] },
  { value: '7', label: 'Last 7 days', range: () => [midnight(Date.now() - 6 * DAY), everything.to] },
  { value: '30', label: 'Last 30 days', range: () => [midnight(Date.now() - 29 * DAY), everything.to] },
  { value: 'custom', label: 'Choose dates', range: () => [everything.from, everything.to] },
];

/** One row of filters above everything. All numbers and charts below follow it. */
export function filterBar(options: FilterBarOptions, start: Filter = everything): FilterBar {
  let filter: Filter = { ...start };
  const change = (part: Partial<Filter>): void => {
    filter = { ...filter, ...part };
    options.onChange(filter);
  };
  const select = (label: string, choices: readonly Choice[], value: string, onPick: (value: string) => void): HTMLElement => {
    const control = el('select', { onchange: () => onPick(control.value) }, ...choices.map((choice) => el('option', { value: choice.value, selected: choice.value === value }, choice.label)));
    return el('label', { class: 'filter' }, el('span', {}, label), control);
  };
  const all = (label: string, choices: readonly Choice[]): Choice[] => [{ value: '', label }, ...choices];

  const fromDate = el('input', { type: 'date', 'aria-label': 'From', onchange: () => custom() });
  const toDate = el('input', { type: 'date', 'aria-label': 'Until', onchange: () => custom() });
  const dates = el('span', { class: 'filter filter--dates', hidden: true }, el('span', {}, 'From, until'), el('span', {}, fromDate, toDate));
  const custom = (): void => {
    const from = fromDate.value ? midnight(new Date(`${fromDate.value}T00:00`).getTime()) : everything.from;
    const to = toDate.value ? midnight(new Date(`${toDate.value}T00:00`).getTime()) + DAY : everything.to;
    change({ from, to });
  };

  const root = el(
    'div',
    { class: 'filters', role: 'group', 'aria-label': 'Filters' },
    select('Year', options.years.map((year) => ({ value: String(year), label: String(year) })), String(options.year), (value) => options.onYear(Number(value))),
    select('Period', PERIODS, 'all', (value) => {
      dates.hidden = value !== 'custom';
      const [from, to] = PERIODS.find((period) => period.value === value)?.range() ?? [everything.from, everything.to];
      if (value === 'custom') custom();
      else change({ from, to });
    }),
    dates,
    select('Game', all('All games', options.games), filter.game, (game) => change({ game })),
    select('Country', all('All countries', options.countries), filter.country, (country) => change({ country })),
    select('Device', all('All devices', options.devices), filter.device, (device) => change({ device })),
    select('Came from', all('Everywhere', options.sources), filter.source, (source) => change({ source })),
  );
  return {
    root,
    get filter() {
      return filter;
    },
  };
}
