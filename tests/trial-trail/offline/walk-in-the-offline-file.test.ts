import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { simpleChart } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { describeChart, shownText } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { LINES_ON_STEP, walkBoxes, walkSteps } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { LAWFUL_STATEMENT, TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { aboutThisRun, payChange } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { offlineFile, type OfflineFile } from '../lib/offline-file.js';
import { openDrawer } from '../lib/offline-page.js';

/**
 * The walk works in the offline file (step 5 of the simple version, 2026-11-22). Its button sits
 * under the example charts; it opens with the focus inside, the arrow keys switch the tab, and
 * Escape closes it, back to its button. "Two things the figures do not show." is visible text in the
 * walk and, once the first example is typed in, in the calculator's own results (the owner,
 * 2026-11-22). No element in the drawer has a style attribute, and the file's policy refuses nothing.
 *
 * Since step 13 (the owner, 2026-11-23 and 24) there are no steps: each tab shows the example's whole
 * result in one scroll, with the engine's figures, as the calculator's results give them: the
 * scenario, the chart's marks, the lines, the three statements, the pay and About this run, each under
 * its box. The boxes' places, look and the scroll are checked in
 * `walk-one-scroll-in-the-offline-file.test.ts`.
 *
 * The file is built afresh, opened from disk in Chromium with the network cut, and watched for any
 * request, any refusal by the policy and any error.
 */

let file: OfflineFile;
let browser: Browser;
let page: Page;
const requests: string[] = [];
const errors: string[] = [];
let fileUrl = '';

beforeAll(async () => {
	file = offlineFile();
	try {
		browser = await chromium.launch();
	} catch (error) {
		throw new Error(`No Chromium to open the offline file in. Install it with: npx playwright install chromium\n${error}`);
	}
	const context = await browser.newContext({ offline: true, serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
	context.on('request', (request) => requests.push(request.url()));
	await context.addInitScript(`
		window.__ttRefused = [];
		document.addEventListener('securitypolicyviolation', (event) => {
			window.__ttRefused.push(event.violatedDirective + ' ' + event.blockedURI);
		}, true);
	`);
	page = await context.newPage();
	page.on('pageerror', (error) => errors.push(error.message));
	fileUrl = pathToFileURL(file.path).href;
	await page.goto(fileUrl);
}, 120_000);

afterAll(async () => {
	await browser?.close();
	file?.done();
}, 120_000);

const words = TEXT.walk;
const drawer = () => page.locator('.tt-drawer.tt-explainer');
const opener = () => page.getByRole('button', { name: words.button, exact: true });
const tab = (n: number) => drawer().getByRole('tab', { name: words.tab(n), exact: true });
const result = () => drawer().locator('[data-walk-result]');
const scrolled = () => drawer().locator('.tt-drawer-body').evaluate((el) => el.scrollTop);
/** A line's own words, as read: without its hints' boxes, which are hidden until a term is pressed. */
const ownWords = (lines: ReturnType<Page['locator']>) =>
	lines.evaluateAll((els) =>
		els.map((el) => {
			const copy = el.cloneNode(true) as HTMLElement;
			copy.querySelectorAll('[data-hint-text]').forEach((box) => box.remove());
			return copy.textContent ?? '';
		})
	);

/** What an example's result should show, from the engine, as the calculator's results give it. */
function expected(n: number) {
	const { inputs, outcome } = exampleRuns()[n];
	const said = describeChart(outcome.chart, inputs, 'own');
	const shown = (step: 'marks' | 'cushion' | 'later') => said.lines.filter((line) => LINES_ON_STEP[step].includes(line.id)).map(shownText);
	return {
		said,
		steps: walkSteps(outcome),
		boxes: walkBoxes(outcome.chart),
		// The cushion trail's lines are a list of their own, on the example that has one.
		lists: [shown('marks'), shown('cushion'), shown('later')].filter((list) => list.length > 0),
		chartMarks: simpleChart(outcome.chart, inputs).markers.map((marker) => marker.letter),
		pay: payChange(outcome.chart, inputs),
		about: aboutThisRun(outcome.flags, outcome.chart, FACTS),
		twoThings: TEXT.results.twoThings(inputs.superReturn, FACTS)
	};
}

/** Checks the tab shown is example `n` (from 0): its whole result, every part once, under its box. */
async function checkTab(n: number) {
	const want = expected(n);
	expect(await drawer().getAttribute('data-which')).toBe(String(n));
	expect(await page.getByRole('dialog', { name: words.button, exact: true }).count()).toBe(1);
	// Every box, in the results' order, with its step's title and words.
	expect(await result().locator('[data-note]').evaluateAll((notes) => notes.map((note) => note.getAttribute('data-note')))).toEqual(want.steps);
	for (const step of want.steps) {
		const box = want.boxes[step]!;
		const note = result().locator(`[data-note="${step}"]`);
		expect(await note.locator('.tt-walk-note-title').textContent()).toBe(box.title);
		expect(await note.locator('.tt-walk-note-text').allTextContents()).toEqual(box.description);
		// Read as shown, not only present: brought into view, visible, its words rendered.
		await note.scrollIntoViewIfNeeded();
		expect(await note.isVisible(), step).toBe(true);
		expect(await note.evaluate((el) => getComputedStyle(el).visibility), step).toBe('visible');
		const shown = await note.innerText();
		for (const paragraph of box.description) expect(shown).toContain(paragraph);
	}
	// The parts, once each, with the engine's figures.
	expect(await result().locator('[data-line="scenario"]').allTextContents()).toEqual([want.said.scenario]);
	expect(await result().locator('[data-mark]').evaluateAll((marks) => marks.map((mark) => mark.getAttribute('data-mark')))).toEqual(want.chartMarks);
	const lists = result().locator('[data-block="chart-words"]');
	expect(want.lists).toHaveLength(n === 4 ? 3 : 2);
	expect(await lists.count()).toBe(want.lists.length);
	// Each line's text beside its bullet (step 13), its own point's dot in the bullet.
	for (const [at, lines] of want.lists.entries()) expect(await ownWords(lists.nth(at).locator(':scope > li .tt-line-text'))).toEqual(lines);
	expect(await ownWords(result().locator('[data-line="todays-dollars"]'))).toEqual([want.said.todaysDollars]);
	const two = result().locator('[data-line="two-things"]');
	expect(await two.allTextContents()).toEqual([`${want.twoThings.lead} ${want.twoThings.text}`]);
	await two.scrollIntoViewIfNeeded();
	expect(await two.isVisible()).toBe(true);
	const lawful = result().locator('[data-lawful]');
	expect(await lawful.allTextContents()).toEqual([LAWFUL_STATEMENT]);
	await lawful.scrollIntoViewIfNeeded();
	expect(await lawful.isVisible()).toBe(true);
	const pay = result().locator('[data-block="pay"]');
	expect(await pay.locator('h3').textContent()).toBe(TEXT.results.pay.heading);
	expect(await pay.locator(':scope > p').allTextContents()).toEqual(want.pay);
	expect(await result().locator('[data-block="about"] li').allTextContents()).toEqual(want.about);
	// No step's navigation.
	for (const gone of ['Back', 'Next']) expect(await drawer().getByRole('button', { name: gone, exact: true }).count(), gone).toBe(0);
	expect(await drawer().locator('[data-count]').count()).toBe(0);
}

describe('The walk in the offline file', () => {
	it('the line and the button sit under the five example charts, above Before you start', async () => {
		const start = page.locator('[data-block="explainer-start"]');
		expect(await start.innerText()).toContain(words.line);
		const box = await start.boundingBox();
		const charts = await page.locator('[data-block="example-charts"]').boundingBox();
		const before = await page.locator('[data-block="before"]').boundingBox();
		expect(box && charts && before && charts.y + charts.height <= box.y && box.y < before.y).toBe(true);
	});

	it('opens from its button, with the focus inside, at the top of the first tab', async () => {
		await opener().click();
		await drawer().waitFor();
		expect(await drawer().evaluate((el) => el.contains(document.activeElement))).toBe(true);
		expect(await drawer().getByRole('tablist', { name: words.tabs }).count()).toBe(1);
		expect(await drawer().getByRole('tab').allInnerTexts()).toEqual([1, 2, 3, 4, 5].map((n) => words.tab(n)));
		expect(await tab(1).getAttribute('aria-selected')).toBe('true');
		expect(await drawer().getByRole('tabpanel').count()).toBe(1);
		expect(await scrolled()).toBe(0);
		await checkTab(0);
	});

	it('every tab shows its whole result, with the engine figures', async () => {
		for (let n = 0; n < 5; n++) {
			await tab(n + 1).click();
			await checkTab(n);
		}
	});

	it('the arrow keys switch the example, at the top of its result, and the focus stays on the tab', async () => {
		await tab(4).click();
		await drawer().locator('.tt-drawer-body').evaluate((el) => (el.scrollTop = 900));
		expect(await scrolled()).toBeGreaterThan(0);
		await tab(4).focus();
		await page.keyboard.press('ArrowLeft');
		expect(await tab(3).getAttribute('aria-selected')).toBe('true');
		expect(await tab(3).evaluate((el) => el === document.activeElement)).toBe(true);
		expect(await scrolled()).toBe(0);
		await checkTab(2);
		await page.keyboard.press('Home');
		expect(await tab(1).getAttribute('aria-selected')).toBe('true');
		await checkTab(0);
		await page.keyboard.press('ArrowRight');
		expect(await tab(2).getAttribute('aria-selected')).toBe('true');
		// Left scrolled down, so the next opening's start at the top is a real check.
		await drawer().locator('.tt-drawer-body').evaluate((el) => (el.scrollTop = 800));
		expect(await scrolled()).toBeGreaterThan(0);
	});

	it('no element in the drawer has a style attribute, and no id is used twice', async () => {
		expect(await drawer().locator('[style]').count()).toBe(0);
		const twice = await page.evaluate(() => {
			const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
			return ids.filter((id, n) => ids.indexOf(id) !== n);
		});
		expect(twice).toEqual([]);
	});

	it('Escape closes it, and the focus is back on its button', async () => {
		await page.keyboard.press('Escape');
		await drawer().waitFor({ state: 'detached' });
		expect(await opener().evaluate((el) => el === document.activeElement)).toBe(true);
	});

	it('on a phone it fills the screen, the five tabs sit in one row, and it opens on the tab it was left on, at its top', async () => {
		await page.setViewportSize({ width: 390, height: 844 });
		await opener().click();
		await drawer().waitFor();
		const box = await drawer().boundingBox();
		expect([box?.width, box?.height]).toEqual([390, 844]);
		expect(await tab(2).getAttribute('aria-selected')).toBe('true');
		expect(await scrolled()).toBe(0);
		const tops = await drawer().getByRole('tab').evaluateAll((tabs) => tabs.map((t) => Math.round(t.getBoundingClientRect().top)));
		expect(new Set(tops).size).toBe(1);
		const sideways = await page.evaluate(() => {
			const body = document.querySelector('.tt-explainer .tt-drawer-body') as HTMLElement;
			return body.scrollWidth - body.clientWidth;
		});
		expect(sideways).toBeLessThanOrEqual(0);
		await page.keyboard.press('Escape');
		await drawer().waitFor({ state: 'detached' });
		await page.setViewportSize({ width: 1280, height: 900 });
	});

	it("the calculator's results show \"Two things the figures do not show.\" as visible text, with the first example typed in", async () => {
		await page.getByRole('button', { name: TEXT.views.start, exact: true }).click();
		// The calculator is open before "Your figures" is looked for (step 11: without this wait the
		// button could be looked for before the view had switched, and was then not pressed).
		await page.locator('.tt[data-open-view="calculator"] [data-block="drawer-open"]').waitFor();
		// Since step 10 of the simple version the drawer is closed on arrival: opened as a visitor would.
		await openDrawer(page);
		const now = new Date();
		const today = { year: now.getFullYear(), month: now.getMonth() + 1 };
		const birthMonth = { year: today.year - 45, month: today.month };
		await page.locator('#tt-birthMonth-month').selectOption(String(birthMonth.month));
		await page.locator('#tt-birthMonth-year').selectOption(String(birthMonth.year));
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
			const box = page.locator(`#tt-${id}-box`);
			await box.fill(String(value));
			await box.blur();
		}
		const block = page.locator('[data-block="chart"]');
		await block.locator('[data-mark]').first().waitFor();
		const two = TEXT.results.twoThings(WORKED_EXAMPLE.superReturn, FACTS);
		// Since step 12 "Two things" and the lawful statement open the part after the chart.
		const results = page.locator('[data-view="calculator"] [data-column="results"]');
		const line = results.locator('[data-line="two-things"]');
		expect(await line.textContent()).toBe(`${two.lead} ${two.text}`);
		expect(await line.isVisible()).toBe(true);
		// Under the lines and today's dollars (since step 12, the owner, 2026-11-24), then the lawful statement.
		const order = await results.evaluate((el) =>
			['[data-block="chart-words"]', '[data-line="todays-dollars"]', '[data-line="two-things"]', '[data-lawful]'].map((selector) => el.querySelector(selector)!.getBoundingClientRect().top)
		);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
		// And no hint in the calculator.
		expect(await page.locator('[data-view="calculator"] [data-hint-term]').count()).toBe(0);
	});

	it('asked for nothing but the file, the policy refused nothing, and nothing went wrong', async () => {
		expect(requests.filter((url) => url !== fileUrl)).toEqual([]);
		expect(await page.evaluate(() => (window as unknown as { __ttRefused: string[] }).__ttRefused)).toEqual([]);
		expect(errors).toEqual([]);
	});
});
