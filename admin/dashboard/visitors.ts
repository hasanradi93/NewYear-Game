import { createSheet } from '@shared/components/sheet';
import { el } from '@shared/utilities/dom';
import { visitorReports, type VisitorReport } from '../analytics/visitors';
import { card } from '../components/card';
import { actionName, countryName, dateTime, duration, number, reactionName, sourceName } from '../components/format';
import { table, type Column } from '../components/table';
import { gameTitle, wishText } from '../data/catalogue';
import { readLog } from '../data/records';
import type { Section } from './view';

export const shortId = (visitor: string): string => `Visitor ${visitor.slice(0, 6)}`;
const yes = (count: number): string => (count > 0 ? `Yes (${count})` : 'No');

export const visitorColumns: Column<VisitorReport>[] = [
  { title: 'Visitor', text: (report) => shortId(report.visitor) },
  { title: 'Last seen', text: (report) => dateTime(report.last), sort: (report) => report.last },
  { title: 'Country', text: (report) => countryName(report.sessions[0]?.country ?? ''), sort: (report) => countryName(report.sessions[0]?.country ?? '') },
  { title: 'Device', text: (report) => report.sessions[0]?.device ?? '', sort: (report) => report.sessions[0]?.device ?? '' },
  { title: 'Browser', text: (report) => report.sessions[0]?.browser ?? '', sort: (report) => report.sessions[0]?.browser ?? '' },
  { title: 'System', text: (report) => report.sessions[0]?.os ?? '' },
  { title: 'Came from', text: (report) => sourceName(report.sessions[0]?.ref ?? ''), sort: (report) => report.sessions[0]?.ref ?? '' },
  { title: 'Visits', text: (report) => number(report.visits), sort: (report) => report.visits, numeric: true },
  { title: 'Started', text: (report) => number(report.started), sort: (report) => report.started, numeric: true },
  { title: 'Finished', text: (report) => number(report.completed), sort: (report) => report.completed, numeric: true },
  { title: 'Different games', text: (report) => number(report.differentGames), sort: (report) => report.differentGames, numeric: true },
  { title: 'Same game again', text: (report) => number(report.sameGameAgain), sort: (report) => report.sameGameAgain, numeric: true },
  { title: 'Wishes', text: (report) => number(report.wishes), sort: (report) => report.wishes, numeric: true },
  { title: 'Copied', text: (report) => yes(report.copied) },
  { title: 'Downloaded', text: (report) => yes(report.saved) },
  { title: 'Share buttons', text: (report) => report.shared.map((name) => actionName(name).replace('Pressed share: ', '')).join(', ') || 'None' },
  { title: 'Reaction', text: (report) => report.reactions.map(reactionName).join(', ') || 'None' },
  { title: 'Messages', text: (report) => number(report.messages.length), sort: (report) => report.messages.length, numeric: true },
];

/** The full story of one visitor: every visit, every game and every button, in order. */
function openStory(report: VisitorReport, year: number): void {
  const visits = report.sessions.map((session) => {
    const plays = report.plays.filter((play) => play.session === session.id);
    return el(
      'article',
      { class: 'story' },
      el('h3', {}, dateTime(session.at)),
      el('p', { class: 'quiet' }, `Visit ${session.visit}. ${countryName(session.country)}, ${session.device}, ${session.browser} on ${session.os}. ${sourceName(session.ref)}.`),
      ...plays.map((play) =>
        el(
          'div',
          { class: 'story__game' },
          el('h4', {}, gameTitle(year, play.game)),
          el('ol', {}, ...readLog(play.log).map((action) => el('li', {}, el('time', {}, duration(action.after)), actionName(action.name)))),
          play.wish ? el('blockquote', {}, wishText(year, play.wish)) : null,
        ),
      ),
      plays.length === 0 ? el('p', { class: 'quiet' }, 'Left before opening a game.') : null,
    );
  });
  const messages = report.messages.map((message) => el('blockquote', {}, message.name ? `${message.name}: ${message.text}` : message.text));
  createSheet(shortId(report.visitor), [el('p', { class: 'quiet' }, 'This number is random. It does not say who the person is.'), ...messages, ...visits]).open();
}

export const visitors: Section = {
  id: 'visitors',
  title: 'Visitors',
  draw({ slice, year }) {
    const reports = visitorReports(slice);
    return el(
      'div',
      { class: 'grid' },
      card(
        { title: `${number(reports.length)} visitors`, note: 'Anonymous. Press a visitor to see the visit step by step. Share buttons show what was pressed, not whether a message was sent.', wide: true },
        table({ columns: visitorColumns, rows: reports, caption: 'Visitors', onRow: (report) => openStory(report, year) }),
      ),
    );
  },
};
