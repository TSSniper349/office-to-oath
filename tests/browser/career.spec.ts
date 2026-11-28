import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('plays a grant file and reloads the saved state', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Control dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Your first day in office.' })).toBeVisible();
  await expect(page.getByText('The designated official issues the decision.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Review the file' }).click();
  await page.getByRole('button', { name: 'Request missing information' }).click();
  await page.getByRole('button', { name: 'Next decision' }).click();
  await page.getByRole('button', { name: 'Submit a recommendation' }).click();
  await page.getByRole('button', { name: 'Next decision' }).click();
  await expect(page.getByText('The next case is assigned', { exact: false })).toBeVisible();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Control dashboard' }).click();
  await expect(page.getByText('The next case is assigned', { exact: false })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map(violation => violation.id)).toEqual([]);
});

test('keeps new career, local export and directory usable on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Save files' }).click();
  await page.getByRole('button', { name: 'New career', exact: true }).click();
  await page.getByLabel('Character name').fill('Riley Chen');
  await page.getByLabel('Starting region').selectOption('denver');
  await page.getByRole('button', { name: 'Start new career' }).click();
  await expect(page.getByText('Riley Chen')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Brownfields assessment work plan' })).toBeVisible();
  await page.getByRole('button', { name: 'Save files' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export career' }).click();
  const saved = await download;
  expect(saved.suggestedFilename()).toBe('office-to-oath-career.json');
  await page.getByRole('button', { name: 'Close save files' }).click();
  await page.getByRole('button', { name: 'Control dashboard' }).click();
  await page.getByRole('button', { name: 'Reference', exact: true }).click();
  await page.getByLabel('Search organizations').fill('Environmental Protection Agency');
  await expect(page.getByRole('link', { name: 'Environmental Protection Agency', exact: true })).toBeVisible();
  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(horizontalOverflow).toBe(false);
  const isolated = await page.context().browser()!.newContext();
  try {
    const other = await isolated.newPage();
    await other.goto('/', { waitUntil: 'domcontentloaded' });
    await other.getByRole('button', { name: 'Save files' }).click();
    await expect(other.getByRole('button', { name: 'Import career' })).toBeEnabled();
    await other.getByRole('button', { name: 'Close save files' }).click();
    await other.locator('input[type=file]').setInputFiles((await saved.path())!);
    await other.getByRole('button', { name: 'Replace career', exact: true }).click();
    await expect(other.getByText('Riley Chen')).toBeVisible();
    await expect(other.getByRole('heading', { name: 'Brownfields assessment work plan' })).toBeVisible();
  } finally {
    await isolated.close();
  }
});

test('prevents a stale tab from overwriting a newer save', async ({ page, context }) => {
  const stale = await context.newPage();
  await Promise.all([
    page.goto('/', { waitUntil: 'domcontentloaded' }),
    stale.goto('/', { waitUntil: 'domcontentloaded' }),
  ]);
  await expect(stale.getByRole('button', { name: 'Review the file' })).toBeEnabled();
  await page.getByRole('button', { name: 'Review the file' }).click();
  await expect(page.getByRole('button', { name: 'Request missing information' })).toBeEnabled();
  await stale.getByRole('button', { name: 'Review the file' }).click();
  await expect(stale.getByRole('alert')).toContainText('Another tab saved a newer career');
  await stale.reload({ waitUntil: 'domcontentloaded' });
  await expect(stale.getByRole('button', { name: 'Request missing information' })).toBeEnabled();
});
