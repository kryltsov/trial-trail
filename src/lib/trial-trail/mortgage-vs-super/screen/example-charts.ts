import { runChart } from '../index.js';
import type { ChartOutcome, MortgageVsSuperInputs } from '../types.js';
import { simpleChart, type SimpleChartModel } from './chart-models.js';
import { describeChart, type ChartDescription } from './description.js';
import { FOUR_EXAMPLES } from './examples.js';

/** An example's chart, with the words under it (step 4 of the simple version). */
export interface ExampleChart {
	model: SimpleChartModel;
	description: ChartDescription;
}

/** An example's inputs and its engine run (step 5 of the simple version: the walk draws its results). */
export interface ExampleRun {
	inputs: MortgageVsSuperInputs;
	outcome: Extract<ChartOutcome, { ok: true }>;
}

let runs: ExampleRun[] | undefined;
let examples: ExampleChart[] | undefined;

/**
 * The four examples (`FOUR_EXAMPLES`) run through the engine, each with no retirement age, so today's
 * dollars switch at 67. Worked out once, the first time they are asked for, from each example's own
 * month; a refused example is thrown. The four charts and the walk share these runs.
 */
export function exampleRuns(): ExampleRun[] {
	runs ??= FOUR_EXAMPLES.map((inputs) => {
		const outcome = runChart(inputs);
		// A refused example is a fault in the examples, not the visitor's: its problem codes are thrown.
		if (!outcome.ok) throw new Error(outcome.problems.map((problem) => problem.code).join(', '));
		return { inputs, outcome };
	});
	return runs;
}

/** The four examples' charts, with the words under each. */
export function exampleCharts(): ExampleChart[] {
	examples ??= exampleRuns().map(({ inputs, outcome }, n) => ({ model: simpleChart(outcome.chart, inputs), description: describeChart(outcome.chart, inputs, { example: n }) }));
	return examples;
}
