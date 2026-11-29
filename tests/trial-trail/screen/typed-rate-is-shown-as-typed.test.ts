import { describe, it, expect } from 'vitest';
import type { MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { headStartChart, headStartWords, simpleChart, simpleChartWords } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { asPercent, asRate, fieldSpec, show } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { percentTyped } from '$lib/trial-trail/mortgage-vs-super/screen/format.js';
import { aboutThisRun, assumptionRows, blankValues, payChange } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { example, ran, stringsIn } from '../lib/screen.js';

/**
 * The page shows the rate the visitor typed, everywhere (the plan, F52, item 1; step 3c's plan,
 * section C). Step 3a's sentences wrote every rate to one decimal place, so a super return typed
 * as 5.25% read "held at 5.3%" while the chart beside it read 5.25%.
 *
 * A rate is written with the decimal places it needs and no more: one, two or three. Three is all
 * the sums keep, so a rate typed with more is rounded to three in the sums and on the page alike.
 *
 * A super return under zero is written "a loss of 1.5%" in a sentence (the owner, 2026-10-12); in the
 * scenario line, since step 11 (the owner, 2026-11-23), "super losing 1.5% a year".
 *
 * Since step 4 of the simple version (2026-11-19) the rates are in the words under the chart: the
 * scenario line (loan rate, super return, wage growth) and the today's-dollars line (wage growth,
 * price growth). The headline card, the break-even block and the range panel that also wrote them
 * went with those parts.
 */

/** Every sentence the page builds for a run. */
function everySentence(inputs: MortgageVsSuperInputs): string[] {
	const { flags, chart } = ran(inputs);
	const values = blankValues();
	values.loanRate = asPercent(inputs.loanRate);
	values.superReturn = asPercent(inputs.superReturn);
	values.wageGrowth = asPercent(inputs.wageGrowth);
	values.priceGrowth = asPercent(inputs.priceGrowth);
	const head = headStartChart(chart);
	return stringsIn([
		describeChart(chart, inputs, 'own'),
		simpleChartWords(simpleChart(chart, inputs), null),
		payChange(chart, inputs),
		head ? headStartWords(head) : null,
		aboutThisRun(flags, chart),
		assumptionRows({ today: inputs.today, values, frequency: inputs.pay.frequency, salary: null }),
		(['loanRate', 'superReturn', 'wageGrowth', 'priceGrowth'] as const).map((id) => show(values[id]!, fieldSpec(id)))
	]);
}

describe('A rate is shown as the visitor typed it', () => {
	const typed = example({ superReturn: 0.0525, wageGrowth: 0.0325, loanRate: 0.0645 });
	const sentences = everySentence(typed);
	const page = sentences.join('\n');

	it('no sentence on the page rounds a typed rate to one decimal place', () => {
		// 5.25% rounded is 5.3%, 3.25% is 3.3%, 6.45% is 6.5%. A longer figure that only ends the
		// same way, such as 15.3%, is not one of them.
		const rounded = sentences.filter((sentence) => /(^|[^\d.])(5\.3|3\.3|6\.5)%/.test(sentence));
		expect(rounded).toEqual([]);
	});

	it('each typed rate is on the page as typed', () => {
		expect(page).toContain('5.25%');
		expect(page).toContain('3.25%');
		expect(page).toContain('6.45%');
	});

	it('the scenario line and the today\'s-dollars line', () => {
		const { chart } = ran(typed);
		const words = describeChart(chart, typed, 'own');
		expect(words.scenario).toContain('The figures assume a loan rate of 6.45%, a super return of 5.25% a year after fees and tax, and wages growing 3.25% a year.');
		expect(words.todaysDollars).toContain('each is brought back to today at 3.25% a year up to 67, and at 2.5% a year after 67.');
	});

	it('the field and the assumptions table', () => {
		expect(show(5.25, fieldSpec('superReturn'))).toBe('5.25%');
	});

	describe('one, two or three decimal places, as many as the rate needs', () => {
		it.each([
			[5.4, '5.4%'],
			[5, '5.0%'],
			[5.25, '5.25%'],
			[5.255, '5.255%'],
			[0.1, '0.1%'],
			[10, '10.0%'],
			[-1.5, '-1.5%'],
			[-1.25, '-1.25%']
		])('a field holding %s reads %s', (held, shown) => {
			expect(show(held, fieldSpec('superReturn'))).toBe(shown);
			expect(percentTyped(asRate(held))).toBe(shown);
		});

		it('a third decimal place is in every sentence', () => {
			const three = everySentence(example({ superReturn: 0.05255 })).join('\n');
			expect(three).toContain('a super return of 5.255% a year after fees and tax');
		});

		it('a rate typed with more than three places is rounded to three, in the sums and on the page alike', () => {
			expect(asRate(5.2555)).toBe(0.05256);
			expect(show(5.2555, fieldSpec('superReturn'))).toBe('5.256%');
			expect(percentTyped(asRate(5.2555))).toBe('5.256%');
		});
	});

	describe('a super return under zero', () => {
		it.each([
			[-0.015, '1.5%'],
			[-0.0125, '1.25%']
		])('%s reads "super losing %s a year" in the scenario line', (superReturn, loss) => {
			const inputs = example({ superReturn });
			const { chart } = ran(inputs);
			expect(describeChart(chart, inputs, 'own').scenario).toContain(`super losing ${loss} a year after fees and tax`);
		});
	});

	it('a rate with one decimal place reads as it always did', () => {
		const inputs = example();
		const { chart } = ran(inputs);
		const words = describeChart(chart, inputs, 'own');
		expect(words.scenario).toContain('a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year');
	});
});
