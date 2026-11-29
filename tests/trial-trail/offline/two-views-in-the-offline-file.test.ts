import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { describeChart, shownText } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { LAWFUL_STATEMENT, TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { offlineFile, type OfflineFile } from '../lib/offline-file.js';

/**
 * The calculator's two views in the offline file (step 5n, the owner, 2026-11-12). The file opens
 * on the introduction. "Start with your own figures" opens the calculator, at the address ending
 * `#calculator`; "Back to the introduction" and the browser's Back both reopen the introduction,
 * and Forward the calculator, with every field and result as it was. The focus moves to the
 * heading at the top of the view that opens. An address ending `#calculator` opens straight onto
 * the calculator. "Before you start" and the lawful statement show in both views: on the
 * introduction above the way in, and since step 8 of the simple version on the calculator after the
 * results, a copy on screen only (the one on paper is the introduction's). A drawer left
 * open when Back is pressed closes. Nothing is stored. A printed page is the same from either view.
 *
 * Since step 10 (the owner, 2026-11-23) the controls drawer is closed when the calculator first
 * opens, and then stays as the visitor left it: opened here once, it is open again each time the
 * calculator comes back; a page opened straight at `#calculator` arrives closed and stays closed.
 *
 * The file is built afresh, opened from disk in Chromium with the network cut, and watched for any
 * request, any refusal by its security policy and any error.
 */

let file: OfflineFile;
let browser: Browser;
let context: BrowserContext;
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
	context = await browser.newContext({ offline: true, serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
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

const startButton = (on = page) => on.getByRole('button', { name: TEXT.views.start, exact: true });
const backButton = (on = page) => on.getByRole('button', { name: TEXT.views.back, exact: true });
const fields = (on = page) => on.locator('#tt-yours-heading');
const yourFigures = (on = page) => on.getByRole('button', { name: TEXT.drawer.open, exact: true });
const opening = (on = page) => on.locator('.tt-lead').first();
const focusIsOnHeading = (on = page) => on.evaluate(() => document.activeElement?.tagName === 'H1');

/** What the visitor has entered: every box, list and choice, in page order. */
const entered = () =>
	page.evaluate(() =>
		[...document.querySelectorAll<HTMLInputElement | HTMLSelectElement>('.tt input, .tt select')].map((el) =>
			el instanceof HTMLInputElement && el.type === 'radio' ? `${el.id}:${el.checked}` : `${el.id}:${el.value}`
		)
	);
/** Since step 4: the words under the results chart, A, B and C, in place of the headline. */
// Since step 13 a list: each line's text beside its bullet, its own point's dot in the bullet.
const headlineText = async () => (await page.locator('[data-block="chart"] [data-block="chart-words"] .tt-line-text').allTextContents()).join('');

async function expectIntroduction(on = page) {
	// The view changes once the browser reports the new address, a moment after the press.
	await startButton(on).waitFor({ state: 'visible' });
	expect(await opening(on).isVisible()).toBe(true);
	expect(await startButton(on).isVisible()).toBe(true);
	expect(await fields(on).isVisible()).toBe(false);
	expect(await backButton(on).isVisible()).toBe(false);
}

/** The calculator is open; `drawer` says whether its controls drawer is open (the window is 1280 wide, so it is a drawer). */
async function expectCalculator(on = page, drawer: 'open' | 'closed' = 'open') {
	await backButton(on).waitFor({ state: 'visible' });
	expect(await fields(on).isVisible()).toBe(drawer === 'open');
	expect(await yourFigures(on).isVisible()).toBe(drawer === 'closed');
	expect(await backButton(on).isVisible()).toBe(true);
	expect(await opening(on).isVisible()).toBe(false);
	expect(await startButton(on).isVisible()).toBe(false);
}

async function expectBeforeYouStart() {
	const before = page.locator('[data-block="before"]');
	expect(await before.isVisible()).toBe(true);
	expect(await before.locator('h2').textContent()).toBe(TEXT.page.before.heading);
	expect((await before.locator('[data-lawful]').textContent())?.trim()).toBe(LAWFUL_STATEMENT);
	expect(await before.locator('[data-lawful]').isVisible()).toBe(true);
}

describe('The two views in the offline file', () => {
	let shownHeadline: string | undefined;
	let shownFields: string[] = [];

	it('opens on the introduction, with the four examples drawn (step 4)', async () => {
		await expectIntroduction();
		expect(page.url()).toBe(fileUrl);
		expect(await page.locator('[data-block="example-charts"] h2').textContent()).toBe(TEXT.charts.simple.describe.heading);
		await expect.poll(() => page.locator('[data-block="example-charts"] [data-chart="simple"] svg[viewBox]').count()).toBe(4);
	});

	it('"Before you start" and the lawful statement show in the introduction', async () => {
		await expectBeforeYouStart();
	});

	it('"Start with your own figures" opens the calculator at #calculator, with the focus on the heading at the top', async () => {
		await startButton().click();
		expect(page.url()).toBe(`${fileUrl}#calculator`);
		// The first arrival: the drawer closed (step 10).
		await expectCalculator(page, 'closed');
		await expect.poll(() => focusIsOnHeading()).toBe(true);
		const top = await page.locator('h1').evaluate((el) => el.getBoundingClientRect().top);
		expect(top).toBeGreaterThanOrEqual(0);
		expect(top).toBeLessThan(100);
		// Opened by "Your figures", as a visitor would; from here on it is left open.
		await yourFigures().click();
		await fields().waitFor();
	});

	it('"Before you start" and the lawful statement show in the calculator too, after the results (step 8)', async () => {
		expect(await page.locator('[data-block="before"]').isVisible()).toBe(false);
		const copy = page.locator('[data-block="before-calculator"]');
		expect(await copy.isVisible()).toBe(true);
		expect(await copy.locator('h2').textContent()).toBe(TEXT.page.before.heading);
		expect((await copy.locator('.tt-lawful').textContent())?.trim()).toBe(LAWFUL_STATEMENT);
		const before = await copy.boundingBox();
		const yours = await fields().boundingBox();
		const results = await page.locator('#tt-results-heading').boundingBox();
		expect(before && yours && results && before.y > yours.y && before.y > results.y).toBe(true);
	});

	it("the figures set give the engine's headline", async () => {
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
		const inputs = { ...WORKED_EXAMPLE, today, birthMonth };
		const outcome = runChart(inputs);
		expect(outcome.ok).toBe(true);
		if (!outcome.ok) return;
		await page.locator('[data-block="chart"] [data-block="chart-words"]').waitFor();
		shownHeadline = await headlineText();
		expect(shownHeadline).toBe(describeChart(outcome.chart, inputs, 'own').lines.map(shownText).join(''));
		shownFields = await entered();
	});

	it('"Back to the introduction" reopens the introduction, with the focus on the heading; Forward brings the calculator back as it was', async () => {
		await backButton().click();
		await expect.poll(() => page.url()).toBe(fileUrl);
		await expectIntroduction();
		await expect.poll(() => focusIsOnHeading()).toBe(true);

		await page.goForward();
		await expect.poll(() => page.url()).toBe(`${fileUrl}#calculator`);
		await expectCalculator();
		await expect.poll(() => focusIsOnHeading()).toBe(true);
		expect(await entered()).toEqual(shownFields);
		expect(await headlineText()).toBe(shownHeadline);
	});

	it("the browser's Back reopens the introduction, and Forward the calculator, with every field and the headline kept", async () => {
		await page.goBack();
		await expect.poll(() => page.url()).toBe(fileUrl);
		await expectIntroduction();
		await expect.poll(() => focusIsOnHeading()).toBe(true);

		await page.goForward();
		await expect.poll(() => page.url()).toBe(`${fileUrl}#calculator`);
		await expectCalculator();
		expect(await entered()).toEqual(shownFields);
		expect(await headlineText()).toBe(shownHeadline);
	});

	it('a drawer left open when Back is pressed closes', async () => {
		await page.getByRole('button', { name: TEXT.common.aboutFor(TEXT.fields.loanRate.label), exact: true }).click();
		const drawer = page.locator('[data-drawer="loanRate"]');
		await drawer.waitFor();
		await page.goBack();
		await drawer.waitFor({ state: 'detached' });
		await expectIntroduction();
		await page.goForward();
		await expectCalculator();
	});

	it('a printed page is the same from either view: the record of the run, with "Before you start", and not the four examples', async () => {
		// As a browser prints: it says so first, then lays the page out for paper.
		const printed = async () => {
			await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
			await page.emulateMedia({ media: 'print' });
			const text = await page.locator('.tt').innerText();
			await page.emulateMedia({ media: 'screen' });
			await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
			return text;
		};
		const fromCalculator = await printed();
		await backButton().click();
		await expectIntroduction();
		const fromIntroduction = await printed();
		expect(fromIntroduction).toBe(fromCalculator);
		expect(fromCalculator).toContain(TEXT.page.before.heading);
		expect(fromCalculator).toContain(LAWFUL_STATEMENT);
		expect(fromCalculator).toContain(TEXT.page.opening[0]);
		expect(fromCalculator).toContain(TEXT.common.yours.heading);
		expect(fromCalculator).not.toContain(TEXT.charts.simple.describe.heading);
		expect(fromCalculator).not.toContain(TEXT.charts.simple.describe.intro({ ...FACTS })[0]);
		expect(fromCalculator).not.toContain(TEXT.views.start);
		expect(fromCalculator).not.toContain(TEXT.views.back);
	});

	it('nothing is stored: no browser storage and no cookie', async () => {
		const kept = await page.evaluate(() => {
			const count = (get: () => Storage) => {
				try {
					return get().length;
				} catch {
					return 0;
				}
			};
			return { local: count(() => localStorage), session: count(() => sessionStorage), cookie: document.cookie };
		});
		expect(kept).toEqual({ local: 0, session: 0, cookie: '' });
	});

	it('an address ending #calculator opens straight onto the calculator, and moves no focus', async () => {
		const straight = await context.newPage();
		straight.on('pageerror', (error) => errors.push(error.message));
		await straight.goto(`${fileUrl}#calculator`);
		await straight.locator('.tt[data-open-view="calculator"] h1').waitFor();
		// A first arrival, so the drawer is closed (step 10).
		await expectCalculator(straight, 'closed');
		expect(await straight.evaluate(() => document.activeElement === document.body)).toBe(true);
		// Its way back has no page of its own to go back to, so it opens the introduction where it is.
		await backButton(straight).click();
		await expectIntroduction(straight);
		await expect.poll(() => focusIsOnHeading(straight)).toBe(true);
		await straight.goBack();
		// Left closed, so still closed on the return.
		await expectCalculator(straight, 'closed');
		await straight.close();
	});

	it('asked for nothing but the file, the policy refused nothing, and nothing went wrong', async () => {
		expect(requests.filter((url) => !url.startsWith(fileUrl))).toEqual([]);
		expect(await page.evaluate(() => (window as unknown as { __ttRefused: string[] }).__ttRefused)).toEqual([]);
		expect(errors).toEqual([]);
	});
});
