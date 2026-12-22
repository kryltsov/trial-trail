import { describe, it, expect } from 'vitest';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';

/**
 * Point D can come before both A and B, with all three on the chart: the first example with a $300,000
 * loan, 20 years left, $5,000 a year, a loan rate of 4%, a super return of 2% and a $5,000 cushion. D
 * is in October 2041, A a month after it and B in March 2042.
 */
describe('Point D before points A and B', () => {
	const inputs = exampleWith(1, { loanBalance: 300_000, loanYearsLeft: 20, extraPerYear: 5_000, loanRate: 0.04, superReturn: 0.02, cushion: 5_000 });
	const run = charted(inputs);
	const trail = cushionOf(run);

	it('the chart has D, A, B and C, in that order', () => {
		expect(onScreen(inputs).model.markers.map((marker) => marker.letter)).toEqual(['D', 'A', 'B', 'C']);
	});

	it('the months: D one month before A, and A before B', () => {
		expect(trail.goal?.date).toEqual({ year: 2041, month: 10 });
		expect(run.superCoversLoan?.date).toEqual({ year: 2041, month: 11 });
		expect(run.goal?.date).toEqual({ year: 2042, month: 3 });
		expect(run.superCoversLoan!.row - trail.goal!.row).toBe(1);
	});

	it('the cushion trail and B, by the separate arithmetic', () => {
		const worked = workOut(inputs, EXAMPLE_SALARY, 5_000);
		expectWorked(trail, worked);
		expect(run.goal!.row).toBe(worked.b);
	});

	it('A, by a sum of its own: the plain loan against all the extra amount in super', () => {
		const rate = 0.04 / 12;
		const repayment = (300_000 * rate) / (1 - (1 + rate) ** -240);
		const growth = 1.02 ** (1 / 12);
		let [loan, built, julys, row] = [300_000, 0, 0, -1];
		do {
			row++;
			// October 2026 is row 0, so July is row 9 and each twelfth row after it.
			if (row % 12 === 9) julys++;
			loan = loan * (1 + rate) - repayment;
			built = built * growth + ((5_000 * 1.037 ** julys) / 12) * 0.85;
		} while (built < loan);
		expect(row).toBe(run.superCoversLoan!.row);
		expect(run.months[row].superTrail.tested.ofTheDay).toBeCloseTo(built, 2);
		expect(run.months[row].superTrail.loan.ofTheDay).toBeCloseTo(loan, 2);
	});
});
