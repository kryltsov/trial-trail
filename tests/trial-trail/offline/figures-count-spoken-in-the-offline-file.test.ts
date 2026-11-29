import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';

/**
 * The count of figures set is spoken (step 11 of the simple version; found in step 8b, F100), in the
 * offline file. The tool's polite live region, which speaks the lines under the chart once a figure
 * has stopped moving, also speaks the count while figures are still to set, in the phone bar's words
 * ("1 of 10 figures set."), the same way: 700 ms after the figure stops moving. So a figure typed key
 * by key changes the region once; typing on in the same field changes nothing, as the count does not
 * change; and nothing is spoken on arrival.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('The count of figures set, spoken', () => {
	it('nothing on arrival; once per change of the count, not once per key', async () => {
		const { context, page } = await session.open({ width: 1600 });
		const region = page.locator('[data-announce]');
		expect(await region.getAttribute('aria-live')).toBe('polite');
		await page.waitForTimeout(1000);
		expect(await region.textContent()).toBe('');
		// Count every change of the region's words from here on.
		await region.evaluate((el) => {
			(window as unknown as { __ttSaid: string[] }).__ttSaid = [];
			new MutationObserver(() => (window as unknown as { __ttSaid: string[] }).__ttSaid.push(el.textContent ?? '')).observe(el, { childList: true, characterData: true, subtree: true });
		});
		const said = () => page.evaluate(() => (window as unknown as { __ttSaid: string[] }).__ttSaid);

		await page.locator('#tt-loanBalance-box').click();
		await page.keyboard.type('500000', { delay: 60 });
		await page.waitForTimeout(1200);
		expect(await said()).toEqual(['1 of 10 figures set.']);
		// More keys in the same field: the count is still 1, and nothing new is said.
		await page.keyboard.type('5', { delay: 60 });
		await page.waitForTimeout(1200);
		expect(await said()).toEqual(['1 of 10 figures set.']);

		await page.locator('#tt-loanRate-box').click();
		await page.keyboard.type('5.4', { delay: 60 });
		await page.waitForTimeout(1200);
		expect(await said()).toEqual(['1 of 10 figures set.', '2 of 10 figures set.']);
		await context.close();
	});
});
