import { describe, it, expect } from 'vitest';
import { resultsBeside, twoColumns, TWO_COLUMN_ROOM_REM } from '$lib/trial-trail/mortgage-vs-super/screen/hold.js';

/**
 * The sums behind the drawer in two columns (step 14 of the simple version, the owner, 2026-11-25),
 * with no browser in them. On a window big enough for it, "Your own figures" and "Assumptions" sit
 * side by side, each as wide as the one-column drawer, beside the results, nothing in the results
 * held:
 * - `resultsBeside`: the results' width beside a drawer twice the one-column width;
 * - `twoColumns` (step 18c, the owner, 2026-11-26, in place of step 14's `drawerWhole`): by the
 *   window alone, never by the drawer's content: the results keep the 46rem column of text, and the
 *   window has 75rem below the header. Step 14 measured the drawer's halves instead, so a note growing
 *   during a drag, or a frequency switch with a large salary sacrifice, put the drawer in one column.
 * The figures are those measured on the website at 2540 x 1275: the header 64; the frame 2,492 wide,
 * the gap 40, the one-column drawer 640, 24 of it over the host's margin; the browser's usual 16 px text.
 */
const at2540 = { header: 64, rem: 16, results: 1196, text: 736 };

describe('The results beside the drawer in two columns', () => {
	it('the frame less the gap and twice the drawer, less its reach over the margin', () => {
		expect(resultsBeside({ frame: 2492, gap: 40, drawer: 640, gutter: 24 })).toBe(1196);
	});

	it('at a 2,080 px window the results keep exactly 46rem; at 2,079 they would not', () => {
		expect(resultsBeside({ frame: 2032, gap: 40, drawer: 640, gutter: 24 })).toBe(736);
		expect(resultsBeside({ frame: 2031, gap: 40, drawer: 640, gutter: 24 })).toBe(735);
	});

	it('at 1920 and 1600 wide they are under 46rem', () => {
		expect(resultsBeside({ frame: 1872, gap: 40, drawer: 614.4, gutter: 24 })).toBeCloseTo(627.2, 1);
		expect(resultsBeside({ frame: 1552, gap: 40, drawer: 512, gutter: 24 })).toBe(512);
	});
});

describe('Whether the drawer is in two columns', () => {
	it('the owner\'s 2540 x 1275: two columns, with 11 px to spare', () => {
		expect(TWO_COLUMN_ROOM_REM).toBe(75);
		expect(twoColumns({ ...at2540, window: 1275 })).toBe(true);
	});

	it('to the pixel: 75rem (1,200 px) and the header (1,264 px), and not one pixel less', () => {
		expect(twoColumns({ ...at2540, window: 1265 })).toBe(true);
		expect(twoColumns({ ...at2540, window: 1264 })).toBe(true);
		expect(twoColumns({ ...at2540, window: 1263 })).toBe(false);
		// Half a pixel of rounding is allowed, no more.
		expect(twoColumns({ ...at2540, window: 1263.5 })).toBe(true);
		expect(twoColumns({ ...at2540, window: 1263.4 })).toBe(false);
	});

	it('the drawer\'s content never decides: nothing about its halves, its foot or its fields is read', () => {
		const source = twoColumns.toString();
		expect(source).not.toMatch(/halves|foot|field|height/i);
	});

	it('with no header (the offline file) the same sums, 64 px lower', () => {
		expect(twoColumns({ ...at2540, header: 0, window: 1200 })).toBe(true);
		expect(twoColumns({ ...at2540, header: 0, window: 1199 })).toBe(false);
	});

	it('a reader with larger text (20 px): 75rem is 1,500 px', () => {
		expect(twoColumns({ ...at2540, rem: 20, window: 1564 })).toBe(true);
		expect(twoColumns({ ...at2540, rem: 20, window: 1563 })).toBe(false);
	});

	it('not when the results beside it would be narrower than the column of text', () => {
		expect(twoColumns({ ...at2540, window: 1440, results: 736 })).toBe(true);
		expect(twoColumns({ ...at2540, window: 1440, results: 735 })).toBe(false);
		expect(twoColumns({ ...at2540, window: 1440, results: 627 })).toBe(false);
	});

	it('not when nothing is measured: no column of text, or no text size', () => {
		expect(twoColumns({ ...at2540, window: 3000, text: Number.NaN })).toBe(false);
		expect(twoColumns({ ...at2540, window: 3000, text: 0 })).toBe(false);
		expect(twoColumns({ ...at2540, window: 3000, rem: Number.NaN })).toBe(false);
		expect(twoColumns({ ...at2540, window: 3000, rem: 0 })).toBe(false);
	});
});
