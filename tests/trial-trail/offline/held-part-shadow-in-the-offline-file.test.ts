import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { luminance, ratio } from '../lib/contrast.js';
import { CONTROLS, offlineSession, TEXT_WIDTH, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * A light shadow under the held part of the results (step 12 of the simple version, the owner and
 * 2026-11-24): the width of the 46rem column of text, separating the held part from
 * what scrolls beneath it; shown only while the part is held (not at the page's top, not once it has
 * let go at the drawer's end); none on paper. It is the text colour mixed into the page's
 * background, a 1 px edge then a fade, clearly visible in both (2026-11-24: at first
 * it was the background darkened toward black, which could hardly be seen on the dark page): at
 * least 1.3:1 against the page where it starts, darker than the page in light and lighter in dark.
 * Checked in the offline file at 1600 x 900 with the first example typed in.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const HELD = '[data-column="results"] [data-held]';

/** The shadow as drawn: whether the frame says the part is held, its opacity, width and content. */
const shadow = (page: Page) =>
	page.locator(HELD).evaluate((el) => {
		const after = getComputedStyle(el, '::after');
		return { held: el.closest('.tt-frame')!.classList.contains('tt-is-held'), opacity: after.opacity, width: parseFloat(after.width), content: after.content, image: after.backgroundImage };
	});

/** The gradient's first colour and the page's background, as Chromium draws them. */
const colours = (page: Page) =>
	page.locator(HELD).evaluate((el) => {
		const pixel = (colour: string) => {
			const canvas = document.createElement('canvas');
			canvas.width = 1;
			canvas.height = 1;
			const draw = canvas.getContext('2d')!;
			draw.fillStyle = colour;
			draw.fillRect(0, 0, 1, 1);
			return [...draw.getImageData(0, 0, 1, 1).data.slice(0, 3)] as [number, number, number];
		};
		const first = /^linear-gradient\(([a-z-]+\([^)]*\))/.exec(getComputedStyle(el, '::after').backgroundImage)?.[1] ?? '';
		return { shade: pixel(first), page: pixel(getComputedStyle(document.body).backgroundColor) };
	});

for (const colorScheme of ['light', 'dark'] as const) {
	describe(`In ${colorScheme}`, () => {
		it('none at the top; shown while held, 46rem wide and darker than the page; none once let go', async () => {
			const { context, page } = await session.open({ width: 1600, height: 900, colorScheme });
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			await page.evaluate(() => window.scrollTo(0, 0));
			await expect.poll(async () => (await shadow(page)).opacity).toBe('0');
			expect((await shadow(page)).held).toBe(false);

			await page.locator('[data-field="retirementAge"]').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
			await expect.poll(async () => (await shadow(page)).opacity).toBe('1');
			const shown = await shadow(page);
			expect(shown.held).toBe(true);
			expect(shown.width).toBeCloseTo(TEXT_WIDTH, 0);
			const { shade, page: background } = await colours(page);
			if (colorScheme === 'light') expect(luminance(shade)).toBeLessThan(luminance(background));
			else expect(luminance(shade)).toBeGreaterThan(luminance(background));
			expect(ratio(luminance(shade), luminance(background))).toBeGreaterThanOrEqual(1.3);

			await page.evaluate((controls) => window.scrollBy(0, document.querySelector(controls)!.getBoundingClientRect().bottom - 300), CONTROLS);
			await expect.poll(async () => (await shadow(page)).opacity).toBe('0');
			expect((await shadow(page)).held).toBe(false);
			await context.close();
		});
	});
}

describe('On paper', () => {
	it('no shadow, and nothing held', async () => {
		const { context, page } = await session.open({ width: 1600, height: 900 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		await page.locator('[data-field="retirementAge"]').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
		await expect.poll(async () => (await shadow(page)).held).toBe(true);
		await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
		await page.emulateMedia({ media: 'print' });
		expect((await shadow(page)).content).toBe('none');
		expect(await page.locator(HELD).evaluate((el) => getComputedStyle(el).position)).toBe('static');
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
