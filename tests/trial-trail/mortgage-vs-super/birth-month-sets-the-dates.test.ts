import { describe, it, expect } from 'vitest';
import { ageInMonths, birthdayMonth, runChart, startAgeMonths } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { simpleChart, simpleReadoutAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';

/**
 * The month of birth sets every date of the run that is an age (step 5k, the owner, 2026-11-10). A
 * birthday counts from the first of its month, so:
 *
 *   the age in a month    = the months from the birth month to that month;
 *   the shaded years      = from the month of the 60th birthday to the month of the 65th;
 *   the switch to prices  = the month of the 67th birthday, with no retirement age entered;
 *   youngest, 18          = the 18th birthday's month is this month or earlier;
 *   under 60 at the start = the 60th birthday's month is after this month.
 *
 * The worked example, born October 1981, from October 2026: 45 at the start, 60 in October 2041
 * (180 months on), 65 in October 2046 (240), 67 in October 2048.
 *
 * The same example born March 1981 is 45 and 7 months in October 2026: 60 in March 2041 (173 months
 * on), 65 in March 2046 (233), 67 in March 2048. The old field took "45" for both, and put the
 * March 1981 visitor's 60 seven months late.
 *
 * Since step 4 of the simple version (2026-11-19) the run goes to C, the loan's own end, and the
 * months of A, B and C come from the loan and the deposits alone: they do not move with the month of
 * birth. (Before step 4 this test also held the comparison, the break-even and the clearing at a
 * target age of 60, which went with those parts.)
 */
const OCTOBER_1981 = WORKED_EXAMPLE;
const MARCH_1981 = { ...WORKED_EXAMPLE, birthMonth: { year: 1981, month: 3 } };

function ran(inputs: typeof WORKED_EXAMPLE) {
	const outcome = runChart(inputs);
	if (!outcome.ok) throw new Error(`refused: ${JSON.stringify(outcome.problems)}`);
	return outcome.chart;
}

describe('The month of birth sets the dates', () => {
	it('an age in a month is the months since the birth month', () => {
		expect(ageInMonths({ year: 1981, month: 10 }, { year: 2026, month: 10 })).toBe(45 * 12);
		expect(ageInMonths({ year: 1981, month: 3 }, { year: 2026, month: 10 })).toBe(45 * 12 + 7);
		expect(ageInMonths({ year: 1981, month: 11 }, { year: 2026, month: 10 })).toBe(44 * 12 + 11);
		expect(startAgeMonths(MARCH_1981)).toBe(547);
	});

	it('a birthday falls in the birth month', () => {
		expect(birthdayMonth({ year: 1981, month: 3 }, 60)).toEqual({ year: 2041, month: 3 });
		expect(birthdayMonth({ year: 1981, month: 3 }, RULES_2026_27.unrestrictedAccessAge.value)).toEqual({ year: 2046, month: 3 });
	});

	it('born October 1981: shaded from 180 to 240 months on; the switch to prices in October 2048', () => {
		const chart = ran(OCTOBER_1981);
		expect(chart.months[0].date).toEqual({ year: 2026, month: 10 });
		expect(chart.assumedRetirementAge).toEqual({ age: 67, date: { year: 2048, month: 10 } });
		expect(simpleChart(chart, OCTOBER_1981).band).toEqual({ from: 180, to: 240 });
	});

	it('born March 1981: shaded from 173 to 233 months on; the switch to prices in March 2048', () => {
		const chart = ran(MARCH_1981);
		expect(chart.assumedRetirementAge).toEqual({ age: 67, date: { year: 2048, month: 3 } });
		expect(simpleChart(chart, MARCH_1981).band).toEqual({ from: 173, to: 233 });
	});

	it('A, B and C are in the same months whatever the month of birth', () => {
		const october = ran(OCTOBER_1981);
		const march = ran(MARCH_1981);
		expect(march.superCoversLoan).toEqual(october.superCoversLoan);
		expect(march.goal).toEqual(october.goal);
		expect(march.loanEnds).toEqual(october.loanEnds);
	});

	it('born March 1981: the chart names the age', () => {
		const chart = ran(MARCH_1981);
		expect(simpleReadoutAt(simpleChart(chart, MARCH_1981), 0)).toMatch(/^Age 45 and 7 months, today\./);
	});
});
