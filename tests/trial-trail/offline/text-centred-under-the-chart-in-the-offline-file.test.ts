import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, CHART, CLOSE, CONTROLS, offlineSession, OPEN, refusedOn, RESULTS, styledOn, TEXT_WIDTH, textLeft, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The text centred on the chart (step 11 of the simple version, the owner, 2026-11-23), in the
 * offline file. On a wide screen, drawer open or closed, the results' words are one column at most
 * 46rem wide, centred in the results column, each line starting at the column's left; only the
 * results chart's drawing takes the whole width, so its centre is the text's centre. The heading and
 * the row of ways back start where the text does. On a phone nothing moved: the words start at the
 * results' left, and the chart is as wide as the results.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** The blocks that moved into the centred column, by what a visitor calls them. */
const BLOCKS: [string, string][] = [
	['"Results"', '#tt-results-heading'],
	['the scenario', `${RESULTS} [data-line="scenario"]`],
	['the key', `${RESULTS} .tt-key`],
	['the reading hint', `${RESULTS} [data-readout]`],
	['the point lines', `${RESULTS} [data-block="chart-words"]`],
	// Since step 12 (the owner, 2026-11-24) the today's-dollars line comes straight after the point
	// lines, and "Two things" and the lawful statement open the part after the chart (`.tt-more`).
	["the today's-dollars line", `${RESULTS} [data-line="todays-dollars"]`],
	['"Two things the figures do not show."', `${RESULTS} [data-line="two-things"]`],
	['the lawful statement under the chart', `${RESULTS} .tt-more [data-lawful]`],
	['"What it takes out of your pay"', `${RESULTS} [data-block="pay"] h3`],
	['"Before you start"', '[data-block="before-calculator"]'],
	['"What this calculator leaves out"', `${RESULTS} [data-block="limits"] h2`],
	['the assumptions', `${RESULTS} [data-block="assumptions"] h2`],
	['the rules', `${RESULTS} [data-block="rules"] h2`],
	// Step 20 of the simple version (the owner, 2026-11-28): "How this calculator works" is in the walk,
	// off the screen's results; the rules' intro, its "last checked" sentence now bold, takes its row.
	["the rules' intro", `${RESULTS} [data-block="rules"] h2 + p`]
];

/** Each block's left and right, against the centred column's. */
async function expectCentred(page: Page, blocks: [string, string][], where: string) {
	const results = await boxOf(page, RESULTS);
	const left = textLeft(results);
	const right = left + Math.min(TEXT_WIDTH, results.width);
	for (const [name, selector] of blocks) {
		const box = await boxOf(page, selector);
		expect(Math.abs(box.left - left), `${where}: ${name} starts at the column's left`).toBeLessThanOrEqual(1);
		expect(box.right, `${where}: ${name} ends inside the column`).toBeLessThanOrEqual(right + 1);
	}
	expect(Math.abs((await boxOf(page, '.tt h1')).left - left), `${where}: the heading`).toBeLessThanOrEqual(1);
	expect(Math.abs((await boxOf(page, '[data-block="crumbs"]')).left - left), `${where}: the row of ways back`).toBeLessThanOrEqual(1);
}

for (const width of [1280, 1600, 2400]) {
	describe(`At ${width} wide, the first example typed in`, () => {
		it('open: the text centred under the chart, the chart the results\' full width', async () => {
			const { context, page } = await session.open({ width });
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			await page.evaluate(() => window.scrollTo(0, 0));
			await expectCentred(page, BLOCKS, 'open');
			const results = await boxOf(page, RESULTS);
			const chart = await boxOf(page, CHART);
			expect(chart.width).toBeCloseTo(results.width, 0);
			const text = await boxOf(page, `${RESULTS} [data-line="scenario"]`);
			expect(Math.abs((chart.left + chart.right) / 2 - (text.left + text.left + Math.min(TEXT_WIDTH, results.width)) / 2)).toBeLessThanOrEqual(1);
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});

		it('closed: the same, with "Your figures" at the column\'s left', async () => {
			const { context, page } = await session.open({ width });
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			await page.locator(CLOSE).click();
			await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
			await expect.poll(async () => Math.round((await boxOf(page, RESULTS)).width)).toBe(Math.min(1100, width - 48));
			await page.evaluate(() => window.scrollTo(0, 0));
			await expectCentred(page, [...BLOCKS, ['"Your figures"', OPEN]], 'closed');
			const results = await boxOf(page, RESULTS);
			const chart = await boxOf(page, CHART);
			expect(chart.width).toBeCloseTo(results.width, 0);
			await context.close();
		});
	});
}

describe('Empty, at 1600', () => {
	it('closed: "Your figures", "Still to set" and "Before you start" in the centred column', async () => {
		const { context, page } = await session.open({ width: 1600, drawer: 'as-arrived' });
		await expectCentred(
			page,
			[
				['"Your figures"', OPEN],
				['"Still to set"', `${RESULTS} [data-block="to-set"]`],
				['"Before you start"', '[data-block="before-calculator"]']
			],
			'empty'
		);
		await context.close();
	});
});

describe('A phone, 390 wide', () => {
	it('nothing moved: the words start at the results\' left, the chart as wide as the results', async () => {
		const { context, page } = await session.open({ width: 390, height: 844 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const results = await boxOf(page, RESULTS);
		for (const selector of [`${RESULTS} [data-line="scenario"]`, `${RESULTS} .tt-key`, '#tt-results-heading', `${RESULTS} [data-block="rules"] h2 + p`]) {
			expect(Math.abs((await boxOf(page, selector)).left - results.left), selector).toBeLessThanOrEqual(1);
		}
		expect((await boxOf(page, CHART)).width).toBeCloseTo(results.width, 0);
		await context.close();
	});
});
