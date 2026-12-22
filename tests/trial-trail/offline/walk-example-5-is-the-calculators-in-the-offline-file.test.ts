import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, refusedOn, RESULTS, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The walk's Example 5 tab shows, from top to bottom, what the calculator shows once the first example is
 * typed in with a $50,000 cushion: the same marks, the same lines in the same order, and the same parts
 * under them, the one on paying off the cushion trail's loan among them. Only the boxes and the hints are
 * the walk's own.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** What a result shows, read from the page without the walk's boxes and hints. */
const shown = (page: Page, root: string) =>
	page.evaluate((root) => {
		const copy = document.querySelector(root)!.cloneNode(true) as HTMLElement;
		copy.querySelectorAll('[data-note], [data-hint-text]').forEach((own) => own.remove());
		const words = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
		const all = (selector: string) => [...copy.querySelectorAll(selector)].map(words);
		return {
			marks: [...copy.querySelectorAll('[data-mark]')].map((mark) => mark.getAttribute('data-mark')),
			series: [...copy.querySelectorAll('svg[viewBox] [data-series]')].map((line) => line.getAttribute('data-series')),
			scenario: all('[data-line="scenario"]'),
			lineIds: [...copy.querySelectorAll('[data-block="chart-words"] > li')].map((line) => line.getAttribute('data-line')),
			lines: all('[data-block="chart-words"] .tt-line-text'),
			dollars: all('[data-line="todays-dollars"]'),
			two: all('[data-line="two-things"]'),
			lawful: all('[data-lawful]'),
			blocks: [...copy.querySelectorAll('.tt-block')].map((block) => block.getAttribute('data-block')).filter((name) => name !== 'chart'),
			payingOff: all('[data-block="paying-off"] :is(h3, p, li)'),
			payingOffCushion: all('[data-block="paying-off-cushion"] :is(h3, p, li)'),
			pay: all('[data-block="pay"] > :is(h3, p)'),
			about: all('[data-block="about"] :is(h3, li)')
		};
	}, root);

for (const width of [1280, 390]) {
	describe(`At ${width}`, () => {
		it("the walk's fifth tab is the calculator's result for the same figures", async () => {
			const own = await session.open({ width, height: 844 });
			await typeFirstExample(own.page, TEXT.extraForm.toYear.link, { cushion: 50_000 });
			await own.page.locator(`${RESULTS} [data-block="paying-off-cushion"]`).waitFor();
			const calculator = await shown(own.page, RESULTS);
			await own.context.close();

			const { context, page } = await session.open({ width, height: 844, view: 'intro' });
			await page.getByRole('button', { name: TEXT.walk.button, exact: true }).click();
			const walk = page.locator('.tt-drawer.tt-explainer');
			await walk.waitFor();
			await walk.getByRole('tab', { name: TEXT.walk.tab(5), exact: true }).click();
			await walk.locator('[data-walk-result] [data-mark="D"]').waitFor();
			const seen = await shown(page, '.tt-explainer [data-walk-result]');

			expect(seen).toEqual(calculator);
			expect(seen.marks).toEqual(['A', 'D', 'B', 'C']);
			expect(seen.lineIds).toEqual(['A', 'B', 'cushionFull', 'D', 'atB', 'C']);
			expect(seen.blocks).toEqual(['paying-off', 'paying-off-cushion', 'pay', 'about']);
			expect(seen.payingOffCushion[0]).toBe("Paying off the cushion trail's loan");
			expect(seen.payingOffCushion.length).toBeGreaterThan(5);

			expect(await walk.locator('[style]').count()).toBe(0);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	});
}

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
