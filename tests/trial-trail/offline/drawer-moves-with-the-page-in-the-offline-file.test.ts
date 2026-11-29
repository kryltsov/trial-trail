import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, CLOSE, CONTROLS, offlineSession, refusedOn, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * One scroll (step 12 of the simple version, the owner's option D, 2026-11-23): on a wide screen the
 * controls drawer no longer scrolls on its own. It is an ordinary column, as tall as its fields, and
 * moves with the page; its band ("Close", and the heading of the part being read) is held at the
 * window's top (the offline file has no header) while the drawer is in view. The lowest field is
 * reached by the page's own scroll. Step 10's thin drawer scrollbar went with the drawer's scroll
 * (its test, `drawer-scrollbar-thin-in-the-offline-file.test.ts`, was deleted with the owner's
 * approval); here the drawer is checked to have no scroll of its own. Checked in the offline file at
 * 1280 x 800, 1600 x 900 and 2400 x 1100, with the first example typed in. (Until step 14 the widest
 * case was 2400 x 1300; there the drawer now fits the window in two columns and is held whole, by
 * design: `drawer-in-two-columns-in-the-offline-file.test.ts`. At 2400 x 1100 it does not fit, so this
 * wide case is still the one-column drawer moving with the page.)
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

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

		it('the drawer has no scroll of its own: it is as tall as its fields, taller than the window', async () => {
			const drawer = await page.locator(CONTROLS).evaluate((el) => ({
				overflow: getComputedStyle(el).overflowY,
				scrolls: el.scrollHeight > el.clientHeight + 1,
				height: el.getBoundingClientRect().height
			}));
			expect(drawer.overflow).toBe('visible');
			expect(drawer.scrolls).toBe(false);
			expect(drawer.height).toBeGreaterThan(height);
		});

		it('it moves with the page, and its band with "Close" is held at the window\'s top', async () => {
			const before = await boxOf(page, CONTROLS);
			await page.evaluate(() => window.scrollTo(0, 500));
			const after = await boxOf(page, CONTROLS);
			expect(after.top).toBeCloseTo(before.top - 500, 0);
			const close = await boxOf(page, CLOSE);
			expect(close.top).toBeGreaterThanOrEqual(-0.5);
			expect(close.bottom).toBeLessThanOrEqual(56.5);
			// "Close" is the button there, not a heading or a field under it.
			const onTop = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.getAttribute('data-block'), [(close.left + close.right) / 2, (close.top + close.bottom) / 2]);
			expect(onTop).toBe('drawer-close');
		});

		it('the lowest field is brought into view by the page\'s scroll, the drawer\'s own staying at 0', async () => {
			await page.evaluate(() => window.scrollTo(0, 0));
			await page.locator('[data-field="retirementAge"]').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
			const field = await boxOf(page, '[data-field="retirementAge"]');
			expect(field.top).toBeGreaterThanOrEqual(0);
			expect(field.bottom).toBeLessThanOrEqual(height + 0.5);
			expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
			expect(await page.locator(CONTROLS).evaluate((el) => el.scrollTop)).toBe(0);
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
