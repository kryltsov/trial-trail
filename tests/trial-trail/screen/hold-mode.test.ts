import { describe, it, expect } from 'vitest';
import { holdMode, isHeld, unhide } from '$lib/trial-trail/mortgage-vs-super/screen/hold.js';

/**
 * The sums behind the result held beside the open drawer (step 12 of the simple version, the
 * owner's option D, 2026-11-23), with no browser in them:
 * - `holdMode`: what is held is measured, not read from fixed window heights (the owner,
 *   2026-11-24): the chart and all its lines if they and the header fit the window, failing that the
 *   chart alone, failing that nothing. The figures are those measured in the plan: the held part
 *   693 px at 1280 wide (the chart 451), 64 px of site header.
 * - `isHeld`: the held part is pinned (for its shadow) only at the header's foot with the line above
 *   it gone under it.
 * - `unhide`: how far to scroll so a focused element rests below whatever is held over its column
 *   (WCAG 2.4.11, the owner, 2026-11-24).
 */
describe('What is held', () => {
	const at1280 = { header: 64, chart: 451, all: 693 };

	it('all of it when it and the header fit the window, to the pixel', () => {
		expect(holdMode({ ...at1280, window: 800 })).toBe('all');
		expect(holdMode({ ...at1280, window: 757 })).toBe('all');
	});

	it('the chart alone when only that fits', () => {
		expect(holdMode({ ...at1280, window: 756 })).toBe('chart');
		expect(holdMode({ ...at1280, window: 700 })).toBe('chart');
		expect(holdMode({ ...at1280, window: 515 })).toBe('chart');
	});

	it('nothing when not even the chart fits', () => {
		expect(holdMode({ ...at1280, window: 514 })).toBe('none');
	});

	it('with no header (the offline file) the same sums, 64 px lower', () => {
		expect(holdMode({ ...at1280, header: 0, window: 693 })).toBe('all');
		expect(holdMode({ ...at1280, header: 0, window: 692 })).toBe('chart');
		expect(holdMode({ ...at1280, header: 0, window: 450 })).toBe('none');
	});

	it('nothing when there is nothing measured (no result drawn)', () => {
		expect(holdMode({ window: 2000, header: 64, chart: 0, all: 0 })).toBe('none');
	});
});

describe('Whether it is held now', () => {
	it('pinned at the header with the line above gone under it: held', () => {
		expect(isHeld(64, 64, 40)).toBe(true);
		expect(isHeld(64.4, 64, 64)).toBe(true);
	});

	it('in its own place at the page\'s top: not held', () => {
		expect(isHeld(300, 64, 280)).toBe(false);
	});

	it('at the header but with the line above still in view: not held', () => {
		expect(isHeld(64, 64, 70)).toBe(false);
	});

	it('let go, moving up past the header: not held', () => {
		expect(isHeld(-120, 64, -150)).toBe(false);
	});
});

describe('How far to scroll a focused element into the clear', () => {
	it('under the band: up by what is covered and 8 px more', () => {
		expect(unhide({ top: 100, bottom: 144 }, 120, 800)).toBe(-28);
	});

	it('below the window: down by what is cut and 8 px more', () => {
		expect(unhide({ top: 780, bottom: 824 }, 120, 800)).toBe(32);
	});

	it("wholly in the clear, even flush with the band or the window's foot: nothing", () => {
		expect(unhide({ top: 128, bottom: 792 }, 120, 800)).toBe(0);
		expect(unhide({ top: 120, bottom: 800 }, 120, 800)).toBe(0);
	});

	it('taller than the room: its top shows', () => {
		expect(unhide({ top: 400, bottom: 1400 }, 120, 800)).toBe(272);
	});
});
