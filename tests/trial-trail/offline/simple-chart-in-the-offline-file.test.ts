import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { simpleChart, simpleReadoutAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { describeChart, shownText } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { LAWFUL_STATEMENT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { offlineFile, type OfflineFile } from '../lib/offline-file.js';
import { openDrawer } from '../lib/offline-page.js';

/**
 * The simple version's chart draws in the offline file (step 3). The file is built afresh, opened
 * from disk in Chromium with the network cut, and watched for any request, any refusal by its
 * security policy and any error. The policy refuses style attributes, so the chart is drawn with
 * classes and SVG attributes only: no element in it carries one.
 *
 * The introduction holds "Five examples" (step 4 of the simple version, with four then, in place of "Four ways it
 * can turn out"; the walk came back under it in step 5): the heading, the paragraphs, and each example's chart with its words,
 * the first with A, B and C, the third with B and C and no A. Then the first example is typed into
 * the fields, from the page's own month, with the retirement age left blank, and the chart at the
 * top of the results is drawn with A, B and C and its words. No page text speaks of a target age.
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

const examples = () => page.locator('[data-block="example-charts"] [data-chart="simple"]');
const marksIn = (chart: ReturnType<Page['locator']>) => chart.locator('[data-mark]').evaluateAll((marks) => marks.map((mark) => mark.getAttribute('data-mark')));

describe('The simple chart in the offline file', () => {
	it('"Five examples": the heading, the paragraphs and the five charts with their words; no "Four ways" and no old walk', async () => {
		await expect.poll(() => examples().locator('svg [data-series]').count()).toBeGreaterThan(0);
		expect(await examples().count()).toBe(5);
		const block = page.locator('[data-block="example-charts"]');
		const words = TEXT.charts.simple.describe;
		expect(await block.locator('h2').textContent()).toBe(words.heading);
		expect(await block.locator('[data-examples="intro"]').allTextContents()).toEqual(words.intro(FACTS));
		expect(await block.locator('[data-examples="todays-dollars"]').textContent()).toBe(exampleCharts()[0].description.todaysDollars);
		for (const [n, chart] of exampleCharts().entries()) {
			const item = block.locator(`[data-example="${n + 1}"]`);
			expect(await item.locator('[data-line="scenario"]').textContent()).toBe(chart.description.scenario);
			expect(await item.locator('[data-line="shows"]').textContent()).toBe(chart.description.shows);
			// Since step 13 a list: each line's text beside its bullet, its own point's dot in the bullet.
			expect(await item.locator('[data-block="chart-words"] .tt-line-text').allTextContents()).toEqual(chart.description.lines.map(shownText));
		}
		expect(await page.locator('[data-block="four-ways"], [data-block="explainer"]').count()).toBe(0);
		expect(await examples().locator('figcaption').count()).toBe(0);
	});

	it('the first example has A, B and C; Picture 3 has B and C and no A', async () => {
		expect(await marksIn(examples().nth(0))).toEqual(['A', 'B', 'C']);
		expect(await marksIn(examples().nth(2))).toEqual(['B', 'C']);
		expect(await examples().nth(0).locator('[data-band]').count()).toBe(1);
		expect(await examples().nth(0).locator('path[data-pattern="dashes"]').count()).toBe(1);
		expect(await examples().nth(0).locator('path[data-pattern="dots"]').count()).toBe(1);
	});

	it("the two loans are drawn in their own patterns and colours: the super trail's dashed, the offset trail's in round dots (step 3c)", async () => {
		const drawnAs = (selector: string) =>
			examples()
				.nth(0)
				.locator(selector)
				.evaluate((node) => {
					const style = getComputedStyle(node);
					const colours = getComputedStyle(node.closest('.tt')!);
					return {
						trail: node.getAttribute('data-trail'),
						dasharray: style.strokeDasharray,
						linecap: style.strokeLinecap,
						colour: style.stroke,
						trailColour: colours.getPropertyValue(`--tt-${node.getAttribute('data-trail')}`).trim()
					};
				});
		const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;

		const dashes = await drawnAs('svg[viewBox] [data-series="superLoan"]');
		expect([dashes.trail, dashes.dasharray, dashes.linecap]).toEqual(['super', '7px, 4px', 'butt']);
		expect(dashes.colour).toBe(rgb(dashes.trailColour));
		const dots = await drawnAs('svg[viewBox] [data-series="offsetLoan"]');
		expect([dots.trail, dots.dasharray, dots.linecap]).toEqual(['offset', '0px, 5.5px', 'round']);
		expect(dots.colour).toBe(rgb(dots.trailColour));

		// The key's samples, the same.
		expect(await drawnAs('[data-key="superLoan"] line')).toEqual(dashes);
		expect(await drawnAs('[data-key="offsetLoan"] line')).toEqual(dots);
	});

	it("the first example's figures show as the visitor reads a month", async () => {
		const chart = examples().nth(0).locator('[role="slider"]');
		await chart.focus();
		await page.keyboard.press('End');
		const model = exampleCharts()[0].model;
		expect(await examples().nth(0).locator('[data-readout]').textContent()).toBe(simpleReadoutAt(model, model.months));

		// While a month is read: the grey line only, no dot on any line, and A, B and C drawn over it.
		// Read at A's month, where a dot would have sat on A.
		const a = model.markers.find((marker) => marker.letter === 'A')!;
		await page.keyboard.press('Home');
		for (let n = 0; n < a.index; n++) await page.keyboard.press('ArrowRight');
		expect(await examples().nth(0).locator('[data-readout]').textContent()).toBe(simpleReadoutAt(model, a.index));
		const svg = examples().nth(0).locator('svg[viewBox]');
		expect(await svg.locator('[data-cross]').count()).toBe(1);
		expect(await svg.locator('circle').count()).toBe(3);
		expect(await svg.locator('[data-mark] circle').count()).toBe(3);
		const crossFirst = await svg.evaluate((node) => {
			const cross = node.querySelector('[data-cross]')!;
			return [...node.querySelectorAll('[data-mark]')].every((mark) => (cross.compareDocumentPosition(mark) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0);
		});
		expect(crossFirst).toBe(true);

		await page.keyboard.press('Escape');
		expect(await svg.locator('[data-cross]').count()).toBe(0);
		expect(await examples().nth(0).locator('[data-readout]').textContent()).toBe(TEXT.charts.common.readHint);
	});

	it('the first example typed into the fields draws the results chart with A, B and C', async () => {
		await page.getByRole('button', { name: TEXT.views.start, exact: true }).click();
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
		const results = page.locator('[data-block="chart"] [data-chart="simple"]');
		await results.locator('[data-mark]').first().waitFor();
		const inputs = { ...WORKED_EXAMPLE, today, birthMonth };
		const expected = simpleChart(charted(inputs), inputs).markers.map((marker) => marker.letter);
		expect(expected).toEqual(['A', 'B', 'C']);
		expect(await marksIn(results)).toEqual(expected);
		expect(await results.locator('figcaption').count()).toBe(0);

		// The words over and under it: the scenario (in the second person since step 6), A, B, At B and C, today's dollars at 67, and the lawful statement.
		const said = describeChart(charted(inputs), inputs, 'own');
		const block = page.locator('[data-block="chart"]');
		expect(await block.locator('[data-line="scenario"]').textContent()).toBe(said.scenario);
		expect(said.scenario.startsWith('You are 45 in ')).toBe(true);
		expect(await block.locator('[data-block="chart-words"] .tt-line-text').allTextContents()).toEqual(said.lines.map(shownText));
		expect(said.lines.map((line) => line.id)).toEqual(['A', 'B', 'atB', 'C']);
		expect(await block.locator('[data-line="todays-dollars"]').textContent()).toBe(said.todaysDollars);
		// Since step 12 the lawful statement opens the part after the chart (`.tt-more`), right after it.
		expect(await page.locator('[data-column="results"] .tt-more [data-lawful]').textContent()).toBe(LAWFUL_STATEMENT);
	});

	it('no text on the page, in either view, speaks of a target age; the retirement age field is there', async () => {
		const text = await page.evaluate(() => document.body.textContent ?? '');
		expect(/target age/i.test(text)).toBe(false);
		expect(await page.locator('#tt-targetAge-box').count()).toBe(0);
		expect(await page.locator('#tt-retirementAge-box').count()).toBe(1);
		// The super balance field went in step 4 (the owner, 2026-11-21).
		expect(await page.locator('#tt-superBalance-box').count()).toBe(0);
	});

	it('left blank, the retirement age prints as "67 (left blank)", as the assumptions table says', async () => {
		await page.emulateMedia({ media: 'print' });
		const field = page.locator('[data-field="retirementAge"] .tt-field-now');
		expect(await field.isVisible()).toBe(true);
		expect(await field.textContent()).toBe('67 (left blank)');
		expect(await page.locator('[data-block="assumptions"] tr', { hasText: 'Retirement age (optional)' }).locator('td').first().textContent()).toBe('67 (left blank)');
		await page.emulateMedia({ media: 'screen' });
	});

	it('no element of any of the six charts (five examples and the result) carries a style attribute', async () => {
		expect(await page.locator('[data-chart="simple"]').count()).toBe(6);
		expect(await page.locator('[data-chart="simple"][style], [data-chart="simple"] [style]').count()).toBe(0);
	});

	it('nothing was refused, requested or broken', async () => {
		expect(await page.evaluate(() => (window as unknown as { __ttRefused: string[] }).__ttRefused)).toEqual([]);
		expect(requests.filter((url) => url !== fileUrl && !url.startsWith(`${fileUrl}#`))).toEqual([]);
		expect(errors).toEqual([]);
	});
});
