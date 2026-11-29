import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';

/**
 * A mark is one step bolder than the words around it (step 11 of the simple version, the owner,
 * 2026-11-23), in the offline file: bold (700) in a plain line, as since step 6, and heavier (900)
 * in a bold title, so "● A" still stands out in the walk's "Points ● A and ● B" (700), where until
 * step 11 it was the title's own bold.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('A mark among bold words', () => {
	it('in a plain line, 700; in the walk\'s bold title, 900 against the title\'s 700', async () => {
		const { context, page } = await session.open({ width: 1600, view: 'intro' });
		const plain = await page.locator('[data-examples="intro"] .tt-point').first().evaluate((el) => [getComputedStyle(el.parentElement!).fontWeight, getComputedStyle(el).fontWeight]);
		expect(plain).toEqual(['400', '700']);
		await page.locator('.tt-explainer-open').click();
		const walk = page.locator('.tt-explainer');
		await walk.waitFor();
		// Since step 13 the bold title naming both points is box 3's (the drawer's title names none).
		const title = walk.locator('[data-note="marks"] .tt-walk-note-title');
		expect(await title.evaluate((el) => getComputedStyle(el).fontWeight)).toBe('700');
		expect(await title.locator('.tt-point').evaluateAll((marks) => marks.map((el) => getComputedStyle(el).fontWeight))).toEqual(['900', '900']);
		await context.close();
	});
});
