import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, CLOSE, CONTROLS, offlineSession, RESULTS, refusedOn, styledOn, textLeft, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The controls drawer starts as high as the page's heading (step 10 of the simple version, the owner,
 * 2026-11-23): on a wide screen its top is level with the top of "Mortgage Offset vs Super", because
 * the heading and the calculator are one grid. It is never `position: fixed`. Since step 12 (the
 * owner's option D, 2026-11-23) it moves with the page, and its band with "Close" is what is held at
 * the window's top as the page scrolls (the offline file has no header; until step 12 the whole
 * drawer was a sticky column, held from the window's top to its foot). The
 * heading lines up with the results' lines of text, open or closed (since step 11, the owner,
 * 2026-11-23: the text is a 46rem column centred under the chart, and the heading starts where it
 * does; until then the heading lined up with the results' left edge), and the row of ways back is
 * above both, beside no part of the drawer. Checked in the offline file at 1280, 1600 and 2400 wide.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const H1 = '.tt h1';
const ROW = '[data-block="crumbs"]';

for (const width of [1280, 1600, 2400]) {
	describe(`At ${width} wide`, () => {
		it("the drawer's top is level with the heading's, and the row of ways back is above it", async () => {
			const { context, page } = await session.open({ width });
			await page.evaluate(() => window.scrollTo(0, 0));
			const drawer = await boxOf(page, CONTROLS);
			const heading = await boxOf(page, H1);
			const row = await boxOf(page, ROW);
			expect(Math.abs(drawer.top - heading.top)).toBeLessThanOrEqual(1);
			expect(row.bottom).toBeLessThanOrEqual(heading.top + 0.5);
			expect(row.bottom).toBeLessThanOrEqual(drawer.top + 0.5);
			// The heading sits in the results' column, lined up with their lines of text, clear of the drawer.
			const results = await boxOf(page, RESULTS);
			expect(Math.abs(heading.left - textLeft(results))).toBeLessThanOrEqual(1);
			expect(heading.right).toBeLessThanOrEqual(drawer.left);
			expect(drawer.right).toBe(width);
			expect(await page.locator(CONTROLS).evaluate((el) => getComputedStyle(el).position)).not.toBe('fixed');
			expect(await page.locator('.tt-drawer-top').evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});

		// With the first example typed in, so the page runs on below the drawer (an empty calculator ends
		// with the drawer, and then it moves with the page, as it did in step 9).
		it("scrolled, it moves up with the page, and its band with \"Close\" is held at the window's top", async () => {
			const { context, page } = await session.open({ width });
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			await page.evaluate(() => window.scrollTo(0, 0));
			const arrived = await boxOf(page, CONTROLS);
			await page.evaluate(() => window.scrollTo(0, 400));
			const drawer = await boxOf(page, CONTROLS);
			expect(drawer.top).toBeCloseTo(arrived.top - 400, 0);
			const close = await boxOf(page, CLOSE);
			expect(close.top).toBeGreaterThanOrEqual(-0.5);
			expect(close.bottom).toBeLessThanOrEqual(56.5);
			await context.close();
		});

		it('closed, the heading lines up with the results\' text across the whole width', async () => {
			const { context, page } = await session.open({ width });
			await page.locator(CLOSE).click();
			await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
			// The grid lets the drawer's column go once the slide has ended.
			await expect.poll(async () => Math.round((await boxOf(page, RESULTS)).width)).toBe(Math.min(1100, Math.round(width - 48)));
			const heading = await boxOf(page, H1);
			const results = await boxOf(page, RESULTS);
			expect(Math.abs(heading.left - textLeft(results))).toBeLessThanOrEqual(1);
			await context.close();
		});
	});
}

describe('Around it', () => {
	it('the introduction keeps its own column, with no grid', async () => {
		const { context, page } = await session.open({ width: 1600, view: 'intro' });
		expect(await page.locator('.tt-frame').evaluate((el) => getComputedStyle(el).display)).toBe('block');
		expect(Math.round((await boxOf(page, '.tt-intro')).width)).toBeLessThanOrEqual(736);
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
