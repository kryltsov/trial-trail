import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { inputs } from '../lib/inputs.js';

/**
 * The same inputs always give the same result. "Today" is an input, so nothing about a run
 * depends on when it is made. (ASIC's condition 7(1)(i): a kept copy must be able to reproduce
 * each use.)
 */
describe('The same inputs give the same result', () => {
	it('two runs of the same inputs are equal in every field', () => {
		expect(runChart(inputs())).toEqual(runChart(inputs()));
	});

	it('a run does not change the inputs it was handed', () => {
		const given = inputs();
		const before = JSON.stringify(given);
		runChart(given);
		expect(JSON.stringify(given)).toBe(before);
	});

	it('every dollar figure in the result is in whole cents', () => {
		const outcome = runChart(inputs({ wageGrowth: 0.037 }));
		if (!outcome.ok) throw new Error('refused');
		const stray: string[] = [];
		const walk = (value: unknown, path: string) => {
			if (typeof value === 'number') {
				// The rows, ages and years are whole numbers, so every number is checked as dollars.
				if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-6) stray.push(`${path} = ${value}`);
			} else if (value && typeof value === 'object') {
				for (const [key, inner] of Object.entries(value)) walk(inner, `${path}.${key}`);
			}
		};
		walk(outcome.chart, 'chart');
		expect(stray).toEqual([]);
	});
});
