import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { boxOf, CONTROLS, offlineSession, RESULTS, TEXT_WIDTH, type OfflineSession } from '../lib/offline-page.js';

/**
 * The drawer wider on a wide window (step 11 of the simple version, the owner, 2026-11-23):
 * `clamp(420px, 32vw, 640px)`, was `clamp(420px, 26vw, 520px)`. The narrow end is the same, 420 px up
 * to a window of 1,312. Measured in the offline file (no scrollbar, margins of 24 px): 420 at 1,280,
 * 512 at 1,600, 640 at 2,400; the results stay at least 46rem wide at each.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('The drawer on a wide window', () => {
	it.each([
		[1280, 420],
		[1600, 512],
		[2400, 640]
	])('at %i wide it is %i px, and the results at least 46rem', async (width, drawer) => {
		const { context, page } = await session.open({ width });
		expect(Math.round((await boxOf(page, CONTROLS)).width)).toBe(drawer);
		expect((await boxOf(page, RESULTS)).width).toBeGreaterThanOrEqual(TEXT_WIDTH);
		await context.close();
	});
});
