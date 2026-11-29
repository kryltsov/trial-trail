import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { NEEDED_FIELDS } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { CONTROLS, OPEN, CLOSE, offlineSession, refusedOn, styledOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * The controls drawer is closed when the calculator first opens (step 10 of the simple version, the
 * owner, 2026-11-23), and then stays as the visitor left it; a reload starts closed again. Checked in
 * the offline file at 1280 and 1600 wide (where the controls are a drawer):
 * (a) the first arrival, both straight at `#calculator` and by "Start with your own figures": the
 *     drawer hidden, "Your figures" showing, and the card showing the count and the list of what is
 *     still to set; opened, the one line in their place;
 * (b) a return keeps it as left: opened, then to the introduction and back (by the page's buttons, and
 *     by the browser's Back and Forward), it is open; closed, then the same, it is closed;
 * (c) a reload starts closed.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const shown = (page: Page, selector: string) => page.locator(selector).first().isVisible();
const LIST = '[data-set-list]';
const LINE = '[data-line="set-beside"]';
const start = (page: Page) => page.getByRole('button', { name: TEXT.views.start, exact: true });
const back = (page: Page) => page.getByRole('button', { name: TEXT.views.back, exact: true });

async function expectClosed(page: Page) {
	await expect.poll(() => shown(page, CONTROLS)).toBe(false);
	expect(await shown(page, OPEN)).toBe(true);
	expect(await page.locator(OPEN).getAttribute('aria-expanded')).toBe('false');
	expect(await shown(page, LIST)).toBe(true);
	expect(await shown(page, LINE)).toBe(false);
}

async function expectOpen(page: Page) {
	await expect.poll(() => shown(page, CONTROLS)).toBe(true);
	expect(await page.locator(OPEN).count()).toBe(0);
	expect(await shown(page, LINE)).toBe(true);
	expect(await shown(page, LIST)).toBe(false);
}

/** To the introduction by the page's own button, then back in by "Start with your own figures". */
async function outAndIn(page: Page) {
	await back(page).click();
	await start(page).waitFor({ state: 'visible' });
	await start(page).click();
	await back(page).waitFor({ state: 'visible' });
}

/** To the introduction by the browser's Back, then in again by Forward. */
async function backAndForward(page: Page) {
	await page.goBack();
	await start(page).waitFor({ state: 'visible' });
	await page.goForward();
	await back(page).waitFor({ state: 'visible' });
}

for (const width of [1280, 1600]) {
	describe(`At ${width} wide`, () => {
		it('(a) straight at #calculator: closed, with "Your figures", the count and the list of what is still to set', async () => {
			const { context, page } = await session.open({ width, drawer: 'as-arrived' });
			await expectClosed(page);
			const card = (await page.locator('[data-block="to-set"]').innerText()).replace(/\s+/g, ' ');
			expect(card).toContain(TEXT.results.setCount(0, NEEDED_FIELDS.length));
			expect(card).toContain(TEXT.results.stillToSet);
			// Opened, the one line takes the place of the count and the list.
			await page.locator(OPEN).click();
			await expectOpen(page);
			expect((await page.locator(LINE).innerText()).trim()).toBe(TEXT.results.setCountBeside(0, NEEDED_FIELDS.length));
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});

		it('(a) by "Start with your own figures": closed too', async () => {
			const { context, page } = await session.open({ width, view: 'intro' });
			await start(page).click();
			await back(page).waitFor({ state: 'visible' });
			await expectClosed(page);
			await context.close();
		});

		it('(b) left open, it is open again on a return, by the page\'s buttons and by Back and Forward', async () => {
			const { context, page } = await session.open({ width, view: 'intro' });
			await start(page).click();
			await page.locator(OPEN).click();
			await expectOpen(page);
			await outAndIn(page);
			await expectOpen(page);
			await backAndForward(page);
			await expectOpen(page);
			await context.close();
		});

		it('(b) left closed, it is closed again on a return', async () => {
			const { context, page } = await session.open({ width, view: 'intro' });
			await start(page).click();
			await page.locator(OPEN).click();
			await expectOpen(page);
			await page.locator(CLOSE).click();
			await expectClosed(page);
			await outAndIn(page);
			await expectClosed(page);
			await backAndForward(page);
			await expectClosed(page);
			await context.close();
		});

		it('(c) a reload starts closed, whatever it was', async () => {
			const { context, page } = await session.open({ width });
			await expectOpen(page);
			await page.reload();
			await page.locator('.tt[data-open-view="calculator"] h1').waitFor();
			await expectClosed(page);
			await context.close();
		});
	});
}

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
