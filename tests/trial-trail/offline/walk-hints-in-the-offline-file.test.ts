import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineFile, type OfflineFile } from '../lib/offline-file.js';

/**
 * The walk's hints work in the offline file (step 5 of the simple version, 2026-11-22): on step 3 of
 * the first example, "reaches" in the A line is a button with a dotted underline; pressing it opens
 * its box under the whole line, with "Reaches" in bold, and pressing it again closes it. The hint on
 * "Before 60, ..." opens the three sentences with Sam's and Pete's stories, the names in bold. The
 * calculator's own lines carry no hint. Nothing is refused by the file's policy.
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

const words = TEXT.walk;
const drawer = () => page.locator('.tt-drawer.tt-explainer');
const aLine = () => drawer().locator('[data-line="A"]');

describe("The walk's hints in the offline file", () => {
	it('the first example has its hint terms on its point lines, dotted', async () => {
		await page.getByRole('button', { name: words.button, exact: true }).click();
		await drawer().waitFor();
		// Since step 13 the lines are in the tab's one scroll, under box 3 (no step to move to).
		await aLine().scrollIntoViewIfNeeded();
		expect(await aLine().isVisible()).toBe(true);
		expect(await drawer().locator('[data-note="marks"] + [data-block="chart-words"] [data-line="A"]').count()).toBe(1);
		expect(await aLine().locator('[data-hint-term]').allTextContents()).toEqual(['reaches', 'Before 60, super generally cannot be used on the loan.']);
		expect(await drawer().locator('[data-line="B"] [data-hint-term]').allTextContents()).toEqual(['reaches', 'Money in the offset can be used on the loan at any time.']);
		const underline = await aLine().locator('[data-hint-term]').first().evaluate((el) => getComputedStyle(el).textDecorationStyle);
		expect(underline).toBe('dotted');
	});

	it('pressing "reaches" opens its box under the line, the term in bold; pressing again closes it', async () => {
		const term = aLine().getByRole('button', { name: 'reaches', exact: true });
		expect(await term.getAttribute('aria-expanded')).toBe('false');
		await term.click();
		expect(await term.getAttribute('aria-expanded')).toBe('true');
		const box = page.locator(`#${await term.getAttribute('aria-controls')}`);
		expect(await box.isVisible()).toBe(true);
		expect(await box.textContent()).toBe(words.hints.reaches.paragraphs[0].text);
		expect(await box.locator('strong').textContent()).toBe('Reaches');
		// Under the whole line: below the line's last words.
		const termBox = await term.boundingBox();
		const shown = await box.boundingBox();
		expect(termBox && shown && shown.y > termBox.y).toBe(true);
		await term.click();
		expect(await term.getAttribute('aria-expanded')).toBe('false');
		expect(await box.isVisible()).toBe(false);
	});

	it('the hint on "Before 60, ..." opens by keyboard to the three sentences and the two stories, and wraps inside its line', async () => {
		const term = aLine().getByRole('button', { name: words.hints.access.term, exact: true });
		// A whole sentence: it starts on the line the words before it end on.
		const rects = await term.evaluate((el) => [...el.getClientRects()].map((rect) => Math.round(rect.top)));
		const before = await aLine().evaluate((el) => {
			const range = document.createRange();
			range.setStart(el.firstChild!, 0);
			range.setEndBefore(el.querySelectorAll('[data-hint-term]')[1]);
			const all = [...range.getClientRects()];
			return Math.round(all[all.length - 1].top);
		});
		expect(rects[0]).toBe(before);
		await term.press('Enter');
		const box = page.locator(`#${await term.getAttribute('aria-controls')}`);
		expect(await box.isVisible()).toBe(true);
		expect(await box.locator('[data-hint-paragraph]').allTextContents()).toEqual(words.hints.access.paragraphs.map((p) => p.text));
		expect(await box.locator('[data-hint-story] strong').allTextContents()).toEqual(['Sam', 'Pete']);
		// Space presses it too, as it presses a button, and does not scroll the drawer.
		const scrolled = await drawer().locator('.tt-drawer-body').evaluate((el) => el.scrollTop);
		await term.press(' ');
		expect(await box.isVisible()).toBe(false);
		expect(await drawer().locator('.tt-drawer-body').evaluate((el) => el.scrollTop)).toBe(scrolled);
	});

	it('the calculator has no hint, and the policy refused nothing', async () => {
		await page.keyboard.press('Escape');
		await drawer().waitFor({ state: 'detached' });
		expect(await page.locator('.tt [data-hint-term]').count()).toBe(0);
		expect(await page.evaluate(() => (window as unknown as { __ttRefused: string[] }).__ttRefused)).toEqual([]);
		expect(errors).toEqual([]);
	});
});
