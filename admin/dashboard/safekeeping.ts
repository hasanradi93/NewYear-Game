import { retentionMonths } from '@shared/configuration/backend';
import { el } from '@shared/utilities/dom';
import { summarise } from '../analytics/year-summary';
import { button } from '../components/button';
import { card } from '../components/card';
import { dateTime, number } from '../components/format';
import { table } from '../components/table';
import { download } from '../data/csv';
import { exports, type ExportName } from '../data/exports';
import type { DiaryEntry } from '../data/office';
import type { Section, View } from './view';

function monthsAgo(months: number): number {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date.getTime();
}

function exportCard({ year, slice, office }: View): HTMLElement {
  const save = (name: ExportName) => (): void => {
    download(`new-year-${year}-${name}.csv`, exports[name].build(year, slice));
    void office.note('export', `${name} of ${year}`);
  };
  return card(
    { title: 'Export', note: 'CSV files for Excel or Google Sheets. They follow the filters above.' },
    el('div', { class: 'row' }, ...(Object.keys(exports) as ExportName[]).map((name) => button(exports[name].label, save(name)))),
  );
}

function collectingCard({ year, office }: View): HTMLElement {
  const holder = el('div', { class: 'row' }, el('span', { class: 'quiet' }, 'Checking…'));
  const change = (open: boolean): HTMLButtonElement => button(open ? 'Start counting again' : 'Pause counting', async () => {
    await office.setCollecting(year, open);
    show(open);
  });
  const show = (open: boolean): void =>
    holder.replaceChildren(el('p', {}, open ? `Visits to the ${year} edition are being counted.` : `Counting is paused for ${year}. The games still work.`), change(!open));
  // The brake must stay in reach, even when the database no longer answers questions.
  const unknown = (): void => holder.replaceChildren(el('p', { class: 'quiet' }, 'The database did not answer. You can still try to pause. If that fails too, use the emergency switch in SECURITY.md.'), change(false));
  office.isCollecting(year).then(show).catch(unknown);
  return card({ title: 'Counting', note: 'Pause it if someone floods the statistics.' }, holder);
}

function retentionCard(view: View): HTMLElement {
  const before = monthsAgo(retentionMonths);
  const old = view.records.sessions.filter((session) => session.at < before).length;
  const status = el('p', { role: 'status' }, old > 0 ? `${number(old)} visits are older than ${retentionMonths} months. Please clean up.` : `No visit is older than ${retentionMonths} months.`);
  const keep = button('Store the year summary', async () => {
    await view.office.saveArchive(view.year, JSON.stringify(summarise(view.year, view.records)));
    status.textContent = `The summary of ${view.year} is stored and stays available for comparisons.`;
  });
  const clean = button('Delete old visits', async () => {
    if (!window.confirm(`Delete single visits of ${view.year} from before ${dateTime(before)}? The stored summary stays.`)) return;
    const removed = await view.office.cleanUp(view.year, 0, before, (done) => { status.textContent = `${number(done)} records deleted…`; });
    status.textContent = `${number(removed)} records deleted.`;
    await view.reload();
  }, { kind: 'danger', disabled: old === 0 });
  return card({ title: 'Keeping and deleting', note: `The privacy page promises that single visits are deleted after ${retentionMonths} months.` }, status, el('div', { class: 'row' }, keep, clean));
}

/** The page is drawn again after a clean-up, so the result is remembered here. */
let lastCleanUp = '';

/** After an attack: remove everything that arrived in a certain time. */
function floodCard(view: View): HTMLElement {
  const local = (time: number): string => new Date(time - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  const from = el('input', { type: 'datetime-local', value: local(Date.now() - 3_600_000) });
  const to = el('input', { type: 'datetime-local', value: local(Date.now() + 60_000) });
  const status = el('p', { role: 'status' }, lastCleanUp);
  const clean = button('Delete this time', async () => {
    const [start, end] = [new Date(from.value).getTime(), new Date(to.value).getTime()];
    if (!(start < end)) { status.textContent = 'The first time must be before the second.'; return; }
    if (!window.confirm(`Delete ALL visits, plays and messages of ${view.year} from ${dateTime(start)} to ${dateTime(end)}? Real ones too.`)) return;
    const removed = await view.office.cleanUp(view.year, start, end, (done) => { status.textContent = `${number(done)} records deleted…`; });
    lastCleanUp = `Last clean-up: ${number(removed)} records deleted.`;
    await view.reload();
  }, { kind: 'danger' });
  return card({ title: 'After a flood', note: 'Pause counting first. Then delete everything that arrived in this time.' }, el('div', { class: 'row' }, el('label', {}, 'From ', from), el('label', {}, 'To ', to), clean), status);
}

function diaryCard({ office }: View): HTMLElement {
  const holder = el('div', {}, el('p', { class: 'quiet' }, 'Loading…'));
  const show = (entries: DiaryEntry[]): void => holder.replaceChildren(table({
    caption: 'Diary', pageSize: 15, rows: entries,
    columns: [
      { title: 'Time', text: (entry) => dateTime(entry.at) },
      { title: 'What', text: (entry) => entry.what },
      { title: 'Details', text: (entry) => entry.detail, wrap: true },
    ],
  }));
  office.diary().then(show).catch(() => holder.replaceChildren(el('p', { class: 'quiet' }, 'The diary could not be loaded.')));
  return card({ title: 'Diary', note: 'What was changed with this dashboard. Nobody can change or delete an entry.', wide: true }, holder);
}

export const safekeeping: Section = {
  id: 'data',
  title: 'Data and safety',
  draw: (view) => el('div', { class: 'grid' }, exportCard(view), collectingCard(view), retentionCard(view), floodCard(view), diaryCard(view)),
};
