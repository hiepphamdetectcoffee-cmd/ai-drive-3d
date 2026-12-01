import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const consoleErrors = new WeakMap<Page, string[]>();
const externalRequests = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page, baseURL }) => {
  const errors: string[] = [];
  const external: string[] = [];
  consoleErrors.set(page, errors);
  externalRequests.set(page, external);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const origin = new URL(baseURL ?? 'http://127.0.0.1:5173').origin;
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) external.push(url);
  });
});

test.afterEach(async ({ page }) => {
  expect(consoleErrors.get(page) ?? []).toEqual([]);
  // Map tiles, glyphs and the worker are self-hosted: nothing may be fetched from third parties.
  expect(externalRequests.get(page) ?? []).toEqual([]);
});

const openHanoiMap = async (page: Page) => {
  await page.goto('/');
  await expect(page.locator('canvas[data-renderer="ready"]')).toBeVisible({ timeout: 20_000 });
  await page.getByLabel('Simulation scenario').selectOption('H01');
  await expect(page.locator('.app-shell')).toHaveAttribute('data-world', 'hanoi');
  const map = page.locator('.map-shell');
  await expect(map).toHaveAttribute('data-map-state', 'ready', { timeout: 30_000 });
  await expect(map).toHaveAttribute('data-map-errors', '0');
  return map;
};

const geoElapsed = async (page: Page) => Number(await page.locator('.app-shell').getAttribute('data-geo-elapsed'));

test('H01 renders the self-hosted OSM map with attribution and source-height 3D buildings', async ({ page }) => {
  const map = await openHanoiMap(page);
  const attribution = page.locator('.route-panel .map-attribution');
  await expect(attribution).toBeVisible();
  await expect(attribution.getByRole('link', { name: '© OpenStreetMap contributors' })).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
  await expect(page.locator('.limit-badge')).toContainText('UNKNOWN');
  await expect(page.locator('.map-shell canvas.maplibregl-canvas')).toBeVisible();
  const canvasBox = await page.locator('.map-shell canvas.maplibregl-canvas').boundingBox();
  const driveArea = await page.locator('.drive-area').boundingBox();
  expect(canvasBox!.width).toBeCloseTo(driveArea!.width, 0);
  expect(canvasBox!.height).toBeCloseTo(driveArea!.height, 0);
  await expect(map).toHaveAttribute('data-vehicle-layer-generation', '1');

  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect.poll(async () => Number(await map.getAttribute('data-buildings3d-rendered')), { timeout: 20_000 }).toBeGreaterThan(0);
});

test('H01 telemetry drives the vehicle, shows signal loss as stale/lost and arrives', async ({ page }) => {
  test.setTimeout(120_000);
  const map = await openHanoiMap(page);
  const app = page.locator('.app-shell');
  await expect(map).toHaveAttribute('data-vehicle-visible', 'false');
  await page.getByLabel('Playback rate').selectOption('4');
  await page.getByRole('button', { name: 'Start simulation' }).click();

  await expect(app).toHaveAttribute('data-telemetry-freshness', 'current', { timeout: 10_000 });
  await expect(map).toHaveAttribute('data-vehicle-current', 'true');
  const startLat = Number(await map.getAttribute('data-vehicle-lat'));
  await expect.poll(async () => Number(await map.getAttribute('data-vehicle-lat'))).toBeGreaterThan(startLat + 0.0002);

  // Simulated signal loss from 40 s to 52 s: stale after 3 s, lost after 10 s.
  await expect.poll(() => geoElapsed(page), { timeout: 30_000 }).toBeGreaterThan(44);
  await expect(app).not.toHaveAttribute('data-telemetry-freshness', 'current');
  await expect(map).toHaveAttribute('data-vehicle-current', 'false');
  await expect(page.locator('.speed-readout strong')).toHaveText('—');
  await expect(page.locator('.route-panel .warning-strip')).toContainText('SIMULATION');
  await expect.poll(() => geoElapsed(page), { timeout: 15_000 }).toBeGreaterThan(50.5);
  await expect(app).toHaveAttribute('data-geo-navigation-status', 'GPS_LOST');
  await expect(page.locator('.gps-indicator')).toContainText('GPS LOST · STALE POSITION');

  await expect(app).toHaveAttribute('data-telemetry-freshness', 'current', { timeout: 15_000 });
  await expect(app).toHaveAttribute('data-geo-navigation-status', 'ARRIVED', { timeout: 40_000 });
  await expect(app).toHaveAttribute('data-geo-status', 'completed');
  await expect(app).toHaveAttribute('data-geo-progress', '1.0000');
  await expect(page.locator('.maneuver-panel strong')).toHaveText('Destination reached');
  await expect(page.getByRole('button', { name: 'Replay simulation' })).toBeVisible();
});

test('H01 camera modes are distinct and keep playback state', async ({ page }) => {
  const map = await openHanoiMap(page);
  await page.getByLabel('Playback rate').selectOption('2');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(map).toHaveAttribute('data-vehicle-visible', 'true', { timeout: 10_000 });

  const expectations = [['Driving', '70.0'], ['Navigation', '55.0'], ['Overview', '30.0']] as const;
  for (const [mode, pitch] of expectations) {
    const before = await geoElapsed(page);
    await page.getByRole('button', { name: mode, exact: true }).click();
    await expect(map).toHaveAttribute('data-mode', mode.toLowerCase());
    await expect(map).toHaveAttribute('data-camera-pitch', pitch);
    expect(await geoElapsed(page)).toBeGreaterThanOrEqual(before);
  }
  await expect(map).toHaveAttribute('data-camera-bearing', '0.0');
});

test('H01 recovers the map and rebuilds the 3D vehicle layer after WebGL context loss', async ({ page }) => {
  const map = await openHanoiMap(page);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(map).toHaveAttribute('data-vehicle-visible', 'true', { timeout: 10_000 });

  const lost = await page.locator('.map-shell canvas.maplibregl-canvas').evaluate((canvas) => {
    const gl = (canvas as HTMLCanvasElement).getContext('webgl2');
    const extension = gl?.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    extension.loseContext();
    (window as unknown as { restoreMapContext: () => void }).restoreMapContext = () => extension.restoreContext();
    return true;
  });
  expect(lost).toBe(true);
  await expect(map).toHaveAttribute('data-webgl-context', 'lost');
  await page.evaluate(() => (window as unknown as { restoreMapContext: () => void }).restoreMapContext());
  await expect(map).toHaveAttribute('data-webgl-context', 'restored', { timeout: 10_000 });
  await expect(map).toHaveAttribute('data-vehicle-layer-generation', '2');
  await expect(map).toHaveAttribute('data-map-errors', '0');
  const latBefore = Number(await map.getAttribute('data-vehicle-lat'));
  await expect.poll(async () => Number(await map.getAttribute('data-vehicle-lat'))).toBeGreaterThan(latBefore);
});

test('H01 serves the map archive this environment is expected to have', async ({ page }) => {
  const expected = process.env.EXPECT_MAP_COVERAGE;
  test.skip(!expected, 'CI sets EXPECT_MAP_COVERAGE to vietnam or hoan-kiem');
  const map = await openHanoiMap(page);
  await expect(map).toHaveAttribute('data-map-coverage', expected!);
  if (expected !== 'vietnam') return;
  await expect(map).toHaveAttribute('data-archive-min-zoom', '5');
  // PMTiles v3 header: bounds are little-endian int32 degrees × 1e7 at byte offsets 102, 106, 110 and 114.
  const [west, south, east, north] = await page.evaluate(async () => {
    const response = await fetch('/maps/vietnam-20261130.pmtiles', { headers: { Range: 'bytes=0-126' } });
    const view = new DataView(await response.arrayBuffer());
    return [102, 106, 110, 114].map((offset) => view.getInt32(offset, true) / 1e7);
  });
  expect(north).toBeGreaterThan(23.36); // Lũng Cú, Hà Giang
  expect(south).toBeLessThan(8.6); // Đất Mũi, Cà Mau
  expect(west).toBeLessThan(102.15); // A Pa Chải, Điện Biên
  expect(east).toBeGreaterThan(117); // Trường Sa
});

test('H01 only shows the area around the GPS position: no zooming out to the country, no panning away', async ({ page }) => {
  test.setTimeout(90_000);
  const map = await openHanoiMap(page);
  await expect(map).toHaveAttribute('data-view-min-zoom', '15');
  await expect(map).toHaveAttribute('data-view-radius-m', '2000');
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  const canvas = page.locator('.map-shell canvas.maplibregl-canvas');
  const box = (await canvas.boundingBox())!;
  const centreX = box.x + box.width / 2;
  const centreY = box.y + box.height / 2;
  for (let step = 0; step < 12; step += 1) {
    await page.mouse.move(centreX, centreY);
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(150);
  }
  await expect.poll(async () => Number(await map.getAttribute('data-camera-zoom'))).toBeGreaterThanOrEqual(15);
  await page.waitForTimeout(500);
  expect(Number(await map.getAttribute('data-camera-zoom'))).toBeGreaterThanOrEqual(15);

  // Try to drag the map far east (towards the sea); the centre must stay within the 2 km window.
  for (let step = 0; step < 4; step += 1) {
    await page.mouse.move(centreX + 400, centreY);
    await page.mouse.down();
    await page.mouse.move(centreX - 400, centreY, { steps: 3 });
    await page.mouse.up();
  }
  await page.waitForTimeout(500);
  const centre = await map.evaluate((node) => {
    const element = node as HTMLElement;
    return { anchorLng: Number(element.dataset.viewAnchorLng), anchorLat: Number(element.dataset.viewAnchorLat), lng: Number(element.dataset.cameraCenterLng), lat: Number(element.dataset.cameraCenterLat) };
  });
  const eastM = (centre.lng - centre.anchorLng) * 111_195 * Math.cos((centre.anchorLat * Math.PI) / 180);
  const northM = (centre.lat - centre.anchorLat) * 111_195;
  expect(Math.abs(eastM)).toBeLessThanOrEqual(2000);
  expect(Math.abs(northM)).toBeLessThanOrEqual(2000);
});

test('leaving H01 removes the map and the synthetic scene resumes', async ({ page }) => {
  await openHanoiMap(page);
  await page.getByLabel('Simulation scenario').selectOption('S01');
  await expect(page.locator('.app-shell')).toHaveAttribute('data-world', 'synthetic');
  await expect(page.locator('.map-shell')).toHaveCount(0);
  await expect(page.locator('canvas[data-renderer="ready"]')).toBeVisible({ timeout: 20_000 });
  await page.getByLabel('Simulation scenario').selectOption('H01');
  await expect(page.locator('.map-shell')).toHaveAttribute('data-map-state', 'ready', { timeout: 30_000 });
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 1024, height: 600 }, { width: 357, height: 589 }]) {
  test(`H01 panels and attribution fit at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openHanoiMap(page);
    await page.getByRole('button', { name: 'Start simulation' }).click();
    await expect(page.locator('.app-shell')).toHaveAttribute('data-telemetry-freshness', 'current', { timeout: 10_000 });
    for (const selector of ['.instrument-panel', '.route-panel', '.map-attribution', '.maneuver-panel', '.mode-controls', '.demo-bar']) {
      const box = await page.locator(selector).boundingBox();
      expect(box, selector).not.toBeNull();
      expect(box!.x, `${selector} left`).toBeGreaterThanOrEqual(0);
      expect(box!.y, `${selector} top`).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, `${selector} right`).toBeLessThanOrEqual(viewport.width + 1);
      expect(box!.y + box!.height, `${selector} bottom`).toBeLessThanOrEqual(viewport.height + 1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1)).toBe(true);
    mkdirSync('docs/evidence', { recursive: true });
    await page.screenshot({ path: `docs/evidence/phase02-h01-${viewport.width}x${viewport.height}.png`, animations: 'disabled', timeout: 45_000 });
  });
}
