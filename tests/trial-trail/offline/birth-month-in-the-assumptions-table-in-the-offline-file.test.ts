import { afterAll, beforeAll, describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * "Month and year of birth" in the assumptions table, in the offline file: the month and the year chosen,
 * on the screen and on paper. It gave "1".
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('The month of birth in the assumptions table', () => {
	it('is the month and the year, on the screen and on paper', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link, {});
		const value = page.locator('[data-block="assumptions"] tr', { hasText: 'Month and year of birth' }).locator('td').first();
		expect(await value.textContent()).toBe('October 1981');
		await page.emulateMedia({ media: 'print' });
		expect(await value.isVisible()).toBe(true);
		expect(await value.innerText()).toBe('October 1981');
		await context.close();
	});
});
