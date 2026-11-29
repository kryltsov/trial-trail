import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { expectDollars } from '../lib/expect.js';
import { drawn } from '../lib/simple-chart.js';

/**
 * Picture 3's example on the simple chart (step 3): the first example at $18,000 a year, a super
 * return of 3% and a loan rate of 8%, no target age entered. The run gives A in April 2041 (row
 * 174), after B in February 2040 (row 160). The super line stops at B, so it never meets the
 * super trail's loan on the chart, and there is no A (the owner, 2026-11-17). B is index 161, C
 * index 300.
 */
describe('The simple chart, Picture 3: no A when A comes after B', () => {
	const { run, model } = drawn(FOUR_EXAMPLES[2]);

	it('the run has an A, after B', () => {
		expect(run.superCoversLoan?.row).toBe(174);
		expect(run.goal?.row).toBe(160);
	});

	it('the chart draws B and C only', () => {
		expect(model.markers.map((marker) => [marker.letter, marker.index])).toEqual([
			['B', 161],
			['C', 300]
		]);
	});

	it("B sits on the offset trail's loan, $123,437", () => {
		expectDollars(model.markers[0].value, 123_437);
	});
});
