import { describe, it, expect } from 'vitest';
import { startAgeMonths } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { chartIndex } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { exampleCharts, exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { dDrawn } from '$lib/trial-trail/mortgage-vs-super/screen/drawn.js';
import { dollars } from '$lib/trial-trail/mortgage-vs-super/screen/format.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { ageAfter } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { cushionOf } from '../lib/cushion.js';

/** The fifth example's one sentence, each claim checked against its run. */
describe('"What it shows" is true of Example 5', () => {
	const { inputs, outcome } = exampleRuns()[4];
	const run = outcome.chart;

	it('the sentence, the last of five, under its own chart', () => {
		const shows = TEXT.charts.simple.describe.shows(FACTS);
		expect(shows).toHaveLength(5);
		expect(shows[4]).toBe(
			'Example 1 with an offset cushion of $50,000, and nothing else changed. The cushion is full at 51 and 7 months. With these figures point ● D comes after point ● A and before point ● B; with other figures the order can differ.'
		);
		expect(exampleCharts()[4].description.shows).toBe(shows[4]);
		expect(shows[4]).toContain(`an offset cushion of ${dollars(inputs.cushion!)},`);
	});

	it('the cushion is full at 51 and 7 months', () => {
		expect(ageAfter(startAgeMonths(inputs), chartIndex(cushionOf(run).cushionFull!))).toEqual({ years: 51, months: 7 });
	});

	it('D comes after A and before B', () => {
		const d = dDrawn(run)!;
		expect(d.row).toBeGreaterThan(run.superCoversLoan!.row);
		expect(d.row).toBeLessThan(run.goal!.row);
	});
});
