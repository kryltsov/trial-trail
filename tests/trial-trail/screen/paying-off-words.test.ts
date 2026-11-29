import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { payingOffWords } from '$lib/trial-trail/mortgage-vs-super/screen/paying-off.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import type { MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { charted } from '../lib/chart.js';

/**
 * Step 17 of the simple version (F97 item 3): "Paying off the super trail's loan", every case's words
 * in full, as the step's plan wrote them and the owner approved on 2026-11-26 (P0 to P9, and the
 * owner's own P4b). The figures are the engine tests' (`../mortgage-vs-super/ttr-*`), in today's
 * dollars to the dollar; ages are at the end of their month, as under the chart.
 */
const words = (inputs: MortgageVsSuperInputs) => payingOffWords(charted(inputs), inputs);

const HEADING = "Paying off the super trail's loan";
const CHART_NOTE = "The chart does not show these payments: its super trail's dashed line is the loan on its normal repayments alone.";
const TODAYS = "These amounts are in today's dollars, worked out as above.";
const startAt = (month: string, from: string) =>
	`If you keep working, super can go toward the loan from 60 only through a transition-to-retirement (TTR) pension. The calculator assumes one starts in ${month}, ${from}, with the super from the extra amount, and pays the most it can, 10% of its balance, on that day and on each 1 July, each payment going on the loan.`;
const otherWay = (amount: string, month: string) =>
	`If you retire or leave a job then instead, the super built up to that day can be taken in any amount: one payment of ${amount} in ${month} could pay off what the super trail still owes.`;

describe("Paying off the super trail's loan: the words", () => {
	it('the first example: five TTR payments, then the repayments', () => {
		expect(words(WORKED_EXAMPLE)).toEqual({
			heading: HEADING,
			opening: startAt('October 2041', 'the month you turn 60'),
			payments: ['October 2041: $16,702', 'July 2042: $16,078', 'July 2043: $15,856', 'July 2044: $15,013', 'July 2045: $14,007'],
			after: ["After these 5 TTR payments, the loan's normal repayments pay off the rest in June 2046, at 64 and 9 months.", otherWay('$163,206', 'October 2041'), CHART_NOTE, TODAYS]
		});
	});

	it('the second example: one TTR payment, then the repayments', () => {
		expect(words(FOUR_EXAMPLES[1])).toEqual({
			heading: HEADING,
			opening: startAt('October 2036', 'the month you turn 60'),
			payments: ['October 2036: $7,125'],
			after: ["After this 1 TTR payment, the loan's normal repayments pay off the rest in February 2037, at 60 and 5 months.", otherWay('$8,951', 'October 2036'), CHART_NOTE, TODAYS]
		});
	});

	it('the third example (no A on the chart): six payments, the last what was still owed', () => {
		expect(words(FOUR_EXAMPLES[2])).toEqual({
			heading: HEADING,
			opening: startAt('October 2041', 'the month you turn 60'),
			payments: ['October 2041: $19,216', 'July 2042: $17,207', 'July 2043: $15,382', 'July 2044: $13,750', 'July 2045: $12,291', 'July 2046: $7,171, what was still owed'],
			after: ['These 6 TTR payments pay off the loan in July 2046, at 64 and 10 months.', otherWay('$184,435', 'October 2041'), CHART_NOTE, TODAYS]
		});
	});

	it('the fourth example: from the month after A, three payments, then one at 65', () => {
		expect(words(FOUR_EXAMPLES[3])).toEqual({
			heading: HEADING,
			opening: startAt('December 2044', 'the month after point ● A'),
			payments: ['December 2044: $10,768', 'July 2045: $10,142', 'July 2046: $9,890'],
			after: [
				'From 65, super can be taken in any amount, whether you work or not: one payment of $45,738 in October 2046 pays off the rest, at 65 and 1 month.',
				otherWay('$107,562', 'December 2044'),
				CHART_NOTE,
				TODAYS
			]
		});
	});

	it('A after B and after 60: the start names no point', () => {
		const said = words({ ...WORKED_EXAMPLE, extraPerYear: 8_000, superReturn: 0.03, loanRate: 0.08 })!;
		// "with that super" here (NEW, approved by the owner 2026-11-26): the sentence names that super just before.
		expect(said.opening).toBe(
			'If you keep working, super can go toward the loan from 60 only through a transition-to-retirement (TTR) pension. The calculator assumes one starts in October 2045, the month after the super from the extra amount reaches what the super trail still owes, with that super, and pays the most it can, 10% of its balance, on that day and on each 1 July, each payment going on the loan.'
		);
		expect(said.payments).toEqual(['October 2045: $11,050', 'July 2046: $9,895']);
		expect(said.after[0]).toBe('From 65, super can be taken in any amount, whether you work or not: one payment of $70,485 in October 2046 pays off the rest, at 65 and 1 month.');
	});

	it('one payment pays it all', () => {
		const said = words({ ...FOUR_EXAMPLES[1], loanYearsLeft: 11 })!;
		expect(said.payments).toEqual(['October 2036: $4,894, what was still owed']);
		expect(said.after).toEqual(['This 1 TTR payment pays off the loan in October 2036, at 60 and 1 month.', otherWay('$4,894', 'October 2036'), CHART_NOTE, TODAYS]);
	});

	it('A after 65: one payment, in place of the TTR payments', () => {
		expect(words({ ...WORKED_EXAMPLE, extraPerYear: 2_000 })).toEqual({
			heading: HEADING,
			opening:
				'From 65, super can be taken in any amount, whether you work or not. The calculator assumes one payment in April 2048, the month after point ● A, of $53,173 from the super from the extra amount: what the super trail still owes then. The loan is paid off that month, at 66 and 7 months.',
			payments: [],
			after: [CHART_NOTE, TODAYS]
		});
	});

	it('the loan paid off before super can go toward it', () => {
		expect(words({ ...WORKED_EXAMPLE, loanBalance: 150_000, loanYearsLeft: 8 })).toEqual({
			heading: HEADING,
			opening: 'The loan is paid off by its normal repayments alone at point ● C, before super can go toward it, so no payment from super is worked out.',
			payments: [],
			after: []
		});
	});

	it('no A with an extra amount', () => {
		expect(words({ ...WORKED_EXAMPLE, extraPerYear: 10 })).toEqual({
			heading: HEADING,
			opening: 'The super from the extra amount does not reach what the super trail still owes before point ● C, so no payment from super is worked out.',
			payments: [],
			after: []
		});
	});

	it('the start in its three forms, each in full (the owner, 2026-11-26)', () => {
		const start = TEXT.results.payingOff.start;
		const at = { year: 2041, month: 10 };
		expect(start(at, 'sixty', FACTS)).toBe(
			'If you keep working, super can go toward the loan from 60 only through a transition-to-retirement (TTR) pension. The calculator assumes one starts in October 2041, the month you turn 60, with the super from the extra amount, and pays the most it can, 10% of its balance, on that day and on each 1 July, each payment going on the loan.'
		);
		expect(start(at, 'afterA', FACTS)).toBe(
			'If you keep working, super can go toward the loan from 60 only through a transition-to-retirement (TTR) pension. The calculator assumes one starts in October 2041, the month after point ● A, with the super from the extra amount, and pays the most it can, 10% of its balance, on that day and on each 1 July, each payment going on the loan.'
		);
		expect(start(at, 'afterUndrawnA', FACTS)).toBe(
			'If you keep working, super can go toward the loan from 60 only through a transition-to-retirement (TTR) pension. The calculator assumes one starts in October 2041, the month after the super from the extra amount reaches what the super trail still owes, with that super, and pays the most it can, 10% of its balance, on that day and on each 1 July, each payment going on the loan.'
		);
	});

	it('nothing followed: no part', () => {
		expect(words({ ...WORKED_EXAMPLE, extraPerYear: 0 })).toBeNull();
	});
});
