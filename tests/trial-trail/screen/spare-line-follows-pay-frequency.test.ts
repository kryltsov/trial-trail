import { describe, it, expect } from 'vitest';
import { blankValues, extraLines, extraOnPaper, type Entry } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';

/**
 * The line under "Extra you could spare" follows how often pay arrives (step 19 of the simple
 * version, the owner, 2026-11-27; the fortnightly words NEW, approved by the owner 2026-11-28).
 *
 * Until step 19 the field said "a fortnight" while the line under it said "$X a month before tax",
 * a twelfth of the year whatever the frequency. Now, paid fortnightly, the line gives the before-tax
 * amount a fortnight, a twenty-sixth of the year: "As salary sacrifice, that is $294 a fortnight
 * before tax, $7,644 a year." Paid monthly it is as it was. The same line is printed on paper.
 *
 * The figures: the first example paid fortnightly is $2,978 a fortnight (its $6,452.33 a month
 * converted, step 19), a salary of $99,996; $200 spared a fortnight is $7,644 a year before tax, one
 * amount only, $294 a fortnight. $166.15 a fortnight (its $360 a month converted) fits $6,347.90 to
 * $6,399.90, $244.15 a fortnight. Paid monthly: $569.33 spared is $10,000 a year, $833 a month.
 */
function entryOf(over: Partial<Entry> = {}): Entry {
	return {
		today: WORKED_EXAMPLE.today,
		birthMonth: { ...WORKED_EXAMPLE.birthMonth },
		values: { ...blankValues(), takeHome: 2978, existingSacrificePerYear: 0 },
		frequency: 'fortnightly',
		salary: null,
		extraForm: 'spare',
		spare: null,
		...over
	};
}

const monthly = (spare: number): Entry => entryOf({ frequency: 'monthly', values: { ...blankValues(), takeHome: WORKED_EXAMPLE.pay.takeHome, existingSacrificePerYear: 0 }, spare });

describe('The line under the spare field follows the pay frequency', () => {
	it('paid fortnightly: the before-tax amount a fortnight', () => {
		expect(extraLines(entryOf({ spare: 200 }))[1]).toBe('As salary sacrifice, that is $294 a fortnight before tax, $7,644 a year.');
	});

	it('paid fortnightly, with more than one amount that fits: the lowest, a fortnight', () => {
		expect(extraLines(entryOf({ spare: 166.15 }))[1]).toMatch(/^As salary sacrifice, that is \$244 a fortnight before tax, \$6,348 a year\. More than one before-tax amount/);
	});

	it('paid fortnightly, the line never says "a month"', () => {
		for (const spare of [50, 166.15, 200, 400]) for (const line of extraLines(entryOf({ spare }))) expect(line).not.toMatch(/a month/);
	});

	it('paid fortnightly, on paper too', () => {
		expect(extraOnPaper(entryOf({ spare: 200 }))).toBe('As salary sacrifice, that is $294 a fortnight before tax, $7,644 a year.');
	});

	it('paid monthly, as it was', () => {
		expect(extraLines(monthly(569.33))[1]).toBe('As salary sacrifice, that is $833 a month before tax, $10,000 a year.');
		expect(extraOnPaper(monthly(569.33))).toBe('As salary sacrifice, that is $833 a month before tax, $10,000 a year.');
	});
});
