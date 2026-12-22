import { describe, it, expect } from 'vitest';
import { wholeHeld } from '$lib/trial-trail/mortgage-vs-super/screen/hold.js';

/**
 * A two-column drawer held at the window's top, or moving with the page (step 18b of the simple
 * version, the owner, 2026-11-26).
 *
 * One or two columns are decided by the window alone (step 18c, `twoColumns`), never by the drawer's
 * content, so two columns stay even when a figure, a form or a note makes them taller than the window.
 * `wholeHeld` says whether they are held at the window's top: by the window too, since the offset
 * cushion's field made the drawer taller, so a form switch never changes it. Held with 85rem (1,360 px)
 * below the header, just over the tallest drawer; with less it moves with the page, so its last lines
 * can be scrolled to. A drawer grown over even that room moves with the page as well.
 */
describe('A two-column drawer held at the window\'s top', () => {
	it('the owner\'s window, 1275 tall: it moves with the page in every form, the short ones too', () => {
		for (const tallest of [1227, 1249, 1316, 1357]) {
			expect(wholeHeld({ window: 1275, header: 0, rem: 16, halves: [tallest, 809] })).toBe(false);
			expect(wholeHeld({ window: 1275, header: 64, rem: 16, halves: [tallest, 809] })).toBe(false);
		}
	});

	it('85rem below the header: held in every form; 1 px less, it moves with the page', () => {
		for (const tallest of [1227, 1249, 1316, 1357]) {
			expect(wholeHeld({ window: 1424, header: 64, rem: 16, halves: [tallest, 809] })).toBe(true);
			expect(wholeHeld({ window: 1423, header: 64, rem: 16, halves: [tallest, 809] })).toBe(false);
		}
	});

	it('the room grows with a reader\'s larger text', () => {
		expect(wholeHeld({ window: 1700, header: 0, rem: 20, halves: [1600, 1000] })).toBe(true);
		expect(wholeHeld({ window: 1699, header: 0, rem: 20, halves: [1600, 1000] })).toBe(false);
	});

	it('a drawer taller than the room below the header moves with the page: held to the pixel, 1 px more is not', () => {
		expect(wholeHeld({ window: 1464, header: 64, rem: 16, halves: [1400, 829] })).toBe(true);
		expect(wholeHeld({ window: 1464, header: 64, rem: 16, halves: [1401, 829] })).toBe(false);
	});

	it('the taller half counts, whichever it is', () => {
		expect(wholeHeld({ window: 1400, header: 0, rem: 16, halves: [800, 1401] })).toBe(false);
	});

	it('nothing measured goes by the window alone', () => {
		expect(wholeHeld({ window: 1400, header: 0, rem: 16, halves: [] })).toBe(true);
		expect(wholeHeld({ window: 1400, header: 0, rem: 16, halves: [0, 0] })).toBe(true);
	});
});
