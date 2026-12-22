import { expect } from 'vitest';
import type { ChartRun, CushionPaysLoan, CushionTrail, MortgageVsSuperInputs, YearMonth } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { expectCents } from './expect.js';

/**
 * The third trail (the offset until it holds the cushion, then super), worked out a second time for
 * its tests. Nothing here calls the engine: this file has its own tax bands, cap, loan, offset, super
 * and today's dollars, so a mistake in the engine is not repeated in what it is checked against.
 *
 * It follows the month's extra amount in before-tax dollars, where the engine follows what each trail
 * receives. In the month the cushion fills, the before-tax dollars that bring exactly what the
 * offset is short of are taken as pay, and the rest go to super less 15%.
 *
 * The bands are only those over $66,667 a year, where there is no low income tax offset: 30%, 37%
 * from $135,000 and 45% from $190,000, each plus the 2% levy. A pay that would fall under it throws.
 */
export interface WorkedMonth {
	date: YearMonth;
	/** The third trail, in dollars of the day. */
	offset: number;
	tested: number;
	loan: number;
	interest: number;
	/** The extra amount's take-home cost in the month, and what of it went to the offset and to super. */
	cost: number;
	intoOffset: number;
	intoSuper: number;
	/** What a before-tax dollar of the extra amount leaves after tax, taken as pay. */
	kept: number;
	/** What the loan with no offset was repaid in the month: what every trail takes from pay for the loan. */
	repaid: number;
	/** Divides a figure at the end of the month into today's dollars. */
	todays: number;
}

export interface Worked {
	months: WorkedMonth[];
	/** Rows. B is the offset trail's, worked out here too. */
	b: number | null;
	full: number | null;
	goal: number | null;
	offsetCovers: number | null;
	repayment: number;
}

const at = (start: YearMonth, row: number): YearMonth => {
	const n = start.year * 12 + start.month - 1 + row;
	return { year: Math.floor(n / 12), month: (n % 12) + 1 };
};
/** Months from the start of the run to a birthday. */
const birthdayRow = (given: MortgageVsSuperInputs, age: number) =>
	(given.birthMonth.year + age - given.today.year) * 12 + given.birthMonth.month - given.today.month;

/** Tax and levy on the dollars of pay between two incomes, both over $66,667. */
function taxBetween(low: number, high: number): number {
	if (low < 66_667) throw new Error('This arithmetic covers pay over $66,667 only');
	const band = (from: number, to: number) => Math.max(0, Math.min(high, to) - Math.max(low, from));
	return band(0, 135_000) * 0.32 + band(135_000, 190_000) * 0.39 + band(190_000, Infinity) * 0.47;
}

/** `salary`: a year before tax at the start, as the scenario states it. */
export function workOut(given: MortgageVsSuperInputs, salary: number, cushion: number): Worked {
	const payments = Math.round(given.loanYearsLeft * 12);
	const i = given.loanRate / 12;
	const repayment = i === 0 ? given.loanBalance / payments : (given.loanBalance * i) / (1 - (1 + i) ** -payments);
	const monthlyReturn = (1 + given.superReturn) ** (1 / 12);
	const toSwitch = birthdayRow(given, given.retirementAge ?? 67);

	const months: WorkedMonth[] = [];
	let [plain, offsetLoan, loan] = [given.loanBalance, given.loanBalance, given.loanBalance];
	let [allOffset, offset, tested] = [0, 0, 0];
	let [b, full, goal, offsetCovers]: (number | null)[] = [null, null, null, null];
	let julys = 0;
	/** A month of a loan: what is owed after interest on it less the offset, and the repayment. */
	const step = (owed: number, against: number) => {
		const interest = Math.max(0, owed - against) * i;
		const left = owed + interest - repayment;
		return { interest, owed: left < 0.000001 ? 0 : left };
	};

	for (let row = 0; row < payments; row++) {
		const date = at(given.today, row);
		if (row > 0 && date.month === 7) julys++;
		// The year: the salary, the cap in steps of $2,500, the employer's 12%, and the amount that fits.
		const grown = (1 + given.wageGrowth) ** julys;
		const pay = salary * grown;
		const already = given.existingSacrificePerYear * grown;
		// The cap grows from 2026-27, the year its $32,500 is for, whenever the run starts.
		const yearsOn = date.year - 2026 - (date.month < 7 ? 1 : 0);
		const cap = Math.max(32_500, Math.floor((32_500 * (1 + given.wageGrowth) ** yearsOn) / 2_500 + 1e-9) * 2_500);
		const ceiling = Math.floor(cap / 0.12 / 10) * 10;
		const room = Math.max(0, cap - 0.12 * Math.min(pay, ceiling) - already);
		const year = Math.min(given.extraPerYear * grown, room);
		// Nothing extra after B, in any trail.
		const beforeTax = b === null ? year / 12 : 0;
		const kept = year > 0 ? 1 - taxBetween(pay - already - year, pay - already) / year : 0;

		const plainBefore = plain;
		const plainStep = step(plain, 0);
		plain = plainStep.owed;
		offsetLoan = step(offsetLoan, allOffset).owed;
		const third = step(loan, offset);
		loan = third.owed;

		allOffset += beforeTax * kept;
		if (b === null && allOffset >= offsetLoan) b = row;

		// Before-tax dollars taken as pay for the offset; the rest are sacrificed.
		const short = cushion - offset;
		const asPay = full !== null || beforeTax === 0 ? 0 : Math.min(beforeTax, short / kept);
		const intoOffset = asPay * kept;
		const intoSuper = (full !== null ? beforeTax : beforeTax - asPay) * 0.85;
		offset += intoOffset;
		if (full === null && beforeTax > 0 && cushion - offset < 0.000001) full = row;
		tested = tested * monthlyReturn + intoSuper;

		if (goal === null && loan > 0 && offset + tested >= loan) goal = row;
		if (offsetCovers === null && offset >= loan) offsetCovers = row;
		const end = row + 1;
		const todays = (1 + given.wageGrowth) ** (Math.min(end, toSwitch) / 12) * (1 + given.priceGrowth) ** (Math.max(0, end - toSwitch) / 12);
		months.push({ date, offset, tested, loan, interest: third.interest, cost: beforeTax * kept, intoOffset, intoSuper, kept, repaid: plainBefore + plainStep.interest - plain, todays });
	}
	return { months, b, full, goal, offsetCovers, repayment };
}

export interface WorkedPayments {
	start: number;
	/** Before 65: the row and the amount, in dollars of the day. */
	payments: [row: number, amount: number][];
	/** From 65: one payment. */
	at65: [row: number, amount: number] | null;
	paidOff: { row: number; by: 'payment' | 'repayments'; fromOffset: number };
}

/**
 * Paying off the third trail's loan from super: from the later of the 60th birthday and the month
 * after the goal month, 10% of the super there is on that day and on each 1 July, and from 65 any
 * amount. It is over once the money in the offset covers what is left.
 */
export function workOutPayments(worked: Worked, given: MortgageVsSuperInputs): WorkedPayments {
	if (worked.goal === null) throw new Error('No goal month');
	const start = Math.max(worked.goal + 1, birthdayRow(given, 60));
	const from65 = birthdayRow(given, 65);
	const monthlyReturn = (1 + given.superReturn) ** (1 / 12);
	let { loan, offset, tested } = worked.months[start - 1];
	const payments: [number, number][] = [];
	let at65: [number, number] | null = null;
	for (let row = start; row < worked.months.length; row++) {
		const short = loan - offset;
		let paid = 0;
		if (row >= from65 && at65 === null) {
			paid = Math.min(short, tested);
			at65 = [row, paid];
		} else if (row < from65 && (row === start || worked.months[row].date.month === 7)) {
			paid = Math.min(short, tested / 10);
			payments.push([row, paid]);
		}
		loan -= paid;
		tested -= paid;
		if (loan - offset < 0.000001) return { start, payments, at65, paidOff: { row, by: 'payment', fromOffset: loan } };
		loan = Math.max(0, loan + (loan - offset) * (given.loanRate / 12) - worked.repayment);
		tested = tested * monthlyReturn + worked.months[row].intoSuper;
		if (loan - offset < 0.000001) return { start, payments, at65, paidOff: { row, by: 'repayments', fromOffset: loan } };
	}
	throw new Error('Not paid off in the run');
}

/** The run's third trail, failing loudly when there is none. */
export function cushionOf(chart: ChartRun): CushionTrail {
	if (!chart.cushionTrail) throw new Error('The run has no third trail');
	return chart.cushionTrail;
}

/** The engine's third trail against the separate arithmetic: every month's figures to the cent, and its rows. */
export function expectWorked(trail: CushionTrail, worked: Worked) {
	expect(trail.months.map((month) => month.date)).toEqual(worked.months.map((month) => month.date));
	worked.months.forEach((month, row) => {
		const got = trail.months[row];
		for (const figure of ['offset', 'tested', 'loan'] as const) {
			expectCents(got[figure].ofTheDay, month[figure], `row ${row}, ${figure}`);
			expectCents(got[figure].today, month[figure] / month.todays, `row ${row}, ${figure} in today's dollars`);
		}
		expectCents(got.interest, month.interest, `row ${row}, interest`);
		expectCents(got.outOfPay, month.repaid + month.cost, `row ${row}, out of pay`);
	});
	expect(trail.cushionFull?.row ?? null, 'the month the cushion fills').toBe(worked.full);
	expect(trail.goal?.row ?? null, 'the goal month').toBe(worked.goal);
}

export type CushionPaid = Extract<CushionPaysLoan, { kind: 'paid' }>;

export function cushionPaidFrom(trail: CushionTrail): CushionPaid {
	const pays = trail.superPaysLoan;
	if (pays.kind !== 'paid') throw new Error(`No payment from super was worked out: ${pays.kind}`);
	return pays;
}

/** The engine's payments from super against the separate arithmetic, to the cent. */
export function expectWorkedPayments(paid: CushionPaid, worked: Worked, by: WorkedPayments) {
	const before = worked.months[by.start - 1];
	expect(paid.start.row).toBe(by.start);
	expectCents(paid.atStart.super.ofTheDay, before.tested, 'super at the start');
	expectCents(paid.atStart.offset.ofTheDay, before.offset, 'offset at the start');
	expectCents(paid.atStart.owed.ofTheDay, before.loan, 'owed at the start');
	const mark = (got: CushionPaid['payments'][number], [row, amount]: [number, number]) => {
		expect(got.row).toBe(row);
		expect(got.date).toEqual(worked.months[row].date);
		expectCents(got.amount.ofTheDay, amount, `row ${row}, payment`);
		// Paid on the first of its month: worth what it is worth at the end of the month before.
		expectCents(got.amount.today, amount / worked.months[row - 1].todays, `row ${row}, payment in today's dollars`);
	};
	expect(paid.payments).toHaveLength(by.payments.length);
	by.payments.forEach((payment, n) => mark(paid.payments[n], payment));
	expect(paid.atUnrestricted === null).toBe(by.at65 === null);
	if (paid.atUnrestricted && by.at65) mark(paid.atUnrestricted, by.at65);
	expect(paid.paidOff.row).toBe(by.paidOff.row);
	expect(paid.paidOff.by).toBe(by.paidOff.by);
	expectCents(paid.paidOff.fromOffset.ofTheDay, by.paidOff.fromOffset, 'left for the offset');
}

/** The four examples' salary: worked back from their take-home pay, and pinned in `chart-run-carries-the-pay-and-years`. */
export const EXAMPLE_SALARY = 99_939.96;
