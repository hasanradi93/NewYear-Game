import { describe, expect, it } from 'vitest';
import { activity } from '../analytics/activity';
import { perGame } from '../analytics/per-game';
import { applyFilter, everything } from '../analytics/slice';
import { funnel, totals } from '../analytics/totals';
import { visitorReports } from '../analytics/visitors';
import { dayOfSeason, readSummary, summarise } from '../analytics/year-summary';
import { scale } from '../components/line-chart';
import { describeReferrer } from '@shared/analytics/environment';
import { toCsv } from '../data/csv';
import { readLog, type Message, type Play, type Session, type YearRecords } from '../data/records';

const START = new Date(2026, 11, 31, 20, 15).getTime();
const MINUTE = 60_000;

const session = (id: string, visitor: string, change: Partial<Session> = {}): Session => ({
  id, visitor, visit: 1, device: 'phone', browser: 'Chrome', os: 'Android', lang: 'en', ref: 'whatsapp', country: 'LB', at: START, ...change,
});
const play = (sessionId: string, visitor: string, change: Partial<Play> = {}): Play => ({
  id: `${sessionId}_0`, session: sessionId, visitor, game: 'road', how: 'random', state: 'completed', ms: MINUTE, wish: 'road-1', reaction: '',
  log: 'chosen:0 started:3000 completed:63000 wish:63000', at: START, endAt: START + 2 * MINUTE, ...change,
});
const message = (sessionId: string, visitor: string): Message => ({ id: `${sessionId}_0`, session: sessionId, visitor, game: 'road', name: '', text: 'Thank you', status: 'new', at: START });

/** Two people and one automatic test. Ali comes back an hour later on another device. */
const records: YearRecords = {
  sessions: [session('s1', 'ali'), session('s2', 'ali', { visit: 2, device: 'desktop', at: START + 60 * MINUTE }), session('s3', 'sara', { country: 'FR', ref: 'instagram' }), session('s4', 'qa1')],
  plays: [
    play('s1', 'ali', { log: 'chosen:0 started:3000 completed:63000 wish:63000 share-whatsapp:70000 copy-wish:71000', reaction: 'love' }),
    play('s1', 'ali', { id: 's1_1', how: 'replay', ms: 2 * MINUTE }),
    play('s2', 'ali', { game: 'stars', how: 'direct', state: 'started', ms: 0, wish: '', log: 'chosen:0 started:3000', at: START + 60 * MINUTE }),
    play('s3', 'sara', { state: 'chosen', ms: 0, wish: '', log: 'chosen:0' }),
    play('s4', 'qa1'),
  ],
  messages: [message('s1', 'ali')],
};
const all = applyFilter(records, everything);

describe('filters', () => {
  it('leaves automatic tests out unless asked', () => {
    expect(all.sessions).toHaveLength(3);
    expect(applyFilter(records, { ...everything, includeTests: true }).sessions).toHaveLength(4);
  });

  it('keeps visits, games and messages in step', () => {
    const french = applyFilter(records, { ...everything, country: 'FR' });
    expect([french.sessions.length, french.plays.length, french.messages.length]).toEqual([1, 1, 0]);
    const stars = applyFilter(records, { ...everything, game: 'stars' });
    expect(stars.sessions.map((entry) => entry.id)).toEqual(['s2']);
    expect(applyFilter(records, { ...everything, from: START + 1 }).sessions.map((entry) => entry.id)).toEqual(['s2']);
  });
});

describe('totals', () => {
  it('counts people, games and buttons', () => {
    expect(totals(all)).toMatchObject({
      visits: 3, visitors: 2, returning: 1, opened: 4, started: 3, completed: 2, unfinished: 1, skipped: 0, completionRate: 2 / 3,
      wishes: 2, averagePlayMs: 1.5 * MINUTE, reactions: 1, messages: 1, copies: 1, shares: 1, saves: 0, replays: 1,
    });
  });

  it('says "nothing" instead of dividing by zero', () => {
    const empty = totals({ sessions: [], plays: [], messages: [] });
    expect(empty.completionRate).toBeNull();
    expect(empty.averagePlayMs).toBeNull();
  });

  it('follows visits from the letter to sharing', () => {
    expect(funnel(all).map((step) => step.count)).toEqual([3, 2, 1, 1]);
  });
});

describe('games and visitors', () => {
  it('reports every game, also the ones nobody opened', () => {
    const reports = perGame(all, ['road', 'stars', 'box']);
    expect(reports.map((report) => report.slug)).toEqual(['road', 'stars', 'box']);
    expect(reports[0]).toMatchObject({ started: 2, completed: 2, replays: 1, topWishes: [{ id: 'road-1', count: 2 }], messages: 1, shares: 1 });
    expect(reports[1]).toMatchObject({ direct: 1, started: 1, unfinished: 1, completionRate: 0, averageMs: null });
    expect(reports[2]).toMatchObject({ started: 0, completionRate: null });
  });

  it('tells the story of one visitor', () => {
    const [ali] = visitorReports(all);
    expect(ali).toMatchObject({ visitor: 'ali', visits: 2, started: 3, completed: 2, differentGames: 2, sameGameAgain: 1, copied: 1, shared: ['share-whatsapp'], reactions: ['love'] });
  });
});

describe('time', () => {
  it('fills quiet hours and days', () => {
    const { step, points } = activity(all, everything.from, everything.to);
    expect(step).toBe('hour');
    expect(points.map((point) => point.visits)).toEqual([2, 1]);
    const later = applyFilter({ ...records, sessions: [...records.sessions, session('s9', 'omar', { at: START + 5 * 24 * 60 * MINUTE })] }, everything);
    expect(activity(later, everything.from, everything.to)).toMatchObject({ step: 'day', points: { length: 6 } });
  });

  it('counts the days of a season from New Year’s Day', () => {
    expect(dayOfSeason(START, 2027)).toBe(-1);
    expect(dayOfSeason(new Date(2027, 0, 3, 1).getTime(), 2027)).toBe(2);
    expect(summarise(2027, records).daily).toEqual({ '-1': 3 });
  });

  it('survives a damaged summary', () => {
    expect(readSummary('{oops')).toBeNull();
    expect(readSummary('{}')).toBeNull();
    expect(readSummary(JSON.stringify(summarise(2027, records)))?.totals.visits).toBe(3);
  });
});

describe('small helpers', () => {
  it('reads the log of a game', () => {
    expect(readLog('chosen:0 copy-wish:71000 broken')).toEqual([{ name: 'chosen', after: 0 }, { name: 'copy-wish', after: 71000 }]);
  });

  it('writes safe spreadsheets', () => {
    expect(toCsv(['text'], [['=1+1'], ['say "hi", ok'], [5]])).toBe('"text"\r\n"\'=1+1"\r\n"say ""hi"", ok"\r\n"5"');
  });

  it.each([[' =1+1', "' =1+1"], ['\n=1+1', "'\n=1+1"], ['＝1+1', "'＝1+1"], ['hello;=1+1', 'hello,=1+1'], ['Happy; new year', 'Happy; new year']])('makes a hidden formula harmless: %j', (typed, saved) => {
    expect(toCsv(['text'], [[typed]])).toBe(`"text"\r\n"${saved}"`);
  });

  it.each([['https://t.co/abc', 'x'], ['https://x.com/', 'x'], ['android-app://com.twitter.android/', 'x'], ['https://www.pinterest.com/', 'website'], ['https://www.reddit.com/', 'website'], ['https://www.netflix.com/', 'website'], ['https://l.instagram.com/', 'instagram']])('knows where a visit from %s came from', (referrer, source) => {
    expect(describeReferrer(referrer, 'Chrome', 'hasanradi93.github.io')).toBe(source);
  });

  it.each([[0, 1, 1], [3, 3, 1], [79, 80, 20], [730, 800, 200], [12_400, 15_000, 5000]])('chooses round axis numbers for %i', (highest, top, step) => {
    expect(scale(highest)).toEqual({ top, step });
  });
});
