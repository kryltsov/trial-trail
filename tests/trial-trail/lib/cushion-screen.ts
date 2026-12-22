import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import type { MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { simpleChart, type SimpleChartModel } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { describeChart, type ChartDescription, type LineId } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { asPercent } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { blankValues, type Entry } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';

/**
 * The third trail on the screen: one of the four examples with a cushion (and anything else a
 * scenario changes), its chart, and the words under it.
 */
export interface OnScreen {
	inputs: MortgageVsSuperInputs;
	model: SimpleChartModel;
	said: ChartDescription;
	/** One line's words, or null when the chart has no such line. */
	line: (id: LineId) => string | null;
	ids: LineId[];
}

/** `n` is the example's number, 1 to 4. */
export function exampleWith(n: 1 | 2 | 3 | 4, over: Partial<MortgageVsSuperInputs>): MortgageVsSuperInputs {
	return { ...FOUR_EXAMPLES[n - 1], ...over };
}

export function onScreen(inputs: MortgageVsSuperInputs): OnScreen {
	const outcome = runChart(inputs);
	if (!outcome.ok) throw new Error(`The run was refused: ${JSON.stringify(outcome.problems)}`);
	const said = describeChart(outcome.chart, inputs, 'own');
	return {
		inputs,
		model: simpleChart(outcome.chart, inputs),
		said,
		line: (id) => said.lines.find((line) => line.id === id)?.text ?? null,
		ids: said.lines.map((line) => line.id)
	};
}

/** The offset alone covers the loan at point D: a small, short loan and super losing 10% a year. */
export const OFFSET_ALONE = exampleWith(1, { loanBalance: 60_000, loanYearsLeft: 3, extraPerYear: 1_000, superReturn: -0.1, cushion: 2_000 });
/** The super alone covers the loan at point D: a small loan and a small cushion. */
export const SUPER_ALONE = exampleWith(1, { loanBalance: 100_000, loanYearsLeft: 5, extraPerYear: 1_000, cushion: 500 });
/** Each alone would cover the loan at point D. */
export const EACH_ALONE = exampleWith(1, { loanBalance: 60_000, loanYearsLeft: 5, extraPerYear: 500, cushion: 1_000 });
/** The loan is paid off by its own repayments before anything reaches it. */
export const PAID_OFF_WITH_CUSHION = exampleWith(1, { loanBalance: 100_000, loanYearsLeft: 1, cushion: 2_000 });

/** What the page holds for the first example, with this figure in the cushion's field. */
export function entryWith(cushion: number | null): Entry {
	const x = FOUR_EXAMPLES[0];
	return {
		today: x.today,
		birthMonth: { ...x.birthMonth },
		values: {
			...blankValues(),
			takeHome: x.pay.takeHome!,
			existingSacrificePerYear: x.existingSacrificePerYear,
			loanBalance: x.loanBalance,
			loanYearsLeft: x.loanYearsLeft,
			extraPerYear: x.extraPerYear,
			cushion,
			loanRate: asPercent(x.loanRate),
			superReturn: asPercent(x.superReturn),
			wageGrowth: asPercent(x.wageGrowth),
			priceGrowth: asPercent(x.priceGrowth)
		},
		frequency: x.pay.frequency,
		salary: null,
		extraForm: 'year'
	};
}
