import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { inputs } from '../lib/inputs.js';

/**
 * A salary typed in place of take-home pay (the plan, F61 item 12). The page's salary form asks for
 * no take-home pay, so the engine runs from the salary and how often the visitor is paid. How often
 * is still needed: what the extra amount takes out of each pay is worked out per pay.
 *
 * The base inputs already carry a salary of $80,000 beside a take-home pay, and a typed salary
 * wins over the one worked back, so leaving the take-home pay out must change no figure.
 */
describe('A salary entered without a take-home pay', () => {
	const withTakeHome = runChart(inputs());
	const withoutTakeHome = runChart(inputs({ pay: { frequency: 'monthly' } as never }));

	it('runs, using the salary entered', () => {
		expect(withoutTakeHome.ok).toBe(true);
		if (!withoutTakeHome.ok) return;
		expect(withoutTakeHome.chart.salary).toEqual({ lowest: null, highest: null, used: 80_000 });
		expect(withoutTakeHome.flags.some((flag) => flag.code === 'SALARY_BAND')).toBe(false);
	});

	it('gives the same figures as the same run with a take-home pay given too', () => {
		if (!withTakeHome.ok || !withoutTakeHome.ok) throw new Error('a run was refused');
		expect(withoutTakeHome.chart.years).toEqual(withTakeHome.chart.years);
		expect(withoutTakeHome.chart.months).toEqual(withTakeHome.chart.months);
		expect(withoutTakeHome.chart.takeHomeChange).toEqual(withTakeHome.chart.takeHomeChange);
	});

	it('with neither a salary nor a take-home pay, the pay is missing', () => {
		const outcome = runChart(inputs({ pay: { frequency: 'monthly' } as never, salaryBeforeTax: undefined }));
		expect(outcome.ok).toBe(false);
		if (outcome.ok) return;
		expect(outcome.problems).toContainEqual({ code: 'INPUT_MISSING', field: 'pay' });
	});

	it('with a salary but no frequency, the pay is still missing', () => {
		const outcome = runChart(inputs({ pay: {} as never }));
		expect(outcome.ok).toBe(false);
		if (outcome.ok) return;
		expect(outcome.problems).toContainEqual({ code: 'INPUT_MISSING', field: 'pay' });
	});

	it('a take-home pay that is given is still checked', () => {
		const outcome = runChart(inputs({ pay: { takeHome: -5, frequency: 'monthly' } }));
		expect(outcome.ok).toBe(false);
		if (outcome.ok) return;
		expect(outcome.problems).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'pay' });
	});
});
