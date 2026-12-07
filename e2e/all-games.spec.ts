import { expect, test, type Page, type Locator } from '@playwright/test';

async function begin(page: Page, slug: string) {
  await page.goto('/games/' + slug + '/play');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const surface = page.getByTestId('physical-game-surface');
  await expect(surface).toBeVisible();
  return surface;
}

async function result(page: Page, gameId: string, expected: Record<string, unknown>, expectedRank?: string) {
  await expect(page.getByText('Run complete', { exact: true })).toBeVisible({ timeout: 30000 });
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').records ?? [])).toHaveLength(1);
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').records);
  expect(records[0]).toMatchObject({ gameId, ...expected });
  expect(Number.isFinite(records[0].score)).toBe(true);
  expect(records[0].score).toBeGreaterThanOrEqual(0);
  if (records[0].unit === 'cpm') expect(records[0].score).toBeLessThanOrEqual(500);
  if (gameId === 'search' && records[0].invalidTrials === 1) expect(records[0].score).toBeLessThanOrEqual(175.4);
  if (expectedRank) await expect(page.getByText(expectedRank, { exact: true })).toBeVisible();
  const score = records[0].score;
  await page.reload();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('axies.state.v1') ?? '{}').records);
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({ gameId, score });
}

async function signature(locator: Locator) {
  return locator.locator('svg').evaluateAll((svgs) => svgs.map((svg) => {
    const shape = svg.firstElementChild;
    return [shape?.tagName, shape?.getAttribute('points'), shape?.getAttribute('fill'), svg.getAttribute('style')].join('|');
  }).join(';'));
}

test('Target Rush completes twelve hits and persists the measured record', async ({ page }) => {
  const surface = await begin(page, 'target-rush');
  for (let i = 0; i < 12; i++) {
    await surface.getByRole('button', { name: 'Hit the target' }).click();
    await page.waitForTimeout(110);
  }
  await result(page, 'target', { validTrials: 12, invalidTrials: 0, inputMethod: 'mouse' });
});

test('Choice Reaction completes all twelve visible arrow prompts', async ({ page }) => {
  const surface = await begin(page, 'choice-reaction');
  const cue = surface.getByTestId('choice-stimulus');
  for (let i = 0; i < 12; i++) {
    await expect(cue).toHaveAttribute('aria-label', /^(Left|Right|Up|Down)$/);
    const direction = await cue.getAttribute('aria-label');
    await surface.getByRole('button', { name: direction!, exact: true }).click();
    if (i < 11) await expect(cue).toHaveAttribute('aria-label', 'Wait for the arrow…');
  }
  await result(page, 'choice', { validTrials: 12, invalidTrials: 0, inputMethod: 'mouse', rulesVersion: '1.2.0' });
});

test('Start Reaction completes five valid launches', async ({ page }) => {
  const surface = await begin(page, 'start-reaction');
  const cue = surface.locator('p[aria-live="polite"]');
  for (let i = 0; i < 5; i++) {
    await expect(cue).toHaveText('Lights out — launch!', { timeout: 12000 });
    await page.waitForTimeout(200);
    await surface.getByRole('button', { name: 'Lights out — launch!' }).click();
    if (i < 4) await expect(cue).toHaveText('Lights on — hold.');
  }
  await result(page, 'start', { validTrials: 5, invalidTrials: 0, inputMethod: 'mouse' });
});

test('Route Planning completes eight visible arithmetic puzzles', async ({ page }) => {
  const surface = await begin(page, 'route-planning');
  const options = surface.getByTestId('route-options');
  for (let i = 1; i <= 8; i++) {
    await expect(options).toHaveAttribute('data-round', String(i));
    const buttons = options.getByRole('button');
    const totals = await buttons.evaluateAll((nodes) => nodes.map((node) => Array.from(node.querySelectorAll('span')).filter(el => el.children.length === 0 && /^\d+$/.test(el.textContent?.trim() ?? '')).reduce((sum, el) => sum + Number(el.textContent), 0)));
    expect(totals).toHaveLength(3);
    await buttons.nth(totals.indexOf(Math.min(...totals))).click();
  }
  await result(page, 'route', { validTrials: 8, invalidTrials: 0, inputMethod: 'mouse', rulesVersion: '1.3.0' });
});

test('Shape Matching completes eight visually identical choices', async ({ page }) => {
  const surface = await begin(page, 'shape-matching');
  const options = surface.getByTestId('shape-options');
  for (let i = 1; i <= 8; i++) {
    await expect(options).toHaveAttribute('data-round', String(i));
    const target = await signature(surface.getByTestId('shape-target'));
    const buttons = options.getByRole('button');
    const matches = await Promise.all(Array.from({ length: 4 }, (_, index) => signature(buttons.nth(index))));
    const index = matches.indexOf(target);
    expect(index).toBeGreaterThanOrEqual(0);
    await buttons.nth(index).click();
  }
  await result(page, 'shape', { validTrials: 8, invalidTrials: 0, inputMethod: 'mouse', rulesVersion: '1.3.0' });
});

test('Visual Search wrong selection advances exactly one round; remaining correct choices complete', async ({ page }) => {
  const surface = await begin(page, 'visual-search');
  const grid = surface.getByTestId('search-grid');
  for (let round = 1; round <= 10; round++) {
    await expect(grid).toHaveAttribute('data-round', String(round));
    const buttons = grid.getByRole('button');
    const kinds = await buttons.evaluateAll(nodes => nodes.map(node => {
      const shape = node.querySelector('svg')?.firstElementChild;
      return (shape?.tagName ?? '') + (shape?.getAttribute('points') ?? '');
    }));
    const odd = kinds.findIndex(kind => kinds.filter(item => item === kind).length === 1);
    expect(odd).toBeGreaterThanOrEqual(0);
    await buttons.nth(round === 1 ? (odd + 1) % kinds.length : odd).click();
  }
  await result(page, 'search', { validTrials: 9, invalidTrials: 1, inputMethod: 'mouse', rulesVersion: '1.4.0' });
});

test('Command Input completes eight sequences using visible arrows', async ({ page }) => {
  const surface = await begin(page, 'command-input');
  const sequence = surface.getByTestId('command-sequence');
  for (let i = 1; i <= 8; i++) {
    await expect(sequence).toHaveAttribute('data-round', String(i));
    const directions = await sequence.locator('[aria-label]').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')!));
    expect(directions).toHaveLength(4);
    for (const direction of directions) await page.keyboard.press('Arrow' + direction);
  }
  await result(page, 'command', { validTrials: 8, invalidTrials: 0, inputMethod: 'keyboard', rulesVersion: '1.3.0' });
});

for (const [rounds, gridSize, maxScore] of [[6, 4, 24], [10, 5, 50]] as const) {
  test(`Visual Memory completes ${rounds} rounds on ${gridSize}x${gridSize} from observed flashes`, async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => {
    const captured: Record<string, number[]> = {};
    Object.assign(window, { axiesTestFlashes: captured });
    const observer = new MutationObserver(() => {
      const grid = document.querySelector('[data-testid="memory-grid"]');
      const round = grid?.getAttribute('data-round');
      if (!grid || !round) return;
      const seen = captured[round] ?? (captured[round] = []);
      grid.querySelectorAll('button').forEach((button, index) => {
        if (button.style.transform === 'scale(0.94)' && !seen.includes(index)) seen.push(index);
      });
    });
    observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'data-round'] });
  });
  await page.goto('/games/visual-memory/play');
  await page.locator('details summary').click();
  await page.locator('#setting-rounds').selectOption(String(rounds));
  await page.locator('#setting-grid').selectOption(String(gridSize));
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const surface = page.getByTestId('physical-game-surface');
  const grid = surface.getByTestId('memory-grid');
  let total = 0;
  for (let round = 1; round <= rounds; round++) {
    await expect(grid).toHaveAttribute('data-round', String(round));
    const buttons = grid.getByRole('button');
    await expect(buttons.first()).toBeEnabled({ timeout: 10000 });
    const seen = await page.evaluate((n) => (window as unknown as { axiesTestFlashes: Record<string, number[]> }).axiesTestFlashes[String(n)] ?? [], round);
    expect(seen).toHaveLength(3 + Math.floor((round - 1) / 2));
    total += seen.length;
    for (const index of seen) await buttons.nth(index).click();
  }
  expect(total).toBe(maxScore);
  await result(page, 'memory', { validTrials: total, invalidTrials: 0, score: total, inputMethod: 'mouse', rulesVersion: '1.4.0', settings: { rounds: String(rounds), grid: String(gridSize) } }, 'Grandmaster');
  for (const path of ['/profile', '/statistics', '/leaderboards?game=visual-memory', '/games/visual-memory']) {
    await page.goto(path);
    await expect(page.getByText('Grandmaster', { exact: true })).toBeVisible();
  }
  });
}

test('Beat Accuracy completes a no-input run with all beats missed', async ({ page }) => {
  await begin(page, 'beat-accuracy');
  await result(page, 'beat', { validTrials: 0, invalidTrials: 16, inputMethod: 'unknown', score: 1000, rulesVersion: '1.2.0' });
});

test('4-Key Accuracy completes a no-input run and records all missed notes', async ({ page }) => {
  await begin(page, 'four-key-accuracy');
  await result(page, 'fourkey', { validTrials: 0, invalidTrials: 24, inputMethod: 'unknown', score: 0, rulesVersion: '1.2.0' });
});
