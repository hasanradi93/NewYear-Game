import { NAME_LIMIT } from '../security/sanitize';
import { canShareFiles, canShareLinks, channelLink, copyText, shareCard, shareLink, type Channel } from '../sharing/actions';
import { editionLink, gameLink, type Names } from '../sharing/links';
import { el } from '../utilities/dom';
import { button, textButton } from './button';
import { icon } from './icons';
import { createSheet, type Sheet } from './sheet';
import { toast } from './toast';

export interface ShareSheetOptions {
  year: number;
  slug: string;
  wish: string;
  names: Names;
  card(): Promise<Blob>;
  onNames(names: Names): void;
  onAction(name: string): void;
}

const OTHERS: { channel: Channel; label: string }[] = [
  { channel: 'telegram', label: 'Telegram' },
  { channel: 'facebook', label: 'Facebook' },
  { channel: 'x', label: 'X' },
  { channel: 'email', label: 'Email' },
];

const nameField = (label: string, value: string, placeholder: string, onInput: (value: string) => void): HTMLElement => {
  const input = el('input', { type: 'text', value, placeholder, maxlength: NAME_LIMIT, autocomplete: 'off', autocapitalize: 'words', dir: 'auto', enterkeyhint: 'done' });
  input.addEventListener('input', () => onInput(input.value));
  return el('label', { class: 'field' }, el('span', {}, label), input);
};

/** Make the card personal, then send it. */
export function createShareSheet(options: ShareSheetOptions): Sheet {
  const typed = { to: options.names.to, from: options.names.from };
  let timer = 0;
  const update = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => options.onNames(typed), 350);
  };

  const invitation = (): string => {
    const hello = typed.to ? `${typed.to}, ` : '';
    return `${hello}I have a little New Year surprise for you 🎁\nPlay for one minute and find your wish for ${options.year}:`;
  };
  const surprise = (): string => editionLink(options.year, typed);
  const sameGame = (): string => gameLink(options.year, options.slug, typed);

  const open = (channel: Channel): void => {
    options.onAction(`share-${channel}`);
    window.open(channelLink(channel, invitation(), surprise()), '_blank', 'noopener');
  };
  const copy = async (text: string, action: string, done: string): Promise<void> => {
    const ok = await copyText(text);
    if (ok) options.onAction(action);
    toast(ok ? done : 'Copying is blocked here. Press and hold to copy.');
  };

  const pictureButton = button({
    label: 'Send the card picture',
    icon: 'share',
    look: 'paper',
    small: true,
    onPress: async () => {
      const result = await shareCard(await options.card(), `new-year-${options.year}.jpg`, `${invitation()}\n${surprise()}`);
      if (result === 'shared') options.onAction('share-picture');
      if (result === 'failed') toast('This browser cannot send pictures. Save it first.');
    },
  });
  pictureButton.hidden = true;
  options.card().then((blob) => { pictureButton.hidden = !canShareFiles(blob); }).catch(() => undefined);

  const more = canShareLinks()
    ? textButton('More apps', async () => {
        const result = await shareLink(invitation(), surprise());
        if (result === 'shared') options.onAction('share-more');
      })
    : null;

  const content = [
    el('p', { class: 'sheet__lead' }, 'Add names and the letter opens just for them.'),
    el(
      'div',
      { class: 'field-row' },
      nameField('To', typed.to, 'Their name', (value) => { typed.to = value; update(); }),
      nameField('From', typed.from, 'Your name', (value) => { typed.from = value; update(); }),
    ),
    button({ label: 'Send on WhatsApp', icon: 'whatsapp', onPress: () => open('whatsapp') }),
    pictureButton,
    el(
      'div',
      { class: 'link-list' },
      el('button', { type: 'button', onclick: () => copy(surprise(), 'copy-year-link', 'Link copied') }, icon('link'), 'Copy link to a surprise game'),
      el('button', { type: 'button', onclick: () => copy(sameGame(), 'copy-game-link', 'Link copied') }, icon('link'), 'Copy link to this game'),
    ),
    el('div', { class: 'channel-row' }, ...OTHERS.map(({ channel, label }) => textButton(label, () => open(channel))), more),
  ];
  const sheet = createSheet('Send some New Year magic', content);
  sheet.root.classList.add('sheet--share');
  return sheet;
}
