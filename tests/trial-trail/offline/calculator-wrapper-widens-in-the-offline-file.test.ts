import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { boxOf, offlineSession, refusedOn, styledOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * The offline file's page wrapper widens for the calculator (step 8b of the simple version, the
 * owner, 2026-11-22), as the website's page leaves its 1,200 px column: at 2400 wide the calculator
 * runs the window's full width, while the introduction keeps the page's 75rem and its reading width
 * (46rem). Done by the stylesheet (`main:has(...)`), with no style attribute and nothing refused.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('The offline wrapper widens for the calculator', () => {
	it('the introduction: the page at most 75rem (1,200 px), centred; its words at most 46rem', async () => {
		const { context, page } = await session.open({ width: 2400, view: 'intro' });
		const main = await boxOf(page, 'main');
		expect(main.width).toBe(1200);
		expect(main.left).toBe(600);
		expect((await boxOf(page, '.tt-intro')).width).toBeLessThanOrEqual(736);
		expect(await styledOn(page)).toEqual([]);
		expect(await refusedOn(page)).toEqual([]);
		await context.close();
	});

	it('the calculator: the page the window\'s full width', async () => {
		const { context, page } = await session.open({ width: 2400 });
		const main = await boxOf(page, 'main');
		expect(main.left).toBe(0);
		expect(main.width).toBe(2400);
		expect(await styledOn(page)).toEqual([]);
		expect(await refusedOn(page)).toEqual([]);
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
