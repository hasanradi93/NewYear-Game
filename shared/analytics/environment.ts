/** General facts about the visit. Nothing here can identify a person. */
export interface Environment {
  device: 'phone' | 'tablet' | 'desktop';
  browser: string;
  os: string;
  lang: string;
  ref: string;
}

const BROWSERS: [RegExp, string][] = [
  [/Instagram/i, 'Instagram'],
  [/FBAN|FBAV|FB_IAB/i, 'Facebook'],
  [/WhatsApp/i, 'WhatsApp'],
  [/TikTok|musical_ly|Bytedance/i, 'TikTok'],
  [/Snapchat/i, 'Snapchat'],
  [/SamsungBrowser/i, 'Samsung Internet'],
  [/EdgA?\/|EdgiOS/i, 'Edge'],
  [/OPR\/|OPT\/|Opera/i, 'Opera'],
  [/FxiOS|Firefox/i, 'Firefox'],
  [/CriOS|Chrome|Chromium/i, 'Chrome'],
  [/Safari/i, 'Safari'],
];

const SYSTEMS: [RegExp, string][] = [
  [/iPhone|iPad|iPod/i, 'iOS'],
  [/Android/i, 'Android'],
  [/Windows/i, 'Windows'],
  [/CrOS/i, 'ChromeOS'],
  [/Mac OS X|Macintosh/i, 'macOS'],
  [/Linux/i, 'Linux'],
];

const REFERRERS: [RegExp, string][] = [
  [/whatsapp/i, 'whatsapp'],
  [/instagram/i, 'instagram'],
  [/facebook|fb\.|messenger/i, 'facebook'],
  [/t\.me|telegram/i, 'telegram'],
  [/tiktok/i, 'tiktok'],
  [/twitter|(^|[/.])(t\.co|x\.com)([/:]|$)/i, 'x'],
  [/linkedin|lnkd/i, 'linkedin'],
  [/google|bing|duckduckgo|yahoo/i, 'search'],
  [/github/i, 'github'],
];

const find = (list: [RegExp, string][], text: string, fallback: string): string =>
  list.find(([pattern]) => pattern.test(text))?.[1] ?? fallback;

export function describeReferrer(referrer: string, browser: string, ownHost: string): string {
  if (!referrer) return ['Instagram', 'Facebook', 'WhatsApp', 'TikTok'].includes(browser) ? browser.toLowerCase() : 'direct';
  if (/^android-app:/.test(referrer)) return find(REFERRERS, referrer, 'app');
  try {
    const { host } = new URL(referrer);
    return host === ownHost ? 'internal' : find(REFERRERS, host, 'website');
  } catch {
    return 'website';
  }
}

export function describeEnvironment(agent = navigator.userAgent, touchPoints = navigator.maxTouchPoints): Environment {
  const tabletPretendingMac = /Macintosh/.test(agent) && touchPoints > 1;
  const os = tabletPretendingMac ? 'iOS' : find(SYSTEMS, agent, 'Other');
  const tablet = tabletPretendingMac || /iPad|Tablet/i.test(agent) || (/Android/i.test(agent) && !/Mobile/i.test(agent));
  const phone = !tablet && /iPhone|iPod|Android|Mobile/i.test(agent);
  const browser = find(BROWSERS, agent, 'Other');
  return {
    device: tablet ? 'tablet' : phone ? 'phone' : 'desktop',
    browser,
    os,
    lang: (navigator.language || 'en').slice(0, 2).toLowerCase().replace(/[^a-z]/g, '') || 'en',
    ref: describeReferrer(document.referrer, browser, window.location.host),
  };
}
