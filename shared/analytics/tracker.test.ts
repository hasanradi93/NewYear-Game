import { beforeEach, expect, test, vi } from 'vitest';
import { commit, type Write } from './firestore-rest';
import { createTracker } from './tracker';

vi.mock('../configuration/backend', () => ({ backendReady: true }));
vi.mock('./country', () => ({ estimateCountry: async () => 'LB' }));
vi.mock('./environment', () => ({ describeEnvironment: () => ({}) }));
vi.mock('./firestore-rest', () => ({ commit: vi.fn() }));
vi.mock('./identity', () => ({
  countingAllowed: () => true,
  randomId: (length = 20) => 'a'.repeat(length),
  recogniseVisitor: () => ({ id: 'b'.repeat(20), visit: 1 }),
}));

const sent = vi.mocked(commit);
/** The places in the letter box that were used, in order. */
const places = (): (string | undefined)[] =>
  sent.mock.calls.flatMap(([writes]) => writes.map((write: Write) => write.path)).filter((path) => path.includes('/comments/')).map((path) => path.split('_')[1]);

beforeEach(() => {
  vi.stubGlobal('document', { addEventListener: () => undefined, visibilityState: 'visible' });
  vi.stubGlobal('window', { addEventListener: () => undefined, clearTimeout, setTimeout: () => 0 });
  sent.mockReset().mockImplementation(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    return 200;
  });
});

test('messages sent quickly one after the other all arrive, and the sixth gets the friendly answer', async () => {
  const tracker = createTracker(2027);
  const answers = await Promise.all([1, 2, 3, 4, 5, 6].map((count) => tracker.comment(`Hello ${count}`, 'Lina')));
  expect(answers).toEqual(['sent', 'sent', 'sent', 'sent', 'sent', 'enough']);
  expect(places()).toEqual(['0', '1', '2', '3', '4']);
});

test('a message that was lost does not use up a place and does not stop the next one', async () => {
  const tracker = createTracker(2027);
  sent.mockResolvedValue(0);
  expect(await tracker.comment('Hello', '')).toBe('failed');
  sent.mockResolvedValue(200);
  expect(await tracker.comment('Hello', '')).toBe('sent');
  expect(places()).toEqual(['0', '0']);
});
