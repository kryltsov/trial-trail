import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { LAWFUL_STATEMENT, TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, RESULTS, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * ASIC Instrument 2022/603, 7(1)(f)(v): the lawful statement, clear and prominent, with the results.
 * Step 20 of the simple version (the owner, 2026-11-28) leaves it out of the box after the results
 * once there are results ("About this calculator"), because the results' own statements already carry
 * it. So with results it is on the screen once, in the results' statements. A refused run (every figure
 * set, one outside what the calculator can run) has no results and so no statements under a chart: the
 * box keeps its first form, and the statement with it.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** Every visible element in the calculator's view whose own words are the lawful statement. */
const shownStatements = (page: Page) =>
	page.evaluate((lawful) => {
		const flat = (text: string) => text.replace(/\s+/g, ' ').trim();
		// The calculator's view is in more than one part (its title, its work).
		return [...document.querySelectorAll('[data-view="calculator"] p')]
			.filter((p) => p.getClientRects().length > 0 && flat(p.textContent ?? '') === flat(lawful))
			.map((p) => (p.closest('[data-block="before-calculator"]') ? 'box' : p.hasAttribute('data-lawful') ? 'results' : 'other'));
	}, LAWFUL_STATEMENT);

describe('The lawful statement with the results', () => {
	for (const size of [
		{ width: 1600, height: 900 },
		{ width: 390, height: 844 }
	]) {
		it(`at ${size.width}: once, in the results' statements, with results; in the box when the run is refused`, async () => {
			const { context, page } = await session.open(size);
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			expect(await shownStatements(page)).toEqual(['results']);
			// Refused: 99 years left on the loan is past the longest the calculator runs.
			const years = page.locator('#tt-loanYearsLeft-box');
			await years.fill('99');
			await years.blur();
			await page.locator(`${RESULTS} .tt-refused`).waitFor();
			expect(await shownStatements(page)).toEqual(['box']);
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
