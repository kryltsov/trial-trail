import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { NEEDED_FIELDS } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { CLOSE, CONTROLS, offlineSession, refusedOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * Beside the open drawer, what is still to set is one line (step 8b of the simple version, NEW,
 * approved by the owner, 2026-11-22): "0 of 10 figures are set. Set them on the right; the results
 * appear once all 10 are." Its count moves as each figure is set. With the drawer closed, and on a
 * phone, the list with its links is shown as before. Paper keeps the list either way
 * (`paper-keeps-required-statements` and the printed-page tests). Checked in the offline file at
 * 1280 and 2400, and at 390.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const LINE = '[data-line="set-beside"]';
const LIST = '[data-set-list]';
const of = NEEDED_FIELDS.length;

describe('The one-line empty state beside the drawer', () => {
	it('the words, approved', () => {
		expect(of).toBe(10);
		expect(TEXT.results.setCountBeside(0, of)).toBe('0 of 10 figures are set. Set them on the right; the results appear once all 10 are.');
	});

	for (const width of [1280, 2400]) {
		it(`at ${width}: one line beside the open drawer, its count moving; closed, the list`, async () => {
			const { context, page } = await session.open({ width });
			expect(await page.locator(LINE).isVisible()).toBe(true);
			expect(await page.locator(LIST).isVisible()).toBe(false);
			expect(await page.locator(LINE).textContent()).toBe(TEXT.results.setCountBeside(0, of));
			// One line: no taller than one line of its text.
			const line = await page.locator(LINE).evaluate((el) => ({ height: el.getBoundingClientRect().height, lineHeight: parseFloat(getComputedStyle(el).lineHeight) }));
			expect(line.height).toBeLessThanOrEqual(line.lineHeight + 1);

			await page.locator('#tt-loanRate-box').fill('5.4');
			await page.locator('#tt-loanRate-box').blur();
			await expect.poll(() => page.locator(LINE).textContent()).toBe(TEXT.results.setCountBeside(1, of));

			await page.locator(CLOSE).click();
			await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
			expect(await page.locator(LINE).isVisible()).toBe(false);
			expect(await page.locator(LIST).isVisible()).toBe(true);
			expect(await page.locator(LIST).innerText()).toContain(TEXT.results.setCount(1, of));
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	}

	it('at 390: the list, as before; no line', async () => {
		const { context, page } = await session.open({ width: 390, height: 844 });
		expect(await page.locator(LINE).isVisible()).toBe(false);
		expect(await page.locator(LIST).isVisible()).toBe(true);
		expect(await page.locator(LIST).innerText()).toContain(TEXT.results.setCount(0, of));
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
