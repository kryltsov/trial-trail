/**
 * A home loan, a month at a time. The quoted yearly rate is charged in twelve equal parts.
 */

const MONTHS_IN_YEAR = 12;

/** A balance this small is nil: what is left after the last payment is rounding, not debt. */
export const NOTHING_OWING = 1e-6;

/** The quoted yearly rate as a monthly rate. */
export function monthlyLoanRate(loanRate: number): number {
	return loanRate / MONTHS_IN_YEAR;
}

/**
 * The repayment that clears the loan in exactly the months left, at this rate. It is not rounded,
 * so the last payment is the same as the others.
 */
export function minimumRepayment(loanBalance: number, yearsLeft: number, loanRate: number): number {
	const months = Math.max(1, Math.round(yearsLeft * MONTHS_IN_YEAR));
	const rate = monthlyLoanRate(loanRate);
	if (rate === 0) return loanBalance / months;
	return (loanBalance * rate) / (1 - Math.pow(1 + rate, -months));
}

export interface LoanMonth {
	interest: number;
	payment: number;
	balance: number;
}

/**
 * One month of a loan: interest on the balance less the offset (never below nil) is added, then
 * the repayment is made. The repayment is never more than what is owing.
 */
export function loanMonth(balance: number, offset: number, repayment: number, monthlyRate: number): LoanMonth {
	const interest = Math.max(0, balance - offset) * monthlyRate;
	const owing = balance + interest;
	const payment = Math.min(repayment, owing);
	const left = owing - payment;
	return { interest, payment, balance: left < NOTHING_OWING ? 0 : left };
}

/** No home loan runs this long: a guard, so a repayment too small to clear the loan cannot loop. */
const LONGEST_LOAN_MONTHS = 100 * MONTHS_IN_YEAR;

/**
 * How many monthly payments clear a loan with no offset: `loanMonth` run until nothing is owed.
 * The minimum repayment is worked out to clear the loan in the months left, so for it this is
 * those months; it is counted here, not assumed. Null when the guard is reached first.
 */
export function paymentsToClear(balance: number, repayment: number, monthlyRate: number): number | null {
	let owed = balance;
	for (let payments = 1; payments <= LONGEST_LOAN_MONTHS; payments++) {
		owed = loanMonth(owed, 0, repayment, monthlyRate).balance;
		if (owed === 0) return payments;
	}
	return null;
}
