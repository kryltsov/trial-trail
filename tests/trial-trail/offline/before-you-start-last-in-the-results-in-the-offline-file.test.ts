import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { RESULTS, offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * On `#calculator` the screen copy of "Before you start" ends the results column (step 16 of the
 * simple version, the owner, 2026-11-25): after the statements (after "How this calculator works"
 * until step 20, which made the column's copy paper only), in the offline file, with
 * the drawer open at 1600 and on a phone. Nothing in it takes the focus, so the keyboard's order is as
 * it was. With figures still to set, the column shows the count line and then "Before you start",
 * nothing visible between them. On paper the copy is not printed, as before.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const COPY = '[data-block="before-calculator"]';
const HOW = '[data-block="how"]';

/** The visible outermost blocks of the results column (none inside another block), in markup order. */
const drawnBlocks = (page: Page) =>
	page.evaluate((results) => {
		const column = document.querySelector(results)!;
		return [...column.querySelectorAll('[data-block]')]
			.filter((el) => el.getClientRects().length > 0)
			.filter((el) => {
				const parent = el.parentElement!.closest('[data-block]');
				return parent === null || !column.contains(parent);
			})
			.map((el) => ({ name: el.getAttribute('data-block'), top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom }));
	}, RESULTS);

for (const size of [
	{ width: 1600, height: 900 },
	{ width: 390, height: 844 }
]) {
	describe(`At ${size.width}, the first example typed in`, () => {
		// Step 20 of the simple version (the owner, 2026-11-28): "How this calculator works" left the
		// screen's results for the walk (the column keeps a copy for paper only), so the block above the
		// copy is now the rules; and with results the copy is "About this calculator".
		it('"Before you start", as "About this calculator" with results, is last in the results column, below the rules', async () => {
			const { context, page } = await session.open(size);
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			const blocks = await drawnBlocks(page);
			const names = blocks.map((block) => block.name);
			expect(names.at(-1)).toBe('before-calculator');
			expect(names.at(-2)).toBe('rules');
			expect(names.indexOf('about')).toBeLessThan(names.indexOf('limits'));
			const copy = blocks.at(-1)!;
			const rules = blocks.at(-2)!;
			expect(copy.top).toBeGreaterThanOrEqual(rules.bottom);
			expect(names).not.toContain('how');
			// Drawn below every other block of the column.
			for (const block of blocks.slice(0, -1)) expect(copy.top, block.name!).toBeGreaterThanOrEqual(block.bottom);
			expect(await page.locator(COPY).isVisible()).toBe(true);
			expect(await page.locator(COPY).locator('h2').textContent()).toBe(TEXT.page.before.withResults);
			await context.close();
		});
	});
}

describe('The keyboard', () => {
	it('nothing in "Before you start" takes the focus, so the order of the keyboard is as it was', async () => {
		const { context, page } = await session.open({ width: 1600, height: 900 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const focusable = await page.locator(COPY).evaluate(
			(el) => el.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])').length
		);
		expect(focusable).toBe(0);
		await context.close();
	});
});

describe('The empty calculator', () => {
	it('the count line, then "Before you start", with nothing visible between them', async () => {
		const { context, page } = await session.open({ width: 1600, height: 900 });
		const line = await page.locator('[data-line="set-beside"]').boundingBox();
		const copy = await page.locator(COPY).boundingBox();
		expect(line && copy && copy.y > line.y).toBe(true);
		expect(await page.locator(HOW).isVisible()).toBe(false);
		const between = await page.evaluate(
			([results, low, high]) =>
				[...document.querySelector(results)!.querySelectorAll('[data-block]')].filter((el) => {
					const box = el.getBoundingClientRect();
					return el.getClientRects().length > 0 && box.height > 0 && box.top >= low && box.bottom <= high;
				}).length,
			[RESULTS, line!.y + line!.height, copy!.y] as const
		);
		expect(between).toBe(0);
		await context.close();
	});
});

describe('On paper', () => {
	it('the copy is not printed; "How this calculator works" is', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		await page.emulateMedia({ media: 'print' });
		expect(await page.locator(COPY).isVisible()).toBe(false);
		expect(await page.locator(HOW).isVisible()).toBe(true);
		await context.close();
	});
});
