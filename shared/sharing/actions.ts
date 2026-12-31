/** Everything a player can do with a finished card. */
/** The last entry is how Android marks the browser inside any other app. */
const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|Snapchat|musical_ly|BytedanceWebview|TikTok|MicroMessenger|Line\/|; wv\)/i;

/** Browsers inside other apps usually cannot download files, but they can press and hold a picture. */
export const isInAppBrowser = (agent = navigator.userAgent): boolean => IN_APP.test(agent);

const isAppleMobile = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyWithSelection(text);
  }
}

function copyWithSelection(text: string): boolean {
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.className = 'unseen';
  const parent = document.querySelector('dialog[open]') ?? document.body;
  parent.append(field);
  field.select();
  field.setSelectionRange(0, text.length);
  let done = false;
  try {
    done = document.execCommand('copy');
  } catch {
    done = false;
  }
  field.remove();
  return done;
}

const asFile = (blob: Blob, name: string): File => new File([blob], name, { type: blob.type });

export function canShareFiles(blob: Blob): boolean {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [asFile(blob, 'card.jpg')] });
  } catch {
    return false;
  }
}

export const canShareLinks = (): boolean => typeof navigator.share === 'function';

export type ShareResult = 'shared' | 'cancelled' | 'failed';

async function share(data: ShareData): Promise<ShareResult> {
  try {
    await navigator.share(data);
    return 'shared';
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

export const shareCard = (blob: Blob, name: string, text: string): Promise<ShareResult> =>
  share({ files: [asFile(blob, name)], text });

export const shareLink = (text: string, url: string): Promise<ShareResult> => share({ text, url });

/** `hold`: this browser cannot save files, so the player presses and holds the picture. */
export type SaveResult = 'download' | 'shared' | 'hold' | 'cancelled';

/** Save the card to the device in the way that works best there. */
export async function saveCard(blob: Blob, name: string): Promise<SaveResult> {
  if (isInAppBrowser()) return 'hold';
  if (isAppleMobile() && canShareFiles(blob)) {
    const result = await share({ files: [asFile(blob, name)] });
    return result === 'failed' ? 'hold' : result;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'download';
}

export type Channel = 'whatsapp' | 'telegram' | 'facebook' | 'x' | 'email';

export function channelLink(channel: Channel, text: string, url: string): string {
  const t = encodeURIComponent(text);
  const u = encodeURIComponent(url);
  switch (channel) {
    case 'whatsapp':
      return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
    case 'telegram':
      return `https://t.me/share/url?url=${u}&text=${t}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
    case 'x':
      return `https://x.com/intent/post?text=${t}&url=${u}`;
    case 'email':
      return `mailto:?subject=${encodeURIComponent('A little New Year surprise for you')}&body=${encodeURIComponent(`${text}\n\n${url}`)}`;
  }
}
