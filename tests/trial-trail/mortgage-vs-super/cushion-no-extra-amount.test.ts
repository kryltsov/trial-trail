import { describe, it, expect } from 'vitest';
import { inputs, run } from '../lib/inputs.js';
import { cushionOf, expectWorked, workOut } from '../lib/cushion.js';

/**
 * No extra amount, with a cushion entered: nothing fills it, both pots stay empty, and the loan is paid
 * off by its own repayments, as in the other two trails. A cushion of a cent is no different.
 */
describe('A cushion with no extra amount', () => {
	it.each([50_000, 0.01])('a cushion of $%d never fills and has no goal month', (cushion) => {
		const { chart } = run({ extraPerYear: 0, cushion });
		const trail = cushionOf(chart);
		expect(trail.cushionFull).toBeNull();
		expect(trail.goal).toBeNull();
		expect(trail.superPaysLoan).toEqual({ kind: 'noGoal' });
		trail.months.forEach((month, row) => {
			expect(month.offset.ofTheDay).toBe(0);
			expect(month.tested.ofTheDay).toBe(0);
			expect(month.loan).toEqual(chart.months[row].superTrail.loan);
		});
		expectWorked(trail, workOut(inputs({ extraPerYear: 0 }), 80_000, cushion));
	});
});
