import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { simpleChartWords } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { shownText } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { luminance, ratio } from '../lib/contrast.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';
import { offlineSession, refusedOn, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The third trail in the offline file, light and dark: the first example typed in, with $50,000 in the
 * offset cushion's field. The chart has the diamond, its label, the trail's two lines (solid, and
 * dash-dots) in its own colour, and D; the key and the words under the chart are those of `text.ts`; D's
 * bullet and the diamond's are the trail's colour; and every new mark is at least 3:1 against the
 * page (WCAG 1.4.11). The security policy refuses nothing.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
const css = (hex: string) => `rgb(${rgb(hex).join(', ')})`;

for (const { colorScheme, colour, behind } of [
	{ colorScheme: 'light', colour: '#a23a78', behind: '#ffffff' },
	{ colorScheme: 'dark', colour: '#d67cab', behind: '#0a0a0a' }
] as const) {
	describe(`In ${colorScheme}`, () => {
		it('the chart, its key and its words', async () => {
			const { context, page } = await session.open({ width: 1280, height: 800, colorScheme });
			await typeFirstExample(page, TEXT.extraForm.toYear.link, { cushion: 50_000 });
			const chart = page.locator('[data-column="results"] [data-chart="simple"]');
			await chart.locator('[data-mark="D"]').waitFor();
			const { model, said } = onScreen(exampleWith(1, { cushion: 50_000 }));

			expect(await chart.locator('[data-mark]').evaluateAll((marks) => marks.map((mark) => mark.getAttribute('data-mark')))).toEqual(['A', 'D', 'B', 'C']);
			const drawn = (selector: string) =>
				chart.locator(selector).evaluate((node) => {
					const style = getComputedStyle(node);
					return { stroke: style.stroke, fill: style.fill, dashes: style.strokeDasharray };
				});
			expect(await drawn('svg[viewBox] [data-series="cushionBuilt"]')).toMatchObject({ stroke: css(colour), dashes: 'none' });
			expect(await drawn('svg[viewBox] [data-series="cushionLoan"]')).toMatchObject({ stroke: css(colour), dashes: '8px, 3.5px, 2px, 3.5px' });
			expect((await drawn('.tt-diamond')).fill).toBe(css(colour));
			expect((await drawn('[data-mark="D"] .tt-mark-dot')).fill).toBe(css(colour));
			expect(ratio(luminance(rgb(colour)), luminance(rgb(behind)))).toBeGreaterThanOrEqual(3);

			const words = simpleChartWords(model, null).trails!;
			expect(await chart.locator('.tt-diamond-label').textContent()).toBe(words.full);
			expect((await chart.locator('.tt-key li').allInnerTexts()).map((text) => text.trim())).toEqual(words.rows.map((row) => row.label));
			expect(await chart.locator('.tt-key-note').textContent()).toBe(words.note);

			const lines = page.locator('[data-block="chart"] [data-block="chart-words"]');
			expect(await lines.locator('.tt-line-text').allTextContents()).toEqual(said.lines.map(shownText));
			expect(await page.locator('[data-block="chart"] [data-line="scenario"]').textContent()).toBe(said.scenario);
			for (const [line, bullet] of [
				['cushionFull', '\u25C6'],
				['D', '\u25CF']
			]) {
				const dot = lines.locator(`[data-line="${line}"] .tt-point-bullet`);
				expect(await dot.textContent(), line).toBe(bullet);
				expect(await dot.getAttribute('aria-hidden'), line).toBe('true');
				expect(await dot.evaluate((el) => getComputedStyle(el).color), line).toBe(css(colour));
			}
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	});
}

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
