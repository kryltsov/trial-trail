import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, RESULTS, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * Step 20 of the simple version (the owner, 2026-11-28): "How this calculator works" is no longer on
 * the screen in the results column; it is at the end of the walk's Example 1 tab. Paper is as it was:
 * it still prints after the rules, at the end of the calculator's results.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const how = (page: Page) =>
	page.evaluate((results) => {
		const column = document.querySelector(results)!;
		const sections = [...column.querySelectorAll('[data-block="how"]')];
		return {
			visible: sections.filter((el) => el.getClientRects().length > 0).length,
			text: (column as HTMLElement).innerText
		};
	}, RESULTS);

describe('No "How this calculator works" on screen in the results column', () => {
	for (const size of [
		{ width: 1280, height: 800 },
		{ width: 2540, height: 1275 },
		{ width: 390, height: 844 }
	]) {
		it(`at ${size.width}, with results`, async () => {
			const { context, page } = await session.open(size);
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			const seen = await how(page);
			expect(seen.visible).toBe(0);
			expect(seen.text).not.toContain(TEXT.how.heading);
			expect(seen.text).not.toContain(TEXT.how.intro);
			await context.close();
		});
	}

	it('on paper it still prints, after the rules', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		await page.emulateMedia({ media: 'print' });
		const printed = await page.evaluate((results) => {
			const column = document.querySelector(results)!;
			const shown = [...column.querySelectorAll('[data-block="how"]')].filter((el) => el.getClientRects().length > 0);
			const rules = column.querySelector('[data-block="rules"]')!;
			return {
				count: shown.length,
				afterRules: shown.length === 1 && (rules.compareDocumentPosition(shown[0]) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
				heading: shown[0]?.querySelector('h2, h3')?.textContent ?? ''
			};
		}, RESULTS);
		expect(printed).toEqual({ count: 1, afterRules: true, heading: TEXT.how.heading });
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
