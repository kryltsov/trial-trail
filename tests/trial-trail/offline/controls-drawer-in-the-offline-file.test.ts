import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { LAWFUL_STATEMENT, TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { luminance, ratio } from '../lib/contrast.js';
import { offlineFile, type OfflineFile } from '../lib/offline-file.js';
import { openDrawer } from '../lib/offline-page.js';

/**
 * The controls drawer in the offline file (step 8 of the simple version, the owner, 2026-11-22).
 * At 1280 and at 1600 wide, with the first example typed in:
 * - the drawer, once opened by "Your figures" (closed on arrival since step 10, the owner,
 *   2026-11-23: `drawer-closed-on-arrival-in-the-offline-file.test.ts`), is beside the results and
 *   never over them; the chart and every line of text in the results are at most 46rem wide, as
 *   before;
 * - "Close" closes it and puts the focus on "Your figures"; the results then take the whole width,
 *   the chart at least 1,000 px wide, the lines of text still at most 46rem; "Your figures", pressed
 *   from the keyboard, opens it again and puts the focus on "Close";
 * - nothing is stored;
 * - "Before you start" sits after the results, in text at least 4.5:1 against the background, in
 *   light and in dark, as Chromium draws the colours;
 * - a printed page is the same, word for word, with the drawer open or closed.
 *
 * Step 8b (the owner, 2026-11-22): the results chart is as wide as the results, at most 1,100 px,
 * open or closed, and the lines of text stay at most 46rem. Closed, the drawer slides out and is
 * hidden once it has (200 ms), and the results take the whole width, centred.
 *
 * The file is built afresh, opened from disk in Chromium with the network cut and the clock fixed
 * to the first example's month (October 2026), and watched for any request, any refusal by its
 * security policy and any error. The drawer sets no style attribute (the policy refuses them); the
 * sliders' own, set by bits-ui, are allowed and looked past, as in the other offline tests.
 */

let file: OfflineFile;
let browser: Browser;
let context: BrowserContext;
let page: Page;
const requests: string[] = [];
const errors: string[] = [];
let fileUrl = '';

/** 46rem at the browser's 16 px. */
const TEXT_WIDTH = 736;
/** The results' widest, 68.75rem (step 8b). */
const RESULTS_WIDTH = 1100;
const CONTROLS = '[data-column="controls"]';
const RESULTS = '[data-column="results"]';
const CHART = '[data-block="chart"] [data-chart="simple"] svg[viewBox]';
const CLOSE = '[data-block="drawer-close"]';
const OPEN = '[data-block="drawer-open"]';
const COPY = '[data-block="before-calculator"]';

const INIT = `
	window.__ttRefused = [];
	document.addEventListener('securitypolicyviolation', (event) => {
		window.__ttRefused.push(event.violatedDirective + ' ' + event.blockedURI);
	}, true);
`;

async function newPage(colorScheme: 'light' | 'dark'): Promise<{ context: BrowserContext; page: Page }> {
	const context = await browser.newContext({ offline: true, serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, colorScheme });
	context.on('request', (request) => requests.push(request.url()));
	await context.addInitScript(INIT);
	const page = await context.newPage();
	page.on('pageerror', (error) => errors.push(error.message));
	await page.clock.setFixedTime(new Date(2026, 9, 15, 12, 0, 0));
	await page.goto(`${fileUrl}#calculator`);
	// Since step 10 of the simple version the drawer is closed on arrival: opened here as a visitor would.
	await page.locator('.tt[data-open-view="calculator"] h1').waitFor();
	await openDrawer(page);
	return { context, page };
}

beforeAll(async () => {
	file = offlineFile();
	try {
		browser = await chromium.launch();
	} catch (error) {
		throw new Error(`No Chromium to open the offline file in. Install it with: npx playwright install chromium\n${error}`);
	}
	fileUrl = pathToFileURL(file.path).href;
	({ context, page } = await newPage('light'));
}, 120_000);

afterAll(async () => {
	await browser?.close();
	file?.done();
}, 120_000);

type Box = { top: number; bottom: number; left: number; right: number; width: number };
const box = (selector: string, on = page): Promise<Box> =>
	on.locator(selector).first().evaluate((el) => {
		const r = el.getBoundingClientRect();
		return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width };
	});
/** The widest paragraph or list line shown in the results column. */
const widestLine = () =>
	page.evaluate((results) => Math.max(...[...document.querySelectorAll<HTMLElement>(`${results} p, ${results} li`)].filter((el) => el.offsetParent !== null).map((el) => el.getBoundingClientRect().width)), RESULTS);
const focused = () => page.evaluate(() => document.activeElement?.getAttribute('data-block') ?? document.activeElement?.tagName);

/** As a browser prints: it says so first, then lays the page out for paper. */
async function printed() {
	await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
	await page.emulateMedia({ media: 'print' });
	const text = await page.locator('.tt').innerText();
	await page.emulateMedia({ media: 'screen' });
	await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
	return text;
}

/** The contrast of "Before you start" after the results against the page, from the pixels Chromium draws for its two colours. */
const copyContrast = (on: Page) =>
	on.evaluate((copy) => {
		const pixel = (colour: string) => {
			const canvas = document.createElement('canvas');
			canvas.width = 1;
			canvas.height = 1;
			const draw = canvas.getContext('2d')!;
			draw.fillStyle = colour;
			draw.fillRect(0, 0, 1, 1);
			return [...draw.getImageData(0, 0, 1, 1).data.slice(0, 3)] as [number, number, number];
		};
		const text = getComputedStyle(document.querySelector(`${copy} p`)!).color;
		const background = getComputedStyle(document.body).backgroundColor;
		return { text: pixel(text), background: pixel(background) };
	}, COPY);

describe('The controls drawer in the offline file', () => {
	it('opened: the drawer and "Close" shown, no "Your figures"', async () => {
		expect(await page.locator(CONTROLS).isVisible()).toBe(true);
		expect(await page.locator(CLOSE).isVisible()).toBe(true);
		expect(await page.locator(CLOSE).textContent()).toBe(TEXT.drawer.close);
		expect(await page.locator(OPEN).count()).toBe(0);
	});

	it('the first example typed in', async () => {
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
		await page.locator(CHART).waitFor();
		await page.locator('[data-block="about"]').waitFor();
	});

	let printedOpen = '';

	for (const width of [1280, 1600]) {
		describe(`at ${width}`, () => {
			let openResults: Box;

			it('open: the results and the drawer side by side, not overlapping; the chart as wide as the results, the lines at most 46rem', async () => {
				await page.setViewportSize({ width, height: 900 });
				await page.evaluate(() => window.scrollTo(0, 0));
				await expect.poll(async () => (await box(CONTROLS)).width).toBeGreaterThan(300);
				openResults = await box(RESULTS);
				const controls = await box(CONTROLS);
				expect(openResults.right).toBeLessThanOrEqual(controls.left);
				await expect.poll(async () => Math.round((await box(CHART)).width)).toBe(Math.round(openResults.width));
				expect(openResults.width).toBeLessThanOrEqual(RESULTS_WIDTH);
				expect(await widestLine()).toBeLessThanOrEqual(TEXT_WIDTH + 0.5);
				if (width === 1280) printedOpen = await printed();
			});

			it('"Close" closes it and puts the focus on "Your figures"', async () => {
				await page.locator(CLOSE).click();
				await expect.poll(() => focused()).toBe('drawer-open');
				// Hidden once it has slid out.
				await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
				expect(await page.locator(OPEN).textContent()).toBe(TEXT.drawer.open);
				expect(await page.locator(OPEN).getAttribute('aria-expanded')).toBe('false');
			});

			it('closed: the results at their widest, centred in the window; the chart 1,100 px; the lines still at most 46rem', async () => {
				await expect.poll(async () => Math.round((await box(RESULTS)).width)).toBe(RESULTS_WIDTH);
				const results = await box(RESULTS);
				expect(results.width).toBeGreaterThanOrEqual(openResults.width);
				expect(Math.abs(results.left - (width - results.right))).toBeLessThanOrEqual(1);
				await expect.poll(async () => Math.round((await box(CHART)).width)).toBe(RESULTS_WIDTH);
				expect(await widestLine()).toBeLessThanOrEqual(TEXT_WIDTH + 0.5);
			});

			if (width === 1280) {
				it('printed with the drawer closed: the same page as with it open, every figure and statement on it', async () => {
					const printedClosed = await printed();
					expect(printedClosed).toBe(printedOpen);
					expect(printedClosed).toContain(TEXT.common.yours.heading);
					expect(printedClosed).toContain(TEXT.common.assumptions.heading);
					expect(printedClosed).toContain(TEXT.page.before.heading);
					expect(printedClosed.split(LAWFUL_STATEMENT).length - 1).toBe(2);
					expect(printedClosed).not.toContain(TEXT.drawer.open);
					// Paper is printed on a screen that stays as it was: the drawer is still closed (hidden
					// again once its slide's wait is over, step 8b).
					await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
				});
			}

			it('"Your figures", pressed from the keyboard, opens it and puts the focus on "Close"', async () => {
				await page.locator(OPEN).focus();
				await page.keyboard.press('Enter');
				await expect.poll(() => focused()).toBe('drawer-close');
				expect(await page.locator(CONTROLS).isVisible()).toBe(true);
				expect(await page.locator(OPEN).count()).toBe(0);
			});
		});
	}

	it('"Before you start" is after the results, below "About this run"', async () => {
		const about = await box('[data-block="about"]');
		const copy = await box(COPY);
		expect(copy.top).toBeGreaterThanOrEqual(about.bottom);
		expect(await page.locator('[data-block="before"]').isVisible()).toBe(false);
		expect(await page.locator(COPY).isVisible()).toBe(true);
	});

	it('"Before you start" after the results is at least 4.5:1, light and dark, as drawn', async () => {
		const light = await copyContrast(page);
		const dark = await newPage('dark');
		const darkColours = await copyContrast(dark.page);
		await dark.context.close();
		const lightRatio = ratio(luminance(light.text), luminance(light.background));
		const darkRatio = ratio(luminance(darkColours.text), luminance(darkColours.background));
		expect(lightRatio).toBeGreaterThanOrEqual(4.5);
		expect(darkRatio).toBeGreaterThanOrEqual(4.5);
		// The dark page is darker than the light one, so the dark colours were the ones measured.
		expect(luminance(darkColours.background)).toBeLessThan(luminance(light.background));
	});

	it('nothing is stored: no browser storage and no cookie', async () => {
		const kept = await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length, cookie: document.cookie }));
		expect(kept).toEqual({ local: 0, session: 0, cookie: '' });
	});

	it('the drawer, its buttons and "Before you start" set no style attribute', async () => {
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
