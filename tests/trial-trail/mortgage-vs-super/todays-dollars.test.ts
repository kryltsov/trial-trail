import { describe, it } from 'vitest';
import { todaysDollars } from '$lib/trial-trail/shared/money.js';
import { run, tr09 } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * Today's dollars (ASIC Instrument 2022/603, section 4, "present value"). Up to the assumed
 * retirement age (the switch) an amount is divided by (1 + r) for each year; after it, by (1 + s)
 * for each later year. A part year is months / 12, used as the power. Here r (wage growth) is 3.7%
 * and s (prices) is 2.5%.
 *
 *   $100,000 at a switch 24 months away:    100,000 / 1.037^2          = $92,991.34
 *   $100,000 at 30 months, switch at 36:    100,000 / 1.037^2.5        = $91,317.31
 *   TR-09's loan after 24 months, at 60:    274,159.17 / 1.037^2       = $254,944.28
 *   $22,023.64 4 months after a switch 24 months away (28 months from the start):
 *     22,023.64 / (1.037^2 x 1.025^(4/12)) = 22,023.64 / (1.075369 x 1.008265) = $20,312.20
 *
 * Since step 4 of the simple version the switch is the visitor's retirement age, or 67; TR-09's run
 * enters none, so 24 months on is before its switch. (The TTR draws this test also converted went
 * with the clearing.)
 */
describe("Today's dollars", () => {
	const rates = { wageGrowth: 0.037, priceGrowth: 0.025 };

	it('$100,000 at a switch 24 months away is $92,991.34', () => {
		expectCents(todaysDollars(100_000, { monthsFromStart: 24, monthsToSwitch: 24, ...rates }), 92_991.34);
	});

	it('$100,000 at 30 months, before a switch at 36, is $91,317.31', () => {
		expectCents(todaysDollars(100_000, { monthsFromStart: 30, monthsToSwitch: 36, ...rates }), 91_317.31);
	});

	it('an amount dated today is unchanged', () => {
		expectCents(todaysDollars(100_000, { monthsFromStart: 0, monthsToSwitch: 24, ...rates }), 100_000);
	});

	it('an amount 4 months after a switch 24 months away uses prices for the 4 months: $22,023.64 is $20,312.20', () => {
		expectCents(todaysDollars(22_023.64, { monthsFromStart: 28, monthsToSwitch: 24, ...rates }), 20_312.2);
	});

	const { chart } = run(tr09());

	it("a run: TR-09's loan of $274,159.17 after 24 months is $254,944.28 in today's dollars", () => {
		const loan = chart.months[23].superTrail.loan;
		expectCents(loan.ofTheDay, 274_159.17);
		expectCents(loan.today, 254_944.28);
	});
});
