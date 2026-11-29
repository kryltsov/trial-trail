import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { STOPS, dragSacrificeToTheEnd, pressSpareThumb, spareField, typeSpareExample } from '../lib/spare-field.js';

/**
 * A plain click on the thumb keeps a figure typed beyond the slider (step 18 of the simple version,
 * the owner, 2026-11-26).
 *
 * The owner's case: the first example, $360 a month to spare, then the salary sacrifice already in
 * place dragged to $20,000. No room is left under the cap, so the spare slider runs $0 to $10 and
 * its thumb rests at the right end, while the box keeps $360. A plain click on that thumb made the
 * figure $10: bits-ui moved the figure to $10 as the press landed, the label beside "$10" fitted one
 * line where beside "$360" it took two, the slider rose 24 pixels, and the release landed off it, so
 * the old figure was never put back. On the site that happened at windows 1,040 to 1,280 wide; in the
 * offline file it happens on a 390 window with a mouse.
 *
 * Now a press on the thumb holds the figure until the pointer has travelled 4 pixels. So a still
 * click, a click that wobbles under 4 pixels, and a release after the page has scrolled under the
 * pointer all keep $360; the box never shows $10, not even while the button is down; and "The slider
 * stops at $10. ..." stays.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('A plain click on the thumb of a slider that stops short of the figure', () => {
	for (const [width, height] of [
		[390, 844],
		[1280, 900]
	]) {
		it(`at ${width}: a still click, then a click that wobbles 3 pixels, keep $360 and the "slider stops" line; the box never shows $10`, async () => {
			const { context, page } = await session.open({ width, height });
			await typeSpareExample(page);
			await dragSacrificeToTheEnd(page);
			const before = await spareField(page);
			expect(before.box).toBe('360');
			expect(before.notes).toContain(STOPS('$10'));

			expect(await pressSpareThumb(page)).toBe('360');
			const still = await spareField(page);
			expect(still.box).toBe('360');
			expect(still.now).toBe('$360');
			expect(still.notes).toContain(STOPS('$10'));

			expect(await pressSpareThumb(page, { wobble: 3 })).toBe('360');
			const wobbled = await spareField(page);
			expect(wobbled.box).toBe('360');
			expect(wobbled.notes).toContain(STOPS('$10'));
			await context.close();
		});
	}

	it('a release after the page has scrolled under the pointer keeps $360', async () => {
		const { context, page } = await session.open({ width: 1280, height: 900 });
		await typeSpareExample(page);
		await dragSacrificeToTheEnd(page);
		const during = await pressSpareThumb(page, {
			between: async () => {
				await page.evaluate(() => window.scrollBy(0, 120));
				await page.waitForTimeout(100);
			}
		});
		expect(during).toBe('360');
		const after = await spareField(page);
		expect(after.box).toBe('360');
		expect(after.notes).toContain(STOPS('$10'));
		await context.close();
	});
});
