import { describe, it, expect } from 'vitest';
import { PAPER_WIDTH } from '$lib/trial-trail/mortgage-vs-super/screen/paper.js';

/**
 * A chart drawn 736 pixels wide is wider than an A4 page (the plan, F52, item 3). While the
 * browser prints, every chart is drawn `PAPER_WIDTH` pixels wide, whatever the screen's width
 * was, so a sheet looks the same printed from a phone or from a desktop.
 *
 * A browser lays paper out at 96 pixels to the inch. An A4 sheet is 210 mm wide: 793 pixels. With
 * half an inch of margin on each side, the widest a browser's usual margins go, 697 pixels are
 * left. US Letter, 8.5 inches, leaves 720.
 *
 * (The old time charts' own cases went with them in step 4 of the simple version; the simple chart's
 * are in `simple-chart-fits-paper.test.ts`.)
 */
const PIXELS_PER_INCH = 96;
const A4_WIDTH = Math.floor((210 / 25.4) * PIXELS_PER_INCH);
const LETTER_WIDTH = 8.5 * PIXELS_PER_INCH;
const HALF_INCH_EACH_SIDE = PIXELS_PER_INCH;

describe('A chart drawn for paper fits the sheet', () => {
	it('the paper width fits inside an A4 sheet and a US Letter sheet, less half an inch each side', () => {
		expect(A4_WIDTH).toBe(793);
		expect(PAPER_WIDTH).toBeLessThanOrEqual(A4_WIDTH - HALF_INCH_EACH_SIDE);
		expect(PAPER_WIDTH).toBeLessThanOrEqual(LETTER_WIDTH - HALF_INCH_EACH_SIDE);
		// And it is not so narrow that the chart is drawn in its phone layout.
		expect(PAPER_WIDTH).toBeGreaterThanOrEqual(560);
	});

});
