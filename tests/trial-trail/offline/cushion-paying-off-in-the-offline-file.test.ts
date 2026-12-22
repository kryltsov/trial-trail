import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { payChange } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { headStartCushion } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { charted } from '../lib/chart.js';
import { HEADING, paying, PAYING } from '../lib/cushion-paying.js';
import { offlineSession, refusedOn, RESULTS, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * "Paying off the cushion trail's loan" in the offline file, with the first example and $50,000: straight
 * after the super trail's part, drawn as it is, on screen and on paper; the pay part's line and the line
 * under the $1,000 chart; and none of them once the cushion is cleared.
 */
let session: OfflineSession;
let context: BrowserContext;
let page: Page;
const inputs = PAYING.byRepayments;
const PART = `${RESULTS} [data-block="paying-off-cushion"]`;
const plain = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

beforeAll(async () => {
	session = await offlineSession();
	({ context, page } = await session.open({ width: 1280, height: 800 }));
	await typeFirstExample(page, TEXT.extraForm.toYear.link, { cushion: 50_000 });
	await page.locator('[data-mark="D"]').waitFor();
}, 120_000);

afterAll(async () => {
	await context?.close();
	await session?.done();
}, 120_000);

const blocks = () => page.locator(`${RESULTS} .tt-more > [data-block]`).evaluateAll((all) => all.filter((el) => getComputedStyle(el).display !== 'none').map((el) => el.getAttribute('data-block')));

describe("Paying off the cushion trail's loan, in the offline file", () => {
	it("comes straight after the super trail's part, with the screen file's words", async () => {
		expect(await blocks()).toEqual(['paying-off', 'paying-off-cushion', 'pay', 'about']);
		const want = paying(inputs);
		const part = page.locator(PART);
		expect(await part.locator('h3').textContent()).toBe(HEADING);
		expect((await part.locator('p').allTextContents()).map(plain)).toEqual([want.point, want.opening, ...want.after]);
		expect(await part.locator('li').allTextContents()).toEqual(want.payments);
	});

	it('the two parts are set alike: the same type, weight and colour', async () => {
		const look = (block: string) =>
			page.locator(`${RESULTS} [data-block="${block}"]`).evaluate((el) =>
				['h3', 'p', 'li'].map((tag) => {
					const s = getComputedStyle(el.querySelector(tag)!);
					return [s.fontSize, s.fontWeight, s.color, s.lineHeight].join(' ');
				})
			);
		expect(await look('paying-off-cushion')).toEqual(await look('paying-off'));
	});

	it('the pay part has its line, and the $1,000 chart its own', async () => {
		const run = charted(inputs);
		const pay = page.locator(`${RESULTS} [data-block="pay"]`);
		expect((await pay.locator(':scope > p').allTextContents()).map(plain)).toEqual(payChange(run, inputs));
		expect(plain(await pay.locator('[data-line="cushion-row"]').textContent())).toBe(headStartCushion(run));
	});

	it('is on paper, in the same order', async () => {
		await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
		await page.emulateMedia({ media: 'print' });
		expect(await blocks()).toEqual(['paying-off', 'paying-off-cushion', 'pay', 'about']);
		expect(await page.locator(`${PART} li:visible`).count()).toBe(4);
		expect(await page.locator('[data-line="cushion-row"]').isVisible()).toBe(true);
		await page.emulateMedia({ media: 'screen' });
		await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
	});

	it('at $0 all of it is gone', async () => {
		await page.locator('#tt-cushion-box').fill('0');
		await page.locator('#tt-cushion-box').blur();
		await page.locator('[data-mark="D"]').waitFor({ state: 'detached' });
		expect(await blocks()).toEqual(['paying-off', 'pay', 'about']);
		expect(await page.locator('[data-line="cushion-row"]').count()).toBe(0);
		expect(await page.locator(`${RESULTS} [data-block="pay"]`).innerText()).not.toMatch(/cushion/i);
	});

	it('no style attribute, nothing refused, no error, nothing asked for but the file', async () => {
		expect(await styledOn(page)).toEqual([]);
		expect(await refusedOn(page)).toEqual([]);
		expect(session.errors).toEqual([]);
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
	});
});
