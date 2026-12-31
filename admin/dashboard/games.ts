import { el } from '@shared/utilities/dom';
import { perGame, type GameReport } from '../analytics/per-game';
import { barList } from '../components/bar-list';
import { card, chartCard } from '../components/card';
import { duration, number, percent } from '../components/format';
import { table, type Column } from '../components/table';
import { gamesOf, gameTitle, wishText } from '../data/catalogue';
import type { Section } from './view';

const counted = (title: string, value: (report: GameReport) => number): Column<GameReport> => ({ title, text: (report) => number(value(report)), sort: value, numeric: true });

const columns = (year: number): Column<GameReport>[] => [
  { title: 'Game', text: (report) => gameTitle(year, report.slug), sort: (report) => gameTitle(year, report.slug) },
  counted('Chosen by surprise', (report) => report.selected),
  counted('Opened by its link', (report) => report.direct),
  counted('Started', (report) => report.started),
  counted('Finished', (report) => report.completed),
  counted('Not finished', (report) => report.unfinished),
  counted('Wish asked early', (report) => report.skipped),
  { title: 'Finish rate', text: (report) => percent(report.completionRate), sort: (report) => report.completionRate ?? -1, numeric: true },
  { title: 'Average time', text: (report) => duration(report.averageMs), sort: (report) => report.averageMs ?? -1, numeric: true },
  counted('Played again', (report) => report.replays),
  counted('Wishes', (report) => report.wishes),
  counted('Reactions', (report) => report.reactions),
  counted('Messages', (report) => report.messages),
  counted('Shares', (report) => report.shares),
  counted('Copies', (report) => report.copies),
  counted('Downloads', (report) => report.saves),
];

export const games: Section = {
  id: 'games',
  title: 'Games',
  draw({ year, slice }) {
    const reports = perGame(slice, gamesOf(year).map((game) => game.value));
    const finished = barList({
      bars: reports.map((report) => ({
        label: gameTitle(year, report.slug),
        value: report.completed,
        whole: report.started,
        figure: percent(report.completionRate),
        details: [
          { value: number(report.started), label: 'started' },
          { value: number(report.completed), label: 'finished' },
          { value: duration(report.averageMs), label: 'on average' },
        ],
      })),
    });
    const wishes = reports
      .flatMap((report) => report.topWishes.map((wish) => ({ ...wish, slug: report.slug })))
      .sort((a, b) => b.count - a.count);
    return el(
      'div',
      { class: 'grid' },
      chartCard({ title: 'Most played games', note: 'Pale: started. Strong: finished.', wide: true }, finished, columns(year).slice(0, 8), reports),
      card({ title: 'Every game in detail', wide: true }, table({ columns: columns(year), rows: reports, caption: 'Every game in detail' })),
      card({ title: 'Wishes people received most', wide: true }, table({
        caption: 'Wishes people received most',
        pageSize: 10,
        rows: wishes,
        columns: [
          { title: 'Wish', text: (wish) => wishText(year, wish.id), wrap: true },
          { title: 'Game', text: (wish) => gameTitle(year, wish.slug), sort: (wish) => gameTitle(year, wish.slug) },
          { title: 'Times', text: (wish) => number(wish.count), sort: (wish) => wish.count, numeric: true },
        ],
      })),
    );
  },
};
