/**
 * GitHub Pages cannot send security headers, so each page carries its own
 * Content-Security-Policy. Player pages allow our own files and the database only.
 */
const PLAYER: Record<string, string[]> = {
  'default-src': ["'none'"],
  'script-src': ["'self'"],
  'style-src': ["'self'"],
  'img-src': ["'self'", 'data:', 'blob:'],
  'font-src': ["'self'"],
  'media-src': ["'self'", 'blob:'],
  'connect-src': ["'self'", 'data:', 'blob:', 'https://firestore.googleapis.com'],
  'manifest-src': ["'self'"],
  'base-uri': ["'none'"],
  'form-action': ["'none'"],
};

const adminPolicy = (authDomain: string): Record<string, string[]> => ({
  ...PLAYER,
  'script-src': ["'self'", 'https://apis.google.com'],
  'img-src': ["'self'", 'data:', 'blob:', 'https://lh3.googleusercontent.com'],
  'connect-src': [
    "'self'",
    'https://firestore.googleapis.com',
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
  ],
  'frame-src': authDomain ? [`https://${authDomain}`] : ["'none'"],
});

export function contentPolicy(kind: 'player' | 'admin', authDomain = ''): string {
  const rules = kind === 'admin' ? adminPolicy(authDomain) : PLAYER;
  const text = Object.entries(rules).map(([name, values]) => `${name} ${values.join(' ')}`).join('; ');
  return `<meta http-equiv="Content-Security-Policy" content="${text}">\n    <meta name="referrer" content="strict-origin-when-cross-origin">`;
}
