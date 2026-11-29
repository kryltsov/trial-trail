import { describe, it, expect } from 'vitest';
import { assumedRetirementAge } from '$lib/trial-trail/mortgage-vs-super/chart.js';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { charted } from '../lib/chart.js';
import { expectDollars } from '../lib/expect.js';

/**
 * Today's dollars switch at the "assumed retirement age" (Instrument 2022/603, section 4). With a
 * retirement age entered, it is the greater of that age and the preservation age (paragraph (a)).
 * Here the visitor enters 60 in the retirement age field (step 4: it took the target age's place,
 * optional, blank being 67), so the switch is at 60: wage growth up to it, prices after.
 *
 * From `chart-dots.ts 60`: the first example's B is $82,665 (was $80,763 at 67); Picture 4's A is
 * $111,601 and B $46,628 (were $107,562 and $43,949). A dot's month never moves with the switch,
 * only heights after it; amounts of the day do not move at all.
 */
describe("Today's dollars switch at an entered retirement age of 60", () => {
	const first = charted({ ...WORKED_EXAMPLE, retirementAge: 60 });
	const firstAt67 = charted(WORKED_EXAMPLE);
	const fourth = charted({ ...FOUR_EXAMPLES[3], retirementAge: 60 });

	it('the switch is the 60th-birthday month, October 2041', () => {
		expect(first.assumedRetirementAge).toEqual({ age: 60, date: { year: 2041, month: 10 } });
	});

	it("the first example's B: the offset trail owes $82,665 in today's dollars", () => {
		expect(first.goal).toEqual({ date: { year: 2043, month: 9 }, row: 203, offsetCoversLoan: true });
		expectDollars(first.months[203].offsetTrail.loan.today, 82_665);
	});

	it("Picture 4's A: the super trail owes $111,601; its B: the offset trail owes $46,628", () => {
		expect(fourth.superCoversLoan).toEqual({ date: { year: 2044, month: 11 }, row: 217 });
		expectDollars(fourth.months[217].superTrail.loan.today, 111_601);
		expect(fourth.goal).toEqual({ date: { year: 2046, month: 10 }, row: 240, offsetCoversLoan: true });
		expectDollars(fourth.months[240].offsetTrail.loan.today, 46_628);
	});

	it('the months of A, B and C and every amount of the day are the same as with no age entered', () => {
		expect(first.superCoversLoan).toEqual(firstAt67.superCoversLoan);
		expect(first.goal).toEqual(firstAt67.goal);
		expect(first.loanEnds).toEqual(firstAt67.loanEnds);
		expect(first.months.length).toBe(firstAt67.months.length);
		first.months.forEach((month, m) => {
			const other = firstAt67.months[m];
			expect(month.date).toEqual(other.date);
			expect(month.superTrail.tested.ofTheDay).toBe(other.superTrail.tested.ofTheDay);
			expect(month.superTrail.loan.ofTheDay).toBe(other.superTrail.loan.ofTheDay);
			expect(month.offsetTrail.offset.ofTheDay).toBe(other.offsetTrail.offset.ofTheDay);
			expect(month.offsetTrail.loan.ofTheDay).toBe(other.offsetTrail.loan.ofTheDay);
		});
	});

	it('the rule: an entered age is used, lifted to the preservation age (60) if below it', () => {
		expect(assumedRetirementAge(63, RULES_2026_27)).toBe(63);
		expect(assumedRetirementAge(60, RULES_2026_27)).toBe(60);
		// The input checks refuse a retirement age under 60; the instrument would lift it.
		expect(assumedRetirementAge(55, RULES_2026_27)).toBe(60);
	});
});
