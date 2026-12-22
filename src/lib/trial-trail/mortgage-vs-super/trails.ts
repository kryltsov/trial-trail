import type { Rules } from '../rules/types.js';
import { addMonths, financialYearOf, isJuly, type YearMonth } from '../shared/calendar.js';
import type { RunInputs } from './check-inputs.js';
import { loanMonth, minimumRepayment, monthlyLoanRate, NOTHING_OWING } from './loan.js';
import { yearFigures, type YearFigures } from './yearly.js';

/**
 * The run, month by month, for both trails. Everything here is at full precision: rounding
 * happens once, when the result is put together.
 *
 * The order inside a month is fixed (the engine's plan, item 1):
 *   1. In a July: the salary rises and the year's amounts are worked out again.
 *   2. Loan: interest on what is owed less the offset, then the repayment.
 *   3. Super: the month's return on the balance.
 *   4. The month's new money lands: the deposit in the offset, the contributions in super.
 * New money lands last in both trails, so neither gets a month's head start.
 *
 * The goal month is the first month in which, after those sums, the offset is at least what the
 * offset trail still owes. A loan that has been paid out, with nothing owing, counts. That month's
 * new money lands in full. From the next month the extra amount is added in neither trail: no
 * deposit, and no super contribution from it. Everything else carries on to the run's end, the
 * month the loan is paid off by its normal repayments alone (`chart.ts`).
 */

const MONTHS_IN_YEAR = 12;

/**
 * What each month of the run puts where. Set by the year the month falls in and, for the two
 * amounts that come from the extra amount, by whether the goal month has passed.
 */
export interface MonthPlan {
	date: YearMonth;
	/** Into the offset, in the offset trail. Also what the tested amount takes out of pay, in both. Nil after the goal month. */
	deposit: number;
	/** Into super from the tested amount, in the super trail. Nil after the goal month. */
	extraContribution: number;
}

export interface RunPlan {
	/** The months the run is laid out for. */
	months: number;
	years: YearFigures[];
	monthly: MonthPlan[];
}

/**
 * Lay the run out: each financial year's figures, and each month's amounts. The salary rises by
 * the wage-growth figure on each 1 July after the start. A first year that starts part-way
 * through uses the whole year's figures, a twelfth a month.
 *
 * The run is laid out with the extra amount added in every month. The month it stops after is
 * known only once the loans have been run: `runLoans` hands back the plan as it was carried out.
 *
 * The run is `months` long: the chart run gives its own length (`chart.ts`).
 */
export function planRun(inputs: RunInputs, rules: Rules, months: number): RunPlan {
	const years: YearFigures[] = [];
	const monthly: MonthPlan[] = [];
	let growth = 1;
	let year: YearFigures | undefined;
	for (let m = 0; m < months; m++) {
		const date = addMonths(inputs.today, m);
		if (year === undefined || isJuly(date)) {
			if (year !== undefined) growth *= 1 + inputs.wageGrowth;
			year = yearFigures(financialYearOf(date), growth, inputs, rules);
			years.push(year);
		}
		year.months++;
		year.extraMonths++;
		monthly.push({
			date,
			deposit: year.offsetDeposit / MONTHS_IN_YEAR,
			extraContribution: year.superContribution / MONTHS_IN_YEAR
		});
	}
	return { months, years, monthly };
}

/**
 * The plan with the extra amount added in the first `extraMonths` months of the run and in none
 * after, in both trails. A plan that adds it in every month is handed back as it is.
 */
export function stopExtraAfter(plan: RunPlan, extraMonths: number): RunPlan {
	if (extraMonths >= plan.months) return plan;
	const monthly = plan.monthly.map((month, m) => (m < extraMonths ? month : { ...month, deposit: 0, extraContribution: 0 }));
	let monthsBefore = 0;
	const years = plan.years.map((year) => {
		const withExtra = Math.max(0, Math.min(year.months, extraMonths - monthsBefore));
		monthsBefore += year.months;
		return { ...year, extraMonths: withExtra };
	});
	return { ...plan, years, monthly };
}

/** Both loans after one month of the run. The super trail's loan has no offset. */
export interface LoansMonth {
	superTrail: { loan: number; interest: number; payment: number };
	/**
	 * `setAside`: once the offset trail's loan is gone, the repayment the other trail is still
	 * making, kept out of pay all the same, so both trails cost the visitor the same every month.
	 */
	offsetTrail: { loan: number; interest: number; payment: number; setAside: number; offset: number };
}

export interface LoansRun {
	repayment: number;
	monthly: LoansMonth[];
	/** The plan as it was carried out: with no extra amount after the goal month. */
	plan: RunPlan;
	/**
	 * The goal month: the first month in which, after its sums, the offset is at least what the
	 * offset trail still owes. Null when the run ends first.
	 */
	goalAt: YearMonth | null;
	/** The goal month, when something was still owing in it: the offset caught the loan. */
	offsetCoversLoanAt: YearMonth | null;
	/**
	 * How many months the extra amount is added in: up to and including the goal month, or the
	 * whole run when the goal month is not reached.
	 */
	extraMonths: number;
}

/**
 * Both loans across the run. The repayment is the same in both trails and does not change.
 *
 * The offset trail's deposit lands after the month's interest and repayment. Once that trail's
 * loan is gone, the dollars the other trail is still repaying are set aside, so both trails cost the
 * visitor the same every month.
 *
 * `laidOut` adds the extra amount in every month. The goal month is found here, because it
 * depends on the loan rate and the deposits and on nothing else, and no deposit is made after it.
 */
export function runLoans(laidOut: RunPlan, loanBalance: number, loanYearsLeft: number, loanRate: number): LoansRun {
	const repayment = minimumRepayment(loanBalance, loanYearsLeft, loanRate);
	const rate = monthlyLoanRate(loanRate);
	const monthly: LoansMonth[] = [];
	let goalAt: YearMonth | null = null;
	let offsetCoversLoanAt: YearMonth | null = null;
	let extraMonths = laidOut.months;
	let withoutOffset = loanBalance;
	let withOffset = loanBalance;
	let offset = 0;
	for (const [m, month] of laidOut.monthly.entries()) {
		const plain = loanMonth(withoutOffset, 0, repayment, rate);
		withoutOffset = plain.balance;

		const offsetting = loanMonth(withOffset, offset, repayment, rate);
		withOffset = offsetting.balance;
		const setAside = Math.max(0, plain.payment - offsetting.payment);
		// The goal month's own deposit lands in full. None is made after it.
		if (goalAt === null) {
			offset += month.deposit;
			if (offset >= withOffset) {
				goalAt = month.date;
				extraMonths = m + 1;
				if (withOffset > NOTHING_OWING) offsetCoversLoanAt = month.date;
			}
		}

		monthly.push({
			superTrail: { loan: withoutOffset, interest: plain.interest, payment: plain.payment },
			offsetTrail: { loan: withOffset, interest: offsetting.interest, payment: offsetting.payment, setAside, offset }
		});
	}
	return { repayment, monthly, plan: stopExtraAfter(laidOut, extraMonths), goalAt, offsetCoversLoanAt, extraMonths };
}

/** A fund's yearly return as a monthly growth rate: twelve months of it compound to the year. */
export function monthlySuperRate(superReturn: number): number {
	return Math.pow(1 + superReturn, 1 / MONTHS_IN_YEAR) - 1;
}

export interface SuperMonth {
	/** Super from the tested amount: in the super trail, and in the third trail once its cushion is full. */
	extra: number;
}

/**
 * The super built from the tested amount across the run. Each month it earns the month's return,
 * then the month's contribution from the tested amount lands. Since step 4 of the simple version
 * the rest of the balance is not followed: no figure on the page reads it, and the super balance
 * field went with it (the owner, 2026-11-21).
 */
export function runSuper(plan: Pick<RunPlan, 'monthly'>, superReturn: number): SuperMonth[] {
	const growth = 1 + monthlySuperRate(superReturn);
	const monthly: SuperMonth[] = [];
	let extra = 0;
	for (const month of plan.monthly) {
		extra = extra * growth + month.extraContribution;
		monthly.push({ extra });
	}
	return monthly;
}

/**
 * The super milestone: the first month in which, after its sums, the super built from the tested
 * amount is at least what the super trail still owes, while something is still owed. A marker
 * only: it changes no sum. Null when the run, or the loan, ends first.
 */
export function extraSuperCoversLoanAt(plan: RunPlan, loans: LoansRun, supers: SuperMonth[]): YearMonth | null {
	for (let m = 0; m < plan.months; m++) {
		const owed = loans.monthly[m].superTrail.loan;
		if (owed > NOTHING_OWING && supers[m].extra >= owed) return plan.monthly[m].date;
	}
	return null;
}

/** The years the first `months` months of the run reach into, in order. */
export function yearsWithin(plan: RunPlan, months: number): YearFigures[] {
	const within: YearFigures[] = [];
	let before = 0;
	for (const year of plan.years) {
		if (before >= months) break;
		within.push(year);
		before += year.months;
	}
	return within;
}

/** The first financial year among `years` a test holds in, or undefined. */
export function firstYear(years: YearFigures[], test: (year: YearFigures) => boolean): number | undefined {
	return years.find(test)?.financialYear;
}

/** Whether the rules file was checked for the year the run starts in. */
export function startsAfterRulesYear(inputs: RunInputs, rules: Rules): boolean {
	return financialYearOf(inputs.today) > rules.financialYear;
}
