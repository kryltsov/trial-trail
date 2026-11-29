import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { pressSpareThumb, spareField, typeSpareExample } from '../lib/spare-field.js';

/**
 * A plain click on the thumb, with a figure on the slider and with none (step 18 of the simple
 * version, the owner, 2026-11-26).
 *
 * - A figure inside the slider's range ($205, between two of its $10 steps' worth of pixels) is not
 *   moved by a still click, not even for the moment the button is down (before step 18 bits-ui moved
 *   it to the step under the pointer and the field put it back on release).
 * - A field not yet set, its hollow thumb parked at the left end: a still click on it sets the
 *   left-most figure, $0 (the "settle" rule, kept as it was).
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

describe('A plain click on the thumb', () => {
	it('a figure on the slider, $205: a still click and a 3 pixel wobble leave it at $205 throughout', async () => {
		const { context, page } = await session.open({ width: 1280, height: 900 });
		await typeSpareExample(page, { extraPerYear: 205 });
		expect((await spareField(page)).box).toBe('205');
		expect(await pressSpareThumb(page)).toBe('205');
		expect((await spareField(page)).box).toBe('205');
		expect(await pressSpareThumb(page, { wobble: 3 })).toBe('205');
		const after = await spareField(page);
		expect(after.box).toBe('205');
		expect(after.now).toBe('$205');
		await context.close();
	});

	it('a field not yet set: a still click on its parked thumb sets $0', async () => {
		const { context, page } = await session.open({ width: 1280, height: 900 });
		await typeSpareExample(page, { extraPerYear: null });
		const unset = await spareField(page);
		expect(unset.box).toBe('');
		expect(await page.locator('[data-field="extraPerYear"]').getAttribute('data-set')).toBe('false');
		await pressSpareThumb(page);
		const after = await spareField(page);
		expect(after.box).toBe('0');
		expect(after.now).toBe('$0');
		expect(await page.locator('[data-field="extraPerYear"]').getAttribute('data-set')).toBe('true');
		await context.close();
	});
});
