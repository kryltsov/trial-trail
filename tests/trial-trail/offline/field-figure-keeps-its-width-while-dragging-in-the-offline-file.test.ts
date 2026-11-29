import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { offlineSession, refusedOn, styledOn, type OfflineSession } from '../lib/offline-page.js';
import { SPARE, frames, middleOf, typeSpareExample } from '../lib/spare-field.js';

/**
 * The figure beside a field's label keeps its width while the figure changes (step 18b of the simple
 * version, the owner, 2026-11-26).
 *
 * Beside "$360" the label "Extra you could spare, a month (after tax)" took two lines on a 390 window
 * (in the offline file; on the site from 1,040 to 1,280 wide), beside "$10" one: so dragging the slider
 * moved the slider itself up and down under the pointer. Now the figure's place is as wide as the
 * widest figure its slider can show, held unseen beside it (drawn from an attribute, in no text of the
 * page), so the label wraps the same whatever the figure:
 * - dragging the spare slider over its range, the label row's height and the thumb's place in the window
 *   never change, at 390 and 1280;
 * - the figure line's text is the figure alone (it is what prints, step 4);
 * - no style attribute, nothing refused.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const labelRow = (page: Parameters<typeof frames>[0]) => page.locator(`${SPARE} .tt-field-top`).evaluate((el) => el.getBoundingClientRect().height);

describe('The figure beside the label', () => {
	for (const [width, height] of [
		[390, 844],
		[1280, 900]
	]) {
		it(`at ${width}: dragging the spare slider over its range, the label row and the thumb stay where they are`, async () => {
			const { context, page } = await session.open({ width, height });
			await typeSpareExample(page);
			await frames(page);
			const rows: number[] = [await labelRow(page)];
			const thumb = page.locator(`${SPARE} [role="slider"]`);
			const tops: number[] = [];
			const at = await middleOf(page, `${SPARE} [role="slider"]`);
			const track = (await page.locator(`${SPARE} .tt-slider`).boundingBox())!;
			const y = at.y;
			await page.mouse.move(at.x, y);
			await page.mouse.down();
			for (let i = 0; i <= 30; i++) {
				await page.mouse.move(track.x - 10 + ((track.width + 20) * i) / 30, y);
				await frames(page);
				rows.push(await labelRow(page));
				tops.push((await thumb.boundingBox())!.y);
			}
			await page.mouse.up();
			expect(Math.max(...rows) - Math.min(...rows)).toBeLessThanOrEqual(0.5);
			expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(0.5);
			expect(await page.locator(`${SPARE} .tt-field-now`).textContent()).toMatch(/^\$[\d,]+$/);
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	}
});
