import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { offlineSession, type OfflineSession } from '../lib/offline-page.js';

/**
 * "Month and year of birth" has the same note row as the other fields (step 11 of the simple
 * version; the owner asked for it on seeing step 8b, F100), in the offline file. In the drawer on a
 * wide screen its note runs the drawer's width and "About this figure" follows the note's last word,
 * as the loan rate's does; until step 11 the two sat side by side in two columns. On a phone the row
 * is as it was, the same as the loan rate's there too.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** How a field's note row is laid out: the row, the note and "About this figure", and the row's width. */
const rowOf = (page: Page, field: string) =>
	page.locator(`[data-field="${field}"] .tt-field-under`).evaluate((row) => {
		const about = row.querySelector('.tt-about')!;
		return {
			row: getComputedStyle(row).display,
			note: getComputedStyle(row.querySelector('.tt-hint')!).display,
			about: getComputedStyle(about).display,
			width: Math.round(row.getBoundingClientRect().width),
			// Whether "About this figure" follows the note's last word: on that line, a space after it, or
			// at the start of the next line. In two columns it would start beside the note's first line.
			follows: (() => {
				const lines = [...row.querySelector('.tt-hint')!.getClientRects()];
				const last = lines[lines.length - 1];
				const box = about.getBoundingClientRect();
				const middle = (box.top + box.bottom) / 2;
				const sameLine = middle > last.top && middle < last.bottom && box.left - last.right >= 0 && box.left - last.right < 8;
				const nextLine = box.top >= last.bottom - 1 && Math.abs(box.left - row.getBoundingClientRect().left) < 1;
				return sameLine || nextLine;
			})()
		};
	});

describe('The month and year note row', () => {
	it('in the drawer at 1600: the same as the loan rate\'s, the note across the drawer and "About this figure" after it', async () => {
		const { context, page } = await session.open({ width: 1600 });
		const birth = await rowOf(page, 'birthMonth');
		expect(birth).toEqual(await rowOf(page, 'loanRate'));
		expect(birth).toMatchObject({ row: 'block', note: 'inline', about: 'inline-block', follows: true });
		await context.close();
	});

	it('on a phone, 390 wide: as it was, the same as the loan rate\'s', async () => {
		const { context, page } = await session.open({ width: 390, height: 844 });
		const birth = await rowOf(page, 'birthMonth');
		expect(birth.row).toBe('flex');
		expect({ ...birth, follows: null }).toEqual({ ...(await rowOf(page, 'loanRate')), follows: null });
		await context.close();
	});
});
