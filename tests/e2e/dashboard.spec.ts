import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const browserErrors = new WeakMap<import('@playwright/test').Page, string[]>();

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  browserErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
});

test.afterEach(async ({ page }) => {
  expect(browserErrors.get(page) ?? []).toEqual([]);
});

const startApp = async (page: import('@playwright/test').Page) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'AI DRIVE 3D' })).toBeVisible();
  await expect(page.locator('.scene-shell')).toHaveAttribute('data-renderer', 'ready', { timeout: 20_000 });
  await expect(page.locator('canvas[data-renderer="ready"]')).toBeVisible();
};

test('initializes WebGL and advances the real scene vehicle transform', async ({ page }) => {
  await startApp(page);
  const canvas = page.locator('canvas[data-renderer="ready"]');
  const initialZ = Number(await canvas.getAttribute('data-ego-z'));
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect.poll(async () => Number(await canvas.getAttribute('data-sim-time'))).toBeGreaterThan(0.25);
  const movedZ = Number(await canvas.getAttribute('data-ego-z'));
  expect(movedZ).toBeLessThan(initialZ);
  expect(Number(await canvas.getAttribute('data-frame'))).toBeGreaterThan(2);
});

test('scenario controls, warnings, camera modes and theme retain shared simulation state', async ({ page }) => {
  await startApp(page);
  await page.getByLabel('Simulation scenario').selectOption('S07');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.getByText('Simulated speed is above the synthetic limit')).toBeVisible({ timeout: 3_000 });
  await page.getByRole('button', { name: 'Pause simulation' }).click();

  const app = page.locator('.app-shell');
  const canvas = page.locator('canvas[data-renderer="ready"]');
  const frozenTime = await app.getAttribute('data-sim-time');
  const frozenZ = await canvas.getAttribute('data-ego-z');
  await page.getByRole('button', { name: 'Navigation', exact: true }).click();
  await expect(app).toHaveAttribute('data-mode', 'navigation');
  await expect.poll(async () => canvas.getAttribute('data-route-visible')).toBe('true');
  await expect(app).toHaveAttribute('data-sim-time', frozenTime ?? '');
  await expect(page.getByRole('button', { name: 'Navigation', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(app).toHaveAttribute('data-mode', 'overview');
  await page.getByRole('button', { name: 'Day theme' }).click();
  await expect(app).toHaveAttribute('data-theme', 'day');
  await expect(app).toHaveAttribute('data-sim-time', frozenTime ?? '');
  await page.getByRole('button', { name: 'Settings' }).click();
  const settingsDialog = page.getByRole('dialog', { name: 'View settings' });
  await expect(settingsDialog).toBeVisible();
  const routeToggle = page.getByLabel('Show route in Driving mode');
  await routeToggle.check();
  await page.getByRole('button', { name: 'Driving', exact: true }).click();
  await expect(app).toHaveAttribute('data-route-in-driving', 'true');
  await expect.poll(async () => canvas.getAttribute('data-route-visible')).toBe('true');
  await routeToggle.uncheck();
  await expect(app).toHaveAttribute('data-route-in-driving', 'false');
  await expect.poll(async () => canvas.getAttribute('data-route-visible')).toBe('false');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Enter fullscreen' }).click();
  await expect(app).toHaveClass(/is-fullscreen/);
  await expect(app).toHaveAttribute('data-sim-time', frozenTime ?? '');
  await page.getByRole('button', { name: 'Exit fullscreen' }).click();
  await expect(app).not.toHaveClass(/is-fullscreen/);
  await expect.poll(async () => canvas.getAttribute('data-ego-z')).toBe(frozenZ);
});

test('scenario selector surfaces a unique synthetic event and viewport layouts fit', async ({ page }) => {
  await startApp(page);
  await page.getByLabel('Simulation scenario').selectOption('S06');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect.poll(async () => Number(await page.locator('.app-shell').getAttribute('data-sim-time'))).toBeGreaterThan(2.2);
  await expect(page.locator('.limit-badge')).toContainText('40');
  await expect(page.locator('.limit-badge')).toContainText('SIMULATED');
  await page.getByRole('button', { name: 'Preview demo response' }).click();
  await expect(page.getByText(/Synthetic speed limit changes to 40 km\/h/)).toBeVisible();

  mkdirSync('docs/evidence', { recursive: true });
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1024, height: 600 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    for (const selector of ['.topbar', '.settings-button', '.instrument-panel', '.route-panel', '.maneuver-panel', '.mode-controls', '.demo-bar', '.scenario-control select']) {
      const element = page.locator(selector);
      await expect(element).toBeVisible();
      const bounds = await element.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
      });
      expect(bounds.left, `${selector} left edge at ${viewport.width}x${viewport.height}`).toBeGreaterThanOrEqual(0);
      expect(bounds.top, `${selector} top edge at ${viewport.width}x${viewport.height}`).toBeGreaterThanOrEqual(0);
      expect(bounds.right, `${selector} right edge at ${viewport.width}x${viewport.height}`).toBeLessThanOrEqual(viewport.width + 1);
      expect(bounds.bottom, `${selector} bottom edge at ${viewport.width}x${viewport.height}`).toBeLessThanOrEqual(viewport.height + 1);
    }
    const canvasBox = await page.locator('canvas[data-renderer="ready"]').boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(canvasBox!.width).toBeGreaterThan(viewport.width * 0.95);
    expect(canvasBox!.height).toBeGreaterThan(viewport.height * 0.6);
    await page.screenshot({ path: `docs/evidence/phase-01-${viewport.width}x${viewport.height}.png`, fullPage: true, animations: 'disabled' });
  }
});
