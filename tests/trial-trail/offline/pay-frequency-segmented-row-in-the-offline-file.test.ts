import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, offlineSession, refusedOn, styledOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * "How often you are paid" as one row of two parts in the drawer (step 8b of the simple version,
 * the owner, 2026-11-22), in the offline file at 1600 wide:
 * - the two parts sit side by side in one row, of equal width, under the legend;
 * - they are still the two radio buttons, named "Monthly" and "Fortnightly" in the group "How often
 *   you are paid";
 * - a click on a part chooses it, and the arrow keys move the choice, as with any radio buttons;
 * - at 390 wide (a phone) the two are as before step 8b: plain radio buttons, seen.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('"How often you are paid" as a segmented row', () => {
	it('at 1600: one row of two equal parts, still two named radio buttons, chosen by a click or the arrow keys', async () => {
		const { context, page } = await session.open({ width: 1600 });
		const group = page.getByRole('group', { name: TEXT.pay.legend });
		const radios = group.getByRole('radio');
		expect(await radios.count()).toBe(2);
		expect(await group.getByRole('radio', { name: TEXT.pay.options.monthly, exact: true }).count()).toBe(1);
		expect(await group.getByRole('radio', { name: TEXT.pay.options.fortnightly, exact: true }).count()).toBe(1);

		const monthly = await boxOf(page, 'label:has(#tt-frequency-monthly)');
		const fortnightly = await boxOf(page, 'label:has(#tt-frequency-fortnightly)');
		expect(fortnightly.top).toBe(monthly.top);
		expect(Math.abs(fortnightly.width - monthly.width)).toBeLessThanOrEqual(1);
		expect(fortnightly.left).toBeCloseTo(monthly.right - 1, 0);
		expect((await boxOf(page, '.tt-often legend')).bottom).toBeLessThanOrEqual(monthly.top);
		// Each button covers its part.
		const input = await boxOf(page, '#tt-frequency-monthly');
		expect(input.width).toBeGreaterThan(monthly.width - 3);

		await page.locator('label:has(#tt-frequency-fortnightly)').click();
		expect(await page.locator('#tt-frequency-fortnightly').isChecked()).toBe(true);
		await page.locator('#tt-frequency-fortnightly').focus();
		await page.keyboard.press('ArrowLeft');
		expect(await page.locator('#tt-frequency-monthly').isChecked()).toBe(true);
		await page.keyboard.press('ArrowRight');
		expect(await page.locator('#tt-frequency-fortnightly').isChecked()).toBe(true);

		expect(await styledOn(page)).toEqual([]);
		expect(await refusedOn(page)).toEqual([]);
		await context.close();
	});

	it('at 390: plain radio buttons, seen, as before', async () => {
		const { context, page } = await session.open({ width: 390, height: 844 });
		const input = page.locator('#tt-frequency-monthly');
		expect(await input.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
		expect(await input.evaluate((el) => getComputedStyle(el).position)).toBe('static');
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
