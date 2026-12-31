import { el } from '@shared/utilities/dom';
import { button } from '../components/button';
import { card } from '../components/card';
import { countryName, dateTime } from '../components/format';
import { gameTitle } from '../data/catalogue';
import type { Message, MessageStatus } from '../data/records';
import { shortId } from '../dashboard/visitors';
import type { Section, View } from '../dashboard/view';

const GROUPS: { status: MessageStatus | 'all'; label: string }[] = [
  { status: 'all', label: 'All' },
  { status: 'new', label: 'New' },
  { status: 'favourite', label: 'Favourites' },
  { status: 'hidden', label: 'Hidden' },
];

const PAGE = 50;
let group: MessageStatus | 'all' = 'all';
let amount = PAGE;

function entry(message: Message, view: View): HTMLElement {
  const country = view.records.sessions.find((session) => session.id === message.session)?.country;
  const mark = (status: MessageStatus) => async (): Promise<void> => {
    await view.office.setStatus(view.year, message, status);
    message.status = status;
    view.redraw();
  };
  const remove = async (): Promise<void> => {
    if (!window.confirm('Delete this message forever?')) return;
    await view.office.deleteMessages(view.year, [message]);
    view.forget([message]);
    view.redraw();
  };
  const facts = [dateTime(message.at), gameTitle(view.year, message.game), country ? countryName(country) : null, message.visitor.startsWith('guest') ? 'Not counted' : shortId(message.visitor)];
  return el(
    'li',
    { class: `message message--${message.status}` },
    // Written by visitors: always added as text, so it can never run as code.
    el('blockquote', { dir: 'auto' }, message.text),
    el('p', { class: 'message__from', dir: 'auto' }, message.name || 'No name'),
    el('p', { class: 'quiet' }, facts.filter(Boolean).join(' · ')),
    el(
      'div',
      { class: 'row' },
      message.status === 'new' ? button('Mark as read', mark('read')) : null,
      message.status === 'favourite' ? button('Not a favourite', mark('read')) : button('Favourite', mark('favourite')),
      message.status === 'hidden' ? button('Show again', mark('read')) : button('Hide', mark('hidden')),
      button('Delete', remove, { kind: 'danger' }),
    ),
  );
}

export const messages: Section = {
  id: 'messages',
  title: 'Messages',
  draw(view) {
    const all = [...view.slice.messages].sort((a, b) => b.at - a.at);
    const shown = all.filter((message) => (group === 'all' ? message.status !== 'hidden' : message.status === group));
    const choose = (status: MessageStatus | 'all') => (): void => {
      group = status;
      amount = PAGE;
      view.redraw();
    };
    const visible = shown.slice(0, amount);
    const more = (): void => {
      amount += PAGE;
      view.redraw();
    };
    const removeShown = async (): Promise<void> => {
      if (!window.confirm(`Delete these ${visible.length} messages forever?`)) return;
      await view.office.deleteMessages(view.year, visible);
      view.forget(visible);
      view.redraw();
    };
    return el(
      'div',
      { class: 'grid' },
      card(
        { title: 'Messages for you', note: 'Only you can read these.', wide: true },
        el('div', { class: 'row' }, ...GROUPS.map(({ status, label }) => button(label, choose(status), { pressed: group === status }))),
        shown.length > 0 ? el('ul', { class: 'messages' }, ...visible.map((message) => entry(message, view))) : el('p', { class: 'quiet' }, 'No messages here yet.'),
        el(
          'div',
          { class: 'row' },
          shown.length > visible.length ? button(`Show more (${shown.length - visible.length})`, more) : null,
          visible.length > 1 ? button(`Delete all ${visible.length} shown`, removeShown, { kind: 'danger' }) : null,
        ),
      ),
    );
  },
};
