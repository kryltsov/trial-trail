import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { openDrawer, offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { STOPS, frames } from '../lib/spare-field.js';

/**
 * Two edges of the pay frequency switch (step 19 of the simple version, the owner, 2026-11-27), in the
 * offline file, at 2540 x 1275.
 *
 * - The first choice converts nothing. A take-home pay typed while no frequency is chosen is read in
 *   the frequency then chosen, as it always was: $3,000 typed, then "Fortnightly", is $3,000 a fortnight.
 * - A converted figure past its slider's end keeps step 18's rules: the box keeps the figure and the
 *   "slider stops" line shows. Take-home pay: $7,000 a fortnight (the fortnightly slider's end) is
 *   $15,166.67 a month, past the monthly slider's $15,000. The amount to spare: $1,000 a fortnight is
 *   $2,166.67 a month, past the monthly spare slider's end (at most $2,000).
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const settle = async (page: Page) => {
	await frames(page);
	await page.waitForTimeout(150);
};
const type = async (page: Page, id: string, value: string) => {
	const input = page.locator(`#tt-${id}-box`);
	await input.fill(value);
	await input.blur();
	await settle(page);
};
const choose = async (page: Page, to: 'monthly' | 'fortnightly') => {
	await page.locator('label', { has: page.locator(`#tt-frequency-${to}`) }).click();
	await settle(page);
};
const notes = (page: Page, id: string) => page.locator(`[data-field="${id}"] .tt-hint-note`).allTextContents();

describe('The pay frequency switch at its edges', () => {
	it('a take-home pay typed before any frequency is chosen is kept as typed on the first choice', async () => {
		const { context, page } = await session.open({ width: 2540, height: 1275 });
		await openDrawer(page);
		await type(page, 'takeHome', '3000');
		expect(await page.locator('#tt-frequency-monthly').isChecked()).toBe(false);
		expect(await page.locator('#tt-frequency-fortnightly').isChecked()).toBe(false);
		await choose(page, 'fortnightly');
		expect(await page.locator('#tt-takeHome-box').inputValue()).toBe('3,000');
		// The next switch is a switch: converted.
		await choose(page, 'monthly');
		expect(await page.locator('#tt-takeHome-box').inputValue()).toBe('6,500');
		await choose(page, 'fortnightly');
		expect(await page.locator('#tt-takeHome-box').inputValue()).toBe('3,000');
		await context.close();
	});

	it('a converted figure past its slider\'s end is kept, and the slider stops line shows', async () => {
		const { context, page } = await session.open({ width: 2540, height: 1275 });
		await openDrawer(page);
		await choose(page, 'fortnightly');
		await type(page, 'takeHome', '7000');
		await type(page, 'existingSacrificePerYear', '0');
		await type(page, 'extraPerYear', '1000');
		expect(await notes(page, 'takeHome')).not.toContain(STOPS('$15,000'));
		await choose(page, 'monthly');
		expect(await page.locator('#tt-takeHome-box').inputValue()).toBe('15,166.67');
		expect(await notes(page, 'takeHome')).toContain(STOPS('$15,000'));
		expect(await page.locator('#tt-extraPerYear-box').inputValue()).toBe('2,166.67');
		expect((await notes(page, 'extraPerYear')).some((line) => /^The slider stops at \$[\d,]+\. The figure typed is the one used\.$/.test(line))).toBe(true);
		// Back: exactly the figures typed, inside the fortnightly sliders again.
		await choose(page, 'fortnightly');
		expect(await page.locator('#tt-takeHome-box').inputValue()).toBe('7,000');
		expect(await page.locator('#tt-extraPerYear-box').inputValue()).toBe('1,000');
		expect(await notes(page, 'takeHome')).not.toContain(STOPS('$15,000'));
		expect(session.errors).toEqual([]);
		await context.close();
	});
});
