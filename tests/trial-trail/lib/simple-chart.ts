import { simpleChart, type SimpleChartModel, type SimpleSeriesId } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import type { ChartRun, MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { charted } from './chart.js';

/**
 * The simple version's chart (step 3), for the screen tests: an example run with the target age
 * left blank (today's dollars switch at 67), and the chart drawn from it.
 */
export function drawn(inputs: MortgageVsSuperInputs): { run: ChartRun; model: SimpleChartModel } {
	const run = charted(inputs);
	return { run, model: simpleChart(run, inputs) };
}

/** One line of the chart, failing loudly when it is not drawn. */
export function lineOf(model: SimpleChartModel, id: SimpleSeriesId): number[] {
	const series = model.series.find((entry) => entry.id === id);
	if (!series) throw new Error(`no ${id} line`);
	return series.values;
}
