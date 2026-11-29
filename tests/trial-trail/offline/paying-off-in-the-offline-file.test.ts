import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { payingOffWords } from '$lib/trial-trail/mortgage-vs-super/screen/paying-off.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { offlineSession, refusedOn, RESULTS, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * Step 17 of the simple version (F97 item 3): "Paying off the super trail's loan" in the offline file,
 * with the first example typed in at 1280 x 800, the drawer open. The part comes after the lawful
 * statement and before "What it takes out of your pay", on screen and on paper; its words are the
 * screen file's; it is outside the held part, which still holds all of the chart, its lines and the
 * today's-dollars line in the window (15 px to spare on the site, the offline file has no header);
 * and the page has no style attribute and no `position: fixed` inside the tool.
 */
let session: OfflineSession;
let context: BrowserContext;
let page: Page;

beforeAll(async () => {
	session = await offlineSession();
	({ context, page } = await session.open({ width: 1280, height: 800 }));
	await typeFirstExample(page, TEXT.extraForm.toYear.link);
	await page.evaluate(() => window.scrollTo(0, 0));
}, 120_000);

afterAll(async () => {
	await context?.close();
	await session?.done();
}, 120_000);

const order = (p: Page) =>
	p.evaluate((results) => {
		const more = document.querySelector(`${results} .tt-more`)!;
		return [...more.children].filter((el) => getComputedStyle(el).display !== 'none').map((el) => el.getAttribute('data-block') ?? el.getAttribute('data-line') ?? (el.hasAttribute('data-lawful') ? 'lawful' : el.tagName.toLowerCase()));
	}, RESULTS);

describe("Paying off the super trail's loan, in the offline file", () => {
	it('comes after the lawful statement and before the pay part', async () => {
		expect(await order(page)).toEqual(['two-things', 'lawful', 'paying-off', 'pay', 'about']);
	});

	it('shows the screen file\'s words for the first example', async () => {
		const want = payingOffWords(charted(WORKED_EXAMPLE), WORKED_EXAMPLE)!;
		const part = page.locator(`${RESULTS} [data-block="paying-off"]`);
		expect(await part.locator('h3').textContent()).toBe(want.heading);
		expect(await part.locator('p').allTextContents()).toEqual([want.opening, ...want.after]);
		expect(await part.locator('li').allTextContents()).toEqual(want.payments);
		expect(want.payments).toHaveLength(5);
	});

	it('is outside the held part, which still holds all of it in the window', async () => {
		expect(await page.locator(`${RESULTS} [data-held] [data-block="paying-off"]`).count()).toBe(0);
		// As `results-held-beside-the-drawer`: with the lowest field brought into view, the held part
		// sits at the window's top, all of it, and ends inside the window.
		await page.locator('[data-field="retirementAge"]').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
		await page.waitForTimeout(100);
		expect(await page.locator('.tt-frame').evaluate((el) => el.classList.contains('tt-hold-all'))).toBe(true);
		const held = await page.locator(`${RESULTS} [data-held]`).evaluate((el) => {
			const box = el.getBoundingClientRect();
			return { top: box.top, bottom: box.bottom };
		});
		expect(held.top).toBeCloseTo(0, 0);
		expect(held.bottom).toBeLessThanOrEqual(800 + 0.5);
		await page.evaluate(() => window.scrollTo(0, 0));
	});

	it('is on paper, in the same order', async () => {
		await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
		await page.emulateMedia({ media: 'print' });
		expect(await order(page)).toEqual(['two-things', 'lawful', 'paying-off', 'pay', 'about']);
		expect(await page.locator(`${RESULTS} [data-block="paying-off"] li`).count()).toBe(5);
		await page.emulateMedia({ media: 'screen' });
		await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
	});

	it("in the walk, each example's part opens with its heading, just under its box", async () => {
		const { context: walkContext, page: intro } = await session.open({ width: 1280, height: 800, view: 'intro' });
		await intro.getByRole('button', { name: TEXT.walk.button, exact: true }).click();
		const walk = intro.locator('.tt-drawer.tt-explainer');
		await walk.waitFor();
		for (let n = 1; n <= 4; n++) {
			await walk.getByRole('tab', { name: TEXT.walk.tab(n), exact: true }).click();
			expect(await walk.locator('[data-note="payingOff"] + h3').textContent(), `example ${n}`).toBe(TEXT.results.payingOff.heading);
			expect(await walk.locator('[data-block="paying-off"] li').count(), `example ${n}`).toBeGreaterThan(0);
		}
		await walkContext.close();
	});

	it('no style attribute, no position: fixed inside the tool, nothing refused', async () => {
		expect(await styledOn(page)).toEqual([]);
		const fixed = await page.evaluate(() => [...document.querySelectorAll('.tt *')].filter((el) => getComputedStyle(el).position === 'fixed').map((el) => el.className));
		expect(fixed).toEqual([]);
		expect(await refusedOn(page)).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
