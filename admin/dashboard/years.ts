import { el } from '@shared/utilities/dom';
import { dayOfSeason, readSummary, summarise, type YearSummary } from '../analytics/year-summary';
import { card, chartCard } from '../components/card';
import { duration, number, percent } from '../components/format';
import { lineChart } from '../components/line-chart';
import type { Column } from '../components/table';
import { table } from '../components/table';
import { years as knownYears } from '../data/catalogue';
import type { Section, View } from './view';

const COLOURS = ['--series-1', '--series-2', '--series-3'];
const WINDOW = { from: -10, to: 14 };

const seasonDay = (offset: number): string => new Date(Date.UTC(2027, 0, 1 + offset)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Stored summaries first, live records for the years that do not have one yet. */
async function collect(view: View): Promise<YearSummary[]> {
  const stored = (await view.office.archives()).flatMap((entry) => readSummary(entry.summary) ?? []);
  const live = await Promise.all(knownYears.map(async (year) => summarise(year, year === view.year ? view.records : await view.loadOther(year))));
  const all = new Map([...stored, ...live.filter((summary) => summary.totals.visits > 0)].map((summary) => [summary.year, summary]));
  return [...all.values()].sort((a, b) => b.year - a.year);
}

const FACTS: { title: string; text(summary: YearSummary): string }[] = [
  { title: 'Visits', text: ({ totals }) => number(totals.visits) },
  { title: 'Different visitors', text: ({ totals }) => number(totals.visitors) },
  { title: 'Came back', text: ({ totals }) => number(totals.returning) },
  { title: 'Games started', text: ({ totals }) => number(totals.started) },
  { title: 'Games finished', text: ({ totals }) => number(totals.completed) },
  { title: 'Finish rate', text: ({ totals }) => percent(totals.completionRate) },
  { title: 'Average game', text: ({ totals }) => duration(totals.averagePlayMs) },
  { title: 'Wishes received', text: ({ totals }) => number(totals.wishes) },
  { title: 'Reactions', text: ({ totals }) => number(totals.reactions) },
  { title: 'Messages', text: ({ totals }) => number(totals.messages) },
  { title: 'Share buttons pressed', text: ({ totals }) => number(totals.shares) },
  { title: 'Countries', text: ({ countries }) => number(countries.length) },
];

function draw(summaries: YearSummary[]): HTMLElement[] {
  const recent = summaries.slice(0, COLOURS.length);
  const offsets = Array.from({ length: WINDOW.to - WINDOW.from + 1 }, (_, index) => WINDOW.from + index);
  const visits = (summary: YearSummary, offset: number): number => summary.daily[String(offset)] ?? 0;
  const soFar = (summary: YearSummary): number[] => offsets.filter((offset) => offset <= dayOfSeason(Date.now(), summary.year));
  const chart = lineChart({
    title: 'Visits per day around New Year',
    lines: recent.map((summary, index) => ({ name: String(summary.year), colour: COLOURS[index] ?? '--series-1', values: soFar(summary).map((offset) => visits(summary, offset)) })),
    positions: offsets.map(seasonDay),
    tick: (index) => seasonDay(offsets[index] ?? 0),
  });
  const perDay: Column<number>[] = [
    { title: 'Day', text: seasonDay },
    ...recent.map((summary) => ({ title: String(summary.year), text: (offset: number) => number(visits(summary, offset)), numeric: true })),
  ];
  const facts: Column<(typeof FACTS)[number]>[] = [
    { title: 'Total', text: (fact) => fact.title },
    ...summaries.map((summary) => ({ title: String(summary.year), text: (fact: (typeof FACTS)[number]) => fact.text(summary), numeric: true })),
  ];
  return [
    chartCard({ title: 'Visits per day around New Year', note: 'The same days of every season, side by side', wide: true }, chart, perDay, offsets),
    card({ title: 'Years side by side', note: summaries.length < 2 ? 'The next edition will appear here next to this one.' : undefined, wide: true }, table({ columns: facts, rows: FACTS, caption: 'Years side by side' })),
  ];
}

export const years: Section = {
  id: 'years',
  title: 'Years',
  draw(view) {
    const root = el('div', { class: 'grid' }, el('p', { class: 'quiet', role: 'status' }, 'Collecting the years…'));
    collect(view)
      .then((summaries) => root.replaceChildren(...(summaries.length > 0 ? draw(summaries) : [el('p', { class: 'quiet' }, 'There is nothing to compare yet.')])))
      .catch(() => root.replaceChildren(el('p', { class: 'quiet' }, 'The years could not be loaded. Please try again.')));
    return root;
  },
};
