import { startAgeMonths } from '../index.js';
import type { ChartMark, ChartRun, Money, MortgageVsSuperInputs } from '../types.js';
import { chartIndex } from './chart-models.js';
import { cushionDrawn, dDrawn, hasExtra } from './drawn.js';
import { FACTS, type Facts } from './facts.js';
import { TEXT, type CushionPayingOffFrom, type PayingOffFrom } from './text.js';
import { ageAfter } from './view.js';

/**
 * "Paying off the super trail's loan" (step 17 of the simple version, F97 item 3, the owner's
 * rulings of 2026-11-26): the part under the results, after the lawful statement, built from the
 * engine's `superPaysLoan`. Every word is in `text.ts` (`TEXT.results.payingOff`).
 *
 * Which sentences a run gets:
 * - Nothing followed (no extra amount, or no room): no part. The "nothing" or "no room" line says the
 *   loan ends at C.
 * - No A (P7), or the loan paid off by its own repayments before the start (P6): one sentence.
 * - A start at 65 or over (A after 65): P5, the chart note (P4b) and the today's-dollars line (P9).
 * - Otherwise: the start (P1), the list of TTR payments (P2), how the loan is then paid off (P3), the
 *   other way from the start when the super then covers what is owed (P4), P4b and P9.
 *
 * Amounts are in today's dollars. An age is at the end of its month, as every line under the chart
 * gives it (`chartIndex`, `ageAfter`).
 */

const words = TEXT.results.payingOff;

export interface PayingOffWords {
	heading: string;
	/** The paragraph before the list. */
	opening: string;
	/** The TTR payments, one line each. Empty when there are none. */
	payments: string[];
	/** The paragraphs after the list. */
	after: string[];
}

/** Whether the chart draws A: at or before B (`description.ts` draws its line by the same rule). */
function aDrawn(run: ChartRun): boolean {
	const a = run.superCoversLoan;
	return a !== null && (run.goal === null || a.row <= run.goal.row);
}

export function payingOffWords(run: ChartRun, inputs: MortgageVsSuperInputs, facts: Facts = FACTS): PayingOffWords | null {
	if (!hasExtra(run)) return null;
	const pays = run.superPaysLoan;
	const heading = words.heading;
	if (pays.kind === 'noA') return { heading, opening: words.noA, payments: [], after: [] };
	if (pays.kind === 'paidOffFirst') return { heading, opening: words.paidOffFirst, payments: [], after: [] };

	const start = startAgeMonths(inputs);
	const ageAt = (mark: ChartMark) => ageAfter(start, chartIndex(mark));
	const from: PayingOffFrom = pays.start.why === 'sixty' ? 'sixty' : aDrawn(run) ? 'afterA' : 'afterUndrawnA';
	const closing = [words.chartNote, words.todaysDollars];

	if (pays.start.unrestricted) {
		const one = pays.atUnrestricted!;
		return { heading, opening: words.unrestrictedStart(pays.start.date, from, one.amount.today, ageAt(pays.paidOff), facts), payments: [], after: closing };
	}

	const last = pays.payments.length - 1;
	// The last TTR payment is only what was still owed when it pays the loan off.
	const lastPaysOff = pays.atUnrestricted === null && pays.paidOff.by === 'payment';
	const payments = pays.payments.map((payment, n) => words.payment(payment.date, payment.amount.today, n === last && lastPaysOff));
	const count = pays.payments.length;
	const age = ageAt(pays.paidOff);
	let result: string;
	if (pays.atUnrestricted !== null) {
		result =
			pays.paidOff.by === 'payment'
				? words.atUnrestricted(pays.atUnrestricted.amount.today, pays.atUnrestricted.date, age, facts)
				: words.atUnrestrictedThenRepayments(pays.atUnrestricted.amount.today, pays.atUnrestricted.date, pays.paidOff.date, age, facts);
	} else {
		result = lastPaysOff ? words.byLastPayment(count, pays.paidOff.date, age) : words.byRepayments(count, pays.paidOff.date, age);
	}
	const after = [result];
	// The other way from the start: in one payment, when the super then covers what is owed.
	if (pays.atStart.super.ofTheDay >= pays.atStart.owed.ofTheDay) after.push(words.otherWay(pays.atStart.owed.today, pays.start.date));
	after.push(...closing);
	return { heading, opening: words.start(pays.start.date, from, facts), payments, after };
}

/**
 * "Paying off the cushion trail's loan": the same part for the third trail, after the super trail's, only
 * when the chart draws that trail. Every word is in `text.ts` (`TEXT.results.payingOffCushion`), built from
 * the engine's `cushionTrail.superPaysLoan`. It sets no other trail's dates or amounts beside its own.
 *
 * Super pays only what is owed beyond the money in the offset, and the cushion pays the rest. So the goal
 * month, D, is not the month the loan is paid off, and the part opens by saying so, whether the chart
 * has D or D comes after B. Then:
 * - No goal month, the loan ended by its repayments, or the offset alone covering it: one sentence.
 * - TTR payments: the start, their list, and how the loan is brought down to what the offset holds.
 * - No TTR payment: one payment at 65 or over, enough or not, or no payment at all. The engine can return
 *   each, so none is taken for granted here.
 */
const cushionWords = TEXT.results.payingOffCushion;

export interface CushionPayingOffWords extends PayingOffWords {
	/** What the goal month is and is not, before the opening. Null when there is none, or when the loan could be paid off in it. */
	point: string | null;
}

/** An amount, or null for nil to the cent: nothing is left for the cushion to pay. */
const orNothing = (amount: Money): number | null => (amount.ofTheDay === 0 ? null : amount.today);

export function cushionPayingOffWords(run: ChartRun, inputs: MortgageVsSuperInputs, facts: Facts = FACTS): CushionPayingOffWords | null {
	const trail = cushionDrawn(run);
	if (trail === null) return null;
	const { heading, chartNote } = cushionWords;
	const { todaysDollars } = words;
	const pays = trail.superPaysLoan;
	const said = (point: string | null, opening: string, after: string[] = [], payments: string[] = []): CushionPayingOffWords => ({ heading, point, opening, payments, after });
	if (pays.kind === 'noGoal' || trail.goal === null) return said(null, cushionWords.noGoal);

	const start = startAgeMonths(inputs);
	const ageAt = (mark: ChartMark) => ageAfter(start, chartIndex(mark));
	const d = dDrawn(run);
	const point = d ? cushionWords.d(d.date) : cushionWords.dAfterB(trail.goal.date);

	if (pays.kind === 'offsetFirst') {
		const { offset, loan } = trail.months[pays.at.row];
		if (loan.ofTheDay === 0) return said(point, cushionWords.loanEnds(pays.at.date, ageAt(pays.at)));
		// In the goal month itself the loan could be paid off, so the part does not say it is not that month.
		const atGoal = pays.at.row === trail.goal.row;
		return said(atGoal ? null : point, cushionWords.offsetFirst(offset.today, loan.today, pays.at.date, atGoal && d !== null, ageAt(pays.at)), [todaysDollars]);
	}

	const from: CushionPayingOffFrom = pays.start.why === 'sixty' ? 'sixty' : d ? 'afterD' : 'afterUndrawnD';
	const { paidOff, atUnrestricted: one } = pays;
	const age = ageAt(paidOff);
	const left = orNothing(paidOff.fromOffset);
	const closing = [chartNote, todaysDollars];

	if (pays.payments.length === 0) {
		if (one === null) {
			const opening =
				paidOff.row === pays.start.row
					? cushionWords.noPayment(pays.start.date, from, age, left, facts)
					: cushionWords.noPaymentThenRepayments(pays.start.date, from, paidOff.date, age, left, facts);
			return said(point, opening, left === null ? [] : [todaysDollars]);
		}
		const named = one.row === pays.start.row ? from : null;
		const opening =
			paidOff.by === 'payment'
				? cushionWords.unrestrictedStart(one.date, named, one.amount.today, age, paidOff.fromOffset.today, facts)
				: cushionWords.unrestrictedNotEnough(one.date, named, one.amount.today, paidOff.date, age, left, facts);
		return said(point, opening, closing);
	}

	const count = pays.payments.length;
	// The last TTR payment is only what was still owed beyond the offset when it ends the payments.
	const lastEnds = one === null && paidOff.by === 'payment';
	const payments = pays.payments.map((payment, n) => cushionWords.payment(payment.date, payment.amount.today, n === count - 1 && lastEnds));
	let result: string;
	if (one !== null) {
		result =
			paidOff.by === 'payment'
				? cushionWords.atUnrestricted(one.amount.today, one.date, age, paidOff.fromOffset.today, facts)
				: cushionWords.atUnrestrictedThenRepayments(one.amount.today, one.date, paidOff.date, age, left, facts);
	} else {
		result = lastEnds ? cushionWords.byLastPayment(count, paidOff.date, age, paidOff.fromOffset.today) : cushionWords.byRepayments(count, paidOff.date, age, left);
	}
	const after = [result];
	// The other way from the start, when the two then cover what is owed. Its payment is worked from the
	// whole dollars shown, and left out when that is nothing.
	const { super: inSuper, offset, owed } = pays.atStart;
	const payment = Math.round(owed.today) - Math.round(offset.today);
	if (inSuper.ofTheDay + offset.ofTheDay >= owed.ofTheDay && payment > 0) after.push(cushionWords.otherWay(payment, pays.start.date, offset.today));
	return said(point, cushionWords.start(pays.start.date, from, facts), [...after, ...closing], payments);
}
