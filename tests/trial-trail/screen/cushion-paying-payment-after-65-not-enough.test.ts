import { describe, it, expect } from 'vitest';
import { CHART_NOTE, paying, PAYING, TODAYS, withPays } from '../lib/cushion-paying.js';

/**
 * A start after 65 where the one payment is all the super there is and does not reach the cushion. No run
 * found reaches it, so the payment and the month the repayments finish it are made up.
 */
describe('One payment after 65 that is not enough', () => {
	const later = { date: { year: 2048, month: 11 }, row: 265 };
	const run = (left: number, date = { year: 2048, month: 7 }, row = 261) =>
		withPays(PAYING.startAfter65, (pays) => ({
			...pays,
			atUnrestricted: { date, row, amount: { ofTheDay: 80_000, today: 36_000 } },
			paidOff: { ...later, by: 'repayments', fromOffset: { ofTheDay: left, today: left / 2 } }
		}));

	it('the payment, then the repayments, then the cushion', () => {
		const part = paying(PAYING.startAfter65, run(4_000));
		expect(part.opening).toBe(
			"From 65, super can be taken in any amount, whether you work or not. The calculator assumes one payment in July 2048, the month after point \u25CF D, of $36,000, all the super from the extra amount there is then. The loan's normal repayments then bring what is owed down to what the offset holds in November 2048, at 67 and 2 months. The loan could then be paid off with $2,000 from the cushion."
		);
		expect(part.payments).toEqual([]);
		expect(part.after).toEqual([CHART_NOTE, TODAYS]);
	});

	it('with nothing left for the cushion to pay', () => {
		expect(paying(PAYING.startAfter65, run(0)).opening).toMatch(/there is then\. The loan's normal repayments then pay off the rest in November 2048, at 67 and 2 months\.$/);
	});

	it('a payment later than the start does not take the name of the start month', () => {
		expect(paying(PAYING.startAfter65, run(4_000, { year: 2048, month: 9 }, 263)).opening).toContain('The calculator assumes one payment in September 2048 of $36,000, all the super');
	});
});
