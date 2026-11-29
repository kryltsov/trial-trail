import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { STOPS, dragSacrificeToTheEnd, spareField, typeSpareExample } from '../lib/spare-field.js';

/**
 * "The slider stops at $X. The figure typed is the one used." shows whenever the figure is beyond the
 * slider (step 18 of the simple version, the owner, 2026-11-26).
 *
 * The owner's case: the first example with $360 a month to spare, then the salary sacrifice already
 * in place dragged to $20,000. Before step 18 the line did show here; what took it away was a plain
 * click on the thumb, which made the figure $10 (see the still-click test). This holds the line
 * itself: absent while $360 is on the slider, shown once the slider stops at $10, and gone only when
 * the figure is back on the slider (typed $10), or the slider reaches the figure again.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const stopsLines = (notes: string[]) => notes.filter((line) => line.startsWith('The slider stops'));

describe('The "slider stops" line', () => {
	it('the owner\'s case: shown once the sacrifice is dragged to $20,000, and only while $360 is beyond the slider', async () => {
		const { context, page } = await session.open({ width: 1280, height: 900 });
		await typeSpareExample(page);
		expect(stopsLines((await spareField(page)).notes)).toEqual([]);

		await dragSacrificeToTheEnd(page);
		const beyond = await spareField(page);
		expect(beyond.box).toBe('360');
		expect(stopsLines(beyond.notes)).toEqual([STOPS('$10')]);

		const box = page.locator('#tt-extraPerYear-box');
		await box.fill('10');
		await box.blur();
		expect(stopsLines((await spareField(page)).notes)).toEqual([]);

		await box.fill('360');
		await box.blur();
		expect(stopsLines((await spareField(page)).notes)).toEqual([STOPS('$10')]);

		const sacrifice = page.locator('#tt-existingSacrificePerYear-box');
		await sacrifice.fill('0');
		await sacrifice.blur();
		const back = await spareField(page);
		expect(back.box).toBe('360');
		expect(stopsLines(back.notes)).toEqual([]);
		await context.close();
	});

	it('on a phone, the same', async () => {
		const { context, page } = await session.open({ width: 390, height: 844 });
		await typeSpareExample(page);
		await dragSacrificeToTheEnd(page);
		const beyond = await spareField(page);
		expect(beyond.box).toBe('360');
		expect(stopsLines(beyond.notes)).toEqual([STOPS('$10')]);
		await context.close();
	});
});
