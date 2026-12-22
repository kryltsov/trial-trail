import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { simpleReadoutAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { spoken } from '$lib/trial-trail/mortgage-vs-super/screen/point.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';
import { offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The hover line with three trails on a phone 390 wide: at every kind of month (the start, before the
 * cushion is full, the month it is full, A, D, B and after B) it fits the room kept for it, four lines, so
 * nothing under the chart moves as a month is read. The slider speaks the same words without the dot.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('The hover line at 390 wide', () => {
	it('never moves what is under the chart, and is what the slider speaks', async () => {
		const { context, page } = await session.open({ width: 390, height: 844 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link, { cushion: 50_000 });
		const chart = page.locator('[data-column="results"] [data-chart="simple"]');
		await chart.locator('[data-mark="D"]').waitFor();
		const { model } = onScreen(exampleWith(1, { cushion: 50_000 }));
		const slider = chart.locator('[role="slider"]');
		const readout = chart.locator('[data-readout]');
		const under = () => page.locator('[data-block="chart"] [data-block="chart-words"]').evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));
		const before = await under();
		await slider.focus();
		const wanted = [0, 60, model.cushion!.index, ...model.markers.map((marker) => marker.index), 240].sort((a, b) => a - b);
		await page.keyboard.press('Home');
		let at = 0;
		for (const index of wanted) {
			for (; at < index; at++) await page.keyboard.press('ArrowRight');
			expect(await readout.textContent()).toBe(simpleReadoutAt(model, index));
			expect(await slider.getAttribute('aria-valuetext')).toBe(spoken(simpleReadoutAt(model, index)));
			const { height, line } = await readout.evaluate((el) => ({ height: el.getBoundingClientRect().height, line: parseFloat(getComputedStyle(el).lineHeight) }));
			expect(Math.round(height / line), `month ${index}`).toBe(4);
			expect(await under(), `month ${index}`).toBe(before);
		}
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
