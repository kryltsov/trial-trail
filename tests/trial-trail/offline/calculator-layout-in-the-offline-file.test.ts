import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { describeChart, shownText } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { LAWFUL_STATEMENT, TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { offlineFile, type OfflineFile } from '../lib/offline-file.js';
import { openDrawer } from '../lib/offline-page.js';

/**
 * The calculator's layout in the offline file (step 7 of the simple version, the owner, 2026-11-21
 * and 22). At 1280 wide the results take the wide column on the left and the controls a narrow one
 * on the right. With the first example typed in and the page scrolled so the chart is at the top of
 * the window and the extra amount in view (step 12: by the page's one scroll, the chart and its
 * words held at the window's top), the extra amount, the chart and the words under it are all in
 * the window; the extra amount changed from $10,000 to $15,000 changes the words while all three
 * stay where they were. At 390 wide it is one column, the controls above the results, and nothing
 * scrolls sideways. A printed page is the same at either width and holds every figure.
 *
 * The file is built afresh, opened from disk in Chromium with the network cut and the clock fixed
 * to the first example's month (October 2026), and watched for any request, any refusal by its
 * security policy and any error. The layout sets no style attribute (the policy refuses them); the
 * sliders' own, set by bits-ui, are allowed and looked past, as in the other offline tests.
 */

let file: OfflineFile;
let browser: Browser;
let context: BrowserContext;
let page: Page;
const requests: string[] = [];
const errors: string[] = [];
let fileUrl = '';

const WIDE = { width: 1280, height: 900 };
const NARROW = { width: 390, height: 844 };

beforeAll(async () => {
	file = offlineFile();
	try {
		browser = await chromium.launch();
	} catch (error) {
		throw new Error(`No Chromium to open the offline file in. Install it with: npx playwright install chromium\n${error}`);
	}
	context = await browser.newContext({ offline: true, serviceWorkers: 'block', viewport: WIDE, colorScheme: 'light' });
	context.on('request', (request) => requests.push(request.url()));
	await context.addInitScript(`
		window.__ttRefused = [];
		document.addEventListener('securitypolicyviolation', (event) => {
			window.__ttRefused.push(event.violatedDirective + ' ' + event.blockedURI);
		}, true);
	`);
	page = await context.newPage();
	page.on('pageerror', (error) => errors.push(error.message));
	await page.clock.setFixedTime(new Date(2026, 9, 15, 12, 0, 0));
	fileUrl = pathToFileURL(file.path).href;
	await page.goto(`${fileUrl}#calculator`);
	// Since step 10 of the simple version the drawer is closed on arrival: opened here as a visitor would.
	await page.locator('.tt[data-open-view="calculator"] h1').waitFor();
	await openDrawer(page);
}, 120_000);

afterAll(async () => {
	await browser?.close();
	file?.done();
}, 120_000);

type Box = { top: number; bottom: number; left: number; right: number; width: number };
const box = (selector: string): Promise<Box> =>
	page.locator(selector).first().evaluate((el) => {
		const r = el.getBoundingClientRect();
		return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width };
	});
const inWindow = (b: Box, height: number) => b.top >= 0 && b.bottom <= height;

const CONTROLS = '[data-column="controls"]';
const RESULTS = '[data-column="results"]';
const CHART = '[data-block="chart"] [data-chart="simple"] svg[viewBox]';
const WORDS = '[data-block="chart"] [data-block="chart-words"]';
const EXTRA = '#tt-extraPerYear-box';
// Since step 13 a list: each line's text beside its bullet, its own point's dot in the bullet.
const wordsShown = async () => (await page.locator(`${WORDS} .tt-line-text`).allTextContents()).join('');
const wordsFor = (extraPerYear: number) => {
	const inputs = { ...WORKED_EXAMPLE, extraPerYear };
	const outcome = runChart(inputs);
	if (!outcome.ok) throw new Error('The first example was refused');
	return describeChart(outcome.chart, inputs, 'own').lines.map(shownText).join('');
};

/** As a browser prints: it says so first, then lays the page out for paper. */
async function printed() {
	await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
	await page.emulateMedia({ media: 'print' });
	const text = await page.locator('.tt').innerText();
	const clipped = await page.locator(CONTROLS).evaluate((el) => el.scrollHeight > el.clientHeight + 1);
	await page.emulateMedia({ media: 'screen' });
	await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
	return { text, clipped };
}

describe('The calculator laid out in the offline file', () => {
	let wideText = '';

	// Step 8b: the controls are the drawer, 420 px at 1280 (clamp(420px, 32vw, 640px) since step 11), to the window's edge.
	it('at 1280: the results on the left, at least 560 px wide; the controls on the right, 420 px', async () => {
		const results = await box(RESULTS);
		const controls = await box(CONTROLS);
		expect(results.right).toBeLessThan(controls.left);
		expect(results.width).toBeGreaterThanOrEqual(560);
		expect(Math.round(controls.width)).toBe(420);
		expect(await page.locator('[data-block="bar"]').isVisible()).toBe(false);
	});

	it('the first example typed in gives its words', async () => {
		await page.locator('#tt-birthMonth-month').selectOption(String(WORKED_EXAMPLE.birthMonth.month));
		await page.locator('#tt-birthMonth-year').selectOption(String(WORKED_EXAMPLE.birthMonth.year));
		await page.locator('#tt-frequency-monthly').check();
		await page.getByRole('button', { name: TEXT.extraForm.toYear.link, exact: true }).click();
		const own: [string, number][] = [
			['takeHome', WORKED_EXAMPLE.pay.takeHome],
			['existingSacrificePerYear', WORKED_EXAMPLE.existingSacrificePerYear],
			['loanBalance', WORKED_EXAMPLE.loanBalance],
			['loanYearsLeft', WORKED_EXAMPLE.loanYearsLeft],
			['extraPerYear', WORKED_EXAMPLE.extraPerYear],
			['loanRate', WORKED_EXAMPLE.loanRate * 100],
			['superReturn', WORKED_EXAMPLE.superReturn * 100],
			['wageGrowth', WORKED_EXAMPLE.wageGrowth * 100],
			['priceGrowth', WORKED_EXAMPLE.priceGrowth * 100]
		];
		for (const [id, value] of own) {
			const field = page.locator(`#tt-${id}-box`);
			await field.fill(String(value));
			await field.blur();
		}
		await page.locator(WORDS).waitFor();
		expect(await wordsShown()).toBe(wordsFor(10_000));
	});

	it('with the chart at the top of the window, the extra amount, the chart and its words are all in it', async () => {
		await page.evaluate((chart) => {
			const top = document.querySelector(chart)!.closest('[data-chart="simple"]')!.getBoundingClientRect().top;
			window.scrollBy(0, top - 24);
		}, CHART);
		// Step 12 (the owner's option D, 2026-11-23): one scroll. The extra amount is brought into view
		// by the page's scroll, the drawer having none of its own; the chart and its words are held at the
		// window's top beside it. (Until step 12 the drawer scrolled on its own and was no taller than the
		// window; that check went with its scroll.)
		await page.evaluate((extra) => document.querySelector(extra)!.closest('[data-field]')!.scrollIntoView({ block: 'nearest' }), EXTRA);
		expect(await page.locator(CONTROLS).evaluate((el) => el.scrollTop)).toBe(0);
		for (const selector of [EXTRA, CHART, WORDS]) expect(inWindow(await box(selector), WIDE.height), selector).toBe(true);
	});

	it('$10,000 changed to $15,000: the words change, beside the control, and nothing moves', async () => {
		const before = { extra: await box(EXTRA), chart: await box(CHART) };
		const scrollY = await page.evaluate(() => window.scrollY);
		await page.locator(EXTRA).fill('15000');
		await page.locator(EXTRA).blur();
		const wanted = wordsFor(15_000);
		expect(wanted).not.toBe(wordsFor(10_000));
		await expect.poll(() => wordsShown()).toBe(wanted);
		expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
		expect(await box(EXTRA)).toEqual(before.extra);
		expect((await box(CHART)).top).toBe(before.chart.top);
		for (const selector of [EXTRA, CHART, WORDS]) expect(inWindow(await box(selector), WIDE.height), selector).toBe(true);
	});

	it('printed at 1280: every figure, the chart, its words, the three statements, and the controls column cut by nothing', async () => {
		const { text, clipped } = await printed();
		wideText = text;
		expect(clipped).toBe(false);
		expect(text).toContain(TEXT.common.yours.heading);
		expect(text).toContain(TEXT.common.assumptions.heading);
		expect(text).toContain(wordsFor(15_000).slice(0, 40));
		expect(text).toContain(TEXT.page.before.heading);
		expect(text.split(LAWFUL_STATEMENT).length - 1).toBe(2);
		expect(text).toContain('Two things the figures do not show.');
	});

	it('at 390: one column, the controls above the results, nothing sideways', async () => {
		await page.setViewportSize(NARROW);
		await page.evaluate(() => window.scrollTo(0, 0));
		await expect.poll(async () => Math.round((await box(CONTROLS)).left)).toBe(Math.round((await box(RESULTS)).left));
		const controls = await box(CONTROLS);
		const results = await box(RESULTS);
		expect(controls.bottom).toBeLessThanOrEqual(results.top);
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
	});

	it('printed at 390: the same page as at 1280', async () => {
		const { text, clipped } = await printed();
		expect(clipped).toBe(false);
		expect(text).toBe(wideText);
	});

	it('the layout, the results and the charts set no style attribute', async () => {
		const found = await page.evaluate(() =>
			[...document.querySelectorAll('.tt-work, .tt-work [style]')]
				.filter((el) => el.hasAttribute('style') && !el.closest('.tt-slider'))
				.map((el) => `${el.tagName.toLowerCase()}.${el.className}`)
		);
		expect(found).toEqual([]);
	});

	it('asked for nothing but the file, the policy refused nothing, and nothing went wrong', async () => {
		expect(requests.filter((url) => !url.startsWith(fileUrl))).toEqual([]);
		expect(await page.evaluate(() => (window as unknown as { __ttRefused: string[] }).__ttRefused)).toEqual([]);
		expect(errors).toEqual([]);
	});
});
