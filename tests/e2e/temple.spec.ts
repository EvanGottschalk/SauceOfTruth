import { expect, test } from '@playwright/test';
import { TEMPLE_TEXT } from '../../config/ui_text';
import { SITE_TITLE } from '../../config/site_metadata';

test('the Temple page loads with its title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(SITE_TITLE);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEMPLE_TEXT.title);
});
