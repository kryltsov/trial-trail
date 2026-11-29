import { describe, it, expect } from 'vitest';
import { wholeHeld } from '$lib/trial-trail/mortgage-vs-super/screen/hold.js';

/**
 * A two-column drawer held at the window's top, or moving with the page (step 18b of the simple
 * version, the owner, 2026-11-26).
 *
 * One or two columns are decided by the window alone (step 18c, `twoColumns`), never by the drawer's
 * content, so two columns stay even when a figure, a form or a note makes them taller than the window.
 * `wholeHeld` says whether they are held at the window's top: while the taller half fits below the
 * header, the foot's padding being allowed to go under the window's edge. Taller than that, the drawer
 * moves with the page, so its last lines can be scrolled to.
 */
describe('A two-column drawer held at the window\'s top', () => {
	// The owner's window on the site: 1275 tall, a 64 px header; room for 1211 px of halves.
	it('the owner\'s window at $20,000 of salary sacrifice: 1,194 px of "Your own figures" is held', () => {
		expect(wholeHeld({ window: 1275, header: 64, halves: [1194, 829] })).toBe(true);
	});

	it('held up to exactly the window\'s height below the header; 1 px more moves with the page', () => {
		expect(wholeHeld({ window: 1275, header: 64, halves: [1211, 829] })).toBe(true);
		expect(wholeHeld({ window: 1275, header: 64, halves: [1212, 829] })).toBe(false);
	});

	it('the taller half counts, whichever it is', () => {
		expect(wholeHeld({ window: 1000, header: 0, halves: [800, 1001] })).toBe(false);
	});

	it('nothing measured is held, as before', () => {
		expect(wholeHeld({ window: 1000, header: 0, halves: [] })).toBe(true);
		expect(wholeHeld({ window: 1000, header: 0, halves: [0, 0] })).toBe(true);
	});
});
