import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The results beside the open drawer at 1280 x 800. With no cushion the chart and all its lines are
 * held. With one the lines are longer than the window has room for, so the chart alone is held, with its
 * key and its hover line; the lines come straight after it and pass under it, each of them readable
 * below it on the way. Clearing the cushion brings the first back.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('Held beside the open drawer, 1280 x 800', () => {
	it('the chart, its key and its hover line stay in the window; the lines follow it and can each be read', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const frameHas = (name: string) => page.locator('.tt-frame').evaluate((el, name) => el.classList.contains(name), name);
		await expect.poll(() => frameHas('tt-hold-all')).toBe(true);
		const box = page.locator('#tt-cushion-box');
		await box.fill('50000');
		await box.blur();
		await expect.poll(() => frameHas('tt-hold-chart')).toBe(true);
		for (const y of [500, 700]) {
			await page.evaluate((y) => window.scrollTo(0, y), y);
			await page.waitForTimeout(100);
			const chart = await boxOf(page, '[data-block="chart"] .tt-simple');
			expect(chart.top, `scrolled ${y}`).toBeGreaterThanOrEqual(-0.5);
			expect(chart.bottom, `scrolled ${y}`).toBeLessThanOrEqual(800);
		}
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.waitForTimeout(100);
		const chartFoot = (await boxOf(page, '[data-block="chart"] .tt-simple')).bottom;
		const linesTop = (await boxOf(page, '[data-hold-lines]')).top;
		expect(linesTop - chartFoot).toBeGreaterThanOrEqual(-0.5);
		expect(linesTop - chartFoot).toBeLessThan(40);
		for (const line of await page.locator('[data-block="chart"] [data-hold-lines] :is(li, p)').all()) {
			// Its foot brought to the window's foot: the whole line is clear of the held chart, on top there.
			await line.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().bottom - window.innerHeight + 8));
			await page.waitForTimeout(60);
			const at = await line.evaluate((el) => {
				const r = el.getBoundingClientRect();
				const chart = document.querySelector('[data-block="chart"] .tt-simple')!.getBoundingClientRect();
				return { clear: r.top - chart.bottom, seen: el.contains(document.elementFromPoint(r.left + 40, r.top + 6)), scrolled: r.bottom <= window.innerHeight };
			});
			expect(at.clear).toBeGreaterThanOrEqual(-0.5);
			expect(at.seen).toBe(true);
			expect(at.scrolled).toBe(true);
		}
		await box.fill('');
		await box.blur();
		await expect.poll(() => frameHas('tt-hold-all')).toBe(true);
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
