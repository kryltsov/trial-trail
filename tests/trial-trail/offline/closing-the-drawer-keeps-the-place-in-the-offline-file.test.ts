import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, CLOSE, CONTROLS, OPEN, offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * Closing the drawer far down the page keeps the visitor's place (step 12 of the simple version,
 * item 4, 2026-11-24). With one scroll, closing takes away the room the result was
 * held in at once, and the grid lets the drawer's column go once its slide ends; without help
 * everything after the chart would jump up by more than 1,000 px. The calculator notes the first
 * block of the results still in view and keeps it where it was in the window:
 * - closed with the lowest field in view, the result held: the chart stays where it was;
 * - closed with only the drawer's foot in view (its band and "Close" still held at the top), the
 *   result let go above it: "Two things the figures do not show.", just below, stays where it was.
 * And opening far down the page brings the drawer's top into view, with the focus on "Close" (the
 * owner, 2026-11-24): the drawer starts level with the heading, so from far down none of it would
 * show. Checked in the offline file at 1280 x 800 and 1600 x 900 with the first example typed in.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const CHART = '[data-column="results"] [data-chart-room] > .tt-simple';
const ABOUT = '[data-block="about"]';
const settled = (page: Page) => page.waitForFunction((controls) => (document.querySelector(controls)?.getAnimations().length ?? 0) === 0, CONTROLS).then(() => page.waitForTimeout(400));

for (const { width, height } of [
	{ width: 1280, height: 800 },
	{ width: 1600, height: 900 }
]) {
	describe(`At ${width} x ${height}`, () => {
		let context: BrowserContext;
		let page: Page;

		beforeAll(async () => {
			({ context, page } = await session.open({ width, height }));
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
		}, 120_000);

		afterAll(async () => {
			await context?.close();
		});

		it('closed with the result held beside the lowest field: the chart stays where it was', async () => {
			await page.evaluate(() => window.scrollTo(0, 0));
			await page.locator('[data-field="retirementAge"]').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
			await page.waitForTimeout(100);
			const before = await boxOf(page, CHART);
			const scrolled = await page.evaluate(() => window.scrollY);
			await page.locator(CLOSE).click();
			await settled(page);
			expect(await page.locator(CONTROLS).isVisible()).toBe(false);
			expect(Math.abs((await boxOf(page, CHART)).top - before.top)).toBeLessThanOrEqual(1);
			// The page itself moved: the room the chart was held in has gone.
			expect(await page.evaluate(() => window.scrollY)).toBeLessThan(scrolled - 500);
			expect(await page.evaluate(() => document.activeElement?.getAttribute('data-block'))).toBe('drawer-open');
		});

		it('opened from far down: the drawer\'s top is brought into view, the focus on "Close"', async () => {
			await page.evaluate((about) => window.scrollBy(0, document.querySelector(about)!.getBoundingClientRect().top - 300), ABOUT);
			await page.locator(OPEN).click();
			await settled(page);
			const drawer = await boxOf(page, CONTROLS);
			expect(drawer.top).toBeGreaterThanOrEqual(-1);
			expect(drawer.top).toBeLessThanOrEqual(1);
			expect(await page.evaluate(() => document.activeElement?.getAttribute('data-block'))).toBe('drawer-close');
		});

		it("closed with only the drawer's foot in view, the result let go: the line after it stays where it was", async () => {
			// The drawer's foot 120 px down the window: its band, with "Close", is still held at the top.
			await page.evaluate((controls) => window.scrollBy(0, document.querySelector(controls)!.getBoundingClientRect().bottom - 120), CONTROLS);
			expect((await boxOf(page, CLOSE)).top).toBeGreaterThanOrEqual(-0.5);
			const two = '[data-column="results"] [data-line="two-things"]';
			const before = await boxOf(page, two);
			expect(before.top).toBeCloseTo(120 + 8, -1);
			await page.locator(CLOSE).click();
			await settled(page);
			expect(Math.abs((await boxOf(page, two)).top - before.top)).toBeLessThanOrEqual(1);
		});
	});
}

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
