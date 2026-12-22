import type { YearMonth } from '../shared/calendar.js';
import { loanMonth, monthlyLoanRate, NOTHING_OWING } from './loan.js';
import { runSuper, type LoansRun, type MonthPlan } from './trails.js';

/**
 * The third trail: the extra amount goes into the offset, as in the offset trail, until the offset holds
 * the cushion the visitor chose, and then into super, as in the super trail. The cushion stays in the
 * offset and keeps cutting the interest.
 *
 * It is worked out from the plan the other two trails carried out, which adds no extra amount after B.
 * So all three trails take the same dollars out of pay every month, and the third trail's extra amount
 * stops at B, not at its own goal month. Everything here is at full precision, in dollars of the day.
 *
 * The order inside a month is the run's own (`trails.ts`): the loan's interest and repayment, the
 * month's return on super, then the new money.
 */

/** What the extra amount puts where in the third trail, each month. */
interface CushionPlan {
	/** `deposit` goes into this trail's offset and `extraContribution` into its super. `offset`: what the offset then holds. */
	monthly: (MonthPlan & { offset: number })[];
	/** The month the offset first holds the cushion. Null when it never does by B. */
	filledAt: YearMonth | null;
}

/**
 * Split each month's extra amount between the offset and super.
 *
 * The month the cushion fills is itself split, so the offset holds exactly the cushion. The deposit is
 * what the extra amount leaves after tax, and only a share of it is needed: that share of the month's
 * extra amount is taken as pay, and the rest is sacrificed, so the same rest of the month's contribution
 * lands in super. The month costs what it costs in the other trails.
 *
 * A cushion met to within rounding is full: the deposits added up can come to a hair under it.
 */
function splitAtCushion(planned: MonthPlan[], cushion: number): CushionPlan {
	let offset = 0;
	let filledAt: YearMonth | null = null;
	const monthly = planned.map((month) => {
		if (filledAt !== null) return { ...month, deposit: 0, offset };
		const needed = cushion - offset;
		if (month.deposit <= 0 || month.deposit < needed - NOTHING_OWING) {
			offset += month.deposit;
			return { ...month, extraContribution: 0, offset };
		}
		filledAt = month.date;
		const share = Math.min(1, needed / month.deposit);
		// Set, not added up, so the offset holds the cushion as entered.
		offset = cushion;
		return { ...month, deposit: needed, extraContribution: month.extraContribution * (1 - share), offset };
	});
	return { monthly, filledAt };
}

/** The third trail after one month of the run. */
export interface CushionTrailMonth {
	offset: number;
	/** The super from the extra amount. */
	extra: number;
	/** What went into super this month. */
	intoSuper: number;
	loan: number;
	interest: number;
	/** What leaves pay for the loan: its repayment, and any the super trail still makes once this loan is gone. */
	forLoan: number;
}

export interface CushionRun {
	monthly: CushionTrailMonth[];
	filledAt: YearMonth | null;
	/** The first month the offset and the super together are at least what is owed, while something is owed. */
	goalAt: YearMonth | null;
	/** The first month the offset alone is at least what is owed. A loan with nothing owing counts. */
	offsetCoversLoanAt: YearMonth | null;
}

/** The third trail across the run, from the loans as the other two trails carried them out. */
export function runCushionTrail(loans: LoansRun, cushion: number, loanBalance: number, loanRate: number, superReturn: number): CushionRun {
	const split = splitAtCushion(loans.plan.monthly, cushion);
	const supers = runSuper(split, superReturn);
	const rate = monthlyLoanRate(loanRate);
	let loan = loanBalance;
	// The month's interest is on the loan less what the offset held at the end of the month before.
	let offsetBefore = 0;
	let goalAt: YearMonth | null = null;
	let offsetCoversLoanAt: YearMonth | null = null;
	const monthly = split.monthly.map((month, m) => {
		const { interest, payment, balance } = loanMonth(loan, offsetBefore, loans.repayment, rate);
		loan = balance;
		const { offset } = month;
		offsetBefore = offset;
		const { extra } = supers[m];
		if (goalAt === null && loan > NOTHING_OWING && offset + extra >= loan) goalAt = month.date;
		if (offsetCoversLoanAt === null && offset >= loan) offsetCoversLoanAt = month.date;
		const setAside = Math.max(0, loans.monthly[m].superTrail.payment - payment);
		return { offset, extra, intoSuper: month.extraContribution, loan, interest, forLoan: payment + setAside };
	});
	return { monthly, filledAt: split.filledAt, goalAt, offsetCoversLoanAt };
}
