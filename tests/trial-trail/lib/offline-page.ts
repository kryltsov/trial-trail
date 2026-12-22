import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { offlineFile, type OfflineFile } from './offline-file.js';

/**
 * The offline file open in Chromium, for the tests of the calculator's wide-screen layout (step 8b of
 * the simple version). As in the other offline tests: the file built afresh, opened from disk with
 * the network cut, the clock fixed to the first example's month (October 2026), and every request,
 * every refusal by the security policy and every error kept, so a test can say there were none.
 */

export interface OfflineSession {
	file: OfflineFile;
	browser: Browser;
	/** Every request any page made. Only the file itself is allowed. */
	requests: string[];
	/** Every error any page threw. */
	errors: string[];
	fileUrl: string;
	/**
	 * A new page at `#calculator` (or the introduction), at this size. Since step 10 of the simple
	 * version the controls drawer is closed when the calculator first opens; `drawer: 'open'` (the
	 * default) opens it by "Your figures" on a wide window, as a visitor would, and waits until it has
	 * slid in, so a test of the open drawer starts where it did before step 10. `'as-arrived'` leaves
	 * the page as it arrived.
	 */
	open: (options: {
		width: number;
		height?: number;
		view?: 'calculator' | 'intro';
		reducedMotion?: 'reduce' | 'no-preference';
		colorScheme?: 'light' | 'dark';
		drawer?: 'open' | 'as-arrived';
	}) => Promise<{ context: BrowserContext; page: Page }>;
	done: () => Promise<void>;
}

const INIT = `
	window.__ttRefused = [];
	document.addEventListener('securitypolicyviolation', (event) => {
		window.__ttRefused.push(event.violatedDirective + ' ' + event.blockedURI);
	}, true);
`;

export async function offlineSession(): Promise<OfflineSession> {
	const file = offlineFile();
	let browser: Browser;
	try {
		browser = await chromium.launch();
	} catch (error) {
		file.done();
		throw new Error(`No Chromium to open the offline file in. Install it with: npx playwright install chromium\n${error}`);
	}
	const requests: string[] = [];
	const errors: string[] = [];
	const fileUrl = pathToFileURL(file.path).href;
	return {
		file,
		browser,
		requests,
		errors,
		fileUrl,
		async open({ width, height = 900, view = 'calculator', reducedMotion = 'no-preference', colorScheme = 'light', drawer = 'open' }) {
			const context = await browser.newContext({ offline: true, serviceWorkers: 'block', viewport: { width, height }, reducedMotion, colorScheme });
			context.on('request', (request) => requests.push(request.url()));
			await context.addInitScript(INIT);
			const page = await context.newPage();
			page.on('pageerror', (error) => errors.push(error.message));
			await page.clock.setFixedTime(new Date(2026, 9, 15, 12, 0, 0));
			await page.goto(view === 'calculator' ? `${fileUrl}#calculator` : fileUrl);
			await page.locator(`.tt[data-open-view="${view}"] h1`).waitFor();
			if (view === 'calculator' && drawer === 'open') await openDrawer(page);
			return { context, page };
		},
		async done() {
			await browser.close();
			file.done();
		}
	};
}

/** `WORKED_EXAMPLE`, field by field, as a visitor types it. Rates in percent. The retirement age is left blank. */
const FIRST_EXAMPLE = {
	takeHome: 6452.33,
	existingSacrificePerYear: 0,
	loanBalance: 500000,
	loanYearsLeft: 25,
	extraPerYear: 10000,
	loanRate: 5.4,
	superReturn: 7.5,
	wageGrowth: 3.7,
	priceGrowth: 2.5
};

/**
 * Opens the controls drawer by "Your figures" if it is closed on a wide window (step 10 of the simple
 * version: closed when the calculator first opens), and waits until it has slid in. On a narrow
 * window, or with the drawer open, it does nothing: the fields already show.
 */
export async function openDrawer(page: Page): Promise<void> {
	const button = page.locator(OPEN);
	// On a busy computer the page may not have drawn yet: wait until either the button or the fields
	// show, then press the button if it is the one that does.
	await page.locator(`${OPEN}:visible, #tt-yours-heading:visible`).first().waitFor();
	if (await button.isVisible()) await button.click();
	await page.locator('#tt-yours-heading').waitFor();
	await page.waitForFunction(() => (document.querySelector('[data-column="controls"]')?.getAnimations().length ?? 0) === 0);
}

/**
 * Types the first example in, born October 1981, paid monthly, the extra amount as a year's figure, and waits for its chart. Opens the drawer first if it is closed.
 * `changes` (step 11) types other figures in place of some of the example's, as a visitor would.
 * `cushion`, which the example leaves blank, is typed last.
 */
export async function typeFirstExample(page: Page, toYear: string, changes: Partial<Record<keyof typeof FIRST_EXAMPLE | 'cushion', number>> = {}): Promise<void> {
	await openDrawer(page);
	await page.locator('#tt-birthMonth-month').selectOption('10');
	await page.locator('#tt-birthMonth-year').selectOption('1981');
	await page.locator('#tt-frequency-monthly').check();
	await page.getByRole('button', { name: toYear, exact: true }).click();
	for (const [id, value] of Object.entries({ ...FIRST_EXAMPLE, ...changes })) {
		const box = page.locator(`#tt-${id}-box`);
		await box.fill(String(value));
		await box.blur();
	}
	await page.locator('[data-block="chart"] [data-mark]').first().waitFor();
}

export type Box = { top: number; bottom: number; left: number; right: number; width: number; height: number };

export const boxOf = (page: Page, selector: string): Promise<Box> =>
	page
		.locator(selector)
		.first()
		.evaluate((el) => {
			const r = el.getBoundingClientRect();
			return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
		});

/** What the policy refused on a page. */
export const refusedOn = (page: Page): Promise<string[]> => page.evaluate(() => (window as unknown as { __ttRefused: string[] }).__ttRefused);

/** The page wrapper and everything in it carrying a style attribute, other than the sliders' own (set by bits-ui, allowed and looked past as in the other offline tests). */
export const styledOn = (page: Page): Promise<string[]> =>
	page.evaluate(() =>
		[...document.querySelectorAll('html, body, main, main [style]')]
			.filter((el) => el.hasAttribute('style') && !el.closest('.tt-slider'))
			.map((el) => `${el.tagName.toLowerCase()}.${el.className}`)
	);

export const CONTROLS = '[data-column="controls"]';
export const RESULTS = '[data-column="results"]';
export const CHART = '[data-block="chart"] [data-chart="simple"] svg[viewBox]';
export const CLOSE = '[data-block="drawer-close"]';
export const OPEN = '[data-block="drawer-open"]';
/** 46rem at the browser's 16 px. */
export const TEXT_WIDTH = 736;
/** The results' widest, 68.75rem. */
export const RESULTS_WIDTH = 1100;
/** The drawer's width for a window: clamp(420px, 32vw, 640px) since step 11 (was clamp(420px, 26vw, 520px)). */
export const drawerWidth = (window: number): number => Math.min(640, Math.max(420, window * 0.32));
/**
 * Where the lines of text start in the results column on a wide screen (step 11 of the simple
 * version): the left of a 46rem column centred in it, or the column's own left if it is narrower.
 */
export const textLeft = (results: { left: number; width: number }): number => results.left + Math.max(0, (results.width - TEXT_WIDTH) / 2);
