import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { frames, typeSpareExample } from '../lib/spare-field.js';

/**
 * A switch of how often pay arrives converts the per-pay figure a hidden form keeps (step 19 of the
 * simple version, the owner, 2026-11-27), in the offline file; and it never reaches the four examples
 * or the walk, which set their own frequency.
 *
 * Each form keeps its own figure (`MortgageVsSuper.svelte`): the take-home pay while the salary form is
 * shown, the amount to spare while the year form is shown. Those two are per pay, so a switch made
 * while their form is hidden converts them too, and switching back to the form after the switch is
 * consistent. The salary and the year form's figure are a year, and stay as typed.
 *
 * The first example typed in, paid monthly, $360 a month to spare, at 2540 x 1275. Checked:
 * - the salary form shown ($100,000 typed), then Fortnightly, then back to take-home pay: the box is
 *   2,978; the salary form again still holds 100,000;
 * - the year form shown ($6,000 typed), then back to Monthly, then back to the spare form: the box is
 *   exactly 360; the year form again still holds 6,000;
 * - the four examples' text and the walk's first tab read the same before the switches and after.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** The figure in a box, without its commas: a box that has the focus (a form switch puts it there) shows none. */
const box = async (page: Page, id: string) => (await page.locator(`#tt-${id}-box`).inputValue()).replace(/,/g, '');
const settle = async (page: Page) => {
	await frames(page);
	await page.waitForTimeout(150);
};
const choose = async (page: Page, to: 'monthly' | 'fortnightly') => {
	await page.locator('label', { has: page.locator(`#tt-frequency-${to}`) }).click();
	await settle(page);
};
const press = async (page: Page, name: string) => {
	await page.getByRole('button', { name, exact: true }).click();
	await settle(page);
};
const type = async (page: Page, id: string, value: string) => {
	const input = page.locator(`#tt-${id}-box`);
	await input.fill(value);
	await input.blur();
	await settle(page);
};

/** The four examples' words and the walk's first tab, as the introduction has them. */
async function examplesAndWalk(page: Page): Promise<{ examples: string; walk: string }> {
	const examples = (await page.locator('[data-view="intro"] [data-example]').allTextContents()).join('\n');
	await page.getByRole('button', { name: TEXT.walk.button, exact: true }).click();
	const result = page.locator('.tt-drawer.tt-explainer [data-walk-result]').first();
	await result.waitFor();
	const walk = (await result.textContent()) ?? '';
	await page.keyboard.press('Escape');
	await page.locator('.tt-drawer.tt-explainer').waitFor({ state: 'detached' });
	return { examples, walk };
}

describe('A switch converts the per-pay figure a hidden form keeps', () => {
	it('the salary form and the year form shown while the frequency changes; the examples and the walk untouched', async () => {
		const { context, page } = await session.open({ width: 2540, height: 1275, view: 'intro', drawer: 'as-arrived' });
		await page.locator('[data-view="intro"] [data-example]').first().waitFor();
		const introBefore = await examplesAndWalk(page);
		expect(introBefore.examples.length).toBeGreaterThan(0);
		expect(introBefore.walk.length).toBeGreaterThan(0);

		await page.getByRole('button', { name: TEXT.views.start, exact: true }).click();
		await page.locator('.tt[data-open-view="calculator"] [data-block="drawer-open"]').waitFor();
		await typeSpareExample(page);
		await settle(page);

		// The salary form shown, a salary typed, then Fortnightly: the hidden take-home pay is converted.
		await press(page, TEXT.payForm.toSalary.link);
		await type(page, 'takeHome', '100000');
		await choose(page, 'fortnightly');
		expect(await box(page, 'takeHome')).toBe('100000');
		await press(page, TEXT.payForm.toTakeHome.link);
		expect(await box(page, 'takeHome')).toBe('2978');
		// The spare figure, shown all along, is converted too.
		expect(await box(page, 'extraPerYear')).toBe('166.15');
		await press(page, TEXT.payForm.toSalary.link);
		expect(await box(page, 'takeHome')).toBe('100000');
		await press(page, TEXT.payForm.toTakeHome.link);

		// The year form shown, a year's figure typed, then Monthly: the hidden spare figure is converted back.
		await press(page, TEXT.extraForm.toYear.link);
		await type(page, 'extraPerYear', '6000');
		await choose(page, 'monthly');
		expect(await box(page, 'extraPerYear')).toBe('6000');
		expect(await box(page, 'takeHome')).toBe('6452.33');
		await press(page, TEXT.extraForm.toSpare.link);
		expect(await box(page, 'extraPerYear')).toBe('360');
		await press(page, TEXT.extraForm.toYear.link);
		expect(await box(page, 'extraPerYear')).toBe('6000');
		await press(page, TEXT.extraForm.toSpare.link);

		// A fortnight once more, then back to the introduction: the examples and the walk read as before.
		await choose(page, 'fortnightly');
		expect(await box(page, 'takeHome')).toBe('2978');
		await page.getByRole('button', { name: TEXT.views.back, exact: true }).click();
		await page.locator('.tt[data-open-view="intro"]').waitFor();
		await page.locator('[data-view="intro"] [data-example]').first().waitFor();
		const introAfter = await examplesAndWalk(page);
		expect(introAfter.examples).toBe(introBefore.examples);
		expect(introAfter.walk).toBe(introBefore.walk);
		expect(session.errors).toEqual([]);
		await context.close();
	});
});
