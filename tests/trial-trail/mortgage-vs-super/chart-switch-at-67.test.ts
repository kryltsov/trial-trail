import { describe, it, expect } from 'vitest';
import { assumedRetirementAge } from '$lib/trial-trail/mortgage-vs-super/chart.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { charted } from '../lib/chart.js';

/**
 * With no retirement age entered, today's dollars switch at 67: Instrument 2022/603, section 4,
 * "assumed retirement age", paragraph (b)(ii)(A), for a person under 67. (b)(ii)(B), a person 67 or
 * over, cannot arise: the input checks refuse anyone 60 or over in the start month.
 *
 * The first example (born October 1981, from October 2026) is 67 in October 2048, 264 months on.
 * r is 3.7% and s 2.5%. A month's figure is dated at its end, so row m is m + 1 months on.
 * Worked out by hand:
 *   B, row 203, 204 months on, before the switch: of the day / 1.037^(204/12) = / 1.037^17
 *   Row 298, 299 months on, 35 after the switch: of the day / (1.037^22 x 1.025^(35/12))
 * Both figures in a row are already rounded to the cent, so they can sit a cent apart.
 */
describe("Today's dollars switch at 67 when no retirement age is entered", () => {
	const chart = charted(WORKED_EXAMPLE);

	it('67 is a rule in the rules file, with the instrument as its source', () => {
		const rule = RULES_2026_27.assumedRetirementAge;
		expect(rule.value).toBe(67);
		expect(rule.source).toContain('Instrument 2022/603');
		expect(rule.source).toContain('section 4, "assumed retirement age"');
		expect(assumedRetirementAge(null, RULES_2026_27)).toBe(67);
	});

	it('the switch is the 67th-birthday month, October 2048', () => {
		expect(chart.assumedRetirementAge).toEqual({ age: 67, date: { year: 2048, month: 10 } });
	});

	it('before the switch, wage growth alone: B owed of the day / 1.037^17', () => {
		const owed = chart.months[203].offsetTrail.loan;
		expect(Math.abs(owed.today - owed.ofTheDay / Math.pow(1.037, 17))).toBeLessThan(0.011);
	});

	it('after it, prices for the months past 67: row 298 of the day / (1.037^22 x 1.025^(35/12))', () => {
		const owed = chart.months[298].superTrail.loan;
		expect(owed.ofTheDay).toBeGreaterThan(0);
		expect(Math.abs(owed.today - owed.ofTheDay / (Math.pow(1.037, 22) * Math.pow(1.025, 35 / 12)))).toBeLessThan(0.011);
	});

	it('an entered retirement age of 67 gives the same run as none', () => {
		expect(charted({ ...WORKED_EXAMPLE, retirementAge: 67 })).toEqual(chart);
	});
});
