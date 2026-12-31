import { beforeEach, expect, test, vi } from 'vitest';
import { recogniseVisitor } from './identity';

const kept = vi.hoisted(() => new Map<string, unknown>());
vi.mock('../utilities/device', () => ({ isQa: () => false }));
vi.mock('../utilities/storage', () => ({
  readStored: (name: string, other: unknown) => kept.get(name) ?? other,
  writeStored: (name: string, value: unknown) => kept.set(name, value),
  removeStored: (name: string) => kept.delete(name),
}));

beforeEach(() => {
  kept.clear();
  vi.stubGlobal('navigator', { webdriver: false });
});

test('a person gets a random id, and the visits are counted', () => {
  const first = recogniseVisitor();
  expect(first.id).toMatch(/^[A-Za-z0-9]{20}$/);
  expect(recogniseVisitor()).toEqual({ id: first.id, visit: 2 });
});

test('a browser that is driven by a program is marked as a test', () => {
  vi.stubGlobal('navigator', { webdriver: true });
  expect(recogniseVisitor().id).toMatch(/^qa[A-Za-z0-9]{18}$/);
});
