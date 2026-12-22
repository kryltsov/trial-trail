import { describe, it, expect } from 'vitest';
import { cushionPayingOffWords, payingOffWords } from '$lib/trial-trail/mortgage-vs-super/screen/paying-off.js';
import { headStartChart, headStartCushion, headStartWords } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { aboutThisRun, payChange } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { exampleWith } from '../lib/cushion-screen.js';
import { LOW_PAY_RUN, ran } from '../lib/screen.js';

/**
 * With the cushion blank or $0, every sentence worked out from the visitor's figures under the chart's
 * lines is the one of a run that never had a cushion, and none names it: paying off, the pay part, the
 * $1,000 chart and the notes. The words themselves are pinned by the tests written before the cushion.
 */
describe('A blank or $0 cushion keeps every sentence worked out from the figures', () => {
	const said = (inputs: Parameters<typeof ran>[0]) => {
		const { chart, flags } = ran(inputs);
		const head = headStartChart(chart);
		return [payingOffWords(chart, inputs), cushionPayingOffWords(chart, inputs), payChange(chart, inputs), head && headStartWords(head), headStartCushion(chart), aboutThisRun(flags, chart)];
	};

	it.each([
		['example 1', exampleWith(1, {})],
		['example 2, over the cap', exampleWith(2, {})],
		['example 3', exampleWith(3, {})],
		['example 4', exampleWith(4, {})],
		['a low pay, with its notes', LOW_PAY_RUN]
	])('%s', (_name, inputs) => {
		const { cushion: _none, ...plain } = inputs;
		const before = said(plain);
		expect(said({ ...plain, cushion: 0 })).toEqual(before);
		expect(JSON.stringify(before)).not.toMatch(/cushion|all three trails|every trail/i);
		expect(JSON.stringify(before)).toContain('the same in both trails');
	});
});
