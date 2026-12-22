import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { frames, layoutChanges, layoutOf, slowDrag, typeSpareExample, watchLayout } from '../lib/spare-field.js';

/**
 * Dragging a top slider never changes the drawer's layout (step 18b of the simple version, the owner,
 * 2026-11-26).
 *
 * On the owner's page at 2540 x 1275 a slow drag of the salary sacrifice already in place made the
 * screen flicker, then left the drawer in one long column. Measured on the site: past about $12,500
 * the lines under "Extra you could spare" grew, "Your own figures" became 1,194 px against the 1,187
 * px under the header, the drawer went to one column, the slider moved from under the pointer, the
 * figure fell to $0, the lines shrank, the drawer went back to two columns, and so on: 40 switches in
 * one drag (54 before step 18), and one column after a release at $20,000.
 *
 * Now one or two columns are decided by the window alone (step 18c), and while a slider is pressed
 * neither step 12's hold nor whether two columns are held at the top is decided again (step 18b). For
 * take-home pay and the salary sacrifice, each dragged slowly from its thumb to the left end, across
 * to past the right end and back, then the sacrifice dragged to its right end and released at $20,000:
 * - no change at all of the frame's layout (one or two columns, held or moving with the page, what the
 *   results hold), however brief, during the drags or after the release;
 * - the dragged slider's thumb never moves up or down the window;
 * - after the release at $20,000 on a window tall enough for it (2540 x 1400), two columns, held,
 *   every field of "Your own figures" in the window. On the owner's window and room the drawer, one
 *   field taller with the offset cushion, is in two columns that move with the page.
 *
 * Windows: 2540 x 1400 (the tallest drawer fits); 2540 x 1275 (the owner's window; the offline file has no header, so it has 64 px more
 * room than the site and never switched even before); 2540 x 1211 (the owner's 1,187 px of room in
 * the offline file: before step 18b this one flickered and ended in one column); and 1920 x 1080 (one
 * column, step 12's held result).
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const spread = (tops: number[]) => Math.max(...tops) - Math.min(...tops);

for (const { width, height, after } of [
	{ width: 2540, height: 1400, after: 'tt-whole' },
	{ width: 2540, height: 1275, after: 'tt-whole tt-whole-loose' },
	{ width: 2540, height: 1211, after: 'tt-whole tt-whole-loose' },
	{ width: 1920, height: 1080, after: null }
]) {
	describe(`At ${width} x ${height}`, () => {
		for (const fieldId of ['takeHome', 'existingSacrificePerYear']) {
			it(`${fieldId === 'takeHome' ? 'take-home pay' : 'the salary sacrifice'}: dragged slowly over its whole range and back, the layout never changes and the thumb never moves up or down`, async () => {
				const { context, page } = await session.open({ width, height });
				await typeSpareExample(page);
				await frames(page);
				const before = await layoutOf(page);
				await watchLayout(page);
				const tops = await slowDrag(page, fieldId, [-0.05, 1.05, 0.3]);
				await page.waitForTimeout(300);
				expect(await layoutChanges(page)).toEqual([]);
				expect(await layoutOf(page)).toBe(before);
				expect(spread(tops)).toBeLessThanOrEqual(0.5);
				await context.close();
			});
		}

		it('the salary sacrifice released at $20,000: no change of layout during the drag or after the release' + (after === 'tt-whole' ? '; two columns, held, every field of "Your own figures" in the window' : after ? '; two columns, moving with the page' : ''), async () => {
			const { context, page } = await session.open({ width, height });
			await typeSpareExample(page);
			await frames(page);
			const before = await layoutOf(page);
			if (after) expect(before).toBe(after);
			await watchLayout(page);
			const tops = await slowDrag(page, 'existingSacrificePerYear', [1.05], { steps: 60 });
			await page.waitForTimeout(500);
			expect(await page.locator('#tt-existingSacrificePerYear-box').inputValue()).toBe('20,000');
			expect(await layoutChanges(page)).toEqual([]);
			expect(await layoutOf(page)).toBe(before);
			expect(spread(tops)).toBeLessThanOrEqual(0.5);
			if (after === 'tt-whole') {
				// Scrolled down the page, where the drawer is held at the window's top.
				await page.evaluate(() => window.scrollTo(0, 2000));
				await frames(page);
				const fields = await page.locator('[data-column="controls"] > section').first().evaluate((yours) =>
					[...yours.querySelectorAll<HTMLElement>('[data-field]')].map((field) => {
						const r = field.getBoundingClientRect();
						return { id: field.dataset.field, top: Math.round(r.top), bottom: Math.round(r.bottom) };
					})
				);
				for (const field of fields) {
					expect(field.top, field.id).toBeGreaterThanOrEqual(0);
					expect(field.bottom, field.id).toBeLessThanOrEqual(height);
				}
				expect(await page.locator('[data-column="controls"]').evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
			} else if (after) {
				expect(await page.locator('[data-column="controls"]').evaluate((el) => getComputedStyle(el).position)).not.toBe('sticky');
			}
			await context.close();
		});
	});
}
