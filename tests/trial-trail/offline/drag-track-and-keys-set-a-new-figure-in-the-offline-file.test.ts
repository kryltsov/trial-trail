import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';
import { SPARE, SPARE_THUMB, STOPS, dragSacrificeToTheEnd, middleOf, spareField, typeSpareExample } from '../lib/spare-field.js';

/**
 * What still sets a new figure from one typed beyond the slider (step 18 of the simple version, the
 * owner, 2026-11-26): a real drag, a press elsewhere on the track, and a slider key. In the owner's
 * case ($360 typed, the slider $0 to $10), each one puts the figure on the slider, and "The slider
 * stops at $10. ..." goes, as the figure is no longer beyond it.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

async function ownersCase(page: Page): Promise<void> {
	await typeSpareExample(page);
	await dragSacrificeToTheEnd(page);
	const field = await spareField(page);
	expect(field.box).toBe('360');
	expect(field.notes).toContain(STOPS('$10'));
}

async function expectOnTheSlider(page: Page, box: string): Promise<void> {
	const field = await spareField(page);
	expect(field.box).toBe(box);
	expect(field.notes.some((line) => line.startsWith('The slider stops'))).toBe(false);
}

describe('From a figure beyond the slider', () => {
	it('a drag from the thumb, to the slider\'s left end, sets $0', async () => {
		const { context, page } = await session.open({ width: 1280, height: 900 });
		await ownersCase(page);
		const from = await middleOf(page, SPARE_THUMB);
		const track = (await page.locator(`${SPARE} .tt-slider`).boundingBox())!;
		await page.mouse.move(from.x, from.y);
		await page.mouse.down();
		for (let i = 1; i <= 10; i++) await page.mouse.move(from.x + ((track.x - 40 - from.x) * i) / 10, from.y);
		await page.mouse.up();
		await expectOnTheSlider(page, '0');
		await context.close();
	});

	it('a drag of just over 4 pixels from the thumb sets a figure on the slider', async () => {
		const { context, page } = await session.open({ width: 1280, height: 900 });
		await ownersCase(page);
		const from = await middleOf(page, SPARE_THUMB);
		await page.mouse.move(from.x, from.y);
		await page.mouse.down();
		await page.mouse.move(from.x - 2, from.y);
		await page.mouse.move(from.x - 5, from.y);
		await page.mouse.up();
		const field = await spareField(page);
		expect(['0', '10']).toContain(field.box);
		expect(field.notes.some((line) => line.startsWith('The slider stops'))).toBe(false);
		await context.close();
	});

	it('a press on the track\'s left end, off the thumb, sets $0', async () => {
		const { context, page } = await session.open({ width: 1280, height: 900 });
		await ownersCase(page);
		await middleOf(page, SPARE_THUMB);
		const track = (await page.locator(`${SPARE} .tt-slider`).boundingBox())!;
		await page.mouse.click(track.x + 2, track.y + track.height / 2);
		await expectOnTheSlider(page, '0');
		await context.close();
	});

	for (const key of ['Home', 'ArrowLeft']) {
		it(`the ${key} key sets a figure on the slider`, async () => {
			const { context, page } = await session.open({ width: 1280, height: 900 });
			await ownersCase(page);
			await page.locator(SPARE_THUMB).focus();
			await page.keyboard.press(key);
			await expectOnTheSlider(page, '0');
			await context.close();
		});
	}
});
