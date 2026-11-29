import { startAgeMonths } from '../index.js';
import type { ChartMark, ChartRun, MortgageVsSuperInputs } from '../types.js';
import { chartIndex, hasExtra } from './chart-models.js';
import { FACTS, type Facts } from './facts.js';
import { TEXT, type PayingOffFrom } from './text.js';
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
