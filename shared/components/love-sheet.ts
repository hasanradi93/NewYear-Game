import type { Reaction, Tracker } from '../analytics/tracker';
import { brand } from '../configuration/brand';
import { MESSAGE_LIMIT, NAME_LIMIT } from '../security/sanitize';
import { el } from '../utilities/dom';
import { button } from './button';
import { createSheet, type Sheet } from './sheet';
import { toast } from './toast';

const REACTIONS: { id: Reaction; face: string; label: string }[] = [
  { id: 'love', face: '❤️', label: 'I love it' },
  { id: 'smile', face: '😊', label: 'It made me smile' },
  { id: 'laugh', face: '😂', label: 'It made me laugh' },
  { id: 'touched', face: '🥹', label: 'It touched me' },
  { id: 'party', face: '🎉', label: 'Happy New Year' },
];

/** One tap to react, and an optional message for the author. */
export function createLoveSheet(tracker: Tracker): Sheet {
  const author = brand.author.split(' ')[0] ?? brand.author;
  const faces = REACTIONS.map(({ id, face, label }) =>
    el(
      'button',
      {
        type: 'button',
        class: 'face',
        'aria-label': label,
        'aria-pressed': 'false',
        onclick: async (event: Event) => {
          for (const other of faces) other.setAttribute('aria-pressed', String(other === event.currentTarget));
          const ok = await tracker.react(id);
          toast(ok ? `Thank you! ${author} will see it.` : 'Thank you! It could not be sent right now.');
        },
      },
      face,
    ),
  );

  const message = el('textarea', { rows: 3, maxlength: MESSAGE_LIMIT, dir: 'auto', placeholder: 'A few kind words…' });
  const name = el('input', { type: 'text', maxlength: NAME_LIMIT, dir: 'auto', autocomplete: 'given-name', placeholder: 'You can leave this empty' });
  /** People never see this field. Simple bots fill it in, and their message is dropped. */
  const trap = el('input', { type: 'text', class: 'unseen', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true', name: 'website' });

  const send = button({
    label: 'Send message',
    small: true,
    onPress: async () => {
      if (!message.value.trim()) return message.focus();
      send.disabled = true;
      const answer = trap.value !== '' ? 'sent' : await tracker.comment(message.value, name.value);
      send.disabled = false;
      if (answer === 'failed') return toast('Your message was not sent. Please try again.');
      if (answer === 'enough') return toast('That is all for today. Thank you for so many kind words!');
      message.value = '';
      // The thank-you note lives inside an open sheet and would vanish with it, so the sheet closes first.
      sheet.close();
      toast(`Sent. ${author} says thank you!`);
    },
  });

  const sheet = createSheet(`Send ${author} some love`, [
    ...(tracker.counting ? [el('div', { class: 'faces', role: 'group', 'aria-label': 'Choose a reaction' }, ...faces)] : []),
    el('label', { class: 'field' }, el('span', {}, `Message for ${author} (only ${author} can read it)`), message),
    el('label', { class: 'field' }, el('span', {}, 'Your name'), name),
    trap,
    send,
  ]);
  return sheet;
}
