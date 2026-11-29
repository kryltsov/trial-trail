import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import type { AsEntered, ChartRun, MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';

/**
 * The simple version's run (`runChart`, the design's "Engine changes"), for the chart tests. With
 * no retirement age given, today's dollars switch at 67.
 */

/** The chart's run, failing loudly if the inputs were refused. */
export function charted(entered: AsEntered<MortgageVsSuperInputs>): ChartRun {
	const outcome = runChart(entered);
	if (!outcome.ok) throw new Error(`The chart's run was refused: ${JSON.stringify(outcome.problems)}`);
	return outcome.chart;
}
