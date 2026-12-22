import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * A host can replace the third trail's colour as it can the other two: `--tt-cushion-colour` set on the
 * page is the colour of its lines, its diamond, D's dot and their bullets. Paper keeps the tool's own.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe("The third trail's colour, set by the host", () => {
	it('is used everywhere the trail is drawn, and not on paper', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link, { cushion: 50_000 });
		await page.locator('[data-mark="D"]').waitFor();
		await page.evaluate(() => document.documentElement.style.setProperty('--tt-cushion-colour', '#006644'));
		const colours = () =>
			page.locator('[data-block="chart"]').evaluate((block) => {
				const of = (selector: string) => getComputedStyle(block.querySelector(selector)!);
				return [of('[data-series="cushionBuilt"]').stroke, of('[data-series="cushionLoan"]').stroke, of('.tt-diamond').fill, of('[data-mark="D"] .tt-mark-dot').fill, of('li[data-line="D"] .tt-point-bullet').color, of('li[data-line="cushionFull"] .tt-point-bullet').color];
			});
		expect(new Set(await colours())).toEqual(new Set(['rgb(0, 102, 68)']));
		await page.emulateMedia({ media: 'print' });
		expect(new Set(await colours())).toEqual(new Set(['rgb(162, 58, 120)']));
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
