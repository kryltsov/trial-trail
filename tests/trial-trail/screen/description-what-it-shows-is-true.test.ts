import { describe, it, expect } from 'vitest';
import { monthsBetween } from '$lib/trial-trail/shared/calendar.js';
import { startAgeMonths } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { chartIndex } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { ageAfter } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import type { ChartMark } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { charted } from '../lib/chart.js';

/**
 * "What it shows" is typed in `text.ts`, one sentence for each example (step 4, NEW). Each claim is
 * checked here against that example's own engine run, so a change to the engine cannot leave a false
 * sentence on the page. Ages are the page's: at the end of the mark's month.
 */
const SHOWS = TEXT.charts.simple.describe.shows(FACTS);
const SIXTY = 60;
const SIXTY_FIVE = 65;

function marks(n: number) {
	const inputs = FOUR_EXAMPLES[n];
	const run = charted(inputs);
	const start = startAgeMonths(inputs);
	const age = (mark: ChartMark | null) => (mark === null ? null : ageAfter(start, chartIndex(mark)));
	return { run, a: run.superCoversLoan, b: run.goal, c: run.loanEnds, ageA: age(run.superCoversLoan), ageB: age(run.goal), ageC: age(run.loanEnds) };
}

describe('"What it shows" is true of each example', () => {
	it('1: A comes just before 60; B after 60; the loan alone runs on to 70', () => {
		expect(SHOWS[0]).toBe('Point ● A comes just before 60, before super can be used on the loan. Point ● B comes after 60. The loan alone runs on to 70.');
		const { a, b, ageA, ageB, ageC } = marks(0);
		expect(a!.row).toBeLessThanOrEqual(b!.row);
		expect(ageA).toEqual({ years: SIXTY - 1, months: 11 });
		expect(ageB!.years).toBeGreaterThanOrEqual(SIXTY);
		expect(ageC).toEqual({ years: 70, months: 0 });
	});

	it('2: A and B seven months apart, both well before 60; the loan ends at 62', () => {
		expect(SHOWS[1]).toBe('With a small loan and a large extra amount, points ● A and ● B come seven months apart, both well before 60. The loan alone ends at 62.');
		const { a, b, ageA, ageB, ageC } = marks(1);
		expect(monthsBetween(a!.date, b!.date)).toBe(7);
		expect(ageA!.years).toBeLessThan(SIXTY - 5);
		expect(ageB!.years).toBeLessThan(SIXTY - 5);
		expect(ageC).toEqual({ years: 62, months: 0 });
	});

	it('3: by B the super from the extra amount has not reached the super trail\'s loan, so no A', () => {
		expect(SHOWS[2]).toBe('With a low super return and a high loan rate, the super from the extra amount has not reached what the super trail owes by point ● B, so the chart has no point ● A.');
		const { run, a, b } = marks(2);
		expect(a === null || a.row > b!.row).toBe(true);
		const atB = run.months[b!.row].superTrail;
		expect(atB.tested.ofTheDay).toBeLessThan(atB.loan.ofTheDay);
	});

	it('4: A after 60, inside the shaded years; B just after 65', () => {
		expect(SHOWS[3]).toBe('With a small extra amount, point ● A comes after 60, inside the shaded years, and point ● B just after 65.');
		const { a, b, ageA, ageB } = marks(3);
		expect(a!.row).toBeLessThanOrEqual(b!.row);
		expect(ageA!.years).toBeGreaterThanOrEqual(SIXTY);
		expect(ageA!.years).toBeLessThan(SIXTY_FIVE);
		expect(ageB!.years).toBe(SIXTY_FIVE);
		expect(ageB!.months).toBeGreaterThan(0);
		expect(ageB!.months).toBeLessThanOrEqual(2);
	});
});
