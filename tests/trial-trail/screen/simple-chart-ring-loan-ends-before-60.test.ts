import { describe, it, expect } from 'vitest';
import { DOT_RADIUS, layoutSimpleChart } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { drawn } from '../lib/simple-chart.js';

/**
 * Overlapping marks are both seen (step 3c, the owner, 2026-11-17, F92 open point 2). Two dots
 * closer than one dot's width (8 pixels, centre to centre) at the chart's own width overlap; the
 * later mark keeps its filled black dot and the earlier is a black ring around it, wider than the dot.
 *
 * The loan ending before 60 (`simple-chart-loan-ends-before-60.test.ts`): A and B are both July 2031,
 * index 58. A sits on the super trail's loan, $3,176, and B on the offset trail's, $2,771, less than
 * a pixel apart up the chart. At 390 wide (the chart on a phone of 390 is about 358 wide; both are
 * checked) B is a filled dot and A a ring around it. C, September 2031, index 60, is two months
 * along, more than a dot's width away (about 10 pixels at 358), so it is a filled dot of its own.
 */
describe('The marks overlap: the loan ending before 60', () => {
	const { model } = drawn({ ...WORKED_EXAMPLE, loanBalance: 100_000, loanYearsLeft: 5, extraPerYear: 1_000 });

	it('A and B are in the same month, July 2031, index 58', () => {
		expect(model.markers.map((marker) => [marker.letter, marker.index, marker.date])).toEqual([
			['A', 58, { year: 2031, month: 7 }],
			['B', 58, { year: 2031, month: 7 }],
			['C', 60, { year: 2031, month: 9 }]
		]);
	});

	describe.each([390, 358])('at %i wide', (width) => {
		const marks = layoutSimpleChart(model, width).letters;
		const [a, b, c] = marks;

		it('B, the later, keeps its filled dot; A, the earlier, is a ring around it', () => {
			expect([b.letter, b.ring, b.r]).toEqual(['B', 0, DOT_RADIUS]);
			expect([a.letter, a.ring]).toEqual(['A', 1]);
			expect([a.dotX, a.dotY]).toEqual([b.dotX, b.dotY]);
		});

		it('the ring shows clearly outside the dot: at least 3 pixels wider', () => {
			expect(a.r - b.r).toBeGreaterThanOrEqual(3);
		});

		it('C, more than a dot\'s width away, is a filled dot of its own', () => {
			expect([c.letter, c.ring, c.r]).toEqual(['C', 0, DOT_RADIUS]);
			expect(Math.hypot(c.dotX - b.dotX, c.dotY - b.dotY)).toBeGreaterThanOrEqual(2 * DOT_RADIUS);
		});

		it('the letters keep their rule: set apart in time order, above the ring', () => {
			expect(marks.map((mark) => mark.letter)).toEqual(['A', 'B', 'C']);
			expect(a.x).toBeLessThan(b.x);
			expect(b.x).toBeLessThan(c.x);
			expect(a.y).toBeLessThan(a.dotY - a.r);
		});
	});
});
