import type { Page } from 'playwright';
import { openDrawer } from './offline-page.js';

/**
 * The "Extra you could spare" field in the offline file (step 18 of the simple version, the owner,
 * 2026-11-26): the first example typed in with the extra amount in its spare form (a month, after
 * tax), and the owner's case, where the salary sacrifice already in place is $20,000, no room is left
 * under the cap, and the spare slider runs $0 to $10 while the box keeps $360.
 */

export const SPARE = '[data-field="extraPerYear"]';
export const SPARE_THUMB = `${SPARE} [role="slider"]`;
export const SACRIFICE_THUMB = '[data-field="existingSacrificePerYear"] [role="slider"]';
/** "The slider stops at $10. The figure typed is the one used." */
export const STOPS = (end: string) => `The slider stops at ${end}. The figure typed is the one used.`;

/** The first example, field by field, with the extra amount as $360 a month in the spare form. */
const SPARE_EXAMPLE = {
	takeHome: 6452.33,
	existingSacrificePerYear: 0,
	loanBalance: 500000,
	loanYearsLeft: 25,
	extraPerYear: 360,
	loanRate: 5.4,
	superReturn: 7.5,
	wageGrowth: 3.7,
	priceGrowth: 2.5
};

/**
 * Types the first example in, born October 1981, paid monthly (or fortnightly), the extra amount in its
 * spare form, and waits for the chart. `changes` types other figures in place of some; `null` leaves a
 * field blank.
 */
export async function typeSpareExample(
	page: Page,
	changes: Partial<Record<keyof typeof SPARE_EXAMPLE, number | null>> = {},
	frequency: 'monthly' | 'fortnightly' = 'monthly'
): Promise<void> {
	await openDrawer(page);
	await page.locator('#tt-birthMonth-month').selectOption('10');
	await page.locator('#tt-birthMonth-year').selectOption('1981');
	await page.locator(`#tt-frequency-${frequency}`).check();
	for (const [id, value] of Object.entries({ ...SPARE_EXAMPLE, ...changes })) {
		if (value === null) continue;
		const box = page.locator(`#tt-${id}-box`);
		await box.fill(String(value));
		await box.blur();
	}
	if (Object.values(changes).every((value) => value !== null)) await page.locator('[data-block="chart"] [data-mark]').first().waitFor();
}

/** The middle of an element, after it is scrolled to the middle of the window. */
export async function middleOf(page: Page, selector: string): Promise<{ x: number; y: number }> {
	const element = page.locator(selector).first();
	await element.evaluate((el) => el.scrollIntoView({ block: 'center' }));
	await page.waitForTimeout(150);
	const box = (await element.boundingBox())!;
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Drags the salary sacrifice slider's thumb past its right end with the mouse, as the owner did: to $20,000. */
export async function dragSacrificeToTheEnd(page: Page): Promise<void> {
	const from = await middleOf(page, SACRIFICE_THUMB);
	const track = (await page.locator('[data-field="existingSacrificePerYear"] .tt-slider').boundingBox())!;
	const to = track.x + track.width + 40;
	await page.mouse.move(from.x, from.y);
	await page.mouse.down();
	for (let i = 1; i <= 20; i++) await page.mouse.move(from.x + ((to - from.x) * i) / 20, from.y);
	await page.mouse.up();
}

/** The layout classes of the calculator's frame (steps 12, 14 and 18b): one or two columns, held or not, and what the results hold. */
export const LAYOUT_CLASSES = ['tt-whole', 'tt-whole-loose', 'tt-hold-all', 'tt-hold-chart'];
/** The drawer's columns alone: two columns, and two columns moving with the page (step 18b). */
export const COLUMN_CLASSES = ['tt-whole', 'tt-whole-loose'];

/** The frame's layout now, as its layout classes. */
export const layoutOf = (page: Page): Promise<string> =>
	page.locator('.tt-frame').evaluate((frame, names) => names.filter((name) => frame.classList.contains(name)).join(' ') || 'one column, nothing held', LAYOUT_CLASSES);

/**
 * Starts recording every change of the frame's layout classes (a MutationObserver), however briefly
 * it lasts; `classes` narrows it to some of them (the columns alone: `COLUMN_CLASSES`). `layoutChanges`
 * reads what was recorded since.
 */
export const watchLayout = (page: Page, classes: string[] = LAYOUT_CLASSES): Promise<void> =>
	page.locator('.tt-frame').evaluate((frame, names) => {
		const layout = () => names.filter((name) => frame.classList.contains(name)).join(' ');
		const seen: string[] = [];
		(window as unknown as { __ttLayout: string[] }).__ttLayout = seen;
		let last = layout();
		new MutationObserver(() => {
			const now = layout();
			if (now !== last) seen.push(`${last || 'one column'} -> ${now || 'one column'}`);
			last = now;
		}).observe(frame, { attributes: true, attributeFilter: ['class'] });
	}, classes);

export const layoutChanges = (page: Page): Promise<string[]> => page.evaluate(() => [...(window as unknown as { __ttLayout: string[] }).__ttLayout]);

/** Two frames, so the calculator's own measures (on a size change, one frame later) have run. */
export const frames = (page: Page): Promise<unknown> => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

/**
 * A slow drag of a slider with the mouse, as the owner made it: from its thumb, along `stops` (each a
 * fraction of the track: 0 its left end, 1 its right end, beyond either end allowed), in `steps`
 * moves between each, two frames after every move. Returns the thumb's distance from the window's
 * top at every move, and leaves the button down unless `release` is true.
 */
export async function slowDrag(page: Page, fieldId: string, stops: number[], { steps = 40, release = true }: { steps?: number; release?: boolean } = {}): Promise<number[]> {
	const thumb = page.locator(`[data-field="${fieldId}"] [role="slider"]`);
	const at = await middleOf(page, `[data-field="${fieldId}"] [role="slider"]`);
	const track = (await page.locator(`[data-field="${fieldId}"] .tt-slider`).boundingBox())!;
	const tops: number[] = [];
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	let x = at.x;
	for (const stop of stops) {
		const to = track.x + track.width * stop;
		for (let i = 1; i <= steps; i++) {
			await page.mouse.move(x + ((to - x) * i) / steps, at.y);
			await frames(page);
			tops.push((await thumb.boundingBox())!.y);
		}
		x = to;
	}
	if (release) {
		await page.mouse.up();
		await frames(page);
	}
	return tops;
}

/** The spare field as a visitor sees it: the number box, the figure beside the label, and its hint's lines. */
export const spareField = (page: Page) =>
	page.locator(SPARE).evaluate((field) => ({
		box: (field.querySelector('input') as HTMLInputElement).value,
		now: field.querySelector('.tt-field-now')!.textContent,
		notes: [...field.querySelectorAll('.tt-hint-note')].map((el) => el.textContent ?? '')
	}));

/**
 * A press with the mouse on the spare slider's thumb, moved by `wobble` pixels while held, then
 * released. `between` runs while the button is down. Returns what the box showed while the button
 * was down.
 */
export async function pressSpareThumb(page: Page, { wobble = 0, between }: { wobble?: number; between?: () => Promise<void> } = {}): Promise<string> {
	const at = await middleOf(page, SPARE_THUMB);
	await page.mouse.move(at.x, at.y);
	await page.mouse.down();
	if (wobble) {
		await page.mouse.move(at.x - wobble, at.y);
		await page.mouse.move(at.x + wobble, at.y);
		await page.mouse.move(at.x, at.y);
	}
	await page.waitForTimeout(100);
	const during = await page.locator(`${SPARE} input`).inputValue();
	if (between) await between();
	await page.mouse.up();
	await page.waitForTimeout(100);
	return during;
}
