import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { frames, layoutChanges, layoutOf, slowDrag, typeSpareExample, watchLayout } from '../lib/spare-field.js';

/**
 * A two-column drawer made too tall for the window by a drag (steps 18b and 18c of the simple
 * version, the owner, 2026-11-26).
 *
 * One or two columns are decided by the window alone (step 18c: the results keep 46rem beside the
 * drawer and the window has 75rem below the header), so a figure changed later keeps two columns even
 * when "Your own figures" then grows past the window. At the browser's usual text size no measured case
 * does (the tallest, 1,194 px, is under 75rem); with a reader's larger text it can. Here the default
 * text is 20 px, as a reader can set in their browser, so 75rem is 1,500 px; the window is as tall as
 * the drawer at rest (over 1,500 px, so two columns), and dragging the salary sacrifice to $20,000 makes
 * the drawer taller than the window. Then:
 * - nothing changes while the button is down;
 * - on release the drawer keeps its two columns and moves with the page instead of being held
 *   (`tt-whole-loose`), the one change of layout;
 * - its last field, "Extra you could spare", can be scrolled wholly into the window;
 * - a window under 75rem is one column.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const taller = (page: Parameters<typeof frames>[0]) =>
	page.locator('[data-column="controls"]').evaluate((drawer) => Math.max(...[...drawer.querySelectorAll(':scope > section')].map((section) => section.getBoundingClientRect().height)));

describe('A two-column drawer a drag has made too tall for the window', () => {
	it('keeps its two columns and moves with the page, decided on release; its last field can be scrolled to; under 75rem, one column', async () => {
		const { context, page } = await session.open({ width: 2540, height: 1900 });
		const cdp = await context.newCDPSession(page);
		await cdp.send('Page.enable');
		await cdp.send('Page.setFontSizes', { fontSizes: { standard: 20 } });
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('20px');
		await typeSpareExample(page);
		await frames(page);

		// As tall as the drawer at rest, and at least 75rem: two columns, held.
		const atRest = await taller(page);
		const height = Math.max(1500, Math.ceil(atRest));
		await page.setViewportSize({ width: 2540, height });
		await expect.poll(() => layoutOf(page), { timeout: 10_000 }).toBe('tt-whole');

		await watchLayout(page);
		await slowDrag(page, 'existingSacrificePerYear', [1.05], { steps: 40, release: false });
		expect(await layoutChanges(page)).toEqual([]);
		await page.mouse.up();
		await frames(page);
		expect(await page.locator('#tt-existingSacrificePerYear-box').inputValue()).toBe('20,000');
		expect(await taller(page)).toBeGreaterThan(height);
		expect(await layoutChanges(page)).toEqual(['tt-whole -> tt-whole tt-whole-loose']);
		expect(await page.locator('[data-column="controls"]').evaluate((el) => getComputedStyle(el).position)).not.toBe('sticky');

		await page.locator('[data-field="extraPerYear"]').evaluate((el) => el.scrollIntoView({ block: 'end' }));
		await frames(page);
		const last = await page.locator('[data-field="extraPerYear"]').evaluate((el) => {
			const r = el.getBoundingClientRect();
			return { top: r.top, bottom: r.bottom };
		});
		expect(last.top).toBeGreaterThanOrEqual(0);
		expect(last.bottom).toBeLessThanOrEqual(height + 0.5);

		await page.setViewportSize({ width: 2540, height: 1499 });
		await expect.poll(() => layoutOf(page), { timeout: 10_000 }).not.toContain('tt-whole');
		await context.close();
	});
});
