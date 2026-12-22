import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { simpleChartHeight } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * How much of the result is held beside the open drawer is measured, not read from fixed window
 * heights (step 12 of the simple version; the owner approved it in the plan, 2026-11-24, in place of
 * the throwaway option D's 760 and 600 px): all of it (the chart, its point lines and the
 * today's-dollars line) when it fits the window below the header; the chart alone when only that
 * fits, with three rows of its lines below it (they pass under it); nothing when not even that fits
 * (the drawer still moves with the page).
 *
 * The heights are the page's own: the chart (with its margin) and its lines are measured first, and
 * the window is then set to the edge of each case, within 2 px. The offline file has no header.
 * Since step 15 (the owner, 2026-11-25) the held chart is drawn taller to fill a tall window; the
 * hold is decided from its own height for its width, so the growth is taken off what is measured.
 * Checked at 1280 and 1600 wide, with the first example typed in.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const held = (page: Page) =>
	page.locator('.tt-frame').evaluate((el) => (el.classList.contains('tt-hold-all') ? 'all' : el.classList.contains('tt-hold-chart') ? 'chart' : 'none'));

for (const width of [1280, 1600]) {
	describe(`At ${width} wide`, () => {
		let context: BrowserContext;
		let page: Page;
		let chart = 0;
		let all = 0;

		beforeAll(async () => {
			({ context, page } = await session.open({ width, height: 1200 }));
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			// Settled first: all of it held, and the chart and its lines the same height over three
			// readings 200 ms apart (the chart redraws once its width is known; under load that can lag).
			await page.waitForFunction(() => document.querySelector('.tt-frame')?.classList.contains('tt-hold-all'), undefined, { timeout: 10_000 });
			// The chart's own height for its width: what it was drawn taller by (step 15) taken off.
			const measure = () =>
				page.evaluate(() => {
					const figure = document.querySelector('[data-column="results"] [data-chart-room] > .tt-simple')!;
					const lines = document.querySelector('[data-column="results"] [data-hold-lines]')!;
					const svg = figure.querySelector('svg[viewBox]')!;
					return { figure: figure.getBoundingClientRect().height + parseFloat(getComputedStyle(figure).marginTop), drawn: Number(svg.getAttribute('height')), drawnWidth: Number(svg.getAttribute('width')), seen: svg.getBoundingClientRect().height, lines: lines.getBoundingClientRect().height };
				}).then(({ figure, drawn, drawnWidth, seen, lines }) => {
					// The drawing is as tall as its height attribute says, so taking the growth off is sound.
					expect(seen).toBeCloseTo(drawn, 0);
					const chart = figure - (drawn - simpleChartHeight(drawnWidth));
					return { chart, all: chart + lines };
				});
			let last = await measure();
			let steady = 0;
			while (steady < 2) {
				await page.waitForTimeout(200);
				const now = await measure();
				steady = now.chart === last.chart && now.all === last.all ? steady + 1 : 0;
				last = now;
			}
			({ chart, all } = last);
		}, 120_000);

		afterAll(async () => {
			await context?.close();
		});

		it('a tall window holds all of it; the line between is where it all just fits', async () => {
			expect(await held(page)).toBe('all');
			await page.setViewportSize({ width, height: Math.ceil(all) });
			await expect.poll(() => held(page), { timeout: 10_000 }).toBe('all');
			await page.setViewportSize({ width, height: Math.ceil(all) - 2 });
			await expect.poll(() => held(page), { timeout: 10_000 }).toBe('chart');
		});

		it('a window too short for the lines holds the chart, to where it and three rows of them just fit', async () => {
			const rows = 3 * (await page.locator('[data-column="results"] [data-hold-lines] li').first().evaluate((el) => parseFloat(getComputedStyle(el).lineHeight)));
			await page.setViewportSize({ width, height: Math.ceil(chart + rows) });
			await expect.poll(() => held(page), { timeout: 10_000 }).toBe('chart');
			await page.setViewportSize({ width, height: Math.ceil(chart + rows) - 2 });
			await expect.poll(() => held(page), { timeout: 10_000 }).toBe('none');
		});

		it('nothing held: the results are as on a closed drawer\'s page, the drawer still beside them', async () => {
			expect(await page.locator('[data-held]').evaluate((el) => getComputedStyle(el).position)).toBe('static');
			expect(await page.locator('[data-column="controls"]').isVisible()).toBe(true);
			await page.setViewportSize({ width, height: 1200 });
			await expect.poll(() => held(page), { timeout: 10_000 }).toBe('all');
		});
	});
}

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
