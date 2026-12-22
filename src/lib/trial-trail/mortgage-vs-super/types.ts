import type { YearMonth } from '../shared/calendar.js';
import type { PayFrequency } from '../tax/withholding.js';

/**
 * The shapes the Mortgage vs Super engine takes and returns. Numbers and codes only: no sentence a
 * visitor reads is made here.
 *
 * Rates are fractions of one (0.054 is 5.4% a year). Dollar amounts are AUD.
 */

export type { YearMonth, PayFrequency };

export interface MortgageVsSuperInputs {
	/** The month the run starts in. An input: the engine never reads the clock. */
	today: YearMonth;
	/**
	 * The month the visitor was born. A birthday counts from the first of its month, so every age
	 * in the run, and the months 60 and 65 are reached, are worked out from it (`ages.ts`).
	 */
	birthMonth: YearMonth;
	/**
	 * The visitor's retirement age, 60 or over, used only to switch today's dollars from wage
	 * growth to prices (ASIC Instrument 2022/603, "assumed retirement age"). Left out, 67 is used
	 * (step 4 of the simple version, the owner, 2026-11-19). Nothing is compared or ends there.
	 */
	retirementAge?: number;
	/**
	 * What lands in the visitor's account each pay, with any existing salary sacrifice in place, and
	 * how often it is paid. The take-home pay may be left out when `salaryBeforeTax` is given; how
	 * often is always needed, for what the extra amount takes out of each pay.
	 */
	pay: { takeHome?: number; frequency: PayFrequency };
	/** The visitor's own salary, a year before tax, in place of the one worked back, if they give one. */
	salaryBeforeTax?: number;
	/** Salary sacrifice already in place, a year, before tax. */
	existingSacrificePerYear: number;
	loanBalance: number;
	loanYearsLeft: number;
	/** The extra amount to test, a year, before tax. */
	extraPerYear: number;
	/**
	 * The cushion, in dollars: what the offset is to hold in the third trail before the extra amount
	 * goes to super instead. The balance in the account on the day, not today's dollars. Left out
	 * or 0, there is no third trail.
	 */
	cushion?: number;
	loanRate: number;
	superReturn: number;
	/** Grows the salary and the cap, and brings amounts up to the retirement age back to today's dollars. */
	wageGrowth: number;
	/** Brings amounts dated after the retirement age back to today's dollars, for those later months. */
	priceGrowth: number;
}

/** The inputs as a screen holds them: any field may still be blank. */
export type AsEntered<T> = { [K in keyof T]?: T[K] | null };

/** A dollar amount at a date: as it is on the day, and in today's dollars. */
export interface Money {
	ofTheDay: number;
	today: number;
}

export type TrailName = 'super' | 'offset';

export type ProblemCode =
	| 'INPUT_MISSING'
	| 'INPUT_OUT_OF_RANGE'
	| 'SALARY_NOT_FOUND'
	| 'START_BEFORE_RULES';

export interface Problem {
	code: ProblemCode;
	/** The input the problem is with, named as in `MortgageVsSuperInputs`. */
	field?: string;
}

export type FlagCode =
	| 'SALARY_BAND'
	| 'CAP_REACHED'
	| 'NO_CAP_ROOM'
	| 'EXISTING_OVER_CAP'
	| 'EMPLOYER_CEILING'
	| 'DIVISION_293'
	| 'LOW_INCOME_SUPER_OFFSET_NOT_COUNTED'
	| 'LOW_INCOME_LEVY_NOT_MODELLED'
	| 'RULES_OUT_OF_DATE';

/** Something about the run the page says in "About this run". No flag changes a sum. */
export interface Flag {
	code: FlagCode;
	/** The first financial year the flag applies to, named by the year it ends in. */
	financialYear?: number;
	/**
	 * Dollars of the day. For `LOW_INCOME_SUPER_OFFSET_NOT_COUNTED`, the offset the extra amount
	 * would have added in the super trail in the flag's year, which neither trail counts.
	 */
	amount?: number;
}

/** One financial year of the run. Dollar amounts are for a whole year, in that year's dollars. */
export interface YearRow {
	/** The year it ends in: 2027 is 2026-27. */
	financialYear: number;
	/** How many of its months fall inside the run. */
	months: number;
	/**
	 * How many of those months the extra amount is added in, in both trails: every month up to and
	 * including the goal month, and none after it. The year's `extraUsed`, `offsetDeposit` and
	 * `superContribution` are whole-year figures, and a twelfth of each is added in these months only.
	 */
	extraMonths: number;
	salary: number;
	cap: number;
	employerCeiling: number;
	employerContribution: number;
	existingSacrifice: number;
	/** The cap less the employer's contribution and the existing sacrifice, never below zero. */
	room: number;
	/** The extra amount, grown with the salary. */
	extraAsked: number;
	/** The amount tested this year, in both trails: the amount asked or the room, whichever is smaller. */
	extraUsed: number;
	/** What the offset trail puts in the offset: the amount tested less the year-end tax on it. */
	offsetDeposit: number;
	/** What the super trail adds to super: the amount tested less the contributions tax. */
	superContribution: number;
}

/** What the amount tested takes out of pay in the first year. */
export interface TakeHomeChange {
	perPay: number;
	perYearByWithholding: number;
	perYearAtYearEnd: number;
}

/**
 * The simple version's chart run (`runChart`, the design's "Engine changes"): both trails from today
 * to the loan's own end. Figures only: which lines stop at B, and whether A is drawn, is the
 * chart's to decide.
 */
export interface ChartMonth {
	date: YearMonth;
	/**
	 * `tested`: the super from the extra amount. `loan`: what the super trail owes (no offset).
	 * `interest`: the loan interest charged this month, in dollars of the day. `outOfPay`: what leaves
	 * the visitor's pay this month, in dollars of the day: the repayment plus the take-home pay the
	 * extra amount costs. The same in both trails (`equal-cost-up-to-b.test.ts`).
	 */
	superTrail: { tested: Money; loan: Money; interest: number; outOfPay: number };
	/**
	 * `offset`: the money in the offset. `loan`: what the offset trail owes. `outOfPay`: its repayment,
	 * any repayment set aside once its loan is gone, and the deposit.
	 */
	offsetTrail: { offset: Money; loan: Money; interest: number; outOfPay: number };
}

/** A month on the chart: its date, and its row in `ChartRun.months`. */
export interface ChartMark {
	date: YearMonth;
	row: number;
}

export interface ChartRun {
	/** A year before tax. `lowest` and `highest` are null when no salary matches the take-home pay. */
	salary: { lowest: number | null; highest: number | null; used: number };
	/** The minimum loan repayment a month. The same in both trails. */
	repayment: number;
	/** What the amount tested takes out of pay in the first year. */
	takeHomeChange: TakeHomeChange;
	/** Each financial year the run reaches into. */
	years: YearRow[];
	/** Each month after its sums, from today to the loan's own end: the last row is C's row (`chart.ts` for a loan with no C). */
	months: ChartMonth[];
	/**
	 * A: the first month the super from the extra amount is at least what the super trail owes, while
	 * something is owed (`EXTRA_SUPER_COVERS_LOAN`). Null when it never is. Given when it falls after B too.
	 */
	superCoversLoan: ChartMark | null;
	/**
	 * B: the goal month, after which the extra amount is added in neither trail. `offsetCoversLoan` is
	 * false when the offset trail's loan was paid off by its own repayments first, as it is with no
	 * extra amount (then in the loan's own last month). Null when the run ends first.
	 */
	goal: (ChartMark & { offsetCoversLoan: boolean }) | null;
	/** C: the month of the loan's last payment on its own repayments (`loanEndsOnItsOwn`). */
	loanEnds: ChartMark | null;
	/**
	 * Where today's dollars switch from wage growth to prices: the instrument's "assumed retirement
	 * age", the entered retirement age when there is one and 67 when not, and its birthday month.
	 */
	assumedRetirementAge: { age: number; date: YearMonth };
	/** How super could pay off what the super trail owes, once it can go toward the loan (`super-pays-loan.ts`). */
	superPaysLoan: SuperPaysLoan;
	/** The third trail. Only there when a cushion is entered: with none, the run has no such field. */
	cushionTrail?: CushionTrail;
}

/**
 * The third trail (`cushion-trail.ts`): the extra amount goes into the offset until it holds the cushion,
 * then into super. It stops after B, as in the other two trails.
 */
export interface CushionTrail {
	/**
	 * The month the cushion fills. Null when it never fills by B: the third trail is then the offset
	 * trail in every month, with nothing in super.
	 */
	cushionFull: ChartMark | null;
	/** Each month after its sums, row for row with `ChartRun.months`. */
	months: CushionMonth[];
	/**
	 * The goal month: the first month the offset and the super from the extra amount together are at
	 * least what this trail owes, while something is owed. It can fall before or after A and B. Null
	 * when it never comes, as with no extra amount.
	 */
	goal: ChartMark | null;
	/** How super could pay off what this trail owes beyond the money in its offset. */
	superPaysLoan: CushionPaysLoan;
}

/**
 * `offset` and `tested`: the money in the offset, and the super from the extra amount. `loan`: what this
 * trail owes. `interest` and `outOfPay`, in dollars of the day, as in the other trails (`ChartMonth`).
 */
export interface CushionMonth {
	date: YearMonth;
	offset: Money;
	tested: Money;
	loan: Money;
	interest: number;
	outOfPay: number;
}

/**
 * A payment from super into the super trail's loan, on the first day of its month (step 17 of the
 * simple version). `row` is the month's row in `ChartRun.months`; the amount in today's dollars is
 * as at the end of the month before, the moment it is paid.
 */
export interface SuperPaymentMark {
	date: YearMonth;
	row: number;
	amount: Money;
}

/**
 * Paying off the super trail's loan from super (step 17 of the simple version, F97 item 3):
 * - `paid`: a pension starts with the super from the extra amount in `start`, the later of the
 *   60th-birthday month (`sixty`) and the month after A (`afterA`); `unrestricted` when that is at
 *   65 or over, where one payment is made in place of TTR payments. `atStart` is the super from the
 *   extra amount and what the super trail owes just before it. `payments` are the TTR payments,
 *   before 65; `atUnrestricted` the one payment of what is still owed from 65.
 * - `paidOffFirst`: the loan is paid off by its normal repayments alone before the start.
 * - `noA`: the super from the extra amount never reaches what the super trail owes (no A), as with
 *   no extra amount.
 */
export type SuperPaysLoan =
	| {
			kind: 'paid';
			start: { date: YearMonth; row: number; why: 'sixty' | 'afterA'; unrestricted: boolean };
			atStart: { super: Money; owed: Money };
			payments: SuperPaymentMark[];
			atUnrestricted: SuperPaymentMark | null;
			paidOff: ChartMark & { by: 'payment' | 'repayments' };
	  }
	| { kind: 'paidOffFirst' }
	| { kind: 'noA' };

/**
 * Paying off the third trail's loan from super, by the rules of `SuperPaysLoan`. The loan could be paid
 * off once the money in the offset covers what is left, so super pays only what is owed beyond it.
 * - `paid`: a pension starts in `start`, the later of the 60th-birthday month (`sixty`) and the month
 *   after the goal month (`afterGoal`). `paidOff` is the month the offset covers the rest, by a payment
 *   from super or by the normal repayments, and `fromOffset` what is still owed then.
 * - `offsetFirst`: the offset alone covers what is owed, first in `at`, before super could be used.
 *   Offset money can be used at any age. Also when the cushion never fills: `at` is then B.
 * - `noGoal`: there is no goal month.
 */
export type CushionPaysLoan =
	| {
			kind: 'paid';
			start: { date: YearMonth; row: number; why: 'sixty' | 'afterGoal'; unrestricted: boolean };
			atStart: { super: Money; offset: Money; owed: Money };
			payments: SuperPaymentMark[];
			atUnrestricted: SuperPaymentMark | null;
			paidOff: ChartMark & { by: 'payment' | 'repayments'; fromOffset: Money };
	  }
	| { kind: 'offsetFirst'; at: ChartMark }
	| { kind: 'noGoal' };

export type ChartOutcome =
	| { ok: false; problems: Problem[] }
	| { ok: true; flags: Flag[]; chart: ChartRun };
