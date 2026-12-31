import { describe, expect, it } from 'vitest';
import { KEEP, planFiles } from './older-files';

const now = 1_800_000_000_000;

describe('files of earlier versions', () => {
  it('stay when a new version is published', () => {
    const plan = planFiles({ newest: ['main-a1.js', 'logo-x.webp'], older: {} }, ['main-b2.js', 'logo-x.webp'], now);
    expect(plan).toEqual({ newest: ['logo-x.webp', 'main-b2.js'], older: { 'main-a1.js': now } });
  });

  it('leave after some days, counted from their last day in the newest version', () => {
    const older = { 'old-1.js': now - KEEP - 1, 'young-2.js': now - KEEP + 1 };
    expect(planFiles({ newest: [], older }, ['main.js'], now).older).toEqual({ 'young-2.js': now - KEEP + 1 });
  });

  it('are new again when a change is taken back', () => {
    expect(planFiles({ newest: ['main-b2.js'], older: { 'main-a1.js': now - 5 } }, ['main-a1.js'], now)).toEqual({ newest: ['main-a1.js'], older: { 'main-b2.js': now } });
  });

  it('never leave their folder, whatever the list on the internet says', () => {
    const bad = ['../index.html', '/etc/passwd', 'a/b.js', '..', 'c:\\x.js', '.hidden', 'no-ending'];
    const plan = planFiles({ newest: bad, older: Object.fromEntries(bad.map((name) => [name, now])) }, [], now);
    expect(plan.older).toEqual({});
  });
});
