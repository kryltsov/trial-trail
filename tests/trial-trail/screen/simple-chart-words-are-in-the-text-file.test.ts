import { describe, it, expect } from 'vitest';
import { simpleChartWords, simpleReadoutAt, type SimpleChartModel } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { stringsIn } from '../lib/screen.js';
import { drawn } from '../lib/simple-chart.js';

/**
 * Every word on the simple chart (step 3) is in `text.ts`, typed once, as the owner approved it in
 * step 3's plan: the key (its two loan lines replaced in step 3c), the across axis of an example, the four line names of the hover line and
 * the table, the hover line itself and the slider's name. Nothing else is new: the up axis, "Your
 * age", the read hint, the table fold and "This is the month marked A." (since step 6 of the simple
 * version "This is point ● A.") are the old charts' words.
 * None is a word of advice or ranks a trail, and none has an em or en dash. Since step 4 there is
 * no table under the chart, and an example's slider is named by its place among the four (NEW).
 *
 * The hover line at A in the first example (index 179) is worked from the chart run's own figures at
 * row 178: super from the extra amount $165,809.45, super trail owes $164,727.61, offset $74,448.41,
 * offset trail owes $128,141.08, each written to the dollar.
 */
const BARRED = /\b(recommend\w*|should|better|best|wins?|winner|better off|earlier|sooner)\b/i;
const DASHES = new RegExp(`[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`);

const EDGES = [
	{ ...WORKED_EXAMPLE, extraPerYear: 0 },
	{ ...WORKED_EXAMPLE, loanBalance: 100_000, loanYearsLeft: 1 },
	{ ...WORKED_EXAMPLE, loanBalance: 100_000, loanYearsLeft: 5, extraPerYear: 1_000 }
];

function everyWord(model: SimpleChartModel, example: number | null): string[] {
	const readouts = [0, 1, Math.floor(model.months / 2), model.months, ...model.markers.map((marker) => marker.index)].map((index) => simpleReadoutAt(model, index));
	return stringsIn([simpleChartWords(model, example), readouts]);
}

describe('Every word on the simple chart is in text.ts', () => {
	const built = [...exampleCharts().flatMap((chart, n) => [...everyWord(chart.model, n), ...stringsIn(chart.description)]), ...EDGES.flatMap((inputs) => everyWord(drawn(inputs).model, null))];
	const fixed = stringsIn(TEXT.charts.simple);

	it('the new words, as approved', () => {
		const words = TEXT.charts.simple;
		expect(words.key).toEqual({
			superTested: 'Super trail: super from the extra amount',
			offset: 'Offset trail: money in the offset',
			superLoan: 'Super trail: still owed (dashes)',
			offsetLoan: 'Offset trail: still owed (dots)'
		});
		expect(words.age).toBe('Age');
		expect(words.lines).toEqual({
			superTested: 'Super from the extra amount',
			superLoan: 'Super trail still owes',
			offset: 'Money in the offset',
			offsetLoan: 'Offset trail still owes'
		});
		expect(words.readName).toBe('Month read on the chart');
		expect(words.exampleReadName(2, 4)).toBe('Month read on the chart, example 2 of 4');
	});

	it('the hover line at A in the first example', () => {
		const first = exampleCharts()[0].model;
		expect(simpleReadoutAt(first, 179)).toBe(
			'Age 59 and 11 months. Super from the extra amount $165,809. Super trail still owes $164,728. Money in the offset $74,448. Offset trail still owes $128,141. This is point ● A.'
		);
	});

	it("after B, only the super trail's loan is read", () => {
		const first = exampleCharts()[0].model;
		expect(simpleReadoutAt(first, 240)).toMatch(/^Age 65\. Super trail still owes \$[\d,]+\.$/);
	});

	it('the words around the chart are the old charts\' own', () => {
		const yours = simpleChartWords(drawn(WORKED_EXAMPLE).model, null);
		const common = TEXT.charts.common;
		expect([yours.yAxis, yours.xAxis, yours.hint, yours.readName]).toEqual([common.todaysDollars, common.yourAge, common.readHint, TEXT.charts.simple.readName]);
		const theirs = simpleChartWords(exampleCharts()[0].model, 0);
		expect([theirs.xAxis, theirs.readName]).toEqual([TEXT.charts.simple.age, 'Month read on the chart, example 1 of 4']);
	});

	it('no barred word', () => {
		expect(built.length).toBeGreaterThan(100);
		for (const text of [...built, ...fixed]) expect(BARRED.exec(text)?.[0], text).toBeUndefined();
	});

	it('no em dash or en dash', () => {
		for (const text of [...built, ...fixed]) expect(DASHES.test(text), text).toBe(false);
	});
});
