import { NAME_LIMIT, cleanName } from '../security/sanitize';
import { canShareFiles, canShareLinks, channelLink, copyText, shareCard, shareLink, type Channel } from '../sharing/actions';
import { editionLink, gameLink, type Names } from '../sharing/links';
import { createBlobPicture } from '../utilities/blob-picture';
import { el } from '../utilities/dom';
import { button, textButton } from './button';
import { icon } from './icons';
import { createSheet, type Sheet } from './sheet';
import { toast } from './toast';

export interface ShareSheetOptions {
  year: number;
  slug: string;
  names: Names;
  /** The card with these names on it. */
  card(names: Names): Promise<Blob>;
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
  let names = options.names;
  let timer = 0;
  const preview = el('img', { class: 'share-names__card', alt: '', width: 1080, height: 1350 });
  const picture = createBlobPicture(preview);
  const show = (): void => {
    window.clearTimeout(timer);
    timer = 0;
    options.onNames(names);
    void picture.show(options.card(names));
  };
  const type = (change: Partial<Names>): void => {
    names = { ...names, ...change };
    window.clearTimeout(timer);
    timer = window.setTimeout(show, 350);
  };

  const invitation = (): string => {
    const hello = names.to ? `${names.to}, ` : '';
    return `${hello}I have a little New Year surprise for you 🎁\nPlay for one minute and find your wish for ${options.year}:`;
  };
  const surprise = (): string => editionLink(options.year, names);
  const sameGame = (): string => gameLink(options.year, options.slug, names);

  const open = (channel: Channel): void => {
    options.onAction(`share-${channel}`);
    window.open(channelLink(channel, invitation(), surprise()), '_blank', 'noopener');
  };
  /** Where copying is blocked, the link appears here, ready to be copied by hand. */
  const link = el('input', { class: 'link-text', type: 'text', readonly: true, hidden: true, 'aria-label': 'Link' });
  const copy = async (text: string, action: string): Promise<void> => {
    const done = await copyText(text);
    link.hidden = done;
    if (done) {
      options.onAction(action);
      return toast('Link copied');
    }
    link.value = text;
    link.focus();
    link.select();
    toast('Press and hold the link to copy it.');
  };

  const pictureButton = button({
    label: 'Send the card picture',
    icon: 'share',
    look: 'paper',
    small: true,
    onPress: async () => {
      const result = await shareCard(await options.card(names), `new-year-${options.year}.jpg`, `${invitation()}\n${surprise()}`);
      if (result === 'shared') options.onAction('share-picture');
      if (result === 'failed') toast('This browser cannot send pictures. Save it first.');
    },
  });
  pictureButton.hidden = true;
  options.card(names).then((blob) => { pictureButton.hidden = !canShareFiles(blob); }).catch(() => undefined);

  const more = canShareLinks()
    ? textButton('More apps', async () => {
        const result = await shareLink(invitation(), surprise());
        if (result === 'shared') options.onAction('share-more');
      })
    : null;

  const content = [
    el('p', { class: 'sheet__lead' }, 'Add names. They appear on the letter and on the card.'),
    el(
      'div',
      { class: 'share-names' },
      nameField('To', names.to, 'Their name', (value) => type({ to: cleanName(value) })),
      nameField('From', names.from, 'Your name', (value) => type({ from: cleanName(value) })),
      preview,
    ),
    button({ label: 'Send on WhatsApp', icon: 'whatsapp', onPress: () => open('whatsapp') }),
    pictureButton,
    el(
      'div',
      { class: 'link-list' },
      el('button', { type: 'button', onclick: () => copy(surprise(), 'copy-year-link') }, icon('link'), 'Copy link to a surprise game'),
      el('button', { type: 'button', onclick: () => copy(sameGame(), 'copy-game-link') }, icon('link'), 'Copy link to this game'),
      link,
    ),
    el('div', { class: 'channel-row' }, ...OTHERS.map(({ channel, label }) => textButton(label, () => open(channel))), more),
  ];
  const sheet = createSheet('Send some New Year magic', content, () => {
    if (timer) show();
    picture.destroy();
  });
  sheet.root.classList.add('sheet--share');
  void picture.show(options.card(names));
  return sheet;
}
