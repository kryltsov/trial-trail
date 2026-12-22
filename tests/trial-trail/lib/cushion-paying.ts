import type { ChartRun, CushionPaysLoan, MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { dollars } from '$lib/trial-trail/mortgage-vs-super/screen/format.js';
import { cushionPayingOffWords, type CushionPayingOffWords } from '$lib/trial-trail/mortgage-vs-super/screen/paying-off.js';
import { charted } from './chart.js';
import { EXAMPLE_SALARY, workOut, workOutPayments } from './cushion.js';
import { exampleWith, OFFSET_ALONE, PAID_OFF_WITH_CUSHION, SUPER_ALONE } from './cushion-screen.js';

/**
 * "Paying off the cushion trail's loan" for its tests: the part a run gets, the sentences every case
 * shares, and the runs, one for each way the part can read.
 */
export const HEADING = "Paying off the cushion trail's loan";
export const CHART_NOTE = "The chart does not show these payments: its cushion trail's broken line is the loan with no payment from super, up to point \u25CF B.";
export const TODAYS = "These amounts are in today's dollars, worked out as above.";
export const dDrawnIn = (month: string) =>
	`Point \u25CF D, ${month}, is the month the money in the offset and the super from the extra amount would together be enough to pay off this loan. It is not the month the loan is paid off.`;
export const dAfterB = (month: string) =>
	`The money in the offset and the super from the extra amount together reach what the cushion trail still owes in ${month}, after point \u25CF B, so the chart has no point \u25CF D. That is not the month the loan is paid off.`;
export const startAt = (month: string, from: string) =>
	`If you keep working, super can go toward the loan from 60 only through a transition-to-retirement (TTR) pension. The calculator assumes one starts in ${month}, ${from}, with the super from the extra amount, and pays the most it can, 10% of its balance, on that day and on each 1 July, each payment going on the loan. The cushion stays in the offset until it covers what is left.`;
export const otherWay = (payment: string, month: string, offset: string) =>
	`If you retire or leave a job then instead, the super built up to that day can be taken in any amount: one payment of ${payment} in ${month}, with the ${offset} in the offset, could pay off what the cushion trail still owes.`;

/** The part, failing loudly when the run has none. */
export function paying(inputs: MortgageVsSuperInputs, run: ChartRun = charted(inputs)): CushionPayingOffWords {
	const part = cushionPayingOffWords(run, inputs);
	if (part === null) throw new Error('The run has no such part');
	return part;
}

/** Every sentence of a part, in order. */
export const sentencesOf = (part: CushionPayingOffWords): string[] => [...(part.point === null ? [] : [part.point]), part.opening, ...part.payments, ...part.after];

/** A run with made-up payments in place of the engine's, for the cases no figures reach. */
export function withPays(inputs: MortgageVsSuperInputs, change: (pays: Extract<CushionPaysLoan, { kind: 'paid' }>) => CushionPaysLoan): ChartRun {
	const run = charted(inputs);
	const trail = run.cushionTrail!;
	if (trail.superPaysLoan.kind !== 'paid') throw new Error('Start from a run that super pays');
	return { ...run, cushionTrail: { ...trail, superPaysLoan: change(trail.superPaysLoan) } };
}

/** The payments and what the cushion pays, in today's dollars, by the arithmetic that never calls the engine (`cushion.ts`). */
export function byHand(inputs: MortgageVsSuperInputs): { payments: string[]; at65: string | null; fromOffset: string } {
	const worked = workOut(inputs, EXAMPLE_SALARY, inputs.cushion!);
	const by = workOutPayments(worked, inputs);
	const today = (amount: number, row: number) => dollars(amount / worked.months[row].todays);
	return {
		payments: by.payments.map(([row, amount]) => today(amount, row - 1)),
		at65: by.at65 && today(by.at65[1], by.at65[0] - 1),
		fromOffset: today(by.paidOff.fromOffset, by.paidOff.by === 'payment' ? by.paidOff.row - 1 : by.paidOff.row)
	};
}

const born = (year: number, month: number) => ({ birthMonth: { year, month } });

/** The runs, each named for what happens in it. */
export const PAYING = {
	byRepayments: exampleWith(1, { cushion: 50_000 }),
	dAfterB: exampleWith(3, { cushion: 20_000 }),
	fromSixty: exampleWith(3, { cushion: 50_000 }),
	at65: exampleWith(4, { cushion: 50_000 }),
	startAfter65: exampleWith(1, { extraPerYear: 2_000, cushion: 5_000 }),
	offsetFirst: exampleWith(2, { cushion: 20_000 }),
	offsetFirstAt60: exampleWith(1, { ...born(1986, 4), loanBalance: 30_000, loanYearsLeft: 20, extraPerYear: 1_000, cushion: 500 }),
	offsetAtD: OFFSET_ALONE,
	offsetAtUndrawnD: exampleWith(1, { ...born(1974, 10), loanBalance: 20_000, loanYearsLeft: 12, extraPerYear: 10_000, cushion: 500, loanRate: 0.02, superReturn: -0.5, wageGrowth: 0.1 }),
	loanEnds: SUPER_ALONE,
	loanEndsAt60: exampleWith(1, { ...born(1968, 10), loanBalance: 30_000, loanYearsLeft: 2, extraPerYear: 18_000, cushion: 1_000, loanRate: 0, superReturn: -0.3, wageGrowth: 0.1 }),
	noGoal: PAID_OFF_WITH_CUSHION,
	noPaymentAfter65: exampleWith(1, { ...born(1976, 4), loanBalance: 10_000, loanYearsLeft: 20, extraPerYear: 1_000, cushion: 500, loanRate: 0, superReturn: -0.5 }),
	noPaymentBefore65: exampleWith(1, { ...born(1990, 7), loanBalance: 20_000, loanYearsLeft: 30, extraPerYear: 2_000, cushion: 1_000, loanRate: 0, superReturn: -0.3, wageGrowth: 0.1 }),
	underADollar: exampleWith(1, { ...born(1978, 4), loanBalance: 2_000, loanYearsLeft: 16, extraPerYear: 5_000, cushion: 100, loanRate: 0.02, superReturn: -0.5, wageGrowth: 0.1 }),
	at65ThenRepayments: exampleWith(1, { ...born(1970, 10), loanBalance: 5_000, loanYearsLeft: 20, extraPerYear: 18_000, cushion: 1_000, loanRate: 0.1, superReturn: -0.3, wageGrowth: 0.1 }),
	nothingLeft: exampleWith(1, { ...born(1970, 10), loanBalance: 60_000, loanYearsLeft: 8, extraPerYear: 1_000, cushion: 100, loanRate: 0.06, superReturn: -0.3, wageGrowth: 0 })
} satisfies Record<string, MortgageVsSuperInputs>;
