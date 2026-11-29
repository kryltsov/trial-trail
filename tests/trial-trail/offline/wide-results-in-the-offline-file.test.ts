import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { SIMPLE_CHART_TALLEST, simpleChartHeight } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { heldChartHeight } from '$lib/trial-trail/mortgage-vs-super/screen/hold.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, CHART, CLOSE, CONTROLS, offlineSession, openDrawer, refusedOn, RESULTS, RESULTS_WIDTH, styledOn, TEXT_WIDTH, textLeft, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The results on a wide screen (step 8b of the simple version, the owner, 2026-11-22), at 1280,
 * 1600 and 2400 wide with the first example typed in and the drawer open, in the offline file:
 * - the results are as wide as their column allows, at most 1,100 px, centred in it, and the
 *   calculator's heading lines up with their lines of text (step 11: a 46rem column centred under
 *   the chart; until then, the results' left edge);
 * - the chart is as wide as the results, and as tall as its rule gives for that width, never more
 *   than 420 px; since step 15 (the owner, 2026-11-25) that is with the drawer closed: open, with
 *   all of the result held in one column, it is drawn taller to fill the window less one line
 *   (`heldChartHeight`), never shorter than that rule gives;
 * - every line of text in the results is at most 46rem;
 * - the chart and its point lines fit a window 900 px tall: from the top of the chart's key to the
 *   foot of the last point line;
 * - no style attribute, nothing refused.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** The widest paragraph or list line shown in the results column. */
const widestLine = (page: Page) =>
	page.evaluate((results) => Math.max(...[...document.querySelectorAll<HTMLElement>(`${results} p, ${results} li`)].filter((el) => el.offsetParent !== null).map((el) => el.getBoundingClientRect().width)), RESULTS);

for (const width of [1280, 1600, 2400]) {
	describe(`at ${width}`, () => {
		let context: BrowserContext;
		let page: Page;

		beforeAll(async () => {
			({ context, page } = await session.open({ width }));
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			await page.evaluate(() => window.scrollTo(0, 0));
		}, 120_000);

		afterAll(async () => {
			await context?.close();
		});

		it('the results as wide as their column allows, at most 1,100 px, centred in it; the heading lined up with their text', async () => {
			const results = await boxOf(page, RESULTS);
			const drawer = await boxOf(page, CONTROLS);
			// The column: from the page's left margin (24 px) to 2.5rem short of the drawer.
			const column = { left: 24, right: drawer.left - 40 };
			expect(results.width).toBeCloseTo(Math.min(RESULTS_WIDTH, column.right - column.left), 0);
			expect(Math.abs(results.left - column.left - (column.right - results.right))).toBeLessThanOrEqual(1);
			expect((await boxOf(page, '.tt h1')).left).toBeCloseTo(textLeft(results), 0);
		});

		it('the chart as wide as the results, as tall as its rule gives, never more than 420 px (closed: open and held, taller to fill the window)', async () => {
			const results = await boxOf(page, RESULTS);
			const chart = await boxOf(page, CHART);
			expect(chart.width).toBeCloseTo(results.width, 0);
			// Step 15: open, all of the result held, the height the held chart's rule gives for this
			// window, from the page's own measures (the offline file has no header).
			const held = await page.evaluate(() => {
				const part = document.querySelector('[data-column="results"] [data-held]')!.getBoundingClientRect();
				const line = document.querySelector('[data-column="results"] [data-hold-lines] li')!;
				return { all: document.querySelector('.tt-frame')!.classList.contains('tt-hold-all'), part: part.height, line: parseFloat(getComputedStyle(line).lineHeight), window: innerHeight };
			});
			expect(held.all).toBe(true);
			expect(chart.height).toBe(heldChartHeight({ window: held.window, header: 0, around: held.part - chart.height, reserve: held.line, width: Math.round(chart.width) }));
			expect(chart.height).toBeGreaterThanOrEqual(simpleChartHeight(Math.round(chart.width)));
			// At its widest from 2400; at 1600 the wider drawer of step 11 (512 px) leaves the results 1,024.
			if (width >= 2400) expect(chart.width).toBe(RESULTS_WIDTH);
			// Open, in a window too short to hold all of the result (audit, step 15): the chart's own height
			// for the open width, never more than 420 px, as before step 15.
			await page.setViewportSize({ width, height: 500 });
			await expect.poll(() => page.evaluate(() => document.querySelector('.tt-frame')!.classList.contains('tt-hold-all'))).toBe(false);
			await page.waitForTimeout(400);
			const own = await boxOf(page, CHART);
			expect(own.width).toBeCloseTo(chart.width, 0);
			expect(own.height).toBe(simpleChartHeight(Math.round(own.width)));
			expect(own.height).toBeLessThanOrEqual(SIMPLE_CHART_TALLEST);
			await page.setViewportSize({ width, height: 900 });
			await page.waitForTimeout(400);
			// Closed, nothing is held: as tall as its rule gives for its width, never more than 420 px.
			await page.locator(CLOSE).click();
			await page.waitForFunction(() => (document.querySelector('[data-column="controls"]')?.getAnimations().length ?? 0) === 0);
			await page.waitForTimeout(400);
			const closed = await boxOf(page, CHART);
			expect(closed.height).toBe(simpleChartHeight(Math.round(closed.width)));
			expect(closed.height).toBeLessThanOrEqual(SIMPLE_CHART_TALLEST);
			await openDrawer(page);
			await page.evaluate(() => window.scrollTo(0, 0));
			await page.waitForTimeout(400);
		});

		it('every line of text in the results at most 46rem', async () => {
			expect(await widestLine(page)).toBeLessThanOrEqual(TEXT_WIDTH + 0.5);
		});

		it('the chart and its point lines fit a window 900 px tall', async () => {
			const key = await boxOf(page, '[data-block="chart"] .tt-key');
			const last = await page.evaluate(() => Math.max(...[...document.querySelectorAll('[data-block="chart"] [data-block="chart-words"] [data-line]')].map((el) => el.getBoundingClientRect().bottom)));
			expect(last - key.top).toBeLessThanOrEqual(900);
		});

		it('no style attribute, nothing refused', async () => {
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
		});
	});
}

describe('The whole run', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
