import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { charted } from '../lib/chart.js';

/**
 * Step 17 (F97 item 3): the payments from super are worked out beside the run, and change none of
 * its figures. The chart's super trail loan still runs on its normal repayments alone to C, and A,
 * B and C are as the chart tests and `chart-dots.ts` record them for the four examples.
 */
const RECORDED: [name: string, a: number, b: number, c: number][] = [
	['the first example', 178, 203, 299],
	['the second example', 31, 38, 143],
	['the third example', 174, 160, 299],
	['the fourth example', 217, 240, 299]
];

describe('Super paying the loan changes no other figure of the run', () => {
	it.each(RECORDED.map((row, n) => [...row, n] as const))('%s: A, B and C as recorded', (_name, a, b, c, n) => {
		const chart = charted(FOUR_EXAMPLES[n]);
		expect(chart.superCoversLoan!.row).toBe(a);
		expect(chart.goal!.row).toBe(b);
		expect(chart.loanEnds!.row).toBe(c);
		expect(chart.months).toHaveLength(c + 1);
		// The chart's loan is paid off by its repayments alone at C, never by the payments.
		expect(chart.months[c - 1].superTrail.loan.ofTheDay).toBeGreaterThan(0);
		expect(chart.months[c].superTrail.loan.ofTheDay).toBe(0);
	});

	it('the run carries one new field and nothing else changes shape', () => {
		const one = runChart(FOUR_EXAMPLES[0]);
		expect(one).toEqual(runChart(FOUR_EXAMPLES[0]));
		if (!one.ok) throw new Error('refused');
		const { superPaysLoan, ...rest } = one.chart;
		expect(superPaysLoan.kind).toBe('paid');
		expect(Object.keys(rest)).toEqual(['salary', 'repayment', 'takeHomeChange', 'years', 'months', 'superCoversLoan', 'goal', 'loanEnds', 'assumedRetirementAge']);
	});
});
