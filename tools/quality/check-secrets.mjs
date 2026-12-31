// Stops private keys, tokens and personal addresses from reaching the public repository. Usage: npm run check:secrets
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const RULES = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Google API key', /AIza[0-9A-Za-z_-]{35}/],
  ['Google access token', /ya29\.[0-9A-Za-z_-]{20,}/],
  ['Google refresh token', /1\/\/0[0-9A-Za-z_-]{30,}/],
  ['GitHub token', /(gh[pousr]_[0-9A-Za-z]{30,}|github_pat_[0-9A-Za-z_]{30,})/],
  ['AWS key', /AKIA[0-9A-Z]{16}/],
  ['Slack token', /xox[abprs]-[0-9A-Za-z-]{10,}/],
  ['service account file', /"type":\s*"service_account"/],
  ['password in code', /(password|passwd|secret)\s*[:=]\s*['"][^'"\s]{6,}['"]/i],
  // Addresses in documentation must use example.com. GitHub's own no-reply addresses are public by design.
  ['e-mail address', /[a-z0-9._%+-]+@(?!example\.(com|org)|users\.noreply\.github\.com|anthropic\.com)[a-z0-9-]+\.(com|org|net|tech|io)\b/i],
];
const BINARY = /\.(webp|jpg|jpeg|png|gif|mp4|webm|woff2|ttf|glb|ico|mp3|ogg)$/i;
/** Files that name addresses on purpose: font licences and the package list. */
const EXCEPT = [/package-lock\.json$/, /OFL.*\.txt$/i, /^tools\/quality\/check-secrets\.mjs$/];

const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter((file) => file && !BINARY.test(file) && !EXCEPT.some((rule) => rule.test(file)));
let found = 0;
for (const file of files) {
  let text = '';
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue; // Deleted, but not committed yet.
  }
  text.split('\n').forEach((line, index) => {
    for (const [name, rule] of RULES) {
      if (!rule.test(line)) continue;
      found += 1;
      console.error(`${file}:${index + 1} looks like a ${name}`);
    }
  });
}
console.log(`${files.length} files checked, ${found} problems`);
process.exit(found > 0 ? 1 : 0);
