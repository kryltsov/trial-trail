import { describe, it, expect } from 'vitest';
import { loanEndsOnItsOwn, minimumRepayment } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { monthlyLoanRate, paymentsToClear } from '$lib/trial-trail/mortgage-vs-super/loan.js';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { PAID_OFF_RUN, ran } from '../lib/screen.js';

const SECOND_EXAMPLE = FOUR_EXAMPLES[1];

/**
 * The month the loan would end on its own, with the minimum repayment alone (step 5m, the owner's
 * sketch of 2026-11-11). Since step 4 of the simple version the run ends there: it is the chart's C.
 *
 * Worked out by hand: the minimum repayment is the one that clears the loan in the months left,
 * `round(years x 12)`, so the loan ends in the month of that many-th payment, counted from the
 * start month as the first.
 *   The first example: 25 years from October 2026, 300 payments, October 2026 to September 2051.
 *   The second example: 12 years from October 2026, 144 payments, to September 2038.
 */
describe('The loan ends on its own, with the minimum repayment alone', () => {
	it('the first example ends in September 2051, after 300 payments', () => {
		expect(loanEndsOnItsOwn(WORKED_EXAMPLE)).toEqual({ year: 2051, month: 9 });
		const repayment = minimumRepayment(500_000, 25, WORKED_EXAMPLE.loanRate);
		expect(paymentsToClear(500_000, repayment, monthlyLoanRate(WORKED_EXAMPLE.loanRate))).toBe(300);
	});

	it('the second example ends in September 2038, after 144 payments', () => {
		expect(loanEndsOnItsOwn(SECOND_EXAMPLE)).toEqual({ year: 2038, month: 9 });
	});

	it("is the month the run marks as C, and the run's last month", () => {
		const { chart } = ran(PAID_OFF_RUN);
		expect(chart.loanEnds?.date).toEqual({ year: 2027, month: 9 });
		expect(loanEndsOnItsOwn(PAID_OFF_RUN)).toEqual(chart.loanEnds?.date);
		expect(chart.months[chart.months.length - 1].date).toEqual({ year: 2027, month: 9 });
	});

	it('a loan with 12 and a half years left takes 150 payments', () => {
		const ends = loanEndsOnItsOwn({ ...SECOND_EXAMPLE, loanYearsLeft: 12.5 });
		// October 2026 plus 149 months: March 2039.
		expect(ends).toEqual({ year: 2039, month: 3 });
	});

	it('a loan at no interest is paid off in its months left', () => {
		expect(loanEndsOnItsOwn({ ...SECOND_EXAMPLE, loanRate: 0 })).toEqual({ year: 2038, month: 9 });
	});

	it('a repayment too small to clear the loan is not counted forever', () => {
		expect(paymentsToClear(100_000, 100, monthlyLoanRate(0.06))).toBeNull();
	});
});
