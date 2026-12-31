import { perGame } from '../analytics/per-game';
import type { Slice } from '../analytics/slice';
import { visitorReports } from '../analytics/visitors';
import { gamesOf, gameTitle, wishText } from './catalogue';
import { toCsv } from './csv';

const time = (at: number): string => new Date(at).toISOString();

export type ExportName = 'visitors' | 'plays' | 'games' | 'messages';

/** Every export follows the filters that are chosen on the page. */
export const exports: Record<ExportName, { label: string; build(year: number, slice: Slice): string }> = {
  visitors: {
    label: 'Visitors',
    build: (_, slice) =>
      toCsv(
        ['visitor', 'first_seen', 'last_seen', 'country', 'device', 'browser', 'system', 'language', 'came_from', 'visits', 'started', 'finished', 'different_games', 'same_game_again', 'wishes', 'copied', 'downloaded', 'share_buttons', 'reactions', 'messages'],
        visitorReports(slice).map((report) => {
          const session = report.sessions[0];
          return [report.visitor, time(report.first), time(report.last), session?.country ?? '', session?.device ?? '', session?.browser ?? '', session?.os ?? '', session?.lang ?? '', session?.ref ?? '', report.visits, report.started, report.completed, report.differentGames, report.sameGameAgain, report.wishes, report.copied, report.saved, report.shared.join(' '), report.reactions.join(' '), report.messages.length];
        }),
      ),
  },
  plays: {
    label: 'Every game played',
    build: (year, slice) =>
      toCsv(
        ['play', 'session', 'visitor', 'started_at', 'game', 'how', 'state', 'seconds', 'wish', 'wish_text', 'reaction', 'actions'],
        slice.plays.map((play) => [play.id, play.session, play.visitor, time(play.at), gameTitle(year, play.game), play.how, play.state, Math.round(play.ms / 1000), play.wish, play.wish ? wishText(year, play.wish) : '', play.reaction, play.log]),
      ),
  },
  games: {
    label: 'Totals per game',
    build: (year, slice) =>
      toCsv(
        ['game', 'chosen_by_surprise', 'opened_by_link', 'started', 'finished', 'not_finished', 'wish_asked_early', 'finish_rate', 'average_seconds', 'played_again', 'wishes', 'reactions', 'messages', 'shares', 'copies', 'downloads'],
        perGame(slice, gamesOf(year).map((game) => game.value)).map((report) => [gameTitle(year, report.slug), report.selected, report.direct, report.started, report.completed, report.unfinished, report.skipped, report.completionRate === null ? '' : report.completionRate.toFixed(3), report.averageMs === null ? '' : Math.round(report.averageMs / 1000), report.replays, report.wishes, report.reactions, report.messages, report.shares, report.copies, report.saves]),
      ),
  },
  messages: {
    label: 'Messages',
    build: (year, slice) =>
      toCsv(['time', 'name', 'message', 'game', 'status', 'visitor'], slice.messages.map((message) => [time(message.at), message.name, message.text, gameTitle(year, message.game), message.status, message.visitor])),
  },
};
