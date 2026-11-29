import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, refusedOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * Step 20 of the simple version (the owner, 2026-11-28): the sums are shown once, at the end of the
 * walk's Example 1 tab. The Example 2, 3 and 4 tabs end with one line that says so (NEW, approved by
 * the owner, revised the same day with the box's title), and carry neither the box nor the section.
 */
const POINTER = 'The sums, step by step, are shown once, at the end of Example 1.';

let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

async function openWalk(page: Page) {
	await page.getByRole('button', { name: TEXT.walk.button, exact: true }).click();
	const walk = page.locator('.tt-drawer.tt-explainer');
	await walk.waitFor();
	return walk;
}

const tabEnd = (page: Page, n: number) =>
	page.evaluate((n) => {
		const panel = document.querySelector(`.tt-explainer [data-panel="${n}"]`)!;
		const all = [...panel.querySelectorAll('*')];
		const last = all.at(-1)!;
		const line = last.closest('p');
		return {
			lastText: (line?.textContent ?? '').replace(/\s+/g, ' ').trim(),
			lastVisible: last.getClientRects().length > 0,
			pointers: panel.querySelectorAll('[data-line="how-pointer"]').length,
			how: panel.querySelectorAll('[data-block="how"]').length,
			howBox: panel.querySelectorAll('[data-note="how"]').length
		};
	}, n);

describe('The walk: Example 2, 3 and 4 end with the line that points to Example 1', () => {
	for (const size of [
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 }
	]) {
		it(`at ${size.width}`, async () => {
			const { context, page } = await session.open({ ...size, view: 'intro' });
			const walk = await openWalk(page);
			for (const n of [2, 3, 4]) {
				await walk.getByRole('tab', { name: TEXT.walk.tab(n), exact: true }).click();
				const seen = await tabEnd(page, n);
				expect(seen, `example ${n}`).toEqual({ lastText: POINTER, lastVisible: true, pointers: 1, how: 0, howBox: 0 });
			}
			// And Example 1 has no pointer line.
			await walk.getByRole('tab', { name: TEXT.walk.tab(1), exact: true }).click();
			expect((await tabEnd(page, 1)).pointers).toBe(0);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	}
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
