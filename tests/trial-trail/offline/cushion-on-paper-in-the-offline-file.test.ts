import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The cushion on a printed page. With $50,000 entered: the field with its figure, a row in the
 * assumptions table, the scenario, and the chart with its lines told apart by width, as paper may have no
 * colour. Left blank, or at $0: no word about a cushion in any part worked out from the figures, the field not
 * printed, and the same words on the sheet either way. The fixed words around them tell of the optional third
 * trail for every visitor.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const printed = async (page: Page) => {
	await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
	await page.emulateMedia({ media: 'print' });
	await page.waitForTimeout(200);
	return page.locator('.tt').innerText();
};

describe('The printed page', () => {
	it('with a cushion: the field, the row, the scenario and the chart', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link, { cushion: 50_000 });
		await page.locator('[data-mark="D"]').waitFor();
		const text = await printed(page);
		expect(await page.locator('[data-field="cushion"] .tt-field-now').isVisible()).toBe(true);
		expect(await page.locator('[data-field="cushion"] .tt-field-now').textContent()).toBe('$50,000');
		expect(await page.locator('[data-block="assumptions"] tr', { hasText: 'Offset cushion (optional)' }).locator('td').first().textContent()).toBe('$50,000');
		for (const words of ['one of them with an offset cushion of $50,000', 'Cushion full, April 2033', 'Point D, August 2042', 'The cushion trail has $26,961']) expect(text).toContain(words);
		const widths = await page.locator('[data-column="results"] [data-chart="simple"]').evaluate((chart) => ['superTested', 'cushionBuilt', 'offset'].map((id) => getComputedStyle(chart.querySelector(`[data-series="${id}"]`)!).strokeWidth));
		expect(widths).toEqual(['2.5px', '1.85px', '1.25px']);
		await context.close();
	});

	it('blank or $0: nothing of it, and the same sheet', async () => {
		const sheets: string[] = [];
		for (const cushion of [null, 0]) {
			const { context, page } = await session.open({ width: 1280, height: 800 });
			await typeFirstExample(page, TEXT.extraForm.toYear.link, cushion === null ? {} : { cushion });
			const text = await printed(page);
			expect(await page.locator('[data-field="cushion"]').isVisible()).toBe(false);
			// Everything worked out from the figures: the chart's block, paying off, the pay part, the notes and the
			// assumptions table. Each is on the sheet, and none names a cushion.
			for (const block of ['chart', 'paying-off', 'pay', 'about']) {
				const part = page.locator(`[data-column="results"] [data-block="${block}"]`);
				expect(await part.isVisible(), block).toBe(true);
				expect(await part.innerText(), block).not.toMatch(/cushion/i);
			}
			expect(await page.locator('[data-block="paying-off-cushion"]').count()).toBe(0);
			expect(await page.locator('[data-block="assumptions"] table').first().innerText()).not.toMatch(/cushion/i);
			sheets.push(text);
			await context.close();
		}
		expect(sheets[0]).toBe(sheets[1]);
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
