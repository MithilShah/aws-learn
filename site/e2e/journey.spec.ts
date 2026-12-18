import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const OVERVIEW = '/aws-sa-pro/sqs/';
const STEPS = [
  'what-is-amazon-sqs',
  'standard-vs-fifo-queues',
  'visibility-timeout-and-polling',
  'dead-letter-queues-and-retries',
  'scaling-sqs-consumers',
  'sqs-design-patterns',
];
const stepUrl = (slug: string) => `/aws-sa-pro/sqs/${slug}/`;
/** Matches a page URL, ignoring any #section the scroll-spy adds. */
const at = (path: string) => new RegExp(`^http://localhost:\\d+${path.replace(/[/.]/g, '\\$&')}(#.*)?$`);

const sidebar = (page: Page) => page.locator('aside.sidebar');
const progressText = (page: Page) => sidebar(page).locator('[data-progress-text]');
const sidebarStep = (page: Page, slug: string) => sidebar(page).locator(`[data-step="${slug}"]`);

test.describe('navigation', () => {
  test('hub → overview → every step with Next, then back with Previous', async ({ page }) => {
    await page.goto('/aws-sa-pro/');
    await page.getByRole('main').getByRole('link', { name: 'Amazon SQS' }).click();
    await expect(page).toHaveURL(at(OVERVIEW));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Amazon SQS Tutorial for Solutions Architects');

    await page.locator('a[rel="next"]').click(); // "Start the journey"
    for (const [i, slug] of STEPS.entries()) {
      await expect(page).toHaveURL(at(stepUrl(slug)));
      await expect(page.locator('.eyebrow')).toHaveText(`Amazon SQS · Step ${i + 1} of 6`);
      await expect(sidebarStep(page, slug).locator('> a')).toHaveAttribute('aria-current', 'page');
      if (i < STEPS.length - 1) await page.locator('a[rel="next"]').click();
    }
    await expect(page.locator('a[rel="next"]')).toHaveCount(0);

    for (const slug of [...STEPS].reverse().slice(1)) {
      await page.locator('a[rel="prev"]').click();
      await expect(page).toHaveURL(at(stepUrl(slug)));
    }
    await page.locator('a[rel="prev"]').click();
    await expect(page).toHaveURL(at(OVERVIEW));
    await expect(page.locator('a[rel="prev"]')).toHaveCount(0);
  });

  test('breadcrumbs lead back to the overview and the hub', async ({ page }) => {
    await page.goto(stepUrl('dead-letter-queues-and-retries'));
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText('Dead-letter queues');
    await crumbs.getByRole('link', { name: 'Amazon SQS' }).click();
    await expect(page).toHaveURL(at(OVERVIEW));
    await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'SA Pro Study Guide' }).click();
    await expect(page).toHaveURL(at('/aws-sa-pro/'));
  });

  test('the sidebar lists every step and outlines the current one', async ({ page }) => {
    await page.goto(stepUrl('standard-vs-fifo-queues'));
    await expect(sidebar(page).locator('.nav-steps > li')).toHaveCount(STEPS.length);
    const outline = sidebarStep(page, 'standard-vs-fifo-queues').locator('.nav-sections a');
    // The outline mirrors the step's own section headings, in order (not the layout's Sources).
    const headings = (await page.locator('article.prose').locator(':is(h2, h3):not(.sources *)').allInnerTexts()).map((t) => t.trim());
    expect(headings.length).toBeGreaterThan(0);
    await expect(outline).toHaveText(headings);
    // Only the current step is expanded.
    await expect(sidebar(page).locator('.nav-sections')).toHaveCount(1);
  });
});

test.describe('progress', () => {
  test('a step is marked done only once its end is reached, and survives a reload', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.goto(stepUrl('standard-vs-fifo-queues'));

    // Precondition: the end of the content starts below the fold.
    const sentinel = page.locator('[data-read-sentinel]');
    expect((await sentinel.boundingBox())!.y).toBeGreaterThan(400);
    await expect(progressText(page)).toHaveText('0 of 6 steps done');
    await expect(sidebarStep(page, 'standard-vs-fifo-queues')).not.toHaveClass(/is-done/);

    await sentinel.scrollIntoViewIfNeeded();
    await expect(progressText(page)).toHaveText('1 of 6 steps done');
    await expect(sidebarStep(page, 'standard-vs-fifo-queues')).toHaveClass(/is-done/);
    // The current step's number is hidden behind the tick once it's done.
    await expect(sidebarStep(page, 'standard-vs-fifo-queues').locator('.nav-step-marker')).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    await expect(sidebarStep(page, 'standard-vs-fifo-queues').locator('[data-done-label]')).toHaveText('(done)');
    await expect(sidebar(page).locator('progress')).toHaveJSProperty('value', 1);

    await page.reload();
    await expect(progressText(page)).toHaveText('1 of 6 steps done');
    await expect(sidebarStep(page, 'standard-vs-fifo-queues')).toHaveClass(/is-done/);

    const stored = await page.evaluate(() => localStorage.getItem('st-aws:sqs'));
    expect(JSON.parse(stored!)).toEqual({ v: 1, done: ['standard-vs-fifo-queues'] });
  });

  test('progress adds up across steps, shows on the overview, and ignores the overview itself', async ({ page }) => {
    // Reaching the end of a step marks it done, whatever the page length.
    const sentinel = page.locator('[data-read-sentinel]');
    await page.goto(stepUrl('what-is-amazon-sqs'));
    await sentinel.scrollIntoViewIfNeeded();
    await expect(progressText(page)).toHaveText('1 of 6 steps done');
    await page.goto(stepUrl('visibility-timeout-and-polling'));
    await sentinel.scrollIntoViewIfNeeded();
    await expect(progressText(page)).toHaveText('2 of 6 steps done');

    await page.goto(OVERVIEW);
    await expect(progressText(page)).toHaveText('2 of 6 steps done');
    const list = page.locator('.journey-trail');
    await expect(list.locator('[data-step="what-is-amazon-sqs"]')).toHaveClass(/is-done/);
    await expect(list.locator('[data-step="visibility-timeout-and-polling"]')).toHaveClass(/is-done/);
    await expect(list.locator('[data-step="standard-vs-fifo-queues"]')).not.toHaveClass(/is-done/);
  });

  test('ignores corrupt saved progress', async ({ page }) => {
    await page.goto(OVERVIEW);
    await page.evaluate(() => localStorage.setItem('st-aws:sqs', '{broken'));
    await page.goto(stepUrl('dead-letter-queues-and-retries'));
    await page.locator('[data-read-sentinel]').scrollIntoViewIfNeeded();
    await expect(progressText(page)).toHaveText('1 of 6 steps done');
  });
});

test.describe('search', () => {
  test('finds a step by its content and links under /aws-sa-pro/', async ({ page }) => {
    await page.goto(stepUrl('dead-letter-queues-and-retries'));
    await page.getByPlaceholder('Search the journeys').fill('message group');

    const results = page.locator('.pagefind-ui__result-link');
    await expect(results.first()).toBeVisible();
    // With a second journey published, the "Journey" filter panel appears.
    await expect(page.locator('.pagefind-ui__filter-panel')).toBeVisible();
    const hrefs = await results.evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs.some((href) => href.startsWith('/aws-sa-pro/sqs/standard-vs-fifo-queues/'))).toBe(true);
    for (const href of hrefs) expect(href).toMatch(/^\/aws-sa-pro\/(sqs|sns|eventbridge|kinesis)\//);

    await page.locator('.pagefind-ui__result-title .pagefind-ui__result-link[href="/aws-sa-pro/sqs/standard-vs-fifo-queues/"]').click();
    await expect(page).toHaveURL(at(stepUrl('standard-vs-fifo-queues')));
  });
});

test.describe('scroll-spy', () => {
  test('highlights the section being read and mirrors it in the URL', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.goto(stepUrl('standard-vs-fifo-queues'));
    const link = sidebar(page).locator('[data-nav-anchor]').first();
    const slug = (await link.getAttribute('data-nav-anchor'))!;
    // First section is highlighted by default, but the URL stays clean.
    await expect(link).toHaveAttribute('aria-current', 'true');
    await expect(page).toHaveURL(/standard-vs-fifo-queues\/$/);

    await page.locator(`#${slug}`).evaluate((el) => el.scrollIntoView());
    await expect(page).toHaveURL(new RegExp(`standard-vs-fifo-queues/#${slug}$`));

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page).toHaveURL(/standard-vs-fifo-queues\/$/);
  });
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the sidebar collapses behind a Menu button', async ({ page }) => {
    await page.goto(stepUrl('standard-vs-fifo-queues'));
    const toggle = page.getByRole('button', { name: 'Menu' });
    const panel = page.locator('#sidebar-panel');

    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(panel.getByRole('link', { name: 'Visibility timeout' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(toggle).toBeFocused();

    // Choosing a section on this page closes the menu.
    await toggle.click();
    const section = panel.locator('.nav-sections a').first();
    await section.click();
    await expect(panel).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test('navigation stays usable: menu open, no Menu button, no progress UI', async ({ page }) => {
    await page.goto(stepUrl('standard-vs-fifo-queues'));
    await expect(page.locator('html')).toHaveClass('no-js');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    await expect(page.locator('#sidebar-panel').getByRole('link', { name: 'Visibility timeout' })).toBeVisible();
    await expect(sidebar(page).locator('.journey-progress')).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('SQS Standard vs FIFO Queues: Ordering and Duplicates');
  });
});

test.describe('analytics', () => {
  test('GoatCounter is loaded once per page (stubbed in tests)', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (req) => {
      if (req.url().startsWith('https://gc.zgo.at/')) requests.push(req.url());
    });
    await page.goto(stepUrl('standard-vs-fifo-queues'));
    await expect(page.locator('script[data-goatcounter]')).toHaveAttribute(
      'data-goatcounter',
      'https://studytrails.goatcounter.com/count',
    );
    await expect.poll(() => requests).toEqual(['https://gc.zgo.at/count.js']);
  });
});
