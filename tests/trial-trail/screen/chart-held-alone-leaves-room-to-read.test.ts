import { describe, it, expect } from 'vitest';
import { holdMode, READING_ROWS } from '$lib/trial-trail/mortgage-vs-super/screen/hold.js';

/**
 * A chart held alone beside the open drawer has its lines pass under it, so they are read in what the
 * window leaves below it. The chart is held only while that is three rows of them or more; with less,
 * nothing is held and the lines follow the chart up the page.
 */
describe('A chart held alone', () => {
	const sizes = { header: 64, chart: 451, all: 900, reading: READING_ROWS * 24 };

	it('is held while three rows fit below it, to the pixel', () => {
		expect(READING_ROWS).toBe(3);
		expect(holdMode({ ...sizes, window: 587 })).toBe('chart');
		expect(holdMode({ ...sizes, window: 586 })).toBe('none');
	});

	it('the room to read changes nothing where the chart and all its lines fit', () => {
		expect(holdMode({ ...sizes, window: 964 })).toBe('all');
		expect(holdMode({ ...sizes, window: 963 })).toBe('chart');
	});
});
