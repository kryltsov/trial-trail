import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, refusedOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * The five examples are long on a phone, so the introduction has a second way into the calculator, just
 * above them: "Go to your own figures". It does what the button at the foot does, and is off paper.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

for (const width of [390, 1280]) {
	it(`at ${width}: it sits above the examples, opens the calculator at its top, and Back returns`, async () => {
		const { context, page } = await session.open({ width, height: 844, view: 'intro' });
		const early = page.getByRole('button', { name: TEXT.views.startEarly, exact: true });
		expect(await early.count()).toBe(1);
		const at = await early.evaluate((el) => {
			const box = el.getBoundingClientRect();
			return { bottom: box.bottom, height: box.height, examples: document.querySelector('[data-block="example-charts"]')!.getBoundingClientRect().top };
		});
		expect(at.bottom).toBeLessThanOrEqual(at.examples);
		expect(at.height).toBeGreaterThanOrEqual(44);
		await early.click();
		await page.locator('.tt[data-open-view="calculator"] h1').waitFor();
		expect(new URL(page.url()).hash).toBe('#calculator');
		await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('H1');
		await page.goBack();
		await page.locator('.tt[data-open-view="intro"] h1').waitFor();
		expect(await early.isVisible()).toBe(true);
		expect(await refusedOn(page)).toEqual([]);
		await context.close();
	});
}

it('it is not printed', async () => {
	const { context, page } = await session.open({ width: 1280, view: 'intro' });
	const early = page.getByRole('button', { name: TEXT.views.startEarly, exact: true });
	expect(await early.isVisible()).toBe(true);
	await page.emulateMedia({ media: 'print' });
	expect(await page.locator('[data-block="start-early"]').isVisible()).toBe(false);
	await context.close();
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
