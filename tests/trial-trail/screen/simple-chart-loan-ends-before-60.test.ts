import { describe, it, expect } from 'vitest';
import { ageAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { drawn, lineOf } from '../lib/simple-chart.js';

/**
 * The simple chart where the loan ends before 60 (step 3b): the first example with $100,000 owing,
 * 5 years left and $1,000 a year, no target age entered. C is September 2031 (row 59, index 60),
 * at 50; the visitor is not 60 until October 2041. The chart ends at C (the owner, 2026-11-17): 60
 * months, from 45 to 50. The super trail's dashed line reaches $0 at C, the chart's last point, so
 * there is no flat stretch at $0. The band would start at 60, after the chart's end, so the model
 * draws none: no new rule, the band is null whenever it would start at or after the end.
 */
describe('The simple chart: the loan ends before 60', () => {
	const { model } = drawn({ ...WORKED_EXAMPLE, loanBalance: 100_000, loanYearsLeft: 5, extraPerYear: 1_000 });

	it('the chart ends at C: 60 months, at 50', () => {
		expect(model.months).toBe(60);
		expect(ageAt(model.startAgeMonths, model.months)).toEqual({ years: 50, months: 0 });
	});

	it("C is at index 60, the chart's end", () => {
		expect(model.markers.find((marker) => marker.letter === 'C')?.index).toBe(60);
	});

	it("the super trail's loan reaches $0 only at C, its last point: no flat $0 stretch", () => {
		const owed = lineOf(model, 'superLoan');
		expect(owed).toHaveLength(61);
		expect(owed[59]).toBeGreaterThan(0);
		expect(owed[60]).toBe(0);
	});

	it('no band: the chart ends before 60', () => {
		expect(model.band).toBeNull();
	});
});
