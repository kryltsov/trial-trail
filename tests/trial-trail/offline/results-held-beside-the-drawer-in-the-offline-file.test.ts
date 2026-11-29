import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, CONTROLS, offlineSession, refusedOn, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The result held beside the open drawer (step 12 of the simple version, the owner's option D,
 * 2026-11-23). With the first example typed in and the lowest field ("Retirement age") brought into
 * view by the page's scroll, the chart's key, its drawing, its readout line, all four point lines
 * and the today's-dollars line (held with them since this step, the owner, 2026-11-24) are in the
 * window, at its top (the offline file has no header), beside the drawer and clear of it.
 *
 * Scrolled past the drawer's end, the held part has let go where the drawer ends (the owner,
 * 2026-11-24), and everything after it ("Two things the figures do not show." first) starts below
 * the drawer, so nothing passes under the held part unread.
 *
 * Every line is drawn once, in reading and printing order: the scenario line, the point lines,
 * today's dollars, "Two things", the lawful statement (the throwaway option D drew the point lines
 * twice). Checked in the offline file at 1280 x 800, 1600 x 900 and 2400 x 1100. (Until step 14 the
 * widest case was 2400 x 1300; there the drawer now fits the window in two columns and nothing in the
 * results is held, by design: `drawer-in-two-columns-in-the-offline-file.test.ts`. At 2400 x 1100 the
 * two-column drawer does not fit, and the held part, about 810 px, does.)
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const IN_CALCULATOR = '[data-view="calculator"]';

for (const { width, height } of [
	{ width: 1280, height: 800 },
	{ width: 1600, height: 900 },
	{ width: 2400, height: 1100 }
]) {
	describe(`At ${width} x ${height}`, () => {
		let context: BrowserContext;
		let page: Page;

		beforeAll(async () => {
			({ context, page } = await session.open({ width, height }));
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			await page.evaluate(() => window.scrollTo(0, 0));
		}, 120_000);

		afterAll(async () => {
			await context?.close();
		});

		it('each line is drawn once, in reading order, with today\'s dollars straight after the point lines', async () => {
			const order = await page.evaluate(
				(scope) => [...document.querySelectorAll(`${scope} [data-line], ${scope} [data-column="results"] [data-lawful]`)].map((el) => el.getAttribute('data-line') ?? 'lawful'),
				IN_CALCULATOR
			);
			expect(new Set(order).size).toBe(order.length);
			expect(order[0]).toBe('scenario');
			expect(order.slice(-3)).toEqual(['todays-dollars', 'two-things', 'lawful']);
			expect(order.filter((id) => !['scenario', 'todays-dollars', 'two-things', 'lawful'].includes(id))).toEqual(['A', 'B', 'atB', 'C']);
		});

		it('with the lowest field in view: the chart, its key and readout, the four lines and today\'s dollars are held in the window, beside the drawer', async () => {
			await page.locator('[data-field="retirementAge"]').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
			await page.waitForTimeout(100);
			expect(await page.locator('.tt-frame').evaluate((el) => el.classList.contains('tt-hold-all'))).toBe(true);
			const drawer = await boxOf(page, CONTROLS);
			const held = await boxOf(page, '[data-held]');
			expect(held.top).toBeCloseTo(0, 0);
			const parts = ['[data-held] .tt-key', '[data-held] svg[viewBox]', '[data-held] [data-readout]', '[data-held] [data-line="A"]', '[data-held] [data-line="B"]', '[data-held] [data-line="atB"]', '[data-held] [data-line="C"]', '[data-held] [data-line="todays-dollars"]'];
			for (const part of parts) {
				const box = await boxOf(page, part);
				expect(box.top, part).toBeGreaterThanOrEqual(-0.5);
				expect(box.bottom, part).toBeLessThanOrEqual(height + 0.5);
				expect(box.right, part).toBeLessThanOrEqual(drawer.left + 0.5);
			}
			const field = await boxOf(page, '[data-field="retirementAge"]');
			expect(field.bottom).toBeLessThanOrEqual(height + 0.5);
		});

		it('past the drawer\'s end it has let go there, and what follows starts below the drawer', async () => {
			await page.evaluate((controls) => {
				const end = document.querySelector(controls)!.getBoundingClientRect().bottom;
				window.scrollBy(0, end - 300);
			}, CONTROLS);
			const drawer = await boxOf(page, CONTROLS);
			expect(drawer.bottom).toBeCloseTo(300, 0);
			const held = await boxOf(page, '[data-held]');
			expect(held.top).toBeLessThan(0);
			expect(held.bottom).toBeCloseTo(drawer.bottom, 0);
			const two = await boxOf(page, '[data-column="results"] [data-line="two-things"]');
			expect(two.top).toBeGreaterThanOrEqual(drawer.bottom - 0.5);
			expect((await boxOf(page, '.tt-after')).top).toBeCloseTo(drawer.bottom, 0);
		});

		it('no style attribute, nothing refused', async () => {
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
		});
	});
}

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
