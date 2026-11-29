import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { frames, typeSpareExample } from '../lib/spare-field.js';

/**
 * A switch of how often pay arrives keeps the year the same (step 19 of the simple version, the
 * owner's ruling, 2026-11-27), in the offline file.
 *
 * Until step 19, a click on "Fortnightly" kept the take-home pay as typed: $6,452.33 a month became
 * $6,452.33 a fortnight, the worked-back salary jumped from $99,940 to $252,209, and every result
 * changed. Now the per-pay figures are converted: x12/26 to fortnightly, x26/12 to monthly, to the
 * cent. The figures that are a year (the salary sacrifice already in place) are not touched.
 *
 * The first example typed in, paid monthly, $360 a month to spare, at the owner's window (2540 x 1275)
 * and on a phone (390 x 844). Checked, by a click and by the arrow keys:
 * - after Fortnightly: the take-home box is 2,978 and the spare box 166.15; both labels say "a
 *   fortnight"; the worked-back salary is $99,996 (the ATO's fortnightly withholding, close to the
 *   monthly $99,940), not $252,209; the line under the spare field says "a fortnight before tax"
 *   (step 19's second part); the salary sacrifice is still $0; the focus stays on the radio;
 * - after Monthly again: the two boxes are exactly the figures typed, and the results column's text,
 *   the salary line and the spare field's lines are word for word what they were before the first switch.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** What a visitor reads in the fields and the results, and which control has the focus. */
const reading = (page: Page) =>
	page.evaluate(() => {
		const field = (id: string) => document.querySelector(`[data-field="${id}"]`)!;
		return {
			takeHome: (document.querySelector('#tt-takeHome-box') as HTMLInputElement).value,
			takeHomeLabel: field('takeHome').querySelector('label')!.textContent!.trim(),
			spare: (document.querySelector('#tt-extraPerYear-box') as HTMLInputElement).value,
			spareLabel: field('extraPerYear').querySelector('label')!.textContent!.trim(),
			spareLines: [...field('extraPerYear').querySelectorAll('.tt-hint-note')].map((el) => el.textContent ?? ''),
			sacrifice: (document.querySelector('#tt-existingSacrificePerYear-box') as HTMLInputElement).value,
			salary: document.querySelector('[data-block="salary"]')?.textContent?.trim() ?? '',
			results: (document.querySelector('[data-column="results"]') as HTMLElement).innerText,
			focus: document.activeElement?.id ?? ''
		};
	});

const settle = async (page: Page) => {
	await frames(page);
	await page.waitForTimeout(150);
};

const SALARY_MONTHLY = 'Worked back from your take-home pay: a salary of $99,940 a year before tax.';
const SALARY_FORTNIGHTLY = 'Worked back from your take-home pay: a salary of $99,996 a year before tax.';

for (const { width, height } of [
	{ width: 2540, height: 1275 },
	{ width: 390, height: 844 }
]) {
	describe(`At ${width} x ${height}`, () => {
		for (const by of ['a click', 'the arrow keys'] as const) {
			it(`by ${by}: Fortnightly converts the per-pay figures, Monthly again gives back exactly the figures typed and the same results`, async () => {
				const { context, page } = await session.open({ width, height });
				await typeSpareExample(page);
				await settle(page);
				const before = await reading(page);
				expect(before.takeHome).toBe('6,452.33');
				expect(before.spare).toBe('360');
				expect(before.salary).toBe(SALARY_MONTHLY);

				const choose = async (to: 'monthly' | 'fortnightly') => {
					if (by === 'a click') await page.locator('label', { has: page.locator(`#tt-frequency-${to}`) }).click();
					else await page.keyboard.press(to === 'fortnightly' ? 'ArrowRight' : 'ArrowLeft');
					await settle(page);
				};
				if (by === 'the arrow keys') await page.locator('#tt-frequency-monthly').focus();

				await choose('fortnightly');
				const fortnight = await reading(page);
				expect(await page.locator('#tt-frequency-fortnightly').isChecked()).toBe(true);
				expect(fortnight.takeHome).toBe('2,978');
				expect(fortnight.spare).toBe('166.15');
				expect(fortnight.takeHomeLabel).toBe('Take-home pay, a fortnight');
				expect(fortnight.spareLabel).toBe('Extra you could spare, a fortnight (after tax)');
				expect(fortnight.salary).toBe(SALARY_FORTNIGHTLY);
				expect(fortnight.spareLines.join(' ')).toContain('As salary sacrifice, that is $244 a fortnight before tax, $6,348 a year.');
				for (const line of fortnight.spareLines) expect(line).not.toContain('a month');
				expect(fortnight.sacrifice).toBe('0');
				expect(fortnight.focus).toBe('tt-frequency-fortnightly');

				await choose('monthly');
				const back = await reading(page);
				expect(await page.locator('#tt-frequency-monthly').isChecked()).toBe(true);
				expect(back.takeHome).toBe('6,452.33');
				expect(back.spare).toBe('360');
				expect(back.salary).toBe(before.salary);
				expect(back.spareLines).toEqual(before.spareLines);
				expect(back.takeHomeLabel).toBe(before.takeHomeLabel);
				expect(back.results).toBe(before.results);
				expect(back.focus).toBe('tt-frequency-monthly');
				expect(session.errors).toEqual([]);
				await context.close();
			});
		}
	});
}
