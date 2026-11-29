import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { NEEDED_FIELDS } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { CLOSE, CONTROLS, offlineSession, refusedOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The empty calculator (step 9 of the simple version, the owner, 2026-11-23). While a figure is still
 * to set, the results column shows on screen only what is still to set (the one line beside the open
 * drawer; the list with its links when the drawer is closed and on a phone) and, below it, "Before
 * you start". The statements ("What this calculator leaves out, and what that does", the
 * assumptions, the rules) are hidden until all 10 are set ("How this calculator works" was too,
 * until step 20 made the column's copy paper only; on screen it is in the walk). The
 * "Results" heading is hidden from sight only: a screen reader still hears it, and the bar's "See
 * what is left" still moves to it. Paper is as it was. Once all 10 are set, everything shows as before.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const HIDDEN = ['[data-block="limits"]', '[data-block="assumptions"]', '[data-block="rules"]', '[data-block="how"]'];
const LINE = '[data-line="set-beside"]';
const LIST = '[data-set-list]';
const BEFORE = '[data-block="before-calculator"]';
const HEADING = '#tt-results-heading';
const of = NEEDED_FIELDS.length;

const shown = (page: Page) => Promise.all(HIDDEN.map((selector) => page.locator(selector).isVisible()));
const headingSize = (page: Page) => page.locator(HEADING).evaluate((el) => ({ width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height, text: el.textContent }));

describe('The empty calculator shows only what is still to set and "Before you start"', () => {
	it('at 1600, drawer open: the one line and "Before you start"; the statements and How it works hidden; the heading hidden from sight only', async () => {
		const { context, page } = await session.open({ width: 1600 });
		expect(await page.locator(LINE).isVisible()).toBe(true);
		expect(await page.locator(LINE).textContent()).toBe(TEXT.results.setCountBeside(0, of));
		expect(await page.locator(BEFORE).isVisible()).toBe(true);
		expect(await shown(page)).toEqual([false, false, false, false]);
		const heading = await headingSize(page);
		expect(heading.text).toBe(TEXT.results.heading);
		expect(heading.width).toBeLessThanOrEqual(1);
		expect(heading.height).toBeLessThanOrEqual(1);
		// The line comes first, "Before you start" below it.
		const line = await page.locator(LINE).boundingBox();
		const before = await page.locator(BEFORE).boundingBox();
		expect(line && before && before.y > line.y).toBe(true);

		await page.locator(CLOSE).click();
		await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
		expect(await page.locator(LIST).isVisible()).toBe(true);
		expect(await page.locator(LIST).innerText()).toContain(TEXT.results.setCount(0, of));
		expect(await page.locator(BEFORE).isVisible()).toBe(true);
		expect(await shown(page)).toEqual([false, false, false, false]);
		expect(await refusedOn(page)).toEqual([]);
		await context.close();
	});

	it('at 390: the list and "Before you start"; "See what is left" brings the list to the top', async () => {
		const { context, page } = await session.open({ width: 390, height: 844 });
		expect(await page.locator(LIST).isVisible()).toBe(true);
		expect(await page.locator(BEFORE).isVisible()).toBe(true);
		expect(await shown(page)).toEqual([false, false, false, false]);
		await page.getByRole('button', { name: TEXT.results.bar.seeMissing, exact: true }).click();
		await expect.poll(() => page.locator(LIST).evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBeLessThan(120);
		expect(await page.locator(LIST).evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
		expect(await page.evaluate(() => document.activeElement?.id)).toBe('tt-results-heading');
		await context.close();
	});

	it('on paper, empty, nothing is hidden: the heading, the statements and How it works are there', async () => {
		const { context, page } = await session.open({ width: 1600 });
		await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
		await page.emulateMedia({ media: 'print' });
		expect(await shown(page)).toEqual([true, true, true, true]);
		expect((await headingSize(page)).height).toBeGreaterThan(10);
		await context.close();
	});

	// Step 20 of the simple version (the owner, 2026-11-28): "How this calculator works" left the screen's
	// results for the walk's Example 1 tab; the column keeps a copy for paper only (printed empty: the
	// test above; printed with results: `no-how-it-works-in-the-results-column-in-the-offline-file.test.ts`).
	it('once all 10 are set, the heading and the statements show as before; How it works stays off the screen', async () => {
		const { context, page } = await session.open({ width: 1600 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		expect(await shown(page)).toEqual([true, true, true, false]);
		const heading = await headingSize(page);
		expect(heading.width).toBeGreaterThan(100);
		expect(heading.height).toBeGreaterThan(10);
		expect(await refusedOn(page)).toEqual([]);
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
