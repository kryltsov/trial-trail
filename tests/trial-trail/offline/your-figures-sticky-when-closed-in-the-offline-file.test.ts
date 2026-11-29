import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, CLOSE, CONTROLS, OPEN, offlineSession, refusedOn, RESULTS, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * With the drawer closed, "Your figures" stays in view as the page scrolls (step 8b of the simple
 * version, the owner, 2026-11-22): at the window's top in the offline file (no header), all the way
 * down the calculator, through the results, the statements and the box after them, which end the
 * results column ("How this calculator works" did until step 20, when it moved to the walk). Pressed there, it opens the drawer, which is beside the visitor at once.
 * Checked at 1600 wide with the first example typed in.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('"Your figures" stays in view while the drawer is closed', () => {
	it('kept at the window\'s top as the page scrolls, to the end of the calculator; pressed there, it opens the drawer in the window', async () => {
		const { context, page } = await session.open({ width: 1600 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.locator(CLOSE).click();
		await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
		expect(await page.locator(OPEN).textContent()).toBe(TEXT.drawer.open);

		const results = await boxOf(page, RESULTS);
		// The statements and the box after them are in the results column. Step 20: the box, as the
		// column's last block on screen, in place of "How this calculator works" (now in the walk, and
		// in this column for paper only, so of no size on screen).
		const last = await boxOf(page, '[data-block="before-calculator"]');
		expect(last.height).toBeGreaterThan(0);
		expect(last.bottom).toBeLessThanOrEqual(results.bottom + 0.5);

		// Since step 10 "Your figures" is a button with an outline, in a band held at the window's top
		// with a little room above and below it: the band's top is the window's, the button inside it.
		for (const by of [1500, 3000, 4500]) {
			await page.evaluate((top) => window.scrollTo(0, top), by);
			const band = await boxOf(page, '.tt-drawer-open');
			const open = await boxOf(page, OPEN);
			// The band, held: its top is the window's, its bottom inside the window.
			expect(band.top, `scrolled ${by}`).toBe(0);
			expect(band.bottom, `scrolled ${by}`).toBeLessThanOrEqual(900);
			// The button inside the band.
			expect(open.top).toBeGreaterThanOrEqual(band.top);
			expect(open.top).toBeGreaterThan(0);
			expect(open.bottom).toBeLessThanOrEqual(band.bottom);
		}
		await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
		const atEnd = await boxOf(page, OPEN);
		expect(atEnd.bottom).toBeGreaterThan(0);
		expect(atEnd.top).toBeLessThan(900);

		await page.locator(OPEN).click();
		await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(true);
		const drawer = await boxOf(page, CONTROLS);
		expect(drawer.top).toBeLessThan(900);
		expect(drawer.bottom).toBeGreaterThan(0);
		expect(await refusedOn(page)).toEqual([]);
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
