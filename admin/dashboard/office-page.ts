import { currentYear } from '@shared/configuration/editions';
import { el } from '@shared/utilities/dom';
import { applyFilter, everything, type Filter } from '../analytics/slice';
import { countBy } from '../analytics/per-game';
import { leave } from '../authentication/sign-in';
import { button } from '../components/button';
import { filterBar } from '../components/filter-bar';
import { countryName, hour, number, sourceName } from '../components/format';
import { hideTooltip } from '../components/tooltip';
import { clearCache } from '../data/cache';
import { gamesOf, loadWishes, years } from '../data/catalogue';
import type { Connection } from '../data/connection';
import { createOffice } from '../data/office';
import { isTest, type YearRecords } from '../data/records';
import { loadYear } from '../data/year-store';
import { messages } from '../feedback/messages';
import { games } from './games';
import { overview } from './overview';
import { safekeeping } from './safekeeping';
import type { Section, View } from './view';
import { visitors } from './visitors';
import { years as yearsSection } from './years';

const SECTIONS: readonly Section[] = [overview, games, visitors, messages, yearsSection, safekeeping];
const REFRESH_MS = 5 * 60_000;

/** The dashboard after a successful sign-in. */
export function openOffice(root: HTMLElement, connection: Connection, email: string): { close(): void } {
  const office = createOffice(connection.store, email);
  let year = currentYear;
  let filter: Filter = everything;
  let section: Section = SECTIONS.find((entry) => entry.id === location.hash.slice(1)) ?? overview;
  let records: YearRecords = { sessions: [], plays: [], messages: [] };
  let closed = false;

  const status = el('span', { class: 'quiet', role: 'status' }, 'Loading…');
  const filters = el('div');
  const testLabel = el('span');
  const content = el('main', { class: 'content', id: 'content' });
  const tabs = SECTIONS.map((entry) => button(entry.title, () => open(entry), { pressed: entry === section }));

  const view = (): View => ({
    year, records, filter, office,
    slice: applyFilter(records, filter),
    redraw: draw,
    reload: () => load(true),
    loadOther: (other) => loadYear(connection.store, other),
    forget: (gone) => { records.messages = records.messages.filter((entry) => !gone.includes(entry)); },
  });
  const draw = (): void => {
    hideTooltip();
    const hidden = records.sessions.filter((entry) => isTest(entry.visitor)).length;
    testLabel.textContent = ` Include automatic test visits (${number(hidden)})`;
    content.replaceChildren(section.draw(view()));
  };
  const open = (entry: Section): void => {
    section = entry;
    history.replaceState(null, '', `#${entry.id}`);
    SECTIONS.forEach((other, index) => tabs[index]?.setAttribute('aria-pressed', String(other === entry)));
    draw();
  };

  const drawFilters = (): void => {
    const choices = (values: string[], label: (value: string) => string): { value: string; label: string }[] =>
      countBy(values, (value) => value).map(({ name }) => ({ value: name, label: label(name) }));
    filters.replaceChildren(
      filterBar({
        years, year,
        games: gamesOf(year),
        countries: choices(records.sessions.map((entry) => entry.country), countryName),
        devices: choices(records.sessions.map((entry) => entry.device), (value) => (value === 'desktop' ? 'Computer' : value.charAt(0).toUpperCase() + value.slice(1))),
        sources: choices(records.sessions.map((entry) => entry.ref), sourceName),
        onYear(next) {
          year = next;
          records = { sessions: [], plays: [], messages: [] };
          void load();
        },
        onChange(next) {
          filter = { ...next, includeTests: filter.includeTests };
          draw();
        },
      }, filter).root,
    );
  };

  /** Every five minutes only new records are read. `again` asks for all messages too, in case another computer changed them. */
  async function load(again = false): Promise<void> {
    content.classList.add('content--loading');
    try {
      const isFirst = records.sessions.length === 0;
      [records] = await Promise.all([loadYear(connection.store, year, again ? [] : records.messages), loadWishes(year)]);
      if (closed) return;
      status.textContent = `Updated ${hour(Date.now())}`;
      if (isFirst) drawFilters();
      draw();
    } catch (error) {
      console.warn('Loading failed', error);
      // The database ends every sign-in after 12 hours. Back to the door instead of an endless "trying again".
      if ((error as { code?: string }).code === 'permission-denied') return exit();
      status.textContent = 'Could not load. Trying again soon.';
    }
    content.classList.remove('content--loading');
  }

  const tests = el('input', { type: 'checkbox', onchange: () => { filter = { ...filter, includeTests: tests.checked }; draw(); } });
  const exit = async (): Promise<void> => {
    await clearCache();
    await leave(connection);
  };
  root.replaceChildren(
    el('header', { class: 'top' }, el('h1', {}, 'The post office'), el('div', { class: 'row' }, status, button('Refresh', () => void load(true)), button('Sign out', () => void exit()))),
    el('nav', { class: 'tabs', 'aria-label': 'Sections' }, ...tabs),
    filters,
    content,
    el('footer', { class: 'bottom' }, el('label', {}, tests, testLabel), el('span', { class: 'quiet' }, `Signed in as ${email}`)),
  );
  void load();
  void office.note('sign-in', navigator.userAgent.slice(0, 200)).catch(() => undefined);
  const timer = window.setInterval(() => document.visibilityState === 'visible' && section === overview && void load(), REFRESH_MS);
  return {
    close() {
      closed = true;
      window.clearInterval(timer);
      hideTooltip();
    },
  };
}
