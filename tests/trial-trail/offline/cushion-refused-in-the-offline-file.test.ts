import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * A negative cushion typed into its box: the results say why there is no result, in the field's own
 * sentence. Blank, the field reads "Not set" and the results are there: nothing waits for it.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('A negative cushion on the page', () => {
	it('is refused in words; cleared, the results come back', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		expect(await page.locator('[data-field="cushion"] .tt-field-now').innerText()).toBe('Not set');
		const box = page.locator('#tt-cushion-box');
		await box.fill('-5000');
		await box.blur();
		await expect.poll(() => page.locator('.tt-refused li').allTextContents()).toEqual(['The offset cushion cannot be less than $0.']);
		expect(await page.locator('.tt-missing li').count()).toBe(0);
		await box.fill('');
		await box.blur();
		await page.locator('[data-block="chart"] [data-mark="C"]').waitFor();
		expect(await page.locator('.tt-refused').count()).toBe(0);
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
