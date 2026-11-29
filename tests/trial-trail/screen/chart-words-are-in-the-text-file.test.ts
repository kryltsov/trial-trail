import { describe, it, expect } from 'vitest';
import { headStartChart, headStartWords, simpleChart, simpleChartWords, simpleReadoutAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { CAPPED_RUN, example, GOAL_RUN, LOW_PAY_RUN, PAID_OFF_RUN, ran, screenSource, SHORT_RUN, stringsIn } from '../lib/screen.js';

/**
 * A chart is something a visitor reads, as much as a sentence is (the plan, section 11, first
 * row). So every word on a chart is in `text.ts`, where the owner approved it, and none of them is
 * a word of advice. The two tests step 3a wrote read every screen file's source, the new chart
 * files included. This one reads the words as a visitor gets them: built for real runs. Since
 * step 4 of the simple version the charts are the $1,000 chart and the simple chart, with its words.
 */
const BARRED = /\b(recommend\w*|should|better|best|wins?|winner|winning|worth it|tax effective|guaranteed?)\b/i;
const DASHES = new RegExp(`[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`);

const RUNS = [example(), GOAL_RUN, CAPPED_RUN, SHORT_RUN, LOW_PAY_RUN, PAID_OFF_RUN, example({ loanRate: 0.072 }), example({ superReturn: 0.01 }), example({ retirementAge: 65 })];

function wordsFor(inputs: (typeof RUNS)[number]): string[] {
	const { chart } = ran(inputs);
	const words: unknown[] = [];
	const head = headStartChart(chart);
	if (head) words.push(headStartWords(head));
	// Since step 4 of the simple version: the one chart of the run, with the words under it.
	const model = simpleChart(chart, inputs);
	words.push(simpleChartWords(model, null));
	for (const index of [0, 1, Math.floor(model.months / 2), model.months, ...model.markers.map((marker) => marker.index)]) words.push(simpleReadoutAt(model, index));
	words.push(describeChart(chart, inputs, 'own'));
	return stringsIn(words);
}

describe('Every word on a chart is an approved word, and none is a word of advice', () => {
	const built = RUNS.flatMap(wordsFor);
	const fixed = stringsIn(TEXT.charts);

	it('the charts have their words', () => {
		expect(built.length).toBeGreaterThan(100);
		// The $1,000 chart keeps its table; the old charts' words went with them in step 4.
		expect(fixed).toContain('The same figures as a table');
		expect(fixed).not.toContain('Hide the result across low, baseline and high rates');
	});

	it('no barred word', () => {
		for (const text of [...built, ...fixed]) expect(BARRED.exec(text)?.[0], text).toBeUndefined();
	});

	it('no em dash or en dash', () => {
		for (const text of [...built, ...fixed]) expect(DASHES.test(text), text).toBe(false);
	});

	it('no fund, lender or product is named', () => {
		for (const text of [...built, ...fixed]) expect(/\b(bank|lender|fund's|ETF|Betashares)\b/i.exec(text)?.[0], text).toBeUndefined();
	});

	it('the "Chart to come" places are gone', () => {
		expect(screenSource('text.ts')).not.toContain('Chart to come');
		expect(screenSource('Results.svelte')).not.toContain('ChartPlace');
	});

	it('the chart models hold no sentence of their own: each comes from text.ts', () => {
		// A string literal with two words and a space is a sentence in the making.
		const source = screenSource('chart-models.ts')
			.replace(/\/\*[\s\S]*?\*\//g, '')
			.replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
		const literals = [...source.matchAll(/'([^'\n]*)'|`([^`\n]*)`/g)].map((m) => m[1] ?? m[2]).filter((text) => /[A-Za-z]{3,} [A-Za-z]{3,}/.test(text));
		expect(literals).toEqual([]);
	});
});
