import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('one work assignment progresses across the world and control dashboard', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: 'World', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'Brownfields assessment grant' })).toBeVisible();
  await page.getByRole('button', { name: 'Review the file' }).click();

  await page.getByRole('button', { name: 'Control dashboard' }).click();
  await page.getByRole('button', { name: 'Request missing information' }).click();
  await expect(page.getByText('Waiting for response', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'World', exact: true }).click();
  await expect(page.getByText('Waiting for response', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next decision' }).click();
  await page.getByRole('button', { name: 'Submit a recommendation' }).click();
  await page.getByRole('button', { name: 'Supervisor’s office' }).click();
  await expect(page.getByText('The designated official issues the decision.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Next decision' }).click();
  await expect(page.getByText('Case closed', { exact: true })).toBeVisible();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Case closed', { exact: true })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map(violation => violation.id)).toEqual([]);
});

test('visits home and civic hall with mobile and keyboard controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: 'Living room', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Living room', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.world-character')).toHaveCSS('transition-duration', '0s');
  await page.getByRole('button', { name: 'Take time to recover' }).click();
  await expect(page.getByText('2 / 3', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Civic hall', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hiring counter' })).toBeVisible();
  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(horizontalOverflow).toBe(false);
  await page.getByRole('button', { name: 'Control dashboard' }).click();
  await expect(page.getByText('2 available', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'World', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hiring counter' })).toBeVisible();
});

test('imports the v0.1.0 campaign format into both views', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Save files' }).click();
  await expect(page.getByRole('button', { name: 'Import career' })).toBeEnabled();
  await page.getByRole('button', { name: 'Close save files' }).click();
  await page.locator('input[type=file]').setInputFiles({
    name: 'v0.1.0.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      format: 1, engine: '1', content: 'us-2026-11-27',
      profile: { name: 'Taylor Reed', seed: 'test-life', region: 'philadelphia', naturalBorn: true, residenceAtStart: 22 },
      commands: [{ type: 'act', id: 'review' }, { type: 'act', id: 'request' }],
    })),
  });
  await page.getByRole('button', { name: 'Replace career', exact: true }).click();
  await expect(page.getByText('Waiting for response', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Control dashboard' }).click();
  await expect(page.getByText('Taylor Reed', { exact: true })).toBeVisible();
  await expect(page.getByText('Waiting for response', { exact: true })).toBeVisible();
});
