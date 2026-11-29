import { describe, it, expect } from 'vitest';
import { simpleChartWords } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { stringsIn } from '../lib/screen.js';
import { drawn } from '../lib/simple-chart.js';

/**
 * The simple chart's key, the first example (step 3c). "Still owed (dashed)" described both loans'
 * lines and now describes neither, so it is gone. In its place, one key line for each loan, each with
 * a sample drawn in the pattern and colour of the line it names: the component draws the sample from
 * the entry's `trail` and `pattern`, as it draws the line. The two solid lines come first, as
 * before. With no extra amount the key has only the super trail's loan
 * (`simple-chart-no-extra-amount.test.ts`).
 */
describe("The simple chart's key, the first example", () => {
	const { model } = drawn(WORKED_EXAMPLE);
	const key = simpleChartWords(model, null).key;
	const words = TEXT.charts.simple.key;

	it('four lines: the two solid lines, then each loan with its own pattern and colour', () => {
		expect(key).toEqual([
			{ id: 'superTested', trail: 'super', pattern: 'solid', label: words.superTested },
			{ id: 'offset', trail: 'offset', pattern: 'solid', label: words.offset },
			{ id: 'superLoan', trail: 'super', pattern: 'dashes', label: 'Super trail: still owed (dashes)' },
			{ id: 'offsetLoan', trail: 'offset', pattern: 'dots', label: 'Offset trail: still owed (dots)' }
		]);
	});

	it('each key line has the trail and the pattern of the line it names', () => {
		for (const entry of key) {
			const series = model.series.find((line) => line.id === entry.id)!;
			expect([entry.trail, entry.pattern]).toEqual([series.trail, series.pattern]);
		}
	});

	it('no "(dashed)" line, in the key or in the text file', () => {
		expect(key.some((entry) => entry.label.includes('(dashed)'))).toBe(false);
		expect(stringsIn(TEXT.charts.simple).some((text) => text.includes('(dashed)'))).toBe(false);
	});
});
