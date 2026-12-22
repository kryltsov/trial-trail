import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';

/**
 * The walk's five tabs all show in one row on a phone, each label inside its own tab: on two lines under
 * 480 pixels, on one from there. The chosen tab, in bold, is the widest, so each is measured chosen. A
 * screen reader hears the same name at every width.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

for (const [width, lines] of [
	[320, 2],
	[390, 2],
	[479, 2],
	[480, 1],
	[640, 1],
	[1280, 1]
] as const) {
	it(`at ${width}: five tabs in one row, each label inside its tab, on ${lines === 1 ? 'one line' : 'two lines'}`, async () => {
		const { context, page } = await session.open({ width, height: 844, view: 'intro' });
		await page.getByRole('button', { name: TEXT.walk.button, exact: true }).click();
		const walk = page.locator('.tt-drawer.tt-explainer');
		await walk.waitFor();
		for (let n = 1; n <= 5; n++) {
			const tab = walk.getByRole('tab', { name: TEXT.walk.tab(n), exact: true });
			await tab.click();
			const seen = await tab.evaluate((el) => {
				const range = document.createRange();
				range.selectNodeContents(el);
				const words = range.getBoundingClientRect();
				const box = el.getBoundingClientRect();
				const rows = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
				return { left: words.left - box.left, right: box.right - words.right, height: box.height, rows };
			});
			expect(seen.left, `tab ${n}, left`).toBeGreaterThanOrEqual(0);
			expect(seen.right, `tab ${n}, right`).toBeGreaterThanOrEqual(0);
			expect(seen.rows, `tab ${n}, lines`).toBe(lines);
			// Tall enough to press.
			expect(seen.height, `tab ${n}, height`).toBeGreaterThanOrEqual(44);
		}
		const row = await walk.getByRole('tab').evaluateAll((tabs) => tabs.map((tab) => tab.getBoundingClientRect()).map(({ top, left, right }) => ({ top: Math.round(top), left, right })));
		expect(row).toHaveLength(5);
		expect(new Set(row.map((tab) => tab.top)).size).toBe(1);
		expect(row[0].left).toBeGreaterThanOrEqual(0);
		expect(row[4].right).toBeLessThanOrEqual(width);
		for (let n = 1; n < 5; n++) expect(row[n].left).toBeGreaterThanOrEqual(row[n - 1].right);
		await context.close();
	});
}

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
