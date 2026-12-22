import { describe, it, expect } from 'vitest';
import { goalMonthYearsEarly, inputs, run, type Over } from '../lib/inputs.js';
import { cushionOf, expectWorked, workOut } from '../lib/cushion.js';

/**
 * All three trails cost the visitor the same in every month up to and including B. The runs are
 * those of `equal-cost-up-to-b`, each with a cushion that fills on the way, or does not.
 *
 * What the third trail costs is also built up again from where its money went: the repayment on its own
 * loan, the repayment it no longer has to make, what landed in the offset, and the take-home pay behind
 * what landed in super. Super gets 85% of the before-tax dollars, so those dollars are the new super
 * divided by 0.85, and what they would have left after tax is the same share the offset keeps.
 */
const RUNS: [name: string, over: Over, salary: number, cushion: number, fills: boolean][] = [
	['the base run', {}, 80_000, 25_000, true],
	['a short loan, split in its third month', { age: 59, salaryBeforeTax: 100_000, extraPerYear: 20_500, loanBalance: 5_000, loanYearsLeft: 1, loanRate: 0.06 }, 100_000, 3_000, true],
	['a salary crosses a tax threshold', { age: 57, salaryBeforeTax: 133_000, extraPerYear: 4_000, wageGrowth: 0.037 }, 133_000, 4_000, true],
	['the cap cuts the tested amount', { age: 55, salaryBeforeTax: 150_000, extraPerYear: 14_500, wageGrowth: 0.037 }, 150_000, 40_000, true],
	['the loan ends years early', { age: 50, loanBalance: 60_000, loanYearsLeft: 4, extraPerYear: 12_000, wageGrowth: 0.037 }, 80_000, 10_000, true],
	['B falls years before 60', goalMonthYearsEarly(), 100_000, 20_000, true],
	['a cushion that never fills', goalMonthYearsEarly(), 100_000, 90_000, false],
	["the loan is paid off before the offset reaches it", { loanBalance: 100_000, loanYearsLeft: 1 }, 80_000, 1_000, true]
];

/** Each rounded figure can be half a cent out, and one of these sums has several. */
const A_FEW_CENTS = 0.045;

describe('All three trails cost the same in every month up to B', () => {
	describe.each(RUNS)('%s', (_name, over, salary, cushion, fills) => {
		const { chart } = run({ ...over, cushion });
		const trail = cushionOf(chart);
		const worked = workOut(inputs(over), salary, cushion);
		const upToB = chart.months.slice(0, chart.goal!.row + 1);

		it(fills ? 'the cushion fills by B' : 'the cushion does not fill', () => {
			expect(trail.cushionFull !== null).toBe(fills);
			expect(worked.b).toBe(chart.goal!.row);
		});

		it('the same dollars out of pay in all three', () => {
			upToB.forEach((month, row) => {
				expect(trail.months[row].outOfPay, `row ${row}`).toBe(month.offsetTrail.outOfPay);
				expect(trail.months[row].outOfPay, `row ${row}`).toBe(month.superTrail.outOfPay);
			});
		});

		it('which is what went on the loan, into the offset and into super', () => {
			const g = (1 + inputs(over).superReturn) ** (1 / 12);
			upToB.forEach((month, row) => {
				const now = trail.months[row];
				const start = inputs(over).loanBalance;
				const last = row === 0 ? null : trail.months[row - 1];
				const before = {
					loan: last?.loan.ofTheDay ?? start,
					plain: row === 0 ? start : chart.months[row - 1].superTrail.loan.ofTheDay,
					offset: last?.offset.ofTheDay ?? 0,
					tested: last?.tested.ofTheDay ?? 0
				};
				const repaid = before.loan + now.interest - now.loan.ofTheDay;
				const repaidWithNoOffset = before.plain + month.superTrail.interest - month.superTrail.loan.ofTheDay;
				const intoOffset = now.offset.ofTheDay - before.offset;
				const beforeTax = (now.tested.ofTheDay - before.tested * g) / 0.85;
				const forSuper = beforeTax * worked.months[row].kept;
				const total = repaid + Math.max(0, repaidWithNoOffset - repaid) + intoOffset + forSuper;
				expect(Math.abs(now.outOfPay - total), `row ${row}: ${now.outOfPay} against ${total}`).toBeLessThan(A_FEW_CENTS);
			});
		});

		it('every month agrees with the separate arithmetic', () => {
			expectWorked(trail, worked);
		});
	});
});
