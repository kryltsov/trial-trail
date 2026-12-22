import { RULES_2026_27 } from '../rules/2026-27.js';
import type { Rules } from '../rules/types.js';
import { addMonths, financialYearOf, monthsBetween } from '../shared/calendar.js';
import { toCents } from '../shared/money.js';
import { buildChart } from './chart.js';
import { checkInputs } from './check-inputs.js';
import { minimumRepayment, monthlyLoanRate, paymentsToClear } from './loan.js';
import type { AsEntered, ChartOutcome, MortgageVsSuperInputs, YearMonth } from './types.js';
import { capRoom } from './yearly.js';

/**
 * Mortgage vs Super: one extra before-tax amount a year followed down two trails, into the
 * mortgage offset or into super by salary sacrifice, month by month. With a cushion entered, it is
 * followed down a third: into the offset until it holds the cushion, then into super.
 *
 * The engine returns numbers and codes. It makes no sentence a visitor reads, applies no value
 * the visitor has not set (the one exception is the law's: with no retirement age entered, today's
 * dollars switch at ASIC's 67), imports nothing from outside `src/lib/trial-trail/`, touches no
 * network and never reads the clock. The same inputs always give the same result.
 *
 * The sums, in the order they are done (`runChart`):
 *   1. Check the figures (`check-inputs.ts`). Anything missing or out of range stops the run.
 *   2. Work back the salary from take-home pay (`../tax/salary-from-take-home.ts`).
 *   3. Work out the minimum loan repayment (`loan.ts`), and the month the loan ends on its own (C).
 *   4. For each financial year: the salary, the cap, the room, the amount tested, the offset
 *      deposit and the super contribution (`yearly.ts`).
 *   5. For each month to C: both loans, super, and the month's new money (`trails.ts`). From the
 *      month after the goal month (B), the first in which the offset is at least what the offset
 *      trail owes, the extra amount is added in neither trail.
 *   6. With a cushion entered, the third trail (`cushion-trail.ts`), from the same plan, so its extra
 *      amount stops after B too: where each month's extra amount goes, its loan, its super, the month
 *      the cushion fills and its goal month.
 *   7. Each month's figures in today's dollars, the months of A, B and C, and the flags
 *      (`chart.ts`).
 *   8. How super could pay off what the super trail owes, and what the third trail owes beyond its
 *      offset (`super-pays-loan.ts`).
 */

export { minimumRepayment } from './loan.js';
export { ageInMonths, birthdayMonth, startAgeMonths } from './ages.js';
export { salaryFromTakeHome } from '../tax/salary-from-take-home.js';
export { payCost, sacrificeFromPay } from '../tax/pay-cost.js';
export type * from './types.js';

/**
 * The room under the cap in the financial year the run starts in, before any run: what the page
 * shows under the extra amount once the salary and the salary sacrifice already in place are
 * known. It is the run's own first-year sum (`capRoom`), so the two cannot differ.
 *
 * A first year that starts part way through is a whole year here, as in the run: the year's cap
 * less a whole year of the employer's contribution and of the salary sacrifice already in place.
 *
 * Null when the month is before the rules start, or when the run starts after the rules' year and
 * no wage-growth figure is given: the cap for a later year grows with it.
 */
export function firstYearRoom(
	entered: { today: YearMonth; salary: number; existingSacrificePerYear: number; wageGrowth: number | null },
	rules: Rules = RULES_2026_27
): { financialYear: number; cap: number; room: number } | null {
	if (monthsBetween(rules.startsOn, entered.today) < 0) return null;
	const financialYear = financialYearOf(entered.today);
	if (financialYear > rules.financialYear && entered.wageGrowth === null) return null;
	const { cap, room } = capRoom(financialYear, entered.salary, entered.existingSacrificePerYear, entered.wageGrowth ?? 0, rules);
	// To the cent, as the run hands back its years.
	return { financialYear, cap, room: toCents(room) };
}

/**
 * The month the loan would end on its own: with the minimum repayment alone, no offset and no extra
 * amount, as the super trail's loan runs (step 5m). It is the month of the last payment, the same
 * month the chart's C marks. Null when the loan is not cleared within a hundred years.
 */
export function loanEndsOnItsOwn(loan: Pick<MortgageVsSuperInputs, 'today' | 'loanBalance' | 'loanYearsLeft' | 'loanRate'>): YearMonth | null {
	const repayment = minimumRepayment(loan.loanBalance, loan.loanYearsLeft, loan.loanRate);
	const payments = paymentsToClear(loan.loanBalance, repayment, monthlyLoanRate(loan.loanRate));
	return payments === null ? null : addMonths(loan.today, payments - 1);
}

/**
 * The run: both trails from today to the loan's own end (C), with today's dollars switched at the
 * instrument's "assumed retirement age" (`chart.ts`).
 */
export function runChart(entered: AsEntered<MortgageVsSuperInputs>, rules: Rules = RULES_2026_27): ChartOutcome {
	const checked = checkInputs(entered, rules);
	if (!checked.ok) return checked;
	return { ok: true, ...buildChart(checked.inputs, loanEndsOnItsOwn(checked.inputs), rules) };
}
