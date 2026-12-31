/**
 * Records already read once are kept in this browser, so opening the dashboard again only asks the
 * database for what is new. Signing out erases everything.
 */
const NAME = 'newyear-office';
const STORE = 'years';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('The browser storage is not available'));
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const database = await open().catch(() => null);
  if (!database) return undefined;
  return new Promise((resolve) => {
    const request = work(database.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(undefined);
  }).then((result) => {
    database.close();
    return result as T | undefined;
  });
}

export const readCache = <T>(key: string): Promise<T | undefined> => run<T>('readonly', (store) => store.get(key) as IDBRequest<T>);
export const writeCache = (key: string, value: unknown): Promise<unknown> => run('readwrite', (store) => store.put(value, key));
export const clearCache = (): Promise<unknown> => run('readwrite', (store) => store.clear());
