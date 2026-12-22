import { describe, it, expect } from 'vitest';
import { goalMonthYearsEarly, inputs, run } from '../lib/inputs.js';
import { cushionOf, expectWorked, workOut } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * The cushion fills in B's own month, the last month the extra amount is added. The run of
 * `goal-month-years-before-target`: a $1,161.67 deposit a month, B in month 38, August 2029, where
 * $43,744.76 is owed. The offset holds $42,981.67 after month 37, so a cushion of $43,500 is short by
 * $518.33 in month 38. The other $643.33 is 55.38% of the deposit: 55.38% of $1,452.08 is $804.17 into super.
 *
 * It counts as filled. Nothing is added after it: super only grows, 804.17 x 1.0060449 = $809.03.
 * Month 38 is also the goal month: 43,500.00 + 804.17 is at least 43,744.76. In month 39 the interest is
 * (43,744.76 - 43,500.00) x 0.005 = $1.22, so 43,744.76 + 1.22 - 585.51 = $43,160.47 is owed, which the
 * cushion alone covers, years before 60.
 */
describe("The cushion fills in B's month", () => {
	const over = goalMonthYearsEarly({ cushion: 43_500 });
	const { chart } = run(over);
	const trail = cushionOf(chart);

	it('it fills in August 2029, B, and that is the goal month too', () => {
		const august = { date: { year: 2029, month: 8 }, row: 37 };
		expect(chart.goal).toEqual({ ...august, offsetCoversLoan: true });
		expect(trail.cushionFull).toEqual(august);
		expect(trail.goal).toEqual(august);
	});

	it('the split, and nothing added after', () => {
		expectCents(trail.months[36].offset.ofTheDay, 42_981.67);
		expect(trail.months[37].offset.ofTheDay).toBe(43_500);
		expectCents(trail.months[37].tested.ofTheDay, 804.17);
		expectCents(trail.months[38].tested.ofTheDay, 809.03);
		expectCents(trail.months[38].loan.ofTheDay, 43_160.47);
	});

	it('the cushion alone covers the loan the month after', () => {
		expect(trail.superPaysLoan).toEqual({ kind: 'offsetFirst', at: { date: { year: 2029, month: 9 }, row: 38 } });
	});

	it('every month agrees with the separate arithmetic', () => {
		expectWorked(trail, workOut(inputs(over), 100_000, 43_500));
	});
});
