import { describe, it, expect } from 'vitest';
import { payCost, sacrificeFromPay } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { toCents } from '$lib/trial-trail/shared/money.js';
import type { PayFrequency } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { run } from '../lib/inputs.js';

/**
 * Working back from the amount spared and the run's own "out of each pay" figure are one sum, so
 * they cannot disagree (step 5b's plan, section 2). Across salaries from $30,000 to $250,000, both
 * pay frequencies and a salary sacrifice already in place: every before-tax amount found takes
 * exactly the amount spared out of each pay, to the cent; and a run with the lowest of them shows
 * that same amount as its per-pay change.
 */
describe('The amount spared, worked back, agrees with the run', () => {
	const rules = RULES_2026_27;
	const cases: { salary: number; existing: number; frequency: PayFrequency }[] = [
		{ salary: 30_000, existing: 0, frequency: 'monthly' },
		{ salary: 60_000, existing: 0, frequency: 'fortnightly' },
		{ salary: 99_939.96, existing: 0, frequency: 'monthly' },
		{ salary: 135_000, existing: 4_000, frequency: 'fortnightly' },
		{ salary: 250_000, existing: 0, frequency: 'monthly' }
	];
	const spares = [57.33, 123.45, 262.62, 400, 569.33, 777.77];

	for (const { salary, existing, frequency } of cases) {
		it(`$${salary} a year, $${existing} already sacrificed, paid ${frequency}`, () => {
			let insideTheRoom = 0;
			for (const spared of spares) {
				const found = sacrificeFromPay({ sparedPerPay: spared, salary, existingSacrificePerYear: existing, frequency }, rules);
				expect(found, `nothing fits ${spared}`).not.toBeNull();
				for (const amount of found!.matches) {
					expect(toCents(payCost({ salary, existingSacrificePerYear: existing, sacrificePerYear: amount, frequency }, rules)), `${amount} a year`).toBe(spared);
				}
				const { chart } = run({ salaryBeforeTax: salary, existingSacrificePerYear: existing, extraPerYear: found!.lowest, pay: { frequency } });
				// Inside the room the run uses the whole amount, so its per-pay change is the one spared.
				// Beyond it the run uses the room, and the page says so under the field.
				if (found!.lowest > chart.years[0].room) continue;
				insideTheRoom++;
				expect(chart.takeHomeChange.perPay, `run with ${found!.lowest}`).toBe(spared);
			}
			expect(insideTheRoom).toBeGreaterThanOrEqual(1);
		});
	}
});
