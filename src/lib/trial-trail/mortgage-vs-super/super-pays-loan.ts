import { addMonths, isJuly, type YearMonth } from '../shared/calendar.js';
import { loanMonth, monthlyLoanRate, NOTHING_OWING } from './loan.js';
import { monthlySuperRate } from './trails.js';

/**
 * Paying off the super trail's loan from super (step 17 of the simple version, item 3 of F97, the
 * owner's rulings of 2026-11-26).
 *
 * Super can go toward the loan from 60, or from the month after A if that comes later. Before 65,
 * while working, it can be drawn only as a transition-to-retirement (TTR) pension. The tool assumes
 * one starts on the first day of that month with the super from the extra amount (the only super the
 * calculator follows), and pays the most the law allows: a share of its balance (10%) on its first
 * day and on each 1 July, each payment going on the loan. The first year's share is not reduced for
 * a part year, so a pension started in June pays in June and again in July; one started in July
 * pays once that month.
 *
 * New money from the extra amount after the start keeps landing until B, and each 1 July's share
 * is worked on all of the super from the extra amount that day (the owner's D5): new money cannot be
 * added to a pension, but a second one can be started with it. From 65 whatever is still owed is
 * paid in one payment. No payment is ever more than what is owed, nor more than the super there is.
 *
 * Inside a month, as the old clearing had it: any payment first, from the balance at the end of the
 * month before; then the loan's interest and its normal repayment; then a month's return on the
 * super; then the month's new money lands. Everything here is at full precision, in dollars of the
 * day: the chart run rounds and brings amounts back to today's dollars (`chart.ts`).
 *
 * The third trail's loan has money in its offset too (`offset`). Interest is then charged on what is
 * owed less that money, and super pays only what is owed beyond it: once the offset covers what is
 * left, the loan could be paid off. With no offset, as in the super trail, that is when nothing is owed.
 */

export interface SuperPaysLoanArgs {
	/** The month the pension starts: the later of the 60th-birthday month and the month after A. */
	start: YearMonth;
	/** The super from the extra amount at the end of the month before the start. */
	superAtStart: number;
	/** What the super trail owes at the end of the month before the start. */
	owedAtStart: number;
	/** The money in the offset, the same in every month from the start. Nil when left out: the super trail has none. */
	offset?: number;
	/** The new money from the extra amount landing in each month from the start, in order. Nil after B. */
	contributions: number[];
	/** The loan's normal monthly repayment, which carries on. */
	repayment: number;
	loanRate: number;
	superReturn: number;
	/** The share of the balance a TTR pension can pay in a year. */
	share: number;
	/** Months from the start to the 65th-birthday month: from then, one payment of what is still owed. */
	monthsToUnrestricted: number;
}

/** A payment from super into the loan, on the first day of its month. */
export interface SuperPayment {
	date: YearMonth;
	/** Months after the start. */
	monthsAfterStart: number;
	/** The super from the extra amount just before the payment. */
	superBefore: number;
	amount: number;
}

export interface SuperPaysLoanRun {
	/** The TTR payments, before 65. */
	payments: SuperPayment[];
	/** The one payment of what is still owed, from the 65th-birthday month. Null when none is made. */
	atUnrestricted: SuperPayment | null;
	/**
	 * The month the loan reaches nil, or what the offset covers, and how: by a payment from super, or by
	 * its normal repayments after the last payment. Null when it is not paid off within the months given (it always is
	 * within a run that ends at C, where the repayments alone pay it off).
	 */
	paidOff: { date: YearMonth; monthsAfterStart: number; by: 'payment' | 'repayments' } | null;
	/** What is still owed at the end of it, for the offset to pay. Nil with no offset, once the loan is paid off. */
	leftForOffset: number;
}

export function superPaysLoan(args: SuperPaysLoanArgs): SuperPaysLoanRun {
	const rate = monthlyLoanRate(args.loanRate);
	const growth = 1 + monthlySuperRate(args.superReturn);
	const offset = args.offset ?? 0;
	const payments: SuperPayment[] = [];
	let atUnrestricted: SuperPayment | null = null;
	let pension = args.superAtStart;
	let owed = args.owedAtStart;

	for (let k = 0; k < args.contributions.length; k++) {
		const date = addMonths(args.start, k);
		// From 65, one payment of what is still owed. Before it, the TTR payments' days.
		const unrestricted = k >= args.monthsToUnrestricted;
		if (unrestricted ? atUnrestricted === null : k === 0 || isJuly(date)) {
			const beyondOffset = owed - offset;
			const limit = unrestricted ? beyondOffset : args.share * pension;
			const amount = Math.max(0, Math.min(limit, beyondOffset, pension));
			if (amount > NOTHING_OWING) {
				const payment = { date, monthsAfterStart: k, superBefore: pension, amount };
				if (unrestricted) atUnrestricted = payment;
				else payments.push(payment);
				pension -= amount;
				owed -= amount;
				if (owed - offset <= NOTHING_OWING) return { payments, atUnrestricted, paidOff: { date, monthsAfterStart: k, by: 'payment' }, leftForOffset: owed };
			}
		}
		owed = loanMonth(owed, offset, args.repayment, rate).balance;
		pension = pension * growth + args.contributions[k];
		if (owed - offset <= NOTHING_OWING) return { payments, atUnrestricted, paidOff: { date, monthsAfterStart: k, by: 'repayments' }, leftForOffset: owed };
	}
	return { payments, atUnrestricted, paidOff: null, leftForOffset: owed };
}
