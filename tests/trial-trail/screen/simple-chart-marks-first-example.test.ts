import { describe, it, expect } from 'vitest';
import { ageAt, chartIndex } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { expectDollars } from '../lib/expect.js';
import { drawn } from '../lib/simple-chart.js';

/**
 * The first example's three marks on the simple chart (step 3), no target age entered. The chart
 * run counts rows from 0 (October 2026); the chart's index is the row plus 1, converted once, by
 * `chartIndex`. The ages are the page's (the age at the end of the month, `ageAfter`), from 45 at
 * the start, as the design's table gives them:
 *   A row 178, index 179: 45 + 179 months = 59 and 11 months; the super trail owes $164,728
 *   B row 203, index 204: 45 + 204 months = 62; the offset trail owes $80,763
 *   C row 299, index 300: 45 + 300 months = 70; on the bottom edge, $0
 */
describe("The simple chart's marks, the first example", () => {
	const { run, model } = drawn(WORKED_EXAMPLE);

	it('chartIndex is the row plus 1', () => {
		expect(chartIndex({ date: { year: 2041, month: 8 }, row: 178 })).toBe(179);
		expect(chartIndex(run.goal!)).toBe(204);
		expect(chartIndex(run.loanEnds!)).toBe(300);
	});

	it('A, B and C are drawn, in that order, at indexes 179, 204 and 300', () => {
		expect(model.markers.map((marker) => [marker.letter, marker.index])).toEqual([
			['A', 179],
			['B', 204],
			['C', 300]
		]);
	});

	it('their months are August 2041, September 2043 and September 2051', () => {
		expect(model.markers.map((marker) => marker.date)).toEqual([
			{ year: 2041, month: 8 },
			{ year: 2043, month: 9 },
			{ year: 2051, month: 9 }
		]);
	});

	it('their ages are 59 and 11 months, 62 and 70', () => {
		expect(model.markers.map((marker) => ageAt(model.startAgeMonths, marker.index))).toEqual([
			{ years: 59, months: 11 },
			{ years: 62, months: 0 },
			{ years: 70, months: 0 }
		]);
	});

	it("A sits on the super trail's loan, $164,728; B on the offset trail's, $80,763; C on $0", () => {
		const [a, b, c] = model.markers;
		expectDollars(a.value, 164_728);
		expectDollars(b.value, 80_763);
		expect(c.value).toBe(0);
	});
});
