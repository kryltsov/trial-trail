import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { describeChart, shownText } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { POINT_DOT } from '$lib/trial-trail/mortgage-vs-super/screen/point.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, refusedOn, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The point lines as a list, in the offline file (step 13 of the simple version, the owner,
 * 2026-11-24), light and dark, under the calculator's chart, the first example chart on the
 * introduction and in the walk: each point's line has its point's dot as its bullet (A the super
 * trail's colour, B and "At point B" the offset trail's, C the text colour), hidden from the
 * accessibility tree; the line's text has no dot, its letter still bold; 12 px (half a line) between
 * the lines.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const first = exampleRuns()[0];
const firstLines = describeChart(first.outcome.chart, first.inputs, 'own').lines;

/** Each line in a list: its id, its bullet's colour and text, its text's colour, its text and its bold letter, the gap above it. */
const linesIn = (page: Page, list: string) =>
	page.evaluate((selector) => {
		const items = [...document.querySelectorAll(`${selector} > li`)];
		return items.map((li, n) => {
			const bullet = li.querySelector('.tt-point-bullet')!;
			const text = li.querySelector('.tt-line-text')!;
			const copy = text.cloneNode(true) as HTMLElement;
			copy.querySelectorAll('[data-hint-text]').forEach((box) => box.remove());
			return {
				id: li.getAttribute('data-line'),
				bullet: bullet.textContent,
				bulletHidden: bullet.getAttribute('aria-hidden'),
				bulletColour: getComputedStyle(bullet).color,
				textColour: getComputedStyle(text).color,
				text: copy.textContent,
				letterWeight: text.querySelector('.tt-point') ? getComputedStyle(text.querySelector('.tt-point')!).fontWeight : null,
				gap: n === 0 ? null : Math.round(li.getBoundingClientRect().top - items[n - 1].getBoundingClientRect().bottom)
			};
		});
	}, list);

const tool = (page: Page) =>
	page.evaluate(() => {
		const probe = document.createElement('span');
		document.querySelector('.tt')!.appendChild(probe);
		const read = (name: string) => {
			probe.style.color = `var(${name})`;
			return getComputedStyle(probe).color;
		};
		const colours = { super: read('--tt-super'), offset: read('--tt-offset'), fg: read('--tt-fg') };
		probe.remove();
		return colours;
	});

function expectBullets(lines: Awaited<ReturnType<typeof linesIn>>, colours: Awaited<ReturnType<typeof tool>>, where: string) {
	expect(lines.map((line) => line.id), where).toEqual(['A', 'B', 'atB', 'C']);
	expect(lines.map((line) => line.bullet), where).toEqual([POINT_DOT, POINT_DOT, POINT_DOT, POINT_DOT]);
	expect(lines.every((line) => line.bulletHidden === 'true'), where).toBe(true);
	expect(lines.map((line) => line.bulletColour), where).toEqual([colours.super, colours.offset, colours.offset, colours.fg]);
	expect(lines.map((line) => line.text), where).toEqual(firstLines.map(shownText));
	expect(lines.some((line) => line.text?.includes(POINT_DOT)), where).toBe(false);
	expect(lines.every((line) => line.letterWeight === '700'), where).toBe(true);
}

for (const colorScheme of ['light', 'dark'] as const) {
	describe(`In ${colorScheme}`, () => {
		it("under the calculator's chart: the bullets, the text without its dot, 12 px between the lines", async () => {
			const { context, page } = await session.open({ width: 1280, height: 800, colorScheme });
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			const lines = await linesIn(page, '[data-block="chart"] [data-block="chart-words"]');
			expectBullets(lines, await tool(page), 'the results');
			expect(lines.slice(1).map((line) => line.gap)).toEqual([12, 12, 12]);
			// A screen reader hears the line's words with no dot: the accessibility tree has the words, and no ●.
			const heard = await page.locator('[data-block="chart"] [data-line="A"]').ariaSnapshot();
			expect(heard).toContain('Point');
			expect(heard).toContain('August 2041, at 59 and 11 months');
			expect(heard).not.toContain(POINT_DOT);
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});

		it('under the first example chart and in the walk, the same', async () => {
			const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro', colorScheme });
			const colours = await tool(page);
			expectBullets(await linesIn(page, '[data-example="1"] [data-block="chart-words"]'), colours, 'the introduction');
			await page.getByRole('button', { name: TEXT.walk.button, exact: true }).click();
			await page.locator('.tt-explainer').waitFor();
			const walk = [...(await linesIn(page, '.tt-explainer [data-note="marks"] + [data-block="chart-words"]')), ...(await linesIn(page, '.tt-explainer [data-note="later"] + [data-block="chart-words"]'))];
			expectBullets(walk, colours, 'the walk');
			await context.close();
		});
	});
}

describe('A line about no point', () => {
	it('"No point ● A" has no bullet and keeps its dots, its text where the others\' starts', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro' });
		const lines = await linesIn(page, '[data-example="3"] [data-block="chart-words"]');
		expect(lines.map((line) => line.id)).toEqual(['noA', 'B', 'atB', 'C']);
		expect(lines[0].bullet).toBe('');
		expect(lines[0].text?.startsWith(`No point ${POINT_DOT} A: by point ${POINT_DOT} B,`)).toBe(true);
		const lefts = await page.locator('[data-example="3"] [data-block="chart-words"] .tt-line-text').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
		expect(new Set(lefts).size).toBe(1);
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
