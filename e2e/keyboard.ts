import type { Page } from '@playwright/test';

/**
 * Moves the keyboard focus on. Safari passes over buttons with Tab alone, unless the player has
 * changed its settings, and takes Option and Tab instead.
 */
export async function pressTab(page: Page): Promise<void> {
  const safari = page.context().browser()?.browserType().name() === 'webkit';
  await page.keyboard.press(safari ? 'Alt+Tab' : 'Tab');
}
