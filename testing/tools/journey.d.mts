import type { Page } from '@playwright/test';

export function press(page: Page, selector: string): Promise<void>;
export function openLetter(page: Page): Promise<void>;
export function pressPlay(page: Page): Promise<void>;
export function startGame(page: Page): Promise<void>;
export function waitForCard(page: Page): Promise<void>;
export function skipToCard(page: Page): Promise<void>;
