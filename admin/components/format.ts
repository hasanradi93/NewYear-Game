/** Numbers and dates the way people read them, in one place. */
export const number = (value: number): string => value.toLocaleString('en');

export const compact = (value: number): string =>
  value < 10_000 ? number(value) : new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value);

export const percent = (ratio: number | null): string => (ratio === null ? 'none yet' : `${Math.round(ratio * 100)}%`);

export function duration(ms: number | null): string {
  if (ms === null) return 'none yet';
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ${seconds % 60} s`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export const dateTime = (time: number): string =>
  new Date(time).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const day = (time: number): string => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const hour = (time: number): string => new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const regions = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;

export function countryName(code: string): string {
  if (!code || code === 'ZZ') return 'Unknown';
  try {
    return regions?.of(code) ?? code;
  } catch {
    return code;
  }
}

const SOURCES: Record<string, string> = {
  direct: 'Opened directly', internal: 'From another page here', website: 'Another website', app: 'Another app', search: 'Search engine',
  whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', telegram: 'Telegram', tiktok: 'TikTok', x: 'X', linkedin: 'LinkedIn', github: 'GitHub',
};
export const sourceName = (ref: string): string => SOURCES[ref] ?? ref;

const ACTIONS: Record<string, string> = {
  chosen: 'Letter chosen', started: 'Game started', completed: 'Game finished', skipped: 'Asked for the wish', wish: 'Wish shown',
  'copy-wish': 'Wish copied', 'save-card': 'Card downloaded', comment: 'Message sent', 'share-picture': 'Shared the card picture', 'share-more': 'Used the phone’s share menu',
  'copy-year-link': 'Copied the surprise link', 'copy-game-link': 'Copied the game link',
};
export function actionName(name: string): string {
  if (ACTIONS[name]) return ACTIONS[name];
  if (name.startsWith('share-')) return `Pressed share: ${sourceName(name.slice(6))}`;
  if (name.startsWith('react-')) return `Reaction: ${reactionName(name.slice(6))}`;
  return name;
}

const REACTIONS: Record<string, string> = { love: '❤️ I love it', smile: '😊 Made me smile', laugh: '😂 Made me laugh', touched: '🥹 Touched me', party: '🎉 Happy New Year' };
export const reactionName = (id: string): string => REACTIONS[id] ?? id;
