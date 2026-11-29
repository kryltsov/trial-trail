import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { luminance, ratio } from '../lib/contrast.js';
import { offlineSession, refusedOn, styledOn, type OfflineSession } from '../lib/offline-page.js';
import { SPARE, SPARE_THUMB, dragSacrificeToTheEnd, typeSpareExample } from '../lib/spare-field.js';

/**
 * The spare slider's ends, as figures (step 18 of the simple version, the owner, 2026-11-26). The
 * "Extra you could spare" slider ends where the room under the cap does, which moves with the pay and
 * the salary sacrifice already in place: with none it runs $0 to $1,160 a month; with $20,000 it runs
 * $0 to $10. Its two ends are written under it, figures only, in the field's own format, and change
 * as the other figures do:
 * - the left figure starts at the slider's left edge and the right one ends at its right edge;
 * - they are the slider's own ends, as it gives them to screen readers (`aria-valuemin`, `aria-valuemax`),
 *   and are hidden from screen readers themselves;
 * - only the spare slider has them;
 * - their muted colour keeps at least 4.5:1 on the drawer, in light and dark;
 * - no style attribute, nothing refused by the security policy.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const ends = (page: Page) =>
	page.locator(SPARE).evaluate((field, thumbSelector) => {
		const row = field.querySelector('.tt-slider-ends') as HTMLElement;
		const slider = field.querySelector('.tt-slider')!.getBoundingClientRect();
		const [low, high] = [...row.children].map((el) => el.getBoundingClientRect());
		const thumb = document.querySelector(thumbSelector)!;
		return {
			text: [...row.children].map((el) => el.textContent),
			hidden: row.getAttribute('aria-hidden'),
			aria: [thumb.getAttribute('aria-valuemin'), thumb.getAttribute('aria-valuemax')],
			leftGap: Math.abs(low.left - slider.left),
			rightGap: Math.abs(high.right - slider.right),
			below: low.top >= slider.top + slider.height / 2,
			visible: row.offsetParent !== null
		};
	}, SPARE_THUMB);

describe('The spare slider\'s ends', () => {
	it('$0 and $1,160 with no salary sacrifice; $0 and $10 once it is $20,000, typed or dragged; at the slider\'s ends; the slider\'s own ends; hidden from screen readers', async () => {
		const { context, page } = await session.open({ width: 1280 });
		await typeSpareExample(page);
		const before = await ends(page);
		expect(before.text).toEqual(['$0', '$1,160']);
		expect(before.aria).toEqual(['0', '1160']);
		expect(before.hidden).toBe('true');
		expect(before.visible).toBe(true);
		expect(before.below).toBe(true);
		expect(before.leftGap).toBeLessThanOrEqual(1);
		expect(before.rightGap).toBeLessThanOrEqual(1);

		await dragSacrificeToTheEnd(page);
		expect(await page.locator('#tt-existingSacrificePerYear-box').inputValue()).toBe('20,000');
		const dragged = await ends(page);
		expect(dragged.text).toEqual(['$0', '$10']);
		expect(dragged.aria).toEqual(['0', '10']);
		expect(dragged.rightGap).toBeLessThanOrEqual(1);

		const box = page.locator('#tt-existingSacrificePerYear-box');
		await box.fill('5000');
		await box.blur();
		const typed = await ends(page);
		expect(typed.aria[0]).toBe('0');
		expect(typed.text).toEqual(['$0', `$${Number(typed.aria[1]).toLocaleString('en-AU')}`]);
		expect(typed.text[1]).not.toBe('$1,160');
		expect(typed.text[1]).not.toBe('$10');

		expect(await styledOn(page)).toEqual([]);
		expect(await refusedOn(page)).toEqual([]);
		await context.close();
	});

	it('paid fortnightly, the ends are the fortnightly slider\'s', async () => {
		const { context, page } = await session.open({ width: 1280 });
		await typeSpareExample(page, { takeHome: 2977.99, extraPerYear: 100 }, 'fortnightly');
		const fortnightly = await ends(page);
		expect(fortnightly.text[0]).toBe('$0');
		expect(fortnightly.aria[0]).toBe('0');
		expect(fortnightly.text[1]).toBe(`$${Number(fortnightly.aria[1]).toLocaleString('en-AU')}`);
		expect(Number(fortnightly.aria[1])).toBeLessThan(1160);
		await context.close();
	});

	it('only the spare slider has them; the extra amount as a year\'s figure has none', async () => {
		const { context, page } = await session.open({ width: 1280 });
		await typeSpareExample(page);
		expect(await page.locator('.tt-slider-ends').count()).toBe(1);
		expect(await page.locator(`${SPARE} .tt-slider-ends`).count()).toBe(1);
		await page.getByRole('button', { name: 'enter a before-tax amount a year instead', exact: true }).click();
		await page.locator('[data-field="extraPerYear"] [role="slider"]').waitFor();
		expect(await page.locator('.tt-slider-ends').count()).toBe(0);
		await context.close();
	});

	it('a phone: the ends show under the slider, at its ends', async () => {
		const { context, page } = await session.open({ width: 390, height: 844 });
		await typeSpareExample(page);
		const phone = await ends(page);
		expect(phone.text).toEqual(['$0', '$1,160']);
		expect(phone.visible).toBe(true);
		expect(phone.leftGap).toBeLessThanOrEqual(1);
		expect(phone.rightGap).toBeLessThanOrEqual(1);
		await context.close();
	});

	for (const colorScheme of ['light', 'dark'] as const) {
		it(`in ${colorScheme}: at least 4.5:1 on the drawer`, async () => {
			const { context, page } = await session.open({ width: 1280, colorScheme });
			await typeSpareExample(page);
			const pair = await page.evaluate((spare) => {
				const pixel = (colour: string) => {
					const canvas = document.createElement('canvas');
					canvas.width = 1;
					canvas.height = 1;
					const draw = canvas.getContext('2d')!;
					draw.fillStyle = colour;
					draw.fillRect(0, 0, 1, 1);
					return [...draw.getImageData(0, 0, 1, 1).data.slice(0, 3)] as [number, number, number];
				};
				return {
					text: pixel(getComputedStyle(document.querySelector(`${spare} .tt-slider-ends`)!).color),
					background: pixel(getComputedStyle(document.querySelector('[data-column="controls"]')!).backgroundColor)
				};
			}, SPARE);
			expect(ratio(luminance(pair.text), luminance(pair.background))).toBeGreaterThanOrEqual(4.5);
			await context.close();
		});
	}
});
