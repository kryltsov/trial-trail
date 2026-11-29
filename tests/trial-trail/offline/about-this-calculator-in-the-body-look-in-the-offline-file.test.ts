import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { luminance, ratio } from '../lib/contrast.js';
import { offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * Step 21 of the simple version (the ASIC check, approved by the owner 2026-11-28): with
 * results, "About this calculator" (the purpose and limitations statements, ASIC Instrument 2022/603,
 * 7(1)(f)(i)) is in the page's normal text colour and size, not the quieter look (`tt-quiet`) it had
 * since step 8. The calculator's box with no results ("Before you start") keeps the quiet look, and
 * so does the introduction's, whose lawful statement keeps the body colour.
 *
 * Read from the styles the browser computes, in light and dark, at the owner's 2,540 and a phone's 390.
 */
const COPY = '[data-block="before-calculator"]';

let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** The box's look, with the tool's body colour and its muted colour (a group intro's) to compare with. */
const look = (page: Page, box: string) =>
	page.evaluate((selector) => {
		const pixel = (colour: string) => {
			const canvas = document.createElement('canvas');
			canvas.width = 1;
			canvas.height = 1;
			const draw = canvas.getContext('2d')!;
			draw.fillStyle = colour;
			draw.fillRect(0, 0, 1, 1);
			return [...draw.getImageData(0, 0, 1, 1).data.slice(0, 3)] as [number, number, number];
		};
		const el = document.querySelector(selector)!;
		const p = getComputedStyle(el.querySelector('p')!);
		const h2 = getComputedStyle(el.querySelector('h2')!);
		return {
			quiet: el.classList.contains('tt-quiet'),
			text: p.color,
			textSize: p.fontSize,
			heading: h2.color,
			headingSize: h2.fontSize,
			body: getComputedStyle(document.querySelector('.tt')!).color,
			muted: getComputedStyle(document.querySelector('.tt-group-intro')!).color,
			drawn: pixel(p.color),
			background: pixel(getComputedStyle(document.body).backgroundColor)
		};
	}, box);

describe('"About this calculator" in the page\'s normal text, "Before you start" quiet', () => {
	for (const size of [
		{ width: 2540, height: 1275 },
		{ width: 390, height: 844 }
	]) {
		for (const colorScheme of ['light', 'dark'] as const) {
			it(`at ${size.width}, ${colorScheme}: quiet while empty, the body look with results, quiet again once a field is cleared`, async () => {
				const { context, page } = await session.open({ ...size, colorScheme });

				const empty = await look(page, COPY);
				expect(empty.quiet, 'empty').toBe(true);
				expect(empty.text).toBe(empty.muted);
				expect(empty.text).not.toBe(empty.body);
				expect(empty.textSize).toBe('15px');
				expect(empty.headingSize).toBe('16px');

				await typeFirstExample(page, TEXT.extraForm.toYear.link);
				const about = await look(page, COPY);
				expect(await page.locator(`${COPY} h2`).textContent()).toBe(TEXT.page.before.withResults);
				expect(about.quiet, 'with results').toBe(false);
				expect(about.text).toBe(about.body);
				expect(about.heading).toBe(about.body);
				expect(about.textSize).toBe('16px');
				expect(about.headingSize).toBe('20px');
				expect(ratio(luminance(about.drawn), luminance(about.background))).toBeGreaterThanOrEqual(4.5);

				const loan = page.locator('#tt-loanBalance-box');
				await loan.fill('');
				await loan.blur();
				await page.locator('[data-block="chart"] [data-mark]').first().waitFor({ state: 'detached' });
				const cleared = await look(page, COPY);
				expect(cleared.quiet, 'a field cleared').toBe(true);
				expect(cleared.text).toBe(cleared.muted);
				expect(cleared.textSize).toBe('15px');
				await context.close();
			});
		}
	}

	it('the introduction\'s box keeps the quiet look, its lawful statement in the body colour', async () => {
		const { context, page } = await session.open({ width: 1600, height: 900, view: 'intro' });
		const intro = await page.evaluate(() => {
			const box = document.querySelector('[data-block="before"]')!;
			return {
				quiet: box.classList.contains('tt-quiet'),
				size: getComputedStyle(box.querySelector('p')!).fontSize,
				lawful: getComputedStyle(box.querySelector('[data-lawful]')!).color,
				body: getComputedStyle(document.querySelector('.tt')!).color
			};
		});
		expect(intro).toEqual({ quiet: true, size: '15px', lawful: intro.body, body: intro.body });
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
