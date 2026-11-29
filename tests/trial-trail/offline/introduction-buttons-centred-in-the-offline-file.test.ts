import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';

/**
 * The introduction's two buttons, "Walk through the examples" and "Start with your own figures", are
 * centred in the text column (step 16 of the simple version, the owner, 2026-11-25), at a wide window
 * and on a phone, in the offline file: each one's middle is the column's middle, at its own width (not
 * stretched across the column). The line above the walk's button stays at the column's left edge.
 * Both are off paper, as before.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const placed = (page: Page) =>
	page.evaluate(() => {
		const column = document.querySelector('.tt-intro')!.getBoundingClientRect();
		const box = (selector: string) => {
			const found = document.querySelector(selector)!.getBoundingClientRect();
			return { left: found.left, middle: found.left + found.width / 2, width: found.width, height: found.height };
		};
		const range = document.createRange();
		range.selectNodeContents(document.querySelector('.tt-explainer-line')!);
		return {
			column: { left: column.left, middle: column.left + column.width / 2, width: column.width },
			walk: box('.tt-explainer-open'),
			start: box('.tt-start'),
			lineLeft: range.getBoundingClientRect().left
		};
	});

for (const size of [
	{ width: 1280, height: 800 },
	{ width: 390, height: 844 }
]) {
	describe(`At ${size.width}`, () => {
		it('each button is centred in the text column, at its own width, on one line; the line above stays at the left', async () => {
			const { context, page } = await session.open({ ...size, view: 'intro' });
			const { column, walk, start, lineLeft } = await placed(page);
			for (const button of [walk, start]) {
				expect(Math.abs(button.middle - column.middle)).toBeLessThanOrEqual(1);
				expect(button.width).toBeLessThan(column.width);
				// One line of words: a second line would add a 24 px line to its 44 to 46 px.
				expect(button.height).toBeLessThan(60);
			}
			expect(Math.round(lineLeft)).toBe(Math.round(column.left));
			await context.close();
		});
	});
}

describe('On paper', () => {
	it('neither button is printed', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro' });
		await page.emulateMedia({ media: 'print' });
		expect(await page.locator('.tt-explainer-open').isVisible()).toBe(false);
		expect(await page.locator('.tt-start').isVisible()).toBe(false);
		await context.close();
	});
});
