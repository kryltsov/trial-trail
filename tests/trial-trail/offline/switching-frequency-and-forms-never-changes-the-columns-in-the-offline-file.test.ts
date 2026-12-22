import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { COLUMN_CLASSES, frames, layoutChanges, layoutOf, typeSpareExample, watchLayout } from '../lib/spare-field.js';

/**
 * Switching the pay frequency or a form never changes the drawer's layout (step 18c of the simple
 * version, the owner, 2026-11-26).
 *
 * The owner, on step 18b at 2540 x 1275: with every figure set and the salary sacrifice raised to
 * $20,000, a click on "Fortnightly" put the drawer from two columns into one, for no reason they could
 * see. Step 18b decided the columns afresh on a frequency or form switch, from the drawer's height,
 * and with a large salary sacrifice "Your own figures" was just too tall. The owner's ruling: one or
 * two columns by the window alone, never by the drawer's content.
 *
 * For the first example, and for the owner's case (the sacrifice raised to $20,000 once every figure
 * is set): Fortnightly, Monthly, the salary form and back to take-home pay, the year form and back to
 * the spare form, one after another. Checked:
 * - no change at all of the drawer's columns (one or two, held or moving with the page), however brief,
 *   from the first switch to the last. What the results hold in one column (step 12) is not watched: the
 *   salary form starts empty, so the results, and the held part with them, go until a salary is typed;
 * - after each switch the control that takes the focus has it, and is inside the window.
 *
 * Windows: 2540 x 1400 (the whole drawer fits, held); 2540 x 1275 (the owner's), 2540 x 1211 (the owner's room under the site's header, in the
 * offline file, which has none: the one where step 18b switched), in both of which the drawer, one field taller with the offset cushion, is
 * in two columns that move with the page; and 1920 x 1080 (one column).
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** The control that has the focus, and whether it is inside the window. */
const focused = (page: Page) =>
	page.evaluate(() => {
		const el = document.activeElement as HTMLElement | null;
		const r = el?.getBoundingClientRect();
		return { id: el?.id ?? '', inWindow: !!r && r.top >= 0 && r.bottom <= window.innerHeight + 0.5 };
	});

/** Each switch, as a visitor makes it, and the control that has the focus after it. */
const SWITCHES: { name: string; act: (page: Page) => Promise<void>; focus: string }[] = [
	{ name: 'Fortnightly', act: (page) => page.locator('label', { has: page.locator('#tt-frequency-fortnightly') }).click(), focus: 'tt-frequency-fortnightly' },
	{ name: 'Monthly', act: (page) => page.locator('label', { has: page.locator('#tt-frequency-monthly') }).click(), focus: 'tt-frequency-monthly' },
	{ name: 'the salary form', act: (page) => page.getByRole('button', { name: TEXT.payForm.toSalary.link, exact: true }).click(), focus: 'tt-takeHome-box' },
	{ name: 'back to take-home pay', act: (page) => page.getByRole('button', { name: TEXT.payForm.toTakeHome.link, exact: true }).click(), focus: 'tt-takeHome-box' },
	{ name: 'the year form', act: (page) => page.getByRole('button', { name: TEXT.extraForm.toYear.link, exact: true }).click(), focus: 'tt-extraPerYear-box' },
	{ name: 'back to the spare form', act: (page) => page.getByRole('button', { name: TEXT.extraForm.toSpare.link, exact: true }).click(), focus: 'tt-extraPerYear-box' }
];

for (const { width, height, layout } of [
	{ width: 2540, height: 1400, layout: 'tt-whole' },
	{ width: 2540, height: 1275, layout: 'tt-whole tt-whole-loose' },
	{ width: 2540, height: 1211, layout: 'tt-whole tt-whole-loose' },
	{ width: 1920, height: 1080, layout: null }
]) {
	describe(`At ${width} x ${height}`, () => {
		for (const tall of [false, true]) {
			it(`${tall ? 'the owner\'s case, the sacrifice raised to $20,000' : 'the first example'}: Fortnightly, Monthly, each form and back: the layout never changes, the focus in the clear`, async () => {
				const { context, page } = await session.open({ width, height });
				await typeSpareExample(page);
				if (tall) {
					const sacrifice = page.locator('#tt-existingSacrificePerYear-box');
					await sacrifice.fill('20000');
					await sacrifice.blur();
				}
				await frames(page);
				const before = await layoutOf(page);
				if (layout) expect(before).toBe(layout);
				else expect(before).not.toContain('tt-whole');
				await watchLayout(page, COLUMN_CLASSES);
				for (const step of SWITCHES) {
					await step.act(page);
					await frames(page);
					await page.waitForTimeout(100);
					expect(await layoutChanges(page), step.name).toEqual([]);
					const focus = await focused(page);
					expect(focus.id, step.name).toBe(step.focus);
					expect(focus.inWindow, step.name).toBe(true);
				}
				const columns = (classes: string) => classes.split(' ').filter((name) => COLUMN_CLASSES.includes(name)).join(' ');
				expect(columns(await layoutOf(page))).toBe(columns(before));
				await context.close();
			});
		}
	});
}
