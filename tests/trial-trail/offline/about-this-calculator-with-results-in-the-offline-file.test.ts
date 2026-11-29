import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { LAWFUL_STATEMENT, TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * Step 20 of the simple version (the owner, 2026-11-28): the screen copy of "Before you start" on
 * #calculator has two forms. With no results (the empty or incomplete calculator) it is as it was:
 * the heading, "What it is for", "What it is not", "When super can be used" and the lawful statement.
 * With results, its heading is "About this calculator" (NEW, approved) and it keeps only "What it is
 * for" and "What it is not". It follows the results: a field cleared brings the first form back, and
 * typing it again brings the second.
 */
const ABOUT = 'About this calculator';
const COPY = '[data-block="before-calculator"]';

let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

const box = (page: Page) =>
	page.locator(COPY).evaluate((el) => {
		const flatText = (node: Element) => (node.textContent ?? '').replace(/\s+/g, ' ').trim();
		return {
			visible: el.getClientRects().length > 0,
			heading: flatText(el.querySelector('h2')!),
			paragraphs: [...el.querySelectorAll('p')].map(flatText),
			items: [...el.querySelectorAll('li')].map(flatText)
		};
	});

const BEFORE = {
	visible: true,
	heading: TEXT.page.before.heading,
	paragraphs: [...TEXT.page.before.items.map((item) => `${item.lead} ${item.text}`), TEXT.page.before.access.heading, LAWFUL_STATEMENT].map(flat),
	items: TEXT.page.before.access.items.map(flat)
};
const WITH_RESULTS = {
	visible: true,
	heading: ABOUT,
	// Step 21 (NEW, approved by the owner 2026-11-28): "What it is not." ends "They are listed above." here.
	paragraphs: TEXT.page.before.aboutItems.map((item) => flat(`${item.lead} ${item.text}`)),
	items: []
};

describe('"Before you start" on #calculator, and "About this calculator" once there are results', () => {
	for (const size of [
		{ width: 1600, height: 900 },
		{ width: 390, height: 844 }
	]) {
		it(`at ${size.width}: empty, then results, then a field cleared, then typed again`, async () => {
			const { context, page } = await session.open(size);
			expect(await box(page), 'empty').toEqual(BEFORE);
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			expect(await box(page), 'with results').toEqual(WITH_RESULTS);
			const loan = page.locator('#tt-loanBalance-box');
			await loan.fill('');
			await loan.blur();
			await page.locator('[data-block="chart"] [data-mark]').first().waitFor({ state: 'detached' });
			expect(await box(page), 'a field cleared').toEqual(BEFORE);
			await loan.fill('500000');
			await loan.blur();
			await page.locator('[data-block="chart"] [data-mark]').first().waitFor();
			expect(await box(page), 'typed again').toEqual(WITH_RESULTS);
			await context.close();
		});
	}

	it('the introduction\'s box is as it was', async () => {
		const { context, page } = await session.open({ width: 1600, height: 900, view: 'intro' });
		const intro = await page.locator('[data-block="before"] h2').textContent();
		expect(intro).toBe(TEXT.page.before.heading);
		expect(await page.locator('[data-block="before"] [data-lawful]').isVisible()).toBe(true);
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
