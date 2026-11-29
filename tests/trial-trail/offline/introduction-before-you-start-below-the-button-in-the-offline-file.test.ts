import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { LAWFUL_STATEMENT, TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { luminance, ratio } from '../lib/contrast.js';
import { boxOf, offlineSession, refusedOn, styledOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * "Before you start" on the introduction (step 10 of the simple version, the owner, 2026-11-23): on
 * screen it is below "Start with your own figures", in the calculator copy's quieter look (thin
 * border, muted and slightly smaller text), except the lawful statement, which keeps the body colour:
 * on the introduction it is the one copy near the four examples (ASIC Instrument 2022/603,
 * 7(1)(f)(v); the step's plan quotes RG 276.82-84 and 276.95). Every line stays at least 4.5:1, light
 * and dark, as drawn. On paper, where the way in is not, it follows the introduction's words and
 * keeps its old look.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const BOX = '[data-block="before"]';
const START = '[data-block="start"]';

/** The colours as drawn: the box's first line, its lawful statement, the page behind, as RGB. */
const colours = (page: Page) =>
	page.evaluate((box) => {
		const pixel = (colour: string) => {
			const canvas = document.createElement('canvas');
			canvas.width = 1;
			canvas.height = 1;
			const draw = canvas.getContext('2d')!;
			draw.fillStyle = colour;
			draw.fillRect(0, 0, 1, 1);
			return [...draw.getImageData(0, 0, 1, 1).data.slice(0, 3)] as [number, number, number];
		};
		const el = document.querySelector(box)!;
		return {
			text: pixel(getComputedStyle(el.querySelector('p')!).color),
			lawful: pixel(getComputedStyle(el.querySelector('[data-lawful]')!).color),
			body: pixel(getComputedStyle(document.querySelector('.tt')!).color),
			background: pixel(getComputedStyle(document.body).backgroundColor),
			size: getComputedStyle(el).fontSize
		};
	}, BOX);

for (const colorScheme of ['light', 'dark'] as const) {
	describe(`On screen, ${colorScheme}`, () => {
		it('below the way in, quieter, with the lawful statement in the body colour, every line at least 4.5:1', async () => {
			const { context, page } = await session.open({ width: 1280, view: 'intro', colorScheme });
			const start = await boxOf(page, START);
			const box = await boxOf(page, BOX);
			expect(box.top).toBeGreaterThan(start.bottom);
			const drawn = await colours(page);
			expect(drawn.size).toBe('15px');
			expect(drawn.text).not.toEqual(drawn.body);
			expect(drawn.lawful).toEqual(drawn.body);
			expect(ratio(luminance(drawn.text), luminance(drawn.background))).toBeGreaterThanOrEqual(4.5);
			expect(ratio(luminance(drawn.lawful), luminance(drawn.background))).toBeGreaterThanOrEqual(4.5);
			expect((await page.locator(`${BOX} [data-lawful]`).innerText()).trim()).toBe(LAWFUL_STATEMENT);
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	});
}

describe('On paper', () => {
	it('after the introduction\'s words, before the fields, in its old look', async () => {
		const { context, page } = await session.open({ width: 1280, view: 'intro' });
		await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
		await page.emulateMedia({ media: 'print' });
		const text = await page.locator('.tt').innerText();
		const at = text.indexOf(TEXT.page.before.heading);
		expect(at).toBeGreaterThan(text.indexOf(TEXT.page.snapshot));
		expect(at).toBeLessThan(text.indexOf(TEXT.common.yours.heading));
		expect(text).not.toContain(TEXT.views.start);
		const look = await page.locator(BOX).evaluate((el) => ({ border: getComputedStyle(el).borderTopColor, size: getComputedStyle(el).fontSize }));
		expect(look).toEqual({ border: 'rgb(17, 17, 17)', size: '16px' });
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
