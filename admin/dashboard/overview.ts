import { el } from '@shared/utilities/dom';
import { activity } from '../analytics/activity';
import { countBy } from '../analytics/per-game';
import type { Slice } from '../analytics/slice';
import { funnel, totals } from '../analytics/totals';
import { barList } from '../components/bar-list';
import { chartCard, tiles } from '../components/card';
import { compact, countryName, day, duration, hour, number, percent, reactionName, sourceName } from '../components/format';
import { lineChart } from '../components/line-chart';
import type { Section, View } from './view';

const STEPS = ['--step-1', '--step-2', '--step-3', '--step-4'];
const MOST_BARS = 8;

function headline(slice: Slice): HTMLElement {
  const sum = totals(slice);
  return tiles([
    { label: 'Visits', value: compact(sum.visits), note: `${number(sum.visitors)} different visitors` },
    { label: 'Came back', value: compact(sum.returning), note: sum.visitors ? `${percent(sum.returning / sum.visitors)} of visitors` : undefined },
    { label: 'Games started', value: compact(sum.started), note: `${number(sum.replays)} played again` },
    { label: 'Games finished', value: compact(sum.completed), note: `${percent(sum.completionRate)} of started games` },
    { label: 'Not finished', value: compact(sum.unfinished), note: `${number(sum.skipped)} asked for the wish early` },
    { label: 'Wishes received', value: compact(sum.wishes) },
    { label: 'Average game', value: duration(sum.averagePlayMs) },
    { label: 'Average visit', value: duration(sum.averageVisitMs) },
    { label: 'Share buttons pressed', value: compact(sum.shares), note: `${number(sum.copies)} copied, ${number(sum.saves)} saved` },
    { label: 'Reactions', value: compact(sum.reactions), note: `${number(sum.messages)} messages` },
  ]);
}

function timeline({ slice, filter }: View): HTMLElement {
  const { step, points } = activity(slice, filter.from, filter.to);
  if (points.length === 0) return chartCard({ title: 'Activity', wide: true }, el('p', { class: 'quiet' }, 'No visits match these filters yet.'), [], []);
  const name = step === 'hour' ? 'hour' : 'day';
  const chart = lineChart({
    title: `Visits and games per ${name}`,
    lines: [
      { name: 'Visits', colour: '--series-1', values: points.map((point) => point.visits), area: true },
      { name: 'Games finished', colour: '--series-2', values: points.map((point) => point.completed) },
    ],
    positions: points.map((point) => (step === 'hour' ? `${day(point.at)}, ${hour(point.at)}` : day(point.at))),
    tick: (index) => {
      const at = points[index]?.at ?? 0;
      return step === 'hour' && new Date(at).getHours() !== 0 ? hour(at) : day(at);
    },
  });
  return chartCard({ title: 'Activity', note: `Visits and finished games per ${name}`, wide: true }, chart, [
    { title: step === 'hour' ? 'Hour' : 'Day', text: (point) => (step === 'hour' ? `${day(point.at)}, ${hour(point.at)}` : day(point.at)), sort: (point) => point.at },
    { title: 'Visits', text: (point) => number(point.visits), sort: (point) => point.visits, numeric: true },
    { title: 'Started', text: (point) => number(point.started), sort: (point) => point.started, numeric: true },
    { title: 'Finished', text: (point) => number(point.completed), sort: (point) => point.completed, numeric: true },
  ], points);
}

function journey(slice: Slice): HTMLElement {
  const steps = funnel(slice);
  const first = steps[0]?.count ?? 0;
  const share = (count: number): string => (first === 0 ? '' : ` (${percent(count / first)})`);
  const bars = steps.map((step) => ({ label: step.label, value: step.count, figure: `${number(step.count)}${share(step.count)}` }));
  return chartCard({ title: 'How far visits go', note: 'Every step counts visits, not buttons' }, barList({ bars, colours: STEPS }), [
    { title: 'Step', text: (step) => step.label },
    { title: 'Visits', text: (step) => number(step.count), numeric: true },
    { title: 'Of all visits', text: (step) => percent(first ? step.count / first : null), numeric: true },
  ], steps);
}

function ranking(title: string, values: readonly string[], name: (value: string) => string = (value) => value, note?: string): HTMLElement {
  const counts = countBy(values, (value) => value);
  const shown = counts.slice(0, counts.length > MOST_BARS ? MOST_BARS - 1 : MOST_BARS);
  const rest = counts.slice(shown.length).reduce((sum, entry) => sum + entry.count, 0);
  const share = (count: number): string => percent(count / Math.max(1, values.length));
  const bars = [...shown.map((entry) => ({ label: name(entry.name), value: entry.count })), ...(rest ? [{ label: `Other (${counts.length - shown.length})`, value: rest }] : [])];
  const chart = barList({ bars: bars.map((bar) => ({ ...bar, figure: number(bar.value), details: [{ value: number(bar.value), label: `${share(bar.value)} of all` }] })) });
  return chartCard({ title, note }, chart, [
    { title, text: (entry) => name(entry.name), sort: (entry) => name(entry.name) },
    { title: 'Count', text: (entry) => number(entry.count), sort: (entry) => entry.count, numeric: true },
    { title: 'Share', text: (entry) => share(entry.count), numeric: true },
  ], counts);
}

const deviceNames: Record<string, string> = { phone: 'Phone', tablet: 'Tablet', desktop: 'Computer' };

export const overview: Section = {
  id: 'overview',
  title: 'Overview',
  draw(view) {
    const { sessions, plays } = view.slice;
    return el(
      'div',
      { class: 'grid' },
      headline(view.slice),
      timeline(view),
      journey(view.slice),
      ranking('Countries', sessions.map((session) => session.country), countryName, 'Estimated from the time zone of the device'),
      ranking('Where they came from', sessions.map((session) => session.ref), sourceName),
      ranking('Reactions', plays.flatMap((play) => play.reaction || []), reactionName),
      ranking('Devices', sessions.map((session) => session.device), (value) => deviceNames[value] ?? value),
      ranking('Browsers and apps', sessions.map((session) => session.browser)),
      ranking('Systems', sessions.map((session) => session.os)),
    );
  },
};
