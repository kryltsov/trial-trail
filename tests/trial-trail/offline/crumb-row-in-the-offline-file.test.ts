import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, offlineSession, refusedOn, styledOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * The row of ways back above the heading in the offline file (step 10 of the simple version, the
 * owner, 2026-11-23). The offline file is no host's page, so it hands the tool no link of its own:
 * the introduction has no row at all, and the calculator's row holds only "Back to the introduction",
 * with no slash. It is the first thing the keyboard reaches, it fits a phone's width, and it is not
 * printed. No style attribute, and the policy refuses nothing.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const ROW = '[data-block="crumbs"]';

describe('The row of ways back in the offline file', () => {
	it('the introduction has no row', async () => {
		const { context, page } = await session.open({ width: 1280, view: 'intro' });
		expect(await page.locator(ROW).isVisible()).toBe(false);
		expect(await page.locator(`${ROW} a`).count()).toBe(0);
		await context.close();
	});

	for (const width of [390, 1280]) {
		it(`at ${width} wide, the calculator's row holds only "Back to the introduction", above the heading, first for the keyboard`, async () => {
			const { context, page } = await session.open({ width, drawer: 'as-arrived' });
			const row = page.locator(ROW);
			expect(await row.isVisible()).toBe(true);
			expect((await row.innerText()).trim()).toBe(TEXT.views.back);
			expect(await row.locator('a').count()).toBe(0);
			expect(await row.locator('.tt-crumb-slash').count()).toBe(0);
			expect((await boxOf(page, ROW)).bottom).toBeLessThanOrEqual((await boxOf(page, '.tt h1')).top + 0.5);
			expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
			// The first stop for the keyboard.
			await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
			await page.keyboard.press('Tab');
			expect(await page.evaluate(() => document.activeElement?.getAttribute('data-block'))).toBe('back');
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	}

	it('it is not printed', async () => {
		const { context, page } = await session.open({ width: 1280 });
		await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
		await page.emulateMedia({ media: 'print' });
		expect(await page.locator(ROW).isVisible()).toBe(false);
		expect(await page.locator('.tt').innerText()).not.toContain(TEXT.views.back);
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
