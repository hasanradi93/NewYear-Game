import { isQa } from '../utilities/device';
import { readStored, removeStored, writeStored } from '../utilities/storage';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/** A long random id. It says nothing about the person or the device. */
export function randomId(length = 20): string {
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (value) => ALPHABET[value % ALPHABET.length]).join('');
}

export interface Visitor {
  readonly id: string;
  /** 1 on the first visit, 2 on the second, and so on. */
  readonly visit: number;
}

/** Test visits, and browsers that are driven by a program, carry a "qa" id. The dashboard leaves them out. */
export function recogniseVisitor(): Visitor {
  const known = readStored<Visitor | null>('visitor', null);
  const visitor = {
    id: known?.id ?? (isQa() || navigator.webdriver ? `qa${randomId(18)}` : randomId()),
    visit: Math.min((known?.visit ?? 0) + 1, 9999),
  };
  writeStored('visitor', visitor);
  return visitor;
}

export const forgetVisitor = (): void => removeStored('visitor');

export const setCounting = (allowed: boolean): void => {
  writeStored('counting', allowed);
  if (!allowed) forgetVisitor();
};

/** Counting is off when the player says so, here or in the browser's privacy settings. */
export function countingAllowed(): boolean {
  const choice = readStored<boolean | null>('counting', null);
  if (choice !== null) return choice;
  const settings = navigator as Navigator & { globalPrivacyControl?: boolean };
  return !(settings.globalPrivacyControl === true || navigator.doNotTrack === '1');
}
