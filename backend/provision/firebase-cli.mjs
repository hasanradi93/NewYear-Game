// Borrows the signed-in session of the official Firebase CLI. Passwords, keys and tokens are never read, shown or saved here.
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const globalModules = execSync('npm root -g', { encoding: 'utf8' }).trim();
const load = createRequire(join(globalModules, 'firebase-tools', 'package.json'));

const { requireAuth } = load('./lib/requireAuth');
const { getGlobalDefaultAccount, setActiveAccount } = load('./lib/auth');
const { Client } = load('./lib/apiv2');
const { ensure } = load('./lib/ensureApiEnabled');
const auth = load('./lib/gcp/auth');

/** The only Google services the public web key may talk to. */
const KEY_SERVICES = ['identitytoolkit.googleapis.com', 'securetoken.googleapis.com', 'firestore.googleapis.com', 'firebase.googleapis.com', 'firebaseappcheck.googleapis.com'];

/** Sign in with the CLI session and return small helpers for one project. */
export async function connect(project) {
  const account = getGlobalDefaultAccount();
  if (!account) throw new Error('Run "firebase login" first.');
  const options = { project, projectId: project, cwd: process.cwd() };
  setActiveAccount(options, account);
  await requireAuth(options);
  const store = new Client({ urlPrefix: 'https://firestore.googleapis.com', apiVersion: 'v1', auth: true });
  const documents = `/projects/${project}/databases/(default)/documents`;

  const encode = (value) => {
    if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
    if (typeof value === 'boolean') return { booleanValue: value };
    if (typeof value === 'number') return { integerValue: String(value) };
    if (value instanceof Date) return { timestampValue: value.toISOString() };
    return { stringValue: String(value) };
  };

  return {
    /** Create a record or change only the given fields. */
    async save(path, fields) {
      const mask = Object.keys(fields).map((name) => `updateMask.fieldPaths=${name}`).join('&');
      const body = { fields: Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, encode(value)])) };
      await store.patch(`${documents}/${path}?${mask}`, body);
    },
    async exists(path) {
      const response = await store.get(`${documents}/${path}`, { resolveOnHTTPError: true });
      return response.status === 200;
    },
    async list(collection, limit = 300) {
      const response = await store.get(`${documents}/${collection}`, { queryParams: { pageSize: String(limit) } });
      return response.body.documents ?? [];
    },
    /** Every record of a collection, page by page. */
    async listAll(collection) {
      const found = [];
      for (let pageToken = ''; ;) {
        const response = await store.get(`${documents}/${collection}`, { queryParams: { pageSize: '300', ...(pageToken && { pageToken }) } });
        found.push(...(response.body.documents ?? []));
        pageToken = response.body.nextPageToken;
        if (!pageToken) return found;
      }
    },
    remove: (name) => store.delete(`/${name}`),
    /** Make the public web key useless on any other website, and return it. */
    async lockWebKey(websites) {
      await ensure(project, 'https://apikeys.googleapis.com', 'keys', true);
      const keys = new Client({ urlPrefix: 'https://apikeys.googleapis.com', apiVersion: 'v2', auth: true });
      const found = await keys.get(`/projects/${project}/locations/global/keys`);
      const [key] = found.body.keys ?? [];
      if (!key) throw new Error('The project has no web key yet. Create a web app first: firebase apps:create WEB');
      const restrictions = {
        browserKeyRestrictions: { allowedReferrers: websites.map((site) => `https://${site}/*`) },
        apiTargets: KEY_SERVICES.map((service) => ({ service })),
      };
      await keys.patch(`/${key.name}?updateMask=restrictions`, { restrictions });
      const secret = await keys.get(`/${key.name}/keyString`);
      return secret.body.keyString;
    },
    setDomains: (domains) => auth.updateAuthDomains(project, domains),
  };
}
