import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { POINT_DOT, spoken } from '$lib/trial-trail/mortgage-vs-super/screen/point.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineFile, type OfflineFile } from '../lib/offline-file.js';

/**
 * Step 6 of the simple version works in the offline file (the owner, 2026-11-22). In "Five examples"
 * each "● A" is bold and its dot hidden from screen readers, which read "Point A is the month ...";
 * each example has its heading, "Example 1" to "Example 5", centred; the hover line on the first
 * example's A says "This is point ● A.", and the chart's spoken value "This is point A."; the walk's
 * third step is named "Points A and B". No element in the examples has a style attribute, and the
 * file's policy refuses nothing.
 */

let file: OfflineFile;
let browser: Browser;
let page: Page;
const errors: string[] = [];

beforeAll(async () => {
	file = offlineFile();
	try {
		browser = await chromium.launch();
	} catch (error) {
		throw new Error(`No Chromium to open the offline file in. Install it with: npx playwright install chromium\n${error}`);
	}
	const context = await browser.newContext({ offline: true, serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
	await context.addInitScript(`
		window.__ttRefused = [];
		document.addEventListener('securitypolicyviolation', (event) => {
			window.__ttRefused.push(event.violatedDirective + ' ' + event.blockedURI);
		}, true);
	`);
	page = await context.newPage();
	page.on('pageerror', (error) => errors.push(error.message));
	await page.goto(pathToFileURL(file.path).href);
}, 120_000);

afterAll(async () => {
	await browser?.close();
	file?.done();
}, 120_000);

const examples = () => page.locator('[data-block="example-charts"]');

describe('Points and headings in the offline file', () => {
	it('in "Five examples", each "● A" is bold, and its dot is hidden from screen readers', async () => {
		const paragraph = examples().locator('[data-examples="intro"]').nth(1);
		expect(await paragraph.textContent()).toBe(TEXT.charts.simple.describe.intro(FACTS)[1]);
		const points = paragraph.locator('strong.tt-point');
		expect(await points.allTextContents()).toEqual([`${POINT_DOT} A`, `${POINT_DOT} B`, `${POINT_DOT} C`]);
		expect(await points.evaluateAll((els) => els.map((el) => getComputedStyle(el).fontWeight))).toEqual(['700', '700', '700']);
		expect(await paragraph.locator('strong.tt-point > span[aria-hidden="true"]').allTextContents()).toEqual([POINT_DOT, POINT_DOT, POINT_DOT]);
		// What a screen reader is given: "Point", then "A" in bold; no dot.
		const heard = await paragraph.ariaSnapshot();
		expect(heard).toContain(['- text: Point', '  - strong: A', '  - text: is the month'].join('\n'));
		expect(heard).not.toContain(POINT_DOT);
	});

	it('each example has its heading, centred, above its scenario', async () => {
		const headings = examples().getByRole('heading', { level: 3 });
		expect(await headings.allTextContents()).toEqual(['Example 1', 'Example 2', 'Example 3', 'Example 4', 'Example 5']);
		expect(await headings.first().evaluate((el) => getComputedStyle(el).textAlign)).toBe('center');
		const first = examples().locator('[data-example="1"]');
		expect(await first.locator(':scope > *').first().evaluate((el) => el.tagName)).toBe('H3');
	});

	it('the hover line names the first example\'s A as "point ● A", and the spoken value without the dot', async () => {
		const slider = examples().locator('[data-example="1"] [role="slider"]');
		await slider.focus();
		await page.keyboard.press('Home');
		for (let n = 0; n < 14; n++) await page.keyboard.press('PageUp');
		for (let n = 0; n < 11; n++) await page.keyboard.press('ArrowRight');
		const readout = examples().locator('[data-example="1"] [data-readout]');
		expect((await readout.textContent())?.endsWith(`This is point ${POINT_DOT} A.`)).toBe(true);
		expect(await readout.locator('strong.tt-point').textContent()).toBe(`${POINT_DOT} A`);
		const value = await slider.getAttribute('aria-valuetext');
		expect(value?.endsWith('This is point A.')).toBe(true);
		expect(value).toBe(spoken((await readout.textContent()) ?? ''));
	});

	it('the walk\'s box 3 is titled "Points A and B"', async () => {
		await page.getByRole('button', { name: TEXT.walk.button, exact: true }).click();
		const drawer = page.locator('.tt-drawer.tt-explainer');
		await drawer.waitFor();
		// Since step 13 the old step's title is box 3's, above the point lines (no step to move to).
		const title = drawer.locator('[data-note="marks"] .tt-walk-note-title');
		expect(await title.evaluate((el) => (el as HTMLElement).innerText)).toBe(`Points ${POINT_DOT} A and ${POINT_DOT} B`);
		expect(await title.locator('strong.tt-point').allTextContents()).toEqual([`${POINT_DOT} A`, `${POINT_DOT} B`]);
		expect(await title.locator('.tt-point-dot[aria-hidden="true"]').count()).toBe(2);
		await page.keyboard.press('Escape');
		await drawer.waitFor({ state: 'detached' });
	});

	// The fields' sliders set style attributes of their own (bits-ui), which the policy allows; the
	// examples and the walk set none.
	it('no style attribute in the examples, nothing refused, no error', async () => {
		expect(await examples().locator('[style]').count()).toBe(0);
		expect(await page.evaluate(() => (window as unknown as { __ttRefused: string[] }).__ttRefused)).toEqual([]);
		expect(errors).toEqual([]);
	});
});
