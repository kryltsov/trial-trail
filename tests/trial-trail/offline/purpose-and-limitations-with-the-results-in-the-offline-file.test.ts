import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, RESULTS, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * ASIC Instrument 2022/603, 7(1)(f)(i): clear and prominent statements of the calculator's purpose
 * and limitations, with the results (the plan, section 11; F61; F99). Step 20 of the simple version
 * (the owner, 2026-11-28) shortens the box after the results to "About this calculator"; it must keep
 * both statements, word for word, visible, and the limitations section stays visible in the results
 * column too.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

describe('The purpose and the limitations stay with the results', () => {
	for (const size of [
		{ width: 2540, height: 1275 },
		{ width: 390, height: 844 }
	]) {
		it(`at ${size.width}: "About this calculator" shows "What it is for." and "What it is not.", and the limitations are on the page`, async () => {
			const { context, page } = await session.open(size);
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			const copy = page.locator(`${RESULTS} [data-block="before-calculator"]`);
			expect(await copy.isVisible()).toBe(true);
			expect(await copy.locator('h2').textContent()).toBe('About this calculator');
			const shown = await copy.locator('p').evaluateAll((ps) => ps.filter((p) => p.getClientRects().length > 0).map((p) => p.textContent ?? ''));
			// Step 21 (the owner, 2026-11-28): its own form of the two items, "They are listed above."
			expect(shown.map(flat)).toEqual(TEXT.page.before.aboutItems.map((item) => flat(`${item.lead} ${item.text}`)));
			for (const item of TEXT.page.before.aboutItems) {
				expect(await copy.locator('strong', { hasText: item.lead }).isVisible(), item.lead).toBe(true);
			}
			const limits = page.locator(`${RESULTS} [data-block="limits"]`);
			expect(await limits.isVisible()).toBe(true);
			expect(await limits.locator('h2').textContent()).toBe(TEXT.statements.limits.heading);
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
