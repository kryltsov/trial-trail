import { describe, it, expect } from 'vitest';
import { headStartChart, headStartWords } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { payChange } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { example, LOW_PAY_RUN, NO_ROOM_RUN, ran } from '../lib/screen.js';

/**
 * Chart 1: from each $1,000 of the extra amount this year, what reaches super and what reaches
 * the offset. Its two figures are the sentence's own, from one function, so the chart and the
 * sentence above it cannot differ. The tax on each bar is what is left of the $1,000.
 *
 *   The worked example, a salary of $99,940: $850 reaches super ($150 contributions tax) and $680
 *   reaches the offset ($320 income tax and Medicare levy).
 *   A take-home pay of $1,500 a month: $850 and $980 ($20).
 */
describe('The head-start chart shows the sentence\'s figures', () => {
	it('the worked example: $850 and $680, and the tax on each', () => {
		const inputs = example();
		const result = ran(inputs).chart;
		const chart = headStartChart(result)!;
		expect(chart).toEqual({ financialYear: 2027, intoSuper: 850, superTax: 150, intoOffset: 680, offsetTax: 320 });
		expect(payChange(result, inputs)[0]).toBe('From each $1,000 of the extra amount this year, $850 reaches super and $680 reaches the offset.');
	});

	it('every word on it', () => {
		const words = headStartWords(headStartChart(ran(example()).chart)!);
		expect(words.title).toBe('From each $1,000 of the extra amount, 2026-27');
		expect(words.rows).toEqual([
			{ trail: 'super', name: 'Super trail', reaches: '$850 reaches super', tax: '$150 contributions tax' },
			{ trail: 'offset', name: 'Offset trail', reaches: '$680 reaches the offset', tax: '$320 income tax and Medicare levy' }
		]);
		expect(words.spoken).toBe(
			'From each $1,000 of the extra amount in 2026-27: $850 reaches super and $150 is contributions tax. $680 reaches the offset and $320 is income tax and Medicare levy.'
		);
		expect(words.table.columns).toEqual(['Trail', 'Before tax', 'Tax', 'Reaches the trail']);
		expect(words.table.rows).toEqual([
			['Super trail (contributions tax)', '$1,000', '$150', '$850'],
			['Offset trail (income tax and Medicare levy)', '$1,000', '$320', '$680']
		]);
	});

	it('a low income: the offset keeps more of the $1,000 than super does, and the chart shows that', () => {
		const chart = headStartChart(ran(LOW_PAY_RUN).chart)!;
		expect(chart.intoSuper).toBe(850);
		expect(chart.intoOffset).toBe(980);
		expect(chart.offsetTax).toBe(20);
	});

	it('each bar is $1,000 wide: what arrives and the tax always add up to it', () => {
		for (const inputs of [example(), LOW_PAY_RUN, example({ pay: { takeHome: 9_000, frequency: 'monthly' } })]) {
			const chart = headStartChart(ran(inputs).chart)!;
			expect(chart.intoSuper + chart.superTax).toBe(1000);
			expect(chart.intoOffset + chart.offsetTax).toBe(1000);
		}
	});

	it('left out when the first year tests nothing', () => {
		expect(headStartChart(ran(NO_ROOM_RUN).chart)).toBeNull();
		expect(headStartChart(ran(example({ extraPerYear: 0 })).chart)).toBeNull();
	});
});
