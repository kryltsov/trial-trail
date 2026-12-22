import { describe, it, expect } from 'vitest';
import { otherWay, paying, PAYING, withPays } from '../lib/cushion-paying.js';

/**
 * "If you retire or leave a job then instead" names a payment. When the offset holds as much as is owed, to
 * the dollar, that payment would be $0 or less, so the sentence is left out (made-up figures).
 */
describe('No other way when its payment would be nothing', () => {
	const run = (owed: number) =>
		withPays(PAYING.byRepayments, (pays) => ({ ...pays, atStart: { ...pays.atStart, offset: { ofTheDay: 50_000, today: 28_043 }, owed: { ofTheDay: 50_000 + owed, today: 28_043 + owed } } }));
	const said = (owed: number) => paying(PAYING.byRepayments, run(owed)).after.filter((text) => text.startsWith('If you retire'));

	it('left out at $0 and under it', () => {
		expect(said(0)).toEqual([]);
		expect(said(0.4)).toEqual([]);
		expect(said(-3)).toEqual([]);
	});

	it('there from $1', () => {
		expect(said(1)).toEqual([otherWay('$1', 'September 2042', '$28,043')]);
	});

	it('and left out when the two do not cover what is owed', () => {
		expect(said(400_000)).toEqual([]);
	});
});
