import { describe, it, expect } from 'vitest';
import { paying, PAYING, TODAYS, withPays } from '../lib/cushion-paying.js';

/**
 * No payment, and the offset covers what is owed only in a later month: there is no super left to pay with.
 * No run found reaches it, so the figures are made up.
 */
describe('No payment from super, and the offset covers the loan later', () => {
	const run = (left: number, date = { year: 2048, month: 11 }, row = 265) =>
		withPays(PAYING.startAfter65, (pays) => ({ ...pays, atUnrestricted: null, paidOff: { date, row, by: 'repayments', fromOffset: { ofTheDay: left, today: left / 2 } } }));

	it('says there is no super left, then how the loan ends', () => {
		const part = paying(PAYING.startAfter65, run(4_000));
		expect(part.opening).toBe(
			"In July 2048, the month after point \u25CF D, there is no super from the extra amount left to pay with, so no payment from super is worked out. The loan's normal repayments bring what is owed down to what the offset holds in November 2048, at 67 and 2 months. The loan could then be paid off with $2,000 from the cushion."
		);
		expect(part.payments).toEqual([]);
		expect(part.after).toEqual([TODAYS]);
	});

	it('with nothing left for the cushion to pay, later or in the start month: no amount, so no line on dollars', () => {
		const late = paying(PAYING.startAfter65, run(0));
		expect(late.opening).toMatch(/worked out\. The loan's normal repayments pay off the rest in November 2048, at 67 and 2 months\.$/);
		expect(late.after).toEqual([]);
		const now = paying(PAYING.startAfter65, run(0, { year: 2048, month: 7 }, 261));
		expect(now.opening).toBe(
			"In July 2048, the month after point \u25CF D, the money in the offset covers what the cushion trail still owes, so no payment from super is worked out. The loan's normal repayments pay off the rest in July 2048, at 66 and 10 months."
		);
		expect(now.after).toEqual([]);
	});
});
