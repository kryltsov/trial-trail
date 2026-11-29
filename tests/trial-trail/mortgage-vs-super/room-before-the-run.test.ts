import { describe, it, expect } from 'vitest';
import { firstYearRoom } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { inputs, run, type Over } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The room under the cap before a run (the plan, F61 item 3). The page shows it under the extra
 * amount as soon as the salary and the salary sacrifice already in place are known, so it cannot
 * wait for a run. It is the same sum the run does for its first year, the financial year the run
 * starts in, and must give the same figure.
 *
 * The worked example: salary $99,939.96 (the lowest that gives $6,452.33 a month), employer's 12%
 * $11,992.80, cap $32,500, room $20,507.20.
 */
function same(over: Over) {
	const all = inputs(over);
	const { chart } = run(over);
	const first = chart.years[0];
	const room = firstYearRoom({ today: all.today, salary: chart.salary.used, existingSacrificePerYear: all.existingSacrificePerYear, wageGrowth: all.wageGrowth });
	expect(room).not.toBeNull();
	expect(room!.financialYear).toBe(first.financialYear);
	expect(room!.cap).toBe(first.cap);
	expectCents(room!.room, first.room, 'room');
	return room!;
}

describe('The room under the cap, before the run', () => {
	it('the worked example: $20,507.20 in 2026-27', () => {
		const room = same({ ...WORKED_EXAMPLE, salaryBeforeTax: undefined });
		expect(room.financialYear).toBe(2027);
		expect(room.cap).toBe(32_500);
		expectCents(room.room, 20_507.2, 'room');
	});

	it('with salary sacrifice already in place: $32,500 less $9,600 less $5,000', () => {
		expectCents(same({ existingSacrificePerYear: 5_000 }).room, 17_900, 'room');
	});

	it("above the employer's ceiling: 40 cents", () => {
		expectCents(same({ age: 56, salaryBeforeTax: 280_000, extraPerYear: 1_000, wageGrowth: 0.037 }).room, 0.4, 'room');
	});

	it('existing contributions over the cap: none', () => {
		expect(same({ existingSacrificePerYear: 30_000 }).room).toBe(0);
	});

	it('a run that starts part way through a year: the whole year of that year', () => {
		const room = same({ today: { year: 2026, month: 11 } });
		expect(room.financialYear).toBe(2027);
		expectCents(room.room, 22_900, 'room');
	});

	it('after the rules year the cap grows with wage growth, so it needs that figure', () => {
		const today = { year: 2027, month: 8 };
		expect(firstYearRoom({ today, salary: 80_000, existingSacrificePerYear: 0, wageGrowth: null })).toBeNull();
		same({ today, wageGrowth: 0.037 });
	});

	it('before the rules start there is no room to show', () => {
		expect(firstYearRoom({ today: { year: 2026, month: 6 }, salary: 80_000, existingSacrificePerYear: 0, wageGrowth: 0 })).toBeNull();
	});
});
