import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const browserErrors = new WeakMap<import('@playwright/test').Page, string[]>();
const viewports = [{ width: 1280, height: 720 }, { width: 1024, height: 600 }, { width: 1920, height: 1080 }];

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
  await expect(page.locator('.maneuver-arrow')).toHaveText('↑');
};

const selectScenario = async (page: import('@playwright/test').Page, scenarioId: string, rate = 1) => {
  await page.getByLabel('Simulation scenario').selectOption(scenarioId);
  await page.getByLabel('Playback rate').selectOption(String(rate));
  await expect(page.locator('.app-shell')).toHaveAttribute('data-scenario', scenarioId);
  await expect(page.locator('canvas[data-renderer="ready"]')).toHaveAttribute('data-resource-scenario', scenarioId);
};

const setMode = async (page: import('@playwright/test').Page, mode: 'Driving' | 'Navigation' | 'Overview') => {
  const app = page.locator('.app-shell');
  const canvas = page.locator('canvas[data-renderer="ready"]');
  const modeId = mode.toLowerCase();
  if (await app.getAttribute('data-mode') !== modeId) {
    await page.getByRole('button', { name: mode, exact: true }).click();
  }
  await expect(app).toHaveAttribute('data-mode', modeId);
  await expect(canvas).toHaveAttribute('data-mode', modeId);
  await page.waitForTimeout(800);
};

const setTheme = async (page: import('@playwright/test').Page, theme: 'day' | 'night') => {
  const app = page.locator('.app-shell');
  const canvas = page.locator('canvas[data-renderer="ready"]');
  if (await app.getAttribute('data-theme') !== theme) {
    await page.getByRole('button', { name: theme === 'day' ? 'Day theme' : 'Night theme' }).click();
  }
  await expect(app).toHaveAttribute('data-theme', theme);
  await expect(canvas).toHaveAttribute('data-theme', theme);
};

test('initializes WebGL and advances the rendered vehicle transform', async ({ page }) => {
  await startApp(page);
  const canvas = page.locator('canvas[data-renderer="ready"]');
  const initialZ = Number(await canvas.getAttribute('data-ego-z'));
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect.poll(async () => Number(await canvas.getAttribute('data-sim-time'))).toBeGreaterThan(0.25);
  expect(Number(await canvas.getAttribute('data-ego-z'))).toBeLessThan(initialZ);
  await expect.poll(async () => Number(await canvas.getAttribute('data-frame'))).toBeGreaterThan(2);
  await expect(canvas).toHaveAttribute('data-road-chunk-count', '8');
});

test('reset restores scenario state while retaining selected presentation preferences', async ({ page }) => {
  await startApp(page);
  const app = page.locator('.app-shell');
  const canvas = page.locator('canvas[data-renderer="ready"]');
  await selectScenario(page, 'S07');
  await setMode(page, 'Overview');
  await setTheme(page, 'day');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.locator('.warning-strip')).toBeVisible();
  await expect(app).toHaveAttribute('data-active-warning-count', '1');

  await page.getByRole('button', { name: 'Reset scenario' }).click();
  await expect(app).toHaveAttribute('data-sim-time', '0.00');
  await expect(app).toHaveAttribute('data-scenario', 'S07');
  await expect(app).toHaveAttribute('data-speed-kmh', '0.00');
  await expect(canvas).toHaveAttribute('data-ego-x', '0.000');
  await expect(canvas).toHaveAttribute('data-ego-z', '0.000');
  await expect(app).toHaveAttribute('data-active-warning-count', '0');
  await expect(app).toHaveAttribute('data-arrival-event-count', '0');
  await expect(app).toHaveAttribute('data-mode', 'overview');
  await expect(app).toHaveAttribute('data-theme', 'day');
  await expect(page.locator('.warning-strip')).toHaveCount(0);
});

test('turn, deviation, warning lifecycle, GPS staleness and terminal arrival are behavioral', async ({ page }) => {
  await startApp(page);
  const app = page.locator('.app-shell');
  const canvas = page.locator('canvas[data-renderer="ready"]');

  await selectScenario(page, 'S02', 4);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.locator('.maneuver-arrow')).toHaveText('↱');
  await expect.poll(async () => Number(await app.getAttribute('data-sim-time'))).toBeGreaterThan(4.5);
  // Canvas data-* attributes are written on the next animation frame, which can lag React on a software renderer.
  await expect.poll(async () => Number(await canvas.getAttribute('data-ego-x'))).toBeGreaterThan(8);
  await expect.poll(async () => Number(await canvas.getAttribute('data-camera-heading'))).toBeGreaterThan(1.4);

  await selectScenario(page, 'S09', 4);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(app).toHaveAttribute('data-navigation-status', 'OFF_ROUTE', { timeout: 8_000 });
  await expect.poll(async () => Number(await canvas.getAttribute('data-ego-x'))).toBeGreaterThan(5);
  expect(Number(await app.getAttribute('data-active-warning-count'))).toBeGreaterThan(0);

  await selectScenario(page, 'S05', 4);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.getByText('Simulated red light ahead')).toBeVisible({ timeout: 4_000 });
  await expect.poll(async () => Number(await app.getAttribute('data-speed-kmh'))).toBe(0);
  await expect(app).toHaveAttribute('data-active-warning-count', '0');

  await selectScenario(page, 'S06', 4);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect.poll(async () => Number(await app.getAttribute('data-sim-time'))).toBeGreaterThan(2.2);
  await expect(page.locator('.limit-badge')).toContainText('40');
  await expect(page.locator('.limit-badge')).toContainText('SIMULATED');
  await expect(canvas).toHaveAttribute('data-speed-sign-limit', '40');

  await selectScenario(page, 'S08', 4);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(app).toHaveAttribute('data-gps-available', 'false', { timeout: 4_000 });
  await expect(page.getByText('GPS LOST · STALE POSITION')).toBeVisible();

  await selectScenario(page, 'S10', 4);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(app).toHaveAttribute('data-navigation-status', 'ARRIVED', { timeout: 8_000 });
  await expect(app).toHaveAttribute('data-route-progress', '1.0000');
  await expect(app).toHaveAttribute('data-remaining-distance-km', '0.0000');
  await expect(app).toHaveAttribute('data-speed-kmh', '0.00');
  await expect(app).toHaveAttribute('data-arrival-event-count', '1');
  await expect(page.locator('.maneuver-panel small')).toContainText('0 m ahead');
  const destinationX = await canvas.getAttribute('data-ego-x');
  const destinationZ = await canvas.getAttribute('data-ego-z');
  await page.waitForTimeout(350);
  await expect(canvas).toHaveAttribute('data-ego-x', destinationX ?? '');
  await expect(canvas).toHaveAttribute('data-ego-z', destinationZ ?? '');
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(canvas).toHaveAttribute('data-destination-marker-visible', 'true');
  // The destination pin stands at the kerb, clear of the stopped vehicle body (half-width 0.91 m).
  const markerClearanceM = Math.hypot(
    Number(await canvas.getAttribute('data-destination-marker-x')) - Number(destinationX),
    Number(await canvas.getAttribute('data-destination-marker-z')) - Number(destinationZ),
  );
  expect(markerClearanceM).toBeGreaterThan(6);
});

test('keeps the route anchored, preserves modes and cleans up scenario resources', async ({ page }) => {
  await startApp(page);
  const app = page.locator('.app-shell');
  const canvas = page.locator('canvas[data-renderer="ready"]');
  await selectScenario(page, 'S01');
  const routeAnchor = [await canvas.getAttribute('data-route-anchor-x'), await canvas.getAttribute('data-route-anchor-z')];
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect.poll(async () => Number(await app.getAttribute('data-sim-time'))).toBeGreaterThan(0.4);
  expect([await canvas.getAttribute('data-route-anchor-x'), await canvas.getAttribute('data-route-anchor-z')]).toEqual(routeAnchor);
  await page.getByRole('button', { name: 'Pause simulation' }).click();

  await page.getByRole('button', { name: 'Navigation', exact: true }).click();
  await expect(app).toHaveAttribute('data-mode', 'navigation');
  await expect.poll(async () => canvas.getAttribute('data-route-visible')).toBe('true');
  const frozenTime = await app.getAttribute('data-sim-time');
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('button', { name: 'Day theme' }).click();
  await expect(app).toHaveAttribute('data-theme', 'day');
  await expect(app).toHaveAttribute('data-sim-time', frozenTime ?? '');

  const geometryCountsByScenario = new Map<string, number>();
  for (const scenario of ['S03', 'S04', 'S03', 'S04', 'S03']) {
    await selectScenario(page, scenario);
    await expect(canvas).toHaveAttribute('data-resource-scenario', scenario);
    await expect(canvas).toHaveAttribute('data-metrics-scenario', scenario, { timeout: 6_000 });
    await expect.poll(async () => Number(await canvas.getAttribute('data-geometry-count'))).toBeGreaterThan(0);
    const geometryCount = Number(await canvas.getAttribute('data-geometry-count'));
    const previousCount = geometryCountsByScenario.get(scenario);
    if (previousCount === undefined) {
      geometryCountsByScenario.set(scenario, geometryCount);
    } else {
      expect(geometryCount, `geometry count remains stable when repeating ${scenario}`).toBe(previousCount);
    }
  }
  expect(geometryCountsByScenario.size).toBe(2);
});

test('mobile warnings and controls remain visible without zoom or panel overlap', async ({ page }) => {
  await page.setViewportSize({ width: 357, height: 589 });
  await startApp(page);

  const initialScale = await page.evaluate(() => window.visualViewport?.scale ?? 1);
  const scenarioSelect = page.getByLabel('Simulation scenario');
  await expect(scenarioSelect.locator('option')).toHaveText([
    'S01 · Cruise',
    'S02 · Turn',
    'S03 · Slow lead',
    'S04 · Moto',
    'S05 · Red light',
    'S06 · Limit sign',
    'S07 · Over limit',
    'S08 · GPS loss',
    'S09 · Off route',
    'S10 · Arrival',
    'H01 · Hà Nội map',
  ]);
  const optionLabelsFit = await scenarioSelect.evaluate((node) => {
    const select = node as HTMLSelectElement;
    const style = getComputedStyle(select);
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return false;
    context.font = style.font;
    const widestLabel = Math.max(0, ...Array.from(select.options, (option) => context.measureText(option.textContent ?? '').width));
    const reservedWidth = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight) + 24;
    return widestLabel <= select.clientWidth - reservedWidth;
  });
  expect(optionLabelsFit).toBe(true);

  await selectScenario(page, 'S08', 4);
  await expect(scenarioSelect.locator('option:checked')).toHaveText('S08 · GPS loss');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  const routePanel = page.locator('.route-panel');
  const warning = page.locator('.route-panel .warning-strip');
  await expect(warning).toBeVisible();
  const routeBox = await routePanel.boundingBox();
  const warningBox = await warning.boundingBox();
  expect(routeBox).not.toBeNull();
  expect(warningBox).not.toBeNull();
  expect(warningBox!.x).toBeGreaterThanOrEqual(routeBox!.x);
  expect(warningBox!.x + warningBox!.width).toBeLessThanOrEqual(routeBox!.x + routeBox!.width + 1);
  expect(warningBox!.y + warningBox!.height).toBeLessThanOrEqual(routeBox!.y + routeBox!.height + 1);
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(initialScale);

  await selectScenario(page, 'S07', 4);
  await setTheme(page, 'day');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(warning).toBeVisible();
  const dayWarningBox = await warning.boundingBox();
  const maneuverBox = await page.locator('.maneuver-panel').boundingBox();
  expect(dayWarningBox).not.toBeNull();
  expect(maneuverBox).not.toBeNull();
  const overlapsManeuver = dayWarningBox!.x < maneuverBox!.x + maneuverBox!.width
    && dayWarningBox!.x + dayWarningBox!.width > maneuverBox!.x
    && dayWarningBox!.y < maneuverBox!.y + maneuverBox!.height
    && dayWarningBox!.y + dayWarningBox!.height > maneuverBox!.y;
  expect(overlapsManeuver).toBe(false);

  const expectModeControlsClearOfManeuver = async () => {
    const modeControlsBox = await page.locator('.mode-controls').boundingBox();
    const maneuverPanelBox = await page.locator('.maneuver-panel').boundingBox();
    expect(modeControlsBox).not.toBeNull();
    expect(maneuverPanelBox).not.toBeNull();
    const controlsCoverManeuver = modeControlsBox!.x < maneuverPanelBox!.x + maneuverPanelBox!.width
      && modeControlsBox!.x + modeControlsBox!.width > maneuverPanelBox!.x
      && modeControlsBox!.y < maneuverPanelBox!.y + maneuverPanelBox!.height
      && modeControlsBox!.y + modeControlsBox!.height > maneuverPanelBox!.y;
    expect(controlsCoverManeuver).toBe(false);
  };
  await expectModeControlsClearOfManeuver();

  await selectScenario(page, 'S08', 4);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(warning).toBeVisible();
  const instrumentBox = await page.locator('.instrument-panel').boundingBox();
  const gpsIndicatorBox = await page.locator('.gps-indicator').boundingBox();
  expect(instrumentBox).not.toBeNull();
  expect(gpsIndicatorBox).not.toBeNull();
  expect(gpsIndicatorBox!.x + gpsIndicatorBox!.width).toBeLessThanOrEqual(instrumentBox!.x + instrumentBox!.width + 1);

  for (const height of [589, 540]) {
    await page.setViewportSize({ width: 357, height });
    for (const selector of ['.topbar', '.settings-button', '.instrument-panel', '.route-panel', '.maneuver-panel', '.mode-controls', '.demo-bar', '.scenario-control select', '.rate-control select']) {
      const bounds = await page.locator(selector).boundingBox();
      expect(bounds, `${selector} is present at 357x${height}`).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.y).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(358);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(height + 1);
    }
    const documentHeight = await page.evaluate(() => ({
      client: document.documentElement.clientHeight,
      scroll: document.documentElement.scrollHeight,
      scale: window.visualViewport?.scale ?? 1,
    }));
    expect(documentHeight.scroll).toBeLessThanOrEqual(documentHeight.client + 1);
    expect(documentHeight.scale).toBe(initialScale);
    expect(await page.locator('.scenario-control select').evaluate((select) => Number.parseFloat(getComputedStyle(select).fontSize))).toBeGreaterThanOrEqual(16);
    await expectModeControlsClearOfManeuver();
    for (const selector of ['.maneuver-panel .eyebrow', '.maneuver-panel strong', '.maneuver-panel small']) {
      const textFits = await page.locator(selector).evaluate((element) => element.scrollWidth <= element.clientWidth + 1);
      expect(textFits, `${selector} text fits at 357x${height}`).toBe(true);
    }
  }
});

test('short landscape layout keeps essential panels and controls clear', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await startApp(page);
  await setTheme(page, 'day');
  await selectScenario(page, 'S08', 4);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.locator('.route-panel .warning-strip')).toBeVisible();
  await expect(page.locator('.limit-badge')).toBeVisible();
  await expect(page.locator('.gps-indicator')).toBeVisible();
  const instrumentBox = await page.locator('.instrument-panel').boundingBox();
  const maneuverBox = await page.locator('.maneuver-panel').boundingBox();
  const gpsBox = await page.locator('.gps-indicator').boundingBox();
  expect(instrumentBox).not.toBeNull();
  expect(maneuverBox).not.toBeNull();
  expect(gpsBox).not.toBeNull();
  expect(gpsBox!.x + gpsBox!.width).toBeLessThanOrEqual(instrumentBox!.x + instrumentBox!.width + 1);
  expect(gpsBox!.y + gpsBox!.height).toBeLessThanOrEqual(maneuverBox!.y + 1);

  const panelSelectors = ['.instrument-panel', '.route-panel', '.maneuver-panel', '.mode-controls'];
  type ScreenBox = { x: number; y: number; width: number; height: number };
  const bounds = new Map<string, ScreenBox>();
  for (const selector of [...panelSelectors, '.demo-bar', '.maneuver-panel .eyebrow', '.maneuver-panel strong', '.maneuver-panel small', '.gps-indicator']) {
    const box = await page.locator(selector).boundingBox();
    expect(box, `${selector} fits in 852x393`).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(853);
    expect(box!.y + box!.height).toBeLessThanOrEqual(394);
    if (panelSelectors.includes(selector)) bounds.set(selector, box!);
  }
  const overlaps = (first: ScreenBox, second: ScreenBox) => (
    first.x < second.x + second.width
    && first.x + first.width > second.x
    && first.y < second.y + second.height
    && first.y + first.height > second.y
  );
  for (const [first, second] of [
    ['.instrument-panel', '.maneuver-panel'],
    ['.route-panel', '.mode-controls'],
    ['.maneuver-panel', '.mode-controls'],
  ] as const) {
    expect(overlaps(bounds.get(first)!, bounds.get(second)!), `${first} stays clear of ${second}`).toBe(false);
  }
  const documentHeight = await page.evaluate(() => ({
    client: document.documentElement.clientHeight,
    scroll: document.documentElement.scrollHeight,
  }));
  expect(documentHeight.scroll).toBeLessThanOrEqual(documentHeight.client + 1);
});

test('very short landscape layout keeps warnings, maneuver and controls visible', async ({ page }) => {
  type ScreenBox = { x: number; y: number; width: number; height: number };
  const overlaps = (first: ScreenBox, second: ScreenBox) => (
    first.x < second.x + second.width
    && first.x + first.width > second.x
    && first.y < second.y + second.height
    && first.y + first.height > second.y
  );
  await page.setViewportSize({ width: 589, height: 357 });
  await startApp(page);
  await setTheme(page, 'day');
  await selectScenario(page, 'S08', 4);
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.locator('.route-panel .warning-strip')).toBeVisible();
  await expect(page.locator('.gps-indicator')).toBeVisible();
  const selectors = ['.instrument-panel', '.route-panel', '.maneuver-panel', '.mode-controls', '.demo-bar', '.scenario-control select', '.rate-control select'];
  const boxes = new Map<string, ScreenBox>();
  for (const selector of selectors) {
    const box = await page.locator(selector).boundingBox();
    expect(box, `${selector} fits in 589x357`).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(590);
    expect(box!.y + box!.height).toBeLessThanOrEqual(358);
    boxes.set(selector, box!);
  }
  for (const [first, second] of [
    ['.instrument-panel', '.maneuver-panel'],
    ['.route-panel', '.mode-controls'],
    ['.maneuver-panel', '.mode-controls'],
  ] as const) {
    expect(overlaps(boxes.get(first)!, boxes.get(second)!), `${first} stays clear of ${second}`).toBe(false);
  }
  const gpsBox = await page.locator('.gps-indicator').boundingBox();
  expect(gpsBox).not.toBeNull();
  expect(gpsBox!.x + gpsBox!.width).toBeLessThanOrEqual(boxes.get('.instrument-panel')!.x + boxes.get('.instrument-panel')!.width + 1);
  expect(gpsBox!.y + gpsBox!.height).toBeLessThanOrEqual(boxes.get('.maneuver-panel')!.y + 1);
  for (const selector of ['.scenario-control select', '.rate-control select']) {
    expect(await page.locator(selector).evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16);
  }
  const documentHeight = await page.evaluate(() => ({ client: document.documentElement.clientHeight, scroll: document.documentElement.scrollHeight }));
  expect(documentHeight.scroll).toBeLessThanOrEqual(documentHeight.client + 1);
});

test('S01 maintains a bounded continuous road and records two-minute renderer metrics', async ({ page }, testInfo) => {
  test.setTimeout(70_000);
  await startApp(page);
  const app = page.locator('.app-shell');
  const canvas = page.locator('canvas[data-renderer="ready"]');
  await expect.poll(async () => Number(await canvas.getAttribute('data-geometry-count'))).toBeGreaterThan(0);
  const initial = {
    geometries: Number(await canvas.getAttribute('data-geometry-count')),
    sceneGeometries: Number(await canvas.getAttribute('data-scene-geometry-count')),
    textures: Number(await canvas.getAttribute('data-texture-count')),
    objects: Number(await canvas.getAttribute('data-scene-object-count')),
    firstChunk: Number(await canvas.getAttribute('data-road-chunk-first')),
    routeAnchor: [await canvas.getAttribute('data-route-anchor-x'), await canvas.getAttribute('data-route-anchor-z')],
  };

  await page.getByLabel('Playback rate').selectOption('4');
  await page.getByRole('button', { name: 'Start simulation' }).click();
  // Three.js uploads geometry to the GPU lazily, the first time a mesh is drawn. Recycled road
  // chunk slots that start off-screen or hidden are uploaded once during the first route
  // traversal, so GPU-resident counts are compared from a post-warm-up sample onwards.
  await expect.poll(async () => Number(await app.getAttribute('data-sim-time')), { timeout: 15_000, intervals: [500, 1000] }).toBeGreaterThanOrEqual(30);
  await page.waitForTimeout(1_100);
  const warm = {
    geometries: Number(await canvas.getAttribute('data-geometry-count')),
    textures: Number(await canvas.getAttribute('data-texture-count')),
  };
  await expect.poll(async () => Number(await app.getAttribute('data-sim-time')), { timeout: 35_000, intervals: [500, 1000] }).toBeGreaterThanOrEqual(120);
  await page.waitForTimeout(1_100);

  const metrics = {
    simulatedSeconds: Number(await app.getAttribute('data-sim-time')),
    averageFps: Number(await canvas.getAttribute('data-fps-average')),
    frameTimeP95Ms: Number(await canvas.getAttribute('data-frame-time-p95-ms')),
    drawCalls: Number(await canvas.getAttribute('data-draw-calls')),
    geometries: Number(await canvas.getAttribute('data-geometry-count')),
    sceneGeometries: Number(await canvas.getAttribute('data-scene-geometry-count')),
    textures: Number(await canvas.getAttribute('data-texture-count')),
    sceneObjects: Number(await canvas.getAttribute('data-scene-object-count')),
    activeRoadChunks: Number(await canvas.getAttribute('data-road-chunk-count')),
    roadCoverageBehindM: Number(await canvas.getAttribute('data-road-coverage-behind-m')),
    roadCoverageAheadM: Number(await canvas.getAttribute('data-road-coverage-ahead-m')),
    firstChunk: Number(await canvas.getAttribute('data-road-chunk-first')),
    lastChunk: Number(await canvas.getAttribute('data-road-chunk-last')),
    routeAnchor: [await canvas.getAttribute('data-route-anchor-x'), await canvas.getAttribute('data-route-anchor-z')],
    environment: {
      runner: 'GitHub Actions ubuntu-24.04',
      browser: page.context().browser()?.version() ?? 'unknown',
      renderer: 'Chromium software WebGL (SwiftShader)',
    },
  };
  expect(metrics.averageFps).toBeGreaterThan(0);
  expect(metrics.frameTimeP95Ms).toBeGreaterThan(0);
  expect(metrics.drawCalls).toBeGreaterThan(0);
  expect(metrics.activeRoadChunks).toBe(8);
  expect(metrics.roadCoverageBehindM).toBe(96);
  expect(metrics.roadCoverageAheadM).toBe(240);
  expect(metrics.firstChunk).toBeGreaterThan(initial.firstChunk);
  expect(metrics.lastChunk).toBeGreaterThan(metrics.firstChunk);
  expect(metrics.sceneGeometries).toBe(initial.sceneGeometries);
  expect(metrics.geometries).toBe(warm.geometries);
  expect(metrics.geometries).toBeLessThanOrEqual(metrics.sceneGeometries);
  expect(metrics.textures).toBe(warm.textures);
  expect(metrics.sceneObjects).toBe(initial.objects);
  expect(metrics.routeAnchor).toEqual(initial.routeAnchor);

  mkdirSync('docs/evidence', { recursive: true });
  const evidence = JSON.stringify({ initial, after30SimulatedSeconds: warm, after120SimulatedSeconds: metrics }, null, 2);
  writeFileSync('docs/evidence/phase01-performance-120s.json', evidence);
  // Also emitted to the job log so the measurements are readable without downloading the artifact.
  console.log(`PHASE01_PERFORMANCE_EVIDENCE ${JSON.stringify({ initial, after30SimulatedSeconds: warm, after120SimulatedSeconds: metrics })}`);
  await testInfo.attach('phase01-performance-120s.json', { body: Buffer.from(evidence), contentType: 'application/json' });
});

test('captures and checks automotive layouts and eight visual states at each required viewport', async ({ page }) => {
  test.setTimeout(180_000);
  await startApp(page);
  mkdirSync('docs/evidence', { recursive: true });

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await selectScenario(page, 'S01');
    await setMode(page, 'Driving');
    await setTheme(page, 'night');
    const suffix = `${viewport.width}x${viewport.height}`;
    const capture = async (state: string) => {
      await page.screenshot({ path: `docs/evidence/phase01-${state}-${suffix}.png`, fullPage: false, animations: 'disabled', timeout: 45_000 });
    };
    const checkFit = async () => {
      for (const selector of ['.topbar', '.settings-button', '.instrument-panel', '.route-panel', '.maneuver-panel', '.mode-controls', '.demo-bar', '.scenario-control select']) {
        const element = page.locator(selector);
        await expect(element).toBeVisible();
        const bounds = await element.evaluate((node) => {
          const rect = node.getBoundingClientRect();
          return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
        });
        expect(bounds.left, `${selector} left edge at ${suffix}`).toBeGreaterThanOrEqual(0);
        expect(bounds.top, `${selector} top edge at ${suffix}`).toBeGreaterThanOrEqual(0);
        expect(bounds.right, `${selector} right edge at ${suffix}`).toBeLessThanOrEqual(viewport.width + 1);
        expect(bounds.bottom, `${selector} bottom edge at ${suffix}`).toBeLessThanOrEqual(viewport.height + 1);
      }
      const canvasBox = await page.locator('canvas[data-renderer="ready"]').boundingBox();
      expect(canvasBox).not.toBeNull();
      expect(canvasBox!.width).toBeGreaterThan(viewport.width * 0.95);
      expect(canvasBox!.height).toBeGreaterThan(viewport.height * 0.6);
    };

    await checkFit();
    await capture('driving-night');
    await setMode(page, 'Navigation');
    await capture('navigation-night');
    await setMode(page, 'Overview');
    await capture('overview-night');
    await setTheme(page, 'day');
    await capture('overview-day');
    await setTheme(page, 'night');
    await capture('overview-night-restored');

    await setMode(page, 'Driving');
    await setTheme(page, 'day');
    await selectScenario(page, 'S07');
    await page.getByRole('button', { name: 'Start simulation' }).click();
    await expect(page.locator('.warning-strip')).toBeVisible({ timeout: 4_000 });
    await checkFit();
    await capture('active-traffic-warning');

    await setTheme(page, 'night');
    await selectScenario(page, 'S02', 4);
    await page.getByRole('button', { name: 'Start simulation' }).click();
    await expect.poll(async () => Number(await page.locator('.app-shell').getAttribute('data-sim-time'))).toBeGreaterThan(2.8);
    await expect.poll(async () => Number(await page.locator('canvas').getAttribute('data-camera-heading'))).toBeGreaterThan(0.8);
    await checkFit();
    await capture('intersection-turn');

    await selectScenario(page, 'S10', 4);
    await page.getByRole('button', { name: 'Start simulation' }).click();
    await expect(page.locator('.app-shell')).toHaveAttribute('data-navigation-status', 'ARRIVED', { timeout: 8_000 });
    await checkFit();
    await capture('arrival');
  }
});
